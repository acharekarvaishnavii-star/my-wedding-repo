import { $ } from "./dom.js";
import { text } from "./config.js";

// Scratch-to-reveal card
const canvas = $("scratchCanvas"), ctx = canvas.getContext("2d");
let drawing = false, revealed = false;
function paintScratch(){
  const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(r.width*dpr); canvas.height = Math.round(r.height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const grad = ctx.createLinearGradient(0,0,r.width,r.height);
  grad.addColorStop(0,"#e4cf9d"); grad.addColorStop(.45,"#b58a50"); grad.addColorStop(1,"#e7d4aa");
  ctx.fillStyle = grad; ctx.fillRect(0,0,r.width,r.height);
  ctx.fillStyle = "#fff5df"; ctx.textAlign = "center";
  ctx.font = "600 19px Georgia"; ctx.fillText(text("interaction.scratchTitle"),r.width/2,r.height/2-4);
  ctx.font = "12px Arial"; ctx.fillText(text("interaction.scratchSubtitle"),r.width/2,r.height/2+22);
}
function scratch(e){
  const r = canvas.getBoundingClientRect(), p = e;
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath(); ctx.arc(p.clientX-r.left,p.clientY-r.top,23,0,Math.PI*2); ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}
canvas.addEventListener("pointerdown",e=>{if(revealed)return;drawing=true;canvas.setPointerCapture(e.pointerId);scratch(e)});
canvas.addEventListener("pointermove",e=>{if(drawing)scratch(e)});
canvas.addEventListener("pointerup",()=>drawing=false);
canvas.addEventListener("pointercancel",()=>drawing=false);
function revealDate(){revealed=true;canvas.style.transition="opacity .5s";canvas.style.opacity="0";canvas.style.pointerEvents="none";}
$("revealDate").addEventListener("click",revealDate);
window.addEventListener("resize",()=>{if(!revealed)paintScratch()});
paintScratch();

