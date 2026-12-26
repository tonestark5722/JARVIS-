const CACHE = "jarvis-v16";
const ARQUIVOS = ["./", "./index.html", "./manifest.json", "./icon.svg"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: "reload" ignora o cache HTTP: nada de HTML antigo preso
    await Promise.all(ARQUIVOS.map(async caminho => {
      const resposta = await fetch(caminho, { cache: "reload" });
      if (resposta.ok) await cache.put(caminho, resposta);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const chaves = await caches.keys();
    await Promise.all(chaves.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    // Recarrega as janelas abertas uma vez para a versao nova assumir na hora,
    // sem o senhor precisar fechar e abrir o aplicativo varias vezes.
    const janelas = await self.clients.matchAll({ type: "window" });
    await Promise.all(janelas.map(j => j.navigate(j.url).catch(() => {})));
  })());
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
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.pathname.endsWith("/icon-192.png")) return e.respondWith(iconePng(192));
  if (url.pathname.endsWith("/icon-512.png")) return e.respondWith(iconePng(512));
  if (url.origin !== self.location.origin) return; // APIs externas: direto, sem cache
  // Network-first sem cache HTTP: sempre busca a versao nova; cache so como reserva offline
  e.respondWith((async () => {
    try {
      const resposta = await fetch(e.request, { cache: "no-store" });
      if (resposta.ok) {
        const cache = await caches.open(CACHE);
        cache.put(e.request, resposta.clone());
      }
      return resposta;
    } catch (erro) {
      const guardado = await caches.match(e.request, { ignoreSearch: true });
      if (guardado) return guardado;
      if (e.request.mode === "navigate") return caches.match("./index.html");
      throw erro;
    }
  })());
});
