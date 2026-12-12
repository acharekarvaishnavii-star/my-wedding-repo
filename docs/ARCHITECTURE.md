# Architecture

## 1. Scope and fidelity contract

The source site is a static, single-page wedding invitation built with HTML, CSS, and browser JavaScript. The public invitation does not use React, Vue, a router, a database, or a server API. A separate local `/edit` route now uses a small Node API to preview and save configuration; see EDITOR.md for that architecture. Recreating it in a framework would add machinery without reproducing additional behavior.

This project retains two layers:

1. `reference/` is an unmodified upstream snapshot, including unused images and the original README. `reference-manifest.json` records SHA-256 fingerprints and upstream identity.
2. `src/` is the editable version. JavaScript is separated into native ES modules; CSS is divided at its original revision boundaries while retaining the exact cascade order. The HTML is now a template populated from `src/wedding.config.js`; generated output retains the reference layout with escaped text and configured media URLs.

This is source and behavior fidelity, not a promise of pixel-identical screenshots on every browser. Web fonts, system emoji rendering, viewport size, current countdown values, and randomized petal positions affect the rendered result. The deliberate use of native modules also changes script loading from a classic script to a deferred module graph.

## 2. System diagram

```mermaid
flowchart TD
  HTML[src/index.html] --> BUILD[scripts/build.mjs]
  CSS[src/styles: ordered layers] --> BUILD
  JS[src/js: ES modules] --> BUILD
  MEDIA[reference/images and music.mp3] --> BUILD
  BUILD --> DIST[dist: static files]
  DIST --> SERVER[Local HTTP server or static host]
  SERVER --> DOM[Browser document]
  DOM --> MAIN[js/main.js]
  MAIN --> FEATURES[Countdown / scratch / reveal / audio / share / petals]
  DOM --> FONT[Google Fonts CSS and font files]
  FEATURES --> MAPS[Google Maps: user follows link]
  FEATURES --> WA[WhatsApp: user clicks share]
```

Google Maps is an ordinary HTML link, not a JavaScript API dependency. It appears in the diagram as a visitor action, not a background request.

## 3. Content and DOM contracts

The configuration file is the content source; HTML contains layout and `{{...}}` placeholders. It includes the devotional opening card, family introductions, wedding date, schedule, venue, and closing blessing. Content is available in the document before JavaScript executes; `.reveal` CSS still hides the body sections until the observer runs.

| Section / element | Responsibility | Contract |
| --- | --- | --- |
| `#cover` | Opening cream card on maroon background | `#openInvite` starts scrolling and music |
| `.site-header` | Sticky brand, anchors, music control | Must exist before the open handler runs |
| `#home` | Main invitation wrapper | Second scroll destination after 250 ms |
| `#couple` | Groom and bride profiles | Static photo, family, and name content |
| `#date` | Scratch date and countdown | Contains canvas and all countdown IDs |
| `#scratchCanvas` | Opaque gold covering layer | Canvas dimensions follow its CSS box |
| `#revealDate` | Accessible alternative to dragging | Fades the canvas away |
| `#countdown` | Four time units or end-state message | `days`, `hours`, `minutes`, `seconds` children |
| `#events` | Haldi, wedding, lunch | Static cards; no event scheduling backend |
| `#venue` | Address and directions | External Google Maps search URL |
| `#shareWhatsApp` | Invitation sharing | Opens a prefilled WhatsApp composer |
| `#bgMusic` | Looping soundtrack | `preload="none"`; begins after a user gesture |
| `#petalLayer` | Noninteractive animation overlay | Pointer events disabled; aria-hidden |

There is no `#gallery` element in the current HTML even though the header still links to it. The original gallery was removed and photographs were placed inside the welcome, events, and closing sections. This mismatch is retained and documented, not silently corrected.

## 4. JavaScript module boundaries

`main.js` imports the features once. Feature modules initialize through top-level side effects, matching the original one-time page setup. This is intentionally a small static-page architecture, not a reusable component lifecycle. There are no component mounts, client-side navigation events, or repeated initialization calls.

