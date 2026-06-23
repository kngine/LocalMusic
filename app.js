'use strict';

/* ============================================================
   Local Music Player — Apple Music style, optimized for iPhone
   ============================================================ */

const AUDIO_EXT = ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus', 'alac', 'aif', 'aiff', 'caf', 'mp4'];

const state = {
  tracks: [],          // master library: {id,file,url,title,artist,album,duration,artworkUrl,track}
  queue: [],           // array of indices into tracks, in play order
  qPos: -1,            // position within queue
  shuffle: false,
  repeat: 'off',       // 'off' | 'all' | 'one'
  filter: '',
  favorites: new Set(),// set of track keys
  tab: 'library',      // 'library' | 'favorites'
};

const audio = document.getElementById('audio');

/* ---------- element refs ---------- */
const $ = (id) => document.getElementById(id);
const els = {
  songList: $('song-list'),
  empty: $('empty-state'),
  toolbar: $('toolbar'),
  countLabel: $('count-label'),
  search: $('search'),
  fileInput: $('file-input'),
  dirInput: $('dir-input'),
  mini: $('mini-player'),
  miniArt: $('mini-art'),
  miniTitle: $('mini-title'),
  miniPlay: $('mini-play'),
  miniNext: $('mini-next'),
  npSheet: $('np-sheet'),
  npBg: $('np-bg'),
  npArt: $('np-art'),
  npTitle: $('np-title'),
  npArtist: $('np-artist'),
  seek: $('seek'),
  timeCur: $('time-cur'),
  timeDur: $('time-dur'),
  playBtn: $('play-btn'),
  prevBtn: $('prev-btn'),
  nextBtn: $('next-btn'),
  shuffleBtn: $('shuffle-btn'),
  repeatBtn: $('repeat-btn'),
  volume: $('volume'),
  npFav: $('np-fav'),
  // favorites view
  libraryView: $('library-view'),
  favoritesView: $('favorites-view'),
  favList: $('fav-list'),
  favEmpty: $('fav-empty'),
  favToolbar: $('fav-toolbar'),
  favCountLabel: $('fav-count-label'),
};

/* SVG icons */
const ICON = {
  play: '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M7 5v14l12-7L7 5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M7 5h4v14H7V5zm6 0h4v14h-4V5z"/></svg>',
  playLg: '<svg viewBox="0 0 24 24" width="42" height="42"><path fill="currentColor" d="M7 5v14l12-7L7 5z"/></svg>',
  pauseLg: '<svg viewBox="0 0 24 24" width="42" height="42"><path fill="currentColor" d="M7 5h4v14H7V5zm6 0h4v14h-4V5z"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 18a3 3 0 1 1-2-2.83V6.5a1 1 0 0 1 .76-.97l9-2.25A1 1 0 0 1 18 4.25V15a3 3 0 1 1-2-2.83V8.78l-7 1.75v6.06A3 3 0 0 1 9 18z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  heartLg: '<svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z"/></svg>',
  heartLgFill: '<svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
};

/* ============================================================
   FILE LOADING
   ============================================================ */

// On desktop / Android Chrome we can pick a whole folder.
function enableDirPickerIfSupported() {
  const di = els.dirInput;
  if ('webkitdirectory' in di) {
    di.webkitdirectory = true;
    di.setAttribute('webkitdirectory', '');
    di.multiple = true;
  }
}

// Always open the multi-file picker: this reliably lets you choose individual
// audio files (mp3, m4a, …) on iPhone AND desktop. A folder picker would only
// allow selecting whole folders and would block picking a single song.
function pickFiles() {
  els.fileInput.value = '';
  els.fileInput.click();
}

// Optional: pick an entire folder (desktop / Android Chrome only — iOS ignores it).
function pickFolder() {
  if (!('webkitdirectory' in els.dirInput) || !supportsDirPicker()) {
    pickFiles();
    return;
  }
  els.dirInput.value = '';
  els.dirInput.click();
}

// iOS Safari exposes `webkitdirectory` on the element but ignores it; only
// allow the directory input on platforms that actually honor folder picking.
function supportsDirPicker() {
  const ua = navigator.userAgent;
  const isIOS = /iP(hone|ad|od)/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return !isIOS;
}

function isAudioFile(file) {
  if (file.type && file.type.startsWith('audio/')) return true;
  const ext = file.name.split('.').pop().toLowerCase();
  return AUDIO_EXT.includes(ext);
}

