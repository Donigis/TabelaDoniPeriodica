/* =====================================================================
   MOTOR QUÍMICO (sem dependência de Three.js)
   - Processa os 118 elementos (família, posição, configuração eletrônica)
   - Lê fórmulas e SMILES, gera geometria 3D (VSEPR + relaxação)
   - Reconhece receitas e produz feedback científico
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const SUP = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
  const SUB = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
  const DESUB = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'};
  TP.sobrescrito = s => String(s).replace(/\d/g, d => SUP[d]);
  TP.subscrito = s => String(s).replace(/\d/g, d => SUB[d]);

  /* ---------------- Configuração eletrônica ---------------- */
  const ORDEM = ['1s','2s','2p','3s','3p','4s','3d','4p','5s','4d','5p','6s','4f','5d','6p','7s','5f','6d','7p'];
  const CAP = {s:2,p:6,d:10,f:14};
  const NUCLEOS = [[86,'Rn'],[54,'Xe'],[36,'Kr'],[18,'Ar'],[10,'Ne'],[2,'He']];
  function madelung(z) {
    const out = []; let r = z;
    for (const o of ORDEM) { if (r <= 0) break; const n = Math.min(CAP[o[1]], r); out.push([o, n]); r -= n; }
    return out;
  }
  function configTexto(z) {
    if (TP.CONFIG_EXCECOES[z]) return TP.CONFIG_EXCECOES[z];
    const nucleo = NUCLEOS.find(([zn]) => zn < z);
    const orb = madelung(z);
    if (!nucleo) return orb.map(([o, n]) => o + n).join(' ');
    let skip = nucleo[0];
    const rest = [];
    for (const [o, n] of orb) { if (skip > 0) { skip -= n; continue; } rest.push(o + n); }
    return '[' + nucleo[1] + '] ' + rest.join(' ');
  }
  function camadas(z) {
    let txt = configTexto(z), extra = [];
    const m = txt.match(/^\[(\w+)\]\s*/);
    if (m) {
      const zn = NUCLEOS.find(x => x[1] === m[1])[0];
      extra = madelung(zn).map(([o, n]) => o + n);
      txt = txt.slice(m[0].length);
    }
    const sh = [];
    (extra.join(' ') + ' ' + txt).replace(/(\d)([spdf])(\d+)/g, (_, n, l, e) => { sh[n - 1] = (sh[n - 1] || 0) + (+e); });
    for (let i = 0; i < sh.length; i++) sh[i] = sh[i] || 0;
    return sh;
  }
  TP.formatarConfig = t => t.replace(/([spdf])(\d+)/g, (_, l, e) => l + TP.sobrescrito(e));

  /* ---------------- Posição na tabela ---------------- */
  function posicao(z) {
    const limites = [2, 10, 18, 36, 54, 86, 118];
    let periodo = limites.findIndex(l => z <= l) + 1;
    const ini = periodo === 1 ? 1 : limites[periodo - 2] + 1;
    const k = z - ini;
    let grupo = null, col, lin = periodo;
    if (periodo === 1) grupo = z === 1 ? 1 : 18;
    else if (periodo <= 3) grupo = k < 2 ? k + 1 : k + 11;
    else if (periodo <= 5) grupo = k + 1;
    else {
      if (k < 2) grupo = k + 1;
      else if (k < 17) grupo = null; // série f
      else grupo = k - 13;
    }
    if (grupo !== null) col = grupo;
    else { col = 3 + (k - 2); lin = periodo === 6 ? 9 : 10; }
    return {periodo, grupo, col, lin};
  }

  /* ---------------- Montagem dos elementos ---------------- */
  TP.ELEMENTOS = TP.ELEMENTOS_RAW.map(r => {
    const [z, s, nome, massa, pf, pe, cur, flag] = r;
    const fam = TP.familiaDe(z);
    const p = posicao(z);
    const cfg = configTexto(z);
    const vis = Object.assign({}, TP.VISUAL[s] || {});
    if (!vis.f) {
      if (pf === null && pe === null) vis.f = 'nucleo';
      else vis.f = 'bloco';
      vis.c = vis.c || (fam === 'actinideo' ? '#a5a9ac' : '#b9bdc4');
      vis.m = vis.m ?? 1; vis.r = vis.r ?? .32;
    }
    const metal = ['alcalino','alcalinoterroso','transicao','postransicao','lantanideo','actinideo','desconhecido'].includes(fam);
    return {
      z, s, nome, massa, massaTxt: typeof massa === 'string' ? massa : String(massa).replace('.', ','),
      massaNum: typeof massa === 'string' ? parseFloat(massa.replace(/[\[\]]/g, '')) : massa,
      pf, pe, pfK: pf === null ? null : pf + 273.15, peK: pe === null ? null : pe + 273.15,
      cur, estimado: flag === 'e', fam, ...p, config: cfg, configFmt: TP.formatarConfig(cfg) + (z >= 104 ? ' (prevista)' : ''),
      camadas: camadas(z), vis, metal,
      radioativo: z === 43 || z === 61 || z >= 84
    };
  });
  TP.EL = {}; TP.ELEMENTOS.forEach(e => TP.EL[e.s] = e);

  /* Estado físico a uma temperatura (K), 1 atm */
  TP.estadoEm = function (el, T) {
    if (el.pfK === null && el.peK === null) return 'desconhecido';
    if (el.pfK === null) return T < el.peK ? 'liquido' : 'gas'; // hélio
    if (T < el.pfK) return 'solido';
    if (el.peK === null || T < el.peK) return (el.peK !== null && el.peK <= el.pfK) ? 'gas' : 'liquido';
    return 'gas';
  };
  TP.NOME_ESTADO = {solido:'Sólido', liquido:'Líquido', gas:'Gasoso', desconhecido:'Desconhecido'};
  TP.estado25 = el => {
    const e = TP.estadoEm(el, 298.15);
    if (e !== 'desconhecido') return TP.NOME_ESTADO[e];
    if (el.s === 'Cn' || el.s === 'Fl') return 'Desconhecido (talvez líquido ou gasoso)';
    return 'Desconhecido (previsto sólido)';
  };

  /* ---------------- Fórmulas ---------------- */
  TP.lerFormula = function (f) {
    const s = f.replace(/[₀-₉]/g, c => DESUB[c]);
    let i = 0;
    function grupo() {
      const c = {};
      while (i < s.length && s[i] !== ')') {
        if (s[i] === '(') { i++; const g = grupo(); i++; const n = num(); for (const k in g) c[k] = (c[k] || 0) + g[k] * n; }
        else if (/[A-Z]/.test(s[i])) {
          let el = s[i++]; while (i < s.length && /[a-z]/.test(s[i])) el += s[i++];
          const n = num(); c[el] = (c[el] || 0) + n;
        } else i++;
      }
      return c;
    }
    function num() { let t = ''; while (i < s.length && /\d/.test(s[i])) t += s[i++]; return t ? +t : 1; }
    return grupo();
  };
  TP.chave = c => Object.keys(c).filter(k => c[k] > 0).sort().map(k => k + c[k]).join('');
  TP.hill = function (c) {
    const ks = Object.keys(c).filter(k => c[k] > 0);
    const ord = ks.includes('C') ? ['C', 'H'].filter(k => ks.includes(k)).concat(ks.filter(k => k !== 'C' && k !== 'H').sort()) : ks.sort();
    return ord.map(k => k + (c[k] > 1 ? TP.subscrito(c[k]) : '')).join('');
  };

  /* ---------------- SMILES simplificado ---------------- */
  const ORG = ['Cl', 'Br', 'B', 'C', 'N', 'O', 'P', 'S', 'F', 'I'];
  const VAL = {B:[3], C:[4], N:[3,5], O:[2], P:[3,5], S:[2,4,6], F:[1], Cl:[1], Br:[1], I:[1]};
  TP.lerSmiles = function (smi) {
    const at = [], lig = [];
    let i = 0, prev = -1, bond = null; const pilha = [], aneis = {};
    function add(el, o) { at.push(Object.assign({el, carga:0, hExp:null, arom:false, bracket:false}, o)); return at.length - 1; }
    function liga(a, b, ord) {
      if (ord === null) ord = (at[a].arom && at[b].arom) ? 1.5 : 1;
      lig.push([a, b, ord]);
    }
    while (i < smi.length) {
      const c = smi[i];
      if (c === '(') { pilha.push(prev); i++; continue; }
      if (c === ')') { prev = pilha.pop(); i++; continue; }
      if (c === '.') { prev = -1; i++; continue; }
      if (c === '-') { bond = 1; i++; continue; }
      if (c === '=') { bond = 2; i++; continue; }
      if (c === '#') { bond = 3; i++; continue; }
      if (c === ':') { bond = 1.5; i++; continue; }
      if (/\d/.test(c)) {
        if (aneis[c] !== undefined) { liga(prev, aneis[c].a, bond ?? aneis[c].b); delete aneis[c]; }
        else aneis[c] = {a: prev, b: bond};
        bond = null; i++; continue;
      }
      let idx;
      if (c === '[') {
        const fim = smi.indexOf(']', i);
        const m = smi.slice(i + 1, fim).match(/^(\d*)([A-Z][a-z]?|[a-z]+)(H\d*)?([+-]\d*|[+-]+)?$/);
        let el = m[2], arom = false;
        if (/^[a-z]/.test(el)) { arom = true; el = el[0].toUpperCase() + el.slice(1); }
        let carga = 0;
        if (m[4]) { const sg = m[4][0] === '+' ? 1 : -1; const r = m[4].slice(1); carga = sg * (r === '' ? 1 : (/^\d+$/.test(r) ? +r : r.length + 1)); }
        idx = add(el, {carga, hExp: m[3] ? (m[3].length > 1 ? +m[3].slice(1) : 1) : 0, bracket:true, arom});
        i = fim + 1;
      } else {
        let el = null, arom = false;
        for (const o of ORG) if (smi.startsWith(o, i)) { el = o; break; }
        if (!el && /[bcnops]/.test(c)) { el = c.toUpperCase(); arom = true; }
        if (!el) throw new Error('SMILES inválido: ' + smi);
        i += el.length; idx = add(el, {arom});
      }
      if (prev >= 0) liga(prev, idx, bond);
      bond = null; prev = idx;
    }
    // hidrogênios implícitos
    const n0 = at.length;
    for (let a = 0; a < n0; a++) {
      const A = at[a]; let nh = 0;
      if (A.bracket) nh = A.hExp || 0;
      else if (VAL[A.el]) {
        let soma = 0; lig.forEach(([x, y, o]) => { if (x === a || y === a) soma += (o === 1.5 ? 1 : o); });
        if (A.arom) soma += 1;
        const v = VAL[A.el].find(v => v >= soma); nh = v !== undefined ? v - soma : 0;
      }
      for (let k = 0; k < nh; k++) { const h = add('H', {}); lig.push([a, h, 1]); }
    }
    return {at, lig};
  };

  /* ---------------- Geometria 3D: VSEPR + relaxação ---------------- */
  function raio(el) { return TP.RAIO[el] || 1.4; }
  function anguloIdeal(sn, lp) {
    if (sn <= 2) return 180;
    if (sn === 3) return lp === 0 ? 120 : 117;
    if (sn === 4) return lp === 0 ? 109.47 : lp === 1 ? 107 : 104.5;
    if (sn === 5) return lp === 3 ? 180 : 90;
    return 90;
  }
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

  TP.geometriaMolecula = function (sub) {
    if (sub.liga) {
      // rede metálica compacta: átomos distribuídos conforme a receita
      const lista = []; Object.entries(sub.rec).forEach(([e, n]) => { for (let i = 0; i < n; i++) lista.push(e); });
      const R = rng(lista.length * 131 + 7), at = [], s = 2.7;
      const intersticial = sub.rec.C ? 'C' : null;
      const metais = lista.filter(e => e !== intersticial);
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
        const el = metais[Math.floor(R() * metais.length)];
        at.push({el, p: [x * s, y * s, z * s]});
      }
      // garante ao menos uma ocorrência de cada metal
      [...new Set(metais)].forEach((e, i) => { if (!at.some(a => a.el === e)) at[(i * 7 + 4) % at.length].el = e; });
      if (intersticial) [[.5,.5,.5],[-.5,-.5,.5],[.5,-.5,-.5]].forEach(q => at.push({el: 'C', p: q.map(v => v * s)}));
      return {atomos: at, ligacoes: [], metalica: true};
    }
    if (sub.lat) {
      const g = TP.rede(sub.lat);
      if (sub.lat === 'salgema') {
        const ks = Object.keys(sub.comp);
        const cat = ks.find(k => (TP.CARGA_ION[k] || 0) > 0) || ks[0], an = ks.find(k => k !== cat);
        g.atomos.forEach(a => a.el = a.el === 'A' ? cat : an);
      }
      return g;
    }
    const {at, lig} = TP.lerSmiles(sub.smi);
    const N = at.length, viz = at.map(() => []);
    lig.forEach(([a, b, o]) => { viz[a].push([b, o]); viz[b].push([a, o]); });
    const R = rng(N * 977 + sub.smi.length * 31);
    const P = at.map(() => [(R() - .5) * N * .6, (R() - .5) * N * .6, (R() - .5) * N * .6]);
    if (N === 1) P[0] = [0, 0, 0];
    // restrições de distância
    const restr = [];
    lig.forEach(([a, b, o]) => {
      const f = o >= 3 ? .87 : o >= 2 ? .9 : o === 1.5 ? .94 : 1;
      restr.push([a, b, (raio(at[a].el) + raio(at[b].el)) * f, 1]);
    });
    at.forEach((A, c) => {
      const v = viz[c]; if (v.length < 2) return;
      let ang;
      if (sub.ang && !(A.el === 'H')) ang = sub.ang;
      else if (TP.VALENCIA[A.el] !== undefined && !A.arom) {
        const ordem = v.reduce((s, [, o]) => s + (o === 1.5 ? 1.5 : o), 0);
        const lp = Math.max(0, Math.floor((TP.VALENCIA[A.el] - A.carga - ordem) / 2));
        ang = anguloIdeal(v.length + lp, lp);
        if (v.length === 2 && v.some(([, o]) => o >= 3)) ang = 180;
        if (v.length === 2 && v.filter(([, o]) => o === 2).length === 2) ang = 180;
      } else if (A.arom) ang = 120;
      else ang = v.length === 2 ? 180 : v.length === 3 ? 120 : 109.47;
      const th = ang * Math.PI / 180;
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
        const a = v[i][0], b = v[j][0];
        const la = raio(A.el) + raio(at[a].el), lb = raio(A.el) + raio(at[b].el);
        restr.push([a, b, Math.sqrt(la * la + lb * lb - 2 * la * lb * Math.cos(th)), .6]);
      }
    });
    const ligado = new Set(lig.map(([a, b]) => a < b ? a + '_' + b : b + '_' + a));
    const ion = at.map(a => a.carga);
    for (let it = 0; it < 900; it++) {
      const k = it < 600 ? .5 : .2;
      for (const [a, b, d, w] of restr) {
        const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], dz = P[b][2] - P[a][2];
        const L = Math.hypot(dx, dy, dz) || 1e-4, f = (L - d) / L * .5 * w * k;
        P[a][0] += dx * f; P[a][1] += dy * f; P[a][2] += dz * f;
        P[b][0] -= dx * f; P[b][1] -= dy * f; P[b][2] -= dz * f;
      }
      for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
        if (ligado.has(a + '_' + b)) continue;
        const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], dz = P[b][2] - P[a][2];
        const L = Math.hypot(dx, dy, dz) || 1e-4;
        let alvo = null, w = .15;
        if (ion[a] * ion[b] < 0) { alvo = (raio(at[a].el) + raio(at[b].el)) * 1.25; w = .25; }
        const min = (raio(at[a].el) + raio(at[b].el)) * 1.45;
        if (alvo !== null && L > alvo) { const f = (L - alvo) / L * .5 * w; P[a][0] += dx * f; P[a][1] += dy * f; P[a][2] += dz * f; P[b][0] -= dx * f; P[b][1] -= dy * f; P[b][2] -= dz * f; }
        else if (L < min) { const f = (L - min) / L * .5 * w; P[a][0] += dx * f; P[a][1] += dy * f; P[a][2] += dz * f; P[b][0] -= dx * f; P[b][1] -= dy * f; P[b][2] -= dz * f; }
      }
      // mantém fragmentos desconexos próximos do centro
      for (let a = 0; a < N; a++) for (let q = 0; q < 3; q++) P[a][q] *= .9995;
    }
    centralizar(P);
    const contatos = [];
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) if (ion[a] * ion[b] < 0 && !ligado.has(a + '_' + b)) {
      const L = Math.hypot(P[b][0] - P[a][0], P[b][1] - P[a][1], P[b][2] - P[a][2]);
      if (L < (raio(at[a].el) + raio(at[b].el)) * 1.6) contatos.push([a, b, 0]);
    }
    return {atomos: at.map((A, i) => ({el: A.el, p: P[i], carga: A.carga})), ligacoes: lig.concat(contatos)};
  };
  function centralizar(P) {
    const c = [0, 0, 0]; P.forEach(p => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; });
    c.forEach((v, i) => c[i] = v / P.length);
    P.forEach(p => { p[0] -= c[0]; p[1] -= c[1]; p[2] -= c[2]; });
  }

  /* ---------------- Redes cristalinas ---------------- */
  TP.rede = function (tipo) {
    const at = [], lig = [];
    const conecta = (dist, tol, ord) => {
      for (let a = 0; a < at.length; a++) for (let b = a + 1; b < at.length; b++) {
        const L = Math.hypot(at[a].p[0] - at[b].p[0], at[a].p[1] - at[b].p[1], at[a].p[2] - at[b].p[2]);
        if (Math.abs(L - dist) < tol) lig.push([a, b, ord]);
      }
    };
    if (tipo === 'salgema') {
      const s = 2.8;
      for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++)
        at.push({el: (x + y + z) % 2 === 0 ? 'A' : 'B', p: [x * s, y * s, z * s]});
      conecta(s, .01, 0);
    } else if (tipo === 'diamante' || tipo === 'blenda' || tipo === 'cristobalita') {
      const a = tipo === 'cristobalita' ? 7.16 : tipo === 'blenda' ? 4.36 : 3.567;
      const fcc = [[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0]];
      const pts = [];
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
        fcc.forEach(f => {
          const b = [f[0] + i, f[1] + j, f[2] + k];
          pts.push({t: 0, q: b}); pts.push({t: 1, q: [b[0] + .25, b[1] + .25, b[2] + .25]});
        });
      const dentro = q => q.every(v => v > -.01 && v < 1.01);
      pts.filter(p => dentro(p.q)).forEach(p => at.push({el: p.t, p: p.q.map(v => (v - .5) * a)}));
      const d = Math.sqrt(3) / 4 * a;
      if (tipo === 'cristobalita') {
        const si = at.splice(0); si.forEach(s => at.push({el: 'Si', p: s.p}));
        const n = at.length;
        for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) {
          const L = Math.hypot(at[x].p[0] - at[y].p[0], at[x].p[1] - at[y].p[1], at[x].p[2] - at[y].p[2]);
          if (Math.abs(L - d) < .05) {
            const o = at.push({el: 'O', p: [0, 1, 2].map(q => (at[x].p[q] + at[y].p[q]) / 2)}) - 1;
            lig.push([x, o, 1], [y, o, 1]);
          }
        }
      } else {
        at.forEach(t => t.el = tipo === 'blenda' ? (t.el === 0 ? 'Si' : 'C') : 'C');
        conecta(d, .05, 1);
      }
    } else if (tipo === 'grafeno') {
      const d = 1.42;
      const a1 = [d * 1.5, d * Math.sqrt(3) / 2], a2 = [d * 1.5, -d * Math.sqrt(3) / 2];
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const o = [i * a1[0] + j * a2[0], i * a1[1] + j * a2[1]];
        [[0, 0], [d, 0]].forEach(b => {
          const x = o[0] + b[0] - d / 2, y = o[1] + b[1];
          if (Math.hypot(x, y) < 5.2) at.push({el: 'C', p: [x, y, 0]});
        });
      }
      conecta(d, .02, 1.5);
    } else if (tipo === 'c60') {
      const f = (1 + Math.sqrt(5)) / 2, base = [];
      const sinais = (v) => { let out = [[]]; v.forEach(x => { out = out.flatMap(o => x === 0 ? [o.concat(0)] : [o.concat(x), o.concat(-x)]); }); return out; };
      [[0, 1, 3 * f], [1, 2 + f, 2 * f], [f, 2, 2 * f + 1]].forEach(v => sinais(v).forEach(p => base.push(p, [p[1], p[2], p[0]], [p[2], p[0], p[1]])));
      base.forEach(p => at.push({el: 'C', p: p.map(v => v * .71)}));
      conecta(2 * .71, .02, 1.5);
    }
    centralizar(at.map(a => a.p));
    return {atomos: at, ligacoes: lig};
  };

  /* ---------------- Composição de cada substância ---------------- */
  TP.SUBSTANCIAS.forEach(s => {
    s.liga ? (s.comp = Object.assign({}, s.rec)) : (s.comp = TP.lerFormula(s.f));
    s.chave = s.liga ? null : TP.chave(s.comp);
    s.catBase = TP.ORDEM_CATEGORIAS.find(c => s.cat.startsWith(c)) ||
      (s.cat.startsWith('Peróxido') || s.cat.startsWith('Sulfeto') ? 'Sal' : 'Outros');
    if (s.cat.startsWith('Peróxido')) s.catBase = 'Óxido';
  });
  TP.SUB = {}; TP.SUBSTANCIAS.forEach(s => TP.SUB[s.id] = s);

  /* ---------------- Reconhecimento de receitas ---------------- */
  TP.reconhecer = function (cont) {
    const k = TP.chave(cont);
    if (!k) return null;
    const exato = TP.SUBSTANCIAS.find(s => s.chave === k);
    if (exato) return exato;
    const total = Object.values(cont).reduce((a, b) => a + b, 0);
    const els = Object.keys(cont).filter(e => cont[e] > 0).sort().join();
    return TP.SUBSTANCIAS.find(s => s.liga && Object.keys(s.liga).sort().join() === els &&
      Object.entries(s.liga).every(([e, [a, b]]) => cont[e] / total >= a - 1e-9 && cont[e] / total <= b + 1e-9)) || null;
  };

  const fmtLista = arr => arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1];
  const un = (n, s) => n + ' ' + s;
  TP.receitaTexto = c => Object.entries(c).map(([e, n]) => n + ' ' + e).join(' + ');

  /* ---------------- Feedback químico inteligente ---------------- */
  TP.explicar = function (cont) {
    const els = Object.keys(cont).filter(e => cont[e] > 0);
    const total = els.reduce((a, e) => a + cont[e], 0);
    if (!els.length) return {tipo:'info', txt:'A câmara está vazia. Arraste cubos da tabela para cá ou selecione um elemento e use os botões +1 / +5.'};
    const nobres = els.filter(e => TP.EL[e].fam === 'nobre' && !(e === 'Xe' && els.includes('F')));
    if (nobres.length) {
      const e = TP.EL[nobres[0]];
      return {tipo:'erro', txt:`O ${e.nome} é um gás nobre: sua camada de valência já está completa (${e.s === 'He' ? '2' : '8'} elétrons), então ele praticamente não forma ligações. ` +
        (nobres[0] === 'Xe' ? 'Exceção famosa: o xenônio reage com o flúor — experimente 1 Xe + 2 F.' : 'Remova-o e tente combinar outros elementos.')};
    }
    const semDados = els.filter(e => TP.EL[e].z >= 104);
    if (semDados.length) return {tipo:'erro', txt:`O ${TP.EL[semDados[0]].nome} é um elemento superpesado: existe por frações de segundo e apenas alguns átomos já foram produzidos. Sua química é quase desconhecida.`};

    // substância mais próxima com os mesmos elementos
    const mesmo = TP.SUBSTANCIAS.filter(s => !s.liga && TP.chave(Object.fromEntries(Object.keys(s.comp).map(k => [k, 1]))) === TP.chave(Object.fromEntries(els.map(k => [k, 1]))));
    let melhor = null, dist = 1e9;
    mesmo.forEach(s => {
      let d = 0; for (const e of els) d += Math.abs((s.comp[e] || 0) - cont[e]);
      if (d < dist) { dist = d; melhor = s; }
    });
    if (melhor && dist <= Math.max(4, Math.ceil(total * .25))) {
      const mais = [], menos = [];
      for (const e of els) {
        const d = melhor.comp[e] - cont[e];
        if (d > 0) mais.push(`mais ${un(d, e)}`);
        if (d < 0) menos.push(`${un(-d, e)}`);
      }
      let motivo = '';
      if (els.includes('H') && mais.some(m => m.endsWith(' H'))) motivo = 'Faltam hidrogênios para completar as valências: a molécula ficaria com elétrons desemparelhados (um radical instável). ';
      else if (menos.length && !mais.length) motivo = 'Há átomos sobrando: não existem elétrons de valência suficientes para ligá-los de forma estável. ';
      else if (mais.length && !menos.length) motivo = 'Ainda faltam átomos para fechar todas as ligações. ';
      const acao = [mais.length ? 'adicione ' + fmtLista(mais) : '', menos.length ? 'remova ' + fmtLista(menos) : ''].filter(Boolean).join(' e ');
      return {tipo:'quase', txt:`Quase lá! ${motivo}Tente: ${acao} para formar ${melhor.n} (${melhor.f}).`, alvo: melhor.id};
    }

    // ligas com proporção fora da faixa
    const ligaMesma = TP.SUBSTANCIAS.filter(s => s.liga && Object.keys(s.liga).sort().join() === els.slice().sort().join());
    if (ligaMesma.length) {
      const s = ligaMesma[0];
      return {tipo:'quase', txt:`Esses metais formam ${s.n}, mas a proporção não confere. Uma liga é uma mistura com faixa de composição definida: tente ${TP.receitaTexto(s.rec)}.`, alvo: s.id};
    }

    // um único elemento
    if (els.length === 1) {
      const e = TP.EL[els[0]];
      const simples = TP.SUBSTANCIAS.filter(s => !s.liga && Object.keys(s.comp).length === 1 && s.comp[e.s]);
      if (simples.length) {
        const s = simples.reduce((a, b) => Math.abs(b.comp[e.s] - cont[e.s]) < Math.abs(a.comp[e.s] - cont[e.s]) ? b : a);
        return {tipo:'quase', txt:`${cont[e.s]} átomo(s) de ${e.nome} sozinhos não formam uma molécula estável. Com ${s.comp[e.s]} unidades eles se ligam formando ${s.n} (${s.f}).`, alvo: s.id};
      }
      if (e.metal) return {tipo:'erro', txt:`Átomos de ${e.nome} juntos formam apenas o próprio metal, unidos por ligação metálica (um “mar” de elétrons livres). Para criar algo novo, combine-o com um não metal (O, Cl, S…) ou com outro metal para formar uma liga.`};
      return {tipo:'erro', txt:`O ${e.nome} sozinho não forma nenhuma substância do catálogo nesta quantidade. Combine-o com outros elementos.`};
    }

    // balanço de cargas iônicas
    if (els.length === 2) {
      const [a, b] = els.map(e => TP.EL[e]);
      const ca = TP.CARGA_ION[a.s], cb = TP.CARGA_ION[b.s];
      if (ca && cb && ca * cb < 0) {
        const cat = ca > 0 ? a : b, an = ca > 0 ? b : a;
        const qc = Math.abs(TP.CARGA_ION[cat.s]), qa = Math.abs(TP.CARGA_ION[an.s]);
        const g = (x, y) => y ? g(y, x % y) : x, m = g(qc, qa);
        const nc = qa / m, na = qc / m;
        const form = cat.s + (nc > 1 ? TP.subscrito(nc) : '') + an.s + (na > 1 ? TP.subscrito(na) : '');
        const existe = TP.reconhecer({[cat.s]: nc, [an.s]: na});
        return {tipo:'quase', txt:`O ${cat.nome} tende a formar o íon ${cat.s}${TP.sobrescrito(qc > 1 ? qc : '')}⁺ e o ${an.nome} o íon ${an.s}${TP.sobrescrito(qa > 1 ? qa : '')}⁻. Para que as cargas se anulem a proporção é ${nc} ${cat.s} : ${na} ${an.s} (${form}).` +
          (existe ? '' : ' Esse composto existe, mas ainda não faz parte do catálogo deste laboratório.'), alvo: existe ? existe.id : null};
      }
      if (a.metal && b.metal) {
        const conhecidas = TP.SUBSTANCIAS.filter(s => s.liga && (s.liga[a.s] || s.liga[b.s])).map(s => s.n);
        return {tipo:'erro', txt:`Metais se misturam formando ligas metálicas, mas ${a.nome} + ${b.nome} não está no catálogo.` + (conhecidas.length ? ` Ligas que usam esses metais: ${fmtLista(conhecidas)}.` : '')};
      }
    }

    const contem = TP.SUBSTANCIAS.filter(s => els.every(e => s.comp[e]));
    if (contem.length) {
      const ex = contem.sort((x, y) => Object.keys(x.comp).length - Object.keys(y.comp).length)[0];
      const faltam = Object.keys(ex.comp).filter(e => !cont[e]);
      return {tipo:'quase', txt:`Essa combinação não forma uma substância estável: as valências não se completam (H faz 1 ligação, O faz 2, N faz 3, C faz 4). ` +
        (faltam.length ? `Os mesmos elementos aparecem em ${ex.n} — falta incluir ${fmtLista(faltam)}.` : `Esses elementos aparecem em ${ex.n} (${ex.f}); ajuste as quantidades.`), alvo: ex.id};
    }
    return {tipo:'erro', txt:'Essa mistura não forma uma substância conhecida do catálogo. Pense nas valências: metais doam elétrons, não metais recebem ou compartilham. Use o Caderno de Descobertas para pedir uma dica de receita.'};
  };
})();