| Module | Inputs / dependencies | State and side effects |
| --- | --- | --- |
| `dom.js` | Browser `document` | Exports `$`, an ID lookup helper |
| `config.js` | `wedding.config.js`, content resolver | Exports resolved configuration, text lookup, and countdown target |
| `content.js` | Plain configuration object | Derives bilingual dates and media URLs; expands references with escaping |
| `main.js` | `$`, `startMusic`, feature imports | Attaches open button listener; schedules second scroll |
| `countdown.js` | `$`, configured wedding date, clock | Immediate render; 1-second interval |
| `reveal.js` | `.reveal` nodes, IntersectionObserver | Adds `.visible`, then unobserves each visible section |
| `scratch-card.js` | Canvas, pointer events, reveal button | Tracks `drawing` and `revealed`; paints/erases pixels |
| `audio.js` | Audio element, music button | Playback promise; label reflects success or failure |
| `share.js` | Button, current location | Builds encoded URL and opens a new tab with noopener |
| `petals.js` | Container, reduced-motion setting | Creates 24 randomized decorative spans |

Modules assume the original DOM IDs exist. Removing a required element without changing its corresponding module can throw during initialization. For larger personalization work, change the DOM contract and module together.

### Initialization sequence

1. Browser parses the document and fetches its stylesheet, fonts, images, and module graph.
2. Native module execution occurs after document parsing; runtime modules resolve the same shipped configuration used by the build.
3. Audio controls attach; countdown renders; observer attaches; canvas is painted; share and petal setup run.
4. Entry module attaches the opening button listener.
5. Visitors scroll, reveal the date, toggle music, or follow external links.

All state is in memory. Reloading resets the canvas, observer, music, and petal randomization. There is no localStorage, cookie, analytics code, RSVP form, or guest data persistence in the inspected source.

## 5. Feature behavior in detail

### Invitation opening

The button does not dismiss a modal or remove a cover. It smoothly scrolls to `.site-header`, then after 250 ms requests a scroll to `#home`. It also invokes `startMusic()` within the click handler. The cover remains in the document and can be reached by scrolling back up.

### Countdown

Default target: `2026-12-14T12:23:00+05:30`, configured in `wedding.dateTime`. The explicit offset makes the moment independent of the visitor's timezone. The display subtracts `Date.now()` from the target in milliseconds, then uses floor division and modulo for days, hours, minutes, and seconds.

When the difference is zero or negative, the four fields are replaced by a Marathi wedding-day message. That message remains after the date as well; it is not an anniversary or post-wedding state. The interval continues to run. The clock depends on the visitor's device being set correctly.

### Scratch reveal

The canvas is sized using its layout rectangle multiplied by `devicePixelRatio`. Its context is scaled back into CSS pixels. A three-stop gold gradient and centered text create the cover.

On pointer-down, the canvas captures the pointer and erases a circle of radius 23 CSS pixels using `destination-out`. Pointer-move erases while dragging. Pointer-up and pointer-cancel stop drawing. The separate reveal button sets opacity to zero and disables pointer events. It works with ordinary keyboard button activation.

Partial scratches are repainted on resize. A fully revealed canvas stays revealed. There is no automatic reveal at a scratched-area threshold. The revealed date text is in the DOM beneath the canvas throughout, so it is decorative concealment rather than hidden data.

### Audio

The `<audio>` element loops a local MP3 with no preload. Playback is attempted only after the opening or music button is clicked. Successful playback changes the label to “Pause music”; a rejected promise changes it to “Tap to play.” The toggle pauses an already playing track. There is no automatic playback on first load and no playback preference persistence.

### Scroll appearance and petals

IntersectionObserver uses threshold `0.1`. Once a section intersects, `.visible` makes it opaque and removes its vertical offset, then observation stops for that section.

Petals are 24 spans with randomized position, size, duration, delay, sway, rotation, and one of five colors. CSS animates them across the viewport. Reduced-motion preference is checked during setup; the CSS media rule also disables petal animation. Other motion, including smooth scroll and section transitions, is retained from upstream.

### Share and directions

WhatsApp receives an encoded message with the original couple's names, event details, and `location.href`. Clicking the button only opens the composer; the visitor sends the message themselves. Set `links.publicInvitation` to override the current URL; otherwise the current hash and query parameters are included.

Directions open Google Maps with an address search query, not a verified place ID or exact geographic pin. These two actions require network access. There is no embedded map, Google API key, or WhatsApp API credential.