function addFiles(fileList) {
  const incoming = Array.from(fileList).filter(isAudioFile);
  if (!incoming.length) return;

  const startLen = state.tracks.length;
  const existing = new Set(state.tracks.map((t) => t.key));

  const added = [];
  for (const file of incoming) {
    const key = `${file.name}:${file.size}`;
    if (existing.has(key)) continue;
    existing.add(key);

    const fallbackTitle = file.name.replace(/\.[^.]+$/, '');
    const track = {
      id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2),
      key,
      file,
      url: URL.createObjectURL(file),
      title: fallbackTitle,
      artist: '',
      album: '',
      track: 0,
      duration: 0,
      artworkUrl: '',
      addedAt: Date.now(),
    };
    state.tracks.push(track);
    added.push(track);
  }

  // Sort by artist > album > track number > title for an Apple-Music-like order.
  state.tracks.sort(sortTracks);
  render();

  // Persist the raw audio + metadata so the library survives restarts.
  for (const track of added) persistTrack(track);

  // Parse tags lazily so the list shows instantly.
  for (const track of added) readTags(track);
}

/* ---------- persistence ---------- */
function trackToRecord(t) {
  return {
    id: t.id,
    key: t.key,
    blob: t.file,                // File is a Blob; stored as-is
    name: t.file ? t.file.name : t.title,
    title: t.title,
    artist: t.artist,
    album: t.album,
    track: t.track,
    duration: t.duration,
    artworkUrl: t.artworkUrl,
    addedAt: t.addedAt || Date.now(),
  };
}

function persistTrack(t) {
  if (typeof dbPutTrack !== 'function') return;
  if (!t.file) return; // restored tracks already have their blob saved
  dbPutTrack(trackToRecord(t)).catch(() => {});
}

// Re-save just the metadata for an already-stored track (after tags/duration).
function persistMeta(t) {
  if (typeof dbPutTrack !== 'function' || !t.file) return;
  dbPutTrack(trackToRecord(t)).catch(() => {});
}

async function loadLibrary() {
  if (typeof dbGetAll !== 'function') return;
  let records = [];
  try { records = await dbGetAll(); } catch (_) { return; }
  if (!records.length) return;

  for (const r of records) {
    state.tracks.push({
      id: r.id,
      key: r.key,
      file: r.blob,                       // keep blob for re-tagging if needed
      url: URL.createObjectURL(r.blob),
      title: r.title || r.name || 'Unknown',
      artist: r.artist || '',
      album: r.album || '',
      track: r.track || 0,
      duration: r.duration || 0,
      artworkUrl: r.artworkUrl || '',
      addedAt: r.addedAt || 0,
    });
  }
  state.tracks.sort(sortTracks);
  render();
}

async function removeTrack(id) {
  const idx = state.tracks.findIndex((t) => t.id === id);
  if (idx < 0) return;
  const t = state.tracks[idx];

  // If it's currently playing, stop it.
  if (currentTrack() && currentTrack().id === id) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    state.qPos = -1;
    state.queue = [];
    els.mini.hidden = true;
    closeSheet();
  }

  try { URL.revokeObjectURL(t.url); } catch (_) {}
  state.tracks.splice(idx, 1);
  if (typeof dbDelete === 'function') dbDelete(id).catch(() => {});

  // Rebuild queue indices since the array changed.
  rebuildQueueAfterMutation();
  render();
}

async function clearLibrary() {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  for (const t of state.tracks) { try { URL.revokeObjectURL(t.url); } catch (_) {} }
  state.tracks = [];
  state.queue = [];
  state.qPos = -1;
  els.mini.hidden = true;
  closeSheet();
  if (typeof dbClear === 'function') await dbClear().catch(() => {});
  render();
}

/* ============================================================
   FAVORITES
   ============================================================ */
const FAV_KEY = 'music-player-favorites';

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    if (raw) state.favorites = new Set(JSON.parse(raw));
  } catch (_) { /* ignore */ }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify([...state.favorites]));
  } catch (_) { /* ignore */ }
}

function toggleFavorite(key) {
  if (state.favorites.has(key)) state.favorites.delete(key);
  else state.favorites.add(key);
  saveFavorites();
  syncFavUI(key);
  renderFavorites();
}

