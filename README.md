# n8n Werk mods

These mods add panels and shortcuts to n8n Werk. Install them individually. Each folder contains a complete mod, so there’s no build step.

| Mod | What it adds | Requires |
| --- | --- | --- |
| [Git Graph](#git-graph) | A visual history of commits, branches and merges | Git |
| [Subscription Usage](#subscription-usage) | Claude and ChatGPT usage limits and reset times | CodexBar CLI |
| [Thread Groups](#thread-groups) | Custom groups and sidebar badges for each project | No extra tools |

## Install on macOS

1. Download and unzip [the latest source](https://github.com/stephan1994w/werk-mods/archive/refs/heads/main.zip), or clone this repository.
2. Pick a mod from the table above and check its requirements below.
3. Quit n8n Werk. In Finder, press **⌘⇧G** and paste `~/Library/Application Support/n8n Werk/`. Open the `mods` folder, or create it if it doesn’t exist.
4. Copy the **whole folder** for your chosen mod into `mods`. Don’t copy the repository itself. For example, Git Graph’s manifest should end up at `~/Library/Application Support/n8n Werk/mods/git-graph/mod.json`.
5. Reopen Werk. Review the mod’s permissions and enable it for the workspaces where you want to use it. Look for the panel named in the mod’s section below.

**Updating or rolling back?** Quit Werk and move the existing mod folder somewhere safe outside `mods`. Copy in the replacement from the latest source or a [previous version](https://github.com/stephan1994w/werk-mods/tags), then reopen Werk. Keep the old folder until you’ve checked the replacement.

## Git Graph

See where branches split and merge without leaving Werk. Filter the history by commit, author or branch, inspect file changes, and toggle remote branches. You can also fetch updates and create a branch from the current commit.

- **Copy:** [`git-graph/`](./git-graph/)
- **Set up:** Run `git --version` in Terminal to check that Git is installed. For GitHub author avatars, optionally install the [GitHub CLI](https://cli.github.com/) and run `gh auth login`.
- **Try it:** Open **Git graph** in the sidebar and select a repository. If yours isn’t listed, use **Add a repo by path** and enter the local checkout’s folder.

## Subscription Usage

See how much of your Claude and ChatGPT allowance you’ve used and when each limit resets. The sidebar footer shows weekly usage at a glance. The **Usage** panel shows the individual limits and refreshes every 10 minutes.

- **Copy:** [`subscription-usage/`](./subscription-usage/)
- **Set up:** Install the [CodexBar CLI](https://github.com/steipete/CodexBar). Run `command -v codexbar` in Terminal. The mod expects `/opt/homebrew/bin/codexbar`. If your path differs, update the executable path in the installed mod’s `host.ts` before launching Werk.
- **Try it:** Make sure CodexBar can read Claude usage through the Claude CLI and ChatGPT usage through Codex OAuth. Open **Usage** or run **Refresh subscription usage** from the command palette. An asterisk in the footer means the reading may be out of date.

## Thread Groups

Organise threads by topic, feature or priority. Each project keeps its own groups and ordering. Give a group an icon and a short code so you can spot its threads in the sidebar.

- **Copy:** [`thread-groups/`](./thread-groups/)
- **Set up:** No external tools or accounts needed.
- **Try it:** Open a thread’s menu and choose **Group → New group…**. Open **Thread groups** to filter threads, reorder them or edit a group. Deleting a group returns its threads to **Ungrouped** without deleting the threads.

## Pocketwerk

Being reworked. Installation instructions will follow.
Pocketwerk is developed directly in pocketwerk/. The snapshot script compares it but will not overwrite it. Run node pocketwerk-test.mjs before deploying. Publish only reviewed contents of pocketwerk/, never this repository, its Git history, installation state or other mods. For older versions follow the restore guide from that commit. The new version requires reconfiguration and a fresh phone pairing; check renewal separately before replacing a working install.
