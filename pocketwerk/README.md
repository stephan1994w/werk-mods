# Pocketwerk for macOS · preview build

Open the Pocketwerk sidebar in Werk. Leave Werk open and your Mac awake. Access is off until you confirm. Use one private VPN, not a public proxy. Never forward TCP 43871.

* **Tailscale:** install on both devices and sign into the same private network. Refresh to detect your phone. A single online phone is preselected. Otherwise select an online device. Network policy must allow the phone to reach your Mac. No Serve or Funnel required.
* **WireGuard:** use an existing private IPv4 tunnel or ask Werk for a walkthrough. Preparing profiles requires your home endpoint and an available UDP port forwarded to the same port on your Mac. Check for address conflicts and carrier NAT. Import the Mac file, scan the private phone QR inside WireGuard, close the local page, and remove the temporary files. The files are restricted to your Mac account; cleanup runs after ten minutes or normal shutdown. A crash may leave files behind. Never send the files or QR to anyone. Test the handshake on mobile data.

Check the VPN address matches your Mac app; tunnel detection alone does not identify the provider. Full access is preselected. Choose Read only if preferred, review workspace access, then enable. Read-only shares thread history; full access includes messages, files, all bots and supported approvals with your Mac permissions. New workspaces follow Werk permissions. Pair with your phone camera, not the VPN scanner. Pairing codes expire after two minutes or five attempts. Refresh the sidebar after scanning. Disable and unpair before changing networks or devices.

HTTP is protected by the VPN, not TLS. Only open the address with the intended VPN active. Trust uses a browser cookie, not a hardware key. It expires after 30 inactive days or revocation. Avoid untrusted devices and shared networks. Only one Mac VPN address and phone peer are accepted. This is a browser app, not an offline installation.

Legacy EE Hub renewal is optional and separate. Leave the gateway secret blank unless maintaining an existing compatible EE mapping. Setting it activates checks for the fixed UDP 51822 → 51820 mapping on a matching home gateway. Pause renewal separately from phone access. New profiles do not require this feature.

Mobile updates use an authenticated, thread-scoped POST stream. Tool titles, summaries, file names and supported structured cards are shown, not raw tool payloads. Some card types, artifacts and desktop-only approvals require the Mac. Card replies populate a draft for review. HTTPS links open in a sandboxed viewer; some sites require Chrome instead.

The queue tray listens passively to local Werk host API v3 queueChanged notifications, never sending socket commands. Queues already present before a connection or restart appear after the next change. Queue data is held in memory only for enabled chat scopes. Up to 100 items, 12,000 characters and 20 filenames per item. The paired phone can request current queued thread copies only: PNG, JPEG or WebP (3 MiB), or UTF-8 TXT, MD, CSV and JSON (256 KiB). Other attachments are listed by name.