// Update all heart buttons for a given track key, plus the Now Playing heart.
function syncFavUI(key) {
  const isFav = state.favorites.has(key);
  const track = state.tracks.find((t) => t.key === key);
  if (track) {
    document.querySelectorAll(`.song-row[data-id="${track.id}"] .song-fav`).forEach((btn) => {
      btn.classList.toggle('active', isFav);
      btn.innerHTML = isFav ? ICON.heartFill : ICON.heart;
    });
  }
  const cur = currentTrack();
  if (cur && cur.key === key) updateNpFav(cur);
}

function updateNpFav(t) {
  const isFav = state.favorites.has(t.key);
  els.npFav.classList.toggle('active', isFav);
  els.npFav.innerHTML = isFav ? ICON.heartLgFill : ICON.heartLg;
}

function shuffleFavorites() {
  const favs = favoriteTracks();
  if (!favs.length) return;
  state.shuffle = true;
  syncToggleUI();
  // Build a queue made only of favorite indices.
  const favIdx = favs.map((t) => state.tracks.indexOf(t));
  for (let i = favIdx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [favIdx[i], favIdx[j]] = [favIdx[j], favIdx[i]];
  }
  state.queue = favIdx;
  state.qPos = 0;
  loadAndPlay();
}

/* ============================================================
   ARTIST / ARTWORK LOOKUP (iTunes Search API via JSONP)
   Uses the song's file name to find the singer + album art,
   the same catalog Apple Music uses. No API key, no CORS issues.
   ============================================================ */
function cleanQuery(name) {
  return name
    .replace(/\.[^.]+$/, '')                 // strip extension (safety)
    .replace(/^\s*\d+[\s._-]+/, '')          // leading track numbers "01 - "
    .replace(/[_]+/g, ' ')                   // underscores -> spaces
    .replace(/\b(official|audio|video|lyrics|hd|hq|mv|m\/v|full)\b/gi, '')
    .replace(/[\(\[\{].*?[\)\]\}]/g, '')     // (Official Video) etc.
    .replace(/\s+/g, ' ')
    .trim();
}

function jsonp(url, timeout = 8000) {
  return new Promise((resolve, reject) => {
    const cb = 'itcb_' + Math.random().toString(36).slice(2);
    const script = document.createElement('script');
    let done = false;
    const cleanup = () => {
      done = true;
      delete window[cb];
      if (script.parentNode) script.parentNode.removeChild(script);
    };
    window[cb] = (data) => { if (!done) { cleanup(); resolve(data); } };
    script.onerror = () => { if (!done) { cleanup(); reject(new Error('jsonp error')); } };
    script.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb;
    document.head.appendChild(script);
    setTimeout(() => { if (!done) { cleanup(); reject(new Error('jsonp timeout')); } }, timeout);
  });
}

