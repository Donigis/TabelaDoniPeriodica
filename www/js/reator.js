/* =====================================================================
   CÂMARA DE SÍNTESE (Cubo Reator) — cena 3D própria
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const R = TP.Reator = {};
  let renderer, scene, camera, controls, composer, canvas, caixa;
  let atomos = [], produto = null, macro = null, micro = null, modo = 'macro', reacao = null, luzCentro, aneis = [], vidroMat, arestasMat;
  const LIM = .9;
  let tmp, tmp2;
  const cacheRotulo = {};
  let efeitos = [], emprestado = null, bloom;

  R.init = function () {
    const L = TP.LIB;
    tmp = new THREE.Vector3(); tmp2 = new THREE.Vector3();
    canvas = document.getElementById('cenaReator'); caixa = canvas.parentElement;
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    scene.environment = TP.V.ambienteEstudio(renderer);
    camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
    camera.position.set(3.1, 1.9, 4.6);
    controls = new L.OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 3.4; controls.maxDistance = 9;
    controls.target.set(0, -.05, 0); controls.autoRotate = true; controls.autoRotateSpeed = .6;
    scene.add(new THREE.AmbientLight('#8090b0', .4));
    const k = new THREE.DirectionalLight('#fff0dc', .7); k.position.set(4, 6, 5); scene.add(k);
    const r = new THREE.DirectionalLight('#d0ecff', .4); r.position.set(-1, 4, -6); scene.add(r);
    luzCentro = new THREE.PointLight('#ffb35a', 0, 8, 1.6); scene.add(luzCentro);
    camara(); bancada();
    composer = new L.EffectComposer(renderer);
    composer.addPass(new L.RenderPass(scene, camera));
    bloom = new L.UnrealBloomPass(new THREE.Vector2(256, 256), .7, .5, 1.1); composer.addPass(bloom);
    composer.addPass(new L.OutputPass());
    new ResizeObserver(redim).observe(caixa); redim();
    canvas.addEventListener('pointerdown', () => { controls.autoRotate = false; clearTimeout(R._ar); });
    canvas.addEventListener('pointerup', () => { R._ar = setTimeout(() => controls.autoRotate = true, 4000); });
  };
  /* ---------- empréstimo do contexto WebGL ao Modo Laboratório ----------
     O navegador limita quantos contextos 3D uma página pode ter, então a bancada usa este mesmo
     canvas enquanto está aberta (a câmara fica escondida e parada) e devolve quando fecha. */
  R.emprestar = function (onde) {
    if (!emprestado) emprestado = {pr: renderer.getPixelRatio(), exp: renderer.toneMappingExposure, rotulo: canvas.getAttribute('aria-label')};
    canvas.setAttribute('aria-hidden', 'true'); canvas.removeAttribute('aria-label'); onde.prepend(canvas);
    return {renderer, canvas, ambiente: scene.environment};
  };
  R.devolver = function () {
    if (!emprestado) return; const e = emprestado; emprestado = null;
    caixa.prepend(canvas); canvas.removeAttribute('aria-hidden'); canvas.setAttribute('aria-label', e.rotulo);
    renderer.setRenderTarget(null); renderer.setPixelRatio(e.pr); renderer.toneMappingExposure = e.exp; redim();
  };
  R.qualidade = function (q) {
    const pr = Math.min(q === 'alta' ? 2 : 1, devicePixelRatio); bloom.enabled = q === 'alta'; composer.setPixelRatio(pr);
    if (emprestado) emprestado.pr = pr; else { renderer.setPixelRatio(pr); redim(); }
  };
  function redim() {
    if (emprestado) return;
    const w = caixa.clientWidth, h = caixa.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h;
    // celular em pé: a câmara fica menor e mais embaixo, para o cubo não sumir atrás dos botões
    if (TP.Abas && TP.Abas.movel() && w / h > 1.25) { camera.zoom = .8; camera.setViewOffset(w, h, 0, -h * .09, w, h); } else { camera.zoom = 1; camera.clearViewOffset(); }
    camera.updateProjectionMatrix();
    R._escala = h / 2;
  }

  function camara() {
    const L = TP.LIB;
    vidroMat = new THREE.MeshPhysicalMaterial({color: '#0b1724', roughness: .03, metalness: 0, transparent: true, opacity: .18, clearcoat: .6, envMapIntensity: 1, depthWrite: false, side: THREE.DoubleSide});
    const vidro = new THREE.Mesh(new L.RoundedBoxGeometry(2, 2, 2, 4, .12), vidroMat); vidro.renderOrder = 5; scene.add(vidro);
    arestasMat = new THREE.LineBasicMaterial({color: '#6fe0ff', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false});
    const ar = new THREE.LineSegments(new THREE.EdgesGeometry(new L.RoundedBoxGeometry(2.01, 2.01, 2.01, 2, .12), 30), arestasMat); scene.add(ar);
    // cantoneiras metálicas
    const cm = TP.V.matSolido({c: '#9aa6b5', m: 1, r: .25});
    const cg = new THREE.BoxGeometry(.3, .05, .05);
    [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => {
      // uma barra ao longo de cada eixo, partindo do canto para dentro
      [[0, 0, 0, 'x'], [0, 0, Math.PI / 2, 'y'], [0, Math.PI / 2, 0, 'z']].forEach(([rx, ry, rz, eixo]) => {
        const m = new THREE.Mesh(cg, cm); m.rotation.set(rx, ry, rz);
        m.position.set(x * .99, y * .99, z * .99);
        m.position[eixo] -= {x, y, z}[eixo] * .13;
        scene.add(m);
      });
    })));
  }
  function bancada() {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, .16, 64), TP.V.matSolido({c: '#11151c', m: .7, r: .32}));
    base.position.y = -1.2; scene.add(base);
    const anelMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#38d9ff').multiplyScalar(1.6), toneMapped: false});
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1.72, .012, 8, 128), anelMat); anel.rotation.x = Math.PI / 2; anel.position.y = -1.11; scene.add(anel);
    const holo = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: {uTime: TP.V.uniformesGlobais.uTime},
      vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vU; uniform float uTime;
        void main(){ float r=length(vU); float a=atan(vU.y,vU.x);
          float anel=smoothstep(.02,0.,abs(fract(r*4.-uTime*.25)-.5)-.46);
          float raio=smoothstep(.03,0.,abs(fract(a*6./6.2832+uTime*.03)-.5)-.47);
          float al=(anel*.5+raio*.25)*smoothstep(1.6,.4,r);
          gl_FragColor=vec4(vec3(.3,.85,1.),al*.55); }`
    }));
    holo.rotation.x = -Math.PI / 2; holo.position.y = -1.11; scene.add(holo);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1.62 + i * .1, .006, 6, 160), new THREE.MeshBasicMaterial({color: new THREE.Color(i ? '#8b7bff' : '#4fd8ff').multiplyScalar(1.4), transparent: true, opacity: .55, toneMapped: false}));
      scene.add(m); aneis.push(m);
    }
  }

  /* ---------- átomos ---------- */
  function rotuloAtomo(s) {
    if (cacheRotulo[s]) return cacheRotulo[s];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.font = '700 30px Sora, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(s, 32, 34); x.fillStyle = '#fff'; x.fillText(s, 32, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (cacheRotulo[s] = new THREE.SpriteMaterial({map: t, depthTest: false, transparent: true}));
  }
  function fatorTamanho() { return Math.max(.3, Math.min(1, 1.9 / Math.cbrt(Math.max(1, atomos.length)))); }
  R.adicionar = function (sym) {
    if (reacao) return;
    if (produto) R.limparProduto();
    const mat = TP.V.matAtomo(sym).clone(); mat.emissive = new THREE.Color(TP.CPK[sym] || '#888'); mat.emissiveIntensity = .08;
    const m = new THREE.Mesh(TP.V.G.esfera, mat);
    const s = new THREE.Sprite(rotuloAtomo(sym)); s.renderOrder = 10; m.add(s);
    m.position.set((Math.random() - .5) * 1.2, .95, (Math.random() - .5) * 1.2);
    const a = {el: sym, m, s, v: new THREE.Vector3((Math.random() - .5) * .6, -1.4, (Math.random() - .5) * .6), r: 0, rAlvo: 0, nasc: 0, alvo: null, morrer: false};
    m.scale.setScalar(.001); scene.add(m); atomos.push(a);
    atualizarTamanhos();
  };
  R.remover = function (sym) {
    if (reacao) return;
    for (let i = atomos.length - 1; i >= 0; i--) if (atomos[i].el === sym && !atomos[i].morrer) { atomos[i].morrer = true; break; }
    setTimeout(atualizarTamanhos, 0);
  };
  R.esvaziar = function () {
    if (reacao) return;
    atomos.forEach(a => a.morrer = true);
    R.limparProduto();
  };
  function atualizarTamanhos() {
    const f = fatorTamanho();
    atomos.forEach(a => { a.rAlvo = TP.V.raioVisual(a.el) * .55 * f; });
  }
  R.limparProduto = function () {
    if (produto) { scene.remove(produto); produto = null; macro = null; micro = null; }
    R.onProduto && R.onProduto(null);
  };
  R.temProduto = () => !!produto;

  /* ---------- modo de visualização ---------- */
  R.modo = function (m) {
    modo = m;
    if (!produto) return;
    if (m === 'micro' && !micro) { micro = TP.V.molecula(produto.userData.sub); micro.position.y = .02; produto.add(micro); }
    if (macro) macro.visible = m === 'macro';
    if (micro) micro.visible = m === 'micro';
  };

  /* ---------- síntese ---------- */
  R.sintetizar = function (sub) {
    return new Promise(res => {
      if (reacao || !atomos.length) return res(false);
      const fx = [].concat(sub.fx);
      atomos.forEach(a => { a.morrer = false; });
      // alvos: rede para cristalização, centro para os demais
      if (fx.includes('cristal')) {
        const n = atomos.length, lado = Math.max(2, Math.ceil(Math.cbrt(n))), esp = .34;
        atomos.forEach((a, i) => { const x = i % lado, y = Math.floor(i / lado) % lado, z = Math.floor(i / lado / lado); a.alvo = new THREE.Vector3((x - (lado - 1) / 2) * esp, (y - (lado - 1) / 2) * esp, (z - (lado - 1) / 2) * esp); });
      } else atomos.forEach(a => a.alvo = new THREE.Vector3((Math.random() - .5) * .12, (Math.random() - .5) * .12, (Math.random() - .5) * .12));
      reacao = {t: 0, sub, fx, res, p0: atomos.map(a => a.m.position.clone()), produzido: false, rede: null};
      TP.Som.sintese(fx);
      controls.autoRotate = true;
    });
  };
  function criarProduto(sub) {
    R.limparProduto();
    produto = new THREE.Group(); produto.userData.sub = sub;
    macro = TP.V.substanciaMacro(sub); produto.add(macro);
    scene.add(produto);
    R.modo(modo);
    produto.userData.nasc = 0;
    if (macro.userData.nivel) macro.userData.nivel(.001);
    if (macro.userData.gasMat) { macro.userData.gasOp = macro.userData.gasMat.uniforms.uOpacity.value; macro.userData.gasMat.uniforms.uOpacity.value = 0; }
    if (macro.userData.mats && [].concat(sub.fx).includes('liga')) macro.userData.mats.forEach(m => { m.emissive = new THREE.Color('#ff7a1a'); m.emissiveIntensity = 2.4; });
    R.onProduto && R.onProduto(sub);
  }

  /* ---------- efeitos visuais ---------- */
  function clarao(cor, tam, dur) {
    const s = TP.V.sprite(cor, .1, 1); scene.add(s);
    efeitos.push({t: 0, dur, upd: (k) => { s.scale.setScalar(.1 + tam * Math.sqrt(k)); s.material.opacity = (1 - k) * 1.2; }, fim: () => scene.remove(s)});
  }
  function onda(cor) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 8, 96), new THREE.MeshBasicMaterial({color: new THREE.Color(cor).multiplyScalar(2), transparent: true, toneMapped: false}));
    m.rotation.x = Math.PI / 2; scene.add(m);
    efeitos.push({t: 0, dur: 1, upd: (k) => { m.scale.setScalar(.1 + k * 1.2); m.material.opacity = 1 - k; m.rotation.x = Math.PI / 2 + k * .4; }, fim: () => { scene.remove(m); m.geometry.dispose(); }});
  }
  function faiscas(cor, n = 260) {
    const pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { const d = new THREE.Vector3().randomDirection().multiplyScalar(1.2 + Math.random() * 2.4); vel.push(d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({color: new THREE.Color(cor).multiplyScalar(2.2), size: .045, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}));
    scene.add(p);
    efeitos.push({t: 0, dur: 1.4, upd: (k, dt) => {
      for (let i = 0; i < n; i++) {
        vel[i].y -= 2.2 * dt; vel[i].multiplyScalar(.985);
        let x = pos[i * 3] + vel[i].x * dt, y = pos[i * 3 + 1] + vel[i].y * dt, z = pos[i * 3 + 2] + vel[i].z * dt;
        if (Math.abs(x) > LIM) { vel[i].x *= -.5; x = Math.sign(x) * LIM; } if (Math.abs(z) > LIM) { vel[i].z *= -.5; z = Math.sign(z) * LIM; }
        if (y < -LIM) { vel[i].y *= -.4; y = -LIM; } if (y > LIM) { vel[i].y *= -.4; y = LIM; }
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      g.attributes.position.needsUpdate = true; p.material.opacity = 1 - k * k;
    }, fim: () => { scene.remove(p); g.dispose(); }});
  }
  function redeFantasma(sub) {
    const els = Object.keys(sub.comp), grp = new THREE.Group(), n = 4, esp = .3;
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
      const el = els[(x + y + z) % els.length];
      const m = new THREE.Mesh(TP.V.G.esferaBaixa, TP.V.matAtomo(el)); m.scale.setScalar(.075);
      m.position.set((x - 1.5) * esp, (y - 1.5) * esp, (z - 1.5) * esp); grp.add(m);
    }
    grp.scale.setScalar(.01); scene.add(grp); return grp;
  }

  /* ---------- laço ---------- */
  R.quadro = function (t, dt) {
    if (emprestado) return;
    aneis.forEach((a, i) => { a.rotation.x = Math.PI / 2 + Math.sin(t * .4 + i) * .25; a.rotation.y = t * (i ? -.3 : .25) * (reacao ? 6 : 1); a.position.y = Math.sin(t * .8 + i * 2) * .05 - .02; });
    arestasMat.opacity = .45 + (reacao ? .4 * Math.abs(Math.sin(t * 12)) : .1 * Math.sin(t * 2));
    // física dos átomos
    for (let i = atomos.length - 1; i >= 0; i--) {
      const a = atomos[i];
      if (a.morrer && !reacao) {
        a.r *= .82; a.m.scale.setScalar(Math.max(.0001, a.r));
        if (a.r < .01) { scene.remove(a.m); a.m.material.dispose(); atomos.splice(i, 1); atualizarTamanhos(); }
        continue;
      }
      a.r += (a.rAlvo - a.r) * Math.min(1, dt * 8);
      a.m.scale.setScalar(a.r);
      a.s.scale.setScalar(Math.max(.9, .45 / Math.max(a.r, .05)) * .5);
      a.s.material.opacity = a.r > .07 ? 1 : 0;
      if (!reacao) {
        a.v.x += (Math.random() - .5) * .8 * dt; a.v.y += (Math.random() - .5) * .8 * dt; a.v.z += (Math.random() - .5) * .8 * dt;
        const sp = a.v.length(); if (sp > .55) a.v.multiplyScalar(1 - Math.min(.9, (sp - .55) * dt * 1.5));
        if (sp < .12) a.v.multiplyScalar(1.03);
        a.m.position.addScaledVector(a.v, dt);
        ['x', 'y', 'z'].forEach(k => { const lim = LIM - a.r; if (a.m.position[k] > lim) { a.m.position[k] = lim; a.v[k] = -Math.abs(a.v[k]); } if (a.m.position[k] < -lim) { a.m.position[k] = -lim; a.v[k] = Math.abs(a.v[k]); } });
      }
    }
    if (!reacao) for (let i = 0; i < atomos.length; i++) for (let j = i + 1; j < atomos.length; j++) {
      const A = atomos[i], B = atomos[j]; tmp.subVectors(B.m.position, A.m.position);
      const d = tmp.length(), min = A.r + B.r;
      if (d < min && d > 1e-5) {
        tmp.divideScalar(d); const pen = (min - d) / 2;
        A.m.position.addScaledVector(tmp, -pen); B.m.position.addScaledVector(tmp, pen);
        const rel = tmp2.subVectors(B.v, A.v).dot(tmp);
        if (rel < 0) { A.v.addScaledVector(tmp, rel * .9); B.v.addScaledVector(tmp, -rel * .9); }
      }
    }
    // reação em andamento
    if (reacao) {
      const r = reacao; r.t += dt;
      const k = Math.min(1, r.t / .9), e = k * k * (3 - 2 * k);
      const espiral = r.fx.includes('fluido');
      atomos.forEach((a, i) => {
        a.m.position.lerpVectors(r.p0[i], a.alvo, e);
        if (espiral && k < 1) { const ang = e * 6 + i; a.m.position.x += Math.cos(ang) * (1 - e) * .25; a.m.position.z += Math.sin(ang) * (1 - e) * .25; }
        a.m.material.emissiveIntensity = .08 + e * (r.fx.includes('liga') ? 2.5 : 1.2);
        if (r.fx.includes('liga')) a.m.material.emissive.set('#ff7a1a');
      });
      luzCentro.intensity = e * 2;
      if (r.t >= .9 && !r.marco1) {
        r.marco1 = true;
        if (r.fx.includes('exo')) { clarao('#ffd08a', 3.6, .7); clarao('#ffffff', 1.6, .35); faiscas('#ffb347'); onda('#ffb35a'); luzCentro.color.set('#ffb35a'); luzCentro.intensity = 30; }
        if (r.fx.includes('cristal')) { r.rede = redeFantasma(r.sub); clarao('#bfefff', 1.4, .6); }
        if (r.fx.includes('fluido')) { onda('#8fe3ff'); clarao('#a8e6ff', 2.2, .8); }
        if (r.fx.includes('liga')) { clarao('#ff8a2a', 2.4, 1); luzCentro.color.set('#ff7a1a'); luzCentro.intensity = 14; }
      }
      if (r.t > .9) luzCentro.intensity *= Math.pow(.05, dt);
      const tCristal = r.fx.includes('cristal') ? 1.1 : 0;
      if (r.rede) {
        const kk = Math.min(1, (r.t - .9) / .5);
        r.rede.scale.setScalar(Math.max(.01, kk)); r.rede.rotation.y += dt * 1.4; r.rede.rotation.x += dt * .5;
        atomos.forEach(a => { a.r *= .9; a.m.scale.setScalar(a.r); });
        if (r.t > .9 + tCristal - .25) r.rede.scale.multiplyScalar(Math.pow(.02, dt * 3));
      }
      if (r.t >= .9 + tCristal * .9 && !r.produzido) {
        r.produzido = true;
        criarProduto(r.sub);
        if (r.rede) { scene.remove(r.rede); r.rede = null; }
        atomos.forEach(a => { scene.remove(a.m); a.m.material.dispose(); }); atomos = [];
        if (!r.fx.includes('exo')) clarao('#cfefff', 1.8, .5);
      }
      if (r.t >= 1.05 + tCristal + 1.4) { reacao = null; luzCentro.intensity = 0; r.res(true); }
    }
    // produto surgindo
    if (produto) {
      const u = produto.userData; u.nasc = Math.min(1, u.nasc + dt / 1.2);
      const k = 1 - Math.pow(1 - u.nasc, 3);
      if (macro) {
        if (macro.userData.nivel) macro.userData.nivel(Math.max(.001, k));
        else if (macro.userData.gasMat) macro.userData.gasMat.uniforms.uOpacity.value = macro.userData.gasOp * k;
        else macro.scale.setScalar(.2 + .8 * k);
        if (macro.userData.mats && u.nasc < 1 && macro.userData.mats[0].emissiveIntensity > 0) macro.userData.mats.forEach(m => m.emissiveIntensity = 2.4 * Math.pow(1 - k, 1.5));
        if (macro.userData.anim) macro.userData.anim(t, dt);
      }
      if (micro && micro.visible) { micro.rotation.y += dt * .45; micro.rotation.x = Math.sin(t * .3) * .25; micro.scale.setScalar(Math.min(1, micro.scale.x + dt * 2)); }
    }
    for (let i = efeitos.length - 1; i >= 0; i--) {
      const f = efeitos[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); f.upd(k, dt);
      if (k >= 1) { f.fim(); efeitos.splice(i, 1); }
    }
    controls.update();
    const u = TP.V.uniformesGlobais.uScale, antes = u.value; u.value = R._escala || 200;
    composer.render(dt);
    u.value = antes;
  };
  R.ocupado = () => !!reacao;
})();
