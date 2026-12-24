# Browser extension

This Manifest V3 extension pairs with the bridge server using a five-minute single-use code.

## Install
1. Use an Android browser that explicitly supports Manifest V3 extensions and loading an unpacked extension or a ZIP package.
2. Load this directory as an extension (or package it as a ZIP if the browser requires an archive).
3. Open the extension popup, enter the public HTTPS server URL and one-time pairing code, then pair.

## Permissions
The extension needs tabs, storage, alarms and scripting. Host access is currently broad for HTTP/HTTPS pages so remote commands can inspect and operate the current tab on different sites. This is powerful: pair only with a server you control, protect your administrator token, and disconnect/remove the extension when finished.

## Command polling
The service worker uses Chrome alarms rather than an endless background loop. Delivery latency can be up to about 30 seconds and depends on the browser's extension scheduling. Android browser support varies; verify on a harmless test page first.
