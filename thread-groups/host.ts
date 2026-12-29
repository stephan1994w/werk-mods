const KEY = 'layouts';

type Group = { id: string; name: string; short?: string; icon?: string; tone?: string; collapsed?: boolean; threadIds: string[] };

function autoShort(name: string) { return (name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3) || 'G').toUpperCase(); }
type Layout = { groups: Group[]; ungrouped: string[] };

let timer: any = null;
const TONES = ['good', 'warn', 'bad', 'neutral'];
const ICONS = ['folder', 'layers', 'sparkles', 'rocket', 'bug', 'code', 'globe', 'zap', 'database', 'wrench', 'activity', 'bell', 'blocks', 'bot', 'cpu', 'gauge', 'git-branch', 'git-pull-request', 'layout-grid', 'play', 'radio', 'server', 'shield', 'sliders', 'terminal'];
let badged = new Set<string>();
let menuOffs: Array<() => void> = [];

function groupStyle(i: number) {
  return { tone: TONES[i % TONES.length], icon: ICONS[i % ICONS.length] };
}

function findGroup(all: Record<string, Layout>, threadId: string) {
  for (const [pid, l] of Object.entries(all)) {
    const idx = (l.groups ?? []).findIndex(g => g.threadIds.includes(threadId));
    if (idx >= 0) return { pid, idx, group: l.groups[idx] };
  }
  return null;
}

async function projectOf(ctx: any, threadId: string, hint?: string) {
  if (hint) return hint;
  for (const p of ((await ctx.workspace.projects()) ?? []) as any[]) {
    const ts = ((await ctx.workspace.threads(p.id)) ?? []) as any[];
    if (ts.some(t => t.id === threadId)) return p.id;
  }
  return null;
}

function assign(ctx: any, pid: string, threadId: string, groupName: string | null) {
  const all = loadAll(ctx);
  const l: Layout = all[pid] ?? { groups: [], ungrouped: [] };
  for (const g of l.groups) g.threadIds = g.threadIds.filter(id => id !== threadId);
  l.ungrouped = (l.ungrouped ?? []).filter(id => id !== threadId);
  if (groupName === null) l.ungrouped.unshift(threadId);
  else {
    let g = l.groups.find(x => x.name === groupName);
    if (!g) { g = { id: 'g' + Date.now().toString(36), name: groupName, threadIds: [] }; l.groups.push(g); }
    g.threadIds.push(threadId);
  }
  all[pid] = l;
  ctx.storage.set(KEY, all);
}

function sync(ctx: any) {
  const all = loadAll(ctx);
  // Badges on left-sidebar thread rows
  const next = new Set<string>();
  for (const l of Object.values(all)) {
    (l.groups ?? []).forEach((g, i) => {
      const st = groupStyle(i);
      for (const tid of g.threadIds) {
        next.add(tid);
        ctx.ui.setThreadBadge(tid, { id: 'group', label: g.short || autoShort(g.name), icon: g.icon || st.icon, tone: 'neutral', tooltip: 'Group: ' + g.name });
      }
    });
  }
  for (const tid of badged) if (!next.has(tid)) ctx.ui.setThreadBadge(tid, null);
  badged = next;

  // Right-click menu: one "Move to" item per group name (across projects)
  for (const off of menuOffs) { try { off(); } catch {} }
  menuOffs = [];
  const names = [...new Set(Object.values(all).flatMap(l => (l.groups ?? []).map(g => g.name)))];
  names.forEach((name, i) => {
    menuOffs.push(ctx.ui.registerThreadMenu({
      id: 'move-' + i,
      label: 'Group → ' + name,
      icon: 'folder',
      run: async (c: any) => {
        const pid = await projectOf(ctx, c.threadId, c.projectId);
        if (!pid) return;
        assign(ctx, pid, c.threadId, name);
        sync(ctx); ctx.emit('threads-changed', {});
      },
    }));
  });
  menuOffs.push(ctx.ui.registerThreadMenu({
    id: 'new-group',
    label: 'Group → New group…',
    icon: 'layers',
    run: async (c: any) => {
      const pid = await projectOf(ctx, c.threadId, c.projectId);
      if (!pid) return;
      const existing = new Set(Object.values(loadAll(ctx)).flatMap(l => (l.groups ?? []).map(g => g.name)));
      let n = 1; while (existing.has('Group ' + n)) n++;
      assign(ctx, pid, c.threadId, 'Group ' + n);
      sync(ctx); ctx.emit('threads-changed', {});
    },
  }));
  menuOffs.push(ctx.ui.registerThreadMenu({
    id: 'ungroup',
    label: 'Group → Remove from group',
    icon: 'folder',
    run: async (c: any) => {
      const hit = findGroup(loadAll(ctx), c.threadId);
      if (!hit) return;
      assign(ctx, hit.pid, c.threadId, null);
      sync(ctx); ctx.emit('threads-changed', {});
    },
  }));
}
let unsub: any = null;

