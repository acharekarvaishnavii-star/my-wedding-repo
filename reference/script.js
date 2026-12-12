const weddingDate = new Date("2026-12-14T12:23:00+05:30");
const $ = id => document.getElementById(id);

$("openInvite").addEventListener("click", () => {
  document.querySelector(".site-header").scrollIntoView({behavior:"smooth"});
  setTimeout(() => document.getElementById("home").scrollIntoView({behavior:"smooth"}), 250);
  startMusic();
});

function updateCountdown(){
  const diff = weddingDate.getTime() - Date.now();
  if(diff <= 0){ $("countdown").innerHTML = "<p>आजचा मंगल दिवस! शुभविवाह! ♥</p>"; return; }
  $("days").textContent = Math.floor(diff/86400000);
  $("hours").textContent = Math.floor(diff/3600000)%24;
  $("minutes").textContent = Math.floor(diff/60000)%60;
  $("seconds").textContent = Math.floor(diff/1000)%60;
}
updateCountdown(); setInterval(updateCountdown,1000);

const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target);}
}), {threshold:.1});
document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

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
  ctx.font = "600 19px Georgia"; ctx.fillText("SCRATCH TO REVEAL",r.width/2,r.height/2-4);
  ctx.font = "12px Arial"; ctx.fillText("✦  शुभविवाह मुहूर्त  ✦",r.width/2,r.height/2+22);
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

// Audio starts only after a visitor taps; this is required by most browsers.
const audio = $("bgMusic");
async function startMusic(){
  try{await audio.play();$("musicToggle").innerHTML="♫ <span>Pause music</span>";}
  catch(err){$("musicToggle").innerHTML="♫ <span>Tap to play</span>";}
}
$("musicToggle").addEventListener("click",async()=>{
  if(audio.paused) await startMusic();
  else{audio.pause();$("musicToggle").innerHTML="♫ <span>Play music</span>";}
});

$("shareWhatsApp").addEventListener("click",()=>{
  const msg = "॥ श्री गणेशाय नमः ॥ Rohit & Diya invite you to their wedding on Monday, 14 December 2026. Haldi: 9:00 AM. Wedding muhurta: 12:23 PM. Venue: Kala Govind Lawns, Kunjirwadi, Pune–Solapur Highway. आपली उपस्थिती प्रार्थनीय आहे! ❤️ ";
  window.open("https://wa.me/?text="+encodeURIComponent(msg+location.href),"_blank","noopener");
});

// Continuous falling flower petals across the full invitation.
(function createFallingPetals(){
  const layer = document.getElementById("petalLayer");
  if(!layer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colours = ["#e7a928","#f2c64c","#d85b45","#f0a0a0","#f7d98b"];
  for(let i=0;i<24;i++){
    const petal=document.createElement("span");
    petal.className="falling-petal";
    petal.style.setProperty("--left",(Math.random()*100)+"%");
    petal.style.setProperty("--size",(7+Math.random()*9)+"px");
    petal.style.setProperty("--duration",(11+Math.random()*13)+"s");
    petal.style.setProperty("--delay",(-Math.random()*22)+"s");
    petal.style.setProperty("--sway",(-65+Math.random()*130)+"px");
    petal.style.setProperty("--rotation",(Math.random()*360)+"deg");
    petal.style.setProperty("--petal-color",colours[Math.floor(Math.random()*colours.length)]);
    layer.appendChild(petal);
  }
})();
