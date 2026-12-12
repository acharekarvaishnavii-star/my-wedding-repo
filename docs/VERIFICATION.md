# Verification and inherited limitations

## Automated checks

Run `npm test`. The suite rebuilds the site and checks:

- All upstream file SHA-256 hashes match `reference-manifest.json`.
- Built HTML resolves all configuration placeholders with safe escaping.
- Alternate config values propagate names, dates, venue, media paths, and WhatsApp text.
- Invalid dates/URL schemes and missing/circular references fail clearly.
- Concatenated CSS is byte-for-byte identical to upstream.
- Built media matches the configured local source files.
- Local HTML resources and JavaScript import paths exist.
- All JavaScript modules pass Node's syntax check.
- Countdown renders known time differences and handles zero/past dates.
- Scratch behavior respects pointer state, high-density canvas dimensions, resize, and explicit reveal.
- Audio labels reflect successful playback, pause, and playback rejection.

The behavioral tests use focused DOM/canvas/audio stubs. They verify logic, not browser audio decoding, paint quality, or the availability of Google Fonts, Maps, or WhatsApp.

## Observed results — December 3, 2026

- `npm test`: all six tests passed, including build and syntax validation.
- Local site loaded successfully in the in-app browser.
- Desktop cover visually matched the inspected upstream cover; randomized petals naturally differed.
- Opening button scrolled into the invitation and changed the music label to “Pause music”; pausing restored “Play music.”
- Date navigation reached `#date`; the reveal button faded the gold cover and the countdown displayed live values.
- Browser console reported no errors during the checked interactions.
- At a 390 × 844 viewport override, the cover rendered in a single column and all six referenced images loaded. The browser reported 375 px document width and 376 px scroll width: a small horizontal overflow remains. Layout CSS is intentionally unchanged from upstream.
- Preview server was used only for verification; start it yourself with `npm run dev`.

No WhatsApp message was sent, no map destination was independently validated, and no production site was deployed.

## Browser review checklist

Run `npm run dev` and open the local URL. Compare the cover and main invitation with the live reference at the same viewport. Check opening scroll, music label, date reveal, navigation, and narrow-screen overflow. Audio label changes confirm a resolved playback request, not a human listening test. Do not send a WhatsApp message as part of verification.

## Preserved upstream limitations

| Observation | Consequence |
| --- | --- |
| Header links to missing `#gallery` | Photos navigation has no target |
| CSS contains historical overrides and unused selectors | Reordering or aggressive cleanup can change rendering |
| Source README contains outdated placeholder/time instructions | Use this project's docs and current files instead |
| Haldi/lunch wording is authored independently | Update alternate-event wording and share text in the config |
| Past dates retain a wedding-day message | No separate post-wedding experience |
| Reveal sections depend on JavaScript and IntersectionObserver | Without successful initialization, body sections stay invisible |
| Several text labels are very small; heading order is inconsistent | Fidelity does not imply an accessibility audit pass |
| Root HTML language is English despite Marathi content | Screen-reader pronunciation may be inaccurate |
| Reduced-motion handling only covers petals | Scroll and reveal transitions still animate |
| Full-size original media is retained | Mobile transfer size is larger than an optimized version |
| Google Fonts is external | Offline rendering uses fallback fonts |
| Share uses complete `location.href` | Fragment/query and local preview URLs can be included |
| No license file in captured repository | Snapshot does not establish reuse rights for code or media |

Remaining upstream issues are documented. Content/config centralization is an intentional change from the exact baseline. The customization guide explains the main follow-up changes for a personalized version.

## Scope

No production backend, payment, RSVP submission, hosting deployment, or third-party message delivery is tested or implemented. The local editor API is tested in an isolated temporary project. No broad cross-browser, screen-reader, or production-load certification is claimed.


## Editor verification — December 3, 2026

- Nine tests pass, including an API integration test in a temporary copy of the project. No test saves alter the user's config.
- Integration coverage: `/edit`, draft preview without persistence, HTML escaping, invalid dates and media paths, cross-origin rejection, save/reload persistence, stale revisions, media serving, and reverting a saved change.
- Browser verified: live first-name change appeared in the iframe, discard confirmation restored it, invalid timezone showed an error and disabled Save, and reload retained the saved names.
- Desktop layout and mobile edit/preview switching were inspected. At the 390 px viewport override the document had no horizontal overflow (375 px client and scroll width).
- Existing source names Kunal and Vaishnavi were preserved.


## Image upload verification

All nine tests passed with upload coverage added to the isolated editor test: valid upload, unique names, invalid/empty/oversized files, unsupported formats, cross-origin rejection, and save/build persistence. The browser file chooser was also exercised with an existing reference image; the new path appeared in the draft preview. The draft was discarded, its test-only uploaded copy removed, and the temporary server stopped. Saved invitation content was unchanged.
