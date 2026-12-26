/* =====================================================================
   CONSTRUTORES VISUAIS (Three.js) — Coleção de Museu Procedural PBR
   Fábrica de amostras reais (createElementSpecimen), texturas 2D em
   memória, ambiente de vitrine (RoomEnvironment + PMREM), rótulos a
   laser, gases, líquidos, átomo de Bohr, substâncias e moléculas.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const V = TP.V = {};
  let G = null; // geometrias compartilhadas
  let T = null; // texturas PBR procedurais em cache
  let M = null; // materiais compartilhados em cache
  const L = () => TP.LIB;

  /* ---------- utilidades geométricas ---------- */
  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  }
  V.seeded = seeded;

  function gerarUVEsferico(geo) {
    const p = geo.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const len = Math.hypot(x, y, z) || 1;
      uv[i * 2] = .5 + Math.atan2(z, x) / (2 * Math.PI);
      uv[i * 2 + 1] = .5 - Math.asin(Math.max(-1, Math.min(1, y / len))) / Math.PI;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geo;
  }

  function deformar(geo, amp, freq, seed) {
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * freq + seed) * Math.sin(v.y * freq * 1.3 + seed * 2.1) * Math.sin(v.z * freq * .8 + seed * 3.7)
        + .5 * Math.sin(v.x * freq * 2.3 + seed * 5.1) * Math.sin(v.z * freq * 2.1 + seed);
      v.multiplyScalar(1 + amp * n);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function normalizarGeo(g) {
    const out = g.index ? g.toNonIndexed() : g.clone();
    ['uv1', 'uv2', 'color'].forEach(a => out.deleteAttribute && out.deleteAttribute(a));
    if (!out.attributes.normal) out.computeVertexNormals();
    if (!out.attributes.uv) gerarUVEsferico(out);
    return out;
  }

  function juntar(parts) {
    const g = L().mergeGeometries(parts.map(normalizarGeo), false);
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  }

  function prismaHex(r, h, ponta) {
    const corpo = new THREE.CylinderGeometry(r, r, h, 6, 1);
    const tp = new THREE.ConeGeometry(r, ponta, 6, 1);
    tp.translate(0, h / 2 + ponta / 2, 0);
    return juntar([corpo, tp]);
  }

  function bipiramideOrtorrombica(rx, h, rz) {
    const topo = new THREE.ConeGeometry(1, h * .55, 4, 1);
    topo.scale(rx, 1, rz);
    topo.translate(0, h * .275, 0);
    const base = new THREE.ConeGeometry(1, h * .45, 4, 1);
    base.rotateX(Math.PI);
    base.scale(rx, 1, rz);
    base.translate(0, -h * .225, 0);
    return juntar([topo, base]);
  }

  function aglomerado(n, seed, fab, espalha) {
    const R = seeded(seed), parts = [];
    for (let i = 0; i < n; i++) {
      const g = fab(R, i);
      const m = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler((R() - .5) * 1.1, R() * 6.283, (R() - .5) * 1.1)
      );
      g.applyMatrix4(m);
      g.translate((R() - .5) * espalha, 0, (R() - .5) * espalha);
      parts.push(g);
    }
    const out = juntar(parts);
    out.computeVertexNormals();
    return out;
  }

  /* ---------- texturas procedurais via Canvas 2D (em memória) ---------- */
  function criarCanvasTex(S, desenhar, repetir = true, srgb = false) {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    desenhar(c.getContext('2d'), S);
    const t = new THREE.CanvasTexture(c);
    if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  function texEscovado() {
    return criarCanvasTex(256, (x, S) => {
      const R = seeded(101);
      x.fillStyle = '#808080';
      x.fillRect(0, 0, S, S);
      for (let i = 0; i < 650; i++) {
        const y = R() * S;
        const v = Math.floor(92 + R() * 88);
        x.fillStyle = `rgba(${v},${v},${v},${.16 + R() * .34})`;
        x.fillRect(0, y, S, 1 + R() * 1.4);
      }
      for (let i = 0; i < 900; i++) {
        const v = Math.floor(70 + R() * 115);
        x.fillStyle = `rgba(${v},${v},${v},.14)`;
        x.fillRect(R() * S, R() * S, 10 + R() * 48, 1);
      }
    });
  }

  function texTorneado() {
    return criarCanvasTex(256, (x, S) => {
      const R = seeded(202);
      x.fillStyle = '#7c7c7c';
      x.fillRect(0, 0, S, S);
      for (let y = 0; y < S; y += 2) {
        const onda = Math.sin(y * .45) * 18 + (R() - .5) * 28;
        const v = Math.max(45, Math.min(215, Math.floor(128 + onda)));
        x.fillStyle = `rgb(${v},${v},${v})`;
        x.fillRect(0, y, S, 2);
      }
    });
  }

  function texMineral() {
    return criarCanvasTex(256, (x, S) => {
      const R = seeded(303);
      x.fillStyle = '#888888';
      x.fillRect(0, 0, S, S);
      for (let i = 0; i < 2400; i++) {
        const cx = R() * S, cy = R() * S, r = 1 + R() * 6.5;
        const v = Math.floor(55 + R() * 155);
        x.fillStyle = `rgba(${v},${v},${v},${.14 + R() * .26})`;
        x.beginPath();
        x.arc(cx, cy, r, 0, Math.PI * 2);
        x.fill();
      }
    });
  }

  function texCristal() {
    return criarCanvasTex(256, (x, S) => {
      const R = seeded(404);
      x.fillStyle = '#808080';
      x.fillRect(0, 0, S, S);
      for (let i = 0; i < 240; i++) {
        const v = Math.floor(85 + R() * 110);
        x.strokeStyle = `rgba(${v},${v},${v},.26)`;
        x.lineWidth = 1 + R() * 2;
        const y0 = R() * S;
        x.beginPath();
        x.moveTo(0, y0);
        x.lineTo(S, y0 + (R() - .5) * 34);
        x.stroke();
      }
    });
  }

  function texAroRadio() {
    return criarCanvasTex(256, (x, S) => {
      x.fillStyle = '#181c22';
      x.fillRect(0, 0, S, S);
      x.fillStyle = '#eab308';
      const passo = 32;
      for (let i = -S; i < S * 2; i += passo) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i + passo * .48, 0);
        x.lineTo(i + passo * .48 - S * .4, S);
        x.lineTo(i - S * .4, S);
        x.closePath();
        x.fill();
      }
    }, true, true);
  }

  V.texBrilho = function () {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(.25, 'rgba(255,255,255,.55)');
    g.addColorStop(.6, 'rgba(255,255,255,.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };

  V.texColmeia = function () {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#111316'; x.fillRect(0, 0, 512, 512);
    x.strokeStyle = 'rgba(160,170,185,.85)'; x.lineWidth = 2.2;
    const r = 16, w = r * Math.sqrt(3);
    for (let row = -1; row < 24; row++) for (let col = -1; col < 14; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * r * 1.5;
      x.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + k * Math.PI / 3;
        x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      }
      x.closePath(); x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  function initTexturasEMateriais() {
    if (T && M) return;
    T = V.T = {
      escovado: texEscovado(),
      torneado: texTorneado(),
      mineral: texMineral(),
      cristal: texCristal(),
      aroRadio: texAroRadio()
    };
    M = V.M = {
      vidroAmpola: new THREE.MeshPhysicalMaterial({
        color: '#e4f3ff', metalness: 0, roughness: .05,
        transparent: true, opacity: .13, clearcoat: 1, clearcoatRoughness: .04,
        ior: 1.48, envMapIntensity: 1.1, depthWrite: false, side: THREE.DoubleSide
      }),
      vidroEspesso: new THREE.MeshPhysicalMaterial({
        color: '#c9e8ff', metalness: 0, roughness: .06,
        transparent: true, opacity: .18, clearcoat: 1, clearcoatRoughness: .05,
        ior: 1.54, envMapIntensity: 1.1, depthWrite: false, side: THREE.DoubleSide
      }),
      oleoMineral: new THREE.MeshPhysicalMaterial({
        color: '#ffe9a8', metalness: 0, roughness: .08,
        transparent: true, opacity: .14, clearcoat: .9, clearcoatRoughness: .06,
        envMapIntensity: .8, depthWrite: false
      }),
      tampaEscura: new THREE.MeshPhysicalMaterial({
        color: '#1b2028', metalness: .65, roughness: .35,
        roughnessMap: T.escovado, bumpMap: T.escovado, bumpScale: .004,
        clearcoat: .35, envMapIntensity: 1.2
      }),
      tampaInox: new THREE.MeshPhysicalMaterial({
        color: '#c6cdd6', metalness: .88, roughness: .32,
        roughnessMap: T.escovado, bumpMap: T.escovado, bumpScale: .004,
        clearcoat: .4, envMapIntensity: 1.35
      }),
      tampaRadio: new THREE.MeshPhysicalMaterial({
        map: T.aroRadio, metalness: .72, roughness: .34,
        clearcoat: .4, envMapIntensity: 1.3
      }),
      grafite: new THREE.MeshPhysicalMaterial({
        color: '#25282e', metalness: .22, roughness: .82,
        roughnessMap: T.mineral, bumpMap: T.mineral, bumpScale: .012,
        clearcoat: .06, envMapIntensity: .85
      }),
      diamante: new THREE.MeshPhysicalMaterial({
        color: 0xffffff, metalness: 0, roughness: 0,
        transmission: 1, ior: 2.42, thickness: .42,
        specularIntensity: 1, envMapIntensity: 2.6,
        flatShading: true, iridescence: .55, iridescenceIOR: 1.8,
        iridescenceThicknessRange: [180, 620]
      })
    };
  }

  /* ---------- ambiente de vitrine de museu (RoomEnvironment + Softboxes + PMREM) ---------- */
  V.ambienteEstudio = function (renderer) {
    const pm = new THREE.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();

    // Estúdio próprio (céu em degradê + softboxes). O RoomEnvironment foi retirado porque suas
    // paredes ficavam na frente do céu e das softboxes, e os metais refletiam um cinza escuro.
    const cena = new THREE.Scene();
    cena.traverse(o => {
      if (o.isMesh && o.material) {
        if (o.material.emissive && o.material.emissiveIntensity) {
          o.material.emissiveIntensity *= .8;
        }
        if (o.material.color) {
          o.material.color.multiplyScalar(.9);
        }
      }
    });

    const ceu = new THREE.Mesh(
      new THREE.SphereGeometry(48, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec3 vP; void main(){
          float y = vP.y;
          vec3 c = mix(vec3(.13,.14,.16), vec3(.46,.50,.56), smoothstep(-.35,.15,y));
          c = mix(c, vec3(.78,.82,.88), smoothstep(.2,.9,y));
          c += vec3(.22,.16,.1) * pow(max(0., dot(vP, normalize(vec3(.55,.4,.7)))), 8.);
          gl_FragColor = vec4(c, 1.);
        }`
      })
    );
    cena.add(ceu);

    const painel = (w, h, pos, cor, mult = 1) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({color: new THREE.Color(cor).multiplyScalar(mult), side: THREE.DoubleSide})
      );
      m.position.copy(pos); m.lookAt(0, 0, 0); cena.add(m);
    };
    painel(14, 7, new THREE.Vector3(16, 15, 20), '#fff5e6', 1.9);
    painel(8, 16, new THREE.Vector3(-22, 8, 12), '#b8d7ff', 1.45);
    painel(28, 3.2, new THREE.Vector3(0, 26, 4), '#ffffff', 2.2);
    painel(22, 3.5, new THREE.Vector3(0, 18, -22), '#d6eeff', 1.6);
    painel(7, 7, new THREE.Vector3(-8, -10, 18), '#5a6b82', .75);
    // Softboxes frontais (atrás do observador): sem elas os metais vistos de frente refletiam
    // só escuridão e pareciam pretos, em vez de prateados/dourados como na vida real.
    painel(30, 9, new THREE.Vector3(0, 6, 30), '#ffffff', 1.5);
    painel(16, 6, new THREE.Vector3(14, -4, 24), '#ffe9cf', 1.1);
    painel(16, 6, new THREE.Vector3(-14, -2, 24), '#cfe4ff', 1.0);

    const tex = pm.fromScene(cena, .022).texture;
    pm.dispose();
    if (cena.dispose) cena.dispose();
    return tex;
  };

  /* ---------- criação das geometrias compartilhadas ---------- */
  function geoAmpolaSelada() {
    const pts = [
      new THREE.Vector2(0, -.25),
      new THREE.Vector2(.072, -.245),
      new THREE.Vector2(.095, -.215),
      new THREE.Vector2(.102, -.16),
      new THREE.Vector2(.102, .11),
      new THREE.Vector2(.096, .145),
      new THREE.Vector2(.052, .185),
      new THREE.Vector2(.026, .225),
      new THREE.Vector2(.015, .265),
      new THREE.Vector2(0, .275)
    ];
    return new THREE.LatheGeometry(pts, 28);
  }

  function geoFrascoVidro() {
    const pts = [
      new THREE.Vector2(0, -.22),
      new THREE.Vector2(.125, -.22),
      new THREE.Vector2(.14, -.20),
      new THREE.Vector2(.142, .12),
      new THREE.Vector2(.132, .145),
      new THREE.Vector2(.095, .165),
      new THREE.Vector2(.095, .205),
      new THREE.Vector2(.105, .21),
      new THREE.Vector2(.105, .222),
      new THREE.Vector2(.088, .222)
    ];
    return new THREE.LatheGeometry(pts, 28);
  }

  function geoCilindroUsinado() {
    const pts = [
      new THREE.Vector2(0, -.20),
      new THREE.Vector2(.125, -.20),
      new THREE.Vector2(.148, -.178),
      new THREE.Vector2(.148, .178),
      new THREE.Vector2(.125, .20),
      new THREE.Vector2(0, .20)
    ];
    return new THREE.LatheGeometry(pts, 32);
  }

  function geoBobinaCobre() {
    class Helice extends THREE.Curve {
      getPoint(t) {
        const voltas = 6.5;
        const a = t * Math.PI * 2 * voltas;
        const r = .135 + Math.sin(t * Math.PI) * .018;
        const y = (t - .5) * .33;
        return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      }
    }
    const espiral = new THREE.TubeGeometry(new Helice(), 140, .022, 8, false);
    const ponta1 = new THREE.CylinderGeometry(.02, .02, .12, 8);
    ponta1.rotateZ(Math.PI / 2); ponta1.translate(.15, -.165, .04);
    const ponta2 = new THREE.CylinderGeometry(.02, .02, .11, 8);
    ponta2.rotateZ(.6); ponta2.translate(-.14, .175, -.03);
    return juntar([espiral, ponta1, ponta2]);
  }

  function geoFitaEspiral() {
    const parts = [];
    const passos = 68;
    for (let i = 0; i < passos; i++) {
      const t0 = i / passos, t1 = (i + 1) / passos;
      const a0 = t0 * Math.PI * 6.4, a1 = t1 * Math.PI * 6.4;
      const r0 = .045 + t0 * .165, r1 = .045 + t1 * .165;
      const x0 = Math.cos(a0) * r0, z0 = Math.sin(a0) * r0;
      const x1 = Math.cos(a1) * r1, z1 = Math.sin(a1) * r1;
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) * 1.15;
      const seg = new THREE.BoxGeometry(len, .085, .01);
      seg.rotateY(-Math.atan2(dz, dx));
      seg.translate((x0 + x1) / 2, (t0 - .45) * .06, (z0 + z1) / 2);
      parts.push(seg);
    }
    return juntar(parts);
  }

  function geoWafer() {
    const disco = new THREE.CylinderGeometry(.21, .21, .024, 32);
    const pos = disco.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getZ(i) > .165) pos.setZ(i, .165);
    }
    disco.computeVertexNormals();
    disco.rotateX(1.18); disco.rotateZ(.24);
    const frag = new THREE.OctahedronGeometry(.085, 0);
    frag.scale(1.1, .65, 1.3);
    frag.rotateY(.7); frag.translate(.11, -.13, .08);
    return juntar([disco, frag]);
  }

  function geoAparas(seed) {
    const R = seeded(seed), parts = [];
    for (let i = 0; i < 11; i++) {
      const g = new THREE.TorusGeometry(.055 + R() * .045, .012 + R() * .008, 6, 14, Math.PI * (.8 + R() * .9));
      g.scale(1.2, .75, 1);
      g.rotateX(R() * 6.28); g.rotateY(R() * 6.28); g.rotateZ(R() * 6.28);
      g.translate((R() - .5) * .22, (R() - .35) * .16, (R() - .5) * .22);
      parts.push(g);
    }
    return juntar(parts);
  }

  function geoGranulado(seed) {
    const R = seeded(seed), parts = [];
    for (let i = 0; i < 18; i++) {
      const r = .034 + R() * .03;
      const g = new THREE.IcosahedronGeometry(r, 1);
      g.scale(1 + (R() - .5) * .35, .75 + R() * .35, 1 + (R() - .5) * .35);
      const ang = R() * 6.283, dist = Math.sqrt(R()) * .18;
      const y = (1 - dist / .22) * .11 * R() - .08;
      g.translate(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
      parts.push(g);
    }
    return juntar(parts);
  }

  function geoBismutoEscada() {
    const criarTorre = (escala, camadas) => {
      const parts = [];
      for (let i = 0; i < camadas; i++) {
        const s = (.36 - i * .046) * escala, h = .03 * escala, y = i * .031 * escala, t = .042 * escala;
        [[0, s / 2 - t / 2, s, t], [0, -s / 2 + t / 2, s, t], [s / 2 - t / 2, 0, t, s], [-s / 2 + t / 2, 0, t, s]]
          .forEach(([x, z, w, d]) => {
            const b = new THREE.BoxGeometry(w, h, d);
            b.translate(x, y, z);
            parts.push(b);
          });
      }
      return juntar(parts);
    };
    const t1 = criarTorre(1.0, 7);
    t1.rotateY(.45); t1.rotateX(.18); t1.translate(-.03, -.02, 0);
    const t2 = criarTorre(.72, 6);
    t2.rotateY(1.25); t2.rotateZ(-.45); t2.translate(.11, .05, .06);
    return juntar([t1, t2]);
  }

  function geoGalioDerretido() {
    let base = new THREE.IcosahedronGeometry(.19, 3);
    base.deleteAttribute('normal'); base.deleteAttribute('uv');
    base = L().mergeVertices(base);
    deformar(base, .22, 6.5, 31);
    base.scale(1.28, .48, 1.18);
    base.translate(0, -.12, 0);
    gerarUVEsferico(base);
    const c1 = new THREE.BoxGeometry(.11, .14, .11);
    c1.rotateY(.5); c1.rotateZ(.22); c1.translate(-.04, -.02, .02);
    const c2 = new THREE.BoxGeometry(.08, .10, .09);
    c2.rotateY(1.1); c2.rotateX(-.3); c2.translate(.08, -.04, -.04);
    return juntar([base, c1, c2]);
  }

  function geoGotasMercurio() {
    const parts = [];
    const main = new THREE.SphereGeometry(.17, 28, 18);
    main.scale(1.18, .38, 1.12);
    main.translate(-.02, -.12, 0);
    parts.push(main);
    [[.16, -.155, .09, .052], [-.15, -.16, .11, .042], [.08, -.162, -.15, .038]].forEach(([x, y, z, r]) => {
      const g = new THREE.SphereGeometry(r, 16, 12);
      g.scale(1.1, .68, 1.1);
      g.translate(x, y, z);
      parts.push(g);
    });
    return juntar(parts);
  }

  function geoEnxofre() {
    return aglomerado(9, 160, (R, i) => {
      const s = i === 0 ? 1.25 : .55 + R() * .75;
      const g = bipiramideOrtorrombica(.065 * s, .17 * s, .052 * s);
      g.translate(0, .06 * s, 0);
      return g;
    }, .21);
  }

  function geoEscamasIodo() {
    return aglomerado(13, 530, (R) => {
      const g = new THREE.CylinderGeometry(.055 + R() * .055, .055 + R() * .055, .012, 6);
      g.scale(1.2, 1, .85);
      g.translate(0, R() * .14, 0);
      return g;
    }, .22);
  }

  /* ---------- inicialização das geometrias compartilhadas ---------- */
  V.init = function () {
    if (G) return;
    initTexturasEMateriais();
    G = V.G = {};
    G.brilho = V.texBrilho();

    G.bloco = [0, 1, 2].map(k => {
      const g = new THREE.DodecahedronGeometry(.19, 0);
      deformar(g, .18, 6, k * 3 + 1);
      g.scale(1.2, .85, 1.05);
      return gerarUVEsferico(g);
    });
    G.pepita = [0, 1].map(k => {
      let g = new THREE.IcosahedronGeometry(.185, 3);
      g.deleteAttribute('normal'); g.deleteAttribute('uv');
      g = L().mergeVertices(g);
      deformar(g, .26, 7, k * 5 + 2);
      g.scale(1.22, .78, 1);
      return gerarUVEsferico(g);
    });
    G.cera = (() => {
      let g = new THREE.IcosahedronGeometry(.18, 3);
      g.deleteAttribute('normal'); g.deleteAttribute('uv');
      g = L().mergeVertices(g);
      deformar(g, .14, 4, 9);
      g.scale(1.25, .75, 1.05);
      return gerarUVEsferico(g);
    })();
    G.lingote = (() => {
      const g = new THREE.BoxGeometry(.44, .145, .23, 2, 1, 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) {
        p.setX(i, p.getX(i) * .78);
        p.setZ(i, p.getZ(i) * .7);
      }
      g.computeVertexNormals();
      return g;
    })();
    G.cuboEscovado = new (L().RoundedBoxGeometry)(.27, .27, .27, 3, .024);
    G.cilindroUsinado = geoCilindroUsinado();
    G.bobinaCobre = geoBobinaCobre();
    G.fitaEspiral = geoFitaEspiral();
    G.wafer = geoWafer();
    G.aparas = [geoAparas(11), geoAparas(29)];
    G.granulado = [geoGranulado(47), geoGranulado(73)];
    G.galio = geoGalioDerretido();
    G.mercurioGotas = geoGotasMercurio();
    G.enxofre = geoEnxofre();
    G.escamas = geoEscamasIodo();
    G.escada = geoBismutoEscada();

    G.cristal = [0, 1, 2].map(k => aglomerado(7, 40 + k, (R) => prismaHex(.032 + R() * .028, .14 + R() * .15, .058), .2));
    G.cristalCubico = aglomerado(5, 77, (R) => { const s = .085 + R() * .075; const g = new THREE.BoxGeometry(s, s, s); g.translate(0, s / 2, 0); return g; }, .24);
    G.laminas = G.escamas;
    G.gema = (() => {
      const pts = [new THREE.Vector2(0, -.18), new THREE.Vector2(.17, -.02), new THREE.Vector2(.18, 0), new THREE.Vector2(.11, .075), new THREE.Vector2(0, .075)];
      const g = new THREE.LatheGeometry(pts, 8).toNonIndexed();
      g.computeVertexNormals();
      return g;
    })();
    G.grafiteBase = (() => {
      const g = new THREE.DodecahedronGeometry(.17, 0);
      deformar(g, .2, 6, 6);
      g.scale(1.35, .62, 1.15);
      return gerarUVEsferico(g);
    })();

    // Recipientes e ampolas de laboratório
    G.ampola = geoAmpolaSelada();
    G.frasco = geoFrascoVidro();
    G.frascoTampa = new THREE.CylinderGeometry(.104, .104, .052, 24);
    G.frascoOleo = new THREE.CylinderGeometry(.126, .126, .27, 24);
    G.frascoLiqBaixo = new THREE.CylinderGeometry(.126, .124, .155, 24);
    G.frascoPoBaixo = new THREE.CylinderGeometry(.124, .122, .14, 24);
    G.ampolaLiqBase = new THREE.CylinderGeometry(.088, .082, .14, 24);
    G.ampolaVapor = new THREE.CylinderGeometry(.086, .086, .19, 20);
    G.ampolaGasCol = new THREE.CylinderGeometry(.082, .082, .29, 20);
    G.ampolaAnel = new THREE.CylinderGeometry(.096, .096, .036, 20);

    // Tubo de descarga de gases nobres
    G.capsula = new THREE.CapsuleGeometry(.078, .35, 8, 24);
    G.nucleoTubo = new THREE.CylinderGeometry(.02, .02, .35, 10);
    G.nucleoTuboHalo = new THREE.CylinderGeometry(.044, .044, .34, 12);
    G.eletrodo = new THREE.CylinderGeometry(.034, .034, .055, 14);
    G.tampaTubo = new THREE.CylinderGeometry(.082, .082, .042, 20);

    // Cápsula de contenção radioativa
    G.capsulaRadioVidro = new THREE.CylinderGeometry(.152, .152, .34, 28, 1, true);
    G.capsulaRadioTampa = new THREE.CylinderGeometry(.162, .162, .048, 28);
    G.capsulaRadioAro = new THREE.CylinderGeometry(.165, .165, .036, 28);
    G.cilindroMini = new THREE.CylinderGeometry(.068, .068, .2, 20);

    // Núcleo holográfico para elementos sintéticos (Z >= 104)
    G.nucleo = new THREE.IcosahedronGeometry(.11, 1);
    G.nucleoOcta = new THREE.OctahedronGeometry(.145, 0);
    G.anelHolo = new THREE.TorusGeometry(.21, .009, 8, 64);
    G.anelHolo2 = new THREE.TorusGeometry(.26, .006, 8, 64);

    // Estruturas base (compartilhadas com tabela.js e reator.js)
    G.pedestal = new THREE.CylinderGeometry(.27, .31, .035, 40);
    G.esfera = new THREE.SphereGeometry(1, 24, 16);
    G.esferaBaixa = new THREE.SphereGeometry(1, 12, 8);
    G.cilindro = new THREE.CylinderGeometry(1, 1, 1, 12, 1, false);
    G.cilindro.translate(0, .5, 0);
    G.cilindro.rotateX(Math.PI / 2);

    // Poça líquida animada compartilhada (usada quando elementos derretem com o slider)
    G.pocaTopo = new THREE.RingGeometry(.001, .3, 36, 6);
    G.pocaTopo.rotateX(-Math.PI / 2);
    G.pocaTopoBase = G.pocaTopo.attributes.position.array.slice();
    G.pocaLado = new THREE.CylinderGeometry(.3, .3, .13, 36, 1, true);
    G.pocaLado.translate(0, -.065, 0);
    G.pocaFundo = new THREE.CircleGeometry(.3, 36);
    G.pocaFundo.rotateX(Math.PI / 2);
    G.pocaFundo.translate(0, -.13, 0);

    // Partículas de gás e anéis
    G.gas = criarGeoGas(70);
    G.gasAmpola = criarGeoGas(34, 19);
    G.ring = new THREE.TorusGeometry(1, .006, 6, 96);
  };

  function criarGeoGas(n, seed = 3) {
    const R = seeded(seed), g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), s = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) s[i] = R();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(s, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    return g;
  }
  V.criarGeoGas = criarGeoGas;

  /* ---------- materiais ---------- */
  V.uniformesGlobais = {uTime: {value: 0}, uScale: {value: 600}};

  V.matGas = function (cor, opac, tam, caixa) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: V.uniformesGlobais.uTime, uScale: V.uniformesGlobais.uScale,
        uColor: {value: new THREE.Color(cor)}, uOpacity: {value: opac},
        uSize: {value: tam}, uBox: {value: caixa}, uSpeed: {value: 1}
      },
      vertexShader: `attribute vec4 aSeed; uniform float uTime,uScale,uSize,uBox,uSpeed; varying float vA;
        void main(){ float t=uTime*uSpeed;
          vec3 p=vec3(sin(t*(.25+aSeed.x*.5)+aSeed.y*6.283), sin(t*(.2+aSeed.z*.45)+aSeed.w*6.283), cos(t*(.22+aSeed.y*.5)+aSeed.x*9.));
          p+=.35*vec3(sin(t*1.3*aSeed.w+aSeed.z*7.),cos(t*1.1*aSeed.x+aSeed.y*5.),sin(t*.9*aSeed.y+aSeed.w*3.));
          p=clamp(p/1.35,-1.,1.)*uBox;
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          gl_PointSize=uSize*(.55+aSeed.z*.9)*projectionMatrix[1][1]*uScale/-mv.z;
          vA=.55+.45*sin(t*1.7*aSeed.x+aSeed.w*10.); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying float vA;
        void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d); gl_FragColor=vec4(uColor*(.6+.6*a),a*a*uOpacity*vA); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
  };

  V.matSolido = function (vis, extra) {
    initTexturasEMateriais();
    const isMetal = (vis.m || 0) > .5;
    const texTipo = vis.tex;
    const cfg = {
      color: new THREE.Color(vis.c),
      metalness: vis.m ? Math.min(1, vis.m) : 0,
      roughness: vis.r ?? .34,
      envMapIntensity: isMetal ? 1.55 : 1.1,
      clearcoat: isMetal ? .18 : .35,
      clearcoatRoughness: isMetal ? .22 : .28
    };
    if (texTipo === 'escovado') {
      cfg.roughnessMap = T.escovado; cfg.bumpMap = T.escovado; cfg.bumpScale = .005;
    } else if (texTipo === 'torneado') {
      cfg.roughnessMap = T.torneado; cfg.bumpMap = T.torneado; cfg.bumpScale = .006;
    } else if (texTipo === 'mineral') {
      cfg.roughnessMap = T.mineral; cfg.bumpMap = T.mineral; cfg.bumpScale = .012;
    } else if (texTipo === 'cristal') {
      cfg.bumpMap = T.cristal; cfg.bumpScale = .004;
    }
    const m = new THREE.MeshPhysicalMaterial(Object.assign(cfg, extra || {}));
    if (vis.iri) {
      m.iridescence = typeof vis.iri === 'number' ? vis.iri : 1;
      m.iridescenceIOR = vis.iriIOR || 1.85;
      m.iridescenceThicknessRange = vis.iriRange || [170, 840];
    }
    return m;
  };

  /* ---------- cor de corpo negro (incandescência) ---------- */
  V.corpoNegro = function (Tval, alvo) {
    const t = Tval / 100; let r, g, b;
    if (t <= 66) {
      r = 255;
      g = 99.47 * Math.log(t) - 161.12;
      b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
    } else {
      r = 329.7 * Math.pow(t - 60, -.1332);
      g = 288.12 * Math.pow(t - 60, -.0755);
      b = 255;
    }
    const cl = v => Math.max(0, Math.min(255, v)) / 255;
    return (alvo || new THREE.Color()).setRGB(cl(r), cl(g), cl(b), THREE.SRGBColorSpace);
  };

  /* =====================================================================
     CATÁLOGO DE ARQUÉTIPOS REAIS DE MUSEU (118 ELEMENTOS)
     Define forma, acabamento PBR, textura e recipiente autêntico por símbolo
     ===================================================================== */
  const SPECIMENS = {
    // Gases Nobres — tubos de descarga elétrica com plasma real
    He: {tipo: 'gasNobre', brilho: '#ffaa7c'},
    Ne: {tipo: 'gasNobre', brilho: '#ff3b14'},
    Ar: {tipo: 'gasNobre', brilho: '#9678ff'},
    Kr: {tipo: 'gasNobre', brilho: '#e4dcff'},
    Xe: {tipo: 'gasNobre', brilho: '#4cb8ff'},
    Rn: {tipo: 'gasNobre', brilho: '#ff4f62', radio: true},

    // Gases incolores — mostrados como nas coleções reais de elementos: tubos de descarga
    // acesos, cada um com a cor verdadeira que o gás emite quando a eletricidade passa por ele
    H:  {tipo: 'gasNobre', brilho: '#ff4fa3'},
    N:  {tipo: 'gasNobre', brilho: '#c66bff'},
    O:  {tipo: 'gasNobre', brilho: '#d9c4ff'},
    // Gases coloridos — ampolas seladas com névoa da cor real do gás
    F:  {tipo: 'ampolaGas', cor: '#ece676', opac: .46, dens: .58},
    Cl: {tipo: 'ampolaGas', cor: '#b5db30', opac: .68, dens: .85},

    // Líquidos & Baixo Ponto de Fusão
    Hg: {tipo: 'mercurio', cor: '#e3e8ee'},
    Br: {tipo: 'bromo', corLiq: '#5e1406', corVap: '#d95a18'},
    Ga: {tipo: 'galio', cor: '#cfd7e0'},
    Cs: {tipo: 'cesio', cor: '#f0d57c'},

    // Metais Preciosos e Icônicos
    Au: {tipo: 'ouro', cor: '#ffca2c'},
    Cu: {tipo: 'bobina', cor: '#e07442', r: .17, tex: 'escovado'},
    Ag: {tipo: 'prata', cor: '#f0f2f6'},
    Bi: {tipo: 'bismuto', cor: '#d8c8e6'},
    Fe: {tipo: 'cubo', cor: '#8e959e', r: .26, tex: 'escovado'},
    Ti: {tipo: 'cilindro', cor: '#a4aab2', r: .22, tex: 'torneado', iri: .42, iriRange: [220, 460]},
    W:  {tipo: 'cubo', cor: '#676c74', r: .24, tex: 'escovado'},
    Pt: {tipo: 'lingote', cor: '#dfe2e6', r: .11, tex: 'escovado'},
    Al: {tipo: 'lingote', cor: '#d8dce2', r: .20, tex: 'escovado'},
    Cr: {tipo: 'cristalMetal', cor: '#e2e7ee', r: .05},
    Ni: {tipo: 'granulado', cor: '#cec6b4', r: .18, tex: 'escovado'},
    Zn: {tipo: 'cristalMetal', cor: '#b3c0ca', r: .26, tex: 'cristal'},
    Pb: {tipo: 'lingote', cor: '#686d75', r: .46, tex: 'mineral'},
    Sn: {tipo: 'granulado', cor: '#cfd4da', r: .20, tex: 'escovado'},
    Co: {tipo: 'cilindro', cor: '#9ca5b2', r: .20, tex: 'torneado'},
    Mn: {tipo: 'pepita', cor: '#aea59e', r: .34, tex: 'mineral'},
    V:  {tipo: 'cilindro', cor: '#a6acb4', r: .22, tex: 'torneado'},
    Zr: {tipo: 'cilindro', cor: '#c2c7ce', r: .22, tex: 'torneado'},
    Nb: {tipo: 'cilindro', cor: '#a3a8b8', r: .20, tex: 'torneado', iri: .32, iriRange: [260, 520]},
    Mo: {tipo: 'cubo', cor: '#b2b7be', r: .22, tex: 'escovado'},
    Ru: {tipo: 'cristalMetal', cor: '#c6cbd1', r: .14},
    Rh: {tipo: 'lingote', cor: '#e4e7ec', r: .08},
    Pd: {tipo: 'lingote', cor: '#d4d3ce', r: .12, tex: 'escovado'},
    Cd: {tipo: 'cilindro', cor: '#b8c0c8', r: .26, tex: 'torneado'},
    In: {tipo: 'lingote', cor: '#cdd2d8', r: .18},
    Hf: {tipo: 'cubo', cor: '#b6bcc4', r: .24, tex: 'escovado'},
    Ta: {tipo: 'cilindro', cor: '#8b929d', r: .24, tex: 'torneado'},
    Re: {tipo: 'cubo', cor: '#bcc0c6', r: .20, tex: 'escovado'},
    Os: {tipo: 'cristalMetal', cor: '#9cb0c9', r: .12},
    Ir: {tipo: 'lingote', cor: '#d7dade', r: .11, tex: 'escovado'},
    Sc: {tipo: 'aparas', cor: '#cfd2d6', r: .24},
    Y:  {tipo: 'aparas', cor: '#c7cbd0', r: .26},
    Tl: {tipo: 'frascoInerte', cor: '#969ca4', r: .38, forma: 'cilindro'},

    // Não-Metais, Semimetais e Cristais
    C:  {tipo: 'carbono'},
    S:  {tipo: 'enxofre', cor: '#f5e227'},
    I:  {tipo: 'iodo', cor: '#332544', vapor: '#a64dff'},
    Si: {tipo: 'wafer', cor: '#61748c', r: .06, iri: .38, iriRange: [200, 480]},
    Ge: {tipo: 'wafer', cor: '#9ca3ac', r: .09, iri: .18},
    P:  {tipo: 'fosforo', cor: '#8e1c17'},
    B:  {tipo: 'cristalNaoMetal', cor: '#38312e', m: .48, r: .24},
    As: {tipo: 'frascoInerte', cor: '#767d85', r: .26, forma: 'escamas'},
    Se: {tipo: 'granulado', cor: '#5a5054', m: .65, r: .18, tex: 'mineral'},
    Sb: {tipo: 'cristalMetal', cor: '#c2c8d0', m: .92, r: .16},
    Te: {tipo: 'cristalMetal', cor: '#b4bac2', m: .86, r: .18},

    // Metais Alcalinos (em frasco com óleo mineral) e Alcalinoterrosos
    Li: {tipo: 'alcalinoOleo', cor: '#9ea3ab', r: .34},
    Na: {tipo: 'alcalinoOleo', cor: '#d9dde2', r: .22},
    K:  {tipo: 'alcalinoOleo', cor: '#cfd3dc', r: .26},
    Rb: {tipo: 'alcalinoOleo', cor: '#d2d4ce', r: .24},
    Be: {tipo: 'cilindro', cor: '#a7acb4', r: .24, tex: 'torneado'},
    Mg: {tipo: 'fitaEspiral', cor: '#d3d7dc', r: .22},
    Ca: {tipo: 'frascoInerte', cor: '#d8d6ce', r: .38, forma: 'granulado'},
    Sr: {tipo: 'frascoInerte', cor: '#ded5b2', r: .36, forma: 'aparas'},
    Ba: {tipo: 'frascoInerte', cor: '#cbc9bd', r: .38, forma: 'cilindro'},

    // Lantanídeos
    La: {tipo: 'frascoInerte', cor: '#c8cbc7', r: .30, forma: 'aparas'},
    Ce: {tipo: 'frascoInerte', cor: '#c8c4b4', r: .32, forma: 'cilindro'},
    Pr: {tipo: 'frascoInerte', cor: '#c2c5b6', r: .32, forma: 'aparas'},
    Nd: {tipo: 'frascoInerte', cor: '#c6c9cc', r: .28, forma: 'cilindro'},
    Pm: {tipo: 'radioCapsula', cor: '#c0c5cc', brilho: '#5ae6c8'},
    Sm: {tipo: 'aparas', cor: '#cdc9be', r: .28},
    Eu: {tipo: 'frascoInerte', cor: '#d4cca8', r: .34, forma: 'pepita'},
    Gd: {tipo: 'cubo', cor: '#c8ccd2', r: .24, tex: 'escovado'},
    Tb: {tipo: 'cilindro', cor: '#c4c8ce', r: .24, tex: 'torneado'},
    Dy: {tipo: 'aparas', cor: '#c9cdd4', r: .24},
    Ho: {tipo: 'cubo', cor: '#cbd0d6', r: .24, tex: 'escovado'},
    Er: {tipo: 'cilindro', cor: '#d2cbd0', r: .24, tex: 'torneado'},
    Tm: {tipo: 'aparas', cor: '#c7cbd2', r: .24},
    Yb: {tipo: 'lingote', cor: '#d8d4c2', r: .22, tex: 'escovado'},
    Lu: {tipo: 'cubo', cor: '#cdd1d8', r: .22, tex: 'escovado'},

    // Radioativos clássicos — cápsula de contenção blindada com brilho sutil
    Tc: {tipo: 'radioCapsula', cor: '#c4c9d0', brilho: '#5cd8ff'},
    Po: {tipo: 'radioCapsula', cor: '#9ca1a8', brilho: '#62d6ff'},
    At: {tipo: 'radioCapsula', cor: '#565962', brilho: '#c27dff'},
    Fr: {tipo: 'radioCapsula', cor: '#d2cdc0', brilho: '#ff8a5c'},
    Ra: {tipo: 'radioCapsula', cor: '#e6ebe2', brilho: '#62ff9e'},
    Ac: {tipo: 'radioCapsula', cor: '#c2cad2', brilho: '#62ccff'},
    Th: {tipo: 'radioCapsula', cor: '#a9aea9', brilho: '#66d6ff'},
    Pa: {tipo: 'radioCapsula', cor: '#b4b9b9', brilho: '#66d6ff'},
    U:  {tipo: 'radioCapsula', cor: '#7d8386', brilho: '#5eff8a'},
    Np: {tipo: 'radioCapsula', cor: '#a3a9ad', brilho: '#62d0ff'},
    Pu: {tipo: 'radioCapsula', cor: '#989a96', brilho: '#ff964f'},
    Am: {tipo: 'radioCapsula', cor: '#c3c7c8', brilho: '#6cd8ff'},
    Cm: {tipo: 'radioCapsula', cor: '#bcc0c4', brilho: '#b37dff'},
    Bk: {tipo: 'radioCapsula', cor: '#aeb4bc', brilho: '#70d0ff'},
    Cf: {tipo: 'radioCapsula', cor: '#a8b0ba', brilho: '#5ae6ff'},
    Es: {tipo: 'radioCapsula', cor: '#b0b6c0', brilho: '#60b8ff'},
    Fm: {tipo: 'radioCapsula', cor: '#a6aeb8', brilho: '#8f8cff'},
    Md: {tipo: 'radioCapsula', cor: '#a4acb6', brilho: '#9d7dff'},
    No: {tipo: 'radioCapsula', cor: '#a8b0ba', brilho: '#b57dff'},
    Lr: {tipo: 'radioCapsula', cor: '#aab2bc', brilho: '#6cd4ff'}
  };

  /* ---------- helpers de construção de espécimes ---------- */
  function sprite(cor, tam, opac) {
    const m = new THREE.SpriteMaterial({
      map: G.brilho, color: new THREE.Color(cor).multiplyScalar(2.1),
      transparent: true, opacity: opac, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false
    });
    const s = new THREE.Sprite(m); s.scale.setScalar(tam); return s;
  }
  V.sprite = sprite;

  function addVidroFrasco(grp) {
    const ext = new THREE.Mesh(G.frasco, M.vidroAmpola); ext.renderOrder = 2;
    const tampa = new THREE.Mesh(G.frascoTampa, M.tampaEscura); tampa.position.y = .235;
    grp.add(ext, tampa);
    return ext;
  }

  function addVidroAmpola(grp) {
    const ext = new THREE.Mesh(G.ampola, M.vidroAmpola); ext.renderOrder = 2;
    grp.add(ext);
    return ext;
  }

  function construirSintetico(el, grp) {
    const cores = ['#4ce0ff', '#6aa6ff', '#8f7cff', '#c46bff', '#ff6bc4', '#50f5d4'];
    const cor = cores[(el.z - 104) % cores.length];
    const corSec = cores[(el.z - 102) % cores.length];

    const nucleoMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cor), emissive: new THREE.Color(cor), emissiveIntensity: 1.55,
      roughness: .15, metalness: .2, transparent: true, opacity: .82,
      clearcoat: 1, envMapIntensity: 1.8
    });
    const cascaMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cor).multiplyScalar(1.6), wireframe: true,
      transparent: true, opacity: .42, toneMapped: false
    });
    const anelMat1 = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cor).multiplyScalar(1.7), transparent: true, opacity: .78, toneMapped: false
    });
    const anelMat2 = new THREE.MeshBasicMaterial({
      color: new THREE.Color(corSec).multiplyScalar(1.5), transparent: true, opacity: .55, toneMapped: false
    });

    const core = new THREE.Mesh(G.nucleo, nucleoMat);
    const casca = new THREE.Mesh(G.nucleoOcta, cascaMat);
    const anel1 = new THREE.Mesh(G.anelHolo, anelMat1);
    const anel2 = new THREE.Mesh(G.anelHolo2, anelMat2);
    anel1.rotation.set(1.1, .3, 0);
    anel2.rotation.set(.5, 1.2, .8);

    const halo = sprite(cor, .82, .34);
    grp.add(core, casca, anel1, anel2, halo);
    grp.userData.usarPedestal = false;
    grp.userData.aura = halo;
    grp.userData.anim = (t) => {
      const f = el.z * .7;
      core.rotation.y = t * .65 + f;
      core.rotation.x = t * .42;
      casca.rotation.y = -t * .45 + f;
      casca.rotation.z = t * .32;
      anel1.rotation.x = 1.1 + t * .9;
      anel1.rotation.y = t * .55 + f;
      anel2.rotation.y = -t * .75 + f;
      anel2.rotation.z = .8 + t * .6;
      const p = 1 + .06 * Math.sin(t * 2.8 + f);
      core.scale.setScalar(p);
      halo.material.opacity = .24 + .12 * Math.sin(t * 2.4 + f);
    };
  }

  function construirGasNobre(el, spec, grp) {
    const cor = spec.brilho || el.vis.brilho || '#66ccff';
    const tubo = new THREE.Group();

    const vidro = new THREE.Mesh(G.capsula, M.vidroAmpola); vidro.renderOrder = 2;
    const nucleoMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cor).multiplyScalar(2.3), toneMapped: false
    });
    const nucleo = new THREE.Mesh(G.nucleoTubo, nucleoMat);
    const plasmaMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cor).multiplyScalar(1.3), transparent: true, opacity: .34,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
    const plasma = new THREE.Mesh(G.nucleoTuboHalo, plasmaMat);

    tubo.add(vidro, nucleo, plasma);
    [.22, -.22].forEach(y => {
      const e = new THREE.Mesh(G.eletrodo, M.tampaInox); e.position.y = y;
      const t = new THREE.Mesh(G.tampaTubo, spec.radio ? M.tampaRadio : M.tampaEscura);
      t.position.y = y > 0 ? .24 : -.24;
      tubo.add(e, t);
    });

    const halo = sprite(cor, .92, .48);
    tubo.add(halo);
    // inclinado para a direita (o símbolo fica no canto esquerdo) e um pouco menor
    tubo.rotation.z = -.42; tubo.scale.setScalar(.88); tubo.position.set(.03, -.02, 0);
    grp.add(tubo);
    grp.userData.usarPedestal = false;
    grp.userData.anim = (t) => {
      const f = .86 + .14 * Math.sin(t * 19 + el.z) * Math.sin(t * 6.3);
      halo.material.opacity = .46 * f;
      nucleoMat.color.set(cor).multiplyScalar(2.1 + 1.0 * f);
      plasmaMat.opacity = .26 + .12 * f;
      tubo.rotation.y = Math.sin(t * .45 + el.z) * .25;
    };
  }

  function construirAmpolaGas(el, spec, grp) {
    const ampola = new THREE.Group();
    const vidro = new THREE.Mesh(G.capsula, M.vidroAmpola); vidro.renderOrder = 2;
    const colMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(spec.cor), roughness: .4, metalness: 0,
      transparent: true, opacity: spec.opac * .55, depthWrite: false
    });
    const col = new THREE.Mesh(G.ampolaGasCol, colMat);
    const gm = V.matGas(spec.cor, Math.min(.95, spec.opac + .25), .075, .07);
    const pts = new THREE.Points(G.gasAmpola, gm);
    pts.scale.set(.75, 2.2, .75);

    ampola.add(vidro, col, pts);
    [.235, -.235].forEach(y => {
      const t = new THREE.Mesh(G.tampaTubo, M.tampaInox); t.position.y = y;
      ampola.add(t);
    });
    ampola.rotation.z = -.38; ampola.scale.setScalar(.9); ampola.position.set(.03, -.02, 0);
    grp.add(ampola);
    grp.userData.gasMat = gm;
    grp.userData.usarPedestal = false;
    grp.userData.anim = (t) => { ampola.rotation.y = Math.sin(t * .4 + el.z) * .3; };
  }

  /* =====================================================================
     FÁBRICA PROCEDURAL DE AMOSTRAS 3D — createElementSpecimen(el, estado)
     ===================================================================== */
  V.createElementSpecimen = function (el, estado) {
    const vis = el.vis || {c: '#a8aeb6', m: 1, r: .3};
    const grp = new THREE.Group();
    const mats = [];
    grp.userData = {mats, anim: null, usarPedestal: true};

    const nativo = TP.estadoEm(el, 298.15);
    const usarArquetipo = estado === nativo || estado === 'desconhecido';
    const spec = SPECIMENS[el.s];

    // 1) Elementos sintéticos superpesados (Z >= 104) ou estado desconhecido
    if (el.z >= 104 || estado === 'desconhecido') {
      construirSintetico(el, grp);
      return grp;
    }

    // 2) Arquétipos especiais de museu (no estado físico nativo)
    if (usarArquetipo && spec) {
      const tp = spec.tipo;

      if (tp === 'gasNobre') {
        construirGasNobre(el, spec, grp);
      } else if (tp === 'ampolaGas') {
        construirAmpolaGas(el, spec, grp);
      } else if (tp === 'mercurio') {
        const hgMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.cor), metalness: 1, roughness: .02,
          clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.35
        });
        mats.push(hgMat);
        const gotas = new THREE.Mesh(G.mercurioGotas, hgMat);
        gotas.position.y = -.15;
        const prato = new THREE.Mesh(new THREE.CylinderGeometry(.25, .23, .055, 32, 1, true), M.vidroAmpola);
        prato.position.y = -.30; prato.renderOrder = 2;
        const aro = new THREE.Mesh(new THREE.TorusGeometry(.25, .008, 8, 36), M.tampaInox);
        aro.rotation.x = Math.PI / 2; aro.position.y = -.272;
        grp.add(gotas, prato, aro);
        grp.userData.giro = gotas;
      } else if (tp === 'bromo') {
        const bGrp = new THREE.Group();
        addVidroAmpola(bGrp);
        const liqMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.corLiq), metalness: 0, roughness: .06,
          clearcoat: 1, transparent: true, opacity: .94, envMapIntensity: 1.6
        });
        mats.push(liqMat);
        const liq = new THREE.Mesh(G.ampolaLiqBase, liqMat); liq.position.y = -.155;
        const vapMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(spec.corVap), transparent: true, opacity: .34, depthWrite: false
        });
        const vap = new THREE.Mesh(G.ampolaVapor, vapMat); vap.position.y = .02;
        const gm = V.matGas(spec.corVap, .55, .07, .06);
        const pts = new THREE.Points(G.gasAmpola, gm); pts.position.y = .04; pts.scale.set(.8, 1.3, .8);
        bGrp.add(liq, vap, pts);
        bGrp.position.y = -.10;
        grp.add(bGrp);
        grp.userData.gasMat = gm;
        grp.userData.giro = bGrp;
      } else if (tp === 'cesio') {
        const cGrp = new THREE.Group();
        addVidroAmpola(cGrp);
        const csMat = V.matSolido({c: spec.cor, m: 1, r: .08, tex: 'escovado'});
        mats.push(csMat);
        const liq = new THREE.Mesh(G.ampolaLiqBase, csMat); liq.position.y = -.155;
        cGrp.add(liq);
        cGrp.position.y = -.10;
        grp.add(cGrp);
        grp.userData.giro = cGrp;
      } else if (tp === 'galio') {
        const gaMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.cor), metalness: 1, roughness: .045,
          clearcoat: .9, clearcoatRoughness: .04, envMapIntensity: 2.15
        });
        mats.push(gaMat);
        const m = new THREE.Mesh(G.galio, gaMat); m.position.y = -.15;
        grp.add(m);
        grp.userData.giro = m;
      } else if (tp === 'ouro') {
        const auMat = V.matSolido({c: spec.cor, m: 1, r: .11, tex: 'escovado'});
        mats.push(auMat);
        const conjunto = new THREE.Group();
        const barra = new THREE.Mesh(G.lingote, auMat);
        barra.scale.setScalar(.86); barra.position.set(-.04, -.28, .02); barra.rotation.y = .48;
        const pep = new THREE.Mesh(G.pepita[0], auMat);
        pep.scale.setScalar(.62); pep.position.set(.12, -.26, -.08);
        conjunto.add(barra, pep);
        grp.add(conjunto);
        grp.userData.giro = conjunto;
      } else if (tp === 'prata') {
        const agMat = V.matSolido({c: spec.cor, m: 1, r: .06, tex: 'escovado'});
        mats.push(agMat);
        const conjunto = new THREE.Group();
        const barra = new THREE.Mesh(G.lingote, agMat);
        barra.scale.setScalar(.82); barra.position.set(-.05, -.28, -.03); barra.rotation.y = .35;
        const graos = new THREE.Mesh(G.granulado[0], agMat);
        graos.scale.setScalar(.72); graos.position.set(.07, -.26, .06);
        conjunto.add(barra, graos);
        grp.add(conjunto);
        grp.userData.giro = conjunto;
      } else if (tp === 'bobina') {
        const mat = V.matSolido({c: spec.cor, m: 1, r: spec.r, tex: spec.tex});
        mats.push(mat);
        const m = new THREE.Mesh(G.bobinaCobre, mat); m.position.y = -.14; m.rotation.x = .22;
        grp.add(m);
        grp.userData.giro = m;
      } else if (tp === 'fitaEspiral') {
        const mat = V.matSolido({c: spec.cor, m: 1, r: spec.r, tex: 'escovado'});
        mats.push(mat);
        const m = new THREE.Mesh(G.fitaEspiral, mat); m.position.y = -.24; m.rotation.x = .28;
        grp.add(m);
        grp.userData.giro = m;
      } else if (tp === 'bismuto') {
        const mat = V.matSolido({
          c: spec.cor, m: 1, r: .14, iri: 1.0, iriIOR: 1.95, iriRange: [150, 880]
        }, {flatShading: true});
        mats.push(mat);
        const m = new THREE.Mesh(G.escada, mat); m.position.y = -.29;
        grp.add(m);
        grp.userData.giro = m;
      } else if (tp === 'carbono') {
        const conjunto = new THREE.Group();
        const gMat = M.grafite.clone();
        mats.push(gMat);
        const grafite = new THREE.Mesh(G.grafiteBase, gMat);
        grafite.position.set(-.07, -.25, -.02); grafite.rotation.y = .5;
        const diam = new THREE.Mesh(G.gema, M.diamante);
        diam.scale.setScalar(.66); diam.position.set(.11, -.16, .09); diam.rotation.set(.28, .4, -.18);
        conjunto.add(grafite, diam);
        grp.add(conjunto);
        grp.userData.giro = conjunto;
      } else if (tp === 'enxofre') {
        const sMat = V.matSolido({c: spec.cor, m: 0, r: .26, tex: 'cristal'}, {
          flatShading: true, clearcoat: .65, clearcoatRoughness: .18
        });
        mats.push(sMat);
        const m = new THREE.Mesh(G.enxofre, sMat); m.position.y = -.33; m.scale.setScalar(1.3);
        grp.add(m);
        grp.userData.giro = m;
      } else if (tp === 'iodo') {
        const iGrp = new THREE.Group();
        const iMat = V.matSolido({c: spec.cor, m: .72, r: .2, tex: 'cristal'}, {flatShading: true});
        mats.push(iMat);
        const esc = new THREE.Mesh(G.escamas, iMat); esc.position.y = -.30;
        const halo = sprite(spec.vapor, .72, .34); halo.position.y = -.06;
        const gm = V.matGas(spec.vapor, .42, .065, .15);
        const pts = new THREE.Points(G.gasAmpola, gm); pts.position.y = .02;
        iGrp.add(esc, halo, pts);
        grp.add(iGrp);
        grp.userData.gasMat = gm;
        grp.userData.giro = esc;
      } else if (tp === 'wafer') {
        const wMat = V.matSolido({
          c: spec.cor, m: .9, r: spec.r, iri: spec.iri || 0, iriRange: spec.iriRange
        });
        mats.push(wMat);
        const m = new THREE.Mesh(G.wafer, wMat); m.position.y = -.14;
        grp.add(m);
        grp.userData.giro = m;
      } else if (tp === 'fosforo') {
        // Fósforo branco guardado debaixo d'água (pega fogo sozinho no ar) + pedaços de fósforo
        // vermelho ao lado; o brilho verde é a quimiluminescência que deu nome ao elemento.
        const pGrp = new THREE.Group();
        addVidroFrasco(pGrp);
        const agua = new THREE.Mesh(G.frascoOleo, new THREE.MeshPhysicalMaterial({
          color: '#9fd8ff', roughness: .05, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: .8
        }));
        agua.position.y = -.07; agua.renderOrder = 1;
        const bMat = V.matSolido({c: '#f3ecc8', m: 0, r: .55}, {emissive: new THREE.Color('#7dff9a'), emissiveIntensity: .25});
        const vMat = V.matSolido({c: spec.cor, m: .05, r: .78, tex: 'mineral'});
        mats.push(bMat, vMat);
        const bastao = new THREE.Mesh(G.cilindroMini, bMat); bastao.scale.set(.7, .8, .7); bastao.position.set(-.035, -.11, 0); bastao.rotation.z = .5;
        const verm = new THREE.Mesh(G.pepita[1], vMat); verm.scale.setScalar(.32); verm.position.set(.06, -.16, .03);
        const brilho = sprite('#7dff9a', .5, .3); brilho.position.set(-.03, -.08, 0);
        pGrp.add(bastao, verm, agua, brilho);
        pGrp.position.y = -.13;
        grp.add(pGrp);
        grp.userData.giro = pGrp;
        grp.userData.anim = (t) => { brilho.material.opacity = .22 + .14 * Math.sin(t * 1.9) * Math.sin(t * .7 + 1); };
      } else if (tp === 'alcalinoOleo') {
        const aGrp = new THREE.Group();
        addVidroFrasco(aGrp);
        const oleo = new THREE.Mesh(G.frascoOleo, M.oleoMineral);
        oleo.position.y = -.07; oleo.renderOrder = 1;
        const mMat = V.matSolido({c: spec.cor, m: .95, r: spec.r, tex: 'mineral'});
        mats.push(mMat);
        const p1 = new THREE.Mesh(G.bloco[el.z % 3], mMat);
        p1.scale.setScalar(.48); p1.position.set(-.02, -.11, .01); p1.rotation.set(.3, .7, .2);
        const p2 = new THREE.Mesh(G.bloco[(el.z + 1) % 3], mMat);
        p2.scale.setScalar(.34); p2.position.set(.04, -.02, -.02); p2.rotation.set(.8, .2, .5);
        aGrp.add(p1, p2, oleo);
        aGrp.position.y = -.13;
        grp.add(aGrp);
        grp.userData.giro = aGrp;
      } else if (tp === 'frascoInerte') {
        const fGrp = new THREE.Group();
        addVidroFrasco(fGrp);
        const mMat = V.matSolido({c: spec.cor, m: .92, r: spec.r, tex: 'mineral'});
        mats.push(mMat);
        const geo = spec.forma === 'cilindro' ? G.cilindroMini
          : spec.forma === 'aparas' ? G.aparas[el.z % 2]
          : spec.forma === 'granulado' ? G.granulado[el.z % 2]
          : spec.forma === 'escamas' ? G.escamas
          : G.pepita[el.z % 2];
        const m = new THREE.Mesh(geo, mMat);
        m.scale.setScalar(spec.forma === 'cilindro' ? .95 : .68);
        m.position.y = spec.forma === 'cilindro' ? -.10 : -.13;
        fGrp.add(m);
        fGrp.position.y = -.13;
        grp.add(fGrp);
        grp.userData.giro = fGrp;
      } else if (tp === 'radioCapsula') {
        const rGrp = new THREE.Group();
        const vidro = new THREE.Mesh(G.capsulaRadioVidro, M.vidroEspesso); vidro.renderOrder = 2;
        const base = new THREE.Mesh(G.capsulaRadioTampa, M.tampaEscura); base.position.y = -.185;
        const topo = new THREE.Mesh(G.capsulaRadioTampa, M.tampaEscura); topo.position.y = .185;
        const aroBase = new THREE.Mesh(G.capsulaRadioAro, M.tampaRadio); aroBase.position.y = -.145;
        const aroTopo = new THREE.Mesh(G.capsulaRadioAro, M.tampaRadio); aroTopo.position.y = .145;

        const mMat = V.matSolido({c: spec.cor, m: .95, r: .28, tex: 'torneado'});
        mMat.emissive = new THREE.Color(spec.brilho);
        mMat.emissiveIntensity = .14;
        mats.push(mMat);
        const amostra = new THREE.Mesh(el.z % 2 === 0 ? G.cilindroMini : G.pepita[el.z % 2], mMat);
        if (el.z % 2 !== 0) amostra.scale.setScalar(.55);
        const brilho = sprite(spec.brilho, .72, .26);

        rGrp.add(amostra, vidro, base, topo, aroBase, aroTopo, brilho);
        rGrp.position.y = -.14;
        grp.add(rGrp);
        grp.userData.giro = rGrp;
        grp.userData.aura = brilho;
        grp.userData.anim = (t) => {
          brilho.material.opacity = .18 + .1 * Math.sin(t * 2.2 + el.z);
          brilho.scale.setScalar(.68 + .06 * Math.sin(t * 1.6 + el.z));
        };
      } else {
        const mat = V.matSolido({
          c: spec.cor || vis.c, m: spec.m ?? vis.m ?? 1, r: spec.r ?? vis.r ?? .26,
          tex: spec.tex || 'escovado', iri: spec.iri || vis.iri, iriRange: spec.iriRange
        }, {
          flatShading: tp === 'cristalMetal' || tp === 'cristalNaoMetal'
        });
        mats.push(mat);

        let geo, yPos = -.20;
        if (tp === 'cubo') { geo = G.cuboEscovado; yPos = -.21; }
        else if (tp === 'cilindro') { geo = G.cilindroUsinado; yPos = -.15; }
        else if (tp === 'lingote') { geo = G.lingote; yPos = -.275; }
        else if (tp === 'aparas') { geo = G.aparas[el.z % 2]; yPos = -.21; }
        else if (tp === 'granulado') { geo = G.granulado[el.z % 2]; yPos = -.21; }
        else if (tp === 'cristalMetal' || tp === 'cristalNaoMetal') { geo = G.cristal[el.z % 3]; yPos = -.31; }
        else if (tp === 'pepita') { geo = G.pepita[el.z % 2]; yPos = -.21; }
        else { geo = G.bloco[el.z % 3]; yPos = -.21; }

        const m = new THREE.Mesh(geo, mat);
        m.position.y = yPos;
        if (tp === 'cubo') m.rotation.set(.18, .55, .08);
        if (tp === 'lingote') m.rotation.y = .45;
        if (tp === 'cilindro') m.rotation.z = .12;
        grp.add(m);
        grp.userData.giro = m;
      }

      if (el.radioativo && !grp.userData.aura) {
        const s = sprite('#58d8ff', .82, .22); grp.add(s); grp.userData.aura = s;
        const a0 = grp.userData.anim;
        grp.userData.anim = (t, dt) => {
          a0 && a0(t, dt);
          s.material.opacity = .14 + .1 * Math.sin(t * 2.3 + el.z);
        };
      }
      return grp;
    }

    // 3) Estados físicos dinâmicos provocados pelo slider de temperatura
    if (estado === 'solido') {
      const congelado = nativo !== 'solido';
      const geo = congelado ? G.cristal[el.z % 3] : (el.metal ? G.cuboEscovado : G.cristal[(el.z + 1) % 3]);
      const mat = congelado
        ? new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(vis.sol || vis.c), roughness: .14, metalness: 0,
            transmission: .62, thickness: .24, ior: 1.32, envMapIntensity: 1.6
          })
        : V.matSolido({c: vis.c, m: el.metal ? 1 : .1, r: vis.r ?? .28, tex: el.metal ? 'escovado' : 'mineral'});
      mats.push(mat);
      const m = new THREE.Mesh(geo, mat);
      m.position.y = congelado ? -.31 : -.21;
      grp.add(m);
      grp.userData.giro = m;
    } else if (estado === 'liquido') {
      const cor = vis.liq || vis.c;
      const metalico = el.metal;
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(cor), metalness: metalico ? 1 : 0, roughness: metalico ? .03 : .07,
        transparent: !metalico, opacity: metalico ? 1 : .82, envMapIntensity: metalico ? 2.1 : 1.5,
        clearcoat: 1, side: THREE.DoubleSide
      });
      mats.push(mat);
      const topo = new THREE.Mesh(G.pocaTopo, mat);
      const lado = new THREE.Mesh(G.pocaLado, mat);
      const fundo = new THREE.Mesh(G.pocaFundo, mat);
      const poca = new THREE.Group();
      poca.add(topo, lado, fundo);
      poca.position.y = -.24;
      grp.add(poca);
      grp.userData.usarPedestal = false;
      if (vis.vapor || (!metalico && el.peK && el.peK < 400)) {
        const gm = V.matGas(vis.vapor || vis.gas || cor, .45, .09, .26);
        const p = new THREE.Points(G.gas, gm); p.position.y = .08; p.scale.set(1, .55, 1); grp.add(p);
        grp.userData.gasMat = gm;
      }
    } else if (estado === 'gas') {
      const cor = vis.gas || vis.c;
      const opac = vis.dens ? .88 : (el.metal ? .72 : .56);
      const gm = V.matGas(cor, opac, .1, .34);
      grp.add(new THREE.Points(G.gas, gm));
      grp.userData.gasMat = gm;
      grp.userData.usarPedestal = false;
    }

    if (el.radioativo) {
      const s = sprite('#58d8ff', .85, .24); grp.add(s); grp.userData.aura = s;
      const a0 = grp.userData.anim;
      grp.userData.anim = (t, dt) => {
        a0 && a0(t, dt);
        s.material.opacity = .16 + .1 * Math.sin(t * 2.3 + el.z);
        s.scale.setScalar(.82 + .07 * Math.sin(t * 1.7 + el.z));
      };
    }
    return grp;
  };

  // Alias para compatibilidade total com o restante do projeto
  V.amostra = V.createElementSpecimen;

  /* Ondulação compartilhada da superfície dos líquidos */
  V.animarPoca = function (t) {
    const p = G.pocaTopo.attributes.position, b = G.pocaTopoBase;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3], z = b[i * 3 + 2], r = Math.hypot(x, z);
      p.array[i * 3 + 1] = .006 * Math.sin(r * 38 - t * 3.2) + .004 * Math.sin(x * 25 + t * 2.1) * Math.cos(z * 22 - t * 1.7);
    }
    p.needsUpdate = true;
    G.pocaTopo.computeVertexNormals();
  };

  /* =====================================================================
     RÓTULO GRAVADO A LASER (textura de canvas — alta legibilidade)
     ===================================================================== */
  V.rotulo = function (el) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    const vivo = TP.Pro.estilo === 'vivo';
    const fam = vivo ? '#ffffff' : TP.FAMILIAS[el.fam].cor;
    x.clearRect(0, 0, S, S);
    // Layout de "célula de tabela periódica": número e massa no alto, símbolo grande logo abaixo,
    // nome embaixo. O miolo do cubo fica livre para a amostra real aparecer sem cobrir as letras.
    let g = x.createLinearGradient(0, 0, 0, 138);
    g.addColorStop(0, 'rgba(2,6,14,.50)'); g.addColorStop(.75, 'rgba(2,6,14,.22)'); g.addColorStop(1, 'rgba(2,6,14,0)');
    x.fillStyle = g; rr(x, 8, 8, S - 16, 132, 16); x.fill();
    g = x.createLinearGradient(0, 192, 0, S - 8);
    g.addColorStop(0, 'rgba(2,6,14,0)'); g.addColorStop(.45, 'rgba(2,6,14,.42)'); g.addColorStop(1, 'rgba(2,6,14,.62)');
    x.fillStyle = g; rr(x, 8, 192, S - 16, S - 200, 16); x.fill();
    x.strokeStyle = 'rgba(205,232,255,.26)'; x.lineWidth = 2; rr(x, 9, 9, S - 18, S - 18, 18); x.stroke();
    x.fillStyle = fam; x.globalAlpha = .95; rr(x, 22, S - 19, S - 44, 5, 2.5); x.fill(); x.globalAlpha = 1;
    x.shadowColor = 'rgba(0,0,0,.95)';
    x.shadowBlur = 9;
    x.shadowOffsetY = 2;
    x.fillStyle = 'rgba(244,250,255,.98)';
    x.font = '700 32px Sora, system-ui, sans-serif'; x.textBaseline = 'alphabetic';
    x.fillText(el.z, 24, 46);
    x.font = '500 18px Sora, system-ui, sans-serif'; x.textAlign = 'right';
    x.fillText(el.massaTxt, S - 22, 42);
    x.textAlign = 'left';
    x.font = `700 ${vivo ? 74 : 66}px Sora, system-ui, sans-serif`;
    x.fillText(el.s, 20, 118);
    let fs = 22; x.font = `600 ${fs}px Sora, system-ui, sans-serif`;
    while (x.measureText(el.nome).width > S - 48 && fs > 12) { fs--; x.font = `600 ${fs}px Sora, system-ui, sans-serif`; }
    x.fillText(el.nome, 24, 228);
    x.shadowBlur = 0; x.shadowOffsetY = 0;
    if (el.radioativo) radiacao(x, S - 34, 76, 14);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  function rr(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r);
    x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function radiacao(x, cx, cy, r) {
    x.save(); x.fillStyle = '#ffd43b'; x.shadowColor = '#ffd43b'; x.shadowBlur = 6;
    x.beginPath(); x.arc(cx, cy, r * .22, 0, 7); x.fill();
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + k * 2 * Math.PI / 3;
      x.beginPath();
      x.moveTo(cx + Math.cos(a - .52) * r * .34, cy + Math.sin(a - .52) * r * .34);
      x.arc(cx, cy, r, a - .52, a + .52);
      x.arc(cx, cy, r * .34, a + .52, a - .52, true);
      x.closePath(); x.fill();
    }
    x.restore();
  }

  /* =====================================================================
     ÁTOMO DE BOHR 3D
     ===================================================================== */
  V.bohr = function (el) {
    const g = new THREE.Group();
    const A = TP.Acel.comum(el.z).a, Nn = A - el.z; // isótopo mais comum
    const total = Math.min(A, 90), np = Math.max(1, Math.round(total * el.z / A)), nn = total - np;
    const rN = .055 * Math.cbrt(total);
    const mp = new THREE.MeshPhysicalMaterial({color: '#ff5a4f', roughness: .35, clearcoat: .6, emissive: '#5a0d08', emissiveIntensity: .4});
    const mn = new THREE.MeshPhysicalMaterial({color: '#9fb4c8', roughness: .35, clearcoat: .6});
    const nucleo = new THREE.Group(); g.add(nucleo);
    const R = seeded(el.z * 17), tipos = [];
    for (let i = 0; i < np; i++) tipos.push(1);
    for (let i = 0; i < nn; i++) tipos.push(0);
    tipos.sort(() => R() - .5);
    tipos.forEach((t, i) => {
      const k = i + .5, phi = Math.acos(1 - 2 * k / total), th = Math.PI * (1 + Math.sqrt(5)) * k;
      const rr2 = rN * Math.cbrt((i + 1) / total);
      const m = new THREE.Mesh(G.esferaBaixa, t ? mp : mn); m.scale.setScalar(.042);
      m.position.set(Math.cos(th) * Math.sin(phi) * rr2, Math.cos(phi) * rr2, Math.sin(th) * Math.sin(phi) * rr2);
      nucleo.add(m);
    });
    const halo = sprite('#ff8a70', rN * 6 + .2, .35); g.add(halo);
    const eMat = new THREE.MeshBasicMaterial({color: new THREE.Color('#7fe8ff').multiplyScalar(1.8), toneMapped: false});
    const camadas = [];
    el.camadas.forEach((n, i) => {
      const raio = .32 + i * .17;
      const piv = new THREE.Group(); piv.rotation.set(R() * 1.2 - .6, R() * 6.28, R() * 1.2 - .6);
      const anel = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({color: '#5ec8ff', transparent: true, opacity: .35, toneMapped: false}));
      anel.scale.setScalar(raio); anel.rotation.x = Math.PI / 2; piv.add(anel);
      const els = new THREE.Group(); piv.add(els);
      for (let k = 0; k < n; k++) {
        const e = new THREE.Mesh(G.esferaBaixa, eMat); e.scale.setScalar(.026);
        const a = k / n * Math.PI * 2; e.position.set(Math.cos(a) * raio, 0, Math.sin(a) * raio); els.add(e);
      }
      g.add(piv); camadas.push({els, vel: .9 / (1 + i * .45) * (i % 2 ? -1 : 1)});
    });
    g.userData.anim = (t, dt) => {
      camadas.forEach(c => c.els.rotation.y += c.vel * dt);
      nucleo.rotation.y += dt * .3; nucleo.rotation.x += dt * .17;
    };
    g.userData.info = {protons: el.z, neutrons: Nn, eletrons: el.z};
    return g;
  };

  /* =====================================================================
     SUBSTÂNCIA REAL (modo macro) na Câmara de Síntese — caixa ±0.9
     ===================================================================== */
  V.substanciaMacro = function (sub) {
    const g = new THREE.Group(), v = sub.vis, base = -.86;
    let anim = null;
    if (v.t === 'liq') {
      const h = .62;
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(v.c), transmission: .92, roughness: .03, ior: 1.34, thickness: 1.2,
        transparent: true, opacity: 1, envMapIntensity: 1.6, attenuationColor: new THREE.Color(v.c),
        attenuationDistance: 2.4, side: THREE.DoubleSide
      });
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(1.7, h, 1.7), mat); corpo.position.y = base + h / 2;
      const topoGeo = new THREE.PlaneGeometry(1.7, 1.7, 40, 40); topoGeo.rotateX(-Math.PI / 2);
      const b0 = topoGeo.attributes.position.array.slice();
      const topo = new THREE.Mesh(topoGeo, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(v.c), roughness: .02, transmission: .9, ior: 1.34, thickness: .3,
        envMapIntensity: 2, transparent: true, side: THREE.DoubleSide
      }));
      topo.position.y = base + h + .002;
      g.add(corpo, topo);
      let bolhas = null;
      if (v.bolhas) {
        bolhas = new THREE.InstancedMesh(G.esferaBaixa, new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: 0, transmission: 1, ior: 1.1, thickness: .05, envMapIntensity: 2}), 60);
        g.add(bolhas);
      }
      const R = seeded(5), bseed = Array.from({length: 60}, () => [R() * 1.5 - .75, R() * 1.5 - .75, R(), .012 + R() * .02]);
      const dm = new THREE.Matrix4();
      anim = (t) => {
        const p = topoGeo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = b0[i * 3], z = b0[i * 3 + 2];
          p.array[i * 3 + 1] = .018 * Math.sin(x * 5 + t * 1.6) * Math.cos(z * 4 - t * 1.3) + .01 * Math.sin(Math.hypot(x, z) * 9 - t * 2.4);
        }
        p.needsUpdate = true; topoGeo.computeVertexNormals();
        if (bolhas) {
          bseed.forEach((b, i) => {
            const y = base + ((b[2] + t * .18) % 1) * h;
            dm.makeScale(b[3], b[3], b[3]).setPosition(b[0], y, b[1]);
            bolhas.setMatrixAt(i, dm);
          });
          bolhas.instanceMatrix.needsUpdate = true;
        }
      };
      g.userData.nivel = (k) => { corpo.scale.y = Math.max(.001, k); corpo.position.y = base + h * k / 2; topo.position.y = base + h * k + .002; };
    } else if (v.t === 'gas') {
      const geo = criarGeoGas(900, 11);
      const m = V.matGas(v.c, .35 + (v.d || .4) * .6, .12, .82);
      const p = new THREE.Points(geo, m); g.add(p);
      g.userData.gasMat = m;
    } else if (v.t === 'cri') {
      const h = v.h, R = seeded(sub.id.length * 19 + 3);
      const transp = !!v.tr;
      const mat = transp
        ? new THREE.MeshPhysicalMaterial({color: new THREE.Color(v.c), roughness: .04, metalness: 0, transmission: .95, ior: h === 'gema' ? 2.42 : 1.55, thickness: .5, envMapIntensity: 2, flatShading: true, specularIntensity: 1})
        : V.matSolido({c: v.c, m: v.m ?? .1, r: v.r ?? .3, iri: v.iri, tex: 'cristal'}, {flatShading: true});
      if (h === 'gema') {
        const gem = new THREE.Mesh(G.gema, mat); gem.scale.setScalar(3.2); gem.position.y = -.1; gem.rotation.x = .3; g.add(gem);
        for (let i = 0; i < 5; i++) {
          const s = new THREE.Mesh(G.gema, mat); s.scale.setScalar(.8 + R() * .5);
          const a = i / 5 * 6.28; s.position.set(Math.cos(a) * .62, base + .16, Math.sin(a) * .62);
          s.rotation.set(R() * 3, R() * 3, R() * 3); g.add(s);
        }
        anim = (t) => { gem.rotation.y = t * .4; };
      } else {
        const n = h === 'agulha' ? 26 : h === 'cubo' ? 14 : 11;
        for (let i = 0; i < n; i++) {
          let geo, s = .55 + R() * .6;
          if (h === 'cubo') geo = new THREE.BoxGeometry(.32, .32, .32);
          else if (h === 'octaedro') geo = new THREE.OctahedronGeometry(.24);
          else if (h === 'romboedro') { geo = new THREE.BoxGeometry(.34, .34, .34); geo.applyMatrix4(new THREE.Matrix4().makeShear(.35, 0, .25, 0, 0, 0)); }
          else if (h === 'agulha') { geo = prismaHex(.035, .7, .08); s = .6 + R() * .7; }
          else geo = prismaHex(.1, .55, .17);
          const m = new THREE.Mesh(geo, mat);
          const r = Math.sqrt(R()) * .62, a = R() * 6.28;
          m.scale.setScalar(s);
          m.position.set(Math.cos(a) * r, base + .1 * s + (h === 'prisma' || h === 'agulha' ? .05 : .08), Math.sin(a) * r);
          if (h === 'prisma' || h === 'agulha') { m.rotation.set((R() - .5) * 1.1, R() * 6, (R() - .5) * 1.1); m.position.y = base + .22 * s; }
          else m.rotation.set(R() * 6, R() * 6, R() * 6);
          g.add(m);
        }
        const leito = new THREE.Mesh(new THREE.CylinderGeometry(.85, .9, .05, 40), V.matSolido({c: '#1a1e26', m: .2, r: .6}));
        leito.position.y = base - .02; g.add(leito);
      }
    } else if (v.t === 'po') {
      const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push(new THREE.Vector2(Math.sin(k * Math.PI / 2) * .85, (1 - Math.pow(k, 1.6)) * .48)); }
      pts.reverse();
      let geo = new THREE.LatheGeometry(pts, 64); geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = L().mergeVertices(geo);
      deformar(geo, .04, 18, 3);
      gerarUVEsferico(geo);
      const mat = V.matSolido({c: v.c, m: 0, r: .92, tex: 'mineral'}); mat.clearcoat = 0;
      const monte = new THREE.Mesh(geo, mat); monte.position.y = base; g.add(monte);
      const graos = new THREE.InstancedMesh(G.esferaBaixa, mat, 380), R = seeded(4), dm = new THREE.Matrix4();
      for (let i = 0; i < 380; i++) {
        const a = R() * 6.28, r = .2 + R() * .82, y = base + Math.max(0, .48 * (1 - Math.pow(Math.min(1, r / .85), 1.6))) + .005;
        const s = .008 + R() * .014; dm.makeScale(s, s, s).setPosition(Math.cos(a) * r, y, Math.sin(a) * r);
        graos.setMatrixAt(i, dm);
      }
      g.add(graos);
    } else if (v.t === 'met') {
      const mat = V.matSolido({c: v.c, m: 1, r: v.r ?? .18, tex: 'escovado'});
      [[0, 0, -.32, 0], [0, 0, .32, .06], [0, .31, 0, Math.PI / 2 + .1]].forEach(([x, y, z, ry]) => {
        const m = new THREE.Mesh(G.lingote, mat); m.scale.setScalar(2.1); m.position.set(x, base + .16 + y, z); m.rotation.y = ry; g.add(m);
      });
      g.userData.mats = [mat];
    } else if (v.t === 'folha') {
      const tex = V.texColmeia(); tex.repeat.set(1.4, 1.4);
      const geo = new THREE.PlaneGeometry(1.5, 1.5, 30, 30), b0 = geo.attributes.position.array.slice();
      const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({map: tex, metalness: .6, roughness: .3, side: THREE.DoubleSide, envMapIntensity: 1.5, iridescence: .3}));
      m.rotation.x = -1.1; g.add(m);
      anim = (t) => {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = b0[i * 3], y = b0[i * 3 + 1];
          p.array[i * 3 + 2] = .06 * Math.sin(x * 3 + t) * Math.cos(y * 2.5 + t * .8);
        }
        p.needsUpdate = true; geo.computeVertexNormals(); m.rotation.z = t * .15;
      };
    }
    g.userData.anim = anim;
    return g;
  };

  /* =====================================================================
     MOLÉCULA 3D (modo micro) — esferas e bastões CPK
     ===================================================================== */
  const cacheCor = {};
  function matAtomo(el) {
    if (!cacheCor[el]) {
      cacheCor[el] = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(TP.CPK[el] || (TP.EL[el] && TP.EL[el].vis.c) || '#ff66cc'),
        roughness: .28, metalness: .05, clearcoat: .8, clearcoatRoughness: .2, envMapIntensity: 1.1
      });
    }
    return cacheCor[el];
  }
  V.matAtomo = matAtomo;
  V.raioVisual = el => .16 + (TP.RAIO[el] || 1.4) * .22;

  V.molecula = function (sub) {
    const geo = TP.geometriaMolecula(sub), g = new THREE.Group();
    const at = geo.atomos;
    let ext = 0; at.forEach(a => { ext = Math.max(ext, Math.hypot(a.p[0], a.p[1], a.p[2]) + V.raioVisual(a.el) * 2.2); });
    const esc = Math.min(.42, .78 / Math.max(ext, .01));
    const grandeRede = at.length > 30;
    const fatorEsfera = grandeRede ? .55 : geo.metalica ? 1.6 : 1;
    const pos = at.map(a => new THREE.Vector3(a.p[0], a.p[1], a.p[2]).multiplyScalar(esc));
    at.forEach((a, i) => {
      const m = new THREE.Mesh(G.esfera, matAtomo(a.el));
      m.scale.setScalar(V.raioVisual(a.el) * esc * 2.2 * fatorEsfera * (a.carga > 0 ? .8 : a.carga < 0 ? 1.15 : 1));
      m.position.copy(pos[i]); g.add(m);
    });
    const ionMat = new THREE.MeshBasicMaterial({color: '#9ad7ff', transparent: true, opacity: .35});
    const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
    geo.ligacoes.forEach(([a, b, o]) => {
      const pa = pos[a], pb = pos[b], dir = tmp.subVectors(pb, pa).clone();
      const perp = new THREE.Vector3().crossVectors(dir, Math.abs(dir.normalize().dot(up)) > .9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
      const rB = (grandeRede ? .028 : .045) * esc * 4;
      const linhas = o === 0 ? [[0, ionMat, rB * .35]] : o === 2 ? [[-1, null, rB * .7], [1, null, rB * .7]] : o === 3 ? [[-1.4, null, rB * .55], [0, null, rB * .55], [1.4, null, rB * .55]] : o === 1.5 ? [[0, null, rB], [1.6, null, rB * .4]] : [[0, null, rB]];
      linhas.forEach(([off, mat, r]) => {
        const d = perp.clone().multiplyScalar(off * rB * 1.4);
        const s = pa.clone().add(d), e = pb.clone().add(d), meio = s.clone().lerp(e, .5);
        [[s, meio, mat || matAtomo(at[a].el)], [meio, e, mat || matAtomo(at[b].el)]].forEach(([p0, p1, mm]) => {
          const c = new THREE.Mesh(G.cilindro, mm);
          c.position.copy(p0); c.lookAt(p1); c.scale.set(r, r, p0.distanceTo(p1)); g.add(c);
        });
      });
    });
    g.userData.n = at.length;
    return g;
  };
})();