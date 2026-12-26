/* =====================================================================
   TELA DO MODO LABORATÓRIO
   Desenha a bancada e transforma cliques em ações do motor (js/lab-quimica.js).
   Toda a química e todos os textos de explicação vêm do motor: aqui só se mostra.

   Cada tubo é um botão. O vidro, os líquidos e o fogo em 3D são desenhados atrás
   dele por js/lab-cena.js; o desenho simples em CSS fica escondido e só aparece
   quando o aparelho não dá conta do 3D.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const U = TP.LabUI = {}, L = TP.LAB, Lab = TP.Lab, AMB = 298.15;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ler = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const cena = () => TP.LabCena && TP.LabCena.ativa() ? TP.LabCena : null;
  const som = (f, ...a) => { try { if (TP.Som && TP.Som[f]) TP.Som[f](...a); } catch (e) {} };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const voz = (txt, rotulo = 'Ouvir') => `<button type="button" class="kid-voz" data-falar="${esc(txt)}" title="Ler em voz alta">${rotulo}</button>`;
  const ajuda = termo => `<button type="button" class="glos" data-glos="${esc(termo)}" aria-label="O que é ${esc(termo)}?">?</button>`;

  let b = null, raiz = null, aberto = false, qtd = 1, verReage = false, busca = '', cartao = null, tocando = 0, arrasto = null, ignorarClique = false;
  U.aberto = () => aberto;
  U.bancada = () => b;

  const COMUNS = ['H', 'O', 'C', 'N', 'Na', 'Cl', 'Fe', 'Cu', 'S', 'Mg', 'Al', 'Ca', 'K', 'Zn', 'Si', 'F', 'He', 'Ne', 'Ar', 'Xe', 'Ag', 'Au', 'Sn', 'Pb', 'Hg', 'Ti', 'Ni', 'Cr', 'P', 'I'];
  const QTDS = [1, 2, 5, 10];
  const TIPOS = {colocado: '+ Colocado', condicao: 'Condição', acao: 'Ação', transformacao: 'Transformação', transferencia: 'Transferência', estado: 'Mudou de estado'};
  const ICONES = {vazio: '🧪', falta: '💡', quase: '🧩', ideia: '💡', feito: '🎉', sozinho: '🙋', nobre: '😌', plasma: '🌟', nada: '🔎', info: 'ℹ️'};
  const familia = s => TP.FAMILIAS[TP.EL[s].fam];

  /* ---------------- controles deslizantes: a parte útil da escala ocupa mais espaço ---------------- */
  const ESCALA_T = [[0, 0], [140, 77], [280, 273.15], [380, 298.15], [470, 373.15], [640, 800], [800, 1873.15], [1000, 6000]];
  const interpola = (v, a, i, o) => { let k = 1; while (k < a.length - 1 && v > a[k][i]) k++; const p = a[k - 1], q = a[k]; return p[o] + (q[o] - p[o]) * (v - p[i]) / (q[i] - p[i]); };
  function posParaT(p) { // "gruda" nas temperaturas famosas quando passa perto
    const perto = ESCALA_T.find(x => Math.abs(x[0] - p) <= 6); return perto ? perto[1] : Math.round(interpola(p, ESCALA_T, 0, 1));
  }
  const tParaPos = T => Math.round(interpola(T, ESCALA_T, 1, 0));
  const pParaPos = P => Math.round((Math.log10(P) + 3) / 8 * 1000);
  function posParaP(p) {
    const perto = L.PRESSOES.find(x => Math.abs(pParaPos(x.atm) - p) <= 10); if (perto) return perto.atm;
    return +(10 ** (p / 1000 * 8 - 3)).toPrecision(2);
  }

  /* ---------------- cores ---------------- */
  const hex = c => { const m = /^#?([0-9a-f]{6})/i.exec(c || ''); const n = parseInt(m ? m[1] : 'b9bdc4', 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  function misturar(lista) { // [[cor, peso], ...]
    const r = [0, 0, 0]; let p = 0; lista.forEach(([c, w]) => { hex(c).forEach((v, i) => r[i] += v * w); p += w; });
    return p ? `rgb(${r.map(v => Math.round(v / p)).join(',')})` : 'transparent';
  }
  const COR_GAS = {Cl: '#b6d93a', no2: '#a8481f', F: '#e8e27a', Br: '#93331a', I: '#8a45c0', o3: '#8db8ff', S: '#d9b84a', Hg: '#c9d4e4', Na: '#c9a3e0', K: '#8fd08a'};
  const COR_LIQ = {agua: '#7cc4ff', Br: '#7c2412', Hg: '#d3d8de', h2so4: '#e8e2c0', hno3: '#efe3a0', naclo: '#dff0a8', acetico: '#eef3d6', etanol: '#d5e8f5'};
  const corQuente = T => T < 750 ? null : T < 1100 ? '#c4230a' : T < 1500 ? '#ff5a14' : T < 2300 ? '#ff9a35' : T < 4000 ? '#ffd98c' : '#f4f3ff';

  /* =====================================================================
     ESTRUTURA
     ===================================================================== */
  const botaoEl = (s, extra = '') => `<button type="button" class="lab-el" data-chave="${s}" style="--c:${familia(s).cor}" title="${esc(TP.EL[s].nome)}" aria-label="${esc(TP.EL[s].nome)}">${s}${extra}</button>`;
  const botaoSub = id => { const s = TP.SUB[id]; return `<button type="button" class="lab-sub" data-chave="${esc(id)}" style="--c:${s.vis.c}" title="${esc(s.n)}"><i></i><span>${esc(Lab.nome(id))}</span><small>${esc(s.liga ? 'liga' : s.f)}</small></button>`; };
  const htmlQtd = () => `<div class="lab-qtd" role="group" aria-label="Quantos colocar a cada clique"><span>A cada clique:</span>${QTDS.map(n => `<button type="button" data-l="qtd" data-n="${n}" aria-pressed="${n === qtd}">+${n}</button>`).join('')}</div>`;
  const presetT = L.TEMPERATURAS.map(p => `<button type="button" data-cmd='["temperatura",${p.K}]' title="${esc(p.ref)}">${esc(p.nome)}</button>`).join('');
  const presetP = L.PRESSOES.map(p => `<button type="button" data-cmd='["pressao",${p.atm}]' title="${esc(p.ref)}">${esc(p.nome)}</button>`).join('');

  function montar() {
    b = Lab.nova(); b.ouvir(aoAgir);
    raiz = $('lab');
    raiz.innerHTML = `<div class="lab-grade" id="labGrade" data-aba="ingredientes">
      <aside class="lab-prat" aria-label="Ingredientes">
        <div class="lab-cab"><h2>Ingredientes</h2><button type="button" data-l="reage" id="labReageBt" aria-pressed="false" title="Mostrar o que combina com o conteúdo do tubo">O que reage?</button></div>
        <div id="labReage"></div>
        <div id="labQtd"></div>
        <input id="labBusca" class="lab-busca" type="search" placeholder="Procurar: água, ferro, Na…" autocomplete="off" aria-label="Procurar ingrediente">
        <h3 id="labElsTit">Elementos mais usados</h3>
        <div class="lab-els" id="labEls"></div>
        <button type="button" data-l="tabela">Ver a tabela com os 118 elementos</button>
        <h3>Substâncias prontas</h3>
        <div class="lab-subs" id="labSubs"></div>
      </aside>
      <div class="lab-assist" id="labAssist" aria-live="polite"></div>
      <div class="lab-palco" id="labPalco">
        <div class="lab-tubos" id="labTubos">${b.tubos.map((_, i) => htmlTubo(i)).join('')}</div>
        <div class="lab-despejar" id="labDespejar"></div>
        <div id="labCartao"></div>
      </div>
      <nav class="lab-abas" aria-label="Painéis">${[['ingredientes', 'Ingredientes'], ['controles', 'Controles'], ['linha', 'Linha do tempo']].map(([k, n]) => `<button type="button" data-l="aba" data-aba="${k}" aria-pressed="${k === 'ingredientes'}">${n}</button>`).join('')}</nav>
      <div class="lab-ctrl" id="labCtrl">
        <div class="ctrl" data-ctrl="temperatura">
          <div class="ctrl-topo"><span id="labTNome"></span><span id="labTAjuda"></span><output id="labTVal"></output></div>
          <input id="labT" type="range" min="0" max="1000" step="1" aria-label="Temperatura do tubo">
          <p class="ctrl-ref" id="labTRef"></p><div class="ctrl-presets">${presetT}</div>
        </div>
        <div class="ctrl" data-ctrl="pressao">
          <div class="ctrl-topo"><span>Pressão</span>${ajuda('Pressão')}<output id="labPVal"></output></div>
          <input id="labP" type="range" min="0" max="1000" step="1" aria-label="Pressão do tubo">
          <p class="ctrl-ref"><span id="labPRef"></span><span id="labPVed" hidden> · vidro reforçado ${ajuda('Vedação reforçada')}</span></p><div class="ctrl-presets">${presetP}</div>
        </div>
        <div class="ctrl c-acoes">
          <div class="ctrl-acoes">
            <div class="ctrl-acao ctrl-faisca"><button type="button" data-cmd='["faisca"]' data-ctrl="faisca"><i>⚡</i>Faísca</button>${ajuda('Faísca')}</div>
            <div class="ctrl-acao"><button type="button" data-l="liga" data-k="eletrodos" data-ctrl="eletrodos"><i>🔌</i>Eletrólise</button>${ajuda('Eletrólise')}</div>
            <div class="ctrl-acao"><button type="button" data-l="liga" data-k="agitador" data-ctrl="agitador"><i>🌀</i>Agitador</button>${ajuda('Agitador magnético')}</div>
          </div>
          <div class="ctrl-cat" data-ctrl="catalisador"><span>Catalisador</span>${ajuda('Catalisador')}
            ${Object.entries(L.CATALISADORES).map(([k, c]) => `<button type="button" data-l="cat" data-k="${k}" title="${esc(c.txt)}">${esc(c.nome)}</button>`).join('')}
            <p class="ctrl-ref" id="labCatTxt"></p></div>
        </div>
      </div>
      <aside class="lab-linha" aria-label="Linha do tempo">
        <div class="lab-cab"><h2 id="labCompTit"></h2></div>
        <div class="comp-barra" id="labBarra" aria-hidden="true"></div>
        <ul class="comp-lista" id="labComp"></ul>
        <div class="lab-cab"><h3>O que você fez, passo a passo</h3></div>
        <ol class="lab-hist" id="labHist"></ol>
        <div class="lab-hist-acoes">
          <button type="button" data-l="desfazer">↶ Desfazer passo</button><button type="button" data-l="repetir">↻ Repetir do zero</button>
          <button type="button" data-l="limpar">Limpar tubo</button><button type="button" data-l="guardar">Guardar no Caderno</button>
        </div>
      </aside>
      <div class="lab-aviso" id="labAviso" role="status"></div>
    </div>`;
    document.body.insertAdjacentHTML('beforeend', '<div id="labModal" class="modal" hidden role="dialog" aria-modal="true" aria-label="Laboratório"></div>');

    raiz.addEventListener('click', clique); $('labModal').addEventListener('click', clique);
    $('labBusca').addEventListener('input', e => { busca = e.target.value; prateleira(); });
    $('labBusca').addEventListener('keydown', e => { if (e.key !== 'Enter') return; const p = raiz.querySelector('#labEls [data-chave],#labSubs [data-chave]'); if (p && busca) colocar(p.dataset.chave); });
    $('labT').addEventListener('input', e => mostrarT(posParaT(+e.target.value)));
    $('labT').addEventListener('change', e => agir(['temperatura', posParaT(+e.target.value)]));
    $('labP').addEventListener('input', e => mostrarP(posParaP(+e.target.value)));
    $('labP').addEventListener('change', e => agir(['pressao', posParaP(+e.target.value)]));
    raiz.addEventListener('pointerdown', inicioArrasto);
    window.addEventListener('pointermove', moveArrasto); window.addEventListener('pointerup', fimArrasto); window.addEventListener('pointercancel', () => fimArrasto(null));
    window.addEventListener('keydown', teclado, true); // antes dos atalhos da tabela
    quantidade(); prateleira(); tudo();
  }
  function htmlTubo(i) {
    const bolhas = Array.from({length: 8}, (_, k) => `<i class="tb-bolha" style="left:${12 + (k * 37) % 72}%;--a:${(k * .23).toFixed(2)}s;--d:${(1.2 + (k * 7 % 5) * .2).toFixed(1)}s"></i>`).join('');
    return `<button type="button" class="tubo" data-tubo="${i}" aria-pressed="false"><span class="tb-corpo"><span class="tb-vidro"><span class="tb-gas"></span><span class="tb-liq"></span><span class="tb-sol"></span>
      <span class="tb-dentro"><span class="tb-fios"></span><span class="tb-cat"></span>${bolhas}<span class="tb-barra"></span><span class="tb-plasma"></span></span></span><span class="tb-boca"></span><span class="tb-tampa"></span><span class="tb-clarao"></span></span>
      <span class="tb-fogo"><i></i></span><span class="tb-info"><b>Tubo ${i + 1}</b><small></small><em></em></span></button>`;
  }

  /* =====================================================================
     DESENHO
     ===================================================================== */
  function tudo() { if (cena()) cena().selecionar(b.ativo); b.tubos.forEach((_, i) => desenharTubo(i)); despejar(); assistente(); controles(); composicao(); historico(); reage(); pulsar(); }
  const tuboEl = i => raiz.querySelector(`[data-tubo="${i}"]`);

  function desenharTubo(i) {
    const d = tuboEl(i), c = b.composicao(i), t = b.tubos[i], st = d.style, quente = corQuente(t.T);
    const de = (...e) => c.itens.filter(x => e.includes(x.estado)), n = a => a.reduce((s, x) => s + x.n, 0);
    const sol = de('solido'), liq = de('liquido'), dis = de('dissolvido'), gas = de('gas', 'plasma'), pl = c.plasma;
    const altura = (q, min, max, meio) => q ? min + (max - min) * q / (q + meio) : 0; // cresce cada vez mais devagar e nunca transborda
    const hs = altura(n(sol), 10, liq.length ? 34 : 56, 14), hl = liq.length ? Math.max(hs + 14, altura(n(liq) + n(dis) * .5, 24, 74, 10)) : 0;
    st.setProperty('--sh', hs + '%'); st.setProperty('--lh', hl + '%'); st.setProperty('--lv', hl ? 1 : 0);
    if (sol.length) st.setProperty('--s', misturar(sol.map(x => [x.cor, x.n])));
    if (liq.length) st.setProperty('--l', misturar(liq.map(x => [COR_LIQ[x.chave] || x.cor, x.n]).concat(dis.filter(x => typeof L.SOLUVEIS[x.chave] === 'string').map(x => [L.SOLUVEIS[x.chave], 6 + x.n * 4]))));
    const cg = gas.filter(x => COR_GAS[x.chave]);
    st.setProperty('--g', gas.length ? misturar(cg.length ? cg.map(x => [COR_GAS[x.chave], x.n]) : [['#dcebff', 1]]) : 'transparent');
    st.setProperty('--go', gas.length ? (cg.length ? .75 : .2) : 0);
    st.setProperty('--q', quente || 'transparent'); st.setProperty('--f', Math.min(1, Math.max(0, (t.T - 310) / 900)).toFixed(2));
    if (pl) st.setProperty('--p', pl.cor); if (t.cat && t.cat !== 'UV') st.setProperty('--k', L.CATALISADORES[t.cat].cor);
    const metal = sol.length && sol.every(x => x.tipo === 'liga' || (x.tipo === 'elemento' && TP.EL[x.chave].metal));
    const borb = hl && (t.eletrodos || gas.length && (t.T > 310 || t.recente.length)), k3 = cena();
    if (k3) k3.atualizar(i, {T: t.T, vedado: c.vedado, blindado: c.blindado, eletro: t.eletrodos, agita: t.agitador, cat: t.cat, corCat: t.cat && t.cat !== 'UV' ? L.CATALISADORES[t.cat].cor : null, plasma: pl && pl.cor,
      nivelSol: hs / 100, nivelLiq: hl / 100, solidos: sol.map(x => ({cor: x.cor, peso: x.n, tipo: formato(x)})), corLiq: st.getPropertyValue('--l'), opacLiq: liq.some(x => x.tipo === 'liga' || x.tipo === 'elemento') ? .93 : dis.length ? .62 : .5,
      liqMetal: liq.length && liq.every(x => x.tipo === 'liga' || (x.tipo === 'elemento' && TP.EL[x.chave].metal)), corGas: st.getPropertyValue('--g'), gas: pl ? 0 : gas.length ? (cg.length ? .7 : .16) : 0,
      vapor: gas.length && !c.vedado && !pl ? (t.T > 320 ? .75 : cg.length ? .4 : .12) : 0, borbulha: borb ? (t.T > 1300 ? .35 : .7) : 0});
    const liga = {vedado: c.vedado, blindado: c.blindado, metal, quente: quente && (sol.length || liq.length), eletro: t.eletrodos, agita: t.agitador, uv: t.cat === 'UV', cat: t.cat && t.cat !== 'UV', brilha: pl,
      gelo: t.T < 273.15, banho: t.T < 260, fogo: t.T > 310 && t.T <= 1300, bobina: t.T > 1300, borbulha: borb};
    for (const k in liga) d.classList.toggle(k, !!liga[k]);
    st.setProperty('--sobe', Math.max(30, hl * 1.5) + 'px');
    const maior = c.itens.slice().sort((x, y) => y.n - x.n), txt = maior.length ? maior.slice(0, 2).map(x => x.nome).join(' + ') + (maior.length > 2 ? ` +${maior.length - 2}` : '') : 'vazio';
    d.querySelector('small').textContent = txt;
    d.querySelector('em').textContent = Lab.fmtTemp(t.T) + ' · ' + Lab.fmtPressao(t.P);
    d.setAttribute('aria-pressed', i === b.ativo);
    d.setAttribute('aria-label', `Tubo ${i + 1}: ${c.txt}. ${Lab.fmtTemp(t.T)}, ${Lab.fmtPressao(t.P)}`);
    d.title = c.itens.length ? c.txt : 'Clique para escolher este tubo';
  }
  /* formato dos pedacinhos sólidos em 3D */
  function formato(x) {
    if (x.tipo === 'liga') return 'metal'; if (x.tipo === 'elemento') return TP.EL[x.chave].metal ? 'metal' : ['I', 'Si', 'Ge', 'As', 'Sb', 'Te'].includes(x.chave) ? 'cri' : 'po';
    const v = TP.SUB[x.chave].vis; return v.t === 'met' ? 'metal' : v.t === 'cri' ? (v.h === 'cubo' || v.h === 'romboedro' ? 'cubo' : 'cri') : 'po';
  }
  function despejar() {
    const cheio = b.composicao().itens.length; $('labDespejar').classList.toggle('so-texto', !cheio);
    $('labDespejar').innerHTML = cheio ? `<span>Despejar o Tubo ${b.ativo + 1} no:</span>` + b.tubos.map((_, i) => i === b.ativo ? '' : `<button type="button" data-l="despejar" data-para="${i}">Tubo ${i + 1}</button>`).join('')
      : `<span>Você está usando o Tubo ${b.ativo + 1}. Clique em outro para trocar.</span>`;
  }

  /* ---------- assistente e experimento guiado ---------- */
  const htmlBotoes = (bs, prim = true) => bs.map((x, i) => `<button type="button" class="${prim && i === 0 ? 'prim' : ''}" data-cmd="${esc(JSON.stringify(x.cmd))}">${esc(x.txt)}</button>`).join('');
  function assistente() {
    const g = b.guiaAtual();
    if (g) { $('labAssist').innerHTML = htmlGuia(g); return; }
    const a = b.analisar(), vazio = a.tipo === 'vazio';
    $('labAssist').innerHTML = `<section class="as-cartao ${a.tipo}"><span class="as-icone" aria-hidden="true">${ICONES[a.tipo] || '💡'}</span>
      <h2>${esc(a.titulo)}</h2><div class="as-canto">${voz(a.titulo + '. ' + a.txt)}<button type="button" data-l="experimentos">Experimentos guiados</button></div>
      <p>${esc(a.txt)}</p>
      <div class="as-acoes">${htmlBotoes(a.botoes)}${vazio ? '<button type="button" data-l="guia" data-id="agua">Me ensine a fazer água</button>' : ''}</div>
      ${a.outras.map(o => `<p class="as-outras"><span>${esc(o.txt)}</span>${htmlBotoes(o.botoes, false)}</p>`).join('')}</section>`;
  }
  function htmlGuia(g) {
    const prox = proximoExp(g.id);
    const pontos = `<div class="as-passos" aria-hidden="true">${Array.from({length: g.total}, (_, i) => `<i class="${g.concluido || i < g.passo - 1 ? 'ok' : i === g.passo - 1 ? 'vez' : ''}"></i>`).join('')}</div>`;
    return `<section class="as-cartao guia"><span class="as-icone" aria-hidden="true">${g.concluido ? '🏆' : '📋'}</span>
      <h2>${esc(g.nome)}${g.concluido ? ': concluído!' : ` · Passo ${g.passo} de ${g.total}`}</h2>
      <div class="as-canto">${voz(g.txt)}<button type="button" data-l="sairGuia">Sair</button></div>${pontos}<p>${esc(g.concluido ? g.txt + ' Olhe a linha do tempo: ela é a receita completa.' : g.txt)}</p>
      <div class="as-acoes">${g.concluido ? (prox ? `<button type="button" class="prim" data-l="guia" data-id="${prox.id}">Próximo: ${esc(prox.nome)}</button>` : '') + '<button type="button" data-l="experimentos">Escolher outro</button>'
        : botaoExato(g) + '<button type="button" data-l="fazerPasso">Faça este passo por mim</button>'}</div></section>`;
  }
  /* o passo pede uma temperatura ou pressão que não está entre os botões prontos: oferece o botão exato */
  function botaoExato(g) {
    const [acao, v] = g.cmd, t = b.tubos[g.tubo];
    if (acao === 'temperatura' && !L.TEMPERATURAS.some(p => p.K === v)) return `<button type="button" class="prim" data-cmd="${esc(JSON.stringify(g.cmd))}" data-exato>${v > t.T ? '🔥 Aquecer' : '❄️ Esfriar'} a ${esc(Lab.fmtTemp(v))}</button>`;
    if (acao === 'pressao' && !L.PRESSOES.some(p => p.atm === v)) return `<button type="button" class="prim" data-cmd="${esc(JSON.stringify(g.cmd))}" data-exato>${v > t.P ? 'Apertar até' : 'Aliviar até'} ${esc(Lab.fmtPressao(v))}</button>`;
    return '';
  }
  const proximoExp = id => L.EXPERIMENTOS[L.EXPERIMENTOS.findIndex(e => e.id === id) + 1] || null;
  function pulsar() {
    [raiz, $('labModal')].forEach(r => r.querySelectorAll('.pulsa').forEach(e => e.classList.remove('pulsa')));
    const acende = s => raiz.querySelectorAll(s).forEach(e => e.classList.add('pulsa'));
    const g = b.guiaAtual(); let ctrls = [];
    if (g && !g.concluido) {
      const [acao, x] = g.cmd;
      if (acao === 'adicionar') acende(`.lab-prat [data-chave="${x}"]`); else if (acao === 'transferir') acende(`[data-para="${g.cmd[2]}"]`);
      else { acende(`[data-ctrl="${acao}"]`); ctrls = [acao]; if (acao === 'temperatura' || acao === 'pressao') { acende(`.lab-ctrl [data-cmd='${JSON.stringify(g.cmd)}']`); acende('[data-exato]'); } if (acao === 'catalisador' && x) acende(`[data-l=cat][data-k="${x}"]`); }
      if (acao === 'adicionar') ctrls = ['adicionar'];
    } else if (!g) { const a = b.analisar(); if (a.tipo !== 'vazio' && a.tipo !== 'feito') { ctrls = a.pulsar; ctrls.forEach(c => acende(`[data-ctrl="${c}"]`)); } }
    // no celular, a aba que guarda o controle também pulsa
    const ab = $('labGrade').dataset.aba, precisa = !ctrls.length ? null : ctrls[0] === 'adicionar' ? 'ingredientes' : 'controles';
    if (precisa && precisa !== ab) acende(`.lab-abas [data-aba="${precisa}"]`);
  }

  /* ---------- controles ---------- */
  function mostrarT(T) {
    const [nome, termo] = T < 260 ? ['Banho gelado', 'Banho criogênico'] : T <= 310 ? ['Temperatura', 'Bico de Bunsen'] : T <= 1300 ? ['Bico de Bunsen', 'Bico de Bunsen'] : ['Forno de indução', 'Forno de indução'];
    $('labTNome').textContent = nome; $('labTAjuda').innerHTML = ajuda(termo);
    $('labTVal').textContent = `${Lab.fmtTemp(T)} · ${Math.round(T).toLocaleString('pt-BR')} K`; $('labTRef').textContent = Lab.refTemp(T);
  }
  function mostrarP(P) { $('labPVal').textContent = Lab.fmtPressao(P); $('labPRef').textContent = Lab.refPressao(P); $('labPVed').hidden = P <= 20; }
  function controles() {
    const t = b.tubos[b.ativo];
    $('labT').value = tParaPos(t.T); mostrarT(t.T); $('labP').value = pParaPos(t.P); mostrarP(t.P);
    $('labCtrl').querySelectorAll('[data-cmd]').forEach(x => { const [a, v] = JSON.parse(x.dataset.cmd); if (v !== undefined) x.setAttribute('aria-pressed', Math.abs(v / (a === 'temperatura' ? t.T : t.P) - 1) < .001); });
    $('labCtrl').querySelectorAll('[data-l=liga]').forEach(x => x.setAttribute('aria-pressed', t[x.dataset.k]));
    $('labCtrl').querySelectorAll('[data-l=cat]').forEach(x => x.setAttribute('aria-pressed', t.cat === x.dataset.k));
    $('labCatTxt').textContent = t.cat ? L.CATALISADORES[t.cat].txt : ''; $('labCatTxt').hidden = !t.cat;
  }

  /* ---------- ingredientes ---------- */
  function quantidade() { $('labQtd').innerHTML = htmlQtd(); }
  function prateleira() {
    const q = semAcento(busca.trim()), prontas = [...new Set(L.PRATELEIRA.concat(TP.App.descobertas()))].filter(id => !['h2', 'o2', 'n2', 'cl2'].includes(id));
    const els = q ? TP.ELEMENTOS.filter(e => e.s.toLowerCase() === q || semAcento(e.nome).includes(q)).slice(0, 18).map(e => e.s) : COMUNS;
    const subs = prontas.filter(id => { const s = TP.SUB[id]; return !q || semAcento([s.n, s.iu, s.f, s.f.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)), L.APELIDOS[id] || ''].join(' ')).includes(q); });
    $('labElsTit').textContent = q ? 'Elementos encontrados' : 'Elementos mais usados';
    $('labEls').innerHTML = els.map(s => botaoEl(s)).join('') || '<p class="lab-vazio" style="grid-column:1/-1">Nenhum elemento com esse nome.</p>';
    $('labSubs').innerHTML = (subs.map(botaoSub).join('') || '<p class="lab-vazio">Nenhuma substância com esse nome na sua prateleira.</p>') + (q ? '' : '<p class="lab-vazio">O que você criar aparece aqui também.</p>');
    if (aberto) { reage(); pulsar(); }
  }
  function reage() {
    raiz.querySelectorAll('.combina').forEach(e => e.classList.remove('combina'));
    $('labReageBt').setAttribute('aria-pressed', verReage);
    if (!verReage) { $('labReage').innerHTML = ''; return; }
    const c = b.combina(b.ativo, 8), cheio = b.composicao().itens.length;
    $('labReage').innerHTML = `<div class="lab-reage">${!cheio ? '<p>Coloque algo no tubo primeiro. Depois eu mostro com o que ele reage.</p>' : !c.length ? '<p>Não conheço nada que reaja com essa mistura toda. Tente com um ingrediente só.</p>'
      : `<p>Combina com o que está no Tubo ${b.ativo + 1}:</p>` + c.map(x => `<button type="button" data-cmds="${esc(JSON.stringify(x.parceiros.map(p => ['adicionar', p.chave, Math.min(40, p.n)])))}"><b>+ ${esc(x.parceiros.map(p => TP.EL[p.chave] ? p.chave : p.nome).join(' + '))}</b><span>vira ${esc(Lab.nome(x.produto))}</span></button>`).join('')}</div>`;
    c.forEach(x => x.parceiros.forEach(p => raiz.querySelectorAll(`.lab-prat [data-chave="${p.chave}"]`).forEach(e => e.classList.add('combina'))));
  }

  /* ---------- composição e linha do tempo ---------- */
  function composicao() {
    const c = b.composicao(), t = b.tubos[b.ativo], novos = new Set(t.recente.flatMap(r => Object.keys(r.formou)));
    $('labCompTit').textContent = `Agora no Tubo ${b.ativo + 1}`;
    $('labBarra').innerHTML = c.itens.map(x => `<i style="--c:${x.cor};flex-grow:${x.n}"></i>`).join('');
    $('labComp').innerHTML = c.itens.map(x => `<li style="--c:${x.cor}"><i></i><span class="${novos.has(x.chave) ? 'novo' : ''}">${esc(Lab.quant(x.chave, x.n))}${novos.has(x.chave) ? ' · novo' : t.recente.length ? ' · sobrou' : ''}</span><small>${esc(x.estado === 'dissolvido' ? 'dissolvido' : x.estadoTxt)}</small>
      <button type="button" data-cmd="${esc(JSON.stringify(['remover', x.chave, 1]))}" aria-label="Tirar 1 de ${esc(x.nome)}" title="Tirar 1">−</button></li>`).join('') || '<li style="display:block" class="lab-vazio">Vazio. Coloque um ingrediente para começar.</li>';
  }
  function historico() {
    const ln = b.tubos[b.ativo].linha, h = $('labHist');
    h.innerHTML = ln.map((e, i) => `<li class="${e.tipo}"><i aria-hidden="true">${e.icone}</i><span class="h-tipo">${i + 1}. ${TIPOS[e.tipo]}</span><span>${esc(e.simples)}</span><span class="h-f">${esc(e.formula)}</span>
      ${e.reacao ? `<button type="button" data-l="explicar" data-i="${i}">O que aconteceu aqui?</button>` : ''}</li>`).join('') || '<li style="display:block" class="lab-vazio">Cada passo seu vai aparecer aqui, como uma receita.</li>';
    h.scrollTop = h.scrollHeight;
    raiz.querySelectorAll('.lab-hist-acoes button').forEach(x => x.disabled = !ln.length && x.dataset.l !== 'desfazer');
  }

  /* ---------- cartão "O que aconteceu aqui?" ---------- */
  /* "espera" deixa a pessoa ver a reação acontecer antes de o cartão aparecer */
  function abrirCartao(evs, i = 0, tubo = b.ativo, novos = [], espera = 0) {
    cartao = evs && evs.length ? {evs, i, tubo, novos} : null; if (cartao) $('labAviso').classList.remove('ver'); desenharCartao();
    if (cartao && espera) $('labCartao').firstElementChild.style.animationDelay = espera.toFixed(2) + 's';
  }
  function desenharCartao() {
    const el = $('labCartao'); if (!cartao) { el.innerHTML = ''; return; }
    const {evs, i, tubo, novos} = cartao, e = evs[i], s = TP.SUB[e.principal];
    const energia = e.energia === 'exo' ? (e.violencia >= 2 ? 'Reação exotérmica! Liberou muita energia.' : e.violencia ? 'Liberou um pouco de energia: o tubo esquentou.' : '') : 'Precisou receber energia para acontecer (reação endotérmica).';
    const fala = [e.titulo, e.explicacaoSimples, e.analogia, energia, e.naoFaca ? 'Atenção: não faça isso em casa.' : ''].filter(Boolean).join(' ');
    el.innerHTML = `<article class="lab-cartao ${tubo < 2 ? 'dir' : 'esq'}" aria-live="polite"><button type="button" class="fechar" data-l="fecharCartao" aria-label="Fechar explicação">✕</button>
      <p class="cart-sobre">O que aconteceu aqui?${evs.length > 1 ? ` (${i + 1} de ${evs.length})` : ''}</p><h2>${esc(e.titulo)}</h2><div class="cart-eq">${esc(e.eq)}</div>
      ${novos.length ? `<p class="cart-novo">🌟 Novo no seu Caderno: ${esc(novos.map(id => TP.SUB[id].n).join(', '))}</p>` : ''}
      <p>${esc(e.explicacaoSimples)}</p>${e.analogia ? `<p class="cart-ideia">${esc(e.analogia)}</p>` : ''}
      ${energia ? `<p class="cart-aviso ${e.energia === 'exo' ? '' : 'cart-frio'}">${e.energia === 'exo' ? '🔥' : '❄️'} ${energia} ${ajuda(e.energia === 'exo' ? 'Reação exotérmica' : 'Reação endotérmica')}</p>` : ''}
      ${e.naoFaca || e.toxico ? `<p class="cart-aviso">⚠️ ${e.toxico ? 'Envolve gás ou produto que faz mal. ' : ''}Aqui é seguro porque é um simulador: não faça em casa.</p>` : ''}
      ${e.didatica ? `<p class="cart-nota">${esc(e.dicaLeigo)}</p>` : ''}${s ? `<p class="cart-nota">${esc(s.ex)}</p>` : ''}
      <div class="cart-acoes">${voz(fala)}${i > 0 ? '<button type="button" data-l="cartao" data-d="-1">Anterior</button>' : ''}${i < evs.length - 1 ? '<button type="button" class="prim" data-l="cartao" data-d="1">E depois?</button>' : '<button type="button" class="prim" data-l="fecharCartao">Entendi</button>'}</div></article>`;
  }

  let tAviso;
  function aviso(txt, erro) { const a = $('labAviso'); a.textContent = txt; a.className = 'lab-aviso ver' + (erro ? ' erro' : ''); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), Math.max(3200, txt.length * 55)); }

  /* =====================================================================
     AÇÕES
     ===================================================================== */
  function agir(cmd, i) {
    tocando++; // qualquer ação da pessoa interrompe a repetição automática
    const r = b.executar(cmd, i);
    if (!r.ok) { aviso(r.msg, true); som('erro'); tudo(); }
    return r;
  }
  const colocar = (k, n) => { const r = agir(['adicionar', k, n || qtd]); if (r.ok && !$('labModal').hidden) { const m = $('labModal').querySelector('.jan-msg'); if (m) m.textContent = `Tubo ${b.ativo + 1}: ${b.composicao().txt}`; } return r; };

  /* o motor avisa aqui depois de cada ação: registra, desenha, toca e anima */
  function aoAgir(r) {
    if (!aberto) return;
    const reacoes = r.eventos.filter(e => e.tipo === 'reacao'), antes = r.eventos.find(e => e.tipo === 'transferencia' && e.para !== undefined);
    const novos = r.descobertas && r.descobertas.length ? TP.App.descobrir(r.descobertas) : [];
    if (novos.length) prateleira();
    if (r.guia && r.guia.avancou) {
      if (r.guia.concluido) { const f = new Set(ler('tp3d.labFeitos', [])); f.add(r.guia.id); gravar('tp3d.labFeitos', [...f]); som('descoberta'); }
      else seguirGuia();
    }
    if (r.desfeito || (r.eventos.length && !reacoes.length)) cartao = null; // a pessoa seguiu em frente: libera a vista dos tubos
    const k3 = cena(), passa = antes && antes.de !== antes.para && !r.desfeito;
    if (k3 && passa) k3.despejo(antes.de, antes.para); // antes de redesenhar: ele guarda como o tubo estava
    tudo(); desenharCartao();
    if (r.desfeito) { som('remover'); return; }
    if (passa) { som('despejar', Object.keys(antes.itens).some(k => ['liquido', 'dissolvido'].includes(b.estado(k, antes.para))), k3 ? .42 : .2); if (!k3) animarDespejo(antes.de, antes.para); }
    r.eventos.forEach(e => {
      if (e.tipo === 'colocado') som({solido: 'graos', liquido: 'liquido'}[b.estado(e.chave, e.tubo)] || 'sopro'); else if (['retirado', 'limpo', 'esvaziado'].includes(e.tipo)) som('remover'); else if (e.tipo === 'faisca') { if (k3) k3.faisca(e.tubo); else piscar(e.tubo, 'faisca', 520); som('estalo'); }
      else if (e.tipo === 'temperatura') som(...(e.para < 260 ? ['gelo'] : e.para > 1300 ? ['forno'] : e.para > 310 ? ['fogo', Math.min(1, (e.para - 280) / 900)] : ['vidro', .85]));
      else if (e.tipo === 'pressao') som('pressao', e.para > e.de); else if (e.tipo === 'eletrodos') som('corrente', b.tubos[e.tubo].eletrodos); else if (e.tipo === 'agitador') som('giro', b.tubos[e.tubo].agitador);
      else if (e.tipo === 'catalisador') som(b.tubos[e.tubo].cat === 'UV' ? 'neon' : 'vidro', .85); else if (e.tipo === 'plasma' && e.on) som('neon');
      else if (e.tipo === 'estado' && e.para === 'gas') som('bolhas', 1.2, .3); else if (e.tipo === 'estado' && e.para === 'solido') som('cristais', .3);
    });
    if (reacoes.length) {
      const forte = reacoes.reduce((a, x) => x.violencia > a.violencia ? x : a), t = tuboEl(forte.tubo);
      const gas = reacoes.some(x => Object.keys(x.formou).some(k => b.estado(k, x.tubo) === 'gas')), espera3d = k3 ? (passa ? 1.1 : r.eventos.some(e => e.tipo === 'colocado') ? .35 : .12) : 0;
      if (k3) k3.depois(espera3d, () => k3.reacao(forte.tubo, {violencia: forte.violencia, exo: forte.energia === 'exo', gas}));
      else {
        t.style.setProperty('--e', forte.energia === 'exo' ? (forte.violencia ? '#ffb547' : '#ffe9b8') : '#8fd8ff'); piscar(forte.tubo, 'clarao', 900);
        if (forte.violencia >= 2) { const p = $('labTubos'); p.classList.remove('tremor'); void p.offsetWidth; p.classList.add('tremor'); }
      }
      som('reagir', {violencia: forte.violencia, exo: forte.energia === 'exo', gas, cristal: [].concat(forte.fx || []).includes('cristal')}, espera3d);
      abrirCartao(reacoes, 0, reacoes[0].tubo, novos, k3 ? espera3d + .75 : 0);
      if (novos.length) setTimeout(() => som('descoberta'), 900);
    }
    else if (novos.length) aviso(`Nova descoberta no Caderno: ${novos.map(id => TP.SUB[id].n).join(', ')}!`);
  }
  function piscar(i, classe, ms) { const t = tuboEl(i); t.classList.remove(classe); void t.offsetWidth; t.classList.add(classe); setTimeout(() => t.classList.remove(classe), ms); }
  function animarDespejo(de, para) {
    const a = tuboEl(de), z = tuboEl(para), dx = z.getBoundingClientRect().left - a.getBoundingClientRect().left, lado = dx > 0 ? 1 : -1;
    a.style.setProperty('--dx', dx - lado * 70 + 'px'); a.style.setProperty('--gira', lado * 62 + 'deg'); piscar(de, 'derrama', 800);
  }
  /* numa transferência guiada, quem precisa estar escolhido é o tubo de onde sai o líquido */
  function seguirGuia() { const g = b.guiaAtual(); if (g && !g.concluido) { const i = g.cmd[0] === 'transferir' ? g.cmd[1] : g.tubo; if (i !== b.ativo) b.selecionar(i); } }

  async function tocarPassos(cmds, i) { // "Repetir do zero": refaz a receita devagar, para a pessoa acompanhar
    const eu = ++tocando; b.sairGuia(); cartao = null; b.limpar(i); b.selecionar(i);
    for (const c of cmds) { await espera(850); if (eu !== tocando || !aberto) return; b.executar(c, i); }
  }
  function guardar() {
    const i = b.ativo, c = b.paraCaderno(i), t = b.tubos[i], lista = ler('tp3d.experiencias', []);
    const nome = c.ultima ? c.ultima.titulo.replace(/!$/, '') : 'Mistura: ' + (b.composicao(i).itens.map(x => x.nome).slice(0, 3).join(', ') || 'tubo vazio');
    lista.unshift({id: Date.now(), nome, txt: c.txt, cmds: b.passosDe(i), passos: t.linha.length, data: new Date().toLocaleDateString('pt-BR')});
    gravar('tp3d.experiencias', lista.slice(0, 30)); experiencias(); som('dica');
    aviso(`Guardado no Caderno em "Minhas experiências": ${nome}.`);
  }
  function experiencias() {
    const l = ler('tp3d.experiencias', []), el = $('cadernoExp'); if (!el) return;
    el.innerHTML = l.length ? `<h3>Minhas experiências</h3><ul>${l.map(x => `<li><span>${esc(x.nome)}<small>${x.passos} passos · ${esc(x.data)}</small></span><button type="button" data-exp="${x.id}">Repetir</button><button type="button" data-exp-apagar="${x.id}" aria-label="Apagar ${esc(x.nome)}">✕</button></li>`).join('')}</ul>` : '';
  }

  /* ---------- janelas ---------- */
  function janela(html) { const m = $('labModal'); m.innerHTML = `<div class="modal-caixa lab-janela"><button type="button" class="fechar" data-acao="fecharModal" aria-label="Fechar">✕</button>${html}</div>`; m.hidden = false; }
  function janelaTabela() {
    const c = new Set(b.combina(b.ativo, 40).flatMap(x => x.parceiros.map(p => p.chave)));
    janela(`<h2>Tabela completa</h2><p class="modal-sub">Clique em um elemento para colocar no <b>Tubo ${b.ativo + 1}</b>.${c.size ? ' Os contornados em verde reagem com o que já está lá.' : ''}</p>${htmlQtd()}
      <div class="mini-tabela">${TP.ELEMENTOS.map(e => botaoEl(e.s, `<small>${e.z}</small>`).replace('style="', `style="grid-column:${e.col};grid-row:${e.lin};`).replace('class="lab-el"', `class="lab-el${c.has(e.s) ? ' combina' : ''}"`)).join('')}</div><p class="jan-msg" aria-live="polite"></p>`);
  }
  function janelaExperimentos() {
    const feitos = new Set(ler('tp3d.labFeitos', []));
    janela(`<h2>Experimentos guiados</h2><p class="modal-sub">Escolha um e siga os passos. O botão certo pisca na hora certa. (${feitos.size} de ${L.EXPERIMENTOS.length} feitos)</p>` +
      Object.entries(L.NIVEIS).map(([k, n]) => `<h3 class="exp-nivel" style="--c:${n.cor}">${esc(n.nome)}</h3><div class="exp-lista" style="--c:${n.cor}">` +
        L.EXPERIMENTOS.filter(e => e.nivel === k).map(e => `<button type="button" data-l="guia" data-id="${e.id}"><b>${esc(e.nome)}</b><small>${esc(e.resumo)}</small><small>${e.passos.length} passos ${feitos.has(e.id) ? '<span class="feito">✔ feito</span>' : ''}</small></button>`).join('') + '</div>').join(''));
  }
  function iniciarGuia(id) {
    $('labModal').hidden = true; tocando++; cartao = null;
    const usados = [...new Set(L.EXPERIMENTOS.find(e => e.id === id).passos.map(p => p.tubo || 0))].filter(i => b.composicao(i).itens.length);
    b.iniciarGuia(id); seguirGuia(); tudo(); desenharCartao(); som('dica');
    if (usados.length) aviso(`Limpei o Tubo ${usados.map(i => i + 1).join(' e o Tubo ')} para começar.`);
  }

  /* ---------- cliques ---------- */
  const FAZ = {
    qtd: x => { qtd = +x.dataset.n; quantidade(); $('labModal').querySelectorAll('[data-l=qtd]').forEach(y => y.setAttribute('aria-pressed', +y.dataset.n === qtd)); },
    reage: () => { verReage = !verReage; reage(); }, tabela: janelaTabela, experimentos: janelaExperimentos,
    aba: x => { $('labGrade').dataset.aba = x.dataset.aba; raiz.querySelectorAll('.lab-abas button').forEach(y => y.setAttribute('aria-pressed', y === x)); pulsar(); },
    liga: x => agir([x.dataset.k, !b.tubos[b.ativo][x.dataset.k]]),
    cat: x => agir(['catalisador', b.tubos[b.ativo].cat === x.dataset.k ? null : x.dataset.k]),
    despejar: x => { const de = b.ativo, para = +x.dataset.para, r = agir(['transferir', de, para]); if (r.ok && !(b.guiaAtual() && !b.guiaAtual().concluido)) b.selecionar(para); },
    desfazer: () => { tocando++; const r = b.desfazer(); if (!r.ok) { aviso(r.msg, true); som('erro'); } else if (b.guiaAtual()) seguirGuia(); },
    repetir: () => { const p = b.passosDe(); if (p.length) tocarPassos(p, b.ativo); },
    limpar: () => { tocando++; cartao = null; const r = b.limpar(); if (r.ok && !r.nada) aviso('Tubo limpo. Se foi sem querer, clique em Desfazer passo.'); },
    guardar, explicar: x => abrirCartao([b.tubos[b.ativo].linha[+x.dataset.i].reacao]), fecharCartao: () => abrirCartao(null),
    cartao: x => { cartao.i += +x.dataset.d; desenharCartao(); },
    guia: x => iniciarGuia(x.dataset.id), sairGuia: () => { b.sairGuia(); tudo(); }, fazerPasso: () => { tocando++; b.fazerPasso(); }
  };
  function clique(e) {
    if (ignorarClique) { ignorarClique = false; return; }
    const x = e.target.closest('button'); if (!x) return;
    som('desbloquear');
    if (x.dataset.l) FAZ[x.dataset.l](x);
    else if (x.dataset.cmd) agir(JSON.parse(x.dataset.cmd));
    else if (x.dataset.cmds) JSON.parse(x.dataset.cmds).forEach(c => agir(c));
    else if (x.dataset.chave) colocar(x.dataset.chave);
    else if (x.dataset.tubo) { if (+x.dataset.tubo !== b.ativo) { cartao = null; b.selecionar(+x.dataset.tubo); som('vidro', 1.1); } }
  }

  /* ---------- arrastar com o mouse: ingrediente → tubo, ou tubo → tubo ---------- */
  function inicioArrasto(e) {
    ignorarClique = false; if (e.pointerType === 'touch' || e.button) return;
    const x = e.target.closest('.lab-prat [data-chave],[data-tubo]'); if (!x) return;
    if (x.dataset.tubo && !b.composicao(+x.dataset.tubo).itens.length) return;
    arrasto = {x: e.clientX, y: e.clientY, chave: x.dataset.chave, de: x.dataset.tubo ? +x.dataset.tubo : null, on: false};
  }
  function moveArrasto(e) {
    if (!arrasto) return; const g = $('arrasto');
    if (!arrasto.on) {
      if (Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) < 8) return; arrasto.on = true;
      const k = arrasto.chave; g.style.setProperty('--c', k ? (TP.EL[k] ? familia(k).cor : TP.SUB[k].vis.c) : '#5ee7ff');
      g.innerHTML = k ? (TP.EL[k] ? `${k}<small>+${qtd}</small>` : `🧪<small>${esc(Lab.nome(k))} +${qtd}</small>`) : `🧪<small>Despejar o Tubo ${arrasto.de + 1}</small>`; g.hidden = false;
    }
    g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
    const t = sobreTubo(e); raiz.querySelectorAll('.tubo').forEach(y => y.classList.toggle('alvo-solta', y === t && +y.dataset.tubo !== arrasto.de));
    if (cena()) cena().alvo(t && +t.dataset.tubo !== arrasto.de ? +t.dataset.tubo : null);
  }
  const sobreTubo = e => { const z = document.elementFromPoint(e.clientX, e.clientY); return z && z.closest('[data-tubo]'); };
  function fimArrasto(e) {
    if (!arrasto) return; const a = arrasto; arrasto = null; if (!a.on) return;
    if (cena()) cena().alvo(null);
    $('arrasto').hidden = true; raiz.querySelectorAll('.alvo-solta').forEach(y => y.classList.remove('alvo-solta'));
    ignorarClique = true; setTimeout(() => { ignorarClique = false; }, 0); // soltar não conta como clique
    const t = e && sobreTubo(e); if (!t) return; const i = +t.dataset.tubo;
    if (a.chave) { if (i !== b.ativo) b.selecionar(i); colocar(a.chave); } else if (i !== a.de) { const r = agir(['transferir', a.de, i]); if (r.ok) b.selecionar(i); }
  }

  /* ---------- teclado: 1 a 4 escolhem o tubo, / procura, Ctrl+Z desfaz ---------- */
  function teclado(e) {
    if (!aberto) return;
    const campo = e.target.closest && e.target.closest('input,textarea,select'), para = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    const outra = ['ajuda', 'caderno', 'tour', 'atomo', 'dicionario'].some(id => $(id) && !$(id).hidden);
    if (e.key === 'Escape') { if (!$('labModal').hidden) { $('labModal').hidden = true; para(); } else if (!outra && $('glosPop').hidden && cartao) { abrirCartao(null); para(); } return; }
    if (campo && campo.type !== 'range') return;
    if (e.key === 'Enter' || e.key === 'Delete') { e.stopImmediatePropagation(); return; } // são atalhos da Câmara
    if (outra || !$('labModal').hidden) { if (e.key === '/') para(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { FAZ.desfazer(); para(); }
    else if (e.ctrlKey || e.metaKey || e.altKey) return;
    else if (e.key === '/') { $('labBusca').focus(); para(); }
    else if (/^[1-4]$/.test(e.key)) { cartao = null; b.selecionar(e.key - 1); para(); }
  }

  /* =====================================================================
     ENTRAR E SAIR
     ===================================================================== */
  /* liga a cena 3D atrás dos tubos; se não der, fica o desenho simples */
  let simples = false;
  function ligar3d() {
    const p = $('labPalco'); p.classList.add('tem3d', 'prepara3d'); // enquanto o 3D se prepara, o desenho simples fica à mostra
    const ok = !simples && TP.LabCena && TP.LabCena.ligar(p, TP.App.qualidade(), () => p.classList.remove('prepara3d')); p.classList.toggle('tem3d', !!ok); if (!ok) p.classList.remove('prepara3d');
    if (ok) TP.LabCena.aoLento = () => {
      if (TP.App.qualidade() === 'alta') { TP.App.mudarQualidade('leve'); aviso('Mudei a qualidade para "leve", para a bancada ficar mais fluida.'); }
      else { simples = true; TP.LabCena.dispose(); p.classList.remove('tem3d'); tudo(); aviso('Troquei para o desenho simples dos tubos, para não travar. Tudo continua funcionando igual.'); }
    };
  }
  U.qualidade = function () { if (aberto && cena()) { TP.LabCena.desligar(); ligar3d(); tudo(); } };
  U.abrir = function (itens) {
    if (!raiz) montar();
    if (!aberto) {
      aberto = true; TP.App.fecharInspecao(); TP.App.selecionar(null); TP.Explica.fecharDia();
      document.body.classList.add('modo-lab'); raiz.hidden = false; ligar3d();
      $('irLab').setAttribute('aria-pressed', 'true'); $('irTabela').setAttribute('aria-pressed', 'false');
      TP.App.atualizarCaderno(); prateleira(); tudo(); som('vidro', 1.2);
    }
    if (itens) U.receber(itens);
  };
  U.fechar = function () {
    if (!aberto) return; aberto = false; tocando++; TP.Explica.calar();
    if (cena()) TP.LabCena.desligar();
    document.body.classList.remove('modo-lab'); raiz.hidden = true; $('labModal').hidden = true;
    $('irLab').setAttribute('aria-pressed', 'false'); $('irTabela').setAttribute('aria-pressed', 'true');
    TP.App.atualizarCaderno();
  };
  /* ingredientes vindos da tabela ou do Caderno: {H: 2, O: 1} ou {agua: 1} */
  U.receber = function (itens) { for (const k in itens) { const r = agir(['adicionar', k, itens[k]]); if (!r.ok) break; } if (innerWidth < 981) $('caderno').hidden = true; };

  U.iniciar = function () {
    $('irLab').addEventListener('click', () => U.abrir()); $('irTabela').addEventListener('click', U.fechar); $('btAbrirLab').addEventListener('click', () => U.abrir());
    $('btZerar').addEventListener('click', () => { if (aberto) setTimeout(prateleira, 0); });
    $('cadernoExp').addEventListener('click', e => {
      const r = e.target.closest('[data-exp]'), x = e.target.closest('[data-exp-apagar]'), l = ler('tp3d.experiencias', []);
      if (x) { gravar('tp3d.experiencias', l.filter(y => y.id !== +x.dataset.expApagar)); experiencias(); }
      if (r) { const y = l.find(z => z.id === +r.dataset.exp); if (y) { $('caderno').hidden = true; U.abrir(); const livre = b.tubos.findIndex(t => !t.linha.length); tocarPassos(y.cmds, livre < 0 ? b.ativo : livre); } }
    });
    // jogo, tour, "dia a dia" e "ver na tabela" precisam da tabela: voltam para ela antes
    document.addEventListener('click', e => { if (aberto && e.target.closest('[data-acao=jogo],[data-acao=tour],[data-acao=verNaTabela],[data-dia]')) U.fechar(); }, true);
    experiencias();
  };
})();
