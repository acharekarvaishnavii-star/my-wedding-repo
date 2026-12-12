# Invitation Studio: the /edit route

## Open the editor

```sh
npm run dev
```

Open `/edit` on the printed local address, normally http://127.0.0.1:4173/edit. If that port is occupied, use `PORT=4174 npm run dev` and open http://127.0.0.1:4174/edit.

The editor has its own green-and-cream interface, while the invitation keeps its original maroon-and-gold design. On desktop, forms and preview sit side by side. On small screens, switch between **Edit details** and **Live preview**. **Open invitation** opens the saved version in another tab.

## Editing workflow

1. Choose a section in the left navigation.
2. Change a field. After a short pause, the preview updates without saving anything to the invitation.
3. Check the preview in Phone or Wide mode. The preview is a scrollable invitation, including its interactions.
4. Click **Save changes** to update the config file and rebuild the public page.
5. Open or refresh the public invitation to see the saved result. Existing public tabs do not automatically reload.

**Discard changes** asks for confirmation and restores the last saved snapshot. Closing the page with unsaved changes triggers the browser's leave-page confirmation. A draft is also kept in this browser's local storage; after reload, Restore draft is offered only if its source revision still matches the current saved configuration. Drafts are not shared between browsers and are not a backup of saved revisions.

## Form sections

| Section | Controls |
| --- | --- |
| Couple | Both names, full-name templates, Marathi names, initials, families, addresses |
| Date & events | Native date/time inputs, UTC offset, display timezone, Haldi/ceremony/lunch details |
| Venue | Names, city, bilingual address, maps link, share address |
| Photos & music | Six thumbnail previews with image uploads, music player, local paths or HTTPS URLs, alt text |
| Wording | Searchable access to every configured caption, heading, message, and decorative text |
| Links & settings | Site language, browser theme color, fonts, navigation, public URL, sharing, interaction labels |

Click **Upload image** on any image card and choose a JPG, PNG, WebP, or GIF up to 12 MB. The browser checks that it can decode the image, then the local server checks its type, signature, and byte limit and stores it under a unique filename in `assets/uploads/`. The card and draft preview update immediately; click **Save changes** to apply the photo to the saved invitation.

Uploading writes the image file but does not change the saved configuration. Discard restores the previous image selection; unused uploaded files remain in `assets/uploads/` so draft recovery still works. Remove unused files manually only when they are no longer referenced. Existing photos are never overwritten.

You can also use existing local paths or remote HTTPS URLs. Music still uses a path or URL rather than an upload. Image/audio previews help confirm the selected resource. Remote resource availability is not validated by the server.

The config's reusable `{{...}}` values stay visible in advanced fields so editing a name or date continues to update repeated content. You may replace a reference with literal text if that field should stop following the shared value.

## Files

- `src/edit/index.html`: editor shell, sidebar, preview, and discard dialog.
- `src/edit/editor.css`: independent responsive editor styling.
- `src/edit/editor.js`: forms, draft state, debounce/abort handling, validation feedback, save/discard, recovery, iframe preview.
- `scripts/serve.mjs`: static routes and local API, revision checks, save transaction.
- `scripts/uploads.mjs`: bounded binary image uploads, file signatures, unique storage paths.
- `scripts/build.mjs`: reusable build/preflight functions and command-line build entry point.
- `src/js/config.js`: public config resolver, with an optional preview-only JSON input.
- `src/wedding.config.js`: the same single source of truth as before.
- `tests/editor.test.mjs`: API integration test using a temporary project, never the user's source data.

## Request flow

```mermaid
sequenceDiagram
  participant U as Editor UI
  participant S as Local server
  participant C as Config file
  participant P as Preview iframe
  U->>S: GET /api/config
  S->>C: Read settings and source revision
  S-->>U: settings + revision
  U->>S: POST /api/preview (draft)
  S-->>U: Rendered HTML + embedded draft config
  U->>P: Set srcdoc
  Note over C: Preview does not write the config
  U->>S: POST /api/config (draft + revision)
  S->>S: Validate, prebuild to staging directory
  S->>C: Commit serialized configuration
  S-->>U: Saved settings + new revision
```

## API contract

| Method and path | Input | Output / effect |
| --- | --- | --- |
| `POST /api/upload-image` | Raw image bytes with an image Content-Type | HTTP 201 `{path, size, type}`; writes a unique local image, not config |
| `GET /api/config` | None | Current settings and SHA-256 source revision |
| `POST /api/preview` | JSON `{settings}` | JSON `{html}`; no filesystem mutation |
| `POST /api/config` | JSON `{settings, revision}` | Validates, saves config, replaces build, returns settings/new revision |
| `GET /api/media?path=...` | Allowed project-relative media path | Media bytes for unsaved path previews |
| `GET /edit` or `/edit/` | None | Editor HTML |

Configuration JSON bodies are limited to 1 MB; binary uploads have a separate 12 MB limit; individual strings to 12,000 characters. Submitted settings must match the current configuration's object structure, with string leaves. Date/time, timezone, links, templates, and local-media paths are validated before commit. Unknown keys and circular references fail with a descriptive response. Invalid previews retain the last valid iframe and disable Save.

Local media access is restricted to `assets/`, `reference/images/`, or `reference/music.mp3`, with real paths checked to reject escaping symlinks. The server binds only to `127.0.0.1`, checks Host/Origin/fetch-site headers, and accepts JSON for config mutations or a supported image Content-Type for uploads. It is a local development tool, not a remotely authenticated administration service.

## Saving and concurrency

A SHA-256 revision identifies the exact source file loaded by the editor. The server checks it before and after building. If the file changed in another editor tab or externally, saving returns 409 rather than overwriting the other version. Reload the editor to load the latest settings; there is no automatic merge.

A save is serialized within the running server. It first builds into `.editor-build-*`, then writes a pending config and swaps the generated output. The old build is retained during the swap and restored on ordinary commit errors. This protects against validation/build failures; it is not a crash-recovery database transaction. Avoid running a separate build command at the same instant as an editor save.

The config is serialized as a plain `export default` object. Saving preserves values but rewrites formatting and replaces custom file comments with a short standard header. The `reference/` snapshot is never edited. No source-control commit or deployment is performed.

## Preview behavior

The iframe uses rendered HTML with an embedded JSON draft. `config.js` reads that preview input for the countdown and share text, while normal public pages continue to import the saved config. Local preview images use the restricted media endpoint so new paths can be previewed before building. Fragment navigation is intercepted inside the iframe to keep it on the draft.

Input is debounced by 450 ms. Stale requests are aborted and their results ignored. Preview updates retain scroll position; switching sections scrolls to a related invitation section. Phone/Wide changes the available preview width within the editor panel. It is a layout preview, not a full browser/device emulator.

## Deployment boundary

Saving requires the bundled Node server. You can still publish `dist/` as a static invitation; a static host such as GitHub Pages cannot save config through this API. The editor displays a local-server message if opened without API support. Hosting an editable version remotely would require authentication, durable storage, and a deployment workflow; those are not included in this local implementation.

## Validation performed

Run `npm test` where loopback listeners are permitted. The integration test creates a temporary project, starts a random-port server, checks successful/failed/conflicting saves and HTML escaping, then removes that project. Existing invitation tests remain in place. Browser checks cover live preview, discard, invalid timezone feedback, responsive layout, and mobile preview switching.


Image upload integration tests cover successful storage, unique filenames, invalid signatures, unsupported types, empty/oversized files, cross-origin rejection, unchanged config before saving, and uploaded bytes appearing in the saved build.
