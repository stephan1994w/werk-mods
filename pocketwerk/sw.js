// Network only. Never cache conversations, pairing links or saved previews.
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.mode!=='navigate'||request.method!=='GET'||new URL(request.url).pathname!=='/')return;
 event.respondWith(fetch(request).catch(()=>new Response(
  '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pocketwerk</title><style>body{color-scheme:light dark;background:Canvas;color:CanvasText;font:17px system-ui;padding:12vh 8vw}a{color:inherit}</style><h1>Pocketwerk</h1><p>Check Tailscale is connected and your Mac is awake with Werk open.</p><a href="/">Try again</a>',
  {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
