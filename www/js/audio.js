/* =====================================================================
   EFEITOS SONOROS — 100% gerados pela Web Audio API
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const A = TP.Som = {};
  let ctx = null, master = null, ruido = null;
  A.mudo = (() => { try { return localStorage.getItem('tp3d.mudo') === '1'; } catch (e) { return false; } })();
  function pronto() {
    if (A.mudo) return false;
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); master.gain.value = .55;
        const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
        const n = ctx.sampleRate * 1.5; ruido = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = ruido.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { return false; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  A.alternar = function () {
    A.mudo = !A.mudo;
    try { localStorage.setItem('tp3d.mudo', A.mudo ? '1' : '0'); } catch (e) {}
    if (!A.mudo) pronto();
    return A.mudo;
  };
  function tom(freq, dur, tipo, vol, atraso = 0, freqFim) {
    const t = ctx.currentTime + atraso, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(freq, t);
    if (freqFim) o.frequency.exponentialRampToValueAtTime(freqFim, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function chiado(dur, f0, f1, vol, tipo = 'bandpass', q = 1, atraso = 0) {
    const t = ctx.currentTime + atraso, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido; s.loop = true; f.type = tipo; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .15); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .05);
  }
  let ultimoVidro = 0;
  A.vidro = function (agudo = 1) {
    if (!pronto()) return; const now = performance.now(); if (now - ultimoVidro < 70) return; ultimoVidro = now;
    const f = (2300 + Math.random() * 500) * agudo;
    tom(f, .35, 'sine', .07); tom(f * 2.76, .18, 'sine', .03); tom(f * 5.4, .08, 'sine', .015);
  };
  A.encaixe = function () { if (!pronto()) return; tom(520, .09, 'triangle', .16, 0, 880); tom(1760, .12, 'sine', .05, .04); };
  A.remover = function () { if (!pronto()) return; tom(700, .1, 'triangle', .13, 0, 380); };
  A.erro = function () { if (!pronto()) return; tom(220, .18, 'square', .05); tom(180, .25, 'square', .05, .12); };
  A.dica = function () { if (!pronto()) return; [660, 880].forEach((f, i) => tom(f, .22, 'sine', .07, i * .09)); };
  A.descoberta = function () { if (!pronto()) return; [523, 659, 784, 1047, 1319].forEach((f, i) => { tom(f, .6, 'sine', .07, .05 + i * .07); tom(f * 2, .3, 'sine', .02, .05 + i * .07); }); };
  A.sintese = function (fx) {
    if (!pronto()) return;
    chiado(.9, 200, 3200, .16, 'bandpass', 2); tom(110, .9, 'sawtooth', .04, 0, 440);
    const tipos = [].concat(fx);
    if (tipos.includes('exo')) { setTimeout(() => { if (!pronto()) return; chiado(1.2, 4000, 120, .5, 'lowpass', .7); tom(90, 1.1, 'sine', .35, 0, 32); tom(1400, .3, 'sine', .05, 0, 300); }, 900); }
    if (tipos.includes('cristal')) { setTimeout(() => { if (!pronto()) return; [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => tom(f, .7, 'sine', .055, i * .08)); }, tipos.includes('exo') ? 1300 : 900); }
    if (tipos.includes('fluido')) { setTimeout(() => { if (!pronto()) return; chiado(1.4, 300, 1800, .2, 'bandpass', .8); tom(220, 1, 'sine', .05, 0, 330); }, 900); }
    if (tipos.includes('liga')) { setTimeout(() => { if (!pronto()) return; chiado(1.6, 5000, 2500, .14, 'highpass', .5); tom(60, 1.5, 'sine', .2); }, 900); }
  };
  /* ---------- sons do Modo Laboratório ----------
     Curtos e baixos; "q" é a espera em segundos, para o som sair junto com a imagem */
  const varia = (a, b) => a + Math.random() * (b - a);
  function gota(q, vol = .07, f = varia(380, 760)) { tom(f, varia(.06, .12), 'sine', vol, q, f * varia(1.5, 2.1)); }
  const lab = f => function (...a) { if (pronto()) f(...a); };
  A.bolhas = lab((dur = 1.6, q = 0) => { for (let t = 0; t < dur; t += varia(.05, .17)) gota(q + t, .05 * (1 - t / dur * .6)); });
  A.graos = lab((q = 0) => { for (let i = 0; i < 6; i++) { const f = varia(1500, 3600), t = q + .16 + i * varia(.02, .06); tom(f, .05, 'triangle', .035, t); tom(f * 2.3, .03, 'sine', .015, t); } });
  A.liquido = lab((q = 0) => { gota(q + .02, .1, 420); gota(q + .1, .08, 560); chiado(.3, 700, 1600, .05, 'bandpass', 1.2, q); gota(q + .24, .05); });
  A.sopro = lab((q = 0) => { chiado(.45, 900, 2600, .1, 'bandpass', .7, q); });
  A.despejar = lab((liquido = true, q = .42) => {
    if (!liquido) { for (let i = 0; i < 12; i++) tom(varia(1300, 3200), .05, 'triangle', .035, q + .15 + i * .06); return; }
    chiado(.85, 500, 1500, .13, 'bandpass', 1.1, q); for (let t = 0; t < .85; t += varia(.05, .1)) gota(q + t, .06, 300 + t * 420 + varia(0, 120)); // o tom sobe enquanto o tubo enche
  });
  A.fogo = lab((forte = .5) => { chiado(.5, 250, 1400, .13 + forte * .1, 'bandpass', .6); chiado(1.3, 500, 260, .09 + forte * .08, 'lowpass', .6, .25); for (let i = 0; i < 4; i++) chiado(.04, 2600, 1800, .06, 'highpass', 1, .4 + i * varia(.12, .26)); });
  A.forno = lab(() => { tom(55, 1.5, 'sawtooth', .05, 0, 110); tom(110, 1.5, 'sine', .09, 0, 220); tom(880, 1.2, 'sine', .014, .2, 1320); });
  A.gelo = lab(() => { chiado(1.1, 5200, 2400, .08, 'highpass', .6); [2637, 3520, 3136, 4186].forEach((f, i) => tom(f, .3, 'sine', .022, .12 + i * .11)); });
  A.pressao = lab(sobe => { chiado(sobe ? .55 : .8, sobe ? 1500 : 5200, sobe ? 5200 : 1200, .11, 'bandpass', .9); tom(sobe ? 190 : 150, .16, 'triangle', .12, sobe ? .42 : .02, 95); });
  A.estalo = lab((q = 0) => { for (let i = 0; i < 5; i++) chiado(.035, 5200, 2600, .24 - i * .035, 'highpass', .8, q + i * varia(.018, .05)); tom(2100, .09, 'square', .03, q, 480); });
  A.corrente = lab(liga => { tom(liga ? 100 : 160, liga ? .8 : .25, 'sawtooth', .035, 0, liga ? 120 : 60); tom(liga ? 200 : 320, liga ? .8 : .25, 'square', .012); });
  A.giro = lab(liga => { for (let i = 0; i < (liga ? 7 : 3); i++) tom(liga ? 190 + i * 16 : 240 - i * 40, .07, 'triangle', .05, i * (liga ? .1 - i * .006 : .12)); });
  A.neon = lab(() => { chiado(.05, 4200, 3000, .1, 'highpass', 1); chiado(.05, 4200, 3000, .08, 'highpass', 1, .12); tom(120, 1.4, 'sawtooth', .022, .2); tom(240, 1.4, 'sine', .04, .2); tom(720, 1.2, 'sine', .012, .22); });
  A.cristais = lab((q = 0) => { [1568, 2093, 2637, 3136].forEach((f, i) => tom(f, .5, 'sine', .035, q + i * .07)); });
  A.reagir = lab(({violencia = 0, exo = true, gas = false, cristal = false}, q = 0) => {
    if (violencia >= 2) { const v = violencia === 3 ? 1 : .7; chiado(1.1 + v * .5, 4200, 110, .42 * v, 'lowpass', .7, q); tom(95, 1.1, 'sine', .32 * v, q, 34); for (let i = 0; i < 8; i++) chiado(.04, 3600, 2000, .07, 'highpass', 1, q + .25 + i * varia(.05, .12)); }
    else if (violencia === 1) { chiado(.7, 380, 1500, .16, 'bandpass', .8, q); tom(160, .5, 'sine', .12, q, 90); }
    else if (exo) { tom(440, .5, 'sine', .06, q, 660); tom(660, .5, 'sine', .04, q + .1, 990); }
    else { tom(880, .6, 'sine', .05, q, 520); chiado(.7, 4200, 2200, .04, 'highpass', .6, q); }
    if (gas) A.bolhas(1.5, q + .12); if (cristal) A.cristais(q + .3);
  });
  A.desbloquear = () => { pronto(); };
})();
