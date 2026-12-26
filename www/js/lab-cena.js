/* =====================================================================
   CENA 3D DA BANCADA — os 4 tubos do Modo Laboratório
   Não cria outro contexto WebGL: pega emprestado o da Câmara de Síntese
   (TP.Reator.emprestar) ao abrir a bancada e devolve ao fechar.

   A tela (js/lab-ui.js) continua dona dos cliques: cada tubo 3D é desenhado
   exatamente atrás do botão dele. Aqui só entra a aparência de cada tubo e
   saem imagens. Medidas: a largura do vidro vale 1; y = 0 é o fundo do tubo.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const C = TP.LabCena = {}, N = 4, RE = .5, RI = .44, FUNDO = RE - RI, ELEVA = .155;
  const TIPOS = ['metal', 'po', 'cubo', 'cri'];
  const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = k => { k = limita(k); return k * k * (3 - 2 * k); };
  const semTremor = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  let L, V, rend, canvas, palco, cena, camera, composer = null, bloom, obs = null;
  let montada = false, ligada = false, pronta = false, vez = 0, leve = false, sujo = true, sobra = 0, tempo = 0;
  let H = 3.6, px = 100, vao = .44, yBancada = -.44, larg = 1, alt = 1, dist = 20, alvoY = 1, alvoYz = 1, distZ = 20, zoom = 0;
  let tubos = [], leito = [], grao = .13, geoVidro, geoDentro, geoBlind, geoHastes, geoSuporte;
  let pecas = {}, bolhas, pontosGas, uGas, faiscas, raio, onda, jato, anel, anelAlvo, luz, mesa;
  let selecionado = 0, alvoSolta = null, despejando = null, agenda = [], tremor = 0, recua = 0;
  let quadros = 0, soma = 0, ultimo = 0;
  let m4, m4b, v3, v3b, q4, cor;
  const MAX = () => leve ? {pecas: 30, bolhas: 12, gas: 26, vapor: 12, faiscas: 70, seg: 22} : {pecas: 64, bolhas: 24, gas: 54, vapor: 24, faiscas: 160, seg: 40};

  C.ativa = () => ligada;
  C.aoLento = null; // avisado quando o aparelho não dá conta

  /* =====================================================================
     SHADERS
     ===================================================================== */
  const RUIDO = `
    float hh(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
    float nn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
  const SAIDA = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';

  /* líquido: uma só malha do tamanho do tubo, "cortada" na altura do nível. Como o corte é feito
     no espaço do mundo, a superfície continua na horizontal quando o tubo inclina para despejar */
  const LIQ_V = 'varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }';
  const LIQ_F = `
    uniform vec3 uCor,uQuente,uEixo; uniform float uNivel,uOpac,uOnda,uVort,uTempo,uMetal,uInclina; varying vec3 vW,vN;
    float onda(vec2 p){ return uOnda*(.55*sin(p.x*9.+uTempo*3.1)*cos(p.y*8.-uTempo*2.7)+.45*sin(p.x*17.-uTempo*5.3+p.y*13.)); }
    float altura(vec2 p){ float r=min(1.,length(p)/${RI}); return uNivel+onda(p)+(1.-uInclina)*(.045*smoothstep(.72,1.,r)+uVort*(r*r-.5)); }
    void main(){
      vec2 p=vW.xz-uEixo.xz; float n=altura(p); if(vW.y>n||uNivel<-90.) discard;
      vec3 N=normalize(vN),Vi=normalize(cameraPosition-vW),c; float a; vec3 Lz=normalize(vec3(.45,.75,.6));
      #ifdef FRENTE
        float b=1.-abs(dot(N,Vi)),prof=n-vW.y;
        float qt=min(1.,dot(uQuente,vec3(.7))); vec3 viva=uCor*uCor*1.15+uCor*.12;
        c=mix(uCor,viva,.75)*(1.1-.32*smoothstep(0.,2.4,prof)-.5*smoothstep(.35,1.,b)+.3*exp(-pow((N.x-.35)*3.2,2.)))*(1.-.75*qt);
        c+=vec3(1.)*.35*pow(max(dot(reflect(-Lz,N),Vi),0.),40.);
        c+=(uCor*.5+.25)*smoothstep(.05,.0,prof)*(1.-uMetal*.5);
        float faixa=smoothstep(.0,.6,N.x*.75+.25)*(1.-smoothstep(.55,.95,N.x*.75+.25));
        c=mix(c,uCor*(.3+1.25*faixa)*(1.-.7*qt),uMetal);
        a=mix(uOpac,1.,max(uMetal,.55*pow(b,2.)));
        c+=uQuente*(.5+.75*nn(vec3(vW.x*3.,vW.y*4.+uTempo*.15,uTempo*.4)))*(1.-.45*b); a=max(a,qt);
      #else
        vec3 d=-Vi; float k=(uNivel-cameraPosition.y)/min(d.y,-1e-4); vec2 s=(cameraPosition+d*k).xz-uEixo.xz; float r=length(s)/${RI};
        if(d.y<0.&&(r<1.04||uInclina>.2)){
          float e=.03; vec3 M=normalize(vec3(altura(s-vec2(e,0.))-altura(s+vec2(e,0.)),2.*e,altura(s-vec2(0.,e))-altura(s+vec2(0.,e))));
          float f=pow(1.-max(dot(M,Vi),0.),2.5);
          float qt=min(1.,dot(uQuente,vec3(.7))); c=uCor*(.5+.35*dot(M,Lz))*(1.-.5*qt)+vec3(.75,.88,1.)*(.07+.28*f)*(1.-uMetal*.4)*(1.-.8*qt)+vec3(1.)*.5*pow(max(dot(reflect(-Lz,M),Vi),0.),24.);
          c+=(uCor*.4+.2)*smoothstep(.72,.98,r)*(1.-uInclina); c*=1.-min(.6,uVort*2.6)*smoothstep(.75,0.,r);
        } else c=uCor*.45;
        c+=uQuente*1.05; a=mix(.55+.4*uOpac,1.,uMetal);
      #endif
      gl_FragColor=vec4(c,a);
      ${SAIDA}
    }`;

  /* gás colorido (névoa) e plasma: duas aparências do mesmo volume */
  const NEV_V = 'varying vec3 vL,vN,vV; void main(){ vL=position; vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*mv; }';
  const NEV_F = `uniform vec3 uCor; uniform float uOp,uTempo,uBase,uH; varying vec3 vL,vN,vV;
    void main(){ if(vL.y<uBase||uOp<.01) discard; float b=abs(dot(normalize(vN),normalize(vV)));
      #ifdef PLASMA
        float o=nn(vec3(vL.x*3.,vL.y*2.2-uTempo*1.4,uTempo*.8)),fio=vL.x/${RI}-(nn(vec3(vL.y*1.5,uTempo*.9,3.))-.5)*1.3*smoothstep(0.,.8,vL.y)*smoothstep(uH,uH-.8,vL.y);
        float nucleo=exp(-fio*fio*26.); vec3 c=uCor*(pow(b,1.6)*(.26+.34*o)+nucleo*1.25)+vec3(1.,.95,.9)*pow(nucleo,5.)*.55;
        gl_FragColor=vec4(c*uOp,1.);
      #else
        float o=nn(vec3(vL.x*2.4,vL.y*1.5-uTempo*.22,vL.z*2.4+uTempo*.13))*.65+nn(vec3(vL.x*5.,vL.y*3.6+uTempo*.17,vL.z*5.))*.35;
        gl_FragColor=vec4(uCor*(.75+.5*o),uOp*pow(b,.8)*(.3+.95*o)*smoothstep(uH+.02,uH-.45,vL.y)*smoothstep(uBase,uBase+.12,vL.y));
      #endif
      ${SAIDA}
    }`;

  const CHAMA_F = `uniform float uF,uTempo,uS; varying vec2 vU;
    void main(){ vec2 p=vec2((vU.x-.5)*2.,vU.y); float t=uTempo*1.5+uS;
      p.x+=(nn(vec3(p.x*2.,p.y*2.8-t*2.2,t*.5))-.5)*.4*p.y; float topo=(.42+.5*uF)*(.62+.6*nn(vec3(p.x*4.2+uS,t*1.5,uS)))*(1.-.25*p.x*p.x); float y=p.y/topo;
      float lar=mix(.12,.6,smoothstep(0.,.4,y))*(1.-smoothstep(.45,1.,y)*.8)*(.5+.5*uF), d=abs(p.x)/max(lar,.01);
      float corpo=smoothstep(1.,.15,d)*smoothstep(1.02,.45,y)*smoothstep(0.,.05,y), miolo=smoothstep(.55,.0,d)*smoothstep(.62,.1,y);
      vec3 fria=mix(vec3(.1,.32,1.),vec3(.45,.8,1.),miolo), quente=mix(vec3(1.,.32,.05),vec3(1.,.85,.5),miolo);
      vec3 c=mix(fria,quente,smoothstep(.25,.9,uF)*smoothstep(.05,.6,y));
      gl_FragColor=vec4(c*corpo*(1.1+uF*.7)*min(1.,uF*6.),1.);
      ${SAIDA} }`;
  const RAIO_F = `uniform float uOp,uS; varying vec2 vU;
    void main(){ vec2 p=vec2((vU.x-.5)*2.,(vU.y-.5)*2.); float g=1.-p.x*p.x, c=0.;
      for(int i=0;i<3;i++){ float s=uS+float(i)*7.; float y=((nn(vec3(p.x*3.+s,s,0.))-.5)*1.3+(nn(vec3(p.x*9.+s,s,4.))-.5)*.5)*g; c+=.035/(abs(p.y-y)+.02)*(i==0?1.:.4); }
      c*=smoothstep(1.,.85,abs(p.x))*smoothstep(1.,.6,abs(p.y)); gl_FragColor=vec4((vec3(.45,.7,1.)*c+vec3(1.)*max(0.,c-.9))*uOp,1.);
      ${SAIDA} }`;
  const PLANO_V = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

  /* partículas de gás dentro do tubo, vapor saindo da boca e névoa gelada: um único desenho para os 4 tubos */
  const GAS_V = `attribute vec4 aS; attribute vec2 aI; uniform float uTempo,uPx,uDist,uH; uniform vec3 uPos[4],uCorG[4],uCorV[4]; uniform vec4 uG[4]; uniform float uFase[4]; varying vec4 vC;
    void main(){ int i=int(aI.x+.5); vec4 g=uG[i]; vec3 p,c; float a,tam;
      if(aI.y<.5){ float t=uFase[i],h=max(.2,uH-g.x-.3);
        vec3 m=vec3(sin(t*(.3+aS.x*.6)+aS.y*6.28),sin(t*(.25+aS.z*.5)+aS.w*6.28),cos(t*(.28+aS.y*.6)+aS.x*9.)); m.xz/=max(1.,length(m.xz));
        p=vec3(m.x*.35,g.x+.14+(m.y*.5+.5)*h,m.z*.35); a=g.y*(.55+.45*sin(t*1.3*aS.x+aS.w*10.)); tam=.09+.1*aS.z; c=uCorG[i];
      } else if(g.w>.02){ float k=fract(aS.x+uTempo*(.1+.08*aS.y)),an=aS.z*6.283,r=.58+k*.55; p=vec3(cos(an)*r,.72-k*k*1.15,sin(an)*r); a=g.w*.3*sin(k*3.14); tam=.4+.5*k; c=vec3(.72,.86,1.);
      } else { float k=fract(aS.x+uTempo*(.2+.16*aS.y)); p=vec3((aS.z-.5)*.55+sin(k*5.+aS.w*6.)*.16*k,uH+.02+k*1.05,(aS.w-.5)*.5); a=g.z*.42*sin(k*3.14); tam=.24+.55*k; c=uCorV[i]; }
      vec4 mv=viewMatrix*vec4(p+uPos[i],1.); gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*mv; gl_PointSize=tam*uPx*uDist/-mv.z; vC=vec4(c,a); }`;
  const GAS_F = `varying vec4 vC; void main(){ float a=smoothstep(.5,0.,length(gl_PointCoord-.5)); gl_FragColor=vec4(vC.rgb*(.75+.45*a),a*a*vC.a); ${'\n' + SAIDA} }`;

  const FUNDO_F = `varying vec2 vU; void main(){ vec2 p=(vU-.5)*vec2(46.,26.); float r=length(p*vec2(.16,.3)-vec2(0.,-.1)); vec3 c=mix(vec3(.03,.075,.16),vec3(.006,.011,.024),smoothstep(0.,1.5,r));
      vec2 g=abs(fract(p*.8)-.5); float l=smoothstep(.485,.5,max(g.x,g.y)); c+=vec3(.1,.35,.5)*l*.22*smoothstep(1.3,.1,r); gl_FragColor=vec4(c,1.); ${'\n' + SAIDA} }`;

  /* vidro barato: a transparência acompanha a borda e os reflexos (sem "transmission", que desenharia tudo duas vezes) */
  function matVidro(lado, u, cfg) {
    const m = new THREE.MeshStandardMaterial(Object.assign({color: '#dff1ff', metalness: 0, roughness: .12, transparent: true, depthWrite: false, side: lado, envMapIntensity: 1}, cfg));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl; uniform float uGelo; uniform vec3 uTinta;' + RUIDO).replace('#include <opaque_fragment>', `
        float fz=1.-abs(dot(normalize(vViewPosition),normal)), bordo=pow(fz,2.4), esp; vec3 refl=min(totalSpecular,vec3(.8)); esp=dot(refl,vec3(.3333)); // reflexo limitado: ponto de luz forte demais viraria um quadrado brilhante
        float gelo=uGelo*smoothstep(.28,.72,nn(vPl*vec3(7.,5.,7.))*.6+nn(vPl*19.)*.3+.22*smoothstep(2.2,0.,vPl.y))*(.22+.78*max(bordo*1.6,smoothstep(1.1,.1,vPl.y)*.75));
        outgoingLight=refl*1.1+vec3(.5,.74,.95)*(bordo*.5+.02)+uTinta*(bordo*.75+.06);
        outgoingLight=mix(outgoingLight,vec3(.62,.78,.92),gelo*.65);
        diffuseColor.a=clamp(.035+bordo*.62+esp*.85+gelo*.5+dot(uTinta,vec3(.05)),0.,.96);
        #include <opaque_fragment>`);
    };
    return m;
  }

  /* =====================================================================
     GEOMETRIAS
     ===================================================================== */
  const p2 = (x, y) => new THREE.Vector2(x, y);
  function perfil(r, topo, boca) {
    const pts = []; for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI / 2; pts.push(p2(Math.max(.0001, r * Math.sin(a)), RE - r * Math.cos(a))); }
    for (let k = 1; k <= 6; k++) pts.push(p2(r, RE + (topo - RE) * k / 6));
    return boca ? pts.concat([p2(r + .045, topo + .015), p2(r + .07, topo + .045), p2(r + .05, topo + .075), p2(r - .02, topo + .07), p2(r - .05, topo + .03)]) : pts;
  }
  function pintar(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  const cil = (r1, r2, h, x, y, z, c, seg = 18, aberto) => { const g = new THREE.CylinderGeometry(r1, r2, h, seg, 1, !!aberto); g.translate(x, y, z); return pintar(g, c); };
  const aro = (r, t, y, c, seg = 36) => { const g = new THREE.TorusGeometry(r, t, 8, seg); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return pintar(g, c); };
  const juntar = l => L.mergeGeometries(l, false);

  /* peças que dependem da altura do tubo (mudam quando a janela muda de tamanho) */
  function geometriasDaAltura() {
    [geoVidro, geoDentro, geoBlind, geoHastes, geoSuporte].forEach(g => g && g.dispose());
    const s = MAX().seg;
    geoVidro = new THREE.LatheGeometry(perfil(RE, H, true), s); geoDentro = new THREE.LatheGeometry(perfil(RI, H - .04, false), s);
    const aco = '#8794a8', claro = '#b9c5d6';
    geoBlind = juntar([.24, .5, .76].flatMap(k => [cil(.545, .545, .13, 0, H * k, 0, aco, 32, true), aro(.55, .022, H * k + .065, claro), aro(.55, .022, H * k - .065, claro)])
      .concat([-1, 1].map(x => cil(.035, .035, H * .62, x * .56, H * .5, .0, claro, 10))));
    geoHastes = juntar([-1, 1].flatMap(x => [cil(.032, .032, H - .05, x * .2, H * .5 + .17, 0, '#c99a5c', 12), cil(.05, .05, .16, x * .2, H + .19, 0, x < 0 ? '#d8413a' : '#23262c', 14)]));
    const yG = H * .8;
    geoSuporte = juntar([cil(.035, .035, yG + .25 - yBancada, 0, (yG + .25 + yBancada) / 2, -.78, '#77839a', 12), pintar(new THREE.BoxGeometry(.06, .06, .26).translate(0, yG, -.66), '#77839a'), aro(.535, .028, yG, '#8b97ab'),
      cil(.3, .34, .05, 0, yBancada + .025, -.5, '#1d2431', 28)]);
    tubos.forEach(t => { t.vidroA.geometry = t.vidroF.geometry = geoVidro; t.liqA.geometry = t.liqF.geometry = t.nevoa.geometry = t.plasma.geometry = geoDentro; t.blind.geometry = geoBlind; t.hastes.geometry = geoHastes; t.suporte.geometry = geoSuporte; });
    montarLeito();
    tubos.forEach(t => { if (t.e) { t.v.liq = t.a.liq = t.e.nivelLiq * H; solidos(t); } }); // mesma quantidade, no tubo do novo tamanho
  }

  /* lugar de cada pedacinho sólido: enche o fundo redondo de baixo para cima, fazendo um montinho */
  function montarLeito() {
    const n = MAX().pecas; grao = limita(Math.cbrt(.34 * H / (n * 7.2)), .07, .2); leito = [];
    const R = V.seeded(17), g = grao, rMax = RI - g * .8, dist2 = Math.pow(g * 1.72, 2);
    for (let j = 0; j < n; j++) { // cada um cai no ponto mais baixo que achar, apoiado nos que já estão lá
      let melhor = null;
      for (let c = 0; c < 36; c++) {
        const r = Math.sqrt(R()) * rMax, a = R() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r; let y = RE - Math.sqrt(Math.max(0, rMax * rMax - r * r));
        for (const o of leito) { const d = (o.x - x) * (o.x - x) + (o.z - z) * (o.z - z); if (d < dist2) y = Math.max(y, o.y + Math.sqrt(dist2 - d)); }
        if (!melhor || y + r * .25 < melhor.k) melhor = {x, y, z, k: y + r * .25};
      }
      leito.push(melhor);
    }
    leito.sort((a, b) => a.k - b.k);
  }

  /* =====================================================================
     MONTAGEM
     ===================================================================== */
  const aditivo = {transparent: true, depthWrite: false, blending: 2}; // 2 = THREE.AdditiveBlending (o THREE ainda não existe quando este arquivo é lido)
  const shader = (v, f, u, extra) => new THREE.ShaderMaterial(Object.assign({vertexShader: v, fragmentShader: f, uniforms: u, transparent: true, depthWrite: false}, extra));

  function montar(ambiente) {
    L = TP.LIB; V = TP.V;
    m4 = new THREE.Matrix4(); m4b = new THREE.Matrix4(); v3 = new THREE.Vector3(); v3b = new THREE.Vector3(); q4 = new THREE.Quaternion(); cor = new THREE.Color();
    cena = new THREE.Scene(); cena.environment = ambiente; cena.background = new THREE.Color('#04070e');
    camera = new THREE.PerspectiveCamera(18, 1, 1, 120);
    cena.add(new THREE.AmbientLight('#9db4d8', .35));
    const k = new THREE.DirectionalLight('#fff1dc', 1.1); k.position.set(4, 7, 7); cena.add(k);
    const r = new THREE.DirectionalLight('#8fd0ff', .7); r.position.set(-5, 4, -4); cena.add(r);
    luz = new THREE.PointLight('#ffb35a', 0, 9, 1.4); cena.add(luz);
    const metalico = new THREE.MeshStandardMaterial({vertexColors: true, metalness: .9, roughness: .3, envMapIntensity: .9});

    const fundo = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), shader(PLANO_V, FUNDO_F, {}, {transparent: false})); fundo.position.set(0, 2, -7); cena.add(fundo);
    mesa = new THREE.Group(); cena.add(mesa);
    const tampo = new THREE.Mesh(new THREE.BoxGeometry(60, 5, 8), new THREE.MeshStandardMaterial({color: '#0f1c33', metalness: .35, roughness: .42, envMapIntensity: .32})); tampo.position.set(0, -2.5, -4); mesa.add(tampo);
    const fita = new THREE.Mesh(new THREE.BoxGeometry(60, .016, .016), new THREE.MeshBasicMaterial({color: new THREE.Color('#38d9ff').multiplyScalar(1.3)})); fita.position.set(0, -.012, .005); mesa.add(fita);

    const geoBico = juntar([cil(.27, .31, .045, 0, .022, 0, '#39445a', 28), cil(.1, .13, .16, 0, .12, 0, '#a9803f', 18), aro(.1, .016, .2, '#d8b36a', 20)]);
    const geoBobina = juntar([.1, .34, .58, .82].map(y => aro(.62, .05, y, '#ffffff', leve ? 24 : 40)));
    const geoBacia = new THREE.LatheGeometry([p2(.001, 0), p2(.5, .02), p2(.64, .12), p2(.68, .8), p2(.72, .83), p2(.66, .85), p2(.63, .8)], 32);
    const geoTampa = juntar([cil(.6, .6, .18, 0, .08, 0, '#6f7d93', 32), aro(.6, .028, .17, '#b4c0d2'), cil(.48, .58, .05, 0, .195, 0, '#8d9bb1', 32), cil(.14, .17, .08, 0, .255, 0, '#c98c3a', 20)]);
    const geoRede = juntar([aro(.39, .03, 0, '#ffffff', 28)].concat([-.26, -.13, 0, .13, .26].flatMap(d => { const c = 2 * Math.sqrt(.152 - d * d), a = new THREE.BoxGeometry(c, .018, .018), b = new THREE.BoxGeometry(.018, .018, c); a.translate(0, 0, d); b.translate(d, 0, 0); return [pintar(a, '#ffffff'), pintar(b, '#ffffff')]; })));
    const geoBarra = new THREE.CapsuleGeometry(.05, .3, 4, 12); geoBarra.rotateZ(Math.PI / 2);
    const geoLamp = juntar([-1, 1].map(x => cil(.045, .045, 1, x * .74, .5, -.15, '#ffffff', 12)));
    const geoChama = new THREE.PlaneGeometry(2.1, 1.6); geoChama.translate(0, .8, 0);
    const vazio = new THREE.BufferGeometry(), uT = {value: 0}; C._uT = uT;

    for (let i = 0; i < N; i++) {
      const t = {i, e: null, prox: null, quando: 0, nivel: -99, pecas: [], fase: 0, gira: 0, pulso: 0, pulsoT: 9, corPulso: new THREE.Color('#ffb547'), rajada: 0, tb: i * 3.1, sem: []};
      const R = V.seeded(50 + i); t.sem = Array.from({length: 24}, () => [R(), R(), R(), R()]);
      t.v = {liq: 0, opac: .5, metal: 0, onda: 0, vort: 0, gas: 0, vapor: 0, frio: 0, gelo: 0, fogo: 0, bobina: 0, banho: 0, tampa: 0, blind: 0, eletro: 0, agita: 0, rede: 0, uv: 0, plasma: 0, borb: 0, calor: 0};
      t.a = Object.assign({}, t.v);
      t.corL = new THREE.Color('#7cc4ff'); t.corLa = t.corL.clone(); t.corG = new THREE.Color('#dcebff'); t.corGa = t.corG.clone(); t.corP = new THREE.Color('#ff3b14'); t.brasa = new THREE.Color('#ff7a1a');
      t.base = new THREE.Group(); t.corpo = new THREE.Group(); cena.add(t.base, t.corpo);
      t.uV = {uGelo: {value: 0}, uTinta: {value: new THREE.Color(0, 0, 0)}};
      t.vidroA = new THREE.Mesh(vazio, matVidro(THREE.BackSide, t.uV)); t.vidroA.renderOrder = 1;
      t.vidroF = new THREE.Mesh(vazio, matVidro(THREE.FrontSide, t.uV)); t.vidroF.renderOrder = 8;
      t.uL = {uCor: {value: t.corL}, uQuente: {value: new THREE.Color(0, 0, 0)}, uEixo: {value: new THREE.Vector3()}, uNivel: {value: -99}, uOpac: {value: .5}, uOnda: {value: 0}, uVort: {value: 0}, uTempo: uT, uMetal: {value: 0}, uInclina: {value: 0}};
      t.liqA = new THREE.Mesh(vazio, shader(LIQ_V, RUIDO + LIQ_F, t.uL, {side: THREE.BackSide, depthWrite: true})); t.liqA.renderOrder = 2;
      t.liqF = new THREE.Mesh(vazio, shader(LIQ_V, '#define FRENTE\n' + RUIDO + LIQ_F, t.uL, {side: THREE.FrontSide})); t.liqF.renderOrder = 4;
      const uN = op => ({uCor: {value: op}, uOp: {value: 0}, uTempo: uT, uBase: {value: 0}, uH: {value: H}}); t.uN = uN(t.corG); t.uP = uN(t.corP);
      t.nevoa = new THREE.Mesh(vazio, shader(NEV_V, RUIDO + NEV_F, t.uN)); t.nevoa.renderOrder = 5;
      t.plasma = new THREE.Mesh(vazio, shader(NEV_V, '#define PLASMA\n' + RUIDO + NEV_F, t.uP, aditivo)); t.plasma.renderOrder = 6;
      t.tampa = new THREE.Mesh(geoTampa, metalico); t.blind = new THREE.Mesh(vazio, metalico); t.hastes = new THREE.Mesh(vazio, metalico);
      t.barra = new THREE.Mesh(geoBarra, new THREE.MeshStandardMaterial({color: '#f4f8ff', roughness: .35, envMapIntensity: .8}));
      t.rede = new THREE.Mesh(geoRede, new THREE.MeshStandardMaterial({color: '#dfe2e6', metalness: .95, roughness: .25, envMapIntensity: 1.3})); t.rede.rotation.x = .32;
      t.corpo.add(t.vidroA, t.liqA, t.liqF, t.nevoa, t.plasma, t.vidroF, t.tampa, t.blind, t.hastes, t.barra, t.rede);
      t.suporte = new THREE.Mesh(vazio, metalico); t.bico = new THREE.Mesh(geoBico, metalico);
      t.bobina = new THREE.Mesh(geoBobina, new THREE.MeshStandardMaterial({color: '#c9713a', metalness: .9, roughness: .3, emissive: new THREE.Color('#ff5a14'), emissiveIntensity: 0}));
      t.bacia = new THREE.Mesh(geoBacia, matVidro(THREE.DoubleSide, {uGelo: {value: .85}, uTinta: {value: new THREE.Color(.1, .28, .45)}})); t.bacia.renderOrder = 9;
      t.lamp = new THREE.Mesh(geoLamp, new THREE.MeshBasicMaterial({color: new THREE.Color('#6a2cff').multiplyScalar(1.9)}));
      t.uF = {uF: {value: 0}, uTempo: uT, uS: {value: i * 5.3}};
      t.chama = new THREE.Mesh(geoChama, shader(PLANO_V, RUIDO + CHAMA_F, t.uF, aditivo)); t.chama.renderOrder = 7;
      t.halo = V.sprite('#ffffff', 1, 0); t.halo.renderOrder = 10;
      t.chao = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.9), new THREE.MeshBasicMaterial(Object.assign({map: V.G.brilho, opacity: 0}, aditivo))); t.chao.rotation.x = -Math.PI / 2; t.chao.renderOrder = 0;
      t.base.add(t.suporte, t.bico, t.bobina, t.bacia, t.lamp, t.chama, t.halo, t.chao);
      tubos.push(t);
    }

    /* sólidos, bolhas e partículas: cada tipo é um único desenho para a bancada inteira, com lugares reaproveitados */
    const max = MAX(), deforma = (g, k, s) => { const p = g.attributes.position, R = V.seeded(s), mapa = {}; for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(2)).join(); const f = mapa[c] || (mapa[c] = 1 - k + R() * k * 2); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; };
    const cristal = () => { const a = new THREE.CylinderGeometry(.62, .62, 1.1, 6), b = new THREE.ConeGeometry(.62, .55, 6), c = new THREE.ConeGeometry(.62, .55, 6); b.translate(0, .825, 0); c.rotateX(Math.PI); c.translate(0, -.825, 0); return juntar([a, b, c]); };
    const geos = {metal: deforma(new THREE.IcosahedronGeometry(1.06, leve ? 0 : 1), .13, 3), po: deforma(new THREE.DodecahedronGeometry(1.05, 0), .14, 8), cubo: new THREE.BoxGeometry(1.5, 1.5, 1.5), cri: cristal()};
    const mats = {metal: {metalness: .95, roughness: .27, envMapIntensity: 1.25}, po: {metalness: 0, roughness: .9, flatShading: true, envMapIntensity: .95}, cubo: {metalness: .1, roughness: .16, flatShading: true, envMapIntensity: 1.1}, cri: {metalness: .1, roughness: .12, flatShading: true, envMapIntensity: 1.25}};
    TIPOS.forEach(k => {
      const n = max.pecas * N + 20, mat = new THREE.MeshStandardMaterial(mats[k]);
      mat.onBeforeCompile = s => { // cada pedacinho pode brilhar (incandescência) com a cor do seu tubo
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aQ; varying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=aQ;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vQ;');
      };
      const m = new THREE.InstancedMesh(geos[k], mat, n); m.setColorAt(0, cor); m.count = 0; m.frustumCulled = false;
      m.userData.q = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); geos[k].setAttribute('aQ', m.userData.q);
      cena.add(m); pecas[k] = m;
    });
    bolhas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, leve ? 8 : 12, leve ? 6 : 8), shader(
      'varying vec3 vN,vV; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vN=normalize(position); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      `varying vec3 vN,vV; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); float b=pow(max(dot(normalize(vN),normalize(vec3(-.4,.7,.6))),0.),18.); gl_FragColor=vec4(vec3(.8,.93,1.)*(.45+.7*f)+b,.14+.62*f*f+b*.6); ${'\n' + SAIDA} }`, {}), max.bolhas * N);
    bolhas.count = 0; bolhas.frustumCulled = false; bolhas.renderOrder = 3; cena.add(bolhas);

    const porTubo = max.gas + max.vapor, total = porTubo * N, g = new THREE.BufferGeometry(), aS = new Float32Array(total * 4), aI = new Float32Array(total * 2), Rg = V.seeded(99);
    for (let j = 0; j < total; j++) { for (let c = 0; c < 4; c++) aS[j * 4 + c] = Rg(); aI[j * 2] = Math.floor(j / porTubo); aI[j * 2 + 1] = j % porTubo < max.gas ? 0 : 1; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 4)); g.setAttribute('aI', new THREE.BufferAttribute(aI, 2));
    uGas = {uTempo: uT, uPx: {value: 100}, uDist: {value: 20}, uH: {value: H}, uPos: {value: tubos.map(() => new THREE.Vector3())}, uCorG: {value: tubos.map(t => t.corG)}, uCorV: {value: tubos.map(() => new THREE.Color('#e8f2ff'))}, uG: {value: tubos.map(() => new THREE.Vector4())}, uFase: {value: [0, 0, 0, 0]}};
    pontosGas = new THREE.Points(g, shader(GAS_V, GAS_F, uGas)); pontosGas.frustumCulled = false; pontosGas.renderOrder = 7; cena.add(pontosGas);

    const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max.faiscas * 3).fill(-99), 3)); gf.setAttribute('color', new THREE.BufferAttribute(new Float32Array(max.faiscas * 3), 3));
    faiscas = new THREE.Points(gf, new THREE.PointsMaterial(Object.assign({size: .5, vertexColors: true, map: V.G.brilho}, aditivo))); faiscas.frustumCulled = false; faiscas.visible = false; faiscas.renderOrder = 11; cena.add(faiscas);
    faiscas.userData.p = Array.from({length: max.faiscas}, () => ({x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, vida: 0, dur: 1, c: new THREE.Color()}));
    raio = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.1), shader(PLANO_V, RUIDO + RAIO_F, {uOp: {value: 0}, uS: {value: 1}}, aditivo)); raio.visible = false; raio.renderOrder = 10; raio.userData.t = 9; cena.add(raio);
    onda = new THREE.Mesh(new THREE.TorusGeometry(1, .018, 6, 72), new THREE.MeshBasicMaterial(Object.assign({color: '#ffffff'}, aditivo))); onda.rotation.x = Math.PI / 2; onda.visible = false; onda.userData.t = 9; cena.add(onda);
    const gj = new THREE.CylinderGeometry(.06, .035, 1, 12, 1); gj.translate(0, -.5, 0);
    jato = new THREE.Mesh(gj, new THREE.MeshStandardMaterial({transparent: true, opacity: .85, roughness: .1, envMapIntensity: 1.1})); jato.visible = false; jato.renderOrder = 7; cena.add(jato);
    const novoAnel = c => { const m = new THREE.Mesh(new THREE.TorusGeometry(.86, .014, 8, 72), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(1.7)})); m.rotation.x = Math.PI / 2; m.scale.y = .72; cena.add(m); return m; };
    anel = novoAnel('#5ee7ff'); anelAlvo = novoAnel('#63e6be'); anelAlvo.visible = false;
    montada = true;
  }

  /* desfaz tudo o que ocupa memória da placa de vídeo (o ambiente de luz é da Câmara e fica) */
  C.dispose = function () {
    if (!montada) return; if (ligada) C.desligar();
    if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); composer.passes.forEach(p => p.dispose && p.dispose()); composer = null; }
    const vistos = new Set();
    cena.traverse(o => { [o.geometry].concat(o.material || []).forEach(x => { if (x && !vistos.has(x)) { vistos.add(x); if (!o.isSprite || x.isMaterial) x.dispose(); } }); if (o.isInstancedMesh) o.dispose(); });
    cena.environment = null; cena = camera = null; tubos = []; leito = []; pecas = {}; geoVidro = geoDentro = geoBlind = geoHastes = geoSuporte = null; despejando = null; agenda = []; montada = false;
  };

  /* =====================================================================
     LIGAR, MEDIR E DESLIGAR
     ===================================================================== */
  /* "aoFicarPronta" é chamada quando a placa de vídeo terminou de preparar os desenhos. Na primeira vez isso leva
     um ou dois segundos, sem travar a página; nas outras é na hora */
  C.ligar = function (onde, qualidade, aoFicarPronta) {
    if (ligada) return true;
    const novaLeve = qualidade === 'leve'; if (montada && novaLeve !== leve) C.dispose(); leve = novaLeve;
    const e = TP.Reator.emprestar(onde); rend = e.renderer; canvas = e.canvas; palco = onde;
    try {
      if (!montada) montar(e.ambiente);
      ligada = true; rend.setPixelRatio(Math.min(leve ? 1 : 2, devicePixelRatio)); H = 0; larg = 0;
      obs = new ResizeObserver(() => medir()); obs.observe(palco); obs.observe(palco.querySelector('.tb-corpo')); medir();
      tubos.forEach(t => { t.prox = null; }); quadros = soma = 0; ultimo = 0;
      const eu = ++vez, desde = performance.now(), conferir = () => {
        if (!ligada || eu !== vez) return; // fechou ou trocou a qualidade no meio do caminho
        if (performance.now() - desde < 8000 && rend.info.programs.some(p => p.isReady && !p.isReady())) { setTimeout(conferir, 30); return; }
        pronta = sujo = true; ultimo = 0; if (aoFicarPronta) aoFicarPronta();
      };
      pronta = false; if (!leve) prepararComposer();
      rend.setRenderTarget(leve ? null : composer.renderTarget1); // os programas dependem de para onde se desenha
      rend.compile(cena, camera); rend.setRenderTarget(null); conferir(); return true;
    } catch (erro) { console.warn('Bancada em desenho simples:', erro); C.desligar(); return false; }
  };
  C.desligar = function () {
    if (obs) { obs.disconnect(); obs = null; }
    if (composer) composer.setSize(2, 2); // solta a memória das imagens, mas guarda os programas prontos: abrir de novo fica instantâneo
    ligada = pronta = false; despejando = null; agenda = []; recua = zoom = tremor = 0; TP.Reator.devolver();
  };

  /* põe cada tubo exatamente atrás do botão dele */
  function medir() {
    if (!ligada) return; const w = palco.clientWidth, h = palco.clientHeight; if (!w || !h) return;
    const ref = palco.getBoundingClientRect(), corpos = [...palco.querySelectorAll('.tb-corpo')].map(x => x.getBoundingClientRect()), fogo = palco.querySelector('.tb-fogo').getBoundingClientRect();
    if (!corpos[0].width || corpos[0].height < 20) return;
    const antesH = H, antesV = vao; px = corpos[0].width; vao = fogo.height / px; yBancada = -vao;
    const novoH = Math.max(1.2, corpos[0].height / px);
    if (w !== larg || h !== alt) {
      larg = w; alt = h; rend.setSize(w, h, false); if (composer) composer.setSize(w, h);
    }
    if (Math.abs(novoH - antesH) > .02 || Math.abs(antesV - vao) > .02) { H = novoH; geometriasDaAltura(); }
    const cx = ref.left + w / 2, cy = ref.top + h / 2, vis = h / px;
    alvoY = (corpos[0].bottom - cy) / px; dist = vis / (2 * Math.tan(camera.fov * Math.PI / 360));
    const cabe = Math.max(vis, vis / 2 + (H + 1.45) - alvoY); distZ = cabe / vis * dist; alvoYz = alvoY + (cabe - vis) / 2; // enquadramento mais aberto, para despejar
    tubos.forEach((t, i) => { t.x = (corpos[i].left + corpos[i].width / 2 - cx) / px; t.base.position.x = t.x; if (!despejando || despejando.de !== i) t.corpo.position.set(t.x, 0, 0); });
    // a beirada da bancada passa logo abaixo dos nomes: eles ficam "escritos" no tampo
    const info = palco.querySelector('.tb-info').getBoundingClientRect(), desce = (info.bottom - corpos[0].bottom) / px + yBancada + .06, alturaCam = dist * Math.tan(ELEVA) + alvoY - yBancada;
    mesa.position.set(0, yBancada, desce * dist / (alturaCam + desce)); [anel, anelAlvo].forEach(a => a.position.y = yBancada + .015); anel.position.x = tubos[selecionado].x;
    tubos.forEach(t => {
      t.bico.position.y = yBancada; t.bico.scale.y = Math.max(.6, vao / .44); t.chama.position.set(0, yBancada + .15 * t.bico.scale.y, -.46); t.chao.position.y = yBancada + .01;
      t.bacia.position.y = Math.max(yBancada, -.12); t.halo.position.y = H * .42; t.halo.scale.set(3.2, H * 1.35, 1); t.tampa.position.y = H; t.rede.position.y = H * .3; t.barra.position.y = FUNDO + .07;
      t.lamp.scale.y = H * .8; t.lamp.position.y = H * .08; t.uN.uH.value = t.uP.uH.value = H - .05;
    });
    uGas.uH.value = H; uGas.uPx.value = px * rend.getPixelRatio();
    camera.aspect = w / h; enquadrar(0); sujo = true; sobra = 2;
  }
  function enquadrar() {
    const z = suave(zoom), d = dist + (distZ - dist) * z, y = alvoY + (alvoYz - alvoY) * z, e = ELEVA; let dx = 0, dy = 0;
    if (tremor > 0) { dx = Math.sin(tempo * 71) * tremor * .06; dy = Math.cos(tempo * 57) * tremor * .045; }
    // câmera um pouco acima, mas olhando reto (como lente descentrada de foto de arquitetura): os tubos das pontas não entortam
    camera.position.set(dx, y + dy + d * Math.tan(e), d); camera.setViewOffset(larg, alt, 0, Math.tan(e) * alt / (2 * Math.tan(camera.fov * Math.PI / 360)), larg, alt);
    camera.near = Math.max(.5, d - 14); camera.far = d + 24; camera.updateProjectionMatrix(); uGas.uDist.value = d;
  }

  /* =====================================================================
     O QUE CADA TUBO MOSTRA
     ===================================================================== */
  /* e = {T, vedado, blindado, eletro, agita, cat, corCat, plasma, nivelSol, nivelLiq, solidos: [{cor, peso, tipo}], corLiq, opacLiq, liqMetal, corGas, gas, vapor, borbulha} */
  C.atualizar = function (i, e) {
    if (!ligada) return; const t = tubos[i]; t.prox = e;
    if (despejando && despejando.para === i && despejando.t < .68) t.quando = tempo + .68 - despejando.t;
    else if (despejando && despejando.de === i && despejando.t < .42) t.quando = tempo + .42 - despejando.t;
    else { t.quando = 0; aplicar(t); }
    sujo = true;
  };
  function aplicar(t) {
    const e = t.prox, a = t.a; t.prox = null; t.e = e;
    if (e.nivelLiq) { t.corLa.set(e.corLiq); if (t.v.liq < .02) t.corL.copy(t.corLa); a.opac = e.opacLiq; a.metal = e.liqMetal ? 1 : 0; if (t.v.liq < .02) { t.v.opac = a.opac; t.v.metal = a.metal; } }
    if (e.gas) { t.corGa.set(e.corGas); if (t.v.gas < .02 && t.v.vapor < .02) t.corG.copy(t.corGa); }
    if (e.plasma) t.corP.set(e.plasma).multiplyScalar(1.15);
    a.liq = e.nivelLiq * H; a.gas = e.gas; a.vapor = e.vapor; a.calor = e.nivelLiq || e.nivelSol ? limita((e.T - 780) / 850, 0, 1.5) : 0; V.corpoNegro(Math.max(1000, e.T), t.brasa);
    a.gelo = limita((273.15 - e.T) / 90); a.fogo = e.T > 310 && e.T <= 1300 ? limita((e.T - 280) / 900, .12, 1) : 0; a.bobina = e.T > 1300 ? limita((e.T - 900) / 1500, .35, 1) : 0; a.banho = e.T < 260 ? 1 : 0; a.frio = a.banho;
    a.tampa = e.vedado ? 1 : 0; a.blind = e.blindado ? 1 : 0; a.eletro = e.eletro ? 1 : 0; a.agita = e.agita ? 1 : 0; a.uv = e.cat === 'UV' ? 1 : 0; a.rede = e.corCat ? 1 : 0; if (e.corCat) t.rede.material.color.set(e.corCat);
    a.plasma = e.plasma ? 1 : 0; a.borb = e.nivelLiq ? Math.max(e.eletro ? .8 : 0, e.borbulha) : 0; a.vort = e.agita && e.nivelLiq ? Math.min(.2, .07 + e.nivelLiq * .2) : 0; a.onda = .004 + (a.borb ? .012 : 0) + (a.calor ? .006 : 0);
    solidos(t);
  }
  /* quantos pedacinhos, de que cor e de que formato; os que já estavam lá ficam no lugar */
  function solidos(t) {
    const e = t.e, lista = e.nivelSol ? e.solidos : [], total = lista.reduce((s, x) => s + x.peso, 0); let n = 0;
    if (total) { const topo = e.nivelSol * H; while (n < leito.length && leito[n].k + grao * .6 < topo) n++; n = Math.min(leito.length, Math.max(n, 3)); }
    let novos = 0; const despejado = despejando && despejando.para === t.i;
    for (let j = 0; j < Math.max(n, t.pecas.length); j++) {
      let p = t.pecas[j];
      if (j >= n) { if (p) p.sai = true; continue; }
      if (!p || (p.sai && p.esc < .05)) {
        const R = Math.random; p = t.pecas[j] = {y: H + .15 + R() * .25, vy: -.4, esc: .001, cor: new THREE.Color(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), tam: .82 + R() * .34, espera: despejado ? R() * .55 : Math.min(.5, novos * .022), nova: true, flash: 0}; novos++;
      }
      let u = (j * .61803 + .31) % 1 * total, k = 0; while (k < lista.length - 1 && (u -= lista[k].peso) > 0) k++;
      const x = lista[k], c = cor.set(x.cor); p.sai = false;
      if (p.nova) { p.cor.copy(c); p.alvo = c.clone(); p.nova = false; } else if (!p.alvo.equals(c)) { p.alvo.copy(c); p.flash = 1; }
      p.tipo = x.tipo;
    }
  }

  /* =====================================================================
     EFEITOS
     ===================================================================== */
  C.selecionar = i => { selecionado = i; sujo = true; };
  C.alvo = i => { if (alvoSolta === i) return; alvoSolta = i; sujo = true; };
  C.depois = (s, f) => { agenda.push({t: tempo + s, f}); };
  function soltarFaiscas(x, y, n, forca, c, aberto) {
    const l = faiscas.userData.p; let k = 0; n = leve ? Math.ceil(n / 2) : n;
    for (const p of l) { if (p.vida > 0) continue; if (k++ >= n) break;
      const a = Math.random() * 6.283, r = Math.random() * .3; p.x = x + Math.cos(a) * r; p.y = y; p.z = Math.sin(a) * r;
      const v = forca * (.5 + Math.random()); p.vx = Math.cos(a) * v * aberto; p.vz = Math.sin(a) * v * aberto * .6; p.vy = v * (1 + Math.random() * .7); p.dur = p.vida = .6 + Math.random() * .7; p.c.set(c).lerp(cor.set('#ffffff'), Math.random() * .4).multiplyScalar(1.8); }
    faiscas.visible = true;
  }
  C.faisca = function (i) {
    if (!ligada) return; const t = tubos[i]; raio.position.set(t.x, Math.max(t.v.liq + .45, H * .42), .1); raio.userData.t = 0; raio.material.uniforms.uS.value = Math.random() * 50; raio.visible = true;
    soltarFaiscas(t.x, raio.position.y, 12, .9, '#bfe0ff', .6); sujo = true;
  };
  /* clarão macio (uma subida, uma descida, sem piscar), faíscas e um tremor curto conforme a força da reação */
  C.reacao = function (i, {violencia = 0, exo = true, cor: c = null, gas = false}) {
    if (!ligada) return; const t = tubos[i], forte = violencia >= 2;
    t.pulsoT = 0; t.pulsoF = [.45, .65, .95, 1.25][violencia]; t.corPulso.set(c || (exo ? (violencia ? '#ffa640' : '#ffe9b8') : '#7fd0ff'));
    t.rajada = Math.max(t.rajada, gas ? 1.6 + violencia * .5 : violencia * .6); t.pecas.forEach(p => { if (!p.sai) p.flash = 1; });
    if (violencia) soltarFaiscas(t.x, forte && !t.a.tampa ? H * .95 : Math.max(t.v.liq, .6), [0, 16, 60, 110][violencia], [0, 1.2, 2.2, 3][violencia], exo ? '#ffb347' : '#a8e0ff', t.a.tampa ? .12 : .5);
    if (forte) { onda.position.set(t.x, yBancada + .06, 0); onda.material.color.set(t.corPulso).multiplyScalar(1.6); onda.userData.t = 0; onda.visible = true; recua = .9; if (!semTremor()) tremor = violencia === 3 ? 1 : .6; }
    luz.position.set(t.x, H * .5, 1.6); luz.color.copy(t.corPulso); sujo = true;
  };
  /* o tubo "de" sobe, deita por cima do outro e escorre. Avise ANTES de atualizar os tubos */
  C.despejo = function (de, para) {
    if (!ligada) return; if (despejando) fimDespejo();
    const a = tubos[de], z = tubos[para], e = a.e || {}; if (a.prox) aplicar(a); if (z.prox) aplicar(z);
    despejando = {de, para, t: 0, lado: z.x > a.x ? 1 : -1, liq: e.nivelLiq ? a.v.liq : 0, temLiq: !!e.nivelLiq};
    jato.material.color.copy(a.corL); jato.material.emissive.copy(a.brasa).multiplyScalar(Math.min(1, a.v.calor)); jato.material.opacity = a.v.metal > .5 || a.v.calor > .2 ? 1 : .8;
  };
  function fimDespejo() {
    const t = tubos[despejando.de]; t.corpo.position.set(t.x, 0, 0); t.corpo.quaternion.identity(); t.uL.uInclina.value = 0; jato.visible = false;
    if (t.prox) aplicar(t); const p = tubos[despejando.para]; if (p.prox) aplicar(p); despejando = null;
  }
  function passoDespejo(dt) {
    const d = despejando, a = tubos[d.de], z = tubos[d.para]; d.t += dt;
    const k = suave(d.t / .5) * (1 - suave((d.t - 1.3) / .55)), ang = 1.5 * k, psi = 1.02, s = Math.sin(ang), u = v3.set(d.lado * Math.cos(psi) * s, Math.cos(ang), Math.sin(psi) * s).normalize();
    a.corpo.quaternion.setFromUnitVectors(v3b.set(0, 1, 0), u);
    // ponto mais baixo da boca: é ele que fica em cima do outro tubo
    const uF = 1.5, sF = Math.sin(uF), fx = d.lado * Math.cos(psi) * sF, fy = Math.cos(uF), fz = Math.sin(psi) * sF, bx = fy * fx / sF * RE, by = -sF * RE, bz = fy * fz / sF * RE;
    const mx = z.x - d.lado * .1, my = H + .16, X = mx - fx * H - bx, Y = my - fy * H - by, Z = -fz * H - bz;
    a.corpo.position.set(a.x + (X - a.x) * k, Y * k + Math.sin(Math.PI * k) * .35, Z * k);
    const resta = 1 - suave((d.t - .4) / .8); a.v.liq = d.liq * resta;
    const q = limita(a.v.liq / H), sobe = a.corpo.position.y + u.y * a.v.liq;
    a.uL.uNivel.value = a.v.liq > .02 ? sobe + RE * s * s * (2 * q - 1) * .9 + s * s * .12 * resta : -99; a.uL.uInclina.value = s;
    const corre = d.temLiq && d.t > .46 && d.t < 1.24; jato.visible = corre;
    if (corre) { const fundo = Math.max(z.v.liq, .2), g = limita((d.t - .46) / .16), f = limita((1.24 - d.t) / .2); jato.position.set(mx + d.lado * .04, my - .04, 0); jato.scale.set(.6 + .4 * f, Math.max(.05, (my - fundo) * g), .6 + .4 * f); }
    if (d.t > 1.86) fimDespejo();
  }

  /* =====================================================================
     UM QUADRO
     ===================================================================== */
  const VEL = {liq: 4, opac: 4, metal: 4, onda: 3, vort: 2.2, gas: 2.2, vapor: 2, frio: 2, gelo: 1.8, fogo: 3.2, bobina: 2.4, banho: 4, tampa: 6, blind: 6, eletro: 6, agita: 4, rede: 6, uv: 4, plasma: 5, borb: 2.5, calor: 2.2};
  function passo(dt) {
    let vivo = false; C._uT.value = tempo;
    for (let k = agenda.length - 1; k >= 0; k--) if (tempo >= agenda[k].t) { const f = agenda[k].f; agenda.splice(k, 1); f(); }
    if (agenda.length) vivo = true;
    if (recua > 0) { recua -= dt; vivo = true; }
    zoom += ((despejando && despejando.t < 1.3 || recua > 0 ? 1 : 0) - zoom) * (1 - Math.exp(-dt * (recua > 0 ? 8 : 5))); if (zoom > .002) vivo = true; else zoom = 0;
    if (tremor > 0) { tremor = Math.max(0, tremor - dt * 2.2); vivo = true; }

    const cont = {metal: 0, po: 0, cubo: 0, cri: 0}; let nb = 0, brilhoLuz = 0;
    if (despejando) { vivo = true; tubos.forEach(t => { if (t.prox && tempo >= t.quando) aplicar(t); }); }
    for (const t of tubos) {
      const v = t.v, a = t.a, movendo = despejando && despejando.de === t.i;
      for (const k in VEL) { const d = a[k] - v[k]; if (Math.abs(d) < .0015) { v[k] = a[k]; continue; } if (movendo && k === 'liq') continue; v[k] += d * (1 - Math.exp(-dt * VEL[k])); vivo = true; }
      t.corL.lerp(t.corLa, 1 - Math.exp(-dt * 4)); t.corG.lerp(t.corGa, 1 - Math.exp(-dt * 3));
      if (v.gas > .01 || v.fogo > .01 || v.bobina > .01 || v.banho > .01 || v.plasma > .01 || v.eletro > .01 || v.agita > .01 || v.borb > .01 || v.vapor > .01) vivo = true;
      if (t.rajada > 0) { t.rajada -= dt; vivo = true; }
      t.pulsoT += dt; t.pulso = t.pulsoT < 1.3 ? t.pulsoF * (t.pulsoT < .14 ? suave(t.pulsoT / .14) : Math.pow(1 - (t.pulsoT - .14) / 1.16, 2)) : 0; if (t.pulso > 0) vivo = true;

      /* líquido, gás e plasma */
      const temLiq = v.liq > .02, U = t.uL; t.liqA.visible = t.liqF.visible = temLiq;
      if (!movendo) U.uNivel.value = temLiq ? Math.max(FUNDO + .02, v.liq) : -99;
      U.uEixo.value.copy(t.corpo.position); U.uOpac.value = v.opac; U.uOnda.value = v.onda + t.pulso * .03; U.uVort.value = v.vort; U.uMetal.value = Math.max(v.metal, Math.min(1, v.calor)); U.uQuente.value.copy(t.brasa).multiplyScalar(Math.min(1.25, v.calor * .85));
      t.nevoa.visible = v.gas > .01; t.uN.uOp.value = v.gas; t.uN.uBase.value = movendo ? 0 : Math.max(0, temLiq ? v.liq : 0);
      t.plasma.visible = v.plasma > .01; t.uP.uOp.value = v.plasma;
      t.uV.uGelo.value = v.gelo; t.uV.uTinta.value.copy(t.corP).multiplyScalar(v.plasma * .32); t.uV.uTinta.value.r += v.uv * .3; t.uV.uTinta.value.b += v.uv * .8; t.uV.uTinta.value.g += v.uv * .06;
      if (v.calor > .02) { cor.copy(t.brasa).multiplyScalar(v.calor * .3); t.uV.uTinta.value.add(cor); }

      /* acessórios: entram e saem com movimento */
      t.tampa.visible = v.tampa > .01; t.tampa.position.y = H + (1 - v.tampa) * .7; t.tampa.scale.setScalar(.3 + .7 * v.tampa);
      t.blind.visible = v.blind > .01; t.blind.scale.set(1.35 - .35 * v.blind, v.blind, 1.35 - .35 * v.blind); t.blind.position.y = H * .5 * (1 - v.blind);
      t.hastes.visible = v.eletro > .01; t.hastes.position.y = (1 - v.eletro) * H * .7;
      t.barra.visible = v.agita > .01; t.barra.scale.setScalar(Math.max(.01, v.agita)); t.barra.rotation.y -= dt * 13 * v.agita;
      t.rede.visible = v.rede > .01; t.rede.scale.setScalar(Math.max(.01, v.rede));
      t.lamp.visible = v.uv > .01; t.lamp.scale.x = v.uv; t.lamp.scale.z = Math.max(.01, v.uv);
      t.chama.visible = v.fogo > .02; t.uF.uF.value = v.fogo; t.chama.scale.setScalar(.75 + .35 * v.fogo);
      t.bobina.visible = v.bobina > .02; t.bobina.material.emissiveIntensity = v.bobina * 1.5; t.bobina.scale.set(1.3 - .3 * Math.min(1, v.bobina * 2), 1, 1.3 - .3 * Math.min(1, v.bobina * 2));
      t.bacia.visible = v.banho > .01; t.bacia.scale.setScalar(Math.max(.01, v.banho)); t.bico.visible = v.banho < .5;

      /* luz que vaza do tubo: no ar em volta e na bancada */
      const ht = t.halo.material, fogo = v.fogo * .4, base = v.plasma * .34 + v.calor * .3 + v.uv * .16 + fogo * .14;
      cor.setRGB(0, 0, 0); const soma3 = (c, k) => { cor.r += c.r * k; cor.g += c.g * k; cor.b += c.b * k; };
      soma3(t.corP, v.plasma * .34); soma3(t.brasa, v.calor * .3); cor.r += v.uv * .06; cor.b += v.uv * .16; soma3(t.corPulso, t.pulso * 1.1);
      ht.color.copy(cor); ht.opacity = base + t.pulso > .005 ? 1 : 0; t.halo.visible = ht.opacity > 0;
      cor.r += fogo * .35 + v.bobina * .5 + (v.fogo > 0 ? .02 : 0); cor.g += fogo * .22 + v.bobina * .18; cor.b += fogo * .35 * (1 - v.fogo) + v.bobina * .03;
      if (t.i === selecionado) { cor.r += .02; cor.g += .12; cor.b += .17; } t.chao.material.color.copy(cor); t.chao.material.opacity = 1; brilhoLuz = Math.max(brilhoLuz, t.pulso);

      /* pedacinhos sólidos */
      const calor = v.calor * .95, escuro = 1 - .8 * Math.min(1, calor), liqY = v.liq; t.corpo.updateMatrixWorld(); t.gira += dt * v.vort * 14 * (temLiq ? 1 : 0); const cg = Math.cos(t.gira), sg = Math.sin(t.gira);
      for (let j = t.pecas.length - 1; j >= 0; j--) {
        const p = t.pecas[j], lugar = leito[j]; if (!lugar) { t.pecas.length = j; continue; }
        if (p.espera > 0) { p.espera -= dt; vivo = true; continue; }
        if (p.sai) {
          vivo = true;
          if (movendo) { p.vy += dt * 13; p.y += p.vy * dt * limita((despejando.t - .4) * 3); if (p.y > H) p.esc = 0; } else p.esc -= dt * 3.2;
          if (p.esc <= .02) { p.esc = 0; if (j === t.pecas.length - 1) t.pecas.length = j; continue; }
        } else {
          if (p.esc < 1) { p.esc = Math.min(1, p.esc + dt * 5); vivo = true; }
          if (p.y > lugar.y + .002) { p.vy -= 11 * dt; if (p.y < liqY) p.vy = Math.max(p.vy, -1.7); p.y += p.vy * dt; vivo = true; if (p.y <= lugar.y) { p.y = lugar.y; p.vy = p.vy < -1.6 ? -p.vy * .2 : 0; if (p.vy) p.y += .004; } }
          else if (p.y < lugar.y - .002) { p.y += (lugar.y - p.y) * Math.min(1, dt * 8); vivo = true; }
        }
        if (p.flash > 0) { p.flash = Math.max(0, p.flash - dt * 1.6); p.cor.lerp(p.alvo, 1 - Math.exp(-dt * 5)); vivo = true; if (!p.flash) p.cor.copy(p.alvo); }
        const m = pecas[p.tipo], n = cont[p.tipo]++, s = grao * p.tam * p.esc * (p.tipo === 'cubo' ? .82 : 1); if (n >= m.instanceMatrix.count) { cont[p.tipo]--; continue; }
        m4.compose(v3.set(lugar.x * cg - lugar.z * sg, p.y, lugar.x * sg + lugar.z * cg), p.q, v3b.set(s, s, s)); m.setMatrixAt(n, m4b.multiplyMatrices(t.corpo.matrixWorld, m4)); m.setColorAt(n, escuro < 1 ? cor.copy(p.cor).multiplyScalar(escuro) : p.cor);
        const b = calor * (.75 + .5 * ((j * .37) % 1)), f = p.flash * t.pulso * .9; m.userData.q.setXYZ(n, t.brasa.r * b + t.corPulso.r * f, t.brasa.g * b + t.corPulso.g * f, t.brasa.b * b + t.corPulso.b * f);
      }

      /* bolhas: nascem no fundo (ou nos eletrodos) e estouram na superfície */
      const borb = Math.max(v.borb, temLiq ? Math.min(1, Math.max(0, t.rajada)) : 0); t.tb += dt * (.35 + borb * .5);
      if (borb > .02 && temLiq && !movendo) {
        const qtd = MAX().bolhas, pe = FUNDO + .08, altu = v.liq - pe;
        for (let j = 0; j < qtd; j++) {
          const s = t.sem[j], k = (s[0] + t.tb * (.7 + s[1] * .8)) % 1; if (j / qtd > borb) break;
          const eletro = v.eletro > .5, an = s[2] * 6.283, r = eletro ? .07 : .33 * Math.sqrt(s[3]), y = eletro ? Math.max(pe, .35) + k * Math.max(.05, v.liq - Math.max(pe, .35)) : pe + k * altu, lar = y < RE ? Math.sqrt(Math.max(.01, 1 - Math.pow((RE - y) / RI, 2))) : 1;
          const tam = (.018 + s[1] * .03) * (.55 + .75 * k) * (k > .96 ? (1 - k) * 25 : 1);
          m4.makeScale(tam, tam, tam).setPosition(t.x + (eletro ? (j & 1 ? .2 : -.2) : 0) + (Math.cos(an) * r + Math.sin(k * 14 + an) * .02) * lar, y, Math.sin(an) * r * lar); bolhas.setMatrixAt(nb++, m4);
        }
      }
      t.fase += dt * (.5 + (t.e ? Math.min(3, t.e.T / 500) : .6)); uGas.uFase.value[t.i] = t.fase; uGas.uPos.value[t.i].set(t.x, 0, 0);
      uGas.uG.value[t.i].set(temLiq ? v.liq : .1, movendo ? 0 : v.gas * .9, movendo ? 0 : Math.max(v.vapor, limita(t.rajada)) * (1 - v.tampa), v.frio); uGas.uCorV.value[t.i].copy(t.corG).lerp(cor.set('#e8f2ff'), .35);
    }
    TIPOS.forEach(k => { const m = pecas[k]; m.count = cont[k]; if (cont[k]) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.userData.q.needsUpdate = true; } });
    bolhas.count = nb; if (nb) bolhas.instanceMatrix.needsUpdate = true;
    if (despejando) passoDespejo(dt);

    /* efeitos rápidos */
    luz.intensity = brilhoLuz * 26;
    if (raio.visible) { const u = raio.userData; u.t += dt; raio.material.uniforms.uOp.value = suave(u.t / .05) * (1 - suave((u.t - .12) / .4)) * 1.5; raio.material.uniforms.uS.value += dt * 2.5; vivo = true; if (u.t > .55) raio.visible = false; }
    if (onda.visible) { const u = onda.userData; u.t += dt; const k = u.t / .8; onda.scale.setScalar(.5 + k * 2.2); onda.material.opacity = Math.pow(1 - Math.min(1, k), 1.5) * .8; vivo = true; if (k >= 1) onda.visible = false; }
    if (faiscas.visible) {
      let algum = false; const pos = faiscas.geometry.attributes.position, cr = faiscas.geometry.attributes.color;
      faiscas.userData.p.forEach((p, i) => {
        if (p.vida <= 0) { pos.setXYZ(i, 0, -99, 0); return; } algum = true; p.vida -= dt; p.vy -= 4.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < yBancada + .03 && p.vy < 0) { p.y = yBancada + .03; p.vy *= -.35; }
        const k = Math.max(0, p.vida / p.dur); pos.setXYZ(i, p.x, p.y, p.z); cr.setXYZ(i, p.c.r * k, p.c.g * k, p.c.b * k);
      });
      pos.needsUpdate = cr.needsUpdate = true; faiscas.visible = algum; vivo = true;
    }
    const dx = tubos[selecionado].x - anel.position.x; if (Math.abs(dx) > .002) { anel.position.x += dx * (1 - Math.exp(-dt * 9)); vivo = true; }
    anelAlvo.visible = alvoSolta !== null; if (anelAlvo.visible) anelAlvo.position.x = tubos[alvoSolta].x;
    return vivo;
  }

  function prepararComposer() {
    if (!composer) {
      const alvo = new THREE.WebGLRenderTarget(larg * rend.getPixelRatio(), alt * rend.getPixelRatio(), {type: THREE.HalfFloatType, samples: 4});
      composer = new L.EffectComposer(rend, alvo); composer.setPixelRatio(rend.getPixelRatio()); composer.setSize(larg, alt);
      composer.addPass(new L.RenderPass(cena, camera)); bloom = new L.UnrealBloomPass(new THREE.Vector2(larg / 2, alt / 2), .5, .55, 1); composer.addPass(bloom); composer.addPass(new L.OutputPass());
    }
  }
  function desenhar() {
    rend.toneMappingExposure = 1.05; if (leve) { rend.setRenderTarget(null); rend.render(cena, camera); } else composer.render();
  }
  /* só desenha quando algo se mexe: bancada parada não gasta bateria */
  C.quadro = function (agora, dt) {
    if (!ligada || !pronta || !larg) return; tempo += dt;
    const vivo = passo(dt); if (vivo || sujo) sobra = 2; else if (sobra-- <= 0) { ultimo = 0; return; }
    sujo = false; enquadrar(); desenhar(); C.desenhados = (C.desenhados || 0) + 1;
    if (ultimo && agora - ultimo < 250 && quadros < 110) { // aparelho lento? avisa uma vez (os primeiros quadros não contam)
      if (++quadros > 20) soma += agora - ultimo;
      if (quadros === 110 && soma / 90 > 44 && C.aoLento) C.aoLento(soma / 90);
    }
    ultimo = agora;
  };
  C.info = () => ({H, px, vao, leve, desenhos: rend.info.render.calls, tri: rend.info.render.triangles, pecas: TIPOS.reduce((s, k) => s + pecas[k].count, 0), bolhas: bolhas.count, mem: Object.assign({}, rend.info.memory), tubos});
})();
