# Music — Local Music Player for iPhone

A local, offline music player web app styled like **Apple Music**, optimized for iPhone.
Load songs straight from your iPhone (or any device), build a playlist instantly, and play
them with lock-screen controls. Nothing is uploaded — everything stays on your device.

## Features

- 🎵 Load audio files from your iPhone (`mp3`, `m4a`, `aac`, `wav`, `flac`, `ogg`, `opus`, …)
- 🍎 Apple Music–style UI: library list, mini player, full-screen Now Playing, blurred artwork background
- 🏷️ Reads ID3 tags — title, artist, album, and embedded album art
- ⏯️ Play / pause / next / prev, shuffle, repeat (off / all / one), scrubbing, volume
- 🔒 Lock-screen & Control Center controls via the Media Session API
- 📲 Installable as a home-screen app (PWA), works offline after first load
- 🌙 Dark, edge-to-edge design with iPhone safe-area support

## Run it

You need a way to serve the folder. The simplest option (Node is already installed):

```bash
node server.js
```

This prints two URLs, e.g.:

```
On this Mac:  http://localhost:8080
On iPhone:    http://192.168.1.42:8080   (same Wi-Fi)
```

Open the **iPhone** URL in Safari on your iPhone (Mac and iPhone must be on the same Wi-Fi).

> Python alternative: `python3 -m http.server 8080`

## How to load your music on iPhone

> ⚠️ **About "loading a directory":** iOS Safari does **not** allow a website to keep
> persistent access to a folder (the File System Access API and folder-picking are not
> supported on iPhone). The native iOS way is to pick the files from the **Files app**:

1. Tap **Add Music** (or the **+** in the top right).
2. The iOS file picker opens → tap **Browse** and navigate to your music folder
   (e.g. *On My iPhone*, iCloud Drive, or a connected drive).
3. Tap **Select** (top right) → tap **Select All** → **Open**.
4. All songs load into your library and a playlist is built automatically.

Tap any song to play, or use **Shuffle** to play everything in random order.

On **desktop or Android Chrome**, the picker selects a whole folder directly.

## Install to the Home Screen (recommended)

In Safari on iPhone: tap **Share** → **Add to Home Screen**. Launching from the home-screen
icon runs it full-screen like a native app, with offline support.

> Note: For full PWA/offline install, the page should be served over `https://` or
> `localhost`. Over a plain LAN IP the player still works fully; only the offline
> service-worker install is skipped by iOS.

## Files

| File | Purpose |
|------|---------|
| `index.html` | App markup |
| `styles.css` | Apple Music–style UI |
| `app.js` | Player logic, metadata, queue, Media Session |
| `sw.js` | Service worker (offline app shell) |
| `manifest.webmanifest` | PWA manifest |
| `icons/icon.svg` | App icon |
| `server.js` | Tiny zero-dependency static server |

## Privacy

100% local. Songs are read in your browser via object URLs and never leave your device.
The only network request is loading the `jsmediatags` tag-reader from a CDN on first run
(cached afterward); without it the app still works using filenames.
