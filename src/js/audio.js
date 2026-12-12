import { $ } from "./dom.js";
import { text } from "./config.js";
import { escapeHtml } from "./content.js";

// Audio starts only after a visitor taps; this is required by most browsers.
const audio = $("bgMusic");
export async function startMusic(){
  try{await audio.play();$("musicToggle").innerHTML=`♫ <span>${escapeHtml(text("interaction.musicPause"))}</span>`;}
  catch(err){$("musicToggle").innerHTML=`♫ <span>${escapeHtml(text("interaction.musicBlocked"))}</span>`;}
}
$("musicToggle").addEventListener("click",async()=>{
  if(audio.paused) await startMusic();
  else{audio.pause();$("musicToggle").innerHTML=`♫ <span>${escapeHtml(text("interaction.musicPlay"))}</span>`;}
});

