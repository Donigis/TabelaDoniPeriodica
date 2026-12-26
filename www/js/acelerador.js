/* =====================================================================
   MOTOR DO ACELERADOR (física nuclear simplificada; não usa a página)

   O que é real: massas, meias-vidas e modos de decaimento (NUBASE2020), a energia
   que cada reação gasta ou libera (E = mc²) e as reações da lista D.CONHECIDAS.
   O que é simplificado: fora dessa lista, o programa escolhe só o caminho mais
   provável (o núcleo esquenta e solta nêutrons, prótons ou partículas alfa até
   esfriar). Na vida real vários caminhos acontecem ao mesmo tempo.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const M = TP.Acel = {}, D = TP.ACEL;

  /* ---------------- núcleos ---------------- */
  const tab = {};
  const QUASE = 1e16; // segundos (300 milhões de anos): na prática não se desfaz
  function carregar(z) {
    if (tab[z]) return tab[z];
    const m = tab[z] = new Map();
    (TP.NUCLEOS[z] || '').split(' ').forEach(s => {
      if (!s) return; const c = s.split(','), visto = c[c.length - 1] !== 'x', est = c[2] === 's';
      m.set(+c[0], {z, a: +c[0], massa: +c[1] / 1000, estavel: est, pct: est ? +c[3] : 0, t: est ? (c[4] && visto ? +c[4] : Infinity) : +c[3], modo: est ? (c[5] || null) : c[2], visto});
    });
    return m;
  }
  const nuc = M.nuc = (z, a) => z < 0 ? null : carregar(z).get(a) || null;
  M.isotopos = z => [...carregar(z).values()];
  M.duravel = n => n.estavel || n.t >= QUASE;
  M.elemento = z => z ? TP.ELEMENTOS[z - 1] : null;
  M.simbolo = (z, a) => z === 0 ? 'n' : TP.sobrescrito(a) + TP.ELEMENTOS[z - 1].s;
  M.nome = (z, a) => z === 0 ? 'nêutron' : `${TP.ELEMENTOS[z - 1].nome.toLowerCase()}-${a}`;
  /* núcleo mais comum na natureza; se não houver nenhum estável, o que dura mais */
  M.comum = function (z) {
    const m = TP.ELEMENTOS[z - 1] && /^\[(\d+)\]$/.exec(TP.ELEMENTOS[z - 1].massa), ficha = m && nuc(z, +m[1]); if (ficha) return ficha; // elemento sem forma natural: o mesmo isótopo da ficha técnica
    const l = M.isotopos(z).filter(n => n.visto), e = l.filter(n => n.estavel && n.pct > 0).sort((a, b) => b.pct - a.pct);
    return e[0] || l.sort((a, b) => b.t - a.t)[0] || null;
  };
  M.alvoPadrao = z => nuc(z, D.ALVO_PADRAO[z]) || M.comum(z);
  /* dá para fazer um alvo com ele? precisa durar pelo menos umas semanas */
  M.serveDeAlvo = n => n && n.z > 0 && n.z < 100 && n.visto && (M.duravel(n) || n.t > 1.7e6);
  M.alvos = z => M.isotopos(z).filter(n => M.serveDeAlvo(n) && (n.estavel || n.t > 1e8 || n === M.alvoPadrao(z) || z > 82)).sort((a, b) => a.a - b.a);

  /* ---------------- textos de números ---------------- */
  const num = (v, d = 1) => Number(v.toPrecision(v < 10 ? 2 : 3)).toLocaleString('pt-BR', {maximumFractionDigits: d});
  M.fmtE = function (E) { // energia em MeV
    if (E < 1e-6) return num(E * 1e6, 3) + ' eV'; if (E < 1e-3) return num(E * 1e6) + ' eV'; if (E < 1) return num(E * 1e3) + ' keV';
    return E >= 1e6 ? num(E / 1e6) + ' TeV' : num(E) + ' MeV';
  };
  M.fmtT = function (s) {
    if (!isFinite(s)) return 'para sempre'; if (s < 1e-6) return 'menos de um milionésimo de segundo';
    const f = (v, um, varios) => { const n = v < 10 ? Math.round(v * 10) / 10 : Math.round(v); return `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`; };
    if (s < 1e-3) return f(s * 1e6, 'milionésimo de segundo', 'milionésimos de segundo'); if (s < 1) return f(s * 1e3, 'milésimo de segundo', 'milésimos de segundo');
    if (s < 120) return f(s, 'segundo', 'segundos'); if (s < 7200) return f(s / 60, 'minuto', 'minutos'); if (s < 172800) return f(s / 3600, 'hora', 'horas');
    if (s < 63113852) return f(s / 86400, 'dia', 'dias'); const a = s / 31556926;
    if (a < 1e4) return f(a, 'ano', 'anos'); if (a < 1e6) return f(a / 1e3, 'mil anos', 'mil anos'); if (a < 1e9) return f(a / 1e6, 'milhão de anos', 'milhões de anos');
    return a < 1e12 ? f(a / 1e9, 'bilhão de anos', 'bilhões de anos') : 'trilhões de anos ou mais';
  };

  /* ---------------- energia necessária ---------------- */
  /* altura do "empurrão" elétrico entre dois núcleos, em MeV (raios de 1,25·A^⅓ fm + 1,6 fm de alcance da força nuclear) */
  const barreira = M.barreira = (z1, a1, z2, a2) => z1 && z2 ? 1.44 * z1 * z2 / (1.25 * (Math.cbrt(a1) + Math.cbrt(a2)) + 1.6) : 0;
  /* núcleos leves conseguem "atravessar a parede" (efeito túnel) bem abaixo da barreira */
  const fracao = (z1, z2) => z1 * z2 <= 10 ? .12 : z1 * z2 <= 60 ? .5 : .92;
  const conhecida = (pk, t) => D.CONHECIDAS.filter(c => c[0] === pk && c[1] === t.z && c[2] === t.a);
  const MASSA = {n: () => nuc(0, 1).massa, p: () => nuc(1, 1).massa, a: () => nuc(2, 4).massa};
  const PARTE = {n: [0, 1], p: [1, 1], a: [2, 4]};

  function resto(z, a, saiu) { let zz = z, aa = a; for (const k in saiu) { zz -= PARTE[k][0] * saiu[k]; aa -= PARTE[k][1] * saiu[k]; } return [zz, aa]; }
  /* energia liberada (+) ou gasta (−), pela diferença de massa */
  function saldo(p, t, prods, saiu) {
    let m = nuc(p.z, p.a).massa + t.massa; prods.forEach(([z, a]) => { const n = nuc(z, a); m -= n ? n.massa : NaN; }); for (const k in saiu) m -= MASSA[k]() * saiu[k];
    return m;
  }
  /* energia mínima do feixe (no laboratório) para gastar Q */
  const limiar = (Q, p, t) => Q >= 0 ? 0 : -Q * (p.a + t.a) / t.a;

  /* ---------------- fissão ---------------- */
  const FISSEIS = {92: [233, 235], 94: [239, 241]};
  function partir(z, a) { // divide em um pedaço de massa ~140 e outro menor, sem perder nada
    if (z === 92 && a === 236) return {prods: [[56, 141], [36, 92]], saiu: {n: 3}};
    const n = a > 245 ? 3 : 2, tot = a - n; let melhor = null;
    for (let a1 = Math.ceil(tot / 2); a1 <= Math.min(tot - 30, Math.max(146, Math.ceil(tot / 2) + 4)); a1++) for (let z1 = Math.round(z * a1 / a) - 2; z1 <= Math.round(z * a1 / a) + 2; z1++) {
      const x = nuc(z1, a1), y = nuc(z - z1, tot - a1); if (!x || !y || !x.visto || !y.visto) continue;
      const nota = -(x.massa + y.massa) - Math.abs(a1 - Math.max(140, tot / 2)) * .8; if (!melhor || nota > melhor.nota) melhor = {nota, prods: [[z1, a1], [z - z1, tot - a1]]};
    }
    return melhor && {prods: melhor.prods, saiu: {n}};
  }

  /* ---------------- o choque ----------------
     devolve {tipo, ...}: repelido · fraco · nada · transforma · captura · fissao · estilhaco · desconhecido */
  M.reagir = function (pk, alvo, E) {
    const p = D.PROJETEIS[pk], t = nuc(alvo[0], alvo[1]), Ecm = E * t.a / (t.a + p.a), V = barreira(p.z, p.a, t.z, t.a), z = p.z + t.z, a = p.a + t.a;
    const r = {pk, p, t, E, Ecm, V, z, a, tunel: V > 0 && Ecm < V * .95};
    if (V && Ecm < V * fracao(p.z, t.z)) return Object.assign(r, {tipo: 'repelido'});
    const ok = (tipo, prods, saiu, Q) => Object.assign(r, {tipo, prods, saiu, Q: Q === undefined ? saldo(p, t, prods, saiu) : Q});
    // 1) o que já foi medido
    const con = conhecida(pk, t).find(c => E >= c[3] && E <= c[4]);
    if (con) {
      const saiu = con[5], prods = con[6] ? [con[6], [z - con[6][0], a - con[6][1]]] : [resto(z, a, saiu)], Q = saldo(p, t, prods, saiu);
      if (isFinite(Q) && E < limiar(Q, p, t)) return Object.assign(r, {tipo: 'fraco'});
      r.medida = true; return ok('transforma', prods, saiu, Q);
    }
    // 2) núcleos pesados que se partem
    if (pk === 'n' && ((FISSEIS[t.z] || []).includes(t.a) || (t.z >= 90 && E > 1.3))) { const f = partir(z, a); if (f) return ok('fissao', f.prods, f.saiu); }
    // 3) juntar tudo e esfriar soltando pedaços
    if (z > 118) return Object.assign(r, {tipo: 'desconhecido', motivo: 'z'});
    const comp = nuc(z, a); if (!comp) return Object.assign(r, {tipo: 'desconhecido', motivo: 'a'});
    let Ex = Ecm + saldo(p, t, [[z, a]], {}); r.Ex = Ex;
    if (Ex < 0) return Object.assign(r, {tipo: 'fraco'});
    if (Ex / a > 3.2) return Object.assign(r, {tipo: 'estilhaco'});
    const saiu = {}; let cz = z, ca = a;
    for (let i = 0; i < 12; i++) {
      const pai = nuc(cz, ca); let melhor = null;
      for (const k of ['n', 'p', 'a']) {
        const [pz, pa] = PARTE[k], f = nuc(cz - pz, ca - pa); if (!f || ca - pa < 1 || cz - pz < (ca - pa > 1 ? 1 : 0)) continue;
        const sep = f.massa + MASSA[k]() - pai.massa, B = barreira(pz, pa, cz - pz, ca - pa) * (k === 'a' ? .85 : .7), sobra = Ex - sep - B;
        if (sobra > .1 && (!melhor || sobra - (k === 'a' ? 2 : 0) > melhor.nota)) melhor = {k, sobra, sep, B, nota: sobra - (k === 'a' ? 2 : 0), z: cz - pz, a: ca - pa};
      }
      if (!melhor) break;
      saiu[melhor.k] = (saiu[melhor.k] || 0) + 1; cz = melhor.z; ca = melhor.a;
      Ex -= melhor.sep + melhor.B + Math.min(melhor.sobra, 2 * Math.sqrt(melhor.sobra / (ca / 8))); // energia que a partícula leva embora
    }
    if (cz === t.z && ca === t.a) return Object.assign(r, {tipo: 'nada'});
    r.raro = t.z >= 90 && p.z > 0; // quase sempre se parte: o que se vê é o raro sobrevivente
    return ok(Object.keys(saiu).length ? 'transforma' : 'captura', [[cz, ca]], saiu);
  };

  /* energia mínima para a partícula entrar no núcleo e conseguir transformá-lo */
  M.energiaMinima = function (pk, alvo) {
    const p = D.PROJETEIS[pk], t = nuc(alvo[0], alvo[1]); if (!p.z) return p.min;
    let e = Math.max(p.min, barreira(p.z, p.a, t.z, t.a) * fracao(p.z, t.z) * (t.a + p.a) / t.a * 1.001);
    for (; e <= p.max; e *= 1.02) { const r = M.reagir(pk, alvo, e); if (!['repelido', 'fraco', 'nada'].includes(r.tipo)) return e; }
    return null;
  };
  /* uma boa energia para o botão "Usar a energia certa" */
  M.energiaBoa = function (pk, alvo) {
    const m = D.MISSOES.find(x => x.proj === pk && x.alvo[0] === alvo[0] && x.alvo[1] === alvo[1]); if (m) return m.E;
    const p = D.PROJETEIS[pk], min = M.energiaMinima(pk, alvo); if (min === null || !p.z) return min;
    const t = nuc(alvo[0], alvo[1]), cheia = barreira(p.z, p.a, t.z, t.a) * (t.a + p.a) / t.a * 1.03;
    for (const e of [Math.max(min * 1.08, cheia), min * 1.08, min]) if (e <= p.max && ['transforma', 'captura', 'fissao'].includes(M.reagir(pk, alvo, e).tipo)) return e;
    return min;
  };

  /* ---------------- decaimento ---------------- */
  const DEC = {b: [1, 0, 'elétron (beta)'], c: [-1, 0, 'pósitron, ou engoliu um elétron'], a: [-2, -4, 'partícula alfa'], n: [0, -1, 'nêutron'], N: [0, -2, '2 nêutrons'], p: [-1, -1, 'próton'], P: [-2, -2, '2 prótons'], B: [2, 0, '2 elétrons'], C: [-2, 0, '2 pósitrons']};
  M.decair = function (z, a) {
    const n = nuc(z, a); if (!n || M.duravel(n) || !n.modo || n.modo === '?') return null;
    if (n.modo === 'f') { const f = partir(z, a); return f && {modo: 'f', t: n.t, prods: f.prods, saiu: f.saiu, solta: 'dois núcleos menores'}; }
    const [dz, da, solta] = DEC[n.modo]; const f = [z + dz, a + da]; if (!nuc(...f)) return null;
    return {modo: n.modo, t: n.t, prods: [f], solta};
  };
  /* caminho completo até um núcleo que não se desfaz (ou até se partir) */
  M.cadeia = function (z, a) { const l = []; for (let i = 0; i < 40; i++) { const d = M.decair(z, a); if (!d) break; l.push(Object.assign({z, a}, d)); if (d.modo === 'f') break; [z, a] = d.prods[0]; } return l; };

  /* ---------------- LHC: chumbo passa raspando em chumbo ---------------- */
  M.alice = function () { const t = nuc(82, 208); return {tipo: 'transforma', especial: 'alice', t, prods: [[79, 203]], saiu: {p: 3, n: 2}, E: 5.02e6, medida: true}; };

  /* ---------------- moléculas ---------------- */
  M.irradiar = function (id, eV) { const m = D.MOLECULAS.find(x => x.id === id); return {m, eV, tipo: eV < m.eV ? 'fraco' : 'quebra'}; };

  /* ---------------- que máquina chega nessa energia? ---------------- */
  M.maquina = function (pk, E) {
    if (pk === 'e') return E < 1e-2 ? 'Canhão de elétrons' : 'Acelerador linear de elétrons';
    const p = D.PROJETEIS[pk];
    if (pk === 'n') return E < 1e-6 ? 'Fonte de nêutrons lentos' : 'Fonte de nêutrons rápidos';
    if (p.a > 12) return 'Acelerador de íons pesados'; if (E < 1.2) return 'Acelerador Cockcroft-Walton'; if (E / p.a < 5) return 'Acelerador Van de Graaff';
    return 'Cíclotron';
  };
})();
