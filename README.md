# Wedding invitation codebase

Faithful reconstruction of [Rohit & Diya's invitation](https://rohit-diya.github.io/rohit-diya-wedding-invitation/), with the original source preserved and a structured, editable application alongside it. The default design, Marathi/English copy, photographs, music, timings, and interactive behavior are retained; content now comes from one configuration file. This is not yet personalized for your wedding.

## Live editor

Run `npm run dev`, then open **http://127.0.0.1:4173/edit**. Edit the couple, schedule, venue, media paths, wording, or links with a live preview. **Save changes** writes `src/wedding.config.js` and rebuilds the invitation automatically. Use **Upload image** in Photos & music to choose JPG, PNG, WebP, or GIF files up to 12 MB. Draft selections stay separate until saved. See [the editor guide](docs/EDITOR.md). Use the port printed by the server if you choose another port.

## Run locally

Requires Node.js 20 or later. There are no npm dependencies to install.

```sh
npm run dev
```

Open http://127.0.0.1:4173. After editing, run `npm run build` and refresh the browser; the server does not provide automatic reload. `PORT=4200 npm run dev` selects another port.

```sh
npm test          # source integrity, build fidelity, countdown, scratch, and audio checks
npm run build    # generate the deployable dist directory
npm run preview  # serve an existing build
```

## Project map

```text
reference/                  Untouched upstream HTML, CSS, JS, photos, audio, README
reference-manifest.json     Upstream identity and SHA-256 hashes for every original file
src/
  wedding.config.js        EDIT HERE: all invitation values, paths, text, and URLs
  index.html               HTML template and semantic sections
  styles/
    base.css               Original base rules and initial responsive rules
    invitation.css         Later narrow-column invitation overrides
    photos-petals.css      Photo placement and falling-petal rules
  js/
    main.js                Module entry point and open-invitation interaction
    config.js              Shared resolved configuration and countdown target
    content.js             Safe template expansion, dates, and media paths
    dom.js                 Shared element lookup
    audio.js               User-triggered music playback and pause
    countdown.js           Remaining-time display
    reveal.js              Scroll-triggered section appearance
    scratch-card.js        Canvas date cover, pointer input, reveal button
    share.js               WhatsApp share URL
    petals.js              Decorative petal generation
src/edit/                  Responsive editor, form logic, and live preview
scripts/                   Build and loopback editor/preview API server
tests/                     Automated verification using Node's built-in test runner
docs/                      Architecture, customization, and verification notes
dist/                      Generated deployment output (ignored by Git)
```

Start with [the architecture](docs/ARCHITECTURE.md), then [the customization guide](docs/CUSTOMIZATION.md). See [verification and inherited issues](docs/VERIFICATION.md) before changing or publishing the invitation.

The exact upstream snapshot is in `reference/`; the maintained version is in `src/`. Edit `src/wedding.config.js` to change all content and asset paths in one place. The build copies only configured local media, or preserves HTTPS media URLs. Then run `npm run build` and refresh.

## Provenance and publication

Retrieved December 3, 2026 from [the public repository](https://github.com/rohit-diya/rohit-diya-wedding-invitation), commit `6a8c6b07c7693388166a7601d296768fbdef6f41`. Upstream did not include a license file in the downloaded snapshot. No license for the original code or media is asserted here. Replace the couple's personal content and use photographs/music you have permission to publish. The original README also explicitly calls out permission for the music track.

The invitation remains a static deployment artifact. The `/edit` route requires the bundled local Node server to preview drafts and save files; a static host does not provide that API. No database or account is required for local editing.
