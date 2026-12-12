import test from 'node:test';
import settings from '../src/wedding.config.js';
import { resolveConfig, interpolate } from '../src/js/content.js';
const config = resolveConfig(settings);
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFile(path.join(root, name));
execFileSync(process.execPath, [path.join(root, 'scripts/build.mjs')]);

test('every preserved upstream file matches its recorded SHA-256', async () => {
  const manifest = JSON.parse(await read('reference-manifest.json'));
  for (const [name, hash] of Object.entries(manifest.files)) {
    assert.equal(createHash('sha256').update(await read(`reference/${name}`)).digest('hex'), hash, name);
  }
});

test('configured HTML has no unresolved tokens and CSS remains unchanged', async () => {
  const html = (await read('dist/index.html')).toString();
  assert.equal(html, interpolate((await read('src/index.html')).toString(), config, true));
  assert.doesNotMatch(html, /\{\{/);
  assert.deepEqual(await read('dist/style.css'), await read('reference/style.css'));
});

test('configured media and local HTML resources resolve', async () => {
  for (const media of Object.values(config.media)) {
    if (!media.url.startsWith('https://')) assert.deepEqual(await read(`dist/${media.url}`), await read(media.path));
  }
  const html = (await read('dist/index.html')).toString();
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (!url.startsWith('#') && !url.startsWith('https://')) await access(path.join(root, 'dist', url));
  }
  for (const name of await readdir(path.join(root, 'dist/js'))) {
    const source = (await read(`dist/js/${name}`)).toString();
    execFileSync(process.execPath, ['--check', path.join(root, 'dist/js', name)]);
    for (const [, url] of source.matchAll(/(?:from\s+|import\s+)['"](\.[^'"]+)['"]/g)) await access(path.resolve(root, 'dist/js', url));
  }
});

test('one config change propagates names, date, media, venue, and sharing safely', async () => {
  const changed = structuredClone(settings);
  changed.couple.groom.name = 'Arjun <&>';
  changed.couple.bride.name = 'Mira';
  changed.wedding.dateTime = '2027-01-02T09:05:00+05:30';
  changed.venue.name = 'New Venue';
  changed.venue.mapsUrl = 'https://maps.google.com/?q=New+Venue';
  changed.media.opening.path = 'assets/new-photo.png';
  changed.media.music.path = 'https://example.com/song.mp3';
  const resolved = resolveConfig(changed);
  const html = interpolate((await read('src/index.html')).toString(), resolved, true);
  assert.match(html, /Arjun &lt;&amp;&gt;/);
  assert.doesNotMatch(html, /Rohit|Diya|DECEMBER 2026/);
  assert.match(html, /JANUARY 2027/);
  assert.match(html, /media\/opening.png/);
  assert.match(html, /https:\/\/example.com\/song.mp3/);
  assert.equal(resolved.date.timeEnglish, '9:05 AM');
  assert.equal(resolved.date.day, '२');
  const share = interpolate(resolved.share.message, resolved);
  assert.match(share, /Arjun <&> & Mira/);
  assert.match(share, /Saturday, 2 January 2027/);
  assert.match(share, /New Venue/);
});

test('invalid dates, unsafe URLs, missing keys, and cyclic references fail clearly', () => {
  const bad = structuredClone(settings); bad.wedding.dateTime = 'bad';
  assert.throws(() => resolveConfig(bad), /timezone|Invalid/);
  bad.wedding.dateTime = settings.wedding.dateTime; bad.media.music.path = 'javascript:alert(1)';
  assert.throws(() => resolveConfig(bad), /HTTPS/);
  assert.throws(() => interpolate('{{missing}}', {}), /Unknown/);
  assert.throws(() => interpolate('{{a}}', {a:'{{a}}'}), /Circular/);
});

test('countdown handles remaining time, exact ceremony time, and past dates', async () => {
  const originalDocument = globalThis.document;
  const originalInterval = globalThis.setInterval;
  const originalNow = Date.now;
  const nodes = Object.fromEntries(['days','hours','minutes','seconds','countdown'].map(id => [id, {}]));
  let tick;
  const target = new Date(settings.wedding.dateTime).getTime();
  try {
    globalThis.document = { getElementById: id => nodes[id] };
    globalThis.setInterval = (callback, ms) => { assert.equal(ms, 1000); tick = callback; };
    Date.now = () => target - (86400 + 2 * 3600 + 3 * 60 + 4) * 1000;
    await import('../src/js/countdown.js');
    assert.deepEqual(['days','hours','minutes','seconds'].map(id => nodes[id].textContent), [1,2,3,4]);
    Date.now = () => target; tick();
    assert.match(nodes.countdown.innerHTML, /शुभविवाह/);
    Date.now = () => target + 86400000; tick();
    assert.match(nodes.countdown.innerHTML, /शुभविवाह/);
  } finally {
    globalThis.document = originalDocument;
    globalThis.setInterval = originalInterval;
    Date.now = originalNow;
  }
});

test('scratch canvas respects pointer state, DPR, resize, and reveal button', async () => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  const handlers = {}, windowHandlers = {};
  let arcs = 0, paints = 0;
  const context = { setTransform() {}, createLinearGradient: () => ({ addColorStop() {} }), fillRect() { paints++; }, fillText() {}, beginPath() {}, arc() { arcs++; }, fill() {} };
  const canvas = { style: {}, getContext: () => context, getBoundingClientRect: () => ({ width: 300, height: 200, left: 0, top: 0 }), setPointerCapture() {}, addEventListener: (name, fn) => handlers[name] = fn };
  const button = { addEventListener: (name, fn) => handlers.reveal = fn };
  try {
    globalThis.document = { getElementById: id => id === 'scratchCanvas' ? canvas : button };
    globalThis.window = { devicePixelRatio: 2, addEventListener: (name, fn) => windowHandlers[name] = fn };
    await import('../src/js/scratch-card.js');
    assert.equal(canvas.width, 600); assert.equal(canvas.height, 400);
    const point = { clientX: 20, clientY: 20, pointerId: 1 };
    handlers.pointermove(point); assert.equal(arcs, 0);
    handlers.pointerdown(point); handlers.pointermove(point); assert.equal(arcs, 2);
    handlers.pointercancel(); handlers.pointermove(point); assert.equal(arcs, 2);
    windowHandlers.resize(); assert.equal(paints, 2);
    handlers.reveal(); assert.equal(canvas.style.opacity, '0'); assert.equal(canvas.style.pointerEvents, 'none');
    windowHandlers.resize(); assert.equal(paints, 2);
  } finally { globalThis.document = originalDocument; globalThis.window = originalWindow; }
});

test('music handles play, pause, and blocked playback', async () => {
  const originalDocument = globalThis.document;
  let click;
  const audio = { paused: true, async play() { this.paused = false; }, pause() { this.paused = true; } };
  const button = { innerHTML: '', addEventListener: (name, fn) => click = fn };
  try {
    globalThis.document = { getElementById: id => id === 'bgMusic' ? audio : button };
    const { startMusic } = await import('../src/js/audio.js');
    await startMusic(); assert.match(button.innerHTML, /Pause music/);
    await click(); assert.equal(audio.paused, true); assert.match(button.innerHTML, /Play music/);
    audio.play = async () => { throw new Error('Playback blocked'); };
    await click(); assert.match(button.innerHTML, /Tap to play/);
  } finally { globalThis.document = originalDocument; }
});
