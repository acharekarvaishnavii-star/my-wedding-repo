import { $ } from "./dom.js";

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
