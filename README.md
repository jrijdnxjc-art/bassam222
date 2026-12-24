# Kiwi Remote Bridge

A secure, self-hosted bridge for controlling a compatible Android browser from a web dashboard, with a future ChatGPT API integration.

## Project status

Initial scaffold. The browser extension and server are being built in this repository. ChatGPT is not connected to a running browser yet.

## Planned components

- `server/`: Node.js API, pairing, command queue, and dashboard.
- `extension/`: browser extension that pairs with the server and controls the active tab.
- `docs/`: deployment and API documentation.

## Security boundaries

The first version is designed for explicit browser actions: inspect the active tab's title/URL/visible text, navigate, click selected page elements, fill ordinary non-password fields, and scroll. It must not read cookies, saved passwords, OTPs, or password fields, and must not expose arbitrary JavaScript execution.

Use HTTPS and keep administrator/device tokens private. Pairing codes should be single-use and short-lived.
