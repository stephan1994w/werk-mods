# Pocketwerk for macOS 1.0.0

Open the Pocketwerk sidebar in Werk. Leave Werk open and your Mac awake. Access is off until you confirm. Use one private VPN, not a public proxy. Never forward TCP 43871 or 43873.

* **Tailscale:** install on both devices and sign into the same private network. Refresh to detect your phone. A single online phone is preselected. Otherwise select an online device. Network policy must allow the phone to reach your Mac. No Serve or Funnel required.
* **WireGuard:** use an existing private IPv4 tunnel or ask Werk for a walkthrough. Preparing profiles requires your home endpoint and an available UDP port forwarded to the same port on your Mac. Check for address conflicts and carrier NAT. Import the Mac file, scan the private phone QR inside WireGuard, close the local page, and remove the temporary files. The files are restricted to your Mac account; cleanup runs after ten minutes or normal shutdown. A crash may leave files behind. Never send the files or QR to anyone. Test the handshake on mobile data.

Check the VPN address matches your Mac app; tunnel detection alone does not identify the provider. Full access is preselected. Choose Read only if preferred, review workspace access, then enable. Read-only shares thread history; full access includes messages, files, all bots and supported approvals with your Mac permissions. New workspaces follow Werk permissions. Pair with your phone camera, not the VPN scanner. Pairing codes expire after two minutes or five attempts. With Tailscale, choose Enable and show QR. Confirm once on the Mac, then scan and open the link. The sidebar updates automatically. Use Switch VPN or Edit access or connection to change settings. Confirming a replacement unpairs all browsers.

The chat header shows the thread and workspace. To open a saved HTML preview, tap its card in the conversation. Choose **Auto**, **Phone** or **Desktop** to resize the preview without reloading it. **Close** returns to the same chat.

### Install on Android (Tailscale only)

WireGuard supports browser access, not this installation flow. Keep Tailscale connected and Werk running. The app doesn’t store chats for offline use.

**Already paired on Android?** With one trusted browser and Tailscale HTTPS certificates enabled, open Pocketwerk **Settings → Set up Android installation**. Review the public hostname, then tap **Switch to HTTPS**. Stay in the same Chrome tab. A single-use link expires after two minutes. The old address stays active until the new page verifies its secure cookie. If the new page won't load, go back and retry. After confirmation, bookmark the new address and use Chrome’s **Add to Home screen → Install**. No QR scan is needed. This flow uses private TCP 43873; allow it only inside Tailscale, never on your router.

1. Check your Mac’s Tailscale name first. Enable MagicDNS and HTTPS certificates in [Tailscale DNS](https://login.tailscale.com/admin/dns). Certificate records publicly list the hostname, not your chats. No Serve, Funnel or public port is needed.
2. In the Mac sidebar choose **Enable Android installation**, or select **Android installation (HTTPS)** during Tailscale setup. Confirm the hostname and permissions. Switching from the Mac sidebar revokes old pairings.
3. Scan the new QR with your phone camera and open the HTTPS link in Android Chrome. In Pocketwerk Settings choose **Install Pocketwerk** when offered, or use Chrome’s **Add to Home screen → Install**. A shortcut alone isn’t a standalone installation.

Pocketwerk requests edge-to-edge display and suggests system bar colours that match Home or chat in light and dark mode. Android and Chrome decide whether the bars are transparent. After a mod update, close and reopen the app to load the new version.

Pocketwerk checks the certificate daily while connected and requests renewal with less than 14 days remaining. If HTTPS fails, check Tailscale DNS and the Mac name. A renamed Mac needs a new setup. Pocketwerk never falls back to HTTP automatically.

In browser-only mode, HTTP is protected by the VPN, not TLS. Only open the address with the intended VPN active. Trust uses a browser cookie, not a hardware key. It expires after 30 inactive days or revocation. Avoid untrusted devices and shared networks. Only one Mac VPN address and phone peer are accepted.

Legacy EE Hub renewal is optional and separate. Previously migrated installations can retain the gateway identifier locally. Renewal requires WireGuard mode. Leave the gateway secret blank unless maintaining an existing compatible EE mapping. Setting it activates checks for the fixed UDP 51822 → 51820 mapping on a matching home gateway. Pause renewal separately from phone access. New profiles do not require this feature.

Mobile updates use an authenticated, thread-scoped POST stream. Tool titles, summaries, file names and supported structured cards are shown, not raw tool payloads. Some card types, artifacts and desktop-only approvals require the Mac. Card replies populate a draft for review. HTTPS links open in a sandboxed viewer; some sites require Chrome instead.

## Continuing a turn

Full-access chats can show Continue for the latest failed, interrupted or stopped turn. Context limits show Condense and continue. This uses Werk’s thread-specific resume intent and leaves your draft untouched. Requests that need sign-in or sandbox recovery may require the Mac.

## Phone uploads

Choose one file and write a message. Sending transfers the file over your paired connection in 1 MB pieces. You can pause, resume or cancel before the message is sent. Keep the tab open. If the network drops, Pocketwerk checks how much arrived before retrying. After repeated failures tap Resume. Closing the tab, restarting Werk or an hour of inactivity can require starting again.

PNG, JPEG, PDF, TXT and Markdown files up to 20 MB become regular Werk attachments. Larger files and other formats stay in a private folder under `~/Pocketwerk Uploads` on your Mac. The message includes the local path, not the file contents. Your agent still needs permission to read that location and support for the file type. Remove saved files manually when no longer needed.

One transfer per paired browser can run at a time. Pocketwerk checks free space before and during upload and leaves 512 MB free. Cancelling keeps your draft. Incomplete uploads expire after an hour without activity. Uploading does not open or run a file.

## Models, context and subscriptions

With Full access, tap the model above the composer in a regular thread. The percentage shows the last token count reported by Werk against the current context window, not subscription usage. Pick a model before your first message, or switch after an existing response ends. Switching an existing thread also changes Werk’s default for new threads and resets that thread’s effort, speed and context settings. Pocketwerk asks before switching. Model usage may be billed by the selected provider.

In Settings, subscription status reflects Werk’s saved status, not a live sign-in test. To reconnect an existing ChatGPT account over Tailscale HTTPS, tap Reconnect, then Open OpenAI. Sign in with the same account. The browser may show an unreachable local page. Within ten minutes copy the full return address from the browser into the private field in Pocketwerk and tap Finish reconnecting. Never share it in chat. Werk handles authorization on the Mac. Claude Code sign-in still requires the Mac. You can switch to another configured model from your phone instead.

## Desktop integration

Pocketwerk uses the local Werk host API v3 socket for workspace indexing, selected model and subscription metadata, confirmed model changes, and the built-in ChatGPT sign-in flow. It does not forward the socket or return raw settings. The queue tray listens passively to queueChanged notifications. The listWorkspaceThreads query excludes archived threads. Until the index loads, regular threads stay hidden. Queues already present before a connection or restart appear after the next change. Queue data is held in memory only for enabled chat scopes. Up to 100 items, 12,000 characters and 20 filenames per item. The paired phone can request current queued thread copies only: PNG, JPEG or WebP (3 MiB), or UTF-8 TXT, MD, CSV and JSON (256 KiB). Other attachments are listed by name.
