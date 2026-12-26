/* =====================================================================
   APLICAÇÃO — interface, estado, Caderno de Descobertas e laço principal
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const App = TP.App = {};
  const $ = id => document.getElementById(id);
  const MAX_UNIDADES = 80;
  let cont = {}, ordem = [], selecionado = null, T = 298.15, filtro = null, qualidade = 'alta', qualidadeManual = false;
  let descobertas = new Set(), dicas = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const fmtNum = (v, d = 2) => v === null || v === undefined ? '—' : Number(v.toFixed(d)).toLocaleString('pt-BR');
  const ler = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function progresso(p, txt) { $('carregandoBarra').style.width = p + '%'; if (txt) $('carregandoTxt').textContent = txt; }
  const quadroOcioso = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

  App.iniciar = async function () {
    progresso(30, 'Carregando tipografia…');
    try { await Promise.race([Promise.all(['600 34px Sora', '700 70px Sora', '500 22px Sora'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
    descobertas = new Set(ler('tp3d.descobertas', []).filter(id => TP.SUB[id]));
    dicas = ler('tp3d.dicas', {});
    qualidade = ler('tp3d.qualidade', 'alta'); qualidadeManual = !!ler('tp3d.qualidadeManual', false);
    progresso(55, 'Moldando 118 cubos de vidro…'); await quadroOcioso();
    TP.Tabela.init();
    progresso(80, 'Calibrando a câmara de síntese…'); await quadroOcioso();
    TP.Reator.init();
    TP.Reator.onProduto = sub => { if (!sub) $('resultado').hidden = true; };
    if (qualidade !== 'alta') aplicarQualidade(qualidade);
    montarFiltros(); TP.Pro.iniciar(); TP.Explica.iniciar(); ligarUI(); if (TP.LabUI) TP.LabUI.iniciar(); if (TP.AcelUI) TP.AcelUI.iniciar(); if (TP.Abas) TP.Abas.iniciar(); atualizarTemperatura(T); atualizarCamara(); montarCaderno(); atualizarSom();
    progresso(100, 'Pronto!');
    setTimeout(() => $('carregando').classList.add('oculto'), 250);
    setTimeout(() => $('carregando').remove(), 1200);
    laco();
    // Primeira visita: tour guiado com explicações simples (pode ser repetido em Aprender → Tour guiado)
    if (TP.Explica.primeiraVisita()) setTimeout(() => TP.Explica.tour(), 1500);
  };

  /* ---------------- ponte com o Modo Laboratório ---------------- */
  App.noLab = () => !!(TP.LabUI && TP.LabUI.aberto());
  App.descobertas = () => [...descobertas];
  /* registra no Caderno o que foi criado na bancada; devolve só o que é novidade */
  App.descobrir = function (ids) {
    const novos = ids.filter(id => TP.SUB[id] && !descobertas.has(id));
    if (novos.length) { novos.forEach(id => descobertas.add(id)); gravar('tp3d.descobertas', [...descobertas]); montarCaderno(); }
    return novos;
  };
  App.atualizarCaderno = () => montarCaderno();

  /* ---------------- laço principal ---------------- */
  function laco() {
    let ant = performance.now(), t = 0, amostras = [], verificado = qualidadeManual || qualidade !== 'alta';
    function f(agora) {
      const dt = Math.min(.05, (agora - ant) / 1000); ant = agora; t += dt;
      if (App.noLab()) { TP.LabCena.quadro(agora, dt); requestAnimationFrame(f); return; } // bancada aberta: a tabela e a câmara descansam
      if (TP.AcelUI && TP.AcelUI.aberto()) { TP.AcelUI.quadro(agora, dt); requestAnimationFrame(f); return; }
      TP.V.uniformesGlobais.uTime.value = t;
      const tela = TP.Abas ? TP.Abas.tela() : ''; // no celular só a aba aberta é desenhada; no computador, as duas
      if (tela === 'mais') { requestAnimationFrame(f); return; }
      if (tela !== 'criar' && !(TP.Abas && TP.Abas.cobre())) TP.Tabela.quadro(t, dt);
      if (tela !== 'tabela') TP.Reator.quadro(t, dt);
      if (!verificado && t > 1.5) {
        amostras.push(dt);
        if (amostras.length > 120) {
          verificado = true;
          const fps = amostras.length / amostras.reduce((a, b) => a + b, 0);
          if (fps < 28) { aplicarQualidade('leve'); aviso('Qualidade ajustada para “leve” para manter a fluidez'); }
        }
      }
      requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }
  App.qualidade = () => qualidade;
  App.mudarQualidade = q => aplicarQualidade(q);
  function aplicarQualidade(q) {
    qualidade = q; TP.Tabela.qualidade(q); TP.Reator.qualidade(q); if (TP.LabUI) TP.LabUI.qualidade(q);
    $('btQualidade').textContent = 'Qualidade: ' + q;
    gravar('tp3d.qualidade', q);
  }

  /* ---------------- temperatura ---------------- */
  function atualizarTemperatura(v) {
    T = v;
    const c = TP.Tabela.definirTemperatura(T);
    TP.Pro.temperatura(T);
    const C = T - 273.15;
    $('tempValor').textContent = `${Math.round(T).toLocaleString('pt-BR')} K · ${Math.round(C).toLocaleString('pt-BR')} °C`;
    $('contagem').textContent = `${c.solido} sólidos · ${c.liquido} líquidos · ${c.gas} gases · ${c.desconhecido} desconhecidos`;
    $('tempFrase').textContent = TP.Explica.fraseTemperatura(T);
    if (selecionado) mostrarSelecao(selecionado);
    if (TP.Tabela.emInspecao() && App._insp) preencherInspecao(App._insp);
  }

  /* ---------------- filtros ---------------- */
  function montarFiltros() {
    const fam = Object.entries(TP.FAMILIAS).map(([k, f]) => `<button type="button" data-tipo="familia" data-valor="${k}" style="--c:${f.cor}" title="${esc(f.nome)}"><i></i>${esc(f.nome.replace('Metais alcalinoterrosos', 'Alcalinoterrosos').replace('Metais alcalinos', 'Alcalinos').replace('Metais de transição', 'Transição').replace('Semimetais (metaloides)', 'Semimetais').replace('Propriedades desconhecidas', 'Desconhecidos'))}</button>`).join('');
    const est = [['solido', 'Sólidos', '#cfd8e6'], ['liquido', 'Líquidos', '#5ec8ff'], ['gas', 'Gases', '#b9f3ff']]
      .map(([v, n, c]) => `<button type="button" data-tipo="estado" data-valor="${v}" style="--c:${c}"><i></i>${n}</button>`).join('');
    $('filtros').innerHTML = fam + '<span class="sep"></span>' + est + '<button type="button" data-tipo="radioativo" data-valor="1" style="--c:#58d8ff"><i></i>Radioativos</button>';
    $('filtros').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      TP.Explica.fecharDia(true);
      const novo = {tipo: b.dataset.tipo, valor: b.dataset.valor};
      const igual = filtro && filtro.tipo === novo.tipo && filtro.valor === novo.valor;
      filtro = igual ? null : novo;
      $('filtros').querySelectorAll('button').forEach(x => x.classList.toggle('ativo', !igual && x === b));
      TP.Tabela.filtrar(filtro);
      TP.Som.vidro(1.2);
    });
  }

  /* acende só os elementos de uma lista (dia a dia, jogo); null apaga */
  App.filtrarLista = function (lista) {
    filtro = lista ? {tipo: 'lista', lista} : null;
    $('filtros').querySelectorAll('button').forEach(x => x.classList.remove('ativo'));
    TP.Tabela.filtrar(filtro);
  };
  /* clique simples num cubo: o jogo tem prioridade; senão, seleciona */
  App.cliqueCubo = function (el) {
    if (TP.Explica.aoClicar(el)) return;
    App.selecionar(el);
  };

  /* ---------------- hover ---------------- */
  App.hover = function (el, ev) {
    const d = $('dicaHover');
    if (!el || !ev) { d.hidden = true; return; }
    const est = TP.estadoEm(el, T);
    const f = TP.FAMILIAS[el.fam];
    d.innerHTML = `<div class="dh-topo"><span class="dh-sim">${esc(el.s)}</span><span class="dh-nome">${esc(el.nome)}</span><span class="dh-z">Z = ${el.z}</span></div>
      <div class="dh-fam" style="--c:${f.cor}"><i></i>${esc(f.nome)}${el.radioativo ? ' · radioativo' : ''}</div>
      <dl><dt>Massa atômica</dt><dd>${esc(el.massaTxt)} u</dd>
      ${TP.Explica.ondeCurto(el) ? `<dt>Onde encontrar</dt><dd>${esc(TP.Explica.ondeCurto(el))}</dd>` : ''}
      <dt>Agora (${Math.round(T - 273.15).toLocaleString('pt-BR')} °C)</dt><dd>${TP.NOME_ESTADO[est]}</dd>
      <dt>Fusão</dt><dd>${el.pf === null ? '—' : fmtNum(el.pf, 1) + ' °C'}${el.estimado && el.pf !== null ? ' (est.)' : ''}</dd>
      <dt>Ebulição</dt><dd>${el.pe === null ? '—' : fmtNum(el.pe, 1) + ' °C'}${el.estimado && el.pe !== null ? ' (est.)' : ''}</dd></dl>`;
    d.hidden = false;
    const r = $('palco').getBoundingClientRect();
    let x = ev.clientX - r.left + 18, y = ev.clientY - r.top + 18;
    if (x + d.offsetWidth > r.width - 8) x = ev.clientX - r.left - d.offsetWidth - 18;
    if (y + d.offsetHeight > r.height - 8) y = ev.clientY - r.top - d.offsetHeight - 18;
    d.style.left = Math.max(8, x) + 'px'; d.style.top = Math.max(8, y) + 'px';
  };

  /* ---------------- seleção ---------------- */
  App.selecionar = function (el) {
    selecionado = el; TP.Tabela.selecionar(el ? el.z : null);
    mostrarSelecao(el);
  };
  function mostrarSelecao(el) {
    const s = $('selecao');
    if (!el) { s.hidden = true; return; }
    const f = TP.FAMILIAS[el.fam], n = cont[el.s] || 0, curto = TP.Abas && TP.Abas.movel();
    s.innerHTML = `<div class="sel-chip" style="--c:${f.cor}"><div class="sel-sim">${esc(el.s)}</div>
        <div><div class="sel-nome">${esc(el.nome)}</div><div class="sel-sub">Z ${el.z} · ${TP.NOME_ESTADO[TP.estadoEm(el, T)]} · na câmara: ${n}</div></div></div>
      <button type="button" class="bt-mais" data-a="1" title="Adicionar 1 unidade">+1</button>
      <button type="button" class="bt-mais" data-a="5" title="Adicionar 5 unidades">+5</button>
      <button type="button" data-a="-1" title="Remover 1 unidade" ${n ? '' : 'disabled'}>−1</button>
      <button type="button" data-a="tudo" title="Remover todas as unidades deste elemento" ${n ? '' : 'disabled'}>Remover</button>
      <button type="button" data-a="lab" title="Colocar 1 no tubo da bancada e abrir o Modo Laboratório">🧪 ${curto ? 'Tubo' : 'Levar ao tubo'}</button>
      <button type="button" data-a="acel" title="Usar como alvo no acelerador de partículas">⚛️ Acelerar</button>
      <button type="button" class="bt-insp" data-a="insp">${curto ? '📋 Ver ficha' : 'Inspecionar'}</button>
      <button type="button" data-a="x" aria-label="Fechar seleção">✕</button>`;
    s.hidden = false;
  }
  function acaoSelecao(a) {
    const el = selecionado; if (!el) return;
    if (a === '1') App.adicionar(el.s, 1);
    else if (a === '5') App.adicionar(el.s, 5);
    else if (a === '-1') App.remover(el.s, 1);
    else if (a === 'tudo') App.remover(el.s, cont[el.s] || 0);
    else if (a === 'insp') App.inspecionar(el);
    else if (a === 'lab') TP.LabUI.abrir({[el.s]: 1});
    else if (a === 'acel') TP.AcelUI.abrir(el.z);
    else if (a === 'x') App.selecionar(null);
  }

  /* ---------------- câmara: unidades ---------------- */
  const totalUnidades = () => Object.values(cont).reduce((a, b) => a + b, 0);
  App.adicionar = function (sym, n = 1) {
    if (TP.Reator.ocupado()) return;
    const livre = MAX_UNIDADES - totalUnidades();
    if (livre <= 0) { mensagem('erro', `A câmara suporta no máximo ${MAX_UNIDADES} unidades.`); TP.Som.erro(); return; }
    n = Math.min(n, livre);
    if (TP.Reator.temProduto()) { TP.Reator.limparProduto(); $('resultado').hidden = true; }
    if (!cont[sym]) { cont[sym] = 0; ordem.push(sym); }
    cont[sym] += n;
    for (let i = 0; i < n; i++) setTimeout(() => TP.Reator.adicionar(sym), i * 70);
    TP.Som.encaixe();
    mensagem('', '');
    atualizarCamara();
    abrirReatorMobile();
  };
  App.remover = function (sym, n = 1) {
    if (TP.Reator.ocupado() || !cont[sym]) return;
    n = Math.min(n, cont[sym]);
    for (let i = 0; i < n; i++) TP.Reator.remover(sym);
    cont[sym] -= n;
    if (!cont[sym]) { delete cont[sym]; ordem = ordem.filter(s => s !== sym); }
    TP.Som.remover(); mensagem('', '');
    atualizarCamara();
  };
  App.esvaziar = function () {
    if (TP.Reator.ocupado()) return;
    TP.Reator.esvaziar(); cont = {}; ordem = [];
    $('resultado').hidden = true; mensagem('', ''); TP.Som.remover();
    atualizarCamara();
  };
  App.carregarReceita = function (comp) {
    if (TP.Reator.ocupado()) return;
    TP.Reator.esvaziar(); cont = {}; ordem = []; $('resultado').hidden = true;
    setTimeout(() => { Object.entries(comp).forEach(([e, n]) => App.adicionar(e, n)); }, 250);
  };
  function atualizarCamara() {
    const fEl = $('formula'), lista = $('unidades');
    const els = ordem.filter(s => cont[s]);
    const match = TP.reconhecer(cont);
    if (!els.length) { fEl.className = 'formula vazia'; fEl.textContent = 'Câmara vazia — adicione unidades de elementos'; }
    else {
      fEl.className = 'formula';
      fEl.innerHTML = els.map(s => `<span>${cont[s]} × ${esc(s)}</span>`).join('<span class="seta">+</span>') +
        `<span class="seta">→</span><span class="prod">${match ? esc(match.liga ? match.n : match.f) : '?'}</span>`;
    }
    lista.innerHTML = els.map(s => `<li><span class="u-el" style="--c:${TP.CPK[s] || '#aaa'}"><i></i>${esc(s)} × ${cont[s]}</span>
      <button type="button" data-s="${esc(s)}" data-d="-1" aria-label="Remover 1 ${esc(s)}">−</button><button type="button" data-s="${esc(s)}" data-d="1" aria-label="Adicionar 1 ${esc(s)}">+</button></li>`).join('');
    $('btSintetizar').classList.toggle('pronto', !!match);
    $('detectado').hidden = !match;
    if (selecionado) mostrarSelecao(selecionado);
    if (TP.Abas) TP.Abas.contar(totalUnidades());
  }
  App.recontar = () => { if (TP.Abas) TP.Abas.contar(totalUnidades()); };

  /* ---------------- síntese ---------------- */
  App.sintetizar = async function () {
    if (TP.Reator.ocupado()) return;
    if (!totalUnidades()) { const e = TP.explicar(cont); mensagem(e.tipo, e.txt); TP.Som.erro(); return; }
    const sub = TP.reconhecer(cont);
    if (!sub) {
      const e = TP.explicar(cont);
      mensagem(e.tipo, e.txt, e.alvo);
      TP.Som.erro();
      return;
    }
    $('btSintetizar').disabled = true; $('btEsvaziar').disabled = true;
    mensagem('', '');
    const ok = await TP.Reator.sintetizar(sub);
    $('btSintetizar').disabled = false; $('btEsvaziar').disabled = false;
    if (!ok) return;
    cont = {}; ordem = [];
    atualizarCamara();
    const novo = !descobertas.has(sub.id);
    if (novo) { descobertas.add(sub.id); gravar('tp3d.descobertas', [...descobertas]); TP.Som.descoberta(); aviso(`Nova descoberta: ${sub.n} — ${descobertas.size}/${TP.SUBSTANCIAS.length}`); }
    mostrarResultado(sub, novo);
    montarCaderno();
  };
  function mostrarResultado(sub, novo) {
    const r = $('resultado');
    r.innerHTML = `<div class="res-topo"><div><h3>${esc(sub.n)}</h3>${novo ? '<span class="res-novo">Nova descoberta</span>' : ''}</div><span class="res-f">${esc(sub.f)}</span></div>
      <dl><dt>Nome IUPAC</dt><dd>${esc(sub.iu)}</dd><dt>Ligação</dt><dd>${esc(sub.lig)}</dd><dt>Categoria</dt><dd>${esc(sub.cat)}</dd>
      <dt>Estado (25 °C)</dt><dd>${esc(sub.est)}</dd>${sub.liga ? `<dt>Receita usada</dt><dd>proporção atômica dentro da faixa da liga</dd>` : ''}</dl>
      <p>${esc(sub.ex)}</p>`;
    r.hidden = false;
    r.scrollIntoView({behavior: 'smooth', block: 'nearest'});
  }
  function mensagem(tipo, txt, alvo) {
    const m = $('mensagem');
    m.className = 'mensagem' + (tipo ? ' ' + tipo : '');
    m.innerHTML = txt ? esc(txt) + (alvo && TP.SUB[alvo] ? `<button type="button" data-receita="${esc(alvo)}">Montar a receita sugerida</button>` : '') : '';
  }

  /* ---------------- arrastar e soltar ---------------- */
  function sobreReator(ev) {
    if (!ev) return false;
    const r = $('reator').getBoundingClientRect();
    return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
  }
  App.iniciarArrasto = function (el, ev) {
    const g = $('arrasto');
    g.style.setProperty('--c', TP.FAMILIAS[el.fam].cor);
    g.innerHTML = `${esc(el.s)}<small>${esc(el.nome)}</small>`;
    g.hidden = false; $('reator').classList.add('alvo'); App.hover(null);
    abrirReatorMobile();
    App.moverArrasto(ev);
  };
  App.moverArrasto = function (ev) {
    const g = $('arrasto'); g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px';
    $('reator').classList.toggle('sobre', sobreReator(ev));
  };
  App.soltarArrasto = function (el, ev) {
    $('arrasto').hidden = true; $('reator').classList.remove('alvo', 'sobre');
    if (sobreReator(ev)) App.adicionar(el.s, 1);
  };
  function abrirReatorMobile() { $('reator').classList.remove('recolhido'); }

  /* ---------------- inspeção ---------------- */
  App.inspecionar = function (el) {
    App._insp = el; App._modo = 'esp';
    TP.Tabela.inspecionar(el.z);
    preencherInspecao(el);
    $('inspecao').hidden = false; $('inspecao').scrollTop = 0; $('dicaHover').hidden = true; $('selecao').hidden = true;
  };
  function preencherInspecao(el) {
    const f = TP.FAMILIAS[el.fam], est = TP.estadoEm(el, T);
    const K = v => v === null ? '' : ` (${fmtNum(v + 273.15, 1)} K)`;
    const nu = TP.Acel.comum(el.z), A = nu.a; // isótopo mais comum na natureza (ou o que dura mais, se nenhum for natural)
    $('inspecaoConteudo').innerHTML = `<div class="ins-cab" style="--c:${f.cor}"><div class="ins-sim">${esc(el.s)}</div>
        <div><h2>${esc(el.nome)}</h2><p>${esc(f.nome)}${el.radioativo ? ' · radioativo' : ''}</p></div></div>
      <div class="ins-modo" role="group" aria-label="Visualização">${[['esp', 'Amostra'], ['bohr', 'Átomo de Bohr'], ['nuvem', 'Nuvem de elétrons']].map(([m, n]) => `<button type="button" data-m="${m}" class="${App._modo === m ? 'ativo' : ''}">${n}</button>`).join('')}</div>
      ${App._modo === 'nuvem' ? TP.Pro.htmlOrbitais(el) : ''}
      ${TP.Explica.htmlCrianca(el)}
      <h3 class="ficha-tit">Ficha técnica <small>toque no <b>?</b> para entender cada palavra</small></h3>
      <dl class="ficha">
        <dt>Número atômico</dt><dd>${el.z}</dd>
        <dt>Massa atômica</dt><dd>${esc(el.massaTxt)} u</dd>
        <dt>Período · Grupo</dt><dd>${el.periodo} · ${el.grupo ?? (el.fam === 'lantanideo' ? 'Lantanídeos (3)' : 'Actinídeos (3)')}</dd>
        <dt>Estado a 25 °C</dt><dd>${esc(TP.estado25(el))}</dd>
        <dt>Estado a ${Math.round(T)} K</dt><dd>${TP.NOME_ESTADO[est]}</dd>
        <dt>Ponto de fusão</dt><dd>${el.pf === null ? (el.s === 'He' ? 'não solidifica a 1 atm' : 'desconhecido') : fmtNum(el.pf, 2) + ' °C' + K(el.pf)}${el.estimado && el.pf !== null ? ' · est.' : ''}</dd>
        <dt>Ponto de ebulição</dt><dd>${el.pe === null ? 'desconhecido' : (el.pe === el.pf ? 'sublima a ' : '') + fmtNum(el.pe, 2) + ' °C' + K(el.pe)}${el.estimado && el.pe !== null ? ' · est.' : ''}</dd>
        <dt>Configuração</dt><dd class="cfg">${esc(el.configFmt)}</dd>
        <dt>Camadas (K, L, M…)</dt><dd>${el.camadas.join(' · ')}</dd>
        <dt>Prótons · Nêutrons</dt><dd>${el.z} · ${A - el.z} <small>(${esc(el.s)}-${A}, ${nu.pct ? 'o mais comum' : 'o que dura mais'})</small></dd>
        ${TP.Pro.linhasFicha(el)}
      </dl>
      ${App._modo === 'bohr' ? `<p class="ins-bohr">Modelo de Bohr: núcleo com prótons (vermelho) e nêutrons (cinza-azulado)${A > 90 ? ', representado com até 90 partículas' : ''}; elétrons distribuídos em ${el.camadas.length} camada(s). É uma simplificação histórica: hoje sabemos que os elétrons ocupam orbitais, nuvens de probabilidade.</p>` : ''}
      <p class="ins-cur"><b>No cotidiano</b>${esc(el.cur)}</p>
      <button type="button" class="ins-acao" data-m="add">Adicionar 1 unidade à câmara</button>
      ${TP.Pro.htmlEspectro(el)}`;
    TP.Pro.desenharEspectro(el);
    TP.Explica.decorarFicha($('inspecaoConteudo'));
  }

  /* ---------------- Caderno de Descobertas ---------------- */
  function montarCaderno() {
    const total = TP.SUBSTANCIAS.length, n = descobertas.size;
    $('cadernoContador').textContent = `${n}/${total}`;
    $('cadernoResumo').textContent = `Descobertas: ${n} / ${total}`;
    $('cadernoBarra').style.width = (n / total * 100) + '%';
    const grupos = {};
    TP.SUBSTANCIAS.forEach(s => (grupos[s.catBase] = grupos[s.catBase] || []).push(s));
    $('cadernoLista').innerHTML = TP.ORDEM_CATEGORIAS.filter(c => grupos[c]).map(c => `<section class="cad-grupo"><h3>${esc(c === 'Liga' ? 'Ligas metálicas' : c === 'Substância simples' ? 'Substâncias simples' : c === 'Orgânico' ? 'Orgânicos' : c + 's')}</h3><ul>` +
      grupos[c].map(s => {
        const feito = descobertas.has(s.id), d = dicas[s.id] || 0;
        const comp = s.liga ? s.rec : s.comp;
        let dica = '';
        if (!feito && d >= 1) dica = 'Elementos: ' + Object.keys(comp).join(', ');
        if (!feito && d >= 2) dica = 'Receita: ' + TP.receitaTexto(comp);
        return `<li class="cad-item ${feito ? 'feito' : ''}"><span class="cad-f">${feito || d >= 2 ? esc(s.f) : '???'}</span>
          <div><div class="cad-n">${feito ? esc(s.n) : esc(s.cat)}</div>${dica ? `<div class="cad-d">${esc(dica)}</div>` : ''}</div>
          ${feito ? `<button type="button" data-recriar="${s.id}">${App.noLab() ? 'Pôr no tubo' : 'Recriar'}</button>` : d >= 2 ? `<button type="button" data-recriar="${s.id}">Montar</button>` : `<button type="button" data-dica="${s.id}">Dica de receita</button>`}</li>`;
      }).join('') + '</ul></section>').join('');
  }

  /* ---------------- avisos e som ---------------- */
  let tAviso;
  function aviso(txt) { const a = $('aviso'); a.textContent = txt; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 3400); }
  App.avisar = txt => aviso(txt);
  function atualizarSom() { const b = $('btSom'); b.textContent = TP.Som.mudo ? 'Som desligado' : 'Som ligado'; b.setAttribute('aria-pressed', TP.Som.mudo ? 'true' : 'false'); }

  /* ---------------- ligações da interface ---------------- */
  function ligarUI() {
    const temp = $('temp');
    let pendente = null;
    temp.addEventListener('input', () => { if (pendente) return; pendente = requestAnimationFrame(() => { pendente = null; atualizarTemperatura(+temp.value); }); });
    document.querySelectorAll('.termo-presets button').forEach(b => b.addEventListener('click', () => { temp.value = b.dataset.t; atualizarTemperatura(+b.dataset.t); TP.Som.vidro(.8); }));
    $('selecao').addEventListener('click', e => { const b = e.target.closest('button'); if (b) acaoSelecao(b.dataset.a); });
    $('unidades').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; +b.dataset.d > 0 ? App.adicionar(b.dataset.s, 1) : App.remover(b.dataset.s, 1); });
    $('btSintetizar').addEventListener('click', () => { TP.Som.desbloquear(); App.sintetizar(); });
    $('btEsvaziar').addEventListener('click', App.esvaziar);
    $('mensagem').addEventListener('click', e => { const b = e.target.closest('[data-receita]'); if (b) { const s = TP.SUB[b.dataset.receita]; App.carregarReceita(s.liga ? s.rec : s.comp); } });
    ['modoMacro', 'modoMicro'].forEach(id => $(id).addEventListener('click', () => {
      $('modoMacro').classList.toggle('ativo', id === 'modoMacro'); $('modoMicro').classList.toggle('ativo', id === 'modoMicro');
      TP.Reator.modo(id === 'modoMacro' ? 'macro' : 'micro'); TP.Som.vidro(1.1);
    }));
    $('btCaderno').addEventListener('click', () => { $('caderno').hidden = !$('caderno').hidden; });
    $('fecharCaderno').addEventListener('click', () => { $('caderno').hidden = true; });
    $('cadernoLista').addEventListener('click', e => {
      const d = e.target.closest('[data-dica]'), r = e.target.closest('[data-recriar]');
      if (d) { dicas[d.dataset.dica] = Math.min(2, (dicas[d.dataset.dica] || 0) + 1); gravar('tp3d.dicas', dicas); TP.Som.dica(); montarCaderno(); }
      if (r) { const s = TP.SUB[r.dataset.recriar]; if (App.noLab()) TP.LabUI.receber(descobertas.has(s.id) ? {[s.id]: 1} : s.liga ? s.rec : s.comp); else App.carregarReceita(s.liga ? s.rec : s.comp); if (innerWidth < 980) $('caderno').hidden = true; }
    });
    $('btZerar').addEventListener('click', e => {
      const b = e.currentTarget;
      if (!b.classList.contains('confirmar')) { b.classList.add('confirmar'); b.textContent = 'Clique de novo para confirmar'; setTimeout(() => { b.classList.remove('confirmar'); b.textContent = 'Apagar descobertas'; }, 3500); return; }
      descobertas.clear(); dicas = {}; gravar('tp3d.descobertas', []); gravar('tp3d.dicas', {});
      b.classList.remove('confirmar'); b.textContent = 'Apagar descobertas'; montarCaderno();
    });
    $('btSom').addEventListener('click', () => { TP.Som.alternar(); atualizarSom(); TP.Som.vidro(); });
    $('btQualidade').addEventListener('click', () => { qualidadeManual = true; gravar('tp3d.qualidadeManual', true); aplicarQualidade(qualidade === 'alta' ? 'leve' : 'alta'); });
    $('btVista').addEventListener('click', () => { fecharInspecao(); TP.Tabela.resetarVista(); });
    $('btAjuda').addEventListener('click', () => { $('ajuda').hidden = false; });
    $('fecharAjuda').addEventListener('click', () => { $('ajuda').hidden = true; });
    $('ajuda').addEventListener('click', e => { if (e.target === $('ajuda')) $('ajuda').hidden = true; });
    $('fecharInspecao').addEventListener('click', fecharInspecao);
    $('inspecao').addEventListener('click', e => {
      if (!App._insp) return;
      if (TP.Pro.clique(e, App._insp, () => preencherInspecao(App._insp))) return;
      const b = e.target.closest('[data-m]'); if (!b) return;
      if (b.dataset.m === 'add') { App.adicionar(App._insp.s, 1); return; }
      App._modo = b.dataset.m;
      if (App._modo === 'nuvem') TP.Pro.orbital = TP.Pro.escolhaPadrao(App._insp);
      TP.Tabela.vista(App._modo, TP.Pro.orbital); preencherInspecao(App._insp); TP.Som.vidro(1.3);
    });
    $('btRecolher').addEventListener('click', () => $('reator').classList.toggle('recolhido'));
    if (innerWidth < 980) $('reator').classList.add('recolhido');
    window.addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea')) { if (e.key !== 'Escape') return; }
      if (e.key === 'Escape' && TP.Explica.esc()) return;
      if (e.key === 'Escape') { if (!$('ajuda').hidden) $('ajuda').hidden = true; else if (!$('caderno').hidden) $('caderno').hidden = true; else if (TP.Tabela.emInspecao()) fecharInspecao(); else App.selecionar(null); }
      else if (e.key === 'Enter' && !e.target.closest('button')) App.sintetizar();
      else if (e.key === 'Delete') App.esvaziar();
    });
  }
  App.fecharInspecao = () => fecharInspecao();
  function fecharInspecao() { if (!TP.Tabela.emInspecao()) { $('inspecao').hidden = true; return; } TP.Tabela.sairInspecao(); $('inspecao').hidden = true; App._insp = null; if (selecionado) mostrarSelecao(selecionado); }
})();
