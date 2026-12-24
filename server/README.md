# Deploy the bridge

## Requirements
- Node.js 20 or newer
- A hosting provider that runs a persistent Node.js web service
- A public HTTPS URL
- A long random `ADMIN_TOKEN` (32+ characters)

## Start locally
From this directory:

```sh
cd server
ADMIN_TOKEN="replace-with-a-long-random-secret" npm start
```

Open `http://localhost:3000`. For a hosted deployment, set the same command as the start command and configure `ADMIN_TOKEN` as a secret environment variable. Set `PORT` only if your host requires it.

## Pair the Android extension
1. Open the hosted dashboard over HTTPS.
2. Enter the admin token and unlock it.
3. Generate a one-time pairing code.
4. Install the `extension/` directory in a compatible browser that supports unpacked extensions and Manifest V3.
5. Open the extension popup, enter the HTTPS server URL and pairing code, and pair.

## Security and limitations
- Pairing codes expire after five minutes and are single-use.
- Admin and device tokens grant browser-control access; keep them private.
- Use HTTPS only for public deployments.
- This starter keeps state and queued commands in memory. A restart clears pairing and queued work.
- This is not yet connected to ChatGPT. The admin API can be integrated later using a narrowly scoped server-side credential.
- Browser support varies. The extension needs Manifest V3, `tabs`, `storage`, and `scripting` support. Test with a non-sensitive page first.
- It deliberately does not read cookies, passwords, OTPs, or browser storage.
