import { $ } from "./dom.js";
import { startMusic } from "./audio.js";
import "./countdown.js";
import "./reveal.js";
import "./scratch-card.js";
import "./share.js";
import "./petals.js";

$("openInvite").addEventListener("click", () => {
  document.querySelector(".site-header").scrollIntoView({behavior:"smooth"});
  setTimeout(() => document.getElementById("home").scrollIntoView({behavior:"smooth"}), 250);
  startMusic();
});

