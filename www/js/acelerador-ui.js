/* =====================================================================
   TELA DO ACELERADOR DE PARTÍCULAS
   A física e as contas vêm de js/acelerador.js; as missões, de js/dados-acelerador.js.
   A animação é um desenho simples (canvas 2D): não gasta um contexto 3D a mais.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const U = TP.AcelUI = {}, D = TP.ACEL, M = TP.Acel;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ler = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const som = (f, ...a) => { try { if (TP.Som && TP.Som[f]) TP.Som[f](...a); } catch (e) {} };
  const voz = txt => `<button type="button" class="kid-voz" data-falar="${esc(txt)}" title="Ler em voz alta">Ouvir</button>`;
  const ajuda = termo => `<button type="button" class="glos" data-glos="${esc(termo)}" aria-label="O que é ${esc(termo)}?">?</button>`;
  const maiusc = s => s.charAt(0).toUpperCase() + s.slice(1);
  const cor = z => z ? TP.FAMILIAS[TP.ELEMENTOS[z - 1].fam].cor : '#b8c8d8';
  const nomeEl = z => TP.ELEMENTOS[z - 1].nome.toLowerCase();
  const PARTE = {n: ['nêutron', 'nêutrons', 0, 1, 'n'], p: ['próton', 'prótons', 1, 1, 'p'], a: ['partícula alfa', 'partículas alfa', 2, 4, 'α']};
  const SIMB = {n: 'n', p: 'p', d: '²H', alfa: '⁴He', c12: '¹²C', ca48: '⁴⁸Ca', zn70: '⁷⁰Zn'};

  let raiz = null, aberto = false, aba = 'missoes', missao = null, res = null, ocupado = false, vez = 0;
  let set = {pk: 'alfa', alvo: [7, 14], E: 3}, mol = {id: 'agua', eV: 2};
  let salvo = Object.assign({feitas: [], nucleos: [], mols: []}, ler('tp3d.acel', {}));
  const salvar = () => gravar('tp3d.acel', salvo);
  U.aberto = () => aberto;

  /* ---------------- energia: controle deslizante em escala logarítmica ---------------- */
  const emE = (p, min, max) => min * Math.pow(max / min, p / 1000), emPos = (v, min, max) => Math.round(Math.log(v / min) / Math.log(max / min) * 1000);

  /* =====================================================================
     ESTRUTURA
     ===================================================================== */
  function montar() {
    raiz = $('acel');
    raiz.innerHTML = `<div class="ac-grade">
      <div class="ac-tela" id="acTela"><canvas id="acCanvas" aria-label="Desenho do acelerador"></canvas><p class="ac-maq" id="acMaq"></p><p class="ac-fala" id="acFala" aria-live="polite"></p></div>
      <nav class="ac-abas" aria-label="Tipos de experimento">${[['missoes', 'Missões'], ['atomos', 'Átomos'], ['moleculas', 'Moléculas'], ['colecao', 'Coleção']].map(([k, n]) => `<button type="button" data-ac="aba" data-k="${k}">${n}</button>`).join('')}</nav>
      <div class="ac-painel" id="acPainel"></div>
      <div class="ac-disparo" id="acDisparo"></div>
      <div class="ac-resultado" id="acResultado" aria-live="polite"></div></div>`;
    document.body.insertAdjacentHTML('beforeend', '<div id="acModal" class="modal" hidden role="dialog" aria-modal="true" aria-label="Escolher o alvo"></div>');
    raiz.addEventListener('click', clique); $('acModal').addEventListener('click', clique);
    raiz.addEventListener('input', e => { if (e.target.id === 'acE') mudarEnergia(+e.target.value); });
    raiz.addEventListener('change', e => { if (e.target.id === 'acIso') { set.alvo = [set.alvo[0], +e.target.value]; energiaInicial(); limparResultado(); painel(); } });
    new ResizeObserver(medir).observe($('acTela')); medir();
    painel();
  }

  /* ---------------- painéis ---------------- */
  const comFeixe = () => aba === 'atomos' || aba === 'moleculas' || (aba === 'missoes' && missao);
  function painel() {
    raiz.querySelectorAll('.ac-abas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === aba));
    $('acPainel').innerHTML = aba === 'atomos' ? htmlAtomos() : aba === 'moleculas' ? htmlMoleculas() : aba === 'colecao' ? htmlColecao() : missao ? htmlMissao() : htmlMissoes();
    raiz.querySelector('.ac-grade').dataset.aba = aba;
    disparo(); energiaTxt(); if (!ocupado && !res) prepararCena();
  }
  function htmlMissoes() {
    const n = salvo.feitas.length;
    return `<p class="ac-intro">Um acelerador empurra partículas até ficarem rapidíssimas e bate com elas em um átomo. Se a batida for forte, <b>um elemento vira outro!</b> ${ajuda('Acelerador de partículas')}</p>
      <div class="ac-prog"><div class="progresso"><i style="width:${n / D.MISSOES.length * 100}%"></i></div><span>${n} de ${D.MISSOES.length} missões</span></div>` +
      Object.entries(D.NIVEIS).map(([k, nv]) => `<h3 style="--c:${nv.cor}">${esc(nv.nome)}</h3><div class="ac-lista">` + D.MISSOES.filter(m => m.nivel === k).map(m => {
        const f = salvo.feitas.includes(m.id), a = m.alvo, fim = m.prod;
        return `<button type="button" class="ac-missao ${f ? 'feita' : ''}" data-ac="missao" data-id="${m.id}" style="--c:${nv.cor}"><span class="ac-troca" aria-hidden="true"><i style="--c:${cor(a[0])}">${TP.ELEMENTOS[a[0] - 1].s}</i>→<i style="--c:${cor(fim[0])}">${TP.ELEMENTOS[fim[0] - 1].s}</i></span><b>${esc(m.nome)}</b><small>${esc(m.ano)}</small>${f ? '<em>✔ feita</em>' : ''}</button>`;
      }).join('') + '</div>').join('');
  }
  const ficha = (rot, z, a, sub) => `<div class="ac-ficha" style="--c:${cor(z)}"><small>${rot}</small><b>${M.simbolo(z, a)}</b><span>${esc(sub || M.nome(z, a))}</span></div>`;
  function htmlMissao() {
    const m = missao, p = D.PROJETEIS[m.proj];
    return `<div class="ac-linha"><button type="button" class="ac-volta" data-ac="voltar">← Todas as missões</button>${voz(m.nome + '. ' + m.txt)}</div>
      <h2>${esc(m.nome)}</h2><p class="ac-ano">${esc(m.ano)}</p><p class="ac-txt">${esc(m.txt)}</p>
      <div class="ac-par ${m.especial ? 'fixo' : ''}">${m.especial ? ficha('Feixe', 82, 208) : ficha('Partícula', p.z, p.a, p.nome.toLowerCase())}<span aria-hidden="true">＋</span>${ficha('Alvo', m.alvo[0], m.alvo[1])}</div>
      ${m.especial ? '<p class="ac-txt">Aqui a energia já vem pronta: 5 TeV por batida, milhões de vezes mais que nas outras missões.</p>' : htmlEnergia()}`;
  }
  function htmlEnergia() {
    return `<div class="ac-energia"><div class="ac-e-topo"><span>Energia do feixe ${ajuda('MeV (energia do feixe)')}</span><output id="acEVal"></output></div>
      <div class="ac-trilho"><input id="acE" type="range" min="0" max="1000" step="1" aria-label="Energia do feixe"><i id="acMarca" aria-hidden="true"></i></div>
      <p id="acETxt" class="ac-e-txt"></p><button type="button" id="acECerta" data-ac="certa">Usar a energia certa</button></div>`;
  }
  function htmlAtomos() {
    const [z, a] = set.alvo, iso = M.alvos(z), t = M.nuc(z, a);
    const chips = [...new Set(D.ALVOS_RAPIDOS.map(s => TP.EL[s].z).concat(z))];
    return `<h3><b>1</b> Escolha o alvo</h3><div class="ac-alvos">${chips.map(k => `<button type="button" class="ac-el" data-ac="alvo" data-z="${k}" aria-pressed="${k === z}" style="--c:${cor(k)}" aria-label="${esc(TP.ELEMENTOS[k - 1].nome)}">${TP.ELEMENTOS[k - 1].s}<small>${esc(TP.ELEMENTOS[k - 1].nome)}</small></button>`).join('')}
        <button type="button" class="ac-todos" data-ac="tabela">Ver todos</button></div>
      ${iso.length > 1 ? `<label class="ac-iso">Tipo de ${esc(nomeEl(z))} (isótopo) <select id="acIso">${iso.map(n => `<option value="${n.a}" ${n.a === a ? 'selected' : ''}>${esc(M.nome(z, n.a))}${n.pct ? ` · ${n.pct.toLocaleString('pt-BR', {maximumSignificantDigits: 3})}% na natureza` : ` · dura ${M.fmtT(n.t)}`}</option>`).join('')}</select></label>` : `<p class="ac-nota">Alvo: ${esc(M.nome(z, a))}${t.pct ? '' : `, radioativo (dura ${M.fmtT(t.t)})`}.</p>`}
      <h3><b>2</b> Escolha a partícula</h3><div class="ac-projs">${Object.entries(D.PROJETEIS).map(([k, p]) => `<button type="button" data-ac="proj" data-k="${k}" aria-pressed="${k === set.pk}" style="--c:${p.cor}"><i></i>${esc(p.nome)}</button>`).join('')}</div>
      <p class="ac-nota">${esc(D.PROJETEIS[set.pk].txt)}</p>
      <h3><b>3</b> Ajuste a energia</h3>${htmlEnergia()}`;
  }
  const nomeMol = m => m.nome || TP.Lab.nome(Object.keys(m.r)[0]);
  function htmlMoleculas() {
    const m = D.MOLECULAS.find(x => x.id === mol.id);
    return `<p class="ac-intro">O feixe de elétrons quebra as <b>ligações</b> entre os átomos, e eles se juntam de outro jeito. Os átomos continuam os mesmos: só a molécula muda. ${ajuda('Feixe de elétrons')}</p>
      <h3><b>1</b> Escolha a molécula</h3><div class="ac-mols">${D.MOLECULAS.map(x => `<button type="button" data-ac="mol" data-id="${x.id}" aria-pressed="${x.id === mol.id}"><b>${esc(Object.keys(x.r).map(k => TP.SUB[k].f).join(' + '))}</b><small>${esc(nomeMol(x))}${salvo.mols.includes(x.id) ? ' ✔' : ''}</small></button>`).join('')}</div>
      <h3><b>2</b> Ajuste a energia dos elétrons</h3>${htmlEnergia()}<p class="ac-nota">A ligação mais fraca de ${esc(nomeMol(m))} aguenta uns ${M.fmtE(m.eV / 1e6)}.</p>`;
  }
  function htmlColecao() {
    const l = salvo.nucleos.map(s => s.split(',').map(Number)), els = new Set(l.map(x => x[0]));
    return `<p class="ac-intro">${l.length ? `Você já fabricou <b>${l.length}</b> ${l.length === 1 ? 'tipo' : 'tipos'} de núcleo, de <b>${els.size}</b> ${els.size === 1 ? 'elemento' : 'elementos'} diferentes.` : 'Tudo o que você criar no acelerador fica guardado aqui. Comece por uma missão!'}</p>
      ${l.length ? `<div class="ac-colecao">${l.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([z, a]) => { const n = M.nuc(z, a); return `<button type="button" data-ac="ver" data-z="${z}" style="--c:${cor(z)}"><b>${M.simbolo(z, a)}</b><span>${esc(M.nome(z, a))}</span><small>${M.duravel(n) ? 'estável' : n.t ? `metade some em ${M.fmtT(n.t)}` : 'some num instante'}</small></button>`; }).join('')}</div>
      <button type="button" class="ac-apagar" data-ac="apagar">Apagar a coleção</button>` : '<button type="button" class="prim" data-ac="aba" data-k="missoes">Ver as missões</button>'}`;
  }

  /* ---------------- energia ---------------- */
  const faixa = () => aba === 'moleculas' ? [.5, 1e7] : [D.PROJETEIS[set.pk].min, D.PROJETEIS[set.pk].max];
  const minima = () => aba === 'moleculas' ? D.MOLECULAS.find(x => x.id === mol.id).eV : M.energiaMinima(set.pk, set.alvo);
  /* começa com pouca energia: aumentar até a marca faz parte do experimento */
  function energiaInicial() { const p = D.PROJETEIS[set.pk], m = M.energiaMinima(set.pk, set.alvo); set.E = !p.z ? p.min : Math.max(p.min, m ? m * .4 : p.min); }
  function mudarEnergia(pos) { const [a, b] = faixa(), v = emE(pos, a, b); if (aba === 'moleculas') mol.eV = v; else set.E = v; if (res && !ocupado) limparResultado(); energiaTxt(); disparo(); }
  function energiaTxt() {
    const el = $('acE'); if (!el) { $('acMaq').textContent = missao && missao.especial ? 'LHC, o maior acelerador do mundo (27 km)' : ''; return; }
    const [a, b] = faixa(), ehMol = aba === 'moleculas', v = ehMol ? mol.eV : set.E, min = minima(), falta = min === null || v < min * .999, n = !ehMol && set.pk === 'n';
    el.value = emPos(v, a, b); $('acEVal').textContent = M.fmtE(ehMol ? v / 1e6 : v);
    const pos = min === null ? 100 : Math.max(0, Math.min(100, emPos(min, a, b) / 10));
    el.style.setProperty('--m', pos + '%'); $('acMarca').style.left = pos + '%'; $('acMarca').hidden = n || min === null;
    $('acETxt').className = 'ac-e-txt ' + (falta ? 'falta' : 'boa');
    $('acETxt').textContent = min === null ? 'Esta partícula não consegue transformar este alvo aqui. Troque a partícula.' : n ? (v < 1e-3 ? 'Nêutron lento: não tem carga, entra fácil e costuma ficar preso no núcleo.' : 'Nêutron rápido: muitas vezes ele bate e volta.')
      : falta ? (ehMol ? 'Fraco demais: a ligação ainda aguenta. Passe da marca!' : 'Fraco demais: o núcleo empurra a partícula de volta. Passe da marca!') : ehMol ? 'Boa! Dá para quebrar a ligação.' : 'Boa! Dá para entrar no núcleo.';
    $('acECerta').hidden = min === null; $('acMaq').textContent = M.maquina(ehMol ? 'e' : set.pk, ehMol ? v / 1e6 : v);
  }
  function disparo() {
    const d = $('acDisparo'); d.hidden = !comFeixe(); if (d.hidden) return;
    const m = D.MOLECULAS.find(x => x.id === mol.id), txt = aba === 'moleculas' ? `elétrons → ${nomeMol(m)}` : missao && missao.especial ? 'chumbo → chumbo' : `${D.PROJETEIS[set.pk].nome.toLowerCase()} → ${M.nome(...set.alvo)}`;
    d.innerHTML = `<span>${esc(txt)}</span><button type="button" class="ac-fogo" data-ac="disparar" ${ocupado ? 'disabled' : ''}>${ocupado ? 'Acelerando…' : '⚛️ Disparar feixe'}</button>`;
  }

  /* =====================================================================
     DISPARO E RESULTADO
     ===================================================================== */
  const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const espera = ms => new Promise(r => setTimeout(r, calmo() ? Math.min(ms, 60) : ms));
  function limparResultado() { vez++; res = null; ocupado = false; $('acResultado').innerHTML = ''; raiz.classList.remove('tem-resultado'); prepararCena(); }

  async function disparar() {
    if (ocupado) return; limparResultado(); const eu = ++vez; ocupado = true; disparo(); prepararCena();
    const ehMol = aba === 'moleculas', r = ehMol ? M.irradiar(mol.id, mol.eV) : missao && missao.especial ? M.alice() : M.reagir(set.pk, set.alvo, set.E);
    cena.fase = 'acelera'; cena.t = 0; cena.r = r; falaCena(ehMol ? 'Os elétrons estão ganhando velocidade…' : 'As partículas estão ganhando velocidade…'); som('corrente', true);
    await espera(1500); if (eu !== vez) return;
    cena.fase = 'voa'; cena.t = 0; som('sopro'); await espera(420); if (eu !== vez) return;
    const bom = ehMol ? r.tipo === 'quebra' : !!r.prods;
    cena.fase = bom ? 'explode' : 'falha'; cena.t = 0; falaCena('');
    som('estalo'); if (bom) som('reagir', {violencia: r.tipo === 'fissao' || r.especial ? 2 : 1, exo: true});
    await espera(1150); if (eu !== vez) return;
    ocupado = false; if (ehMol) resultadoMol(r); else resultadoAtomo(r); disparo();
  }
  const lista = saiu => Object.keys(saiu).filter(k => saiu[k]).map(k => `${saiu[k]} ${PARTE[k][saiu[k] > 1 ? 1 : 0]}`);
  const junta = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  const eqAtomo = r => (r.especial ? '²⁰⁸Pb' : `${SIMB[r.pk]} + ${M.simbolo(r.t.z, r.t.a)}`) + ' → ' + r.prods.map(x => M.simbolo(...x)).concat(Object.keys(r.saiu).map(k => (r.saiu[k] > 1 ? r.saiu[k] + ' ' : '') + PARTE[k][4])).join(' + ');

  function guardarNucleos(l) { const novos = l.filter(([z, a]) => z > 0 && !salvo.nucleos.includes(z + ',' + a)); novos.forEach(x => salvo.nucleos.push(x.join(','))); if (novos.length) salvar(); return novos; }
  function resultadoAtomo(r) {
    const alvo = r.t, nome = M.nome(alvo.z, alvo.a), certa = !r.especial && M.energiaBoa(r.pk, [alvo.z, alvo.a]);
    if (!r.prods) {
      const [tit, txt] = r.tipo === 'repelido' ? ['Quicou!', `O núcleo de ${nomeEl(alvo.z)} tem ${alvo.z} ${alvo.z > 1 ? 'prótons positivos' : 'próton positivo'}, e a partícula também é positiva. Cargas iguais se empurram, e ela veio devagar demais para vencer. Aumente a energia.`]
        : r.tipo === 'fraco' ? ['Quase!', 'A partícula chegou no núcleo, mas faltou energia para completar a transformação. Aumente um pouco.']
        : r.tipo === 'nada' ? ['Bateu e voltou', `O núcleo balançou e devolveu uma partícula igual. Continua sendo ${nome}. ${r.pk === 'n' ? 'Com nêutrons lentos é mais fácil ele ficar preso lá dentro.' : 'Tente outra energia.'}`]
        : r.tipo === 'estilhaco' ? ['Energia demais!', 'O núcleo se estilhaçou em muitos pedaços diferentes, e cada batida dá um resultado. Diminua a energia para saber o que vai sair.']
        : r.motivo === 'z' ? [`Elemento ${r.z}?`, `Juntando os prótons daria o elemento ${r.z}, que ninguém conseguiu criar até hoje. O último da tabela é o 118. Os cientistas continuam tentando!`]
        : ['Não se segurou', `Essa mistura daria um núcleo com ${r.z} prótons e ${r.a - r.z} nêutrons, que ninguém nunca viu: ele se desmonta na mesma hora.`];
      res = {bom: false}; som('erro');
      mostrar(`<p class="ac-sobre">Não transformou desta vez</p><h2>${esc(tit)}</h2><p>${esc(txt)}</p>
        <div class="ac-acoes">${certa && Math.abs(certa / r.E - 1) > .02 && r.motivo !== 'z' ? `<button type="button" class="prim" data-ac="certaDispara">Tentar com ${M.fmtE(certa)}</button>` : ''}${voz(tit + ' ' + txt)}<button type="button" data-ac="fecharRes">${certa ? 'Ajustar eu mesmo' : 'Fechar'}</button></div>`, 'falhou'); return;
    }
    const novos = guardarNucleos(r.prods), p = r.prods[0], saiu = lista(r.saiu), muda = p[0] !== alvo.z;
    const tit = r.tipo === 'fissao' ? `${maiusc(nomeEl(alvo.z))} partiu em dois!` : r.prods.length > 1 ? `${maiusc(nomeEl(alvo.z))} virou 2 ${nomeEl(p[0])}s!` : muda ? `${maiusc(nomeEl(alvo.z))} virou ${nomeEl(p[0])}!` : `Um ${nomeEl(p[0])} diferente!`;
    const frase = r.especial ? 'O empurrão elétrico arrancou 3 prótons e 2 nêutrons do chumbo.' : r.tipo === 'fissao' ? `O núcleo engoliu o nêutron, ficou esticado como uma gota d’água e rachou em ${junta(r.prods.map(x => M.nome(...x)))}. Também saíram ${junta(saiu)}.`
      : r.prods.length > 1 ? 'O próton entrou, e o núcleo rachou em dois pedaços iguais.' : r.tipo === 'captura' ? `O núcleo engoliu a partícula e ficou com ${p[0]} prótons e ${p[1] - p[0]} nêutrons. Isso é ${M.nome(...p)}.`
      : `A partícula entrou, o núcleo ficou agitado e soltou ${junta(saiu)}. Sobraram ${p[0]} prótons: isso é ${M.nome(...p)}.`;
    const porque = muda ? 'O que decide o elemento é o número de prótons. Mudou o número, mudou o elemento.' : `O número de prótons não mudou, então continua sendo ${nomeEl(p[0])}, só que com outro peso.`;
    const energia = r.Q === undefined ? '' : r.Q > .05 ? `Liberou ${M.fmtE(r.Q)}: um pouquinho da massa virou energia (E = mc²).` : r.Q < -.05 ? `Gastou ${M.fmtE(-r.Q)} da energia do feixe, que viraram massa (E = mc²).` : '';
    res = {bom: true, r, prods: r.prods.map(x => x.slice()), passos: [], novos, tit, corpo: [frase, porque], energia, eq: eqAtomo(r), raro: r.raro ? `Na vida real, a grande maioria dos núcleos de ${nomeEl(alvo.z)} se parte. Este é um dos raros que sobrevivem.` : ''};
    cena.fase = 'pronto'; cena.t = 0; som('dica'); conferirMissao(); desenharResultado();
  }
  function conferirMissao() {
    if (!missao || !res || !res.bom || res.missao) return;
    if (res.prods.some(x => x[0] === missao.prod[0] && x[1] === missao.prod[1])) { res.missao = true; if (!salvo.feitas.includes(missao.id)) { salvo.feitas.push(missao.id); salvar(); } setTimeout(() => som('descoberta'), 250); }
  }
  function desenharResultado() {
    const x = res, i = x.prods.findIndex(p => M.decair(...p)), d = i >= 0 && M.decair(...x.prods[i]), ult = x.prods[0];
    const prox = missao && D.MISSOES[D.MISSOES.indexOf(missao) + 1], alvoErrado = missao && !x.missao && !d;
    const estado = d ? `${maiusc(M.nome(...x.prods[i]))} é radioativo: ${d.t ? `metade se desfaz em ${M.fmtT(d.t)}` : 'se desfaz num instante'}.` : x.prods.length > 1 ? 'Os pedaços são estáveis: ficam assim.' : `${maiusc(M.nome(...ult))} ${M.duravel(M.nuc(...ult)) ? 'é estável: fica assim' : 'é radioativo, mas o que ele vira ninguém mediu direito'}.`;
    const fala = [x.tit, ...x.corpo, x.energia, ...x.passos, x.missao ? missao.fim : estado].join(' ');
    mostrar(`<p class="ac-sobre">${x.missao ? '🏆 Missão cumprida!' : 'O que aconteceu?'}</p><h2>${esc(x.tit)}</h2><div class="cart-eq">${esc(x.eq)}</div>
      ${x.missao ? `<p class="ac-fim">${esc(missao.fim)}</p>` : ''}${x.passos.length ? `<ol class="ac-passos">${x.passos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : x.missao ? '' : x.corpo.map(p => `<p>${esc(p)}</p>`).join('')}
      ${x.energia && !x.passos.length ? `<p class="ac-nota">⚡ ${esc(x.energia)}</p>` : ''}${x.raro && !x.passos.length ? `<p class="ac-nota">${esc(x.raro)}</p>` : ''}
      ${alvoErrado ? `<p class="ac-nota">A missão pede ${esc(M.nome(...missao.prod))}. Tente com outra energia.</p>` : ''}<p>${esc(estado)}</p>
      <div class="ac-acoes">${d ? `<button type="button" class="${x.missao ? '' : 'prim'}" data-ac="decair" data-i="${i}">⏳ Esperar ${esc(d.t ? M.fmtT(d.t) : 'um instante')}</button>` : ''}${alvoErrado ? '<button type="button" class="prim" data-ac="certaDispara">Usar a energia certa</button>' : ''}
        ${x.missao && prox ? `<button type="button" class="prim" data-ac="missao" data-id="${prox.id}">Próxima missão</button>` : ''}${voz(fala)}
        <button type="button" data-ac="ver" data-z="${ult[0]}">Ver ${esc(nomeEl(ult[0]))} na tabela</button><button type="button" data-ac="fecharRes">${missao ? 'Fechar' : 'Novo disparo'}</button></div>`, x.missao ? 'missao' : 'bom');
  }
  const COMO = {b: 'um nêutron virou próton e saiu um elétron (decaimento beta)', c: 'um próton virou nêutron (decaimento beta mais ou captura de elétron)', a: 'saiu uma partícula alfa (2 prótons e 2 nêutrons)', n: 'saiu um nêutron', N: 'saíram 2 nêutrons', p: 'saiu um próton', P: 'saíram 2 prótons', B: '2 nêutrons viraram prótons', C: '2 prótons viraram nêutrons', f: 'o núcleo se partiu em dois'};
  function decair(i) {
    if (!res || !res.bom) return; const de = res.prods[i], d = M.decair(...de); if (!d) return;
    res.prods.splice(i, 1, ...d.prods.map(x => x.slice())); guardarNucleos(d.prods);
    res.passos.push(`${maiusc(M.nome(...de))}: ${COMO[d.modo]} → ${junta(d.prods.map(x => M.nome(...x)))}.`);
    if (res.prods.length === 1) { const z0 = res.r.t.z, z1 = res.prods[0][0]; res.tit = z1 === z0 ? `Voltou a ser ${nomeEl(z1)}!` : `${maiusc(nomeEl(z0))} virou ${nomeEl(z1)}!`; res.eq += ' → ' + M.simbolo(...res.prods[0]); }
    cena.fase = 'decai'; cena.t = 0; cena.nuc = res.prods; cena.solta = d.modo; som('estalo'); som('vidro', .8); conferirMissao(); desenharResultado();
  }
  const conta = o => Object.entries(o).map(([k, n]) => `${n > 1 ? n + ' ' : ''}${TP.SUB[k].f}`);
  function resultadoMol(r) {
    const m = r.m, nome = nomeMol(m);
    if (r.tipo === 'fraco') {
      res = {bom: false}; som('erro'); const txt = `Os elétrons bateram, mas a ligação de ${nome} aguentou. Ela só se quebra com mais de ${M.fmtE(m.eV / 1e6)}. Abaixo disso a molécula só balança.`;
      mostrar(`<p class="ac-sobre">Não transformou desta vez</p><h2>A ligação aguentou!</h2><p>${esc(txt)}</p><div class="ac-acoes"><button type="button" class="prim" data-ac="certaDispara">Tentar com mais energia</button>${voz(txt)}<button type="button" data-ac="fecharRes">Ajustar eu mesmo</button></div>`, 'falhou'); return;
    }
    if (!salvo.mols.includes(m.id)) { salvo.mols.push(m.id); salvar(); }
    const novos = TP.App.descobrir(Object.keys(m.p)), prods = conta(m.p).concat(m.extra ? [m.extra.f] : []), nomes = Object.keys(m.p).map(k => TP.Lab.nome(k)).concat(m.extra ? [m.extra.nome] : []);
    res = {bom: true}; cena.fase = 'pronto'; cena.t = 0; som(novos.length ? 'descoberta' : 'dica');
    mostrar(`<p class="ac-sobre">O que aconteceu?</p><h2>${esc(m.titulo)}</h2><div class="cart-eq">${esc(m.id === 'etileno' ? 'n C₂H₄' : conta(m.r).join(' + '))} → ${esc(prods.join(' + '))}</div>
      ${novos.length ? `<p class="cart-novo">🌟 Novo no seu Caderno: ${esc(novos.map(k => TP.SUB[k].n).join(', '))}</p>` : ''}<p>${esc(m.txt)}</p><p class="ac-nota">Formou: ${esc(junta(nomes))}. Conte os átomos: são os mesmos antes e depois!</p><p>${esc(m.uso)}</p>
      <p class="ac-nota">Na vida real saem também outros produtos, em menor quantidade.</p>
      <div class="ac-acoes"><button type="button" class="prim" data-ac="proxMol">Próxima molécula</button>${voz([m.titulo, m.txt, m.uso].join(' '))}<button type="button" data-ac="fecharRes">Fechar</button></div>`, 'bom');
  }
  function mostrar(html, classe) { $('acResultado').innerHTML = `<article class="ac-cartao ${classe}">${html}</article>`; raiz.classList.add('tem-resultado'); $('acResultado').scrollTop = 0; }

  /* ---------------- janela com todos os alvos ---------------- */
  function janelaAlvos() {
    $('acModal').innerHTML = `<div class="modal-caixa lab-janela"><button type="button" class="fechar" data-acao="fecharModal" aria-label="Fechar">✕</button><h2>Escolha o alvo</h2>
      <p class="modal-sub">Os apagados se desfazem rápido demais para virar um alvo.</p><div class="mini-tabela">${TP.ELEMENTOS.map(e => { const n = M.alvoPadrao(e.z), ok = M.serveDeAlvo(n); return `<button type="button" class="lab-el" data-ac="alvo" data-z="${e.z}" style="grid-column:${e.col};grid-row:${e.lin};--c:${cor(e.z)}" title="${esc(e.nome)}" aria-label="${esc(e.nome)}" ${ok ? '' : 'disabled'}>${e.s}<small>${e.z}</small></button>`; }).join('')}</div></div>`;
    $('acModal').hidden = false;
  }

  /* ---------------- cliques ---------------- */
  function escolherAlvo(z) { const n = M.alvoPadrao(z); if (!M.serveDeAlvo(n)) return false; set.alvo = [z, n.a]; $('acModal').hidden = true; energiaInicial(); limparResultado(); painel(); return true; }
  function energiaCerta() { if (aba === 'moleculas') mol.eV = Math.max(minima() * 4, 100); else { const e = missao ? missao.E : M.energiaBoa(set.pk, set.alvo); if (e) set.E = e; } energiaTxt(); }
  const FAZ = {
    aba: b => { aba = b.dataset.k; missao = aba === 'missoes' ? null : missao; if (aba !== 'missoes') missao = null; limparResultado(); painel(); $('acPainel').scrollTop = 0; },
    missao: b => { aba = 'missoes'; missao = D.MISSOES.find(m => m.id === b.dataset.id); if (!missao.especial) { set = {pk: missao.proj, alvo: missao.alvo.slice(), E: 0}; energiaInicial(); if (missao.proj === 'n') set.E = missao.E; } limparResultado(); painel(); $('acPainel').scrollTop = 0; },
    voltar: () => { missao = null; limparResultado(); painel(); }, tabela: janelaAlvos,
    alvo: b => escolherAlvo(+b.dataset.z), proj: b => { set.pk = b.dataset.k; energiaInicial(); limparResultado(); painel(); },
    mol: b => { mol = {id: b.dataset.id, eV: 2}; limparResultado(); const y = $('acPainel').scrollTop; painel(); $('acPainel').scrollTop = y; },
    proxMol: () => { const l = D.MOLECULAS, i = l.findIndex(x => x.id === mol.id); mol = {id: l[(i + 1) % l.length].id, eV: 2}; limparResultado(); painel(); },
    certa: () => { energiaCerta(); if (res) limparResultado(); som('vidro'); }, certaDispara: () => { energiaCerta(); disparar(); }, disparar, decair: b => decair(+b.dataset.i),
    fecharRes: () => { limparResultado(); painel(); },
    ver: b => { const el = TP.ELEMENTOS[b.dataset.z - 1]; U.fechar(); TP.App.selecionar(el); TP.App.inspecionar(el); },
    apagar: b => { if (!b.classList.contains('confirmar')) { b.classList.add('confirmar'); b.textContent = 'Toque de novo para apagar'; return; } salvo = {feitas: salvo.feitas, nucleos: [], mols: salvo.mols}; salvar(); painel(); }
  };
  function clique(e) { const b = e.target.closest('[data-ac]'); if (!b || b.disabled) return; som('desbloquear'); if (!['disparar', 'decair', 'certaDispara'].includes(b.dataset.ac)) som('vidro', 1.1); FAZ[b.dataset.ac](b); }

  /* =====================================================================
     DESENHO (canvas 2D)
     ===================================================================== */
  const cena = {fase: 'parado', t: 0, r: null, nuc: null, solta: null, giro: 0};
  let cv, x, W = 0, H = 0;
  function medir() { cv = $('acCanvas'); const r = $('acTela').getBoundingClientRect(), pr = Math.min(2, devicePixelRatio || 1); if (!r.width || !r.height) return; W = r.width; H = r.height; cv.width = W * pr; cv.height = H * pr; x = cv.getContext('2d'); x.setTransform(pr, 0, 0, pr, 0, 0); }
  function prepararCena() { Object.assign(cena, {fase: 'parado', t: 0, r: null, nuc: null, solta: null}); falaCena(''); }
  function falaCena(t) { if ($('acFala')) $('acFala').textContent = t; }
  function bola(px, py, r, c1, c2) { const g = x.createRadialGradient(px - r * .35, py - r * .35, 0, px, py, r); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
  function brilho(px, py, r, c, a = 1) { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, c); g.addColorStop(1, 'transparent'); x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.globalAlpha = 1; }
  const raioNuc = a => Math.min(H * .2, 8 + Math.cbrt(a) * H * .026);
  /* núcleo: bolinhas vermelhas (prótons) e cinza (nêutrons), nas proporções certas */
  function nucleo(px, py, z, a, tam = 1, rotulo = true) {
    const R = raioNuc(a) * tam, n = Math.min(a, 70), rb = a === 1 ? R * .7 : Math.max(2.4, R / Math.sqrt(n) * 1.25); brilho(px, py, R * 2, cor(z), .22);
    let p = 0; for (let i = 0; i < n; i++) { const rr = n === 1 ? 0 : (R - rb * .5) * Math.sqrt((i + .5) / n), an = i * 2.39996 + cena.giro, pr = Math.floor((i + 1) * z / a) > p; if (pr) p++; bola(px + Math.cos(an) * rr, py + Math.sin(an) * rr, rb, pr ? '#ffb0a0' : '#e6f0fa', pr ? '#d8352a' : '#7389a0'); }
    if (rotulo && z) { x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `700 ${Math.max(15, H * .085)}px Sora,sans-serif`; x.fillText(M.simbolo(z, a), px, py + R + Math.max(20, H * .115)); x.fillStyle = '#a9bcd8'; x.font = '500 12px Inter,sans-serif'; x.fillText(M.nome(z, a), px, py + R + Math.max(20, H * .115) + 16); }
    return R;
  }
  function ligacoes(txt) {
    const at = txt.split(' ').map(s => { const [, e, a, b] = /^([A-Z][a-z]?)(-?[\d.]+),(-?[\d.]+)$/.exec(s); return {e, x: +a, y: +b}; }), l = [], d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    at.forEach((p, i) => { if (p.e === 'H') { let m = null; at.forEach((q, j) => { if (j !== i && (q.e !== 'H' || at.every(o => o.e === 'H')) && (!m || d(p, q) < d(p, m))) m = q; }); if (m) l.push([p, m]); } else at.forEach((q, j) => { if (j > i && q.e !== 'H' && d(p, q) < 1.3) l.push([p, q]); }); });
    return {at, l, larg: Math.max(...at.map(p => Math.abs(p.x))) + .45, alt: Math.max(...at.map(p => Math.abs(p.y))) + .45};
  }
  function molecula(px, py, esc1, txt, treme = 0, solta = 0) {
    const m = ligacoes(txt), pos = m.at.map((p, i) => { const a = i * 2.4 + 1; return {e: p.e, x: px + p.x * esc1 + Math.sin(cena.giro * 40 + i * 2) * treme + Math.cos(a) * solta, y: py + p.y * esc1 + Math.cos(cena.giro * 43 + i * 3) * treme + Math.sin(a) * solta}; });
    if (!solta) { x.lineWidth = Math.max(3, esc1 * .13); x.strokeStyle = 'rgba(200,220,245,.65)'; m.l.forEach(([p, q]) => { const a = pos[m.at.indexOf(p)], b = pos[m.at.indexOf(q)]; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }); }
    pos.forEach(p => { const r = esc1 * (p.e === 'H' ? .27 : .4), c = TP.CPK[p.e] || '#aaa'; bola(p.x, p.y, r, '#fff', c); if (r > 8) { x.fillStyle = '#0a1120'; x.font = `700 ${r * .85}px Sora,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.e, p.x, p.y + 1); x.textBaseline = 'alphabetic'; } });
  }
  function grupo(lista, cx, cy, larg, treme, solta) { // desenha várias moléculas lado a lado, na maior escala que couber
    const ms = lista.map(t => ligacoes(t)), tot = ms.reduce((s, m) => s + m.larg * 2, 0), e = Math.min(larg / tot, H * .52 / Math.max(...ms.map(m => m.alt * 2)), 46); let px = cx - tot * e / 2;
    lista.forEach((t, i) => { px += ms[i].larg * e; molecula(px, cy, e, t, treme, solta); px += ms[i].larg * e; });
  }
  const repetir = o => Object.entries(o).flatMap(([k, n]) => Array(n).fill(D.DESENHO[k]));
  const EXTRA = {etileno: 'polietileno', metanol: 'etilenoglicol', agcl: 'prata'};

  /* máquina: um anel quando a energia é alta; um tubo reto quando é baixa. Devolve por onde o feixe passa (0 a 1). */
  function maquina(cx, cy, R, reto, corP) {
    x.lineWidth = 7; x.strokeStyle = 'rgba(94,140,190,.28)'; x.beginPath();
    if (reto) { x.moveTo(cx - R * 1.05, cy); x.lineTo(cx + R, cy); } else { x.arc(cx, cy, R, 0, 7); } x.stroke();
    x.fillStyle = 'rgba(94,231,255,.5)';
    for (let i = 0; i < (reto ? 5 : 8); i++) { const liga = cena.fase === 'acelera' ? .35 + .65 * Math.abs(Math.sin(cena.t * 14 - i)) : .3; x.globalAlpha = liga; x.save(); if (reto) x.translate(cx - R * .9 + i * R * .42, cy); else { const a = i * Math.PI / 4; x.translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.rotate(a + Math.PI / 2); } x.fillRect(-7, -9, 14, 18); x.restore(); }
    x.globalAlpha = 1; return corP;
  }
  function desenhar() {
    if (!x || !W) return; x.clearRect(0, 0, W, H); const f = cena.fase, t = cena.t, ehMol = aba === 'moleculas', esp = missao && missao.especial;
    const cy = H * .46, R = Math.min(H * .29, W * .17), cx = Math.max(R + 16, W * .2), tx = W * .7, pk = ehMol ? null : D.PROJETEIS[set.pk];
    if (!comFeixe()) { vitrine(); return; }
    const reto = ehMol || !(esp || /Cíclotron|pesados/.test(M.maquina(set.pk, set.E))), corP = ehMol ? '#5ee7ff' : esp ? cor(82) : pk.cor, sai = reto ? [cx + R, cy] : [cx, cy - R], m = ehMol && D.MOLECULAS.find(q => q.id === mol.id);
    maquina(cx, cy, R, reto, corP);
    // caminho até o alvo
    x.setLineDash([3, 7]); x.lineWidth = 1.5; x.strokeStyle = 'rgba(94,231,255,.25)'; x.beginPath(); x.moveTo(...sai); x.lineTo(tx, cy); x.stroke(); x.setLineDash([]);
    const vai = f === 'parado' || f === 'acelera' || f === 'voa';
    if (f === 'parado' || f === 'acelera') {
      const k = f === 'acelera' ? Math.min(1, t / 1.5) : 0, n = f === 'acelera' ? 14 : 1;
      for (let i = 0; i < n; i++) { let px, py; if (reto) { const u = f === 'acelera' ? ((k * k * 6 + 1) - i * .05 * (1 + k)) % 1 : 0; px = cx - R + Math.max(0, u) * R * 2; py = cy; } else { const a = -Math.PI / 2 + k * k * 34 - i * .09 * (1 + k); px = cx + Math.cos(a) * R; py = cy + Math.sin(a) * R; } brilho(px, py, 13, corP, (1 - i / n) * .9); if (!i) bola(px, py, 5, '#fff', corP); }
    }
    if (f === 'voa') { const u = Math.min(1, t / .42); for (let i = 0; i < 10; i++) { const v = Math.max(0, u - i * .035); brilho(sai[0] + (tx - sai[0]) * v, sai[1] + (cy - sai[1]) * v, 15 - i, corP, 1 - i / 10); } }
    const alvo = missao ? missao.alvo : set.alvo;
    if (vai) { if (ehMol) grupo(repetir(m.r), tx, cy, W * .5, 0, 0); else nucleo(tx, cy, ...alvo); return; }
    const u = Math.min(1, t / 1.1);
    if (f === 'falha') { // bate e volta
      if (ehMol) grupo(repetir(m.r), tx, cy, W * .5, (1 - u) * 5, 0); else { nucleo(tx + Math.sin(t * 40) * (1 - u) * 4, cy, ...alvo); }
      const a = -2.35; brilho(tx - 30 + Math.cos(a) * u * W * .5, cy + Math.sin(a) * u * H * .8, 14, corP, 1 - u); return;
    }
    if (ehMol) {
      if (f === 'explode') { grupo(repetir(m.r), tx, cy, W * .5, 3, Math.sin(u * Math.PI) * 26 + 1); brilho(tx, cy, H * .5 * (1 - u), '#5ee7ff', (1 - u) * .8); }
      else grupo(repetir(m.p).concat(EXTRA[m.id] ? [D.DESENHO[EXTRA[m.id]]] : []), tx, cy, W * .54, Math.max(0, 3 - t * 6), 0);
      return;
    }
    const r = cena.r, ps = cena.nuc || (r && r.prods) || [], dois = ps.length > 1, afasta = dois ? Math.min(W * .15, 64) * (f === 'explode' ? u : 1) : 0;
    ps.slice(0, 2).forEach((p, i) => nucleo(tx + (dois ? (i ? 1 : -1) * afasta : 0), cy, p[0], p[1], 1 + (f === 'explode' ? Math.sin(u * Math.PI) * .18 : 0)));
    if (f === 'explode' || f === 'decai') brilho(tx, cy, H * .55 * (.4 + u), f === 'decai' ? '#c49bff' : '#ffd98c', (1 - u) * .9);
    // o que sai voando
    const voando = f === 'explode' && r ? Object.entries(r.saiu || {}).flatMap(([k, n]) => Array(n).fill(k)) : f === 'decai' ? [{a: 'a', b: 'e', c: 'e', n: 'n', p: 'p'}[cena.solta] || 'n'] : [];
    voando.slice(0, 8).forEach((k, i) => { const a = -.9 + i * 1.35, d = u * Math.max(W, H) * .5 + 14, px = tx + Math.cos(a) * d, py = cy + Math.sin(a) * d; x.globalAlpha = 1 - u * .85; if (k === 'a') nucleo(px, py, 2, 4, .55, false); else bola(px, py, k === 'e' ? 5 : 7, k === 'p' ? '#ffb0a0' : k === 'e' ? '#d8fbff' : '#e6f0fa', k === 'p' ? '#d8352a' : k === 'e' ? '#2fa8e8' : '#7389a0'); x.globalAlpha = 1; });
  }
  /* tela inicial: um anel com o feixe girando */
  function vitrine() {
    const cx = W / 2, cy = H * .5, R = Math.min(H * .36, W * .3), corP = '#5ee7ff'; maquina(cx, cy, R, false, corP);
    for (let i = 0; i < 26; i++) { const a = cena.giro * 9 - i * .07; brilho(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 12, i % 2 ? '#ff9d73' : corP, (1 - i / 26) * .8); }
    const l = salvo.nucleos.length ? salvo.nucleos[salvo.nucleos.length - 1].split(',').map(Number) : [79, 197]; nucleo(cx, cy - H * .05, l[0], l[1], .8);
  }
  U.quadro = function (agora, dt) { cena.t += dt; cena.giro += dt * .25; if (W < 2) medir(); desenhar(); };

  /* =====================================================================
     ENTRAR E SAIR
     ===================================================================== */
  U.abrir = function (z) {
    if (!raiz) montar();
    if (!aberto) {
      if (TP.LabUI && TP.LabUI.aberto()) TP.LabUI.fechar();
      aberto = true; TP.App.fecharInspecao(); TP.App.selecionar(null); TP.Explica.fecharDia(); if ($('caderno')) $('caderno').hidden = true;
      document.body.classList.add('modo-acel'); raiz.hidden = false; medir(); marcar(); painel(); som('neon');
    }
    if (z) { aba = 'atomos'; missao = null; if (!escolherAlvo(z)) { painel(); falaCena(`${TP.ELEMENTOS[z - 1].nome} se desfaz rápido demais para virar alvo. Escolha outro.`); } }
    if (U.aoMudar) U.aoMudar();
  };
  U.fechar = function () {
    if (!aberto) return; aberto = false; vez++; ocupado = false; cena.fase = 'parado'; res = null; $('acResultado').innerHTML = ''; raiz.classList.remove('tem-resultado'); TP.Explica.calar();
    document.body.classList.remove('modo-acel'); raiz.hidden = true; $('acModal').hidden = true; marcar(); if (U.aoMudar) U.aoMudar();
  };
  /* botão voltar do celular e tecla Esc: fecha a janela, o resultado, a missão e por fim o acelerador */
  U.voltar = function () {
    if (!aberto) return false;
    if (!$('acModal').hidden) $('acModal').hidden = true; else if (res) { limparResultado(); painel(); } else if (missao) { FAZ.voltar(); } else U.fechar();
    return true;
  };
  function marcar() { const lab = TP.LabUI && TP.LabUI.aberto(); $('irAcel').setAttribute('aria-pressed', aberto); $('irTabela').setAttribute('aria-pressed', !aberto && !lab); }
  U.iniciar = function () {
    $('irAcel').addEventListener('click', () => U.abrir());
    // Tabela, Laboratório e tudo que precisa da tabela fecham o acelerador antes
    document.addEventListener('click', e => { if (aberto && e.target.closest('#irTabela,#irLab,#btAbrirLab,[data-acao=jogo],[data-acao=tour],[data-acao=verNaTabela],[data-dia],[data-recriar],[data-exp]')) U.fechar(); }, true);
    window.addEventListener('keydown', e => {
      if (!aberto) return; const outra = ['ajuda', 'caderno', 'tour', 'atomo', 'dicionario'].some(id => $(id) && !$(id).hidden) || !$('glosPop').hidden || !$('aprenderMenu').hidden;
      if (outra) return; if (e.key === 'Escape') { U.voltar(); e.stopImmediatePropagation(); }
      else if (e.key === 'Enter' && !e.target.closest('button,select')) { if (comFeixe()) disparar(); e.stopImmediatePropagation(); } else if (['Delete', '/'].includes(e.key)) e.stopImmediatePropagation();
    }, true);
  };
})();
