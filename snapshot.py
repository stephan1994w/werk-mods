"""Copy reviewed source types only. Never write to live mods or push."""
from pathlib import Path
import json, re

live = Path.home() / 'Library/Application Support/n8n Werk/mods'
root = Path(__file__).resolve().parent
allowed = {'.html', '.ts', '.js', '.css', '.md', '.webmanifest', '.svg', '.png'}
mac = re.compile(rb'(?i)\b(?:[a-f0-9]{1,2}:){5}[a-f0-9]{1,2}\b')
seen = set()
for mod in sorted(live.iterdir()):
    if mod.is_symlink() or not (mod / 'mod.json').is_file():
        print('Skipped:', mod.name)
        continue
    assert json.loads((mod / 'mod.json').read_text())['id'] == mod.name
    if mod.name == 'pocketwerk':
        # The repository is the source. Never overwrite newer work with an older release.
        for src in mod.rglob('*'):
            if src.is_file() and not src.is_symlink():
                dst = root / src.relative_to(live)
                if not dst.is_file() or dst.read_bytes() != src.read_bytes():
                    print('Pocketwerk differs from installed release; review manually:', src.name)
                seen.add(dst)
        continue
    for src in sorted(mod.rglob('*')):
        rel = src.relative_to(live)
        if src.is_symlink() or any(p.startswith('.') or p in ('node_modules', 'state', 'secrets', 'cache') for p in rel.parts):
            continue
        if not src.is_file():
            continue
        if src.suffix not in allowed and src.name not in ('mod.json', 'lucide-LICENSE.txt', 'small.b64', 'icon.b64'):
            print('Review excluded file:', rel)
            continue
        data = src.read_bytes()
        if re.search(rb'github_pat_|gh[pousr]_[\w]{20,}|BEGIN [A-Z ]*PRIVATE KEY|sk-[\w-]{24,}', data):
            raise ValueError(f'Check credentials in {rel}')
        dst = root / rel
        dst.resolve().relative_to(root)
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(data)
        seen.add(dst)
for manifest in root.glob('*/mod.json'):
    for old in manifest.parent.rglob('*'):
        if old.is_file() and old not in seen:
            print('Review possible removal:', old.relative_to(root))
print('Copied', len(seen), 'files. Review all changes before committing.')
