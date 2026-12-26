/* =====================================================================
   MOTOR DO LABORATÓRIO (bancada com 4 tubos)
   Só química e texto: não usa Three.js nem toca na página. Por isso roda
   também fora do navegador (veja testes/testar-lab.js).

   const b = TP.Lab.nova();            cria uma bancada
   b.adicionar('H', 4); b.faisca();    age no tubo ativo (ou passe o nº do tubo)
   Toda ação devolve {ok, msg, eventos} e NUNCA lança erro para o usuário.

   Conteúdo do tubo: {chave: quantidade}. A chave é o símbolo do elemento
   (contado em átomos) ou o id da substância (contada em porções).
   Temperatura em kelvin, pressão em atm. Cada tubo tem um termostato e um
   pistão: a temperatura e a pressão só mudam quando o usuário manda.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const L = TP.LAB, GAS = 8.314, AMB = 298.15, EPS = 1e-6;
  const NTUBOS = 4, MAX_ITEM = 80, MAX_TUBO = 160, MAX_HIST = 240;
  const T_MAX = 6000, P_MIN = .001, P_MAX = 100000;
  const T_QUEBRA = 4500;  // acima disso nenhuma molécula resiste
  const T_PLASMA = 5500;  // acima disso o gás vira plasma sozinho
  const P_PLASMA = 3;     // com eletrodos, o gás só brilha se não estiver muito apertado
  const FRIO = 200;       // abaixo disso quase nada reage
  /* elementos que andam de 2 em 2 → substância do catálogo (quando existe) */
  const PARES = {H: 'h2', O: 'o2', N: 'n2', Cl: 'cl2', F: null, Br: null, I: null};

  /* ---------------- utilidades ---------------- */
  const lim = (v, a, b) => Math.min(b, Math.max(a, v));
  const el = k => TP.EL[k], sub = k => TP.SUB[k], ehLiga = k => !!(sub(k) && sub(k).liga);
  const nobre = k => !!(el(k) && el(k).fam === 'nobre');
  const soma = (a, b, m = 1) => { for (const k in b) a[k] = (a[k] || 0) + b[k] * m; return a; };
  const mdc = (a, b) => b ? mdc(b, a % b) : a;
  const lista = (a, c = ' e ') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + c + a[a.length - 1];
  const num = v => String(v).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d)(?=,|$))/g, '.');
  const total = o => Object.values(o).reduce((a, b) => a + b, 0);
  const fmtTemp = K => num(Math.round(K - 273.15)).replace('-', '−') + ' °C';
  const fmtPressao = P => num(P >= 10 ? Math.round(P) : +P.toFixed(P < .1 ? 3 : 1)) + ' atm';
  const refTemp = K => L.REF_TEMP.find(x => K < x[0])[1];
  const refPressao = P => L.REF_PRESSAO.find(x => P < x[0])[1];
  const ESTADO = {solido: 'sólido', liquido: 'líquido', gas: 'gás', dissolvido: 'dissolvido na água', plasma: 'plasma'};

  const nome = k => sub(k) ? sub(k).n.replace(/ \(.*\)$/, '') : el(k) // sem o comentário entre parênteses: "Calcário (calcita)" → "Calcário"
    ? el(k).nome : k;
  const ALOTROPO = {diamante: ' (diamante)', grafeno: ' (grafeno)', fulereno: ' (fulereno)'};
  const formula = k => ehLiga(k) ? nome(k) : sub(k) ? sub(k).f + (ALOTROPO[k] || '') : k;
  const nomeF = k => ehLiga(k) ? nome(k) : `${nome(k)} (${sub(k) ? sub(k).f : k in PARES ? k + '₂' : k})`;
  const quant = (k, n) => el(k) ? `${n} ${n === 1 ? 'átomo' : 'átomos'} de ${nome(k)}` : `${n} ${n === 1 ? 'porção' : 'porções'} de ${nome(k)}`;
  function apelido(k) {
    if (L.APELIDOS[k]) return L.APELIDOS[k];
    const e = el(k); if (!e) return '';
    if (nobre(k)) return 'gás nobre, que quase nunca reage';
    if (e.metal) return e.radioativo ? 'metal radioativo' : 'metal';
    return ESTADO[estadoPuro(k, AMB, 1)];
  }

  /* equação com coeficientes inteiros, escrevendo H, O, N, Cl... aos pares */
  function equacao(r, p) {
    const impar = [r, p].some(o => Object.entries(o).some(([k, n]) => k in PARES && n % 2)), m = impar ? 2 : 1;
    const coef = o => Object.entries(o).map(([k, n]) => [k in PARES ? k + '₂' : formula(k), k in PARES ? n * m / 2 : n * m]);
    const a = coef(r), b = coef(p), g = a.concat(b).reduce((x, y) => mdc(x, y[1]), 0) || 1;
    const lado = x => x.map(([f, n]) => (n / g > 1 ? n / g + ' ' : '') + f).join(' + ');
    return lado(a) + ' → ' + lado(b);
  }
  /* átomos de uma chave do tubo (ligas guardam a composição à parte) */
  const atomosDe = k => sub(k) ? sub(k).comp : {[k]: 1};

  /* ---------------- estado físico por temperatura e pressão ---------------- */
  function estadoPuro(k, T, P) {
    let pf, pe, op = {};
    const par = Object.keys(PARES).find(e => PARES[e] === k); if (par) k = par; // H₂, O₂, N₂, Cl₂
    if (sub(k)) {
      const pr = L.PROPS[k]; if (!pr) return 'solido';
      pf = pr[0] === null ? null : pr[0] + 273.15; pe = pr[1] === null ? null : pr[1] + 273.15; op = pr[2] || {};
      if (pf === null && pe === null) return 'solido'; // desfaz-se antes de derreter (há uma reação para isso)
    } else {
      pf = el(k).pfK; pe = el(k).peK;
      if (pf === null && pe === null) return 'solido'; // superpesados: previsão
    }
    const fus = pf === null ? -1 : pf + (P - 1) * (k === 'agua' ? .0055 : pf > 400 ? .005 : .015);
    if (pe === null) return T < fus - .01 ? 'solido' : 'liquido';
    // Clausius-Clapeyron: com menos pressão ferve mais frio, com mais pressão ferve mais quente
    const tc = op.tc || pe * 1.6, inv = 1 / pe - GAS * Math.log(P) / (op.hv || 88 * pe);
    const eb = inv <= 1 / tc ? tc : 1 / inv;
    if (T >= eb - .01) return 'gas';
    return T < fus - .01 ? 'solido' : 'liquido';
  }
  function estadoDe(t, k) {
    if (t.dissolvidos.includes(k)) return 'dissolvido';
    return estadoPuro(k, t.T, t.P);
  }
  const aguaLiquida = t => t.itens.agua > 0 && estadoPuro('agua', t.T, t.P) === 'liquido';

  /* ---------------- preparação das reações ---------------- */
  const CAMPOS = ['tempMin', 'tempMax', 'pressaoMin', 'pressaoMax', 'requerFaisca', 'requerEletrolise', 'semEletrolise', 'requerAgitador', 'catalisador'];
  function condicoes(o) {
    const c = {}; CAMPOS.forEach(f => { if (o[f] !== undefined) c[f] = o[f]; });
    if (c.tempMin === undefined) c.tempMin = FRIO;
    return c;
  }
  const assinatura = o => { const g = Object.values(o).reduce(mdc, 0) || 1; return Object.keys(o).sort().map(k => k + o[k] / g).join('.'); };
  function preparar(r, i) {
    r.conds = [condicoes(r)].concat((r.ou || []).map(condicoes));
    r.eq = r.eq || equacao(r.r, r.p);
    r.de = assinatura(r.r); r.para = assinatura(r.p);
    r.tam = total(r.r); r.ordem = i; r.prio = r.prio || 0;
    const ps = Object.keys(r.p), fortes = ps.filter(k => k !== 'agua' && k !== 'co2');
    r.alvos = fortes.length ? fortes : ps; r.principal = r.alvos[0]; // água e gás carbônico só são "o produto" quando não há outro
    r.unico = Object.keys(r.r).length === 1; // só um ingrediente: decomposição ou mudança de forma
    return r;
  }
  /* Substâncias do catálogo sem caminho próprio a partir dos elementos: montagem simplificada com o agitador */
  function sintesesGerais() {
    const diretas = new Set();
    L.REACOES.forEach(r => { if (Object.keys(r.r).every(el)) Object.keys(r.p).forEach(k => diretas.add(k)); });
    return TP.SUBSTANCIAS.filter(s => !s.liga && !Object.values(PARES).includes(s.id) && !diretas.has(s.id) && !L.SO_POR_ETAPAS.includes(s.id))
      .map(s => Object.assign({id: 'sintese-' + s.id, r: Object.assign({}, s.comp), p: {[s.id]: 1}, exato: true, tipoEnergia: 'exo',
        titulo: 'Nova substância: ' + s.n + '!',
        explicacaoSimples: `Os átomos se encaixaram na medida certa (${TP.receitaTexto(s.comp)}) e formaram ${s.n}.`,
        analogia: 'É como montar um brinquedo de blocos: só fecha com as peças certas, na quantidade certa.'},
      s.lab || {requerAgitador: true, tempMin: 280, tempMax: 330, didatica: true,
        dicaLeigo: 'Montagem simplificada: na natureza ou na indústria, isso acontece em várias etapas.'}));
  }
  let REACOES = null;
  function reacoes() {
    if (!REACOES) REACOES = L.REACOES.concat(sintesesGerais()).map(preparar);
    return REACOES;
  }

  /* ---------------- ligas metálicas ---------------- */
  function ligaPossivel(t) {
    const comp = {}, soltos = {};
    for (const k in t.itens) {
      if (t.ligas[k]) soma(comp, t.ligas[k]);
      else if (el(k) && (el(k).metal || k === 'C')) { comp[k] = (comp[k] || 0) + t.itens[k]; soltos[k] = t.itens[k]; }
    }
    if (!Object.keys(soltos).length || Object.keys(comp).length < 2) return null;
    const s = TP.reconhecer(comp); if (!s || !s.liga) return null;
    const maior = Math.max(...Object.values(comp)), usa = Object.assign({}, soltos);
    Object.keys(t.ligas).forEach(k => usa[k] = t.itens[k]);
    const funde = Math.max(...Object.keys(comp).filter(k => comp[k] === maior).map(k => el(k).pfK));
    const c = condicoes(s.lab || {tempMin: funde}); c.tempMax = T_QUEBRA - 1;
    const metais = Object.keys(comp).map(nome);
    return {id: 'liga-' + s.id, liga: s, comp, r: usa, p: {[s.id]: 1}, conds: [c], prio: -1, ordem: 9999, tam: total(usa), de: '', para: '-', principal: s.id, alvos: [s.id],
      eq: Object.entries(comp).map(([k, n]) => (n > 1 ? n + ' ' : '') + k).join(' + ') + ' → ' + s.n, tipoEnergia: 'endo',
      titulo: 'Liga metálica: ' + s.n + '!',
      explicacaoSimples: `${lista(metais)} se misturaram por inteiro e viraram um material novo: ${s.n}.`,
      analogia: 'É como misturar café com leite: depois de mexer, não dá mais para separar com a colher. Ao esfriar, tudo endurece junto.'};
  }

  /* ---------------- quanto dá para reagir e o que falta ---------------- */
  const extensao = (r, itens) => { let m = Infinity; for (const k in r.r) m = Math.min(m, Math.floor((itens[k] || 0) / r.r[k] + EPS)); return m; };
  function completa(r, t, uteis) { // gasta tudo, sem sobras (gases nobres não contam)
    const n = extensao(r, t.itens);
    return n > 0 && uteis.every(k => (r.r[k] || 0) * n === t.itens[k]);
  }
  const uteisDe = (t, r) => Object.keys(t.itens).filter(k => !nobre(k) || (r && r.r[k]));

  /* lista do que falta em um conjunto de condições, na ordem em que faz sentido ajustar */
  function faltas(r, c, t, faisca) {
    const f = [], tMax = c.tempMax === undefined ? T_QUEBRA - 1 : c.tempMax;
    if (r.requerLiquido && !aguaLiquida(t)) {
      if (!t.itens.agua) f.push({ctrl: 'adicionar', cmd: ['adicionar', 'agua', 2], botao: '+2 Água', txt: 'coloque um pouco de água'});
      else f.push({ctrl: 'temperatura', cmd: ['temperatura', AMB], botao: '🌡️ Voltar a 25 °C', txt: 'deixe a água líquida (nem gelo, nem vapor)'});
    }
    if (c.catalisador && t.cat !== c.catalisador) {
      const K = L.CATALISADORES[c.catalisador], uv = c.catalisador === 'UV';
      f.push({ctrl: 'catalisador', cmd: ['catalisador', c.catalisador], botao: uv ? '💡 Ligar Luz UV' : '✨ Colocar ' + K.nome, txt: uv ? 'ligue a Luz UV' : `coloque o catalisador ${K.nome}`});
    }
    if (c.pressaoMin !== undefined && t.P < c.pressaoMin - EPS) {
      const p = L.PRESSOES.find(x => x.atm >= c.pressaoMin - EPS && x.atm <= c.pressaoMin * 4), alvo = p ? p.atm : c.pressaoMin * 2;
      f.push({ctrl: 'pressao', cmd: ['pressao', alvo], botao: '🗜️ Apertar a ' + fmtPressao(alvo), txt: `aumente a pressão para ${fmtPressao(c.pressaoMin)} ou mais` + (p ? ` (${p.nome})` : '')});
    }
    if (c.pressaoMax !== undefined && t.P > c.pressaoMax + EPS) {
      const p = L.PRESSOES.slice().reverse().find(x => x.atm <= c.pressaoMax + EPS);
      f.push({ctrl: 'pressao', cmd: ['pressao', p.atm], botao: '🎈 ' + p.nome, txt: c.pressaoMax < 1 ? `tire o ar do tubo (${p.nome})` : `alivie a pressão (${p.nome})`});
    }
    if (t.T < c.tempMin - EPS) {
      const K = alvoTemp(c.tempMin, tMax);
      f.push({ctrl: 'temperatura', cmd: ['temperatura', K], botao: K === AMB ? '🌡️ Voltar a 25 °C' : '🔥 Aquecer a ' + fmtTemp(K),
        txt: K === AMB ? 'deixe voltar à temperatura ambiente, porque está frio demais' : c.tempMax === undefined || c.tempMax > 2000 ? `aqueça acima de ${fmtTemp(c.tempMin)}` : `aqueça entre ${fmtTemp(c.tempMin)} e ${fmtTemp(c.tempMax)}`});
    } else if (t.T > tMax + EPS) {
      const K = alvoTemp(c.tempMin, tMax);
      f.push({ctrl: 'temperatura', cmd: ['temperatura', K], botao: '❄️ Esfriar a ' + fmtTemp(K), txt: `deixe esfriar abaixo de ${fmtTemp(tMax)}`});
    }
    if (c.semEletrolise && t.eletrodos) f.push({ctrl: 'eletrodos', cmd: ['eletrodos', false], botao: '🔌 Desligar eletrodos', txt: 'desligue os eletrodos'});
    if (c.requerEletrolise && !t.eletrodos) f.push({ctrl: 'eletrodos', cmd: ['eletrodos', true], botao: '🔌 Ligar eletrodos', txt: 'ligue os eletrodos (Eletrólise)'});
    if (c.requerAgitador && !t.agitador) f.push({ctrl: 'agitador', cmd: ['agitador', true], botao: '🌀 Ligar agitador', txt: 'ligue o Agitador para misturar'});
    if (c.requerFaisca && !faisca) f.push({ctrl: 'faisca', cmd: ['faisca'], botao: '⚡ Dar faísca', txt: 'dê o empurrão inicial com ⚡ Faísca'});
    return f;
  }
  function alvoTemp(min, max) {
    const dentro = K => K >= min - EPS && K <= max + EPS;
    if (dentro(AMB)) return AMB;
    const p = L.TEMPERATURAS.find(x => dentro(x.K) && x.K - min <= Math.max(60, min * .25));
    if (p) return p.K;
    const K = Math.ceil((min + Math.min(50, (max - min) / 2) - 273.15) / 10) * 10 + 273.15;
    return dentro(K) ? K : (min + max) / 2;
  }

  /* =====================================================================
     BANCADA
     ===================================================================== */
  function nova() {
    const tubos = Array.from({length: NTUBOS}, (_, i) => novoTubo(i));
    const ouvintes = [];
    let hist = [], ativo = 0, guia = null, serie = 0;

    function novoTubo(i) {
      return {i, itens: {}, ligas: {}, dissolvidos: [], T: AMB, P: 1, eletrodos: false, agitador: false, cat: null, linha: [], receita: [], recente: []};
    }
    const foto = t => Object.assign({}, t, {itens: Object.assign({}, t.itens), ligas: JSON.parse(JSON.stringify(t.ligas)), dissolvidos: t.dissolvidos.slice(),
      linha: t.linha.slice(), receita: t.receita.slice(), recente: t.recente.slice()});
    const volta = (i, f) => Object.assign(tubos[i], foto(f));
    const idx = i => i === undefined || i === null ? ativo : i;
    const falha = (msg, extra) => Object.assign({ok: false, msg, eventos: []}, extra);
    const anotar = (t, e) => { t.linha.push(Object.assign({n: ++serie}, e)); };

    /* ---------- química: dissolver, reagir, mudar de estado ---------- */
    function dissolver(t, produtos) {
      const antes = t.dissolvidos, agua = aguaLiquida(t);
      t.dissolvidos = !agua ? [] : Object.keys(t.itens).filter(k => L.SOLUVEIS[k] &&
        (antes.includes(k) || t.agitador || (produtos && produtos.includes(k)) || estadoPuro(k, t.T, t.P) !== 'solido'));
      return t.dissolvidos.filter(k => !antes.includes(k));
    }
    function escolher(t, faisca, feitas, barradas) {
      if (t.T >= T_QUEBRA) return null;
      const cand = [], uteis = uteisDe(t);
      const testa = r => {
        if (feitas.has(r.id) || barradas.has(r.id) || extensao(r, t.itens) < 1) return;
        for (const f of feitas.values()) if (f.de === r.para && f.para === r.de) return; // não desfaz o que acabou de acontecer
        const us = uteisDe(t, r), exata = r.liga ? false : completa(r, t, us);
        if (r.exato && !exata) return;
        if (r.sozinho && us.some(k => !r.r[k])) return;
        if (!r.conds.some(c => !faltas(r, c, t, faisca).length)) return;
        cand.push({r, exata});
      };
      reacoes().forEach(testa);
      const lg = uteis.length ? ligaPossivel(t) : null; if (lg) testa(lg);
      cand.sort((a, b) => b.r.prio - a.r.prio || b.exata - a.exata || !!a.r.didatica - !!b.r.didatica || (a.exata && b.exata ? b.r.tam - a.r.tam : 0) || a.r.ordem - b.r.ordem);
      return cand.length ? cand[0].r : null;
    }
    function aplicar(t, r) {
      let n = 1;
      if (r.liga) {
        Object.keys(r.r).forEach(k => { delete t.itens[k]; delete t.ligas[k]; });
        n = Math.max(1, Math.round(total(r.comp) / total(r.liga.rec)));
        t.itens[r.liga.id] = n; t.ligas[r.liga.id] = r.comp;
      } else {
        n = extensao(r, t.itens);
        for (const k in r.r) { t.itens[k] -= r.r[k] * n; if (t.itens[k] <= 0) delete t.itens[k]; }
        soma(t.itens, r.p, n);
      }
      return registrarReacao(t, r, n);
    }
    function registrarReacao(t, r, n) {
      const descobertas = Object.keys(r.p).map(k => sub(k) ? k : PARES[k] && r.p[k] * n >= 2 ? PARES[k] : null).filter(Boolean);
      const formados = Object.entries(r.p).map(([k, q]) => quant(k, q * n));
      const ev = {tipo: 'reacao', id: r.id, titulo: r.titulo, explicacaoSimples: r.explicacaoSimples, analogia: r.analogia || '', dicaLeigo: r.dicaLeigo || '', eq: r.eq, n,
        consumiu: Object.fromEntries(Object.entries(r.r).map(([k, q]) => [k, r.liga ? q : q * n])), formou: Object.fromEntries(Object.entries(r.p).map(([k, q]) => [k, q * n])),
        energia: r.tipoEnergia || 'exo', violencia: r.violencia || 0, toxico: !!r.toxico, naoFaca: !!r.naoFaca, didatica: !!r.didatica, liga: !!r.liga, fx: r.fx || (sub(r.principal) || {}).fx || null, descobertas, principal: r.principal};
      anotar(t, {tipo: 'transformacao', icone: '⚗️', simples: r.titulo, detalhe: r.explicacaoSimples, formula: r.eq, resultado: 'Formou ' + lista(formados), descobertas, reacao: ev});
      t.recente.push(ev);
      return ev;
    }
    /* calor extremo: tudo volta a ser átomo solto */
    function despedacar(t) {
      const alvo = Object.keys(t.itens).filter(sub); if (!alvo.length || t.T < T_QUEBRA) return null;
      const r = {}, p = {};
      alvo.forEach(k => { const n = t.itens[k]; r[k] = n; if (t.ligas[k]) soma(p, t.ligas[k]); else soma(p, atomosDe(k), n); delete t.itens[k]; delete t.ligas[k]; });
      soma(t.itens, p);
      return registrarReacao(t, {id: 'dissociacao', r, p, principal: Object.keys(p)[0], tipoEnergia: 'endo', violencia: 1, fx: 'incandescente',
        eq: alvo.length === 1 && !ehLiga(alvo[0]) ? formula(alvo[0]) + ' → ' + TP.receitaTexto(atomosDe(alvo[0])) + ' (átomos soltos)' : lista(alvo.map(formula), ' + ') + ' → átomos soltos',
        titulo: 'O calor despedaçou tudo em átomos!', explicacaoSimples: 'Perto da temperatura do Sol, os átomos tremem tanto que nenhuma ligação aguenta.',
        analogia: 'É como uma ciranda que gira cada vez mais rápido, até ninguém conseguir segurar as mãos.'}, 1);
    }
    function processar(t, faisca) {
      const evs = [], feitas = new Map(), barradas = new Set(), novos = [];
      const q = despedacar(t); if (q) evs.push(q);
      dissolver(t).forEach(k => novos.push(k));
      for (let passo = 0; passo < 14; passo++) {
        const r = escolher(t, faisca, feitas, barradas); if (!r) break;
        evs.push(aplicar(t, r));
        feitas.set(r.id, r); (r.bloqueia || []).forEach(x => barradas.add(x));
        dissolver(t, Object.keys(r.p));
      }
      return {evs, dissolveu: novos.filter(k => t.dissolvidos.includes(k))};
    }
    const MUDOU = {
      'solido>liquido': ['💧', 'derreteu'], 'liquido>solido': ['🧊', 'endureceu'], 'liquido>gas': ['♨️', 'ferveu e virou vapor'], 'gas>liquido': ['💧', 'virou líquido'],
      'solido>gas': ['♨️', 'virou gás direto, sem derreter'], 'gas>solido': ['🧊', 'virou sólido direto'], 'dissolvido>solido': ['🧂', 'apareceu de novo como sólido'],
      'dissolvido>liquido': ['💧', 'separou-se da água'], 'dissolvido>gas': ['♨️', 'escapou da água como gás']
    };
    function mudancas(t, antes) {
      const ev = [];
      for (const k in antes) {
        if (!t.itens[k]) continue;
        const a = antes[k], b = estadoDe(t, k), m = MUDOU[a + '>' + b]; if (!m) continue;
        const txt = k === 'agua' && b === 'solido' ? 'congelou e virou gelo' : k === 'agua' && a === 'solido' && b === 'liquido' ? 'o gelo derreteu' : m[1];
        anotar(t, {tipo: 'estado', icone: m[0], simples: `${nome(k)}: ${txt}`, formula: `${formula(k)} (${ESTADO[a]}) → ${formula(k)} (${ESTADO[b]})`});
        ev.push({tipo: 'estado', chave: k, de: a, para: b, txt});
      }
      return ev;
    }
    const estados = t => Object.fromEntries(Object.keys(t.itens).map(k => [k, estadoDe(t, k)]));
    function plasma(i) {
      const t = tubos[idx(i)], gases = Object.keys(t.itens).filter(k => estadoDe(t, k) === 'gas');
      if (!gases.length) return null;
      if (t.T < T_PLASMA) {
        if (!t.eletrodos || t.P > P_PLASMA) return null;
        if (Object.keys(t.itens).some(k => estadoDe(t, k) === 'liquido')) return null; // a corrente prefere o líquido
        if (t.itens.H && t.itens.O) return null; // gases recém-separados da água
      }
      const k = gases.sort((a, b) => t.itens[b] - t.itens[a])[0];
      return {chave: k, nome: nome(k), cor: L.BRILHO[k] || '#c9b8ff', termico: t.T >= T_PLASMA};
    }

    /* ---------- toda ação passa por aqui: guarda o "antes", age, reage, anota ---------- */
    function agir(o) {
      let cmd = o.cmd, antes, guiaAntes = guia && JSON.parse(JSON.stringify(guia)), lanc = {};
      const ult = hist[hist.length - 1];
      if (o.juntar && ult && ult.calmo && ult.cmd[0] === cmd[0] && ult.tubos.length === 1 && ult.tubos[0] === o.tubos[0] && o.juntar(ult.cmd)) {
        // passos iguais em seguida (+1 H, +1 H) viram um só (+2 H)
        cmd = o.juntar(ult.cmd); antes = ult.antes; guiaAntes = ult.guia; hist.pop();
        o.tubos.forEach(i => volta(i, antes[i]));
        if (guia && guiaAntes) guia = JSON.parse(JSON.stringify(guiaAntes));
      } else antes = Object.fromEntries(o.tubos.map(i => [i, foto(tubos[i])]));
      const est = Object.fromEntries(o.tubos.map(i => [i, estados(tubos[i])])), brilho = Object.fromEntries(o.tubos.map(i => [i, plasma(i)]));
      o.tubos.forEach(i => tubos[i].recente = []);
      const evs = o.fazer(cmd, lanc) || [];
      if (lanc.nada) { const r = {ok: true, nada: true, tubos: o.tubos, eventos: []}; avisar(r); return r; } // voltou ao valor de antes
      let calmo = true;
      o.tubos.forEach(i => {
        const t = tubos[i];
        if (o.semReagir) return;
        const {evs: rs, dissolveu} = processar(t, o.faisca);
        const ms = mudancas(t, est[i]);
        dissolveu.filter(k => estadoPuro(k, t.T, t.P) === 'solido' && !rs.some(r => r.formou[k])).forEach(k => {
          anotar(t, {tipo: 'estado', icone: '🌀', simples: `${nome(k)}: dissolveu na água`, formula: `${formula(k)} (sólido) → ${formula(k)} (dissolvido)`});
          ms.push({tipo: 'estado', chave: k, de: 'solido', para: 'dissolvido', txt: 'dissolveu na água'});
        });
        const pl = plasma(i), era = brilho[i];
        if (pl && (!era || era.chave !== pl.chave)) {
          anotar(t, {tipo: 'estado', icone: '🌟', simples: `${pl.nome}: virou plasma e começou a brilhar`, formula: `${formula(pl.chave)} (gás) → ${formula(pl.chave)}⁺ + e⁻ (plasma)`});
          ms.push({tipo: 'plasma', chave: pl.chave, on: true, cor: pl.cor});
        } else if (era && !pl) ms.push({tipo: 'plasma', chave: era.chave, on: false});
        if (rs.length || ms.length) calmo = false;
        evs.push(...rs.map(r => Object.assign({tubo: i}, r)), ...ms.map(m => Object.assign({tubo: i}, m)));
      });
      o.tubos.forEach(i => { if (!o.receita) tubos[i].receita.push(cmd); });
      if (o.receita) o.receita();
      hist.push({cmd, tubos: o.tubos, antes, guia: guiaAntes, calmo}); if (hist.length > MAX_HIST) hist.shift();
      const res = {ok: true, cmd, tubos: o.tubos, eventos: evs, descobertas: [...new Set(evs.flatMap(e => e.descobertas || []))]};
      if (guia) { const g = acompanhar(cmd, o.tubos[0], evs); if (g) res.guia = g; }
      avisar(res);
      return res;
    }
    const avisar = r => ouvintes.forEach(f => f(r));

    /* ---------- ações ---------- */
    function adicionar(k, n, i) {
      i = idx(i); n = n === undefined ? 1 : Math.floor(n);
      const par = k && Object.keys(PARES).find(e => PARES[e] === k); if (par) { k = par; n *= 2; } // H₂ = 2 átomos de H
      if (!el(k) && !sub(k)) return falha('Não conheço essa substância.');
      if (!(n > 0)) return falha('Escolha uma quantidade maior que zero.');
      const t = tubos[i], novoN = n;
      if ((t.itens[k] || 0) + n > MAX_ITEM || total(t.itens) + n > MAX_TUBO) return falha(`O Tubo ${i + 1} está cheio! Despeje em outro tubo, ou limpe este para continuar.`);
      return agir({cmd: ['adicionar', k, n], tubos: [i], juntar: c => c[1] === k ? ['adicionar', k, c[2] + n] : null, fazer: cmd => {
        const q = cmd[2];
        t.itens[k] = (t.itens[k] || 0) + q;
        if (ehLiga(k)) t.ligas[k] = soma(t.ligas[k] || {}, sub(k).rec, q);
        const ap = apelido(k), desc = PARES[k] && t.itens[k] >= 2 ? [PARES[k]] : [];
        anotar(t, {tipo: 'colocado', icone: '➕', simples: quant(k, q) + (ap ? ` (${ap})` : ''), formula: `+ ${q} ${formula(k)}`, descobertas: desc});
        return [{tipo: 'colocado', tubo: i, chave: k, n: novoN, descobertas: desc}];
      }});
    }
    function remover(k, n, i) {
      i = idx(i); const t = tubos[i]; if (!t.itens[k]) return falha('Isso não está no tubo.');
      const q = ehLiga(k) ? t.itens[k] : Math.min(t.itens[k], Math.max(1, Math.floor(n === undefined ? 1 : n)));
      return agir({cmd: ['remover', k, q], tubos: [i], fazer: () => {
        t.itens[k] -= q; if (t.itens[k] <= 0) { delete t.itens[k]; delete t.ligas[k]; }
        anotar(t, {tipo: 'colocado', icone: '➖', simples: 'Retirado: ' + quant(k, q), formula: `− ${q} ${formula(k)}`});
        return [{tipo: 'retirado', tubo: i, chave: k, n: q}];
      }});
    }
    function temperatura(K, i) {
      i = idx(i); K = lim(+K || 0, 0, T_MAX); const t = tubos[i];
      if (Math.abs(t.T - K) < .05) return {ok: true, nada: true, eventos: []};
      return agir({cmd: ['temperatura', K], tubos: [i], juntar: () => ['temperatura', K], fazer: (c, l) => {
        const de = t.T; if (Math.abs(de - K) < .05) { l.nada = true; return; }
        t.T = K; const sobe = K > de;
        anotar(t, {tipo: 'condicao', icone: sobe ? '🔥' : '❄️', simples: `${sobe ? 'Aqueceu' : 'Esfriou'} até ${fmtTemp(K)} (${refTemp(K)})`, formula: `T = ${num(Math.round(K))} K`});
        return [{tipo: 'temperatura', tubo: i, de, para: K}];
      }});
    }
    function pressao(P, i) {
      i = idx(i); P = lim(+P || P_MIN, P_MIN, P_MAX); const t = tubos[i];
      if (Math.abs(t.P - P) < P * 1e-4) return {ok: true, nada: true, eventos: []};
      return agir({cmd: ['pressao', P], tubos: [i], juntar: () => ['pressao', P], fazer: (c, l) => {
        const de = t.P; if (Math.abs(de - P) < P * 1e-4) { l.nada = true; return; }
        t.P = P;
        anotar(t, {tipo: 'condicao', icone: P > de ? '🗜️' : '🎈', simples: `${P < 1 ? 'Retirou o ar' : P > de ? 'Apertou' : 'Aliviou a pressão'} até ${fmtPressao(P)} (${refPressao(P)})`, formula: `P = ${fmtPressao(P)}`});
        return [{tipo: 'pressao', tubo: i, de, para: P}];
      }});
    }
    function faisca(i) {
      i = idx(i);
      return agir({cmd: ['faisca'], tubos: [i], faisca: true, fazer: () => { anotar(tubos[i], {tipo: 'acao', icone: '⚡', simples: 'Faísca elétrica: o empurrão inicial', formula: '⚡ ignição'}); return [{tipo: 'faisca', tubo: i}]; }});
    }
    function chave(campo, on, i, icone, ligou, desligou, f) {
      i = idx(i); on = on === undefined ? !tubos[i][campo] : !!on;
      if (tubos[i][campo] === on) return {ok: true, nada: true, eventos: []};
      return agir({cmd: [campo, on], tubos: [i], fazer: () => { tubos[i][campo] = on; anotar(tubos[i], {tipo: 'acao', icone, simples: on ? ligou : desligou, formula: f + (on ? ': ligado' : ': desligado')}); return [{tipo: campo, tubo: i, on}]; }});
    }
    const eletrodos = (on, i) => chave('eletrodos', on, i, '🔌', 'Eletricidade ligada: os eletrodos passam corrente pelo tubo', 'Eletricidade desligada', 'eletrodos');
    const agitador = (on, i) => chave('agitador', on, i, '🌀', 'Agitador ligado: mistura tudo como colher no café', 'Agitador desligado', 'agitador');
    function catalisador(id, i) {
      i = idx(i); id = id || null; if (id && !L.CATALISADORES[id]) return falha('Não conheço esse catalisador.');
      if (tubos[i].cat === id) return {ok: true, nada: true, eventos: []};
      return agir({cmd: ['catalisador', id], tubos: [i], fazer: () => {
        tubos[i].cat = id; const c = L.CATALISADORES[id];
        anotar(tubos[i], {tipo: 'acao', icone: id === 'UV' ? '💡' : '✨', simples: !id ? 'Catalisador retirado (continua inteirinho!)' : id === 'UV' ? 'Luz UV ligada' : `Catalisador ${c.nome}: ajuda sem ser gasto`, formula: id ? `cat.: ${c.f}` : 'sem catalisador'});
        return [{tipo: 'catalisador', tubo: i, id}];
      }});
    }
    function receber(c, i) { // conteúdo vindo de outro tubo (usado também por "Repetir do zero")
      const t = tubos[i]; soma(t.itens, c.itens);
      for (const k in c.ligas) t.ligas[k] = soma(t.ligas[k] || {}, c.ligas[k]);
      c.dissolvidos.forEach(k => { if (!t.dissolvidos.includes(k)) t.dissolvidos.push(k); });
      const txt = lista(Object.entries(c.itens).map(([k, n]) => quant(k, n)));
      anotar(t, {tipo: 'transferencia', icone: '⇄', simples: `Recebeu do Tubo ${c.de + 1}: ${txt}`, formula: '+ ' + Object.entries(c.itens).map(([k, n]) => (n > 1 ? n + ' ' : '') + formula(k)).join(' + ')});
    }
    function transferir(de, para) {
      para = idx(para);
      if (de === para) return falha('Escolha outro tubo para despejar.');
      if (!tubos[de] || !tubos[para]) return falha('Esse tubo não existe.');
      if (!Object.keys(tubos[de].itens).length) return falha(`O Tubo ${de + 1} está vazio: não há o que despejar.`);
      const o = tubos[de], c = {itens: Object.assign({}, o.itens), ligas: JSON.parse(JSON.stringify(o.ligas)), dissolvidos: o.dissolvidos.slice(), de};
      return agir({cmd: ['transferir', de, para], tubos: [para, de], fazer: () => {
        o.itens = {}; o.ligas = {}; o.dissolvidos = [];
        anotar(o, {tipo: 'transferencia', icone: '⇄', simples: `Tudo foi despejado no Tubo ${para + 1}`, formula: `Tubo ${de + 1} → Tubo ${para + 1}`});
        receber(c, para);
        return [{tipo: 'transferencia', tubo: para, de, para, itens: c.itens}];
      }, receita: () => { tubos[para].receita.push(['receber', c]); o.receita.push(['esvaziar']); }});
    }
    const esvaziar = i => agir({cmd: ['esvaziar'], tubos: [idx(i)], fazer: () => { const t = tubos[idx(i)]; t.itens = {}; t.ligas = {}; t.dissolvidos = []; anotar(t, {tipo: 'transferencia', icone: '⇄', simples: 'Tubo esvaziado', formula: '—'}); return [{tipo: 'esvaziado', tubo: t.i}]; }});
    const receberCmd = (c, i) => agir({cmd: ['receber', c], tubos: [idx(i)], fazer: () => { receber(c, idx(i)); return [{tipo: 'transferencia', tubo: idx(i), de: c.de, para: idx(i), itens: c.itens}]; }});
    function esperar(i) { i = idx(i); return agir({cmd: ['esperar'], tubos: [i], fazer: () => { anotar(tubos[i], {tipo: 'acao', icone: '⏳', simples: 'Esperou a reação continuar', formula: '…'}); return []; }}); }
    function limpar(i) {
      i = idx(i); const t = tubos[i];
      if (!t.linha.length && !t.receita.length) return {ok: true, nada: true, eventos: []};
      return agir({cmd: ['limpar'], tubos: [i], semReagir: true, receita: () => 0, fazer: () => { Object.assign(t, novoTubo(i)); return [{tipo: 'limpo', tubo: i}]; }});
    }
    function desfazer(i) {
      i = idx(i);
      for (let k = hist.length - 1; k >= 0; k--) {
        const h = hist[k]; if (!h.tubos.includes(i)) continue;
        const outro = h.tubos.find(j => j !== i && hist.slice(k + 1).some(x => x.tubos.includes(j)));
        if (outro !== undefined) return falha(`Este passo também mexeu no Tubo ${outro + 1}, que já mudou depois. Desfaça primeiro no Tubo ${outro + 1}.`);
        h.tubos.forEach(j => volta(j, h.antes[j])); hist.splice(k, 1);
        if (guia && h.guia && h.guia.id === guia.id) guia = JSON.parse(JSON.stringify(h.guia));
        const r = {ok: true, desfeito: h.cmd, tubos: h.tubos, eventos: [{tipo: 'desfeito', tubo: i}]}; avisar(r); return r;
      }
      return falha('Não há nada para desfazer neste tubo.');
    }
    /* "Repetir do zero": a tela pode pegar os passos e mostrar um por um, ou refazer tudo de uma vez */
    const passosDe = i => tubos[idx(i)].receita.slice();
    function repetir(i) { i = idx(i); const ps = passosDe(i); limpar(i); ps.forEach(c => executar(c, i)); return {ok: true, passos: ps.length, eventos: []}; }
    function selecionar(i) { if (tubos[i]) { ativo = i; avisar({ok: true, selecionado: i, eventos: []}); } return ativo; }

    const ACOES = {adicionar: (i, k, n) => adicionar(k, n, i), remover: (i, k, n) => remover(k, n, i), temperatura: (i, K) => temperatura(K, i), pressao: (i, P) => pressao(P, i),
      faisca: i => faisca(i), eletrodos: (i, on) => eletrodos(on, i), agitador: (i, on) => agitador(on, i), catalisador: (i, id) => catalisador(id, i),
      transferir: (i, de, para) => transferir(de, para === undefined ? i : para), receber: (i, c) => receberCmd(c, i), esvaziar: i => esvaziar(i), esperar: i => esperar(i), limpar: i => limpar(i), desfazer: i => desfazer(i)};
    function executar(cmd, i) { const f = ACOES[cmd[0]]; return f ? f(idx(i), ...cmd.slice(1)) : falha('Comando desconhecido.'); }

    /* ---------- composição atual ---------- */
    function composicao(i) {
      const t = tubos[idx(i)], pl = plasma(i);
      const itens = Object.entries(t.itens).map(([k, n]) => {
        const est = pl && pl.chave === k ? 'plasma' : estadoDe(t, k), s = sub(k);
        return {chave: k, n, nome: nome(k) + (k === 'C' ? ' (grafite)' : ''), f: k in PARES && n >= 2 && t.T < T_QUEBRA ? k + '₂' : formula(k), estado: est, estadoTxt: ESTADO[est],
          cor: s ? s.vis.c : k === 'C' ? '#3a3d44' : (el(k).vis.c || TP.CPK[k] || '#b9bdc4'), tipo: s ? (s.liga ? 'liga' : 'substancia') : 'elemento', txt: `${quant(k, n)}, ${ESTADO[est]}`};
      });
      return {itens, total: total(t.itens), vedado: Math.abs(t.P - 1) > .05, blindado: t.P > 20, plasma: pl, T: t.T, P: t.P,
        txt: itens.length ? itens.map(x => x.txt).join(' + ') : 'Tubo vazio'};
    }
    function atomos(i) { // total de átomos de cada elemento (a massa nunca some)
      const t = tubos[idx(i)], c = {};
      for (const k in t.itens) { if (t.ligas[k]) soma(c, t.ligas[k]); else soma(c, atomosDe(k), t.itens[k]); }
      return c;
    }
    function paraCaderno(i) {
      const t = tubos[idx(i)], ids = Object.keys(t.itens).map(k => sub(k) ? k : PARES[k] && t.itens[k] >= 2 ? PARES[k] : null).filter(Boolean);
      const reacao = t.linha.filter(e => e.tipo === 'transformacao').pop();
      return {ids, passos: t.linha.length, ultima: reacao ? reacao.reacao : null, txt: composicao(i).txt};
    }

    /* =================================================================
       ASSISTENTE DE BANCADA
       ================================================================= */
    function oportunidades(t) {
      const ops = [], uteis = uteisDe(t);
      if (!uteis.length || t.T >= T_QUEBRA) return ops;
      const limite = Math.max(4, Math.ceil(total(t.itens) * .25));
      const avalia = r => {
        const us = uteisDe(t, r), chaves = Object.keys(r.r), tem = chaves.filter(k => t.itens[k]);
        if (!tem.length || tem.length < chaves.length) return; // falta ingrediente: quem cuida disso é combina()
        const fora = us.filter(k => !r.r[k]); if (fora.length && (r.exato || r.sozinho)) return;
        const n = extensao(r, t.itens), exata = r.liga ? true : completa(r, t, us), falta = {};
        if (n < 1 || (r.exato && !exata)) {
          const m = r.exato ? Math.ceil(Math.max(...chaves.map(k => t.itens[k] / r.r[k])) - EPS) : 1;
          chaves.forEach(k => { const d = r.r[k] * m - t.itens[k]; if (d > 0) falta[k] = d; });
          if (total(falta) > limite) return;
        }
        // entre os caminhos possíveis, fica com os que pedem menos ajustes
        const cs = r.conds.map(c => faltas(r, c, t, false)), min = Math.min(...cs.map(f => f.length));
        ops.push({r, n, exata, falta, nf: total(falta), fora: fora.length, caminhos: cs.filter(f => f.length === min), min, itens: t.itens});
      };
      reacoes().forEach(avalia); const lg = ligaPossivel(t); if (lg) avalia(lg);
      return ops.sort((a, b) => a.fora - b.fora || (a.nf > 0) - (b.nf > 0) || b.exata - a.exata || a.nf - b.nf ||
        (a.exata && b.exata ? a.n - b.n : 0) || !!a.r.unico - !!b.r.unico || !!a.r.didatica - !!b.r.didatica || a.min - b.min || a.r.ordem - b.r.ordem);
    }
    const bt = (txt, ...cmd) => ({txt, cmd});
    const maiuscula = s => s.charAt(0).toUpperCase() + s.slice(1);
    const alvoTxt = r => lista(r.alvos.map(nomeF));
    function botoesDe(op) {
      const bs = Object.entries(op.falta).map(([k, n]) => bt(`+${n} ${el(k) ? k : nome(k)}`, 'adicionar', k, n));
      if (bs.length) return {bs, pulsar: ['adicionar']};
      const fs = op.min === 1 ? op.caminhos.map(c => c[0]) : op.caminhos[0] || [], vistos = new Set(), un = [];
      fs.forEach(f => { const s = f.cmd.join(); if (!vistos.has(s)) { vistos.add(s); un.push(f); } });
      return {bs: un.length ? un.map(f => bt(f.botao, ...f.cmd)) : [bt('⏳ Deixar reagir', 'esperar')], pulsar: un.map(f => f.ctrl)};
    }
    function frase(op, curta) {
      const r = op.r, alvo = alvoTxt(r);
      if (op.nf) return `${curta ? 'com' : 'Adicione'} mais ${lista(Object.entries(op.falta).map(([k, n]) => `${n} ${el(k) ? k : nome(k)}`))} ${curta ? 'dá' : ''} para formar ${alvo}.`.replace('  ', ' ');
      const resto = {}; if (!r.liga) for (const k in op.itens) { const s = op.itens[k] - (r.r[k] || 0) * op.n; if (s > 0 && r.r[k]) resto[k] = s; }
      const sobra = Object.keys(resto).length ? ` (vai sobrar ${lista(Object.entries(resto).map(([k, n]) => `${n} ${formula(k)}`))})` : '';
      const ajuste = op.min === 0 ? 'a reação está pronta para continuar' : op.min === 1 ? lista([...new Set(op.caminhos.map(c => c[0].txt))], ' ou ') : lista(op.caminhos[0].map(f => f.txt));
      if (curta) return `${ajuste} para formar ${alvo}.`;
      const dica = r.dicaLeigo ? ' ' + r.dicaLeigo : '';
      if (r.unico) return `Dá para transformar ${lista(Object.keys(r.r).map(nome))} em ${alvo}${sobra}. ${maiuscula(ajuste)}.${dica}`;
      if (op.min <= 1) return `Tudo pronto para virar ${alvo}${sobra}: ${ajuste}.${dica}`;
      return `Para virar ${alvo}${sobra}: ${ajuste}.${dica}`;
    }

    /* O que reage com uma chave, ou com tudo o que está no tubo */
    function combina(alvo, maximo) {
      const tubo = typeof alvo !== 'string', t = tubo ? tubos[idx(alvo)] : null;
      const esp = tubo ? uteisDe(t).filter(k => !ehLiga(k)) : [alvo]; if (!esp.length) return [];
      const vistos = new Set(), out = [];
      reacoes().forEach(r => {
        const chaves = Object.keys(r.r); if (!esp.every(k => r.r[k]) || (r.didatica && chaves.length > 3)) return;
        const parceiros = chaves.filter(k => !esp.includes(k)), id = parceiros.slice().sort().join() + '>' + r.principal;
        if (!parceiros.length || vistos.has(id)) return; vistos.add(id);
        const base = {T: AMB, P: 1, itens: r.r, ligas: {}, dissolvidos: [], cat: null, eletrodos: false, agitador: false};
        const dif = Math.min(...r.conds.map(c => faltas(r, c, base, false).length));
        // quantidade que combina com o que já está no tubo
        const m = t ? Math.max(1, Math.ceil(Math.max(...esp.map(k => t.itens[k] / r.r[k])) - EPS)) : 1;
        out.push({parceiros: parceiros.map(k => ({chave: k, n: r.r[k] * m, nome: nome(k), f: formula(k)})), produto: r.principal, produtoTxt: alvoTxt(r), titulo: r.titulo, reacao: r.id, dificuldade: dif + parceiros.length - 1 + (r.didatica ? 2 : 0) + (r.toxico ? 1 : 0) + (r.violencia > 2 ? 1 : 0) + (r.conds[0].tempMin > 1500 ? 1 : 0) + (parceiros.some(sub) ? .5 : 0)});
      });
      if (esp.length === 1 && el(esp[0])) TP.SUBSTANCIAS.filter(s => s.liga && s.liga[esp[0]]).forEach(s => out.push({parceiros: Object.keys(s.rec).filter(k => k !== esp[0]).map(k => ({chave: k, n: s.rec[k], nome: nome(k), f: k})),
        produto: s.id, produtoTxt: nome(s.id), titulo: 'Liga metálica: ' + nome(s.id), reacao: 'liga-' + s.id, dificuldade: Object.keys(s.rec).length}));
      return out.sort((a, b) => a.dificuldade - b.dificuldade).slice(0, maximo || 8);
    }
    function sugestoes(i, max = 3) {
      const usados = new Set(), bs = [], txts = [];
      for (const c of combina(i, 40)) {
        const p = c.parceiros[0]; if (c.parceiros.length > 1 || usados.has(p.chave)) continue; usados.add(p.chave);
        const n = Math.min(p.n, MAX_ITEM - (tubos[idx(i)].itens[p.chave] || 0)); if (n < 1) continue;
        bs.push(bt(`+${n} ${el(p.chave) ? p.chave : p.nome}`, 'adicionar', p.chave, n)); txts.push(`${p.nome} (vira ${nome(c.produto)})`);
        if (bs.length >= max) break;
      }
      return {bs, txt: txts.length ? ` Experimente juntar com: ${lista(txts, ' ou ')}.` : ''};
    }

    function analisar(i) {
      i = idx(i); const t = tubos[i], esp = Object.keys(t.itens), pl = plasma(i);
      const sai = (tipo, titulo, txt, bs, pulsar, outras) => ({tipo, titulo, txt, botoes: (bs || []).map((b, k) => Object.assign({principal: k === 0}, b)), pulsar: [...new Set(pulsar || [])], outras: outras || [], plasma: pl});
      if (!esp.length) return sai('vazio', 'Tubo vazio', 'Comece escolhendo um elemento da tabela ou algo da prateleira. Que tal fazer água? São 4 hidrogênios, 2 oxigênios e uma faísca!',
        [bt('+4 H', 'adicionar', 'H', 4), bt('+2 O', 'adicionar', 'O', 2)], ['adicionar']);
      const ops = oportunidades(t);
      const prontas = ops.filter(o => !o.nf), boa = ops[0];
      const ditos = new Set(boa ? [boa.r.principal] : []);
      const outras = ops.slice(1).filter(o => !ditos.has(o.r.principal) && !(o.r.unico && o.fora) && (!o.nf || (boa.nf && o.nf <= 2)) && ditos.add(o.r.principal)).slice(0, 2).map(o => ({txt: 'Também dá: ' + frase(o, true), botoes: botoesDe(o).bs}));
      const solidos = aguaLiquida(t) && !t.agitador ? esp.filter(k => L.SOLUVEIS[k] && estadoDe(t, k) === 'solido') : [];
      if (solidos.length) outras.unshift({txt: `Também dá: ligue o Agitador para dissolver na água: ${lista(solidos.map(nome))}.`, botoes: [bt('🌀 Ligar agitador', 'agitador', true)]});

      if (t.T >= T_QUEBRA) return sai(pl ? 'plasma' : 'info', 'Quente como o Sol', 'Com todo esse calor nenhuma molécula consegue se formar: só existem átomos soltos. Esfrie o tubo para eles se juntarem de novo.', [bt('❄️ Voltar a 25 °C', 'temperatura', AMB)], ['temperatura']);

      if (t.recente.length) {
        const u = t.recente[t.recente.length - 1], b = boa ? botoesDe(boa) : {bs: [], pulsar: []};
        const s = boa ? null : sugestoes(i);
        return sai('feito', u.titulo, `Pronto! Agora o tubo tem ${lista(composicao(i).itens.map(x => x.nome))}.` + (boa ? ' Próxima ideia: ' + frase(boa, true) : s.txt), boa ? b.bs : s.bs, [], outras);
      }
      if (esp.every(nobre)) {
        const ns = lista(esp.map(nome));
        if (pl) return sai('plasma', `${pl.nome} brilhando!`, 'A eletricidade arranca elétrons do gás e, quando eles voltam, soltam luz. É um plasma: o mesmo truque dos letreiros de neon!', [], []);
        const apertado = t.eletrodos && t.P > P_PLASMA;
        return sai('nobre', 'Um gás que não faz amizade', `${ns}: gás nobre. Os elétrons de fora já estão completos, então ele não precisa se juntar com ninguém. ` +
          (apertado ? 'Para brilhar, o gás não pode estar tão apertado: volte para o Ar normal.' : 'Mas ele adora eletricidade: ligue os eletrodos e veja o gás brilhar!') + (esp.includes('Xe') ? ' Segredo: o xenônio aceita o flúor!' : ''),
          apertado ? [bt('🎈 Ar normal', 'pressao', 1)] : [bt('🔌 Ligar eletrodos', 'eletrodos', true)].concat(esp.includes('Xe') ? [bt(`+${t.itens.Xe * 2} F`, 'adicionar', 'F', Math.min(MAX_ITEM, t.itens.Xe * 2))] : []), [apertado ? 'pressao' : 'eletrodos']);
      }
      const uteis = uteisDe(t);
      if (boa && boa.r.unico && boa.fora) // só um dos ingredientes poderia mudar: primeiro explica por que os dois não reagem juntos
        return parado(t, uteis, i, sai, [{txt: 'Também dá: ' + frase(boa, true), botoes: botoesDe(boa).bs}].concat(outras).slice(0, 2));
      if (prontas.length && boa === prontas[0]) {
        const b = botoesDe(boa);
        return sai(boa.r.unico ? 'ideia' : 'falta', boa.r.unico ? 'Uma ideia' : boa.min <= 1 ? 'Falta só um detalhe!' : `Faltam ${boa.min} ajustes`, frase(boa), b.bs, b.pulsar, outras);
      }
      if (uteis.length === 1) {
        const k = uteis[0], s = sugestoes(i), e = el(k), pc = poucos(t, k);
        if (pc) return sai('quase', 'Está no caminho certo!', `Assim dá para formar ${alvoTxt(pc.r)}, mas são precisos ${quant(k, pc.r.r[k])} e aqui ${t.itens[k] === 1 ? 'só tem 1' : 'só há ' + t.itens[k]}.${pc.nf ? ' Depois eu conto o que mais falta.' : ''}`, [bt(`+${pc.r.r[k] - t.itens[k]} ${e ? k : nome(k)}`, 'adicionar', k, pc.r.r[k] - t.itens[k])], ['adicionar'], outras);
        const oq = e ? (e.metal ? `${nome(k)} sozinho continua sendo só o metal: os átomos já estão juntinhos e contentes.` : `${nome(k)} sozinho fica quieto.`) : `${nomeF(k)}: estável, não muda sozinho nestas condições.`;
        const extra = ehLiga(k) ? ' É uma mistura de metais: aqueça para derreter ou esfrie para endurecer.' : '';
        return sai('sozinho', 'Falta companhia', oq + (s.txt || ' Coloque outro ingrediente para ver o que acontece.') + extra, s.bs, ['adicionar'], boa ? [{txt: 'Também dá: ' + frase(boa, true), botoes: botoesDe(boa).bs}] : []);
      }
      if (boa) { const b = botoesDe(boa); return sai('quase', 'Quase lá!', frase(boa), b.bs, b.pulsar, outras); }
      return parado(t, uteis, i, sai, outras);
    }
    /* um ingrediente só, em pouca quantidade, mas com a condição certa já criada (ex.: 1 carbono no aperto dos diamantes) */
    function poucos(t, k) {
      const calmo = Object.assign({}, t, {T: AMB, P: 1, eletrodos: false, cat: null, agitador: false});
      const menor = (r, x) => Math.min(...r.conds.map(c => faltas(r, c, x, false).length));
      return reacoes().filter(r => r.unico && r.r[k] > t.itens[k]).map(r => ({r, nf: menor(r, t), antes: menor(r, calmo)}))
        .filter(x => x.nf < x.antes).sort((a, b) => a.nf - b.nf || a.r.ordem - b.r.ordem)[0] || null;
    }
    /* nada reage: explica o porquê em vez de só dizer "não" */
    function parado(t, uteis, i, sai, outras) {
      const ac = uteis.find(k => L.ACIDOS.includes(k)), ba = uteis.find(k => L.BASES.includes(k)), s = sugestoes(i);
      if (ac && ba) return sai('nada', 'Ácido + base', `${nome(ac)} e ${nome(ba)} se anulam na vida real, mas o sal que eles formam ainda não está no nosso catálogo. Tente Ácido clorídrico com Soda cáustica: vira água com sal!`, s.bs, [], outras);
      if (uteis.every(el)) {
        const x = TP.explicar(Object.fromEntries(uteis.map(k => [k, t.itens[k]]))), alvo = x.alvo && sub(x.alvo), bs = [];
        if (alvo && !alvo.liga) for (const k in alvo.comp) { const d = alvo.comp[k] - (t.itens[k] || 0); if (d > 0 && d <= 20) bs.push(bt(`+${d} ${k}`, 'adicionar', k, d)); else if (d < 0 && d >= -20) bs.push(bt(`−${-d} ${k}`, 'remover', k, -d)); }
        else if (alvo) bs.push(...acertarLiga(t, alvo));
        return sai(x.tipo === 'quase' ? 'quase' : 'nada', x.tipo === 'quase' ? 'Quase lá!' : 'Por que não reage?', x.txt, bs.length ? bs : s.bs, bs.length ? ['adicionar'] : [], outras);
      }
      if (t.T < FRIO) return sai('nada', 'Frio demais', 'Nesse frio quase tudo fica parado. Deixe voltar à temperatura ambiente.', [bt('🌡️ Voltar a 25 °C', 'temperatura', AMB)], ['temperatura']);
      return sai('nada', 'Eles convivem em paz', `${lista(uteis.map(nome))}: não reagem entre si neste laboratório. Isso também é ciência! Misturar não é o mesmo que reagir.` + s.txt, s.bs, [], outras);
    }
    function acertarLiga(t, s) { // menor quantidade a somar para a mistura entrar na faixa da liga
      const ks = Object.keys(s.liga), c = Object.fromEntries(ks.map(k => [k, t.itens[k] || 0])); let melhor = null;
      ks.forEach(k => { for (let d = 1; d <= 60 && (!melhor || d < melhor[1]); d++) { const x = Object.assign({}, c); x[k] += d; const r = TP.reconhecer(x); if (r && r.id === s.id) { melhor = [k, d]; break; } } });
      return melhor ? [bt(`+${melhor[1]} ${melhor[0]}`, 'adicionar', melhor[0], melhor[1])] : [];
    }

    /* =================================================================
       EXPERIMENTOS GUIADOS
       ================================================================= */
    function iniciarGuia(id) {
      const e = L.EXPERIMENTOS.find(x => x.id === id); if (!e) return falha('Experimento não encontrado.');
      guia = null;
      [...new Set(e.passos.map(p => p.tubo || 0))].forEach(i => limpar(i)); // dá para desfazer
      guia = {id, passo: 0, col: {}, formou: {}};
      selecionar(e.passos[0].tubo || 0);
      return Object.assign({ok: true, eventos: []}, guiaAtual());
    }
    const expAtual = () => guia && L.EXPERIMENTOS.find(x => x.id === guia.id);
    function guiaAtual() {
      const e = expAtual(); if (!e) return null;
      const p = e.passos[guia.passo] || null;
      return {id: e.id, nome: e.nome, nivel: e.nivel, alvo: e.alvo, passo: Math.min(guia.passo + 1, e.passos.length), total: e.passos.length, concluido: !p,
        tubo: p ? p.tubo || 0 : null, txt: p ? p.txt : 'Parabéns! Você terminou o experimento.', cmd: p ? p.cmd : null, pulsar: p ? [p.cmd[0]] : []};
    }
    function cumprido(p) {
      const i = p.tubo || 0, t = tubos[i], o = p.ok, entre = (v, f) => v >= f[0] - EPS && v <= f[1] + EPS;
      if (o.col) return Object.entries(o.col).every(([k, n]) => (guia.col[i + k] || 0) >= n || (t.itens[k] || 0) >= n);
      if (o.formou) return !!guia.formou[o.formou];
      if (o.temp) return entre(t.T, o.temp);
      if (o.pressao) return entre(t.P, o.pressao);
      if (o.cat) return t.cat === o.cat;
      if (o.eletrodos !== undefined) return t.eletrodos === o.eletrodos;
      if (o.agitador !== undefined) return t.agitador === o.agitador;
      if (o.estado) return !!t.itens[o.estado[0]] && estadoDe(t, o.estado[0]) === o.estado[1];
      if (o.plasma) return !!plasma(i);
      return true;
    }
    function acompanhar(cmd, i, evs) {
      const e = expAtual(), de = guia.passo; if (!e || de >= e.passos.length) return null;
      if (cmd[0] === 'adicionar') guia.col[i + cmd[1]] = (guia.col[i + cmd[1]] || 0) + cmd[2];
      evs.forEach(x => { if (x.tipo === 'reacao') Object.keys(x.formou).forEach(k => guia.formou[k] = 1); });
      while (guia.passo < e.passos.length && cumprido(e.passos[guia.passo])) guia.passo++;
      return Object.assign({avancou: guia.passo > de}, guiaAtual());
    }
    const sairGuia = () => { guia = null; };
    const fazerPasso = () => { const g = guiaAtual(); if (!g || g.concluido) return falha('Nenhum passo pendente.'); selecionar(g.tubo); return executar(g.cmd, g.tubo); };

    return {tubos, get ativo() { return ativo; }, selecionar, adicionar, remover, temperatura, pressao, faisca, eletrodos, agitador, catalisador, transferir, esperar, limpar, desfazer, repetir, passosDe, executar,
      composicao, atomos, plasma, estado: (k, i) => estadoDe(tubos[idx(i)], k), analisar, combina, paraCaderno, iniciarGuia, guiaAtual, sairGuia, fazerPasso,
      ouvir: f => { ouvintes.push(f); return () => { const p = ouvintes.indexOf(f); if (p >= 0) ouvintes.splice(p, 1); }; }};
  }

  TP.Lab = {nova, reacoes, equacao, atomosDe, estadoPuro, nome, formula, nomeF, quant, apelido, fmtTemp, fmtPressao, refTemp, refPressao, ESTADO, AMB, T_MAX, P_MIN, P_MAX, T_QUEBRA, T_PLASMA, NTUBOS, MAX_ITEM, MAX_TUBO};
})();
