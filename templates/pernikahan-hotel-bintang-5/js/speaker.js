/* =====================================================================
   speaker.js — musik dari speaker ballroom
   Bawaan MATI: config.js -> speaker.url kosong, jadi tidak ada suara. Admin mengunggah audio
   (Undangan > Data > Speaker) atau menulis alamat berkas di speaker.url; setelah tamu masuk ke dunia undangan,
   audio diputar. Volume mengikuti jarak ke speaker terdekat (S.speakers di js/scenes.js): makin jauh makin pelan, hening di jarak 34.
   W.speakerFx = { hasAudio, playing, muted, level, toggle() }; woofer di scene berdenyut mengikuti level.
   ===================================================================== */
(function () {
  'use strict';
  const W = window.W, CFG = W.CFG;
  const cfg = (CFG && CFG.speaker && typeof CFG.speaker === 'object') ? CFG.speaker : {};
  const url = String(cfg.url || '').trim();
  /* hanya berkas dalam folder assets/audio undangan, atau alamat https */
  const ok = /^assets\/audio\/[A-Za-z0-9_.-]+(\?v=\d+)?$/.test(url) || /^https:\/\/[^\s"'<>]+$/.test(url);
  const fx = W.speakerFx = { hasAudio: ok, playing: false, muted: false, level: 0, toggle() { fx.muted = !fx.muted; if (el) el.muted = fx.muted; W.toast && W.toast(fx.muted ? 'Musik speaker dimatikan untukmu.' : 'Musik speaker menyala.', 1.8); } };
  if (!ok) return;

  const base = Math.max(0, Math.min(100, Number(cfg.volume != null ? cfg.volume : 80))) / 100;
  const NEAR = 3, FAR = 34;   /* jarak (satuan dunia): penuh sampai NEAR, hening mulai FAR */
  let el = null, an = null, buf = null, begun = false, failed = false;

  function begin() {
    begun = true;
    el = new Audio(); el.preload = 'auto'; el.loop = cfg.ulang !== false; el.volume = 0; el.muted = fx.muted;
    el.src = url;
    /* analyser (denyut woofer) hanya untuk berkas satu-asal; alamat luar tanpa CORS dibiarkan tanpa analyser agar tetap berbunyi */
    let same = true;
    try { same = new URL(url, location.href).origin === location.origin; } catch (e) { same = false; }
    const AC = same && W.audioCtx && W.audioCtx();
    if (AC) {
      try {
        const src = AC.createMediaElementSource(el); an = AC.createAnalyser(); an.fftSize = 256; buf = new Uint8Array(an.fftSize);
        src.connect(an); an.connect(AC.destination);
      } catch (e) { an = null; }
    }
    el.addEventListener('error', () => { failed = true; fx.playing = false; });
    tryPlay();
  }
  function tryPlay() {
    if (!el || failed) return;
    const AC = W.audioCtx && W.audioCtx();
    if (AC && AC.state === 'suspended') AC.resume().catch(() => { });
    el.play().then(() => { fx.playing = true; }).catch(() => { fx.playing = false; });
  }
  /* peramban kadang menunda putar otomatis sampai ada sentuhan: coba lagi pada interaksi berikutnya */
  ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => { if (el && !fx.playing && !failed) tryPlay(); }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!el) return; if (document.hidden) el.pause(); else if (W.started) tryPlay(); });

  setInterval(() => {
    if (!W.started || !W.S) return;
    if (!begun) begin();
    if (!el || failed) return;
    const sp = W.S.speakers;
    let vol = 0;
    if (sp && sp.length) {
      let d = 1e9; for (const s of sp) d = Math.min(d, Math.hypot(W.pos.x - s.x, W.pos.z - s.z));
      const t = Math.min(1, Math.max(0, (d - NEAR) / (FAR - NEAR)));
      vol = base * (1 - t) * (1 - t);   /* makin jauh dari speaker makin pelan, hening di jarak FAR */
    }
    const A = W.audioOn ? W.audioOn() : { nature: true, sfx: true };
    if (!A.nature && !A.sfx) vol = 0;   /* tombol speaker di HUD (suara mati) ikut membisukan musik */
    el.volume += (Math.max(0, Math.min(1, vol)) - el.volume) * 0.35;
    fx.playing = !el.paused && !el.ended && el.readyState > 2;
    if (an && fx.playing) {
      an.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
      const lv = Math.min(1, Math.sqrt(s / buf.length) * 3.2); fx.level += (lv - fx.level) * 0.5;
    } else if (fx.playing) fx.level = 0.25 + 0.25 * Math.abs(Math.sin(performance.now() / 180));
    else fx.level *= 0.8;
  }, 90);
})();
