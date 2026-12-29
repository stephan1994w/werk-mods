# n8n Werk mods

Pick a mod in Werk, or name the one you want. Each mod is a complete folder with no build step.

## Install with Werk on macOS

Copy this into a Werk chat:

```text
Show me the mods in https://github.com/stephan1994w/werk-mods using mods.json. Let me choose which to install. Use INSTALL.md as a reference, check requirements and explain permissions before asking me to approve. Back up existing versions, install only my choices and verify each one.
```

**Just want Pocketwerk?**

```text
Help me install Pocketwerk from https://github.com/stephan1994w/werk-mods. Review the code, requirements and permissions with me before installing. Use INSTALL.md as a reference, back up any existing copy, verify the mod and walk me through connecting my phone.
```

Werk needs access to the repository and permission to write to your Mac’s mods folder. If it can’t fetch the repo, [download the ZIP](https://github.com/stephan1994w/werk-mods/archive/refs/heads/main.zip), unzip it and give Werk the folder. You can also [install manually](#manual-install-on-macos). Only install code you trust. Mods can run code on your Mac.

## Available mods

| Mod | What it adds | Requires |
| --- | --- | --- |
| [Pocketwerk](#pocketwerk) | **Take Werk with you.** Start a thread on your phone, follow live progress, chat with bots and try out interactive previews. Approve the next step without going back to your Mac. | Tailscale or WireGuard. Android installation requires Tailscale. |
| [Git Graph](#git-graph) | A visual history of commits, branches and merges | Git |
| [Subscription Usage](#subscription-usage) | Claude and ChatGPT usage limits and reset times | CodexBar CLI |
| [Thread Groups](#thread-groups) | Custom groups and sidebar badges for each project | No extra tools |

## Check for updates

```text
Compare my installed mods with https://github.com/stephan1994w/werk-mods using INSTALL.md as a reference. Show changes, new permissions and any local edits. Don’t change anything until I choose updates. Back up each approved mod and verify it after updating.
```

[Change history](./CHANGELOG.md) | [Install and recovery guide](./INSTALL.md)

## Manual install on macOS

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

Pocketwerk lets you use Werk from your phone’s browser while your Mac runs the work. Check a thread, follow tool progress or see what’s queued. With full access you can also start threads, chat with bots, send files and respond to supported approvals. Some cards and approvals still need the Mac.

**First time? Choose Tailscale.** You don’t need to configure your router, set up a public URL or install a separate Pocketwerk app on your phone. This is a macOS preview. Keep Werk open and your Mac awake while you’re using it.

### 1. Install Pocketwerk on your Mac

Use the [Pocketwerk prompt](#install-with-werk-on-macos) or [copy the folder manually](#manual-install-on-macos). Leave the optional **EE Hub** setting blank for a new install. Open **Pocketwerk** in the sidebar. Phone access is still off.

### 2. Connect your Mac and phone

1. Install [Tailscale](https://tailscale.com/download) on **both** devices. Sign in to the same private Tailscale network and connect both devices.
2. In the Pocketwerk sidebar on your Mac, choose **Tailscale**. If you connected after opening the panel, refresh the device list.
3. Check that the detected Mac address matches the VPN IP shown in Tailscale on your Mac. Choose your online phone. If Pocketwerk already selected one, check the device name before continuing.

<details>
<summary>Prefer WireGuard? Follow these steps instead of Tailscale.</summary>

1. Install [WireGuard](https://www.wireguard.com/install/) on both devices and choose **WireGuard** in the Pocketwerk sidebar.
2. If you already have a private IPv4 tunnel between them, turn it on at both ends. Otherwise choose **Ask Werk to help set up WireGuard** to open a draft you can review. **Prepare both profiles** requires a reachable home endpoint and an available UDP port forwarded to the same UDP port on the Mac.
3. If you generated profiles, import `Pocketwerk.conf` on your Mac and scan the profile QR **inside the WireGuard app** on your phone. Keep the profiles and QR private. Close the local setup page, remove the temporary files and activate both tunnels.
4. Test the tunnel on mobile data and check for a recent handshake in WireGuard. Refresh Pocketwerk. Verify the Mac’s tunnel IP and enter the phone’s IPv4 address from **Interface → Addresses**, without the `/32` suffix.
5. Continue below. The next QR pairs your browser, not the VPN.

</details>

### 3. Choose access and pair your browser

| Phone access | What it allows |
| --- | --- |
| **Read only** | View threads and their history. Choose this if you only want to check progress. |
| **Full access** (preselected) | Also send messages and files, start threads, use all bots and respond to supported approvals with your Mac’s permissions. |

1. Review workspace access and choose a mode. For Tailscale, click **Enable and show QR**. For WireGuard, click **Enable phone access**, then **Show pairing QR**. Confirm on the Mac when prompted.
2. Scan the QR with your phone’s **regular camera** and open the link in your usual browser. Don’t use the WireGuard scanner here. If scanning fails, choose **Use a code instead** and follow the prompts.
3. Open a familiar thread on your phone and check that you can see its latest messages. Bookmark the page once paired. Next time, connect the VPN and open the bookmark in the same browser.

**Keep the connection private.** Browser mode uses HTTP inside your encrypted VPN. Installation mode adds HTTPS. Only open it with that VPN connected. Never forward TCP ports 43871 or 43873 or expose Pocketwerk through a public proxy. Pair only a browser you trust.

The chat header shows the thread and workspace. To open a saved HTML preview, tap its card in the conversation. **Close** returns to the same chat.

### Install on Android (Tailscale only)

WireGuard supports browser access, not this installation flow. Keep Tailscale connected and Werk running. The app doesn’t store chats for offline use.

**Already paired on Android?** With one trusted browser and Tailscale HTTPS certificates enabled, open Pocketwerk **Settings → Set up Android installation**. Review the public hostname, then tap **Switch to HTTPS**. Stay in the same Chrome tab. A single-use link expires after two minutes. The old address stays active until the new page verifies its secure cookie. If the new page won't load, go back and retry. After confirmation, bookmark the new address and use Chrome’s **Add to Home screen → Install**. No QR scan is needed. This flow uses private TCP 43873; allow it only inside Tailscale, never on your router.

1. Check your Mac’s Tailscale name first. Enable MagicDNS and HTTPS certificates in [Tailscale DNS](https://login.tailscale.com/admin/dns). Certificate records publicly list the hostname, not your chats. No Serve, Funnel or public port is needed.
2. In the Mac sidebar choose **Enable Android installation**, or select **Android installation (HTTPS)** during Tailscale setup. Confirm the hostname and permissions. Switching from the Mac sidebar revokes old pairings.
3. Scan the new QR with your phone camera and open the HTTPS link in Android Chrome. In Pocketwerk Settings choose **Install Pocketwerk** when offered, or use Chrome’s **Add to Home screen → Install**. A shortcut alone isn’t a standalone installation.

Pocketwerk requests edge-to-edge display and suggests system bar colours that match Home or chat in light and dark mode. Android and Chrome decide whether the bars are transparent. After a mod update, close and reopen the app to load the new version.

Pocketwerk checks the certificate daily while connected and requests renewal with less than 14 days remaining. If HTTPS fails, check Tailscale DNS and the Mac name. A renamed Mac needs a new setup. Pocketwerk never falls back to HTTP automatically.

### If something doesn’t work

| Problem | What to try |
| --- | --- |
| No Mac tunnel or phone listed | Open the VPN on both devices, check they’re connected to the same private network, then click **Check again** or refresh. |
| The pairing link expired | Generate a fresh QR or code. Pairing is single use and expires after two minutes or five failed attempts. |
| The page won’t load away from home | Check the Mac is awake, Werk is running and the phone VPN is connected. In **Connection details**, check that mobile access is listening. For Tailscale, check that network rules allow the phone to reach the Mac. |
| You can read but can’t reply | Check whether **Read only** is selected. Use **Edit access or connection** to change it. Confirming a replacement unpairs existing browsers, so pair again. |
| You’re asked to pair again | Trust is stored in a browser cookie and expires after 30 inactive days. Changing browsers or clearing cookies also requires pairing again. |

**Lost your phone?** In the Mac sidebar, choose **Revoke** next to the paired browser, or **Disable and unpair** to turn off phone access entirely.

For older installations, reconfigure the connection and pair again. See the [Pocketwerk notes](./pocketwerk/README.md) for legacy EE Hub renewal, attachment limits and supported features.

<details>
<summary>Maintainer notes</summary>

`pocketwerk/` is the source of truth. The snapshot script compares it but will not overwrite it. Run `node pocketwerk-test.mjs` before deploying. Publish only reviewed contents of pocketwerk/, never this repository, its Git history, installation state or other mods. For older versions follow the restore guide from that commit. The new version requires reconfiguration and a fresh phone pairing; check renewal separately before replacing a working install.

</details>
