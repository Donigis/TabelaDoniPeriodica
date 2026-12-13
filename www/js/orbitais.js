/* =====================================================================
   NUVEM DE ELÉTRONS — orbitais do tipo hidrogênio
   Cada ponto é sorteado da densidade |R_nl(r) · Y_lm(θ,φ)|².
   As duas cores indicam o sinal (fase) da função de onda.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const O = TP.Orbitais = {};
  const LETRA = 'spdf';
  const ORDEM = ['1s','2s','2p','3s','3p','4s','3d','4p','5s','4d','5p','6s','4f','5d','6p','7s','5f','6d','7p'];
  const NUCLEO = {He:2, Ne:10, Ar:18, Kr:36, Xe:54, Rn:86};
  const fat = n => n <= 1 ? 1 : n * fat(n - 1);

  /* configuração completa: [{n, l, e, nome}] (respeita as exceções reais) */
  O.subcamadas = function (el) {
    const mapa = {};
    let txt = el.config;
    const m = txt.match(/^\[(\w+)\]\s*/);
    if (m) {
      let r = NUCLEO[m[1]];
      for (const o of ORDEM) { if (r <= 0) break; const q = Math.min(r, 2 * (2 * LETRA.indexOf(o[1]) + 1)); mapa[o] = q; r -= q; }
      txt = txt.slice(m[0].length);
    }
    txt.replace(/(\d[spdf])(\d+)/g, (_, o, e) => { mapa[o] = +e; });
    return Object.keys(mapa).map(k => ({nome: k, n: +k[0], l: LETRA.indexOf(k[1]), e: mapa[k]})).sort((a, b) => a.n - b.n || a.l - b.l);
  };

  /* orbitais reais de cada subcamada: [rótulo, m] */
  O.lista = l => [
    [['s', 0]],
    [['pz', 0], ['px', 1], ['py', -1]],
    [['dz²', 0], ['dxz', 1], ['dyz', -1], ['dx²−y²', 2], ['dxy', -2]],
    [['fz³', 0], ['fxz²', 1], ['fyz²', -1], ['fz(x²−y²)', 2], ['fxyz', -2], ['fx(x²−3y²)', 3], ['fy(3x²−y²)', -3]]
  ][l];

  function laguerre(k, a, x) {
    let l0 = 1, l1 = 1 + a - x;
    if (k === 0) return 1;
    for (let i = 1; i < k; i++) { const l2 = ((2 * i + 1 + a - x) * l1 - (i + a) * l0) / (i + 1); l0 = l1; l1 = l2; }
    return l1;
  }
  function legendre(l, m, x) {
    let pmm = 1; const s = Math.sqrt(Math.max(0, 1 - x * x));
    for (let i = 1; i <= m; i++) pmm *= (2 * i - 1) * s;
    if (l === m) return pmm;
    let p1 = x * (2 * m + 1) * pmm;
    for (let k = m + 2; k <= l; k++) { const p2 = ((2 * k - 1) * x * p1 - (k + m - 1) * pmm) / (k - m); pmm = p1; p1 = p2; }
    return p1;
  }
  const angular = (l, m, ct, phi) => legendre(l, Math.abs(m), ct) * (m > 0 ? Math.cos(m * phi) : m < 0 ? Math.sin(-m * phi) : 1);
  const radial = (n, l, r) => { const rho = 2 * r / n; return Math.pow(rho, l) * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho); };

  /* sorteia `qtd` pontos de um orbital (unidades: raio de Bohr / Z efetivo) */
  O.amostrar = function (n, l, m, qtd, R) {
    const N = 1500, rMax = 2.2 * n * n + 9 * n, cdf = new Float64Array(N);
    let s = 0;
    for (let i = 0; i < N; i++) { const r = (i + .5) / N * rMax, f = radial(n, l, r); s += r * r * f * f; cdf[i] = s; }
    let max = 0;
    for (let i = 0; i < 4000; i++) { const v = angular(l, m, R() * 2 - 1, R() * 6.2832); max = Math.max(max, v * v); }
    const pos = new Float32Array(qtd * 3), sinal = new Float32Array(qtd), raios = [];
    for (let k = 0; k < qtd; k++) {
      const u = R() * s; let a = 0, b = N - 1;
      while (a < b) { const c = (a + b) >> 1; if (cdf[c] < u) a = c + 1; else b = c; }
      const r = (a + R()) / N * rMax;
      let ct, phi, y;
      do { ct = R() * 2 - 1; phi = R() * 6.2832; y = angular(l, m, ct, phi); } while (R() * max > y * y);
      const st = Math.sqrt(1 - ct * ct);
      /* o eixo z da física aponta para cima na cena */
      pos[k * 3] = r * st * Math.cos(phi); pos[k * 3 + 1] = r * ct; pos[k * 3 + 2] = -r * st * Math.sin(phi);
      sinal[k] = Math.sign(y * radial(n, l, r)) || 1;
      raios.push(r);
    }
    raios.sort((a, b) => a - b);
    return {pos, sinal, r95: raios[Math.floor(qtd * .97)]};
  };

  /* carga nuclear efetiva — regras de Slater */
  function zEfetivo(el, sub, todas) {
    const grupo = s => s.l <= 1 ? s.n * 10 : s.n * 10 + s.l;
    let blind = 0;
    todas.forEach(o => {
      const q = o === sub ? o.e - 1 : o.e;
      if (grupo(o) === grupo(sub)) blind += q * (sub.n === 1 ? .3 : .35);
      else if (grupo(o) < grupo(sub)) blind += q * (sub.l >= 2 ? 1 : o.n === sub.n - 1 ? .85 : o.n < sub.n - 1 ? 1 : .35);
    });
    return Math.max(1, el.z - blind);
  }

  function nuvem(pos, cores, tam) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('cor', new THREE.BufferAttribute(cores, 3));
    const m = new THREE.ShaderMaterial({
      uniforms: {uScale: TP.V.uniformesGlobais.uScale, uTime: TP.V.uniformesGlobais.uTime, uSize: {value: tam}},
      vertexShader: `attribute vec3 cor; uniform float uScale,uSize,uTime; varying vec3 vC;
        void main(){ vC=cor; vec3 p=position*(1.+.012*sin(uTime*2.+length(position)*14.));
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=uSize*projectionMatrix[1][1]*uScale/-mv.z; }`,
      fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard;
          float a=smoothstep(.5,.05,d); gl_FragColor=vec4(vC,a*.34); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  }
  function eixo(dir, cor, txt) {
    const g = new THREE.Group();
    const geo = new THREE.BufferGeometry().setFromPoints([dir.clone().multiplyScalar(-.75), dir.clone().multiplyScalar(.75)]);
    g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({color: cor, transparent: true, opacity: .7})));
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = cor; x.font = '600 44px Sora, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 32, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false}));
    s.scale.setScalar(.14); s.position.copy(dir).multiplyScalar(.84); g.add(s);
    return g;
  }

  const CORES_CAMADA = ['#ff2e63', '#ff9f1c', '#f9f002', '#2dff8a', '#21d4fd', '#7b5cff', '#ff4de3'];

  /* escolha = 'todos' ou {sub:'3d', m:0} */
  O.criar = function (el, escolha) {
    const g = new THREE.Group(), R = TP.V.seeded(el.z * 31 + 7), subs = O.subcamadas(el), nuvens = new THREE.Group();
    const RAIO = .68;
    if (escolha === 'todos') {
      const partes = subs.map(s => {
        const zef = zEfetivo(el, s, subs);
        const qtd = Math.max(700, Math.round(26000 * s.e / el.z));
        const pts = O.amostrar(s.n, s.l, 0, qtd, R);
        /* subcamada inteira é esfericamente simétrica: usa só a parte radial */
        for (let i = 0; i < qtd; i++) {
          const k = i * 3, r = Math.hypot(pts.pos[k], pts.pos[k + 1], pts.pos[k + 2]) / zef, ct = R() * 2 - 1, f = R() * 6.2832, st = Math.sqrt(1 - ct * ct);
          pts.pos[k] = r * st * Math.cos(f); pts.pos[k + 1] = r * ct; pts.pos[k + 2] = r * st * Math.sin(f);
        }
        return {s, pts, qtd, r: pts.r95 / zef};
      });
      const rMax = Math.max(...partes.map(p => p.r));
      partes.forEach(({s, pts, qtd}) => {
        const cor = new THREE.Color(CORES_CAMADA[s.n - 1]), cores = new Float32Array(qtd * 3);
        for (let i = 0; i < qtd; i++) {
          /* escala radial comprimida para que as camadas internas apareçam */
          const k = i * 3, r = Math.hypot(pts.pos[k], pts.pos[k + 1], pts.pos[k + 2]) || 1e-6;
          const q = Math.pow(Math.min(1.3, r / rMax), .5) * RAIO / r;
          pts.pos[k] *= q; pts.pos[k + 1] *= q; pts.pos[k + 2] *= q;
          cor.toArray(cores, k);
        }
        nuvens.add(nuvem(pts.pos, cores, .018));
      });
    } else {
      const s = subs.find(x => x.nome === escolha.sub) || subs[subs.length - 1];
      const qtd = 22000, pts = O.amostrar(s.n, s.l, escolha.m, qtd, R);
      const q = RAIO / pts.r95, cores = new Float32Array(qtd * 3);
      const a = new THREE.Color('#00e5ff'), b = new THREE.Color('#ff2bd6');
      for (let i = 0; i < qtd; i++) { (pts.sinal[i] > 0 ? a : b).toArray(cores, i * 3); }
      for (let i = 0; i < qtd * 3; i++) pts.pos[i] *= q;
      nuvens.add(nuvem(pts.pos, cores, .02));
    }
    g.add(nuvens);
    g.add(eixo(new THREE.Vector3(1, 0, 0), '#ff5470', 'x'), eixo(new THREE.Vector3(0, 0, -1), '#46f08a', 'y'), eixo(new THREE.Vector3(0, 1, 0), '#5aa2ff', 'z'));
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(.022, 16, 12), new THREE.MeshBasicMaterial({color: '#ffffff'}));
    g.add(nuc);
    g.userData.anim = (t, dt) => { g.rotation.y += dt * .35; };
    g.rotation.x = 0;
    return g;
  };
})();
