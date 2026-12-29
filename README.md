# Personal n8n Werk mods

This is a source backup, not the live installation. Git Graph, Pocketwerk, Subscription Usage and Thread Groups are stored by mod ID. Settings, pairings, credentials and runtime data are not backed up.

## Save changes

From this checkout on the Mac run `python3 snapshot.py` before risky edits and after testing changes to installed mods. Review `git status --short`, staged diffs, new files and any skipped or stale paths. Check for private data manually. The script does not delete files, commit or push. Commit reviewed changes and push to main. Tag stable releases as `<mod-id>-vX.Y.Z` and push the tag. Initial checkpoint: `baseline-2026-12-29`.

## Restore one mod

Clone the private repository and check out the desired tag or commit in a clean copy. Quit Werk. Move any existing folder for that mod somewhere safe outside the mods directory. Copy the selected mod folder into `~/Library/Application Support/n8n Werk/mods/`. Relaunch Werk and check the mod and its permissions.

For Pocketwerk, before relaunching, replace `HOME_ROUTER_MAC` in the restored host.ts with your verified home gateway MAC as formatted by macOS `arp -n 192.168.1.254`. Without it the home network check fails closed. Verify the WireGuard addresses and follow the mod README for pairing. Do not commit the real router identifier.
