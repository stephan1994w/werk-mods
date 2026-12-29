import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// A folder may be a repo itself, or hold repos one level down (e.g. a workspace with several repos).
function reposIn(dir: string): string[] {
  if (!dir) return [];
  if (existsSync(join(dir, '.git'))) return [dir];
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules' && existsSync(join(dir, e.name, '.git')))
      .map(e => join(dir, e.name)).sort();
  } catch { return []; }
}

const US = '\x1f', RS = '\x1e';

function git(cwd: string, args: string[], timeout = 15000): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile('git', args, { cwd, timeout, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0' } }, (err, stdout, stderr) => {
      if (err) reject(new Error(((stderr || '').toString().trim() || (stdout || '').toString().trim() || err.message || '').toString().trim()));
      else resolve(stdout.toString());
    });
  });
}

// Werk can supply directory records as well as plain paths.
function paths(entries: unknown[]): string[] {
  const result: string[] = [];
  for (const entry of entries) {
    const path = entry && typeof entry === 'object' && 'path' in entry ? entry.path : entry;
    if (typeof path === 'string' && path.trim()) result.push(path);
  }
  return result;
}

async function threadPaths(ctx: any, threadId?: string): Promise<string[]> {
  if (!threadId) return [];
  try { return paths((await ctx.threads.workspaceDirs(threadId)) ?? []); } catch { return []; }
}

async function resolveRepo(ctx: any, p: any): Promise<string> {
  const candidates = [...paths([p?.repo, p?.path]), ...await threadPaths(ctx, p?.threadId)];
  for (const c of candidates) {
    try { return (await git(c, ['rev-parse', '--show-toplevel'])).trim(); } catch {}
  }
  for (const c of candidates) { const sub = reposIn(c); if (sub.length) return sub[0]; }
  throw new Error(candidates.length ? 'Not a git repository: ' + candidates[0] : 'No workspace folder for this thread.');
}

async function fingerprint(repo: string) {
  const [refs, head, st] = await Promise.all([
    git(repo, ['for-each-ref', '--format=%(refname) %(objectname)']).catch(() => ''),
    git(repo, ['rev-parse', 'HEAD']).catch(() => ''),
    git(repo, ['diff', 'HEAD', '--numstat']).catch(() => ''),
  ]);
  const un = await git(repo, ['status', '--porcelain', '-uall']).catch(() => '');
  return createHash('sha1').update(refs + '|' + head + '|' + st + '|' + un).digest('hex');
}

function run(bin: string, args: string[], cwd: string, timeout = 15000): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { cwd, timeout, maxBuffer: 16 * 1024 * 1024, env: { ...process.env, PATH: (process.env.PATH || '') + ':/opt/homebrew/bin:/usr/local/bin', GH_PROMPT_DISABLED: '1' } }, (err, out) => err ? reject(err) : resolve(out.toString()));
  });
}

async function toDataUri(url: string): Promise<string | null> {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow' }); clearTimeout(t);
    if (!r.ok) return null;
    const type = r.headers.get('content-type') || 'image/png';
    if (!type.startsWith('image/')) return null;
    return 'data:' + type + ';base64,' + Buffer.from(await r.arrayBuffer()).toString('base64');
  } catch { return null; }
}

// email -> avatar URL via the GitHub API for the repo's origin (uses the signed-in gh CLI)
function ghSlug(origin: string) {
  const m = origin.match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/);
  return m ? m[1] + '/' + m[2] : null;
}
// Ask GitHub about one specific commit by this author: works for commits on any branch.
async function avatarForCommit(repo: string, sha: string): Promise<string | null> {
  let origin = '';
  try { origin = (await git(repo, ['remote', 'get-url', 'origin'])).trim(); } catch { return null; }
  const slug = ghSlug(origin);
  if (!slug || !/^[0-9a-f]{7,40}$/i.test(sha)) return null;
  try {
    const out = (await run('gh', ['api', 'repos/' + slug + '/commits/' + sha, '--jq', '.author.avatar_url // ""'], repo, 15000)).trim();
    return out || null;
  } catch { return null; }
}

async function githubAvatarUrls(repo: string): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  let origin = '';
  try { origin = (await git(repo, ['remote', 'get-url', 'origin'])).trim(); } catch { return map; }
  const m = origin.match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?$/);
  if (!m) return map;
  try {
    const out = await run('gh', ['api', 'repos/' + m[1] + '/' + m[2] + '/commits?per_page=100', '--jq', '.[] | [.commit.author.email, (.author.avatar_url // ""), .commit.committer.email, (.committer.avatar_url // "")] | @tsv'], repo, 20000);
    for (const line of out.split('\n')) {
      const [ae, au, ce, cu] = line.split('\t');
      if (ae && au && !map[ae]) map[ae] = au;
      if (ce && cu && !map[ce] && !ce.includes('noreply@github.com')) map[ce] = cu;
    }
  } catch {}
  return map;
}

