/* =====================================================================
   CENA PRINCIPAL — os 118 cubos de vidro de vitrine de museu
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const T3 = TP.Tabela = {};
  const S = 1.14, OFF_Y = .2;
  let renderer, scene, camera, controls, composer, bloom, palco, canvas;
  let cubos = [], vidros = [], hover = null, selecionado = null, inspecao = null, tween = null;
  let raycaster, ptr, IDENT, normal;
  let temperatura = 298.15, filtroAtual = null, qualidade = 'alta';

  T3.init = function () {
    const L = TP.LIB;
    raycaster = new THREE.Raycaster(); ptr = new THREE.Vector2();
    palco = document.getElementById('palco'); canvas = document.getElementById('cena');
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#05070d', .012);
    scene.environment = TP.V.ambienteEstudio(renderer);
    camera = new THREE.PerspectiveCamera(42, 1, .1, 400);
    camera.position.set(0, .6, 21);
    controls = new L.OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 3; controls.maxDistance = 60;
    controls.screenSpacePanning = true; controls.rotateSpeed = .6; controls.zoomSpeed = .9;
    controls.mouseButtons = {LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN};

    // Iluminação de vitrine de museu: hemisfério sutil + principal quente + preenchimento frio + contorno superior
    scene.add(new THREE.HemisphereLight('#c4dcff', '#1b202b', .45));
    const key = new THREE.DirectionalLight('#fff2df', .85); key.position.set(10, 14, 16); scene.add(key);
    const fill = new THREE.DirectionalLight('#b2d4ff', .42); fill.position.set(-14, 6, 12); scene.add(fill);
    const rim = new THREE.DirectionalLight('#d8f0ff', .48); rim.position.set(0, 10, -14); scene.add(rim);

    fundo(); piso();
    TP.V.init();
    construirCubos();
    marcadoresSerieF();

    composer = new L.EffectComposer(renderer);
    composer.addPass(new L.RenderPass(scene, camera));
    // Limiar HDR calibrado para destacar gases nobres, núcleos sintéticos e incandescência sem estourar metais
    bloom = new L.UnrealBloomPass(new THREE.Vector2(512, 512), .58, .42, 1.38);
    composer.addPass(bloom);
    composer.addPass(new L.OutputPass());

    new ResizeObserver(redimensionar).observe(palco);
    redimensionar();
    eventos();
    T3.definirTemperatura(298.15);
  };

  function redimensionar() {
    const w = palco.clientWidth, h = palco.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h;
    const largura = 18 * S + 1.5, vFov = camera.fov * Math.PI / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const vis = id => { const n = document.getElementById(id); return n && !n.hidden; };
    const topoPx = vis('tempo') ? 150 : vis('legenda') ? 88 : 56, basePx = (document.getElementById('filtros').offsetHeight || 80) + 16;
    const dist = Math.max(14, (largura / 2) / Math.tan(hFov / 2), (11.7 / 2) / Math.tan(vFov / 2) * h / Math.max(200, h - topoPx - basePx));
    // com a ficha aberta no celular, a amostra fica no pedaço livre da tela (em cima, ou à esquerda se deitado)
    const ficha = inspecao && TP.Abas && TP.Abas.movel(), deitado = ficha && w > h;
    camera.setViewOffset(w, h, deitado ? w * .29 : 0, ficha ? (deitado ? 0 : h * .32) : (basePx - topoPx) / 2, w, h);
    const d0 = dist + .5;
    if (!inspecao && (!T3._distBase || Math.abs(d0 - T3._distBase) > .3)) { camera.position.sub(controls.target).setLength(d0).add(controls.target); T3._distBase = d0; }
    camera.updateProjectionMatrix();
    TP.V.uniformesGlobais.uScale.value = h / 2;
  }

  /* ---------- fundo espacial/laboratorial ---------- */
  function fundo() {
    const geo = new THREE.SphereGeometry(180, 48, 24);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uTime: TP.V.uniformesGlobais.uTime},
      vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; uniform float uTime;
        float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
        float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        float fbm(vec3 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
        void main(){ vec3 p=vP; float y=p.y*.5+.5;
          vec3 c=mix(vec3(.012,.016,.03),vec3(.02,.035,.07),y);
          float neb=fbm(p*2.4+vec3(0.,uTime*.004,0.));
          c+=vec3(.05,.11,.2)*smoothstep(.45,.85,neb)*.8;
          c+=vec3(.16,.06,.2)*smoothstep(.55,.95,fbm(p*3.1+7.))*.45;
          gl_FragColor=vec4(c,1.); }`
    });
    scene.add(new THREE.Mesh(geo, mat));
    const n = 1800, pos = new Float32Array(n * 3), R = TP.V.seeded(9);
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, r = 120 + R() * 50; pos[i * 3] = Math.sqrt(1 - u * u) * Math.cos(a) * r; pos[i * 3 + 1] = u * r; pos[i * 3 + 2] = Math.sqrt(1 - u * u) * Math.sin(a) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({color: '#cfe3ff', size: .35, sizeAttenuation: true, transparent: true, opacity: .75, fog: false, depthWrite: false})));
  }

  function piso() {
    const geo = new THREE.PlaneGeometry(140, 140); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW;
        void main(){ vec2 g=abs(fract(vW.xz/1.14-.5)-.5)/fwidth(vW.xz/1.14); float l=1.-min(min(g.x,g.y),1.);
          vec2 g2=abs(fract(vW.xz/5.7-.5)-.5)/fwidth(vW.xz/5.7); float l2=1.-min(min(g2.x,g2.y),1.);
          float f=exp(-length(vW.xz)*.055); gl_FragColor=vec4(vec3(.35,.7,1.),(l*.12+l2*.25)*f); }`,
      extensions: {derivatives: true}
    });
    const m = new THREE.Mesh(geo, mat); m.position.y = -8.6; scene.add(m);
  }

  /* ---------- cubos ---------- */
  function matCor(cor, lado) {
    return new THREE.ShaderMaterial({
      uniforms: {uCor: {value: new THREE.Color(cor)}, uOp: {value: 1}, uLado: {value: lado}},
      vertexShader: 'varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uCor; uniform float uOp,uLado; varying vec2 vU; varying vec3 vN;
        void main(){ vec2 q=abs(vU-.5)*2.; float borda=pow(max(q.x,q.y),3.);
          float luz=.62+.38*clamp(dot(normalize(vN),normalize(vec3(.3,.8,.6)))*uLado+.35,0.,1.);
          vec3 c=uCor*luz*(.55+.75*borda)+vec3(.22)*pow(borda,4.);
          c=mix(c,c*c,.25);
          gl_FragColor=vec4(c,(.56+.36*borda)*uOp);
          #include <colorspace_fragment>
        }`,
      side: lado < 0 ? THREE.BackSide : THREE.FrontSide, transparent: true, depthWrite: false
    });
  }

  function construirCubos() {
    const L = TP.LIB;
    const geoVidro = new L.RoundedBoxGeometry(1, 1, 1, 3, .075);
    const geoArestas = new THREE.EdgesGeometry(new L.RoundedBoxGeometry(1.004, 1.004, 1.004, 2, .075), 30);
    const geoRotulo = new THREE.PlaneGeometry(.94, .94);
    const geoColuna = new THREE.BoxGeometry(.9, .9, 1); geoColuna.translate(0, 0, -.5);

    // Cubo acrílico/vidro óptico de museu: ultra limpo para destacar as amostras reais no interior
    const vidroBase = new THREE.MeshPhysicalMaterial({
      color: '#0e1d2e', metalness: 0, roughness: .035, transparent: true, opacity: .18, envMapIntensity: 1.3,
      clearcoat: .85, clearcoatRoughness: .04, specularIntensity: .9, ior: 1.5, depthWrite: false
    });
    const pedMat = new THREE.MeshPhysicalMaterial({
      color: '#191f28', metalness: .72, roughness: .28, clearcoat: .65, envMapIntensity: 1.3,
      roughnessMap: TP.V.T.torneado, bumpMap: TP.V.T.torneado, bumpScale: .003
    });

    TP.ELEMENTOS.forEach(el => {
      const grp = new THREE.Group();
      // Série f (lantanídeos/actinídeos) logo abaixo da tabela, no MESMO plano dos demais cubos:
      // antes ficava 0,55 à frente e inclinada, o que pela perspectiva fazia os cubos parecerem
      // maiores, sobrepostos e deslocados em relação às colunas de cima.
      const f = el.lin >= 9;
      const x = (el.col - 9.5) * S, y = (5 - (f ? el.lin - .5 : el.lin)) * S + OFF_Y;
      grp.position.set(x, y, 0);
      const vMat = vidroBase.clone();
      const vidro = new THREE.Mesh(geoVidro, vMat); vidro.renderOrder = 3; vidro.userData.z = el.z;
      const aMat = new THREE.LineBasicMaterial({color: new THREE.Color(TP.FAMILIAS[el.fam].cor), transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false});
      const arestas = new THREE.LineSegments(geoArestas, aMat); arestas.renderOrder = 4;
      const rMat = new THREE.MeshBasicMaterial({map: TP.V.rotulo(el), transparent: true, depthWrite: false, toneMapped: false});
      const rotulo = new THREE.Mesh(geoRotulo, rMat); rotulo.position.z = .503; rotulo.renderOrder = 5;
      const ped = new THREE.Mesh(TP.V.G.pedestal, pedMat); ped.position.y = -.448;
      // Amostra um pouco menor e mais baixa: deixa a parte de cima do cubo livre para o símbolo
      const conteudo = new THREE.Group(); conteudo.scale.setScalar(1.1); conteudo.position.y = -.055;
      const fundoCor = new THREE.Mesh(geoVidro, matCor(TP.FAMILIAS[el.fam].cor, -1)); fundoCor.scale.setScalar(.965); fundoCor.renderOrder = 0;
      const coluna = new THREE.Mesh(geoColuna, matCor(TP.FAMILIAS[el.fam].cor, 1)); coluna.visible = false; coluna.renderOrder = 0;
      fundoCor.visible = TP.Pro.estilo === 'vivo';
      grp.add(vidro, arestas, rotulo, ped, conteudo, fundoCor, coluna);
      scene.add(grp);
      const c = {
        el, grp, vidro, vMat, arestas, aMat, rotulo, rMat, ped, conteudo, estado: null, cache: {}, amostra: null,
        base: grp.position.clone(), baseRotX: grp.rotation.x, pos: grp.position.clone(), quat: grp.quaternion.clone(), qAtual: grp.quaternion.clone(),
        casa: grp.position.clone(), casaQ: grp.quaternion.clone(),
        fundoCor, coluna, cor: new THREE.Color(TP.FAMILIAS[el.fam].cor), corAlvo: new THREE.Color(TP.FAMILIAS[el.fam].cor),
        alt: 0, altAlvo: 0, oculto: false, hover: 0, hoverAlvo: 0, dim: 0, dimAlvo: 0, dest: 0, destAlvo: 0, insp: 0, inspAlvo: 0,
        bohr: null, modoBohr: false, fase: Math.random() * 6.28
      };
      cubos.push(c); vidros.push(vidro);
    });
  }

  function marcadoresSerieF() {
    const marcas = new THREE.Group(); marcas.name = 'marcas'; scene.add(marcas);
    [[6, '57–71'], [7, '89–103']].forEach(([lin, txt]) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
      x.strokeStyle = 'rgba(180,220,255,.35)'; x.setLineDash([10, 8]); x.lineWidth = 3; x.strokeRect(16, 16, 224, 224);
      x.fillStyle = 'rgba(200,230,255,.7)'; x.font = '600 44px Sora, sans-serif'; x.textAlign = 'center'; x.fillText(txt, 128, 140);
      x.font = '400 22px Sora, sans-serif'; x.fillText(lin === 6 ? 'Lantanídeos' : 'Actinídeos', 128, 180);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}));
      m.position.set((3 - 9.5) * S, (5 - lin) * S + OFF_Y, 0); marcas.add(m);
    });
  }

  /* ---------- estados físicos e temperatura ---------- */
  function deveMostrarPedestal(c) {
    if (!c.amostra) return false;
    if (typeof c.amostra.userData.usarPedestal === 'boolean') return c.amostra.userData.usarPedestal;
    return c.estado === 'solido' || c.estado === 'desconhecido';
  }

  function trocarAmostra(c, est) {
    if (c.estado === est) return;
    if (c.amostra) c.conteudo.remove(c.amostra);
    if (!c.cache[est]) {
      const a = TP.V.createElementSpecimen(c.el, est);
      a.userData.mats.forEach(m => {
        m.userData.e0 = m.emissive ? m.emissive.clone() : null;
        m.userData.ei0 = m.emissiveIntensity;
      });
      c.cache[est] = a; guardarCristais(a);
    }
    c.amostra = c.cache[est];
    c.conteudo.add(c.amostra);
    c.estado = est;
    c.ped.visible = (!c.modo || c.modo === 'esp') && deveMostrarPedestal(c);
  }

  T3.definirTemperatura = function (T) {
    temperatura = T;
    const brilho = TP.V.corpoNegro(Math.max(1000, T), new THREE.Color());
    const k = Math.min(1.3, Math.max(0, (T - 798) / 1700));
    const cont = {solido: 0, liquido: 0, gas: 0, desconhecido: 0};
    cubos.forEach(c => {
      const est = TP.estadoEm(c.el, T); cont[est]++;
      trocarAmostra(c, est);
      c.amostra.userData.mats.forEach(m => {
        if (!m.emissive) return;
        if (k > 0 && (est === 'solido' || est === 'liquido')) {
          m.emissive.copy(brilho);
          m.emissiveIntensity = k;
        } else if (m.userData.e0) {
          m.emissive.copy(m.userData.e0);
          m.emissiveIntensity = m.userData.ei0;
        }
      });
      const gm = c.amostra.userData.gasMat;
      if (gm) {
        if (!gm.userData.c0) gm.userData.c0 = gm.uniforms.uColor.value.clone();
        const kk = c.el.metal ? Math.min(1, Math.max(0, (T - 1200) / 2500)) : 0;
        gm.uniforms.uColor.value.copy(gm.userData.c0).lerp(brilho, kk);
        gm.uniforms.uSpeed.value = .6 + Math.min(2.2, T / 1500);
      }
    });
    if (filtroAtual && filtroAtual.tipo === 'estado') T3.filtrar(filtroAtual);
    return cont;
  };

  /* ---------- cores, relevo, formatos e estilo ---------- */
  let formatoAtual = 'tabela', relevoAtivo = false;
  const PROF = 3.2;
  T3.reenquadrar = () => redimensionar();
  T3.pintar = function (cor, altura, oculto) {
    cubos.forEach(c => {
      c.corAlvo.set(cor(c.el));
      c.altAlvo = altura ? altura(c.el) : 0;
      c.oculto = oculto ? oculto(c.el) : false;
    });
  };

  function destino(c, i, f) {
    const e = c.el, q = new THREE.Quaternion(), p = new THREE.Vector3();
    const olhar = dir => q.setFromRotationMatrix(new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
    if (f === 'helice') {
      const a = i / 18 * Math.PI * 2, R = 4.4;
      p.set(Math.sin(a) * R, 5.6 - i * .098, Math.cos(a) * R); olhar(new THREE.Vector3(p.x, 0, p.z));
    } else if (f === 'esfera') {
      const y = 1 - (i + .5) / 118 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      p.set(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(5.8); olhar(new THREE.Vector3(p.x, 0, p.z));
    } else if (f === 'espiral') {
      const P0 = [1, 3, 11, 19, 37, 55, 87, 119], n = e.periodo, k = (e.z - P0[n - 1]) / (P0[n] - P0[n - 1]);
      const a = k * Math.PI * 2 - Math.PI / 2, r = 1.3 + (n - 1 + k) * .84;
      p.set(Math.cos(a) * r * 1.32, -Math.sin(a) * r * .82, 0);
    } else if (f === 'blocos') {
      const bl = (e.fam === 'lantanideo' || e.fam === 'actinideo') ? 'f' : e.s === 'He' || e.grupo <= 2 ? 's' : e.grupo <= 12 ? 'd' : 'p';
      const lin = e.periodo;
      let col;
      if (bl === 's') col = e.s === 'He' ? 1 : e.grupo - 1;
      else if (bl === 'p') col = e.grupo - 13;
      else if (bl === 'd') col = e.grupo === null ? 0 : e.grupo - 3;
      else col = (e.z - 57) % 32;
      const centro = {s: [-8.3, .8], p: [7.6, .8], d: [-.9, 2.3], f: [-.4, -4.9]}[bl];
      const larg = {s: 2, p: 6, d: 10, f: 15}[bl];
      p.set(centro[0] + (col - (larg - 1) / 2) * 1.08, bl === 'f' ? centro[1] - (lin - 6) * 1.14 : centro[1] + (4.5 - lin) * 1.14, {s: 2, p: 1, d: 0, f: 1.2}[bl]);
      if (bl === 'd' && (e.z === 57 || e.z === 89)) p.x = centro[0] - 4.5 * 1.08;
    } else { p.copy(c.casa); q.copy(c.casaQ); }
    return {p, q};
  }

  T3.formato = function (f, relevo) {
    if (f) formatoAtual = f;
    relevoAtivo = !!relevo;
    cubos.forEach((c, i) => { const d = destino(c, i, formatoAtual); c.pos.copy(d.p); c.quat.copy(d.q); });
    scene.getObjectByName('marcas').visible = formatoAtual === 'tabela';
    const d = T3._distBase || 21;
    controls.autoRotate = formatoAtual === 'helice' || formatoAtual === 'esfera';
    controls.autoRotateSpeed = .9;
    const escala = {tabela: 1, helice: 1.08, esfera: .96, espiral: .98, blocos: 1.04}[formatoAtual];
    if (relevoAtivo && formatoAtual === 'tabela') voar(new THREE.Vector3(-d * .46, d * .5, d * .8), new THREE.Vector3(0, -.3, 1));
    else voar(new THREE.Vector3(0, formatoAtual === 'helice' ? 2.5 : .4, d * escala), new THREE.Vector3());
  };

  T3.estilo = function () {
    cubos.forEach(c => {
      c.fundoCor.visible = TP.Pro.estilo === 'vivo';
      c.rMat.map.dispose();
      c.rMat.map = TP.V.rotulo(c.el);
    });
  };

  /* ---------- filtros ---------- */
  T3.filtrar = function (f) {
    filtroAtual = f;
    cubos.forEach(c => {
      let ok = true;
      if (f) {
        if (f.tipo === 'familia') ok = c.el.fam === f.valor;
        else if (f.tipo === 'estado') ok = c.estado === f.valor;
        else if (f.tipo === 'radioativo') ok = c.el.radioativo;
        else if (f.tipo === 'lista') ok = f.lista.includes(c.el.s);
      }
      c.dimAlvo = f ? (ok ? 0 : 1) : 0;
      c.destAlvo = f && ok ? 1 : 0;
    });
  };

  /* ---------- seleção / inspeção ---------- */
  T3.selecionar = function (z) { selecionado = z ? cubos[z - 1] : null; };
  T3.cubo = z => cubos[z - 1];
  T3.inspecionar = function (z) {
    if (inspecao) T3.sairInspecao(true);
    const c = cubos[z - 1]; inspecao = c;
    c.inspAlvo = 1;
    cubos.forEach(o => { if (o !== c) o.dimAlvo = Math.max(o.dimAlvo, .92); });
    c.destino = formatoAtual === 'tabela' && !relevoAtivo ? c.pos.clone().add(new THREE.Vector3(0, 0, 1.6)) : new THREE.Vector3(0, 0, 11);
    const alvo = c.destino.clone().add(new THREE.Vector3(innerWidth > 900 ? -1.05 : 0, -.1, 0));
    voar(alvo.clone().add(new THREE.Vector3(.5, .55, 5.6).multiplyScalar(TP.Abas && TP.Abas.movel() ? 1.5 : 1)), alvo);
    controls.autoRotate = false;
  };
  T3.sairInspecao = function (silencioso) {
    if (!inspecao) return;
    const c = inspecao; c.inspAlvo = 0; T3.vista('esp');
    inspecao = null;
    T3.filtrar(filtroAtual);
    if (!silencioso) T3.formato(null, relevoAtivo);
  };

  T3.vista = function (m, escolha) {
    const c = inspecao; if (!c) return;
    c.modo = m;
    if (c.nuvem) {
      c.grp.remove(c.nuvem);
      c.nuvem.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
      c.nuvem = null;
    }
    if (m === 'bohr' && !c.bohr) { c.bohr = TP.V.bohr(c.el); c.bohr.scale.setScalar(.6); c.grp.add(c.bohr); }
    if (m === 'nuvem') { c.nuvem = TP.Orbitais.criar(c.el, escolha); c.grp.add(c.nuvem); }
    if (c.bohr) c.bohr.visible = m === 'bohr';
    c.conteudo.visible = c.rotulo.visible = m === 'esp';
    c.ped.visible = m === 'esp' && deveMostrarPedestal(c);
    c.fundoCor.visible = m === 'esp' && TP.Pro.estilo === 'vivo';
  };
  T3.emInspecao = () => !!inspecao;
  T3.camera = () => ({camera, controls});

  function voar(pos, alvo) {
    tween = {t: 0, p0: camera.position.clone(), p1: pos, a0: controls.target.clone(), a1: alvo};
  }
  T3.resetarVista = () => { if (inspecao) T3.sairInspecao(); else T3.formato(null, relevoAtivo); };

  /* ---------- qualidade ----------
     "leve" desliga o brilho (bloom) e usa menos pontos por pixel. As duas qualidades passam pelo mesmo
     caminho (composer): desenhar direto na tela ligava a suavização 4x do navegador e ficava MAIS lento. */
  T3.qualidade = function (q) {
    qualidade = q; const pr = Math.min(q === 'alta' ? 2 : 1, devicePixelRatio);
    renderer.setPixelRatio(pr); composer.setPixelRatio(pr); bloom.enabled = q === 'alta';
    redimensionar();
  };
  /* Cristais com refração (diamante, gases congelados) obrigam a desenhar a tabela inteira duas vezes por
     quadro. De longe isso nem se nota: a refração só liga no elemento aberto de perto, na qualidade alta. */
  const cristais = new Set(); let amostraPerto = null;
  function refracao(m, on) { const r = m.userData.refr; m.transmission = on ? r.t : 0; m.transparent = on ? r.tr : true; m.opacity = on ? r.o : .62; m.needsUpdate = true; }
  function guardarCristais(a) {
    a.traverse(o => { const m = o.material; if (m && m.transmission > 0 && !m.userData.refr) { m.userData.refr = {t: m.transmission, tr: m.transparent, o: m.opacity}; cristais.add(m); refracao(m, false); } });
  }
  function ajustarRefracao() {
    const a = qualidade === 'alta' && inspecao ? inspecao.amostra : null; if (a === amostraPerto) return; amostraPerto = a;
    const perto = new Set(); if (a) a.traverse(o => o.material && perto.add(o.material));
    cristais.forEach(m => { if ((m.transmission > 0) !== perto.has(m)) refracao(m, perto.has(m)); });
  }

  /* ---------- eventos de ponteiro ---------- */
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ptr, camera);
    const hit = raycaster.intersectObjects(vidros, false)[0];
    return hit ? cubos[hit.object.userData.z - 1] : null;
  }

  function eventos() {
    let pend = null;
    // Toque (celular/tablet): arrastar o dedo sempre GIRA a tabela; um toque seleciona;
    // dois toques rápidos no mesmo cubo abrem a ficha. (No mouse continua igual: arrastar leva à câmara.)
    let toque = null, ultimoToque = {c: null, t: 0}, tToqueFim = 0; const dedos = new Set();
    palco.addEventListener('pointerdown', ev => {
      if (ev.target !== canvas) return;
      TP.Som.desbloquear();
      if (ev.pointerType === 'touch') {
        dedos.add(ev.pointerId);
        const c = dedos.size === 1 ? pick(ev) : null;
        toque = c ? {c, x: ev.clientX, y: ev.clientY, id: ev.pointerId} : null;
        return;
      }
      const c = pick(ev);
      if (c && ev.button === 0 && !ev.shiftKey && !(inspecao && c === inspecao)) {
        controls.enabled = false;
        pend = {c, x: ev.clientX, y: ev.clientY, arrastando: false};
      }
    }, true);
    window.addEventListener('pointermove', ev => {
      if (ev.pointerType === 'touch') {
        if (toque && toque.id === ev.pointerId && Math.hypot(ev.clientX - toque.x, ev.clientY - toque.y) > 10) toque = null;
        return;
      }
      if (pend) {
        if (!pend.arrastando && Math.hypot(ev.clientX - pend.x, ev.clientY - pend.y) > 7) { pend.arrastando = true; TP.App.iniciarArrasto(pend.c.el, ev); }
        if (pend.arrastando) TP.App.moverArrasto(ev);
        return;
      }
      if (ev.target !== canvas || ev.buttons) { if (hover && ev.target !== canvas) { hover.hoverAlvo = 0; hover = null; TP.App.hover(null); } return; }
      const c = pick(ev);
      if (c !== hover) {
        if (hover) hover.hoverAlvo = 0;
        hover = c; if (c) c.hoverAlvo = 1;
        canvas.style.cursor = c ? 'grab' : 'default';
      }
      TP.App.hover(c ? c.el : null, ev);
    });
    const fimToque = ev => {
      if (!dedos.delete(ev.pointerId)) return;
      tToqueFim = performance.now();
      const t = toque; toque = null;
      if (!t || t.id !== ev.pointerId || ev.type === 'pointercancel') return;
      const agora = performance.now();
      if (ultimoToque.c === t.c && agora - ultimoToque.t < 420) {
        ultimoToque = {c: null, t: 0};
        if (!TP.Explica.jogando()) { TP.App.selecionar(t.c.el); TP.App.inspecionar(t.c.el); }
        return;
      }
      ultimoToque = {c: t.c, t: agora};
      TP.Som.vidro(1 + (t.c.el.z % 9) * .04); TP.App.cliqueCubo(t.c.el);
    };
    window.addEventListener('pointerup', ev => {
      if (ev.pointerType === 'touch') { fimToque(ev); return; }
      if (!pend) return;
      controls.enabled = true;
      const p = pend; pend = null;
      if (p.arrastando) TP.App.soltarArrasto(p.c.el, ev);
      else { TP.Som.vidro(1 + (p.c.el.z % 9) * .04); TP.App.cliqueCubo(p.c.el); }
    });
    window.addEventListener('pointercancel', ev => { if (ev.pointerType === 'touch') { fimToque(ev); return; } if (pend) { controls.enabled = true; if (pend.arrastando) TP.App.soltarArrasto(pend.c.el, null); pend = null; } });
    canvas.addEventListener('dblclick', ev => {
      if (performance.now() - tToqueFim < 700) return; // o duplo toque já foi tratado acima
      const c = pick(ev); if (c && !TP.Explica.jogando()) TP.App.inspecionar(c.el);
    });
    canvas.addEventListener('pointerleave', () => { if (hover) { hover.hoverAlvo = 0; hover = null; } TP.App.hover(null); });
  }

  /* ---------- laço de animação ---------- */
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  T3.quadro = function (t, dt) {
    IDENT = IDENT || new THREE.Quaternion(); normal = normal || new THREE.Vector3();
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / 1.1); const k = ease(tween.t);
      camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.a0, tween.a1, k);
      if (tween.t >= 1) tween = null;
    }
    controls.update(); ajustarRefracao();
    TP.V.animarPoca(t);
    const sel = selecionado;
    for (const c of cubos) {
      const a = Math.min(1, dt * 9);
      c.hover += (c.hoverAlvo - c.hover) * a;
      c.dim += ((c.oculto ? Math.max(.95, c.dimAlvo) : c.dimAlvo) - c.dim) * Math.min(1, dt * 6);
      c.dest += (c.destAlvo - c.dest) * a;
      c.insp += (c.inspAlvo - c.insp) * Math.min(1, dt * 5);
      const s = c === sel ? 1 : 0;
      const k = Math.min(1, dt * 3.4);
      c.base.lerp(c.pos, k); c.qAtual.slerp(c.quat, k); c.cor.lerp(c.corAlvo, Math.min(1, dt * 6));
      c.alt += (c.altAlvo - c.alt) * k;
      const h = c.alt * PROF;
      c.grp.quaternion.copy(c.qAtual).slerp(IDENT, c.insp);
      normal.set(0, 0, 1).applyQuaternion(c.qAtual);
      c.grp.position.copy(c.base).addScaledVector(normal, (Math.max(c.hover * .38, c.dest * .22, s * .25) + h) * (1 - c.insp));
      if (c.destino && c.insp > .001) c.grp.position.lerp(c.destino, c.insp);
      c.grp.scale.setScalar(1 + c.hover * .06 + c.insp * .7);
      c.coluna.visible = h > .03 && c.insp < .5;
      if (c.coluna.visible) { c.coluna.position.z = -.48; c.coluna.scale.z = h; c.coluna.material.uniforms.uOp.value = .9 * Math.pow(Math.max(0, 1 - c.dim), 1.6); }
      c.fundoCor.material.uniforms.uCor.value.copy(c.cor); c.coluna.material.uniforms.uCor.value.copy(c.cor);
      c.fundoCor.material.uniforms.uOp.value = Math.pow(Math.max(0, 1 - c.dim), 1.6) * (1 - .45 * c.insp);
      const vivo = TP.Pro.estilo === 'vivo';
      c.vMat.opacity = (vivo ? .07 : .18) * (1 - .7 * c.dim) + c.hover * .08;
      c.aMat.opacity = Math.max(.08, (vivo ? .8 : .4) * (1 - .85 * c.dim) + c.hover * .55 + c.dest * .5 + s * .6);
      if (s) c.aMat.color.set('#ffffff'); else c.aMat.color.copy(c.cor);
      c.rMat.opacity = 1 - .86 * c.dim;
      const am = c.amostra;
      if (am) {
        am.scale.setScalar(1 - .45 * c.dim);
        if (am.userData.giro) am.userData.giro.rotation.y = t * .32 + c.fase;
        if (am.userData.anim) am.userData.anim(t, dt);
        if (am.userData.aura && c.dim > .01) am.userData.aura.material.opacity *= 1 - .85 * c.dim;
      }
      if (c.bohr && c.bohr.visible) c.bohr.userData.anim(t, dt);
      if (c.nuvem) c.nuvem.userData.anim(t, dt);
    }
    composer.render(dt);
  };
})();