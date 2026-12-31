/* =====================================================================
   ABAS PARA TELAS PEQUENAS (celular e tablet, até 980 px)
   Uma coisa de cada vez: Tabela · Criar · Tubos · Acelerar · Mais
   · Tabela: botão que troca entre os cubos em 3D e a "tabela grande", fácil de tocar
   · Criar: a câmara em tela cheia, com os elementos embaixo dela
   No computador nada muda (só o CSS de css/abas.css decide o que aparece).
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const A = TP.Abas = {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ler = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const som = (f, ...a) => { try { TP.Som[f](...a); } catch (e) {} };
  const mq = window.matchMedia('(max-width:980px)');
  A.movel = () => mq.matches;

  const TELAS = [['tabela', '▦', 'Tabela', 'Tabela Don Periódica'], ['criar', '⚗️', 'Criar', 'Criar substâncias'], ['tubos', '🧪', 'Tubos', 'Tubos de ensaio'], ['acelerar', '⚛️', 'Acelerar', 'Acelerador de partículas'], ['mais', '☰', 'Mais', 'Aprender e ajustes']];
  const COMUNS = ['H', 'O', 'C', 'N', 'Na', 'Cl', 'Fe', 'Cu', 'S', 'Mg', 'Al', 'Ca', 'K', 'Zn', 'Si', 'F', 'Ag', 'Au', 'Sn', 'Pb', 'P', 'Ti', 'Br'];
  const IDEIAS = ['agua', 'nacl', 'co2', 'nh3', 'ch4', 'h2o2', 'fe2o3', 'o3'];
  let atual = 'tabela', grande = false, filtro = null, T = 298.15, sel = null;

  A.tela = () => !A.movel() ? '' : TP.LabUI.aberto() ? 'tubos' : TP.AcelUI.aberto() ? 'acelerar' : atual;
  /* a tabela grande está na frente dos cubos: o 3D pode descansar */
  A.cobre = () => A.movel() && grande && !TP.Tabela.emInspecao();

  function aplicar() {
    const k = A.tela(), b = document.body; b.dataset.tela = k || 'pc'; b.classList.toggle('grande', grande); b.classList.remove('ver-termo', 'ver-opcoes');
    document.querySelectorAll('.nav-cel button').forEach(x => x.setAttribute('aria-pressed', x.dataset.tela === k));
    const t = TELAS.find(x => x[0] === k); if (t) $('telaNome').textContent = t[3];
    $('btGrade').textContent = grande ? '🧊 Ver em 3D' : '▦ Tabela grande';
    if (k === 'mais') rotulosMais();
  }
  A.ir = function (k) {
    if (!A.movel()) return; TP.Explica.calar();
    if (k === 'tubos') { if (TP.AcelUI.aberto()) TP.AcelUI.fechar(); TP.LabUI.abrir(); }
    else if (k === 'acelerar') TP.AcelUI.abrir();
    else { if (TP.LabUI.aberto()) TP.LabUI.fechar(); if (TP.AcelUI.aberto()) TP.AcelUI.fechar(); if (k !== 'tabela' && TP.Tabela.emInspecao()) TP.App.fecharInspecao(); atual = k; }
    aplicar();
  };
  A.contar = function (n) { const s = $('navConta'); if (s) { s.textContent = n; s.hidden = !n; } const m = $('escMsg'); if (m) m.textContent = n ? 'Na câmara: ' + $('unidades').textContent.replace(/[−+]/g, ' ').replace(/\s+/g, ' ').trim() : ''; };

  /* ---------------- tabela grande ---------------- */
  function montarGrade() {
    $('palco').insertAdjacentHTML('beforeend', `<div id="grade2d" class="grade2d" aria-label="Tabela periódica grande"><div class="g2">${TP.ELEMENTOS.map(e => `<button type="button" data-z="${e.z}" style="grid-column:${e.col};grid-row:${e.lin};--c:${TP.FAMILIAS[e.fam].cor}" aria-label="${esc(e.nome)}"><i>${e.z}</i><em></em><b>${e.s}</b><small>${esc(e.nome)}</small></button>`).join('')}</div></div>`);
    $('grade2d').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) { som('desbloquear'); som('vidro'); TP.App.cliqueCubo(TP.ELEMENTOS[b.dataset.z - 1]); } });
    pintar();
  }
  function pintar() {
    document.querySelectorAll('#grade2d [data-z]').forEach(b => {
      const el = TP.ELEMENTOS[b.dataset.z - 1], est = TP.estadoEm(el, T), f = filtro;
      const ok = !f || (f.tipo === 'familia' ? el.fam === f.valor : f.tipo === 'estado' ? est === f.valor : f.tipo === 'radioativo' ? el.radioativo : f.lista.includes(el.s));
      b.classList.toggle('apagado', !ok); b.classList.toggle('escolhido', el.z === sel); b.querySelector('em').textContent = est === 'liquido' ? '💧' : est === 'gas' ? '☁️' : '';
    });
  }
  /* acompanha o que a tabela 3D recebe: filtro, temperatura, seleção e ficha aberta */
  function acompanhar() {
    const envolver = (o, nome, depois, antes) => { const f = o[nome]; o[nome] = function (...a) { if (antes) antes(...a); const r = f.apply(this, a); if (depois) depois(...a); return r; }; };
    const TB = TP.Tabela;
    envolver(TB, 'filtrar', f => { filtro = f; pintar(); mostrarAceso(); });
    envolver(TB, 'definirTemperatura', v => { T = v; pintar(); });
    envolver(TB, 'selecionar', z => { sel = z; pintar(); if (z) aVista(z); });
    envolver(TB, 'inspecionar', () => { document.body.classList.add('na-ficha'); TB.reenquadrar(); });
    envolver(TB, 'sairInspecao', () => { document.body.classList.remove('na-ficha'); TB.reenquadrar(); });
    [[TP.LabUI, 'abrir'], [TP.LabUI, 'fechar']].forEach(([o, n]) => envolver(o, n, aplicar)); TP.AcelUI.aoMudar = aplicar;
    // quem precisa da tabela ou da câmara leva a pessoa para a aba certa
    envolver(TP.App, 'inspecionar', null, () => A.ir('tabela')); envolver(TP.App, 'carregarReceita', null, () => A.ir('criar'));
    envolver(TP.Explica, 'abrirJogo', null, () => A.ir('tabela')); envolver(TP.Explica, 'dia', null, () => A.ir('tabela'));
    envolver(TP.App, 'adicionar', () => { if (A.tela() === 'tabela') TP.App.avisar('Está na câmara. Abra a aba Criar para misturar.'); });
  }
  const aVista = z => { const b = $('grade2d') && $('grade2d').querySelector(`[data-z="${z}"]`); if (b && A.cobre()) b.scrollIntoView({block: 'nearest', inline: 'nearest'}); };
  /* um único elemento aceso (resposta do jogo): rola até ele */
  const mostrarAceso = () => { if (filtro && filtro.tipo === 'lista' && filtro.lista.length === 1) aVista(TP.EL[filtro.lista[0]].z); };

  /* ---------------- aba Criar: elementos embaixo da câmara ---------------- */
  const botao = s => `<button type="button" class="esc-el" data-s="${s}" style="--c:${TP.FAMILIAS[TP.EL[s].fam].cor}" aria-label="Adicionar ${esc(TP.EL[s].nome)}">${s}<small>${esc(TP.EL[s].nome)}</small></button>`;
  function montarCriar() {
    const id = IDEIAS.filter(k => TP.SUB[k]);
    $('unidades').insertAdjacentHTML('afterend', `<section id="criarEscolha" class="criar-escolha"><h3>Toque para colocar na câmara</h3><div class="esc-els">${COMUNS.map(botao).join('')}<button type="button" class="esc-todos" data-todos>Ver os 118</button></div>
      <h3>Não sabe por onde começar?</h3><div class="esc-ideias">${id.map(k => `<button type="button" data-ideia="${k}"><b>${esc(TP.Lab.nome(k))}</b><small>${esc(TP.receitaTexto(TP.SUB[k].comp))}</small></button>`).join('')}</div></section>`);
    document.body.insertAdjacentHTML('beforeend', '<div id="escModal" class="modal" hidden role="dialog" aria-modal="true" aria-label="Todos os elementos"></div>');
    const clicar = e => {
      const b = e.target.closest('button'); if (!b) return; som('desbloquear');
      if (b.dataset.s) TP.App.adicionar(b.dataset.s, 1); else if (b.dataset.ideia) TP.App.carregarReceita(TP.SUB[b.dataset.ideia].comp);
      else if (b.dataset.todos !== undefined) { $('escModal').innerHTML = `<div class="modal-caixa lab-janela"><button type="button" class="fechar" data-acao="fecharModal" aria-label="Fechar">✕</button><h2>Todos os elementos</h2><p class="modal-sub">Cada toque coloca 1 na câmara. Deslize para os lados.</p><div class="mini-tabela">${TP.ELEMENTOS.map(x => `<button type="button" class="lab-el" data-s="${x.s}" style="grid-column:${x.col};grid-row:${x.lin};--c:${TP.FAMILIAS[x.fam].cor}" aria-label="${esc(x.nome)}">${x.s}<small>${x.z}</small></button>`).join('')}</div><p class="jan-msg" id="escMsg" aria-live="polite"></p></div>`; $('escModal').hidden = false; TP.App.recontar(); }
    };
    $('criarEscolha').addEventListener('click', clicar); $('escModal').addEventListener('click', clicar);
  }

  /* ---------------- aba Mais ---------------- */
  function montarMais() {
    const c = (ic, t, d, at) => `<button type="button" class="mais-item" ${at}><i aria-hidden="true">${ic}</i><b>${t}</b><small>${d}</small></button>`;
    $('lab').insertAdjacentHTML('beforebegin', `<section id="mais" class="mais" aria-label="Aprender e ajustes"><h2>Aprender brincando</h2><div class="mais-lista">
      ${c('🎯', 'Caça ao Elemento', 'Jogo: leia a pista e ache o elemento', 'data-acao="jogo"')}${c('🔬', 'Monte um átomo', 'Junte prótons, nêutrons e elétrons', 'data-acao="atomo"')}
      ${c('🧭', 'Experimentos guiados', 'Nos tubos, passo a passo', 'data-mais="guiados"')}${c('🏆', 'Missões do acelerador', 'Transforme um elemento em outro', 'data-mais="missoes"')}
      ${c('📖', 'Dicionário', 'Palavras difíceis explicadas', 'data-acao="dicionario"')}${c('📓', 'Caderno', 'Tudo o que você já descobriu', 'data-mais="caderno"')}</div>
      <h2>Onde os elementos estão?</h2><div class="dia-chips">${Object.entries(TP.DIA_A_DIA).map(([k, d]) => `<button type="button" data-dia="${k}">${esc(d.nome)}</button>`).join('')}</div>
      <h2>Ajustes</h2><div class="mais-lista">${c('🔊', '<span id="maisSom"></span>', 'Toque para mudar', 'data-mais="som"')}${c('✨', '<span id="maisQual"></span>', 'Leve gasta menos bateria', 'data-mais="qualidade"')}
      ${c('👋', 'Tour guiado', 'Conheça cada parte do app', 'data-acao="tour"')}${c('❓', 'Ajuda', 'Como usar', 'data-mais="ajuda"')}</div>
      <p class="marca-nota">${esc(TP.MARCA.aviso)}</p></section>`);
    $('mais').addEventListener('click', e => {
      const b = e.target.closest('[data-mais]'); if (!b) return; const k = b.dataset.mais;
      if (k === 'guiados') { A.ir('tubos'); const x = document.querySelector('#labAssist [data-l=experimentos]'); if (x) x.click(); }
      else if (k === 'missoes') A.ir('acelerar'); else $({caderno: 'btCaderno', som: 'btSom', qualidade: 'btQualidade', ajuda: 'btAjuda'}[k]).click();
      rotulosMais();
    });
  }
  function rotulosMais() { $('maisSom').textContent = $('btSom').textContent; $('maisQual').textContent = $('btQualidade').textContent; }

  /* ---------------- montagem ---------------- */
  A.iniciar = function () {
    document.querySelector('.marca > div').insertAdjacentHTML('beforeend', '<strong id="telaNome" class="tela-nome"></strong>');
    document.body.insertAdjacentHTML('beforeend', `<nav class="nav-cel" aria-label="Partes do programa">${TELAS.map(([k, i, n]) => `<button type="button" data-tela="${k}"><i aria-hidden="true">${i}</i>${n}${k === 'criar' ? '<span id="navConta" class="nav-conta" hidden></span>' : ''}</button>`).join('')}</nav>`);
    document.querySelector('.acoes').insertAdjacentHTML('afterbegin', '<button type="button" id="btTermo" class="bt-termo" aria-expanded="false"></button>');
    document.querySelector('.busca').insertAdjacentHTML('afterend', '<button type="button" id="btGrade" class="so-cel"></button><button type="button" id="btOpcoes" class="so-cel" aria-label="Cores e formatos">🎨</button>');
    grande = ler('tp3d.grande', innerWidth < 600);
    montarGrade(); montarCriar(); montarMais(); acompanhar();
    document.querySelector('.nav-cel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; som('desbloquear'); som('vidro', 1.1); if (TP.Explica.jogando() && b.dataset.tela !== 'tabela') TP.Explica.esc(); A.ir(b.dataset.tela); });
    $('btGrade').addEventListener('click', () => { grande = !grande; gravar('tp3d.grande', grande); som('vidro'); aplicar(); });
    $('btOpcoes').addEventListener('click', () => document.body.classList.toggle('ver-opcoes'));
    $('btTermo').addEventListener('click', () => { const v = document.body.classList.toggle('ver-termo'); $('btTermo').setAttribute('aria-expanded', v); });
    const termo = () => { $('btTermo').textContent = '🌡️ ' + ($('tempValor').textContent.split('·')[1] || '').trim(); }; new MutationObserver(termo).observe($('tempValor'), {childList: true, characterData: true, subtree: true}); termo();
    // tocar fora fecha a temperatura e as opções
    document.addEventListener('pointerdown', e => { const b = document.body; if (b.classList.contains('ver-termo') && !e.target.closest('.termo,#btTermo')) b.classList.remove('ver-termo'); if (b.classList.contains('ver-opcoes') && !e.target.closest('.ferramentas')) b.classList.remove('ver-opcoes'); });
    // assistente dos tubos: um toque mostra o texto inteiro
    document.addEventListener('click', e => { const a = e.target.closest('#labAssist'); if (a && A.movel() && !e.target.closest('button')) a.classList.toggle('aberto'); });
    // o jogo e o "dia a dia" ocupam o alto da tela: a tabela grande desce para caber
    const ocupa = new ResizeObserver(() => { const h = Math.max($('jogo').offsetHeight, $('diaBanner').offsetHeight); $('palco').style.setProperty('--ocupa', h + 'px'); document.body.classList.toggle('com-faixa', h > 0); }); ocupa.observe($('jogo')); ocupa.observe($('diaBanner'));
    mq.addEventListener('change', () => { if (!A.movel()) document.body.classList.remove('ver-termo', 'ver-opcoes'); aplicar(); TP.Tabela.reenquadrar(); });
    aplicar();
  };
})();