export default {
  async onStart(ctx: any) {
    ctx.rpc.handle('graph', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      const limit = Math.min(Math.max(Number(p?.limit) || 400, 50), 5000);
      const scope: string[] = p?.remotes === false ? ['--branches', '--tags', 'HEAD'] : ['--branches', '--remotes', '--tags', 'HEAD'];
      const [log, refs, head, status, fp] = await Promise.all([
        git(repo, ['log', ...scope, '--date-order', '-n', String(limit),
          '--format=%H' + US + '%P' + US + '%an' + US + '%ae' + US + '%at' + US + '%D' + US + '%s' + RS]),
        git(repo, ['for-each-ref', '--sort=-committerdate',
          '--format=%(refname)' + US + '%(refname:short)' + US + '%(objectname)' + US + '%(committerdate:unix)' + US + '%(upstream:short)' + US + '%(upstream:track)' + US + '%(HEAD)',
          'refs/heads', 'refs/remotes']),
        git(repo, ['rev-parse', '--abbrev-ref', 'HEAD']).catch(() => 'HEAD'),
        git(repo, ['status', '--porcelain']).catch(() => ''),
        fingerprint(repo),
      ]);
      const commits = log.split(RS).map(s => s.replace(/^\n/, '')).filter(Boolean).map(line => {
        const [h, parents, an, ae, at, refsS, subject] = line.split(US);
        return { h, p: parents ? parents.split(' ') : [], an, ae, t: Number(at), r: refsS ? refsS.split(', ') : [], s: subject };
      });
      const branches = refs.split('\n').filter(Boolean).map(l => {
        const [ref, name, sha, t, upstream, track, isHead] = l.split(US);
        return { ref, name, sha, t: Number(t), upstream, track, head: isHead === '*', remote: ref.startsWith('refs/remotes/') };
      }).filter(b => !b.name.endsWith('/HEAD') && b.name !== 'origin');
      return { repo, head: head.trim(), dirty: status.split('\n').filter(Boolean).length, commits, branches, fp, truncated: commits.length >= limit };
    });

    // Working-tree changes: one entry per file with a status kind and line counts vs HEAD.
    ctx.rpc.handle('changes', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      const [st, num] = await Promise.all([
        git(repo, ['status', '--porcelain=v1', '-z', '-uall']).catch(() => ''),
        git(repo, ['diff', 'HEAD', '--numstat', '-M', '-z']).catch(() => ''),
      ]);
      const counts: Record<string, { add: number | null; del: number | null }> = {};
      const nt = num.split('\0');
      for (let i = 0; i < nt.length; i++) {
        const t = nt[i]; if (!t) continue;
        const [a, dl, path] = t.split('\t');
        let file = path;
        if (path === '') { i++; file = nt[++i]; } // rename: "a\td\t\0old\0new"
        if (file) counts[file] = { add: a === '-' ? null : Number(a), del: dl === '-' ? null : Number(dl) };
      }
      const parts = st.split('\0');
      const files: any[] = [];
      for (let i = 0; i < parts.length; i++) {
        const e = parts[i]; if (!e || e.length < 4) continue;
        const X = e[0], Y = e[1], file = e.slice(3);
        let from: string | undefined;
        if (X === 'R' || X === 'C') from = parts[++i];
        const kind = X === '?' ? 'new' : (X === 'U' || Y === 'U' || (X === 'A' && Y === 'A') || (X === 'D' && Y === 'D')) ? 'conflict'
          : (X === 'R' || Y === 'R') ? 'renamed' : (X === 'A') ? 'added' : (X === 'D' || Y === 'D') ? 'deleted' : 'modified';
        files.push({ file, from, kind, staged: X !== ' ' && X !== '?', unstaged: Y !== ' ', ...(counts[file] ?? {}) });
      }
      files.sort((a, b) => a.file.localeCompare(b.file));
      return { repo, files };
    });

    // Diff of one working-tree file against HEAD (untracked files shown as all-new).
    ctx.rpc.handle('fileDiff', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      const file = String(p?.file || '');
      if (!file || file.includes('\0')) throw new Error('Bad file');
      let out = await git(repo, ['diff', 'HEAD', '-M', '--no-color', '--', file]).catch(() => '');
      if (!out.trim()) out = await new Promise<string>(res => execFile('git', ['diff', '--no-index', '--no-color', '--', '/dev/null', file], { cwd: repo, timeout: 15000, maxBuffer: 32 * 1024 * 1024 }, (_e, so) => res(String(so || ''))));
      const lines = out.split('\n');
      return { diff: lines.slice(0, 600).join('\n'), truncated: lines.length > 600 };
    });

    // Local branch operations. Names are validated with git check-ref-format; nothing runs through a shell.
    ctx.rpc.handle('branch', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      const op = String(p?.op || '');
      const valid = async (n: any) => {
        const s = String(n || '').trim();
        if (!s || s.startsWith('-')) throw new Error('Invalid branch name');
        try { return (await git(repo, ['check-ref-format', '--branch', s])).trim(); } catch { throw new Error('Invalid branch name: ' + s); }
      };
      const sha = (s: any) => { const v = String(s || ''); if (!/^[0-9a-f]{7,40}$/i.test(v)) throw new Error('Bad commit'); return v; };
      const anyRef = async (r: any) => { const v = String(r || ''); if (!v || v.startsWith('-')) throw new Error('Bad ref'); await git(repo, ['rev-parse', '--verify', '--quiet', v + '^{commit}']); return v; };
      let out = '';
      switch (op) {
        case 'checkout': out = await git(repo, ['switch', await valid(p.name)]); break;
        case 'track': { // remote branch -> local tracking branch
          const remote = await anyRef(p.remote);
          const local = await valid(p.name || remote.replace(/^[^/]+\//, ''));
          out = await git(repo, ['switch', '-c', local, '--track', remote]); break;
        }
        case 'create': {
          const name = await valid(p.name);
          const from = p.from ? (/^[0-9a-f]{7,40}$/i.test(String(p.from)) ? sha(p.from) : await anyRef(p.from)) : 'HEAD';
          out = await git(repo, p.checkout ? ['switch', '-c', name, from] : ['branch', name, from]); break;
        }
        case 'rename': out = await git(repo, ['branch', '-m', await valid(p.name), await valid(p.to)]); break;
        case 'delete': out = await git(repo, ['branch', p.force ? '-D' : '-d', await valid(p.name)]); break;
        case 'merge': out = await git(repo, ['merge', '--no-edit', await anyRef(p.name)], 60000); break;
        case 'push': {
          const name = await valid(p.name);
          const remotes = (await git(repo, ['remote'])).split('\n').filter(Boolean);
          const remote = remotes.includes('origin') ? 'origin' : remotes[0];
          if (!remote) throw new Error('No remote configured');
          out = await git(repo, ['push', '-u', remote, name], 90000); break;
        }
        case 'pull': out = await git(repo, ['pull', '--ff-only'], 90000); break;
        case 'deleteRemote': {
          const r = await anyRef(p.remote); const i = r.indexOf('/');
          if (i < 1) throw new Error('Bad remote branch');
          out = await git(repo, ['push', r.slice(0, i), '--delete', r.slice(i + 1)], 90000); break;
        }
        default: throw new Error('Unknown op ' + op);
      }
      ctx.emit('changed', { repo });
      return { ok: true, out: out.trim() };
    });

    ctx.rpc.handle('fingerprint', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      return { fp: await fingerprint(repo) };
    });

    ctx.rpc.handle('commit', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      const sha = String(p?.sha || '');
      if (!/^[0-9a-f]{7,40}$/i.test(sha)) throw new Error('Bad sha');
      const [meta, stat, contains] = await Promise.all([
        git(repo, ['show', '-s', '--format=%H' + US + '%an <%ae>' + US + '%aI' + US + '%cn' + US + '%B', sha]),
        git(repo, ['show', '--format=', '--numstat', '-M', sha]).catch(() => ''),
        git(repo, ['branch', '-a', '--contains', sha, '--format=%(refname:short)']).catch(() => ''),
      ]);
      const [h, author, date, committer, body] = meta.split(US);
      const files = stat.split('\n').filter(Boolean).slice(0, 200).map(l => {
        const [a, del, ...f] = l.split('\t');
        return { add: a === '-' ? null : Number(a), del: del === '-' ? null : Number(del), file: f.join('\t') };
      });
      return { h, author, date, committer, body: (body || '').trim(), files, contains: contains.split('\n').filter(b => b && !b.endsWith('/HEAD')).slice(0, 40) };
    });

    ctx.rpc.handle('fetch', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      await git(repo, ['fetch', '--all', '--prune', '--quiet'], 60000);
      ctx.emit('changed', { repo });
      return { ok: true };
    });

    const top = async (dir: string) => { try { return (await git(dir, ['rev-parse', '--show-toplevel'], 3000)).trim(); } catch { return null; } };
    ctx.rpc.handle('repos', async (p: any) => {
      const found = new Map<string, string>();
      let current: string | null = null;
      const dirs = [...await threadPaths(ctx, p?.threadId), ...paths([p?.path])];
      for (const dir of dirs) {
        const t = await top(dir);
        if (t) { current = current || t; found.set(t, 'This thread'); continue; }
        for (const s of reposIn(dir)) { const st = await top(s); if (st && !found.has(st)) { current = current || st; found.set(st, 'This thread'); } }
      }
      try {
        for (const pr of ((await ctx.workspace.projects()) ?? []) as any[]) {
          for (const dir of paths(pr.dirs ?? [])) {
            const t = await top(dir);
            const list = t ? [t] : reposIn(dir);
            for (const s of list) { const st = t ? t : await top(s); if (st && !found.has(st)) found.set(st, pr.name); }
          }
        }
      } catch {}
      for (const t of (ctx.storage.get('extra') ?? []) as string[]) if (!found.has(t)) found.set(t, 'Added');
      return { current, last: ctx.storage.get('last') ?? null, repos: [...found].map(([path, from]) => ({ path, from, name: path.split('/').pop() })) };
    });
    ctx.rpc.handle('addRepo', async (p: any) => {
      const raw = String(p?.path || '').trim().replace(/^~(?=\/|$)/, process.env.HOME || '~');
      const t = raw && await top(raw);
      if (!t) throw new Error('Not a git repository: ' + raw);
      const extra = new Set((ctx.storage.get('extra') ?? []) as string[]); extra.add(t);
      ctx.storage.set('extra', [...extra]); ctx.storage.set('last', t);
      return { path: t };
    });
    ctx.rpc.handle('setLast', async (p: any) => { ctx.storage.set('last', p?.repo || null); return { ok: true }; });

    const avatarJobs = new Map<string, Promise<any>>();
    ctx.rpc.handle('avatars', async (p: any) => {
      const repo = await resolveRepo(ctx, p);
      const shaOf: Record<string, string> = p?.shas ?? {};
      const emails: string[] = [...new Set(((p?.emails ?? []) as string[]).filter(Boolean))].slice(0, 200);
      const cache: Record<string, string | null> = ctx.storage.get('avatars') ?? {};
      // v2: earlier versions cached misses from a default-branch-only lookup; forget those once
      if (!ctx.storage.get('avatarsV2')) { for (const k of Object.keys(cache)) if (!cache[k]) delete cache[k]; ctx.storage.set('avatarsV2', true); }
      const missing = emails.filter(e => !(e in cache));
      if (missing.length) {
        if (!avatarJobs.has(repo)) avatarJobs.set(repo, githubAvatarUrls(repo).finally(() => setTimeout(() => avatarJobs.delete(repo), 60000)));
        const gh = await avatarJobs.get(repo);
        await Promise.all(missing.map(async email => {
          let url = gh[email];
          const nr = email.match(/^(\d+)\+[^@]+@users\.noreply\.github\.com$/);
          if (!url && nr) url = 'https://avatars.githubusercontent.com/u/' + nr[1];
          if (!url && shaOf[email]) url = (await avatarForCommit(repo, shaOf[email])) || undefined;
          let uri = url ? await toDataUri(url + (url.includes('?') ? '&' : '?') + 's=48') : null;
          if (!uri) {
            const md5 = createHash('md5').update(email.trim().toLowerCase()).digest('hex');
            uri = await toDataUri('https://www.gravatar.com/avatar/' + md5 + '?s=48&d=404');
          }
          // only cache misses when GitHub lookup worked, so a transient failure retries later
          if (uri || Object.keys(gh).length) cache[email] = uri;
        }));
        ctx.storage.set('avatars', cache);
      }
      const out: Record<string, string | null> = {};
      for (const e of emails) out[e] = cache[e] ?? null;
      return out;
    });

    ctx.ui.registerPanel({
      id: 'graph',
      title: 'Git graph',
      icon: 'git-branch',
      when: 'always',
      htmlFile: 'panel.html',
    });

    ctx.ui.registerCommand({
      id: 'refresh',
      title: 'Git Graph: Refresh',
      icon: 'git-branch',
      run: async () => ctx.emit('changed', {}),
    });
  },
  onStop() {},
};
