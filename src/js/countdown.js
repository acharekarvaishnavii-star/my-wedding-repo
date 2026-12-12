import { $ } from "./dom.js";
import { escapeHtml } from "./content.js";
import { weddingDate, text } from "./config.js";

function updateCountdown(){
  const diff = weddingDate.getTime() - Date.now();
  if(diff <= 0){ $("countdown").innerHTML = `<p>${escapeHtml(text("interaction.countdownFinished"))}</p>`; return; }
  $("days").textContent = Math.floor(diff/86400000);
  $("hours").textContent = Math.floor(diff/3600000)%24;
  $("minutes").textContent = Math.floor(diff/60000)%60;
  $("seconds").textContent = Math.floor(diff/1000)%60;
}
updateCountdown(); setInterval(updateCountdown,1000);

