# Customize everything in one file

**Prefer a form?** Run `npm run dev` and open `/edit` on the printed local URL. The editor changes this same configuration file, with a live preview and an explicit Save changes button. See [the editor guide](EDITOR.md).

Edit **`src/wedding.config.js`**, then run `npm run build` and refresh the running site. If the server is not running, use `npm run dev`. No dependencies need installing. Do not edit generated `dist/` files.

## Configuration map

| Section | Editable values |
| --- | --- |
| `site` | Language, city, browser theme color, Google Fonts stylesheet URL |
| `couple.groom` / `couple.bride` | English name, Marathi name, full-name template, header initial |
| `wedding` | One ceremony timestamp and display timezone |
| `venue` | English/Marathi names, short/share addresses, Google Maps URL |
| `links` | Navigation targets, WhatsApp endpoint, optional published invitation URL |
| `media` | Six image paths and alt text, music path |
| `copy` | All visible page text, family/address details, schedule, captions, headings, button text, footer |
| `interaction` | Music states, countdown completion, canvas text, accessibility labels |
| `share.message` | WhatsApp message template |

The file is JavaScript exporting a plain object. Keep quotes and commas valid. Text is treated as plain text and HTML-escaped; inserting HTML tags into copy displays them literally.

## Names

Change `couple.groom.name` and `couple.bride.name`. Those values propagate to the title, cover, date card, footer, image alt text, and share message. Full names initially reference the short name plus a surname; update the surname too. Marathi names and initials are explicit editable fields and are not automatically translated or transliterated. Family details are in `copy.groomFamily`, `copy.groomAddress`, `copy.brideFamily`, and `copy.brideAddress`.

## Date and timezone

```js
"wedding": {
  "dateTime": "2027-02-14T12:30:00+05:30",
  "timeZone": "Asia/Kolkata"
}
```

The timestamp must include an offset or `Z`. This one value controls the countdown, cover date/time, scratch card, event dates, ceremony time, footer, and WhatsApp wedding date/time. Weekdays and Marathi/English formatting are derived automatically in the configured timezone. Use a timestamp offset that represents the intended ceremony instant.

Haldi and lunch times remain separate editable copy because they are distinct events: `copy.haldiTime`, `copy.lunchTimeMarathi`, and `copy.lunchTimeEnglish`. If your WhatsApp message mentions those times, update its wording in the same config file too. The default event-date templates use the wedding date; replace an event's `copy.events_section_event_date*` value if it takes place on another day.

## Images and music

In `/edit`, open **Photos & music**, click **Upload image** on the relevant image card, and choose a JPG/PNG/WebP/GIF up to 12 MB. The editor fills the path and previews it; click **Save changes** to apply. The local file is stored in `assets/uploads/`. Discarding a draft restores the previous path but retains the uploaded file.

```js
"opening": {
  "path": "assets/our-photo.jpg",
  "alt": "{{couple.groom.name}} and {{couple.bride.name}} together"
}
```

Put the image inside the project at that path. Local media paths are relative to the project root, not the configuration file. For the editor, use `assets/` or the original `reference/images/` directory; the original `reference/music.mp3` is also allowed. The build validates and copies each configured local file to `dist/media/` under its stable media key. You do not need to edit HTML or the build script. Exact filename case matters.

Remote HTTPS media also works:

```js
"music": { "path": "https://example.com/our-song.mp3" }
```

Remote media is linked directly, not downloaded or checked for availability. Keep `reference/` untouched; put personal media in `assets/`. Crop styling is still in CSS if a new photo needs a different focal point. The seven media keys are `ganapati`, `opening`, `groom`, `bride`, `celebration`, `blessings`, and `music`.

## Venue and URLs

Update `venue.mapsUrl` to the correct Google Maps location. The displayed address lines are `copy.venueAddressMarathiLine1/2` and `copy.venueAddressEnglishLine1/2`; `venue.shareAddress` is the compact address used in the WhatsApp template. Update both languages explicitly.

Set `links.publicInvitation` to your published URL when available. Leaving it empty makes sharing use the currently open URL, including localhost during local preview. The share button opens a composer; it does not send a message automatically.

`links.photos` retains the upstream `#gallery` link, which has no section. Point it to `#events` to reach the embedded celebration photo, or add a gallery as a separate structural change.

## Reusing values

Strings may contain references such as `{{couple.groom.name}}`, `{{venue.name}}`, or `{{date.englishLong}}`. The build resolves nested references and rejects unknown or cyclic references. Keep date references to retain automatic synchronization. Derived date fields include `cover`, `event`, `marathi`, `english`, `englishLong`, `day`, `monthYear`, `weekdays`, `timeEnglish`, `timeMixed`, and `timeMarathi`.

## Build and verify

```sh
npm run build
npm test
```

Refresh http://127.0.0.1:4173 after the build. Publish the contents of `dist/` when ready. Configuration is shipped to the browser, so it should contain only public invitation content—never credentials.
