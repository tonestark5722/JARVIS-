const CACHE = "jarvis-v10";
const ARQUIVOS = ["./", "./index.html", "./manifest.json", "./icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(chaves =>
      Promise.all(chaves.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

async function iconePng(tamanho) {
  const canvas = new OffscreenCanvas(tamanho, tamanho);
  const ctx = canvas.getContext("2d");
  const c = tamanho / 2;
  ctx.fillStyle = "#04070f";
  ctx.fillRect(0, 0, tamanho, tamanho);
  const anel = (raio, largura, cor, inicio, fim) => {
    ctx.beginPath();
    ctx.arc(c, c, raio, inicio, fim);
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.lineCap = "round";
    ctx.stroke();
  };
  anel(tamanho * 0.42, tamanho * 0.028, "#7fd4ff", 0.4, 5.2);
  anel(tamanho * 0.33, tamanho * 0.016, "#4db8ff", 2.2, 7.4);
  anel(tamanho * 0.24, tamanho * 0.024, "#bdeaff", 4.0, 8.6);
  const grad = ctx.createRadialGradient(c, c, 0, c, c, tamanho * 0.15);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.55, "#9fe3ff");
  grad.addColorStop(1, "rgba(60,170,255,0.2)");
  ctx.beginPath();
  ctx.arc(c, c, tamanho * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  const blob = await canvas.convertToBlob({ type: "image/png" });
  return new Response(blob, { headers: { "Content-Type": "image/png" } });
}

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.pathname.endsWith("/icon-192.png")) return e.respondWith(iconePng(192));
  if (url.pathname.endsWith("/icon-512.png")) return e.respondWith(iconePng(512));
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
