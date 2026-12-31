# Pocketwerk

**Take n8n Werk with you.** Check which threads are running, open a preview and answer a question from your phone. Your Mac keeps doing the work.

[Install with Werk](#install-with-werk) &nbsp; | &nbsp; [Download Pocketwerk only](https://github.com/stephan1994w/werk-mods/releases/download/pocketwerk-v1.0.0/pocketwerk.zip) &nbsp; | &nbsp; [Other Werk mods](#other-werk-mods)

Pocketwerk is an unofficial macOS mod. You’ll need n8n Werk running on an awake Mac, a phone browser and a private connection through [Tailscale](https://tailscale.com/download) or [WireGuard](https://www.wireguard.com/install/). No separate phone app required.

<a id="install-with-werk-on-macos"></a>

## Install with Werk

Paste this into a Werk chat. You don’t need to install the other mods.

```text
Install only Pocketwerk from https://github.com/stephan1994w/werk-mods/tree/main/pocketwerk. Follow INSTALL.md in the repo root. Review the code and permissions with me before installing, back up any existing copy, verify it works and help me pair my phone.
```

<p align="center">
  <img src="docs/images/home.png" width="270" alt="Pocketwerk home showing running threads, a pending decision, bots and workspaces">
  &nbsp;&nbsp;
  <img src="docs/images/thread.png" width="270" alt="A thread with a branch menu preview and a choice of actions to keep">
</p>

<details>
<summary>Prefer to install manually? Download just Pocketwerk.</summary>

1. [Download pocketwerk.zip (v1.0.0)](https://github.com/stephan1994w/werk-mods/releases/download/pocketwerk-v1.0.0/pocketwerk.zip) and unzip it. Review the code before installing. Mods can run code on your Mac.
2. Quit Werk. In Finder press **⌘⇧G** and open `~/Library/Application Support/n8n Werk/`. Create a `mods` folder if needed.
3. Move any existing `pocketwerk` folder somewhere safe outside `mods` first. Copy the extracted `pocketwerk` folder into `mods`. Check that `mods/pocketwerk/mod.json` exists.
4. Reopen Werk, review permissions and enable Pocketwerk for your chosen workspaces.

</details>

## Pair your phone

1. **Connect both devices.** Install [Tailscale](https://tailscale.com/download) on your Mac and phone. Sign in to the same private network and connect both devices.
2. **Select your phone.** Open **Pocketwerk** in the Werk sidebar and choose **Tailscale**. Check the Mac’s VPN address and the selected phone. Refresh if needed.
3. **Choose access.** Review the workspaces. **Read only** lets you follow threads. **Full access** is preselected and also lets you send files and messages, start threads, use bots and respond to supported approvals with your Mac’s permissions.
4. **Pair.** Click **Enable and show QR**, confirm on your Mac and scan with your phone’s camera. Open a familiar thread and bookmark the page in that browser. Some approvals still need your Mac.

**Keep it private.** Browser mode uses HTTP inside the encrypted VPN. Never expose Pocketwerk through a public proxy or forward TCP ports 43871 or 43873. To disconnect a browser, choose **Revoke** in the Mac sidebar.

<details>
<summary>Prefer WireGuard? Follow these steps instead of Tailscale.</summary>

1. Install [WireGuard](https://www.wireguard.com/install/) on both devices and choose **WireGuard** in the Pocketwerk sidebar.
2. If you already have a private IPv4 tunnel between them, turn it on at both ends. Otherwise choose **Ask Werk to help set up WireGuard** to open a draft you can review. **Prepare both profiles** requires a reachable home endpoint and an available UDP port forwarded to the same UDP port on the Mac.
3. If you generated profiles, import `Pocketwerk.conf` on your Mac and scan the profile QR **inside the WireGuard app** on your phone. Keep the profiles and QR private. Close the local setup page, remove the temporary files and activate both tunnels.
4. Test the tunnel on mobile data and check for a recent handshake in WireGuard. Refresh Pocketwerk. Verify the Mac’s tunnel IP and enter the phone’s IPv4 address from **Interface → Addresses**, without the `/32` suffix.
5. Review workspace access and choose Read only or Full access. Click **Enable phone access**, then **Show pairing QR**. Scan with your regular phone camera, not the VPN scanner.

</details>

[Install on Android](./pocketwerk/README.md#install-on-android-tailscale-only) (Tailscale HTTPS) &nbsp; | &nbsp; [Features and limitations](./pocketwerk/README.md)

<details>
<summary>Having trouble connecting?</summary>

| Problem | What to try |
| --- | --- |
| No Mac tunnel or phone listed | Open the VPN on both devices, check they’re connected to the same private network, then click **Check again** or refresh. |
| The pairing link expired | Generate a fresh QR or code. Pairing is single use and expires after two minutes or five failed attempts. |
| The page won’t load away from home | Check the Mac is awake, Werk is running and the phone VPN is connected. In **Connection details**, check that mobile access is listening. For Tailscale, check that network rules allow the phone to reach the Mac. |
| You can read but can’t reply | Check whether **Read only** is selected. Use **Edit access or connection** to change it. Confirming a replacement unpairs existing browsers, so pair again. |
| You’re asked to pair again | Trust is stored in a browser cookie and expires after 30 inactive days. Changing browsers or clearing cookies also requires pairing again. |

**Lost your phone?** In the Mac sidebar, choose **Revoke** next to the paired browser, or **Disable and unpair** to turn off phone access entirely.

</details>

## Other Werk mods

Each mod works on its own. Choose one below and copy its name into the prompt.

| Mod | What it adds | Requires |
| --- | --- | --- |
| [Git Graph](./git-graph/) | A visual history of commits, branches and merges | Git |
| [Subscription Usage](./subscription-usage/) | Claude and ChatGPT usage limits and reset times | CodexBar CLI |
| [Thread Groups](./thread-groups/) | Custom groups and sidebar badges for each project | No extra tools |

```text
Install only Git Graph from https://github.com/stephan1994w/werk-mods. Follow INSTALL.md, explain requirements and permissions before asking for approval, back up any existing copy and verify the installation.
```

<details>
<summary>Git Graph setup</summary>

See where branches split and merge without leaving Werk. Filter the history by commit, author or branch, inspect file changes, and toggle remote branches. You can also fetch updates and create a branch from the current commit.

- **Copy:** [`git-graph/`](./git-graph/)
- **Set up:** Run `git --version` in Terminal to check that Git is installed. For GitHub author avatars, optionally install the [GitHub CLI](https://cli.github.com/) and run `gh auth login`.
- **Try it:** Open **Git graph** in the sidebar and select a repository. If yours isn’t listed, use **Add a repo by path** and enter the local checkout’s folder.

</details>

<details>
<summary>Subscription Usage setup</summary>

See how much of your Claude and ChatGPT allowance you’ve used and when each limit resets. The sidebar footer shows weekly usage at a glance. The **Usage** panel shows the individual limits and refreshes every 10 minutes.

- **Copy:** [`subscription-usage/`](./subscription-usage/)
- **Set up:** Install the [CodexBar CLI](https://github.com/steipete/CodexBar). Run `command -v codexbar` in Terminal. The mod expects `/opt/homebrew/bin/codexbar`. If your path differs, update the executable path in the installed mod’s `host.ts` before launching Werk.
- **Try it:** Make sure CodexBar can read Claude usage through the Claude CLI and ChatGPT usage through Codex OAuth. Open **Usage** or run **Refresh subscription usage** from the command palette. An asterisk in the footer means the reading may be out of date.

</details>

<details>
<summary>Thread Groups setup</summary>

Organise threads by topic, feature or priority. Each project keeps its own groups and ordering. Give a group an icon and a short code so you can spot its threads in the sidebar.

- **Copy:** [`thread-groups/`](./thread-groups/)
- **Set up:** No external tools or accounts needed.
- **Try it:** Open a thread’s menu and choose **Group → New group…**. Open **Thread groups** to filter threads, reorder them or edit a group. Deleting a group returns its threads to **Ungrouped** without deleting the threads.

</details>

## Manual install on macOS

1. Download and unzip [the latest source](https://github.com/stephan1994w/werk-mods/archive/refs/heads/main.zip), or clone this repository.
2. Pick a mod and check its requirements above.
3. Quit n8n Werk. In Finder, press **⌘⇧G** and paste `~/Library/Application Support/n8n Werk/`. Open the `mods` folder, or create it if it doesn’t exist.
4. Copy the **whole folder** for your chosen mod into `mods`. Don’t copy the repository itself. For example, Git Graph’s manifest should end up at `~/Library/Application Support/n8n Werk/mods/git-graph/mod.json`.
5. Reopen Werk. Review the mod’s permissions and enable it for the workspaces where you want to use it. Open the mod’s sidebar panel.

**Updating or rolling back?** Quit Werk and move the existing mod folder somewhere safe outside `mods`. Copy in the replacement from the latest source or a [previous version](https://github.com/stephan1994w/werk-mods/tags), then reopen Werk. Keep the old folder until you’ve checked the replacement.

## Check for updates

```text
Compare my installed mods with https://github.com/stephan1994w/werk-mods using INSTALL.md as a reference. Show changes, new permissions and any local edits. Don’t change anything until I choose updates. Back up each approved mod and verify it after updating.
```

[Change history](./CHANGELOG.md) | [Install and recovery guide](./INSTALL.md)

<details>
<summary>Maintainer notes</summary>

`pocketwerk/` is the source of truth. The snapshot script compares it but will not overwrite it. Run `node pocketwerk-test.mjs` before deploying. Publish only reviewed contents of pocketwerk/, never this repository, its Git history, installation state or other mods. For older versions follow the restore guide from that commit. The new version requires reconfiguration and a fresh phone pairing; check renewal separately before replacing a working install.

</details>
