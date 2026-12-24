# Kiwi Remote Bridge

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/jrijdnxjc-art/bassam222)

A secure, self-hosted bridge for controlling a compatible Android browser from a web dashboard, with a future ChatGPT API integration.

## Project status

The initial server, dashboard, browser extension, and Render Blueprint are in this repository. The service is not live yet; an account owner must approve the first Render deployment.

## Deploy

Use the **Deploy to Render** button above, sign in to Render, connect this public GitHub repository, review the Blueprint, and approve the free prototype service. Render generates the administrator token automatically. Copy that value from the service's Environment page and use it to unlock the dashboard.

The free Render web service is for testing only. It can sleep after 15 minutes without inbound traffic and take about a minute to wake up. It is not an always-on production host.

## Planned components

- `server/`: Node.js API, device pairing, command queue, and dashboard.
- `extension/`: browser extension that pairs with the server and controls the active tab.
- `render.yaml`: Render deployment definition.

## Security boundaries

The first version supports reading active-tab title, URL and visible page text, navigation, CSS-selector clicks, ordinary non-password form entry, and scrolling. It does not intentionally read cookies, saved passwords, OTPs, or password fields, and does not expose arbitrary JavaScript execution.

The extension currently requests broad HTTP/HTTPS host access so it can operate across sites. Only pair it with a server you control, keep the administrator and device tokens private, and remove/disable the extension when you are not using it.

ChatGPT is not connected to a running browser yet. That integration is a later step after the bridge is live and tested.
