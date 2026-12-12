ROHIT & DIYA — WEDDING INVITATION WEBSITE

Included:
- Responsive Marathi + English invitation landing page
- Countdown to 14 December 2026 (set to 12:23 PM IST based on the patrika)
- Scratch-to-reveal date card
- Photo gallery placeholders
- Google Maps search link for Pune
- WhatsApp share button
- Optional background music control

QUICK CUSTOMIZATION
1. Open index.html in a text editor.
2. Replace the photo placeholders with your photos. For example:
   <div class="photo-placeholder">...</div>
   can be replaced by:
   <img src="images/rohit.jpg" alt="Rohit">
   Add matching CSS: .photo-frame img { width:100%; display:block; border-radius:48% 48% 2px 2px; }
3. Add gallery images in an images folder and replace the gallery-placeholder blocks with <img> tags.
4. Your uploaded Jashn E Bahaaraa MP3 has been added as music.mp3. Before publishing publicly, make sure you have permission to share the track.
5. Update ceremony time in script.js:
   const weddingDate = new Date("2026-12-14T10:00:00+05:30");
6. Replace Google Maps search is set to Kala Govind Lawns, Kunjirwadi; verify the exact pin before sharing widely.
7. Add function timings, family names and exact venue when available.

FREE HOSTING WITH GITHUB PAGES
1. Create/sign in to a GitHub account.
2. Create a NEW PUBLIC repository named wedding-invitation.
3. Upload index.html, style.css, script.js, README.txt and your images/music.
4. Open repository Settings -> Pages.
5. Under Build and deployment, choose Deploy from a branch.
6. Select branch main and folder /(root), then Save.
7. Wait for deployment. Your site URL will be:
   https://YOUR-USERNAME.github.io/wedding-invitation/

NOTES
- GitHub Pages is free for public repositories.
- This is a starter version. Venue and event timings have been updated from the uploaded patrika. Real photographs and a chosen music file are still to be added.
- Use music you own or are licensed to share.

DESIGN UPDATE
The page has been redesigned with an invitation cover, structured bilingual couple profiles, a large feature photo with two supporting gallery images, wedding event cards, scratch reveal, countdown and venue section. Keep the images folder and music.mp3 alongside index.html, style.css and script.js when uploading to GitHub Pages.

OPENING PAGE UPDATE
Added the user's supplied Ganapati artwork and redesigned the first screen as a centered cream invitation card on a deep-maroon background. The full invitation now uses a narrow, mobile-first vertical column on desktop and mobile, with vertically stacked groom/bride profile cards and a large-plus-two-photo gallery layout. Keep images/ganapati.jpg with all other assets.

LATEST UPDATE APPLIED TO THIS UPLOADED VERSION
The supplied updated ZIP was used as the base. The latest three photos were added in the exact upload order:
1) couple-opening.jpg after the welcome/introduction text.
2) couple-celebration.jpg inside the Join us for the celebrations section, before the event heading/cards.
3) couple-blessings.jpg immediately before the final attendance and blessings message.
The standalone three-photo gallery was removed. A gentle continuous falling-petal animation was added across the full page, with reduced-motion accessibility support.
Keep the images folder, music.mp3, index.html, style.css and script.js together when deploying.
