# Change history

## Unreleased

### Other changes

- Added prompts for choosing, installing and updating mods through Werk, with a catalogue and manual fallback.
- Added first-use guides for Git Graph, Subscription Usage and Thread Groups.

## [Pocketwerk 1.0.0](https://github.com/stephan1994w/werk-mods/releases/tag/pocketwerk-v1.0.0) (2026-12-31)

First stable release. Changes since Preview 1:

- Send files in chunks from your phone. Pause, resume or cancel an upload without losing your draft. Supported files up to 20 MB are regular attachments. Larger files and other formats stay on your Mac, with a local path in the message.
- Continue eligible failed, interrupted or stopped turns from your phone. When context fills up, choose Condense and continue.
- Switch saved previews between Auto, Phone and Desktop layouts without reloading the page or losing form entries.
- Large saved histories retry with smaller pages. Incomplete thread lists no longer close active chats, and read-only titles follow desktop renames.
- A “Recommended” badge shows which option Werk suggests without selecting it for you.
- Bots have 48 possible robot portraits. The same robot marks their threads, even after a rename. Eyes blink unless you prefer reduced motion.
- If Werk briefly disconnects, Pocketwerk retries automatically and keeps your chat and draft open.
- Android Back and the app’s Back button both ask before discarding a draft, an attachment or an unfinished answer.
- Quick replies now appear in both live and read-only chats. Messages taken back on the desktop disappear from both.
- Opening a saved thread loads its recent messages even if you haven’t opened it on your Mac. You don’t need to send a message first.
- Read-only chats keep the same message in view as the 40-message window moves. If that message drops out, you’ll see the oldest one still available. At the bottom, new messages stay in view.
- Messages from bots, schedules and other threads no longer say “You”. Older messages with no known author say “Prompt”.
- Amber means work stopped because the context filled up, the step limit was reached or the run was interrupted. Red means the run failed.
- Back from New returns to the tab and workspace you came from. Screen readers can now identify the Back button.
- You can use Tab and Enter to open the attachment picker.

## [6bfc9cd](https://github.com/stephan1994w/werk-mods/commit/6bfc9cd)

- Pocketwerk supports Tailscale and WireGuard browser access, plus Android installation over Tailscale HTTPS. An already paired browser can switch to HTTPS from Settings.
- Pocketwerk hides archived threads, identifies bot conversations and opens saved previews from inline cards. System bar colours follow the theme where supported.

## [Original snapshot](https://github.com/stephan1994w/werk-mods/tree/baseline-2026-12-29)

- Backed up Git Graph, Pocketwerk, Subscription Usage and Thread Groups.