## 6. Styling architecture

The CSS contains a history of design revisions. Preserve source order:

1. `base.css`: global box sizing, typography, broad layouts, component styles, base responsive rules at 850 and 620 px.
2. `invitation.css`: theme variables and later overrides, producing a 540 px cover and 520 px maximum body column; additional rules at 700 and 430 px.
3. `photos-petals.css`: three story-photo placements, gallery hiding rule, fixed petal overlay, animation, 600 px photo adjustments, reduced-motion rule.

The build concatenates these layers without changing whitespace. The generated stylesheet is byte-for-byte equal to upstream before customization. Some selectors are repeated intentionally; moving rules or deduplicating them can change specificity and cascade behavior. Some earlier gallery rules are unused but retained for fidelity.

Typography uses Google Fonts: Hind for Marathi/body text, Playfair Display for display text, and Cormorant Garamond for Latin accents. Fonts fall back to sans-serif or serif if the network is unavailable. Much of the palette is hard-coded even though later theme variables exist; changing only `:root` does not recolor the whole site.

## 7. Assets and data ownership

Nine upstream images and one MP3 are retained. Six images are referenced by the HTML: Ganapati, groom, bride, opening couple, celebration couple, and blessing couple. Three legacy images are unused. Filename case matters: the two portraits and blessing photo use `.JPG`, not `.jpg`.

Media paths are chosen in the config. The original assets remain the defaults; replace paths there to use your own files without editing the build script.

`src/wedding.config.js` is the single editable content layer. `content.js` derives date strings with Intl.DateTimeFormat using the configured timezone, resolves nested references, and creates media output URLs. The Node build uses the same resolver as browser modules, so visible dates and runtime countdown/share behavior use the same data. Marathi names and alternate event times are explicitly authored, not translated automatically.

The HTML template is expanded at build time with HTML escaping. Unknown keys, cycles, invalid ceremony dates, unsupported URL schemes, and missing local assets fail the build. Runtime text inserted as HTML is escaped too. The config is copied into the public build and must not contain secrets.

Local media paths are restricted to `assets/`, `reference/images/`, and the original `reference/music.mp3`, resolved with realpath, and copied to `dist/media/<key>.<extension>`. HTTPS media is linked directly. Only configured media is copied; unused upstream images remain in the immutable reference snapshot.

## 8. Build, serving, and deployment

`scripts/build.mjs` resolves paths relative to itself, removes only this project's generated `dist/`, and renders the HTML template, copies config/modules and configured local media, and retains remote HTTPS media URLs. It concatenates the three CSS layers in order. The current build is retained when preflight config or media validation fails. There is no dependency installation, transpilation, bundling, or minification.

`scripts/serve.mjs` binds to loopback `127.0.0.1`, defaults to port 4173, serves static files plus `/edit`, and exposes config, preview, and restricted media endpoints. It rejects cross-origin/cross-site API access and unexpected Host headers. Save requests validate shape, references, dates, and media; stale revisions return HTTP 409. It is a development preview server, not a hardened production server. It has no live reload or audio range-request handling.

For production, upload the contents of `dist/` to a static host. Relative asset and module URLs allow hosting under a repository subpath. No history-routing fallback is needed because all navigation uses document fragments. Do not publish the repository root as the site: the deployable entry point is in `dist/`.

## 9. Verification strategy and extension boundaries

Automated tests fingerprint the untouched snapshot, check configured HTML/resources and unchanged CSS, resolve local resource/module paths, and exercise countdown, scratch, and audio behaviors with focused browser API stubs. Browser inspection verifies actual rendering and representative interactions. See VERIFICATION.md for scope and limitations.

For a future RSVP feature, add an explicit storage/submission design; a static form alone cannot collect responses reliably. For multilingual switching, introduce a content model rather than duplicating entire sections. For additional pages or reusable stateful components, reconsider the side-effect initialization model. None of these extra systems are required for the current reference experience.


## 10. Local editor

The local editor extends this architecture without changing the public invitation layout. It renders a draft in an iframe and commits only on Save changes. The configuration remains the source of truth. See [EDITOR.md](EDITOR.md) for UI sections, routes, validation, save sequencing, and deployment limits.
