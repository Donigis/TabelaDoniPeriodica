/* =====================================================================
   RECURSOS AVANÇADOS — cores vivas, busca, colorir por propriedade,
   relevo 3D, formatos, linha do tempo e espectros.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const P = TP.Pro = {};
  const $ = id => document.getElementById(id);
  const ler = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const num = (v, d = 2) => v === null || v === undefined ? '—' : v.toLocaleString('pt-BR', {maximumFractionDigits: d});

  /* paleta vibrante das famílias */
  const VIVAS = {alcalino:'#ff7a00', alcalinoterroso:'#ff2438', transicao:'#ff1f9c', postransicao:'#10e56b', metaloide:'#00e5d4',
    naometal:'#b4f500', halogenio:'#ffd000', nobre:'#8b4dff', lantanideo:'#1f9bff', actinideo:'#e43bff', desconhecido:'#8d9ab8'};
  Object.entries(VIVAS).forEach(([k, c]) => { TP.FAMILIAS[k].cor = c; });

  P.estilo = ler('tp3d.estilo', 'vivo');

  /* ---------------- dados complementares ---------------- */
  const CORRIGE = {'Humphrey':'Humphry', 'Ramsey':'Ramsay', 'Priestly':'Priestley', 'Fredrich':'Friedrich', 'Gustov Kirchoff':'Gustav Kirchhoff', 'Kirchoff':'Kirchhoff', 'Tompson':'Thompson', 'Tenant':'Tennant', 'Hatchet':'Hatchett', 'Langet':'Langlet', 'Derey':'Perey', 'Émillo':'Emilio', 'Aver von':'Auer von',
    ' and ':' e ', ', et al':' e equipe', 'U of Calif':'Universidade da Califórnia', 'Heavy Ion Research Laboratory (HIRL)':'Laboratório GSI (Alemanha)', 'GSI Helmholtz Centre for Heavy Ion Research':'Laboratório GSI (Alemanha)',
    'Soviet Nuclear Research/ U. of Cal at Berkeley':'Dubna (URSS) e Berkeley (EUA)', 'Joint Institute for Nuclear Research':'Laboratório de Dubna (Rússia)', 'Oak Ridge National Laboratory':' Oak Ridge (EUA)', 'Lawrence Livermore National Laboratory':'Livermore (EUA) e Dubna (Rússia)', 'RIKEN':'RIKEN (Japão)'};
  P.dados = function (el) {
    const [ano, quem, en, dens, raio, ie, ox, abund] = TP.EXTRA[el.z];
    let q = quem || null;
    const antigo = q && /ancients/i.test(q);
    if (q) { Object.entries(CORRIGE).forEach(([a, b]) => { q = q.split(a).join(b); }); }
    return {ano: antigo ? null : ano, antigo, quem: antigo ? null : q, en, dens, raio, ie, ox, abund};
  };
  const blocoDe = el => el.s === 'He' ? 's' : (el.fam === 'lantanideo' || el.fam === 'actinideo') ? 'f' : el.grupo <= 2 ? 's' : el.grupo <= 12 ? 'd' : 'p';

  P.linhasFicha = function (el) {
    const d = P.dados(el);
    const val = TP.VALENCIA[el.s] !== undefined ? TP.VALENCIA[el.s] : el.camadas[el.camadas.length - 1];
    const l = [
      ['Bloco', blocoDe(el)],
      [TP.VALENCIA[el.s] !== undefined ? 'Elétrons de valência' : 'Elétrons na última camada', val],
      ['Eletronegatividade (Pauling)', num(d.en)],
      ['Densidade', d.dens === null ? '—' : num(d.dens, d.dens < .1 ? 5 : 2) + ' g/cm³' + (TP.DENS_PREVISTA(el.z) ? ' (previsão)' : '')],
      ['Raio atômico', d.raio === null ? '—' : num(d.raio, 0) + ' pm'],
      ['1ª energia de ionização', d.ie === null ? '—' : num(d.ie) + ' eV'],
      ['Estados de oxidação', d.ox.length ? d.ox.map(o => o > 0 ? '+' + o : '−' + Math.abs(o)).join(', ') : '—'],
      ['Abundância na crosta', d.abund === null ? '—' : (d.abund < 1e-6 ? 'menos de 0,000001' : num(d.abund, d.abund < 1 ? 6 : 1)) + ' mg/kg'],
      ['Descoberta', d.antigo ? 'Antiguidade' : d.ano || '—']
    ];
    if (d.quem) l.push(['Descobridor(es)', d.quem]);
    return l.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('');
  };

  /* ---------------- colorir por propriedade ---------------- */
  const RAMPA = ['#3a2bff', '#0096ff', '#00e6c3', '#6dff2e', '#ffe600', '#ff8a00', '#ff1f4b'];
  function rampa(k) {
    const x = Math.max(0, Math.min(.9999, k)) * (RAMPA.length - 1), i = Math.floor(x);
    return '#' + new THREE.Color(RAMPA[i]).lerp(new THREE.Color(RAMPA[i + 1]), x - i).getHexString();
  }
  const MODOS = P.MODOS = {
    familia: {nome: 'Família'},
    bloco: {nome: 'Bloco (s, p, d, f)', cat: blocoDe, cats: {s: ['#ff2e63', 'Bloco s'], p: ['#10e56b', 'Bloco p'], d: ['#1f9bff', 'Bloco d'], f: ['#ffc400', 'Bloco f']}},
    estado: {nome: 'Estado físico (temperatura)', cat: el => TP.estadoEm(el, P.T), cats: {solido: ['#ff2e93', 'Sólido'], liquido: ['#00b3ff', 'Líquido'], gas: ['#7dff3a', 'Gás'], desconhecido: ['#76819c', 'Desconhecido']}},
    en: {nome: 'Eletronegatividade', v: el => P.dados(el).en, un: ''},
    raio: {nome: 'Raio atômico', v: el => P.dados(el).raio, un: ' pm'},
    ie: {nome: '1ª energia de ionização', v: el => P.dados(el).ie, un: ' eV'},
    dens: {nome: 'Densidade', v: el => P.dados(el).dens, un: ' g/cm³', escala: v => Math.log10(v)},
    massa: {nome: 'Massa atômica', v: el => el.massaNum, un: ' u'},
    fusao: {nome: 'Ponto de fusão', v: el => el.pf, un: ' °C'},
    ebul: {nome: 'Ponto de ebulição', v: el => el.pe, un: ' °C'},
    abund: {nome: 'Abundância na crosta', v: el => P.dados(el).abund, un: ' mg/kg', escala: v => Math.log10(Math.max(v, 1e-12))},
    ano: {nome: 'Ano da descoberta', v: el => { const d = P.dados(el); return d.antigo ? 1650 : d.ano; }, un: ''}
  };
  let modo = 'familia', relevo = false, anoLimite = 2016, tocando = null;
  P.T = 298.15;
  P.temperatura = T => { P.T = T; if (modo === 'estado') pintar(); };

  function pintar() {
    const M = MODOS[modo], leg = $('legenda');
    let cor = el => TP.FAMILIAS[el.fam].cor, alt = () => 0;
    leg.innerHTML = '';
    if (M.cat) {
      cor = el => M.cats[M.cat(el)][0];
      const ordem = Object.keys(M.cats);
      alt = el => (ordem.indexOf(M.cat(el)) + 1) / ordem.length;
      leg.innerHTML = ordem.map(k => `<span class="leg-cat"><i style="--c:${M.cats[k][0]}"></i>${M.cats[k][1]}</span>`).join('');
    } else if (M.v) {
      const esc0 = M.escala || (v => v);
      const vals = TP.ELEMENTOS.map(M.v).filter(v => v !== null && v !== undefined);
      const min = Math.min(...vals), max = Math.max(...vals), a = esc0(min), b = esc0(max);
      const k = el => { const v = M.v(el); return v === null || v === undefined ? null : (esc0(v) - a) / (b - a || 1); };
      cor = el => k(el) === null ? '#3d465c' : rampa(k(el));
      alt = el => k(el) === null ? 0 : .06 + .94 * k(el);
      const rot = v => modo === 'abund' && v < 1e-6 ? 'quase zero' : modo === 'ano' ? (v === 1650 ? 'Antiguidade' : v) : num(v, Math.abs(v) < .01 ? 6 : 2) + M.un;
      leg.innerHTML = `<span>${rot(min)}</span><b style="background:linear-gradient(90deg,${RAMPA.join(',')})"></b><span>${rot(max)}</span><span class="leg-nd"><i></i>sem dado</span>`;
    } else if (relevo) {
      alt = el => el.periodo / 7;
    }
    leg.hidden = !leg.innerHTML;
    $('tempo').hidden = modo !== 'ano';
    TP.Tabela.reenquadrar();
    TP.Tabela.pintar(cor, relevo ? alt : null, modo === 'ano' ? el => { const d = P.dados(el); return !d.antigo && (d.ano || 9999) > anoLimite; } : null);
  }
  function definirAno(a) {
    anoLimite = a; $('anoFaixa').value = a;
    const n = TP.ELEMENTOS.filter(el => { const d = P.dados(el); return d.antigo || (d.ano || 9999) <= a; }).length;
    const novos = TP.ELEMENTOS.filter(el => P.dados(el).ano === a).map(el => el.nome);
    $('anoTxt').innerHTML = `<b>${a}</b> · ${n} elementos conhecidos${novos.length ? ' · <em>' + esc(novos.slice(0, 4).join(', ')) + '</em>' : ''}`;
    pintar();
  }
  function parar() { clearInterval(tocando); tocando = null; $('anoPlay').textContent = '▶ Viajar no tempo'; }
  function tocar() {
    if (tocando) return parar();
    let a = anoLimite >= 2016 ? 1660 : anoLimite;
    $('anoPlay').textContent = '❚❚ Pausar';
    tocando = setInterval(() => {
      const antes = a; a = Math.min(2016, a + 1);
      while (a < 2016 && !TP.ELEMENTOS.some(el => P.dados(el).ano === a)) a++;
      definirAno(a);
      if (a !== antes && TP.ELEMENTOS.some(el => P.dados(el).ano === a)) TP.Som.vidro(.7 + (a - 1650) / 500);
      if (a >= 2016) parar();
    }, 260);
  }

  /* ---------------- busca ---------------- */
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  function buscar(q) {
    q = norm(q);
    if (!q) return [];
    if (/^\d+$/.test(q)) return TP.ELEMENTOS.filter(e => String(e.z).startsWith(q)).slice(0, 7);
    const nota = e => norm(e.s) === q ? 0 : norm(e.nome) === q ? 1 : norm(e.nome).startsWith(q) ? 2 : norm(e.s).startsWith(q) ? 3 : norm(e.nome).includes(q) ? 4 : 9;
    return TP.ELEMENTOS.filter(e => nota(e) < 9).sort((a, b) => nota(a) - nota(b) || a.z - b.z).slice(0, 7);
  }
  function ligarBusca() {
    const campo = $('busca'), lista = $('buscaLista');
    let res = [], i = 0;
    const desenhar = () => {
      lista.innerHTML = res.map((e, k) => `<li role="option" aria-selected="${k === i}" data-z="${e.z}" style="--c:${TP.FAMILIAS[e.fam].cor}"><b>${e.s}</b><span>${esc(e.nome)}</span><small>${e.z}</small></li>`).join('') || (campo.value ? '<li class="vazio">Nenhum elemento encontrado</li>' : '');
      lista.hidden = !lista.innerHTML;
    };
    const ir = e => { if (!e) return; campo.value = ''; res = []; desenhar(); campo.blur(); TP.App.selecionar(e); TP.App.inspecionar(e); TP.Som.vidro(1.2); };
    campo.addEventListener('input', () => { res = buscar(campo.value); i = 0; desenhar(); });
    campo.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown') { i = Math.min(res.length - 1, i + 1); desenhar(); ev.preventDefault(); }
      else if (ev.key === 'ArrowUp') { i = Math.max(0, i - 1); desenhar(); ev.preventDefault(); }
      else if (ev.key === 'Enter') { ev.stopPropagation(); ir(res[i]); }
      else if (ev.key === 'Escape') { ev.stopPropagation(); campo.value = ''; res = []; desenhar(); campo.blur(); }
    });
    campo.addEventListener('blur', () => setTimeout(() => { lista.hidden = true; }, 180));
    lista.addEventListener('pointerdown', ev => { const li = ev.target.closest('[data-z]'); if (li) { ev.preventDefault(); ir(TP.ELEMENTOS[li.dataset.z - 1]); } });
    window.addEventListener('keydown', ev => { if (ev.key === '/' && !(ev.target.closest && ev.target.closest('input,textarea,select'))) { ev.preventDefault(); campo.focus(); } });
  }

  /* ---------------- espectro ---------------- */
  function corDaLuz(l) {
    let r = 0, g = 0, b = 0;
    if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; }
    else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; }
    else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
    const f = l < 420 ? .45 + .55 * (l - 380) / 40 : l > 700 ? .45 + .55 * (750 - l) / 50 : 1;
    const c = v => Math.round(255 * Math.pow(Math.max(0, v * f), .8));
    return `${c(r)},${c(g)},${c(b)}`;
  }
  let tipoEspectro = 'emissao';
  P.htmlEspectro = function (el) {
    const L = TP.ESPECTROS[el.z];
    if (!L) return `<section class="espectro"><h3>Espectro atômico</h3><p class="nota">Não há linhas visíveis medidas com intensidade para este elemento no banco do NIST.</p></section>`;
    return `<section class="espectro"><h3>Espectro atômico <small>${L.length} linhas · dados NIST</small></h3>
      <div class="ins-modo"><button type="button" data-esp="emissao" class="${tipoEspectro === 'emissao' ? 'ativo' : ''}">Emissão</button><button type="button" data-esp="absorcao" class="${tipoEspectro === 'absorcao' ? 'ativo' : ''}">Absorção</button></div>
      <canvas id="espCanvas" width="640" height="150" aria-label="Espectro de ${esc(el.nome)}"></canvas>
      <div class="esp-escala"><span>380 nm</span><span id="espLeitura">passe o mouse sobre as linhas</span><span>750 nm</span></div>
      <button type="button" class="ins-acao som" data-ouvir="1">♪ Ouvir a luz deste elemento</button></section>`;
  };
  P.desenharEspectro = function (el) {
    const cv = $('espCanvas'), L = TP.ESPECTROS[el.z];
    if (!cv || !L) return;
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, px = l => (l - 380) / 370 * W;
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    if (tipoEspectro === 'emissao') {
      x.globalCompositeOperation = 'lighter';
      L.forEach(([l, i]) => {
        const k = Math.pow(i / 1000, .4), c = corDaLuz(l), p = px(l);
        const g = x.createLinearGradient(p - 9, 0, p + 9, 0);
        g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(.5, `rgba(${c},${.55 * k})`); g.addColorStop(1, `rgba(${c},0)`);
        x.fillStyle = g; x.fillRect(p - 9, 0, 18, H);
        x.fillStyle = `rgba(${c},${Math.min(1, .25 + k)})`; x.fillRect(p - 1.2, 0, 2.4, H);
      });
    } else {
      for (let p = 0; p < W; p++) { x.fillStyle = `rgb(${corDaLuz(380 + p / W * 370)})`; x.fillRect(p, 0, 1, H); }
      L.forEach(([l, i]) => { x.fillStyle = `rgba(0,0,0,${Math.min(1, .3 + Math.pow(i / 1000, .4))})`; x.fillRect(px(l) - 1.4, 0, 2.8, H); });
    }
    cv.onpointermove = ev => {
      const r = cv.getBoundingClientRect(), l = 380 + (ev.clientX - r.left) / r.width * 370;
      let m = null; L.forEach(q => { if (Math.abs(q[0] - l) < 4 && (!m || Math.abs(q[0] - l) < Math.abs(m[0] - l))) m = q; });
      $('espLeitura').textContent = m ? `linha em ${num(m[0])} nm` : `${Math.round(l)} nm`;
    };
  };
  /* cada linha vira um som: a frequência da luz, 40 oitavas abaixo */
  let audio = null;
  function ouvir(el) {
    if (TP.Som.mudo || !TP.ESPECTROS[el.z]) return;
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const fortes = [...TP.ESPECTROS[el.z]].sort((a, b) => b[1] - a[1]).slice(0, 8).sort((a, b) => b[0] - a[0]);
    const t0 = audio.currentTime + .05;
    fortes.forEach(([l, i], k) => {
      const f = 2.998e17 / l / Math.pow(2, 40), v = .03 + .07 * Math.sqrt(i / 1000);
      [[t0 + k * .22, .5], [t0 + fortes.length * .22 + .15, 2.2]].forEach(([ini, dur], acorde) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(.0001, ini); g.gain.exponentialRampToValueAtTime(acorde ? v * .6 : v, ini + .03); g.gain.exponentialRampToValueAtTime(.0001, ini + dur);
        o.connect(g).connect(audio.destination); o.start(ini); o.stop(ini + dur + .05);
      });
    });
  }

  /* ---------------- nuvem de elétrons (controles da ficha) ---------------- */
  P.orbital = 'auto';
  P.escolhaPadrao = el => { const s = TP.Orbitais.subcamadas(el); const u = s[s.length - 1]; const alvo = [...s].reverse().find(x => x.l > 0 && x.e < 2 * (2 * x.l + 1)) || u; return {sub: alvo.nome, m: 0}; };
  P.htmlOrbitais = function (el) {
    const subs = TP.Orbitais.subcamadas(el), e = P.orbital;
    const atual = e === 'todos' ? null : subs.find(s => s.nome === e.sub);
    return `<section class="orbitais"><h3>Subcamadas ocupadas</h3><div class="chips">
      <button type="button" data-orb="todos" class="${e === 'todos' ? 'ativo' : ''}">Átomo inteiro</button>
      ${subs.map(s => `<button type="button" data-orb="${s.nome}" class="${atual && atual.nome === s.nome ? 'ativo' : ''}">${s.nome}<sup>${s.e}</sup></button>`).join('')}</div>
      ${atual && atual.l > 0 ? `<h3>Orientação do orbital</h3><div class="chips">${TP.Orbitais.lista(atual.l).map(([n, m]) => `<button type="button" data-orbm="${m}" class="${e.m === m ? 'ativo' : ''}">${atual.n}${n}</button>`).join('')}</div>` : ''}
      <p class="nota">${e === 'todos' ? 'Cores = camadas. Distâncias comprimidas para mostrar as camadas internas.' : '<i style="color:#00e5ff">●</i> fase positiva · <i style="color:#ff2bd6">●</i> fase negativa.'} Modelo aproximado (orbitais do tipo hidrogênio).</p></section>`;
  };

  /* cliques dentro da ficha de inspeção; devolve true se tratou */
  P.clique = function (ev, el, redesenhar) {
    const b = ev.target.closest('button'); if (!b) return false;
    if (b.dataset.esp) { tipoEspectro = b.dataset.esp; redesenhar(); return true; }
    if (b.dataset.ouvir) { ouvir(el); return true; }
    if (b.dataset.orb) {
      P.orbital = b.dataset.orb === 'todos' ? 'todos' : {sub: b.dataset.orb, m: 0};
      TP.Tabela.vista('nuvem', P.orbital); redesenhar(); return true;
    }
    if (b.dataset.orbm !== undefined && P.orbital !== 'todos') { P.orbital = {sub: P.orbital.sub, m: +b.dataset.orbm}; TP.Tabela.vista('nuvem', P.orbital); redesenhar(); return true; }
    return false;
  };

  /* ---------------- barra de ferramentas ---------------- */
  P.iniciar = function () {
    $('corPor').innerHTML = Object.entries(MODOS).map(([k, m]) => `<option value="${k}">${m.nome}</option>`).join('');
    $('corPor').addEventListener('change', e => { parar(); modo = e.target.value; if (modo === 'ano') definirAno(2016); else pintar(); TP.Som.vidro(1.1); e.target.blur(); });
    $('formatos').addEventListener('click', e => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      $('formatos').querySelectorAll('button').forEach(x => x.classList.toggle('ativo', x === b));
      TP.App.fecharInspecao();
      TP.Tabela.formato(b.dataset.f, relevo); TP.Som.vidro(.9);
    });
    $('btRelevo').addEventListener('click', () => {
      relevo = !relevo; $('btRelevo').classList.toggle('ativo', relevo); $('btRelevo').setAttribute('aria-pressed', relevo);
      TP.App.fecharInspecao(); pintar(); TP.Tabela.formato(null, relevo); TP.Som.vidro(.8);
    });
    const rotuloEstilo = () => { const b = $('btEstilo'), v = P.estilo === 'vivo'; b.textContent = v ? 'Cores vivas' : 'Vidro cristal'; b.classList.toggle('ativo', v); };
    $('btEstilo').addEventListener('click', () => { P.estilo = P.estilo === 'vivo' ? 'cristal' : 'vivo'; gravar('tp3d.estilo', P.estilo); rotuloEstilo(); TP.Tabela.estilo(); });
    $('anoFaixa').addEventListener('input', e => { parar(); definirAno(+e.target.value); });
    $('anoPlay').addEventListener('click', tocar);
    rotuloEstilo(); ligarBusca(); pintar();
  };
})();