function loadAll(ctx: any): Record<string, Layout> {
  return (ctx.storage.get(KEY) as Record<string, Layout>) ?? {};
}

function normalize(saved: Layout | undefined, threads: any[]): Layout {
  const ids = new Set(threads.map(t => t.id));
  const groups: Group[] = (saved?.groups ?? []).map(g => ({
    id: String(g.id),
    name: String(g.name ?? 'Group'),
    short: g.short,
    icon: g.icon,
    tone: g.tone,
    collapsed: !!g.collapsed,
    threadIds: (g.threadIds ?? []).filter(id => ids.has(id)),
  }));
  const grouped = new Set(groups.flatMap(g => g.threadIds));
  const orderedUngrouped = (saved?.ungrouped ?? []).filter(id => ids.has(id) && !grouped.has(id));
  const seen = new Set(orderedUngrouped);
  // New threads (never placed) go on top, newest first
  const fresh = threads
    .filter(t => !grouped.has(t.id) && !seen.has(t.id))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    .map(t => t.id);
  return { groups, ungrouped: [...fresh, ...orderedUngrouped] };
}

async function buildState(ctx: any, projectId?: string) {
  const projects = ((await ctx.workspace.projects()) ?? []) as any[];
  const pid = projectId && projects.some(p => p.id === projectId) ? projectId : projects[0]?.id ?? null;
  const threads = pid ? (((await ctx.workspace.threads(pid)) ?? []) as any[]) : [];
  const layout = normalize(loadAll(ctx)[pid ?? ''], threads);
  return {
    icons: ICONS,
    tones: TONES,
    projects: projects.map(p => ({ id: p.id, name: p.name })),
    projectId: pid,
    layout,
    threads: threads.map(t => ({
      id: t.id,
      title: t.title || 'Untitled thread',
      branch: t.branch ?? null,
      running: !!t.running,
      updatedAt: t.updatedAt ?? null,
    })),
  };
}

export default {
  async onStart(ctx: any) {
    ctx.rpc.handle('getState', async (payload: any) => buildState(ctx, payload?.projectId));

    ctx.rpc.handle('saveLayout', async (payload: any) => {
      const pid = payload?.projectId;
      const layout = payload?.layout as Layout | undefined;
      if (!pid || !layout || !Array.isArray(layout.groups)) return { ok: false, error: 'projectId and layout required' };
      const all = loadAll(ctx);
      all[pid] = {
        groups: layout.groups.map(g => ({
          id: String(g.id),
          name: String(g.name ?? 'Group').slice(0, 120),
          short: g.short ? String(g.short).trim().slice(0, 6) : undefined,
          icon: g.icon && ICONS.includes(String(g.icon)) ? String(g.icon) : undefined,
          tone: g.tone && TONES.includes(String(g.tone)) ? String(g.tone) : undefined,
          collapsed: !!g.collapsed,
          threadIds: (g.threadIds ?? []).map(String),
        })),
        ungrouped: (layout.ungrouped ?? []).map(String),
      };
      ctx.storage.set(KEY, all);
      sync(ctx);
      return { ok: true };
    });

    // Refresh the panel when threads change (throttled)
    try {
      unsub = ctx.onThreadEvent(() => {
        if (timer) return;
        timer = setTimeout(() => {
          timer = null;
          ctx.emit('threads-changed', { at: Date.now() });
        }, 3000);
      });
    } catch (e) {
      ctx.log.warn('thread events unavailable', e);
    }

    sync(ctx);

    ctx.ui.registerPanel({
      id: 'groups',
      title: 'Thread groups',
      icon: 'folder',
      when: 'always',
      htmlFile: 'panel.html',
    });
  },
  onStop() {
    if (timer) clearTimeout(timer);
    timer = null;
    try { if (typeof unsub === 'function') unsub(); } catch {}
    for (const off of menuOffs) { try { off(); } catch {} }
    menuOffs = [];
    badged = new Set();
  },
};
