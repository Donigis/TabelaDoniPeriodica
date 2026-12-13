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
  A.desbloquear = () => { pronto(); };
})();
