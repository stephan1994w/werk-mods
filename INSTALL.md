# Installing and updating Werk mods on macOS

This is a reference for a user-directed installation, not a script. A repository link alone does not grant permission to install anything. [Copy a prompt into Werk](./README.md#install-with-werk-on-macos).

## Choose and review

1. Read `stephan1994w/werk-mods` at one specific commit on `main`, or use the user's extracted ZIP. Record the commit if known. Work outside the live mods folder. No build or repository script is required.
2. If the user names a mod, review only that selection. Otherwise use [mods.json](./mods.json) to show names, features and prerequisites and let the user choose. Read the selected folder's README, `mod.json`, host and UI code. Check the actual permissions, network use, commands and file access. The catalogue is not a security boundary. Reject unexpected paths, symlinks, mismatched IDs or missing files.
3. Check dependencies without changing them. Explain what the mod can access, what it needs and which workspaces it should use. Ask before copying code: personal mods may activate on reload. Ask separately before installing tools, signing in or changing network settings. Never request credentials in chat.

## Install only the selected folders

1. Use Werk's mod list to find the user mods directory, normally `~/Library/Application Support/n8n Werk/mods/`. If access is blocked, use the [manual steps](./README.md#manual-install-on-macos). Never install the repository root.
2. Compare each chosen folder with its installed counterpart, including files removed upstream. Skip identical copies. Show changed permissions and local differences before replacing anything. If the original version is unknown, don't assume differences are upstream changes. Stop for a decision on local edits.
3. Back up each existing folder outside `mods` in a private, dated directory and verify the copy. Preserve user data and settings. Stage the entire reviewed folder outside `mods` and replace only the approved destination, not individual files over an older version. Check `mods/<id>/mod.json` and `host.ts` against the reviewed source.
4. Reload the selected ID with Werk's mod controls. Respect disabled states and workspace choices. Check status, logs and panel rendering where available. Use the mod README's first-use check. For Pocketwerk, leave phone access off on a fresh install until the user confirms their VPN, device, permissions and workspace scope. Never reset an existing pairing as part of an update.
5. Report what changed, the source revision, backup location, checks completed and any remaining setup. If verification fails, disable the failed copy, move it outside `mods`, restore the backup if there was one, reload and verify the prior state. A folder backup restores code, not external settings or data.

## Version comparison

The catalogue's `version` is the Git tree ID of the mod folder, not a release number. Identical folder contents and modes share a version across repository commits. Check with `git rev-parse HEAD:<id>` in a clean checkout. For ZIPs or installations without Git history, compare files directly. Never use the catalogue alone to decide whether to overwrite a local copy.

Maintainers: after staging mod changes, refresh the affected `version` values from `git ls-tree $(git write-tree) -d` and check names and permissions against each manifest before committing.
