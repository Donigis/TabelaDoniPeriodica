/* =====================================================================
   APRENDER BRINCANDO — recursos para leigos e crianças
   · ficha "Explicando fácil" com leitura em voz alta
   · botões "?" com o significado de cada palavra difícil + Dicionário
   · "Onde está no dia a dia?" (corpo, ar, cozinha, celular...)
   · jogo "Caça ao Elemento" (3 níveis)
   · "Monte um átomo" (prótons, nêutrons e elétrons)
   · tour guiado e frases que explicam a temperatura
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const E = TP.Explica = {};
  // se dados-criancas.js não carregar, o programa continua funcionando (só sem os textos simples)
  TP.KIDS = TP.KIDS || {}; TP.PISTAS = TP.PISTAS || {}; TP.GLOSSARIO = TP.GLOSSARIO || []; TP.DIA_A_DIA = TP.DIA_A_DIA || {}; TP.PERIGO = TP.PERIGO || [];
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ler = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const sortear = a => a[Math.floor(Math.random() * a.length)];
  const GLOS = new Map(TP.GLOSSARIO);
  const som = (f, ...a) => { try { TP.Som[f] && TP.Som[f](...a); } catch (e) {} };

  /* ---------------- leitura em voz alta ---------------- */
  let vozPt = null;
  const temVoz = 'speechSynthesis' in window;
  function escolherVoz() { const vs = speechSynthesis.getVoices(); vozPt = vs.find(v => /pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null; }
  if (temVoz) { escolherVoz(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', escolherVoz); }
  E.falar = function (txt, botao) {
    if (!temVoz) { aviso('Seu navegador não tem leitura em voz alta.'); return; }
    const jaFalando = botao && botao.classList.contains('falando');
    speechSynthesis.cancel();
    document.querySelectorAll('.falando').forEach(b => b.classList.remove('falando'));
    if (jaFalando) return;
    const u = new SpeechSynthesisUtterance(txt.replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)));
    u.lang = 'pt-BR'; if (vozPt) u.voice = vozPt; u.rate = .95; u.pitch = 1.05;
    if (botao) { botao.classList.add('falando'); u.onend = u.onerror = () => botao.classList.remove('falando'); }
    speechSynthesis.speak(u);
  };
  E.calar = function () { if (temVoz) speechSynthesis.cancel(); document.querySelectorAll('.falando').forEach(b => b.classList.remove('falando')); };
  const btVoz = (txt, rotulo = 'Ouvir') => `<button type="button" class="kid-voz" data-falar="${esc(txt)}" title="Ler em voz alta">${rotulo}</button>`;

  let tAviso;
  function aviso(txt) { const a = $('aviso'); if (!a) return; a.textContent = txt; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 3400); }

  /* ---------------- ficha "Explicando fácil" ---------------- */
  const ESTADO_FACIL = {
    solido: 'sólido (duro, tem forma própria)', liquido: 'líquido (escorre, como a água)',
    gas: 'gás (se espalha pelo ar)', desconhecido: 'um mistério: ninguém conseguiu juntar átomos suficientes para ver'
  };
  E.kid = el => { const k = TP.KIDS[el.s]; return k ? {txt: k[0], onde: k[1], perigo: k[2]} : null; };
  E.htmlCrianca = function (el) {
    const k = E.kid(el); if (!k) return '';
    const p = TP.PERIGO[k.perigo], est = TP.estadoEm(el, 298.15), fam = TP.FAMILIAS[el.fam];
    const fala = `${el.nome}. ${k.txt} Onde encontrar: ${k.onde}. Na temperatura da sala, ele é ${ESTADO_FACIL[est]}. Segurança: ${p.nome}. ${p.txt}`;
    return `<section class="kid" aria-label="Explicação simples">
      <header><h3>Explicando fácil</h3>${btVoz(fala, 'Ouvir')}</header>
      <p class="kid-txt">${esc(k.txt)}</p>
      <ul class="kid-fatos">
        <li><b>Onde encontrar</b><span>${esc(k.onde)}</span></li>
        <li><b>Na temperatura da sala</b><span>${esc(ESTADO_FACIL[est])}</span></li>
        <li><b>Família <button type="button" class="glos" data-glos="Família" aria-label="O que é família?">?</button></b><span><i style="--c:${fam.cor}"></i>${esc(fam.nome)}</span></li>
        <li><b>Dentro do átomo <button type="button" class="glos" data-glos="Átomo" aria-label="O que é átomo?">?</button></b><span>${el.z} ${el.z === 1 ? 'próton' : 'prótons'} no centro e ${el.z} ${el.z === 1 ? 'elétron' : 'elétrons'} girando em volta</span></li>
      </ul>
      <div class="kid-perigo" style="--c:${p.cor}"><b>${esc(p.nome)}</b><span>${esc(p.txt)}</span></div>
    </section>`;
  };
  E.ondeCurto = el => { const k = E.kid(el); return k ? k.onde : ''; };

  /* ---------------- "?" nas palavras difíceis ---------------- */
  const MAPA_DT = [[/^Número atômico/, 'Número atômico'], [/^Massa atômica/, 'Massa atômica'], [/^Período/, 'Período'], [/^Estado a/, 'Estado físico'],
    [/^Ponto de fusão/, 'Ponto de fusão'], [/^Ponto de ebulição/, 'Ponto de ebulição'], [/^Configuração/, 'Configuração eletrônica'], [/^Camadas/, 'Camadas'],
    [/^Prótons/, 'Próton'], [/^Bloco/, 'Bloco'], [/^Elétrons (de valência|na última)/, 'Elétrons de valência'], [/^Eletronegatividade/, 'Eletronegatividade'],
    [/^Densidade/, 'Densidade'], [/^Raio atômico/, 'Raio atômico'], [/energia de ionização/i, 'Energia de ionização'], [/^Estados de oxidação/, 'Estados de oxidação'],
    [/^Abundância/, 'Abundância'], [/^Descob/, 'Descoberta']];
  E.decorarFicha = function (raiz) {
    raiz.querySelectorAll('.ficha dt').forEach(dt => {
      if (dt.querySelector('.glos')) return;
      const m = MAPA_DT.find(([re]) => re.test(dt.textContent)); if (!m) return;
      dt.insertAdjacentHTML('beforeend', ` <button type="button" class="glos" data-glos="${m[1]}" aria-label="O que é ${m[1]}?">?</button>`);
    });
    const h = raiz.querySelector('.espectro h3');
    if (h && !h.querySelector('.glos')) h.insertAdjacentHTML('beforeend', ' <button type="button" class="glos" data-glos="Espectro" aria-label="O que é espectro?">?</button>');
  };
  function mostrarGlos(btn) {
    const termo = btn.dataset.glos, txt = GLOS.get(termo); if (!txt) return;
    const pop = $('glosPop');
    pop.innerHTML = `<b>${esc(termo)}</b><p>${esc(txt)}</p>${btVoz(termo + '. ' + txt)}`;
    pop.hidden = false;
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const x = Math.min(innerWidth - w - 10, Math.max(10, r.left - 24));
    let y = r.bottom + 8; if (y + h > innerHeight - 10) y = Math.max(10, r.top - h - 8);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }

  /* ---------------- temperatura explicada ---------------- */
  const FRASES = [[1, 'Zero absoluto: o frio máximo possível. Nada no universo fica mais frio!'], [90, 'Mais frio que qualquer lugar da Terra: até o ar vira líquido ou gelo.'],
    [184, 'Mais frio que o lugar mais gelado do Polo Sul.'], [273.15, 'Frio de congelar: abaixo de 0 °C a água vira gelo.'], [313.15, 'Temperatura de um dia comum, como a da sua sala.'],
    [373.15, 'Quente, mas a água ainda não ferveu (ela ferve a 100 °C).'], [700, 'Quente como um forno de pizza (ou mais).'], [1100, 'Tão quente que os metais começam a brilhar em vermelho!'],
    [1600, 'Quente como a lava de um vulcão.'], [3000, 'Calor de siderúrgica: o ferro já derreteu.'], [4500, 'Quente como o arco de uma solda elétrica.'], [Infinity, 'Quase tão quente quanto a superfície do Sol!']];
  E.fraseTemperatura = function (T) {
    const f = FRASES.find(([lim]) => T < lim)[1];
    const mud = TP.ELEMENTOS.filter(el => el.z < 104 && TP.estadoEm(el, T) !== TP.estadoEm(el, 298.15));
    const exemplos = mud.filter(el => TP.PISTAS[el.s] || el.z <= 36).slice(0, 3).map(el => `${el.nome} ${{solido: 'congelou', liquido: 'está líquido', gas: 'virou gás'}[TP.estadoEm(el, T)]}`);
    return f + (mud.length ? ` ${mud.length} elemento(s) mudaram de estado${exemplos.length ? ': ' + exemplos.join(', ') : ''}.` : '');
  };

  /* ---------------- no dia a dia ---------------- */
  let diaAtual = null;
  E.dia = function (k) {
    if (jogo) sairJogo();
    if (!k || k === diaAtual) { E.fecharDia(); return; }
    const d = TP.DIA_A_DIA[k]; diaAtual = k;
    TP.App.filtrarLista(d.lista);
    const nomes = d.lista.map(s => TP.EL[s] ? TP.EL[s].nome : s);
    $('diaBanner').innerHTML = `<button type="button" class="fechar" data-acao="fecharDia" aria-label="Fechar">✕</button>
      <h3>${esc(d.nome)}</h3><p>${esc(d.txt)}</p><p class="dia-lista">Acesos na tabela (${d.lista.length}): ${esc(nomes.join(', '))}.</p>${btVoz(d.nome + '. ' + d.txt)}`;
    $('diaBanner').hidden = false;
    document.querySelectorAll('[data-dia]').forEach(b => b.classList.toggle('ativo', b.dataset.dia === k));
    som('vidro', 1.15);
  };
  E.fecharDia = function (semFiltro) {
    if (!diaAtual) return;
    diaAtual = null; $('diaBanner').hidden = true;
    document.querySelectorAll('[data-dia]').forEach(b => b.classList.remove('ativo'));
    if (!semFiltro) TP.App.filtrarLista(null);
  };

  /* =====================================================================
     JOGO "CAÇA AO ELEMENTO"
     ===================================================================== */
  const DIFICEIS = [
    {txt: 'Clique em um gás nobre (os gases "preguiçosos").', ok: e => e.fam === 'nobre', dica: 'Eles ficam todos na última coluna, bem à direita.'},
    {txt: 'Clique em um metal alcalino (eles reagem com a água!).', ok: e => e.fam === 'alcalino', dica: 'Primeira coluna, mas sem o hidrogênio.'},
    {txt: 'Clique em um halogênio.', ok: e => e.fam === 'halogenio', dica: 'Penúltima coluna, à direita: flúor, cloro, bromo...'},
    {txt: 'Clique em um elemento que é líquido a 25 °C.', ok: e => TP.estadoEm(e, 298.15) === 'liquido', dica: 'Só existem dois: um metal prateado e um líquido vermelho-escuro.'},
    {txt: 'Clique em um elemento que é gás a 25 °C.', ok: e => TP.estadoEm(e, 298.15) === 'gas', dica: 'Quase todos ficam no alto, do lado direito (e o primeirão da tabela também).'},
    {txt: 'Clique em um elemento radioativo.', ok: e => e.radioativo, dica: 'Procure o símbolo amarelo de radiação no canto do cubo.'},
    {txt: 'Clique em um elemento da segunda linha (período 2).', ok: e => e.periodo === 2, dica: 'A segunda linha começa no lítio (Li).'},
    {txt: 'Clique em um lantanídeo.', ok: e => e.fam === 'lantanideo', dica: 'Eles ficam na linha separada lá embaixo (a de cima das duas).'},
    {txt: 'Clique em um semimetal.', ok: e => e.fam === 'metaloide', dica: 'Formam uma "escadinha" entre os metais e os não metais.'},
    {txt: 'Clique em um elemento que existe no seu corpo.', ok: e => TP.DIA_A_DIA.corpo.lista.includes(e.s), dica: 'Pense no oxigênio, no carbono, no cálcio dos ossos...'},
    {txt: 'Clique em um metal de transição.', ok: e => e.fam === 'transicao', dica: 'É o bloco grande do meio da tabela.'},
    {txt: 'Clique no elemento que tem 8 prótons.', ok: e => e.z === 8, dica: 'O número de prótons é o número no canto de cima do cubo.'},
    {txt: 'Clique em um metal alcalinoterroso.', ok: e => e.fam === 'alcalinoterroso', dica: 'É a segunda coluna, a partir da esquerda.'},
    {txt: 'Clique em um elemento que você encontra dentro do celular.', ok: e => TP.DIA_A_DIA.celular.lista.includes(e.s), dica: 'Bateria (lítio), chips (silício), fios (cobre)...'}
  ];
  const NIVEIS = {
    facil: {nome: 'Fácil', txt: 'Adivinhe pelas pistas'},
    medio: {nome: 'Médio', txt: 'Ache pelo símbolo ou número'},
    dificil: {nome: 'Difícil', txt: 'Famílias e propriedades'}
  };
  const RODADAS = 10;
  let jogo = null;
  E.jogando = () => !!jogo && !!jogo.q;

  function novaPergunta() {
    const n = jogo.nivel;
    let q;
    if (n === 'facil') {
      let s; do { s = sortear(Object.keys(TP.PISTAS)); } while (jogo.usados.includes(s) && jogo.usados.length < 30);
      jogo.usados.push(s);
      const el = TP.EL[s];
      q = {txt: TP.PISTAS[s], ok: e => e === el, exemplo: el, dica: `Começa com a letra "${el.nome[0]}" e o símbolo é ${el.s}.`};
    } else if (n === 'medio') {
      let el; do { el = sortear(TP.ELEMENTOS.filter(e => e.z <= 86)); } while (jogo.usados.includes(el.s));
      jogo.usados.push(el.s);
      q = Math.random() < .55
        ? {txt: `Encontre o elemento de símbolo "${el.s}".`, ok: e => e === el, exemplo: el, dica: `Ele se chama ${el.nome}.`}
        : {txt: `Encontre o elemento número ${el.z} (o que tem ${el.z} prótons).`, ok: e => e === el, exemplo: el, dica: `Os números crescem da esquerda para a direita, linha por linha. Ele fica no período ${el.periodo}.`};
    } else {
      let d; do { d = sortear(DIFICEIS); } while (jogo.usados.includes(d.txt) && jogo.usados.length < DIFICEIS.length);
      jogo.usados.push(d.txt);
      q = Object.assign({}, d, {exemplo: TP.ELEMENTOS.find(d.ok)});
    }
    jogo.q = q; jogo.tent = 0; jogo.rodada++;
    TP.App.filtrarLista(null);
    desenharJogo();
    if (jogo.lerAuto) E.falar(q.txt);
  }
  function desenharJogo(feedback, tipo) {
    const j = jogo, el = $('jogo');
    if (!j) { el.hidden = true; return; }
    if (!j.nivel) {
      el.innerHTML = `<button type="button" class="fechar" data-acao="sairJogo" aria-label="Sair do jogo">✕</button>
        <h3>Caça ao Elemento</h3><p>Leia a pista e clique no cubo certo da tabela. São ${RODADAS} perguntas. Escolha o nível:</p>
        <div class="jogo-niveis">${Object.entries(NIVEIS).map(([k, v]) => `<button type="button" data-nivel="${k}"><b>${v.nome}</b><small>${v.txt}</small></button>`).join('')}</div>
        <label class="jogo-ler"><input type="checkbox" id="jogoLer" ${j.lerAuto ? 'checked' : ''}> Ler as perguntas em voz alta</label>
        ${ler('tp3d.recorde', null) ? `<p class="jogo-rec">Seu recorde: ${ler('tp3d.recorde', 0)} pontos</p>` : ''}`;
    } else if (j.fim) {
      const rec = ler('tp3d.recorde', 0), novo = j.pontos > rec;
      if (novo) gravar('tp3d.recorde', j.pontos);
      const estrelas = j.pontos >= 85 ? 3 : j.pontos >= 55 ? 2 : j.pontos >= 25 ? 1 : 0;
      el.innerHTML = `<button type="button" class="fechar" data-acao="sairJogo" aria-label="Sair do jogo">✕</button>
        <h3>Fim de jogo!</h3><p class="jogo-estrelas" aria-label="${estrelas} estrelas">${'★'.repeat(estrelas)}${'☆'.repeat(3 - estrelas)}</p>
        <p>Você fez <b>${j.pontos}</b> de ${RODADAS * 10} pontos${novo ? ' — <b class="jogo-novo">novo recorde!</b>' : ` (recorde: ${rec})`}.</p>
        <p class="nota">${estrelas === 3 ? 'Incrível! Você é um(a) cientista de verdade.' : estrelas === 2 ? 'Muito bem! Mais uma rodada e você chega nas 3 estrelas.' : 'Cada jogo você aprende mais. Tente de novo!'}</p>
        <div class="jogo-botoes"><button type="button" data-acao="jogarDeNovo" class="prim">Jogar de novo</button><button type="button" data-nivel="">Trocar nível</button><button type="button" data-acao="sairJogo">Sair</button></div>`;
    } else {
      el.innerHTML = `<button type="button" class="fechar" data-acao="sairJogo" aria-label="Sair do jogo">✕</button>
        <div class="jogo-topo"><span>${NIVEIS[j.nivel].nome} · pergunta ${j.rodada}/${RODADAS}</span><span class="jogo-pts">${j.pontos} pontos</span></div>
        <div class="jogo-barra"><i style="width:${(j.rodada - 1) / RODADAS * 100}%"></i></div>
        <p class="jogo-q">${esc(j.q.txt)}</p>
        ${feedback ? `<p class="jogo-fb ${tipo || ''}">${feedback}</p>` : ''}
        <div class="jogo-botoes">${btVoz(j.q.txt)}<button type="button" data-acao="dica">Dica</button><button type="button" data-acao="pular">Pular</button></div>`;
    }
    el.hidden = false;
  }
  E.abrirJogo = function () {
    E.fecharDia(); fecharMenu();
    TP.App.fecharInspecao(); TP.App.selecionar(null);
    jogo = {nivel: null, lerAuto: ler('tp3d.jogoLer', false)};
    desenharJogo();
  };
  function comecar(nivel) {
    jogo = {nivel, rodada: 0, pontos: 0, usados: [], lerAuto: jogo ? jogo.lerAuto : false};
    novaPergunta();
  }
  function sairJogo() { jogo = null; $('jogo').hidden = true; TP.App.filtrarLista(null); E.calar(); }
  function proxima() {
    if (!jogo) return;
    if (jogo.rodada >= RODADAS) { jogo.fim = true; jogo.q = null; TP.App.filtrarLista(null); desenharJogo(); som('descoberta'); return; }
    novaPergunta();
  }
  /* chamado quando a criança clica num cubo; devolve true se o jogo usou o clique */
  E.aoClicar = function (el) {
    if (!jogo || !jogo.q || jogo.travado) return false;
    const q = jogo.q;
    if (q.ok(el)) {
      const ganho = [10, 7, 4, 2][Math.min(3, jogo.tent)];
      jogo.pontos += ganho; jogo.travado = true;
      TP.App.filtrarLista([el.s]);
      const k = E.kid(el);
      desenharJogo(`<b>Acertou! +${ganho}</b> É o <b>${esc(el.nome)}</b> (${esc(el.s)}). ${k ? esc(k.onde) + '.' : ''}`, 'certo');
      som('descoberta');
      setTimeout(() => { if (jogo) { jogo.travado = false; proxima(); } }, 2300);
    } else {
      jogo.tent++;
      const fam = TP.FAMILIAS[el.fam].nome.toLowerCase();
      som('erro');
      if (jogo.tent >= 3) {
        jogo.travado = true;
        const r = q.exemplo;
        TP.App.filtrarLista(r ? [r.s] : null);
        desenharJogo(`Esse é o ${esc(el.nome)}. ${jogo.nivel === 'dificil' ? 'Um exemplo certo' : 'A resposta certa'} era <b>${r ? esc(r.nome) + ' (' + esc(r.s) + ')' : '—'}</b>, que acendeu na tabela. Vamos para a próxima!`, 'errado');
        setTimeout(() => { if (jogo) { jogo.travado = false; proxima(); } }, 3200);
      } else {
        desenharJogo(`Esse é o <b>${esc(el.nome)}</b> (${esc(fam)}). Tente de novo!${jogo.tent >= 2 && q.dica ? ' <br><b>Dica:</b> ' + esc(q.dica) : ''}`, 'errado');
      }
    }
    return true;
  };

  /* =====================================================================
     MONTE UM ÁTOMO
     ===================================================================== */
  const at = {p: 0, n: 0, e: 0}; // começa vazio: a criança monta do zero
  const DESAFIOS = [
    {nome: 'Hidrogênio (o mais simples)', ok: () => at.p === 1 && at.e === 1 && at.n === 0},
    {nome: 'Hélio neutro', ok: () => at.p === 2 && at.n === 2 && at.e === 2},
    {nome: 'Carbono-12', ok: () => at.p === 6 && at.n === 6 && at.e === 6},
    {nome: 'Oxigênio-16', ok: () => at.p === 8 && at.n === 8 && at.e === 8},
    {nome: 'Íon sódio Na⁺ (11 p, 12 n, 10 e)', ok: () => at.p === 11 && at.n === 12 && at.e === 10},
    {nome: 'Íon cloreto Cl⁻ (17 p, 18 n, 18 e)', ok: () => at.p === 17 && at.n === 18 && at.e === 18}
  ];
  let feitos = new Set(ler('tp3d.desafiosAtomo', []));
  let animAtomo = null;
  E.abrirAtomo = function () {
    fecharMenu();
    $('atomo').hidden = false;
    atualizarAtomo();
    if (!animAtomo) { const f = t => { if ($('atomo').hidden) { animAtomo = null; return; } desenharAtomo(t / 1000); animAtomo = requestAnimationFrame(f); }; animAtomo = requestAnimationFrame(f); }
  };
  function camadasDe(e) {
    if (e <= 0) return [];
    if (e <= 118) return TP.ELEMENTOS[e - 1].camadas.slice();
    return [2, 8, 18, 32, 32, 18, 8 + (e - 118)];
  }
  function atualizarAtomo() {
    ['p', 'n', 'e'].forEach(k => { $('at_' + k).textContent = at[k]; });
    const info = $('atomoInfo');
    if (!at.p) {
      info.innerHTML = `<div class="at-nome vazio">?</div><p>Sem prótons não existe elemento! <b>Adicione pelo menos 1 próton</b> (a bolinha vermelha).</p>`;
      return;
    }
    const el = TP.ELEMENTOS[at.p - 1], q = at.p - at.e, A = at.p + at.n;
    const carga = q === 0 ? 'Átomo neutro: tem o mesmo número de prótons (+) e de elétrons (−), então as cargas se anulam.'
      : q > 0 ? `Íon positivo (carga +${q}): ele perdeu ${q} elétron${q > 1 ? 's' : ''}, então sobrou mais carga positiva.`
      : `Íon negativo (carga ${q}): ele ganhou ${-q} elétron${q < -1 ? 's' : ''} a mais.`;
    // estabilidade de verdade, pela tabela NUBASE2020 (js/dados-nucleos.js)
    const M = TP.Acel, nu = M.nuc(at.p, A), comum = M.comum(at.p), nc = comum.a - at.p, natural = comum.pct > 0;
    const dica = A === comum.a ? '' : ` A forma ${natural ? 'mais comum' : 'que dura mais'} tem ${nc} nêutron${nc === 1 ? '' : 's'}.`;
    let estab, cls;
    if (!nu || !nu.visto) { estab = `Esse núcleo não se segura: tem nêutrons ${at.n > nc ? 'demais' : 'de menos'}, e ninguém nunca viu um assim.${dica}`; cls = 'instavel'; }
    else if (nu.t === Infinity) { estab = A === comum.a ? 'Estável! É exatamente a forma mais comum desse elemento na natureza.' : `Estável! É um isótopo (um "irmão" com outro peso)${nu.pct ? `, só que mais raro: ${nu.pct.toLocaleString('pt-BR', {maximumSignificantDigits: 3})}% dos átomos de ${el.nome.toLowerCase()} são assim` : ''}.`; cls = 'estavel'; }
    else if (M.duravel(nu)) { estab = `Radioativo, mas se desfaz muito devagar: metade some em ${M.fmtT(nu.t)}.${dica}`; cls = 'medio'; }
    else { estab = `Radioativo: ${nu.t ? `metade desses átomos se desfaz em ${M.fmtT(nu.t)}` : 'se desfaz num instante'}.${dica}`; cls = nu.t > 3e7 ? 'medio' : 'instavel'; }
    const k = E.kid(el);
    const sup = q === 0 ? '' : (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
    info.innerHTML = `<div class="at-nome" style="--c:${TP.FAMILIAS[el.fam].cor}"><b>${esc(el.s)}<sup>${sup}</sup></b><span>Você montou: <strong>${esc(el.nome)}-${A}</strong></span></div>
      <ul class="at-lista"><li><b>Elemento</b>${at.p} próton${at.p > 1 ? 's' : ''} → sempre ${esc(el.nome)}. Mude os prótons e ele vira outro elemento!</li>
      <li><b>Carga</b>${carga}</li><li><b>Massa</b>${A} (${at.p} prótons + ${at.n} nêutrons). Os elétrons quase não pesam.</li>
      <li class="${cls}"><b>Núcleo</b>${estab}</li></ul>
      ${k ? `<p class="at-fato">${esc(k.txt)}</p>` : ''}
      <div class="jogo-botoes">${btVoz(`Você montou ${el.nome} ${A}. ${carga} ${estab}`)}<button type="button" data-acao="verNaTabela" data-z="${el.z}">Ver na tabela</button></div>`;
    let novo = false;
    DESAFIOS.forEach((d, i) => { if (!feitos.has(i) && d.ok()) { feitos.add(i); novo = true; } });
    if (novo) { gravar('tp3d.desafiosAtomo', [...feitos]); som('descoberta'); aviso('Desafio do átomo concluído!'); }
    $('atomoDesafios').innerHTML = DESAFIOS.map((d, i) => `<li class="${feitos.has(i) ? 'feito' : ''}">${feitos.has(i) ? '✔' : '○'} ${esc(d.nome)}</li>`).join('');
  }
  function mudarAtomo(k, d) {
    const max = {p: 118, n: 180, e: 120}[k];
    at[k] = Math.max(0, Math.min(max, at[k] + d));
    som(d > 0 ? 'encaixe' : 'remover');
    atualizarAtomo();
  }
  function desenharAtomo(t) {
    const cv = $('atomoCanvas'); if (!cv) return;
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
    x.clearRect(0, 0, W, H);
    const cam = camadasDe(at.e), nC = Math.max(cam.length, 1);
    const rMax = W / 2 - 18, rNuc = Math.min(70, 9 + 4.2 * Math.sqrt(at.p + at.n));
    // camadas
    cam.forEach((qtd, i) => {
      const r = rNuc + 22 + (rMax - rNuc - 22) * (i + 1) / nC;
      x.strokeStyle = 'rgba(94,200,255,.28)'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
      for (let k = 0; k < qtd; k++) {
        const a = k / qtd * Math.PI * 2 + t * (.9 / (1 + i * .5)) * (i % 2 ? -1 : 1);
        const ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
        const g = x.createRadialGradient(ex, ey, 0, ex, ey, 9); g.addColorStop(0, 'rgba(160,240,255,1)'); g.addColorStop(.4, 'rgba(80,200,255,.9)'); g.addColorStop(1, 'rgba(80,200,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(ex, ey, 9, 0, 7); x.fill();
      }
    });
    // núcleo (prótons e nêutrons misturados)
    const tot = at.p + at.n, R = TP.V.seeded(7), tipos = [];
    for (let i = 0; i < at.p; i++) tipos.push(1);
    for (let i = 0; i < at.n; i++) tipos.push(0);
    tipos.sort(() => R() - .5);
    const rb = tot > 120 ? 4.2 : tot > 40 ? 5.5 : 8;
    const halo = x.createRadialGradient(cx, cy, 0, cx, cy, rNuc + 18);
    halo.addColorStop(0, 'rgba(255,120,90,.25)'); halo.addColorStop(1, 'rgba(255,120,90,0)');
    x.fillStyle = halo; x.beginPath(); x.arc(cx, cy, rNuc + 18, 0, 7); x.fill();
    tipos.forEach((tp, i) => {
      const rr = (rNuc - rb) * Math.sqrt((i + .5) / Math.max(1, tot)), a = i * 2.39996 + t * .2;
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      const g = x.createRadialGradient(px - rb * .35, py - rb * .35, 0, px, py, rb);
      if (tp) { g.addColorStop(0, '#ffb0a0'); g.addColorStop(1, '#e0362a'); } else { g.addColorStop(0, '#e6f0fa'); g.addColorStop(1, '#7d93a8'); }
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rb, 0, 7); x.fill();
    });
  }

  /* =====================================================================
     DICIONÁRIO
     ===================================================================== */
  E.abrirDicionario = function (filtro) {
    fecharMenu();
    $('dicionario').hidden = false;
    const campo = $('dicBusca'); campo.value = filtro || ''; listarDic(); campo.focus();
  };
  function listarDic() {
    const q = $('dicBusca').value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const itens = TP.GLOSSARIO.filter(([t, d]) => !q || (t + ' ' + d).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q));
    $('dicLista').innerHTML = itens.map(([t, d]) => `<li><div><b>${esc(t)}</b><p>${esc(d)}</p></div>${btVoz(t + '. ' + d)}</li>`).join('') || '<li class="vazio">Nenhuma palavra encontrada.</li>';
  }

  /* =====================================================================
     TOUR GUIADO
     ===================================================================== */
  const PASSOS = [
    {alvo: null, t: 'Bem-vindo ao laboratório!', d: 'Esta é a Tabela Periódica: o "cardápio" com os 118 ingredientes que formam TUDO o que existe — você, a água, o ar, as estrelas. Cada cubo é um elemento.'},
    {alvo: '#cena', t: 'Cada cubo mostra o elemento de verdade', d: 'Dentro dos cubos estão as amostras reais: metais brilhantes, cristais, líquidos e gases acesos. Passe o mouse para ler e dê dois cliques para abrir a ficha com explicação fácil.',
      cel: {alvo: '#btGrade', t: 'Toque em um elemento', d: 'Aparecem os botões: ver a ficha com explicação fácil, usar na câmara, no tubo ou no acelerador. Este botão troca entre a tabela grande e os cubos em 3D, com as amostras de verdade.'}},
    {alvo: '#filtros', t: 'As famílias', d: 'Cada cor é uma família de elementos parecidos. Clique numa família para acendê-la na tabela.', cel: {d: 'Cada cor é uma família de elementos parecidos. Toque numa família para acendê-la. Deslize para o lado para ver todas.'}},
    {alvo: '.termo', t: 'Esquente e esfrie tudo!', d: 'Arraste a temperatura e veja os elementos derreterem, ferverem ou congelarem de verdade. Os botões levam para temperaturas famosas, como a lava ou o Sol.', cel: {alvo: '#btTermo', d: 'Toque no termômetro e veja os elementos derreterem, ferverem ou congelarem. Tem até a temperatura da lava e do Sol.'}},
    {alvo: '#busca', t: 'Procure qualquer elemento', d: 'Digite o nome (ex.: ouro) e o programa leva você até ele.'},
    {alvo: '#reator', t: 'A Câmara de Síntese', d: 'Aqui você junta elementos para criar substâncias. Por exemplo: 2 hidrogênios + 1 oxigênio = água! Arraste um cubo até aqui ou clique nele e use +1.', cel: {tela: 'criar', alvo: '.nav-cel [data-tela=criar]', t: 'Aba Criar', d: 'Aqui você junta elementos para criar substâncias. Toque em H duas vezes, em O uma vez e depois em Sintetizar: água!'}},
    {alvo: '#irLab', t: 'O Modo Laboratório', d: 'Uma bancada com 4 tubos de ensaio. Dá para esquentar, congelar, apertar, dar faísca e ligar a eletricidade. Um assistente conta o que falta para a reação acontecer.', cel: {alvo: '.nav-cel [data-tela=tubos]', t: 'Aba Tubos'}},
    {alvo: '#irAcel', t: 'O Acelerador de Partículas', d: 'Aqui um elemento vira outro de verdade! Dispare partículas em um átomo, transforme chumbo em ouro e crie os elementos mais pesados da tabela. Comece pelas missões.', cel: {alvo: '.nav-cel [data-tela=acelerar]', t: 'Aba Acelerar'}},
    {alvo: '#btAprender', t: 'Aprender brincando', d: 'Aqui tem o jogo Caça ao Elemento, o Monte um Átomo, o Dicionário de palavras difíceis e onde os elementos estão no seu dia a dia. Divirta-se!', cel: {alvo: '.nav-cel [data-tela=mais]', t: 'Aba Mais', d: 'Aqui ficam o jogo Caça ao Elemento, o Monte um Átomo, o Dicionário, os ajustes e a ajuda. Divirta-se!'}}
  ];
  let passo = 0;
  E.tour = function () { fecharMenu(); $('ajuda').hidden = true; passo = 0; $('tour').hidden = false; mostrarPasso(); };
  function mostrarPasso() {
    const cel = TP.Abas && TP.Abas.movel(), p = cel ? Object.assign({}, PASSOS[passo], PASSOS[passo].cel) : PASSOS[passo], luz = $('tourLuz'), caixa = $('tourCaixa');
    if (cel) TP.Abas.ir(p.tela || 'tabela');
    const alvo = p.alvo && document.querySelector(p.alvo);
    caixa.innerHTML = `<p class="tour-n">${passo + 1} de ${PASSOS.length}</p><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p>
      <div class="jogo-botoes">${btVoz(p.t + '. ' + p.d)}${passo ? '<button type="button" data-acao="tourVolta">Voltar</button>' : ''}
      <button type="button" class="prim" data-acao="tourVai">${passo === PASSOS.length - 1 ? 'Começar!' : 'Próximo'}</button>
      <button type="button" data-acao="tourFim">Pular tour</button></div>`;
    const W = innerWidth, H = innerHeight;
    let r = alvo && alvo.getBoundingClientRect();
    if (r && (r.width < 4 || r.height < 4)) r = null;
    if (!r) { luz.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`; caixa.style.left = Math.max(10, (W - caixa.offsetWidth) / 2) + 'px'; caixa.style.top = Math.max(10, (H - caixa.offsetHeight) / 2) + 'px'; return; }
    const m = 6;
    luz.style.cssText = `left:${r.left - m}px;top:${r.top - m}px;width:${r.width + m * 2}px;height:${r.height + m * 2}px`;
    const cw = caixa.offsetWidth, ch = caixa.offsetHeight;
    let x = Math.min(W - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2)), y;
    if (r.bottom + ch + 18 < H) y = r.bottom + 14;
    else if (r.top - ch - 18 > 0) y = r.top - ch - 14;
    else { y = Math.max(12, Math.min(H - ch - 12, r.top + r.height / 2 - ch / 2)); x = r.left > W / 2 ? Math.max(12, r.left - cw - 16) : Math.min(W - cw - 12, r.right + 16); }
    caixa.style.left = x + 'px'; caixa.style.top = y + 'px';
  }
  function fimTour() { $('tour').hidden = true; gravar('tp3d.tourVisto', true); E.calar(); }

  /* ---------------- menu Aprender ---------------- */
  function fecharMenu() { const m = $('aprenderMenu'); if (m) m.hidden = true; const b = $('btAprender'); if (b) b.setAttribute('aria-expanded', 'false'); }
  function abrirMenu() {
    const m = $('aprenderMenu'), b = $('btAprender');
    if (!m.hidden) { fecharMenu(); return; }
    const r = b.getBoundingClientRect();
    m.hidden = false;
    m.style.top = (r.bottom + 8) + 'px';
    m.style.left = Math.max(10, Math.min(innerWidth - m.offsetWidth - 10, r.right - m.offsetWidth)) + 'px';
    b.setAttribute('aria-expanded', 'true');
  }

  /* ---------------- montagem da interface ---------------- */
  E.iniciar = function () {
    const dias = Object.entries(TP.DIA_A_DIA).map(([k, d]) => `<button type="button" data-dia="${k}">${esc(d.nome)}</button>`).join('');
    document.body.insertAdjacentHTML('beforeend', `
      <div id="aprenderMenu" class="aprender-menu" hidden role="menu" aria-label="Aprender brincando">
        <button type="button" class="card" data-acao="jogo" role="menuitem"><b>Caça ao Elemento</b><small>Jogo: leia a pista e ache o elemento na tabela</small></button>
        <button type="button" class="card" data-acao="atomo" role="menuitem"><b>Monte um átomo</b><small>Junte prótons, nêutrons e elétrons</small></button>
        <button type="button" class="card" data-acao="dicionario" role="menuitem"><b>Dicionário</b><small>Palavras difíceis explicadas de um jeito fácil</small></button>
        <button type="button" class="card" data-acao="tour" role="menuitem"><b>Tour guiado</b><small>Aprenda a usar o programa, passo a passo</small></button>
        <p class="menu-tit">Onde os elementos estão no dia a dia?</p>
        <div class="dia-chips">${dias}</div>
      </div>
      <div id="glosPop" class="glos-pop" hidden role="tooltip"></div>
      <div id="atomo" class="modal" hidden role="dialog" aria-modal="true" aria-labelledby="atomoTit">
        <div class="modal-caixa atomo-caixa">
          <button type="button" class="fechar" data-acao="fecharModal" aria-label="Fechar">✕</button>
          <h2 id="atomoTit">Monte um átomo</h2>
          <p class="modal-sub">O <b style="color:#ff6b5e">próton</b> decide qual é o elemento, o <b style="color:#b8c8d8">nêutron</b> dá peso ao núcleo e o <b style="color:#5ec8ff">elétron</b> gira em volta. Use os botões e veja o que acontece!</p>
          <div class="atomo-grade">
            <div class="atomo-vis"><canvas id="atomoCanvas" width="460" height="460" aria-label="Desenho do átomo montado"></canvas></div>
            <div class="atomo-lado">
              ${[['p', 'Prótons', '+'], ['n', 'Nêutrons', '0'], ['e', 'Elétrons', '−']].map(([k, n, c]) => `<div class="contador c-${k}"><span class="bola">${c}</span><b>${n}</b>
                <button type="button" data-at="${k}" data-d="-10" aria-label="Tirar 10 ${n}">−10</button><button type="button" data-at="${k}" data-d="-1" aria-label="Tirar 1 ${n}">−</button>
                <output id="at_${k}">0</output><button type="button" data-at="${k}" data-d="1" aria-label="Pôr 1 ${n}">+</button><button type="button" data-at="${k}" data-d="10" aria-label="Pôr 10 ${n}">+10</button></div>`).join('')}
              <div id="atomoInfo" class="atomo-info" aria-live="polite"></div>
              <h4>Desafios</h4><ul id="atomoDesafios" class="atomo-desafios"></ul>
            </div>
          </div>
        </div>
      </div>
      <div id="dicionario" class="modal" hidden role="dialog" aria-modal="true" aria-labelledby="dicTit">
        <div class="modal-caixa dic-caixa">
          <button type="button" class="fechar" data-acao="fecharModal" aria-label="Fechar">✕</button>
          <h2 id="dicTit">Dicionário da Química</h2>
          <p class="modal-sub">As palavras difíceis do programa, explicadas para qualquer pessoa entender.</p>
          <input id="dicBusca" type="search" placeholder="Procurar palavra… (ex.: átomo)" autocomplete="off" aria-label="Procurar palavra">
          <ul id="dicLista" class="dic-lista"></ul>
        </div>
      </div>
      <div id="tour" class="tour" hidden><div id="tourLuz" class="tour-luz"></div><div id="tourCaixa" class="tour-caixa" role="dialog" aria-live="polite"></div></div>`);
    const palco = $('palco');
    palco.insertAdjacentHTML('beforeend', '<section id="jogo" class="jogo" hidden aria-live="polite"></section><section id="diaBanner" class="dia-banner" hidden aria-live="polite"></section>');

    $('btAprender').addEventListener('click', e => { e.stopPropagation(); abrirMenu(); });
    $('dicBusca').addEventListener('input', listarDic);

    // um único ouvinte para todos os botões deste módulo
    document.addEventListener('click', e => {
      const b = e.target.closest('button,[data-glos]');
      const pop = $('glosPop');
      if (!pop.hidden && !e.target.closest('#glosPop') && !(b && b.dataset.glos)) pop.hidden = true;
      if (!$('aprenderMenu').hidden && !e.target.closest('#aprenderMenu') && !e.target.closest('#btAprender')) fecharMenu();
      if (!b) { if (e.target.classList && e.target.classList.contains('modal')) e.target.hidden = true; return; }
      if (b.dataset.glos) { e.stopPropagation(); mostrarGlos(b); return; }
      if (b.dataset.falar) { E.falar(b.dataset.falar, b); return; }
      if (b.dataset.dia) { fecharMenu(); E.dia(b.dataset.dia); return; }
      if (b.dataset.nivel !== undefined) { if (b.dataset.nivel) comecar(b.dataset.nivel); else { jogo.nivel = null; jogo.fim = false; desenharJogo(); } return; }
      if (b.dataset.at) { mudarAtomo(b.dataset.at, +b.dataset.d); return; }
      const a = b.dataset.acao; if (!a) return;
      if (['jogo', 'atomo', 'dicionario', 'tour'].includes(a)) $('ajuda').hidden = true;
      if (a === 'jogo') E.abrirJogo();
      else if (a === 'atomo') E.abrirAtomo();
      else if (a === 'dicionario') E.abrirDicionario();
      else if (a === 'tour') E.tour();
      else if (a === 'fecharDia') E.fecharDia();
      else if (a === 'sairJogo') sairJogo();
      else if (a === 'jogarDeNovo') comecar(jogo.nivel);
      else if (a === 'pular') { if (jogo && !jogo.travado) proxima(); }
      else if (a === 'dica') { if (jogo && jogo.q) { jogo.tent = Math.max(jogo.tent, 1); desenharJogo(`<b>Dica:</b> ${esc(jogo.q.dica || 'Olhe com calma as cores das famílias.')}`, ''); } }
      else if (a === 'fecharModal') { b.closest('.modal').hidden = true; E.calar(); }
      else if (a === 'verNaTabela') { $('atomo').hidden = true; const el = TP.ELEMENTOS[b.dataset.z - 1]; TP.App.selecionar(el); TP.App.inspecionar(el); }
      else if (a === 'tourVai') { if (passo >= PASSOS.length - 1) fimTour(); else { passo++; mostrarPasso(); } }
      else if (a === 'tourVolta') { passo = Math.max(0, passo - 1); mostrarPasso(); }
      else if (a === 'tourFim') fimTour();
    });
    document.addEventListener('change', e => { if (e.target.id === 'jogoLer') { jogo.lerAuto = e.target.checked; gravar('tp3d.jogoLer', jogo.lerAuto); } });
    window.addEventListener('resize', () => { if (!$('tour').hidden) mostrarPasso(); });
  };
  /* Esc: fecha o que estiver aberto deste módulo; devolve true se fechou algo */
  E.esc = function () {
    if (!$('tour').hidden) { fimTour(); return true; }
    if (!$('glosPop').hidden) { $('glosPop').hidden = true; return true; }
    if (!$('aprenderMenu').hidden) { fecharMenu(); return true; }
    for (const id of ['atomo', 'dicionario']) if (!$(id).hidden) { $(id).hidden = true; E.calar(); return true; }
    if (jogo) { sairJogo(); return true; }
    if (diaAtual) { E.fecharDia(); return true; }
    return false;
  };
  E.primeiraVisita = () => !ler('tp3d.tourVisto', false);
})();