// Look up artist + artwork for a track whose tags didn't provide them.
async function lookupArtist(track) {
  if (track._lookedUp) return;
  track._lookedUp = true;
  if (!navigator.onLine) return;

  const term = cleanQuery(track.title);
  if (!term) return;

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=1`;
    const data = await jsonp(url);
    const r = data && data.results && data.results[0];
    if (!r) return;

    // Keep the file name as the displayed title; only fill in singer + album art.
    let changed = false;
    if (!track.artist && r.artistName) { track.artist = r.artistName; changed = true; }
    if (!track.album && r.collectionName) { track.album = r.collectionName; }
    // Use high-res Apple artwork only if the song has no embedded art.
    if (!track.artworkUrl && r.artworkUrl100) {
      track.artworkUrl = r.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.');
      changed = true;
    }
    if (changed) { refreshTrack(track); persistMeta(track); }
  } catch (_) { /* offline or no match — leave as Unknown Artist */ }
}

// Kick off artist lookups for any tracks still missing an artist.
function lookupMissingArtists() {
  state.tracks.filter((t) => !t.artist && !t._lookedUp).slice(0, 50).forEach((t) => lookupArtist(t));
}

function rebuildQueueAfterMutation() {
  const cur = currentTrack();
  if (!cur) { state.queue = []; state.qPos = -1; return; }
  // Keep current track, rebuild a simple in-order queue around it.
  const curIdx = state.tracks.findIndex((t) => t.id === cur.id);
  if (curIdx < 0) { state.queue = []; state.qPos = -1; return; }
  buildQueue(curIdx);
}

function sortTracks(a, b) {
  return (a.artist || '~').localeCompare(b.artist || '~') ||
    (a.album || '~').localeCompare(b.album || '~') ||
    (a.track - b.track) ||
    a.title.localeCompare(b.title);
}

/* ---------- ID3 / metadata via jsmediatags ---------- */
function readTags(track) {
  if (typeof window.jsmediatags === 'undefined') return;
  try {
    window.jsmediatags.read(track.file, {
      onSuccess: ({ tags }) => {
        if (!tags) return;
        // Title intentionally stays as the file name (without extension).
        if (tags.artist) track.artist = tags.artist;
        if (tags.album) track.album = tags.album;
        if (tags.track) track.track = parseInt(tags.track, 10) || 0;
        if (tags.picture) {
          const { data, format } = tags.picture;
          let bin = '';
          const chunk = 8192;
          for (let i = 0; i < data.length; i += chunk) {
            bin += String.fromCharCode.apply(null, data.slice(i, i + chunk));
          }
          track.artworkUrl = `data:${format};base64,${btoa(bin)}`;
        }
        refreshTrack(track);
        persistMeta(track);
        if (!track.artist || !track.artworkUrl) lookupArtist(track);
      },
      onError: () => { lookupArtist(track); },
    });
  } catch (_) { lookupArtist(track); }
}

// Read duration without disturbing playback, using a throwaway element.
function readDuration(track) {
  return new Promise((resolve) => {
    const a = new Audio();
    a.preload = 'metadata';
    a.src = track.url;
    a.onloadedmetadata = () => {
      track.duration = a.duration || 0;
      resolve();
    };
    a.onerror = () => resolve();
  });
}

/* ============================================================
   RENDERING
   ============================================================ */

function render() {
  const has = state.tracks.length > 0;
  els.empty.classList.toggle('hidden', has);
  els.toolbar.hidden = !has;
  els.countLabel.textContent = `${state.tracks.length} song${state.tracks.length === 1 ? '' : 's'}`;

  const f = state.filter.trim().toLowerCase();
  const visible = f
    ? state.tracks.filter((t) =>
        (t.title + ' ' + t.artist + ' ' + t.album).toLowerCase().includes(f))
    : state.tracks;

  els.songList.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const t of visible) {
    frag.appendChild(renderRow(t));
  }
  els.songList.appendChild(frag);
  updatePlayingHighlight();
  renderFavorites();
}

function favoriteTracks() {
  return state.tracks.filter((t) => state.favorites.has(t.key));
}

function renderFavorites() {
  const favs = favoriteTracks();
  const has = favs.length > 0;
  els.favEmpty.classList.toggle('hidden', has);
  els.favToolbar.hidden = !has;
  els.favCountLabel.textContent = `${favs.length} song${favs.length === 1 ? '' : 's'}`;

  els.favList.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const t of favs) frag.appendChild(renderRow(t));
  els.favList.appendChild(frag);
  updatePlayingHighlight();
}

function renderRow(t) {
  const li = document.createElement('li');
  li.className = 'song-row';
  li.dataset.id = t.id;

  const art = document.createElement('div');
  art.className = 'song-art';
  if (t.artworkUrl) art.style.backgroundImage = `url("${t.artworkUrl}")`;
  else art.innerHTML = ICON.note;

  const info = document.createElement('div');
  info.className = 'song-info';
  info.innerHTML = `<div class="song-title">${esc(t.title)}</div>`;

  const eq = document.createElement('div');
  eq.className = 'eq';
  eq.innerHTML = '<span></span><span></span><span></span>';

  const fav = document.createElement('button');
  const isFav = state.favorites.has(t.key);
  fav.className = 'song-fav' + (isFav ? ' active' : '');
  fav.setAttribute('aria-label', 'Favorite');
  fav.innerHTML = isFav ? ICON.heartFill : ICON.heart;
  fav.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(t.key); });

  const dur = document.createElement('div');
  dur.className = 'song-dur';
  dur.textContent = t.duration ? fmtTime(t.duration) : '';

  li.append(art, info, eq, dur, fav);
  li.addEventListener('click', () => playFromLibrary(t.id));
  attachLongPress(li, () => {
    if (confirm(`Remove "${t.title}" from your library?`)) removeTrack(t.id);
  });
  return li;
}

// Press-and-hold (~550ms) to remove a song, like an iOS context menu.
function attachLongPress(el, cb) {
  let timer = null;
  let fired = false;
  const start = () => {
    fired = false;
    timer = setTimeout(() => { fired = true; cb(); }, 550);
  };
  const cancel = () => { if (timer) clearTimeout(timer); timer = null; };
  el.addEventListener('touchstart', start, { passive: true });
  el.addEventListener('touchend', cancel);
  el.addEventListener('touchmove', cancel, { passive: true });
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); cancel(); cb(); });
  // Block the click that follows a long-press so we don't start playback.
  el.addEventListener('click', (e) => { if (fired) { e.stopImmediatePropagation(); fired = false; } }, true);
}

function refreshTrack(track) {
  // Update the row in place wherever it appears (library + favorites).
  const rows = document.querySelectorAll(`.song-row[data-id="${track.id}"]`);
  rows.forEach((row) => {
    const art = row.querySelector('.song-art');
    if (track.artworkUrl) { art.style.backgroundImage = `url("${track.artworkUrl}")`; art.innerHTML = ''; }
    row.querySelector('.song-title').textContent = track.title;
  });
  // If it's the current track, refresh players too.
  if (currentTrack() && currentTrack().id === track.id) updateNowPlayingUI();
}

function updatePlayingHighlight() {
  const cur = currentTrack();
  const rows = document.querySelectorAll('.song-row');
  rows.forEach((r) => {
    const on = cur && r.dataset.id === cur.id;
    r.classList.toggle('playing', !!on);
    r.classList.toggle('paused', !!on && audio.paused);
  });
}

/* ============================================================
   PLAYBACK / QUEUE
   ============================================================ */

function currentTrack() {
  if (state.qPos < 0 || state.qPos >= state.queue.length) return null;
  return state.tracks[state.queue[state.qPos]];
}

function buildQueue(startIndex) {
  const order = state.tracks.map((_, i) => i);
  if (state.shuffle) {
    // Fisher–Yates, but keep the chosen track first.
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const at = order.indexOf(startIndex);
    if (at > 0) [order[0], order[at]] = [order[at], order[0]];
    state.queue = order;
    state.qPos = 0;
  } else {
    state.queue = order;
    state.qPos = startIndex;
  }
}

function playFromLibrary(id) {
  const idx = state.tracks.findIndex((t) => t.id === id);
  if (idx < 0) return;
  buildQueue(idx);
  loadAndPlay();
}

function shuffleAll() {
  if (!state.tracks.length) return;
  state.shuffle = true;
  syncToggleUI();
  buildQueue(Math.floor(Math.random() * state.tracks.length));
  loadAndPlay();
}

function loadAndPlay() {
  const t = currentTrack();
  if (!t) return;
  audio.src = t.url;
  audio.play().catch(() => {});
  els.mini.hidden = false;
  updateNowPlayingUI();
  updatePlayingHighlight();
  setupMediaSession();
}

function togglePlay() {
  if (!currentTrack()) return;
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
}

function next(auto = false) {
  if (!state.queue.length) return;
  if (state.repeat === 'one' && auto) { audio.currentTime = 0; audio.play().catch(() => {}); return; }
  if (state.qPos < state.queue.length - 1) {
    state.qPos++;
  } else if (state.repeat === 'all' || !auto) {
    state.qPos = 0;
  } else {
    audio.pause();
    audio.currentTime = 0;
    return;
  }
  loadAndPlay();
}

function prev() {
  if (!state.queue.length) return;
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  if (state.qPos > 0) state.qPos--;
  else state.qPos = 0;
  loadAndPlay();
}

function toggleShuffle() {
  state.shuffle = !state.shuffle;
  const cur = currentTrack();
  if (cur) {
    const curIdx = state.queue[state.qPos];
    buildQueue(curIdx);
  }
  syncToggleUI();
}

function cycleRepeat() {
  state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
  syncToggleUI();
}

function syncToggleUI() {
  els.shuffleBtn.classList.toggle('active', state.shuffle);
  els.repeatBtn.classList.toggle('active', state.repeat !== 'off');
  els.repeatBtn.classList.toggle('repeat-one', state.repeat === 'one');
  const label = state.repeat === 'one' ? 'Repeat one song'
    : state.repeat === 'all' ? 'Repeat all' : 'Repeat off';
  els.repeatBtn.setAttribute('aria-label', label);
  els.repeatBtn.title = label;
}

/* ============================================================
   NOW PLAYING UI
   ============================================================ */

function updateNowPlayingUI() {
  const t = currentTrack();
  if (!t) return;
  const artist = t.artist || 'Unknown Artist';

  els.miniTitle.textContent = t.title;
  els.npTitle.textContent = t.title;
  els.npArtist.textContent = artist;
  updateNpFav(t);

  if (t.artworkUrl) {
    els.miniArt.style.backgroundImage = `url("${t.artworkUrl}")`;
    els.npArt.style.backgroundImage = `url("${t.artworkUrl}")`;
    els.npArt.innerHTML = '';
    els.npBg.style.backgroundImage = `url("${t.artworkUrl}")`;
  } else {
    els.miniArt.style.backgroundImage = '';
    els.npArt.style.backgroundImage = '';
    els.npArt.innerHTML = ICON.note;
    els.npBg.style.backgroundImage = '';
  }
  updatePlayIcons();
}

function updatePlayIcons() {
  const playing = !audio.paused;
  els.miniPlay.innerHTML = playing ? ICON.pause : ICON.play;
  els.playBtn.innerHTML = playing ? ICON.pauseLg : ICON.playLg;
  els.npSheet.classList.toggle('paused', !playing);
  updatePlayingHighlight();
  if ('mediaSession' in navigator) {
    navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }
}

function setActiveTab(name) {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.tab === name);
  });
}

function showTab(name) {
  state.tab = name;
  const fav = name === 'favorites';
  els.libraryView.hidden = fav;
  els.favoritesView.hidden = !fav;
  if (fav) renderFavorites();
  setActiveTab(name);
}

function openSheet() {
  els.npSheet.classList.add('open');
  els.npSheet.setAttribute('aria-hidden', 'false');
  setActiveTab('nowplaying');
}
function closeSheet() {
  els.npSheet.classList.remove('open');
  els.npSheet.setAttribute('aria-hidden', 'true');
  setActiveTab(state.tab);
}

/* ---------- progress ---------- */
let seeking = false;
function onTimeUpdate() {
  if (seeking) return;
  const d = audio.duration || 0;
  const c = audio.currentTime || 0;
  els.seek.value = d ? Math.round((c / d) * 1000) : 0;
  els.timeCur.textContent = fmtTime(c);
  els.timeDur.textContent = '-' + fmtTime(Math.max(0, d - c));
}

/* ============================================================
   MEDIA SESSION (lock screen / control center)
   ============================================================ */
function setupMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const t = currentTrack();
  if (!t) return;
  const artwork = t.artworkUrl
    ? [{ src: t.artworkUrl, sizes: '512x512', type: 'image/png' }]
    : [];
  navigator.mediaSession.metadata = new MediaMetadata({
    title: t.title,
    artist: t.artist || 'Unknown Artist',
    album: t.album || '',
    artwork,
  });
  navigator.mediaSession.setActionHandler('play', () => audio.play());
  navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  navigator.mediaSession.setActionHandler('previoustrack', () => prev());
  navigator.mediaSession.setActionHandler('nexttrack', () => next(false));
  try {
    navigator.mediaSession.setActionHandler('seekto', (e) => {
      if (e.seekTime != null) audio.currentTime = e.seekTime;
    });
  } catch (_) {}
}

/* ============================================================
   HELPERS
   ============================================================ */
function fmtTime(s) {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* ============================================================
   EVENT WIRING
   ============================================================ */
function wire() {
  enableDirPickerIfSupported();

  $('add-btn').addEventListener('click', pickFiles);
  $('empty-add-btn').addEventListener('click', pickFiles);
  $('shuffle-all').addEventListener('click', shuffleAll);

  // Desktop power-user shortcut: long-press / right-click Add to import a folder.
  if (supportsDirPicker()) {
    attachLongPress($('add-btn'), pickFolder);
  }

  els.fileInput.addEventListener('change', (e) => { addFiles(e.target.files); afterAdd(); });
  els.dirInput.addEventListener('change', (e) => { addFiles(e.target.files); afterAdd(); });

  setupDragAndDrop();

  els.search.addEventListener('input', (e) => { state.filter = e.target.value; render(); });

  // mini player
  els.mini.addEventListener('click', (e) => {
    if (e.target.closest('.mini-btn')) return;
    openSheet();
  });
  els.miniPlay.addEventListener('click', (e) => { e.stopPropagation(); togglePlay(); });
  els.miniNext.addEventListener('click', (e) => { e.stopPropagation(); next(false); });

  // now playing
  $('np-close').addEventListener('click', closeSheet);
  els.playBtn.addEventListener('click', togglePlay);
  els.prevBtn.addEventListener('click', prev);
  els.nextBtn.addEventListener('click', () => next(false));
  els.shuffleBtn.addEventListener('click', toggleShuffle);
  els.repeatBtn.addEventListener('click', cycleRepeat);
  els.npFav.addEventListener('click', () => {
    const t = currentTrack();
    if (t) toggleFavorite(t.key);
  });
  $('fav-shuffle').addEventListener('click', shuffleFavorites);

  // tabs
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const name = tab.dataset.tab;
      if (name === 'nowplaying') {
        if (currentTrack()) openSheet();
      } else {
        closeSheet();
        showTab(name);
      }
    });
  });

  // seek
  els.seek.addEventListener('input', () => { seeking = true; });
  els.seek.addEventListener('change', () => {
    const d = audio.duration || 0;
    audio.currentTime = (els.seek.value / 1000) * d;
    seeking = false;
  });

  // volume
  els.volume.addEventListener('input', () => { audio.volume = els.volume.value / 100; });

  // swipe down to close sheet
  let touchStartY = null;
  els.npSheet.addEventListener('touchstart', (e) => { touchStartY = e.touches[0].clientY; }, { passive: true });
  els.npSheet.addEventListener('touchmove', (e) => {
    if (touchStartY == null) return;
    const dy = e.touches[0].clientY - touchStartY;
    if (dy > 0) els.npSheet.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  els.npSheet.addEventListener('touchend', (e) => {
    const dy = e.changedTouches[0].clientY - (touchStartY || 0);
    els.npSheet.style.transform = '';
    if (dy > 120) closeSheet();
    touchStartY = null;
  });

  // audio events
  audio.addEventListener('play', updatePlayIcons);
  audio.addEventListener('pause', updatePlayIcons);
  audio.addEventListener('timeupdate', onTimeUpdate);
  audio.addEventListener('ended', () => next(true));
  audio.addEventListener('loadedmetadata', () => {
    const t = currentTrack();
    if (t && !t.duration) { t.duration = audio.duration || 0; refreshTrack(t); }
    onTimeUpdate();
  });

  // Long-press the "Library" title to clear the whole library.
  attachLongPress(document.querySelector('.page-title'), () => {
    if (state.tracks.length && confirm('Remove ALL songs from your library?')) clearLibrary();
  });

  loadFavorites();
  syncToggleUI();
  registerSW();

  if (typeof requestPersistentStorage === 'function') requestPersistentStorage();
  loadLibrary().then(afterAdd);
}

function afterAdd() {
  // Compute durations for any tracks still missing them (cheap, sequential-ish).
  state.tracks.filter((t) => !t.duration).slice(0, 200).forEach((t) => {
    readDuration(t).then(() => {
      const row = els.songList.querySelector(`[data-id="${t.id}"] .song-dur`);
      if (row && t.duration) row.textContent = fmtTime(t.duration);
      if (t.duration) persistMeta(t);
    });
  });
  // Find singer + artwork for restored tracks that still lack an artist.
  lookupMissingArtists();
}

/* Desktop drag-and-drop: drop audio files or whole folders onto the window. */
function setupDragAndDrop() {
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((ev) =>
    window.addEventListener(ev, stop, false));

  window.addEventListener('drop', async (e) => {
    const items = e.dataTransfer && e.dataTransfer.items;
    const files = [];
    if (items && items.length && items[0].webkitGetAsEntry) {
      const entries = [];
      for (const it of items) {
        const entry = it.webkitGetAsEntry && it.webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
      for (const entry of entries) await walkEntry(entry, files);
    } else if (e.dataTransfer && e.dataTransfer.files) {
      files.push(...e.dataTransfer.files);
    }
    if (files.length) { addFiles(files); afterAdd(); }
  });
}

function walkEntry(entry, out) {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file((f) => { out.push(f); resolve(); }, () => resolve());
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      const readBatch = () => {
        reader.readEntries(async (batch) => {
          if (!batch.length) { resolve(); return; }
          for (const e of batch) await walkEntry(e, out);
          readBatch();
        }, () => resolve());
      };
      readBatch();
    } else resolve();
  });
}

function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', wire);
