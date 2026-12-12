import { $ } from "./dom.js";
import { config, text } from "./config.js";
$("shareWhatsApp").addEventListener("click", () => {
  const url = new URL(config.links.whatsApp);
  url.searchParams.set("text", text("share.message") + (config.links.publicInvitation || location.href));
  window.open(url.href, "_blank", "noopener");
});
