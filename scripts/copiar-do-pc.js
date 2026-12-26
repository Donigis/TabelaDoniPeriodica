/* =====================================================================
   COPIAR DO PC → CELULAR
   Copia a versão de PC (pasta de cima) para www/ e aplica as adaptações
   do celular no index.html. Use sempre que mudar algo na versão de PC:
       node scripts/copiar-do-pc.js
   (Só funciona no seu computador; no GitHub a pasta do PC não existe,
   por isso a pasta www/ já vai pronta.)
   ===================================================================== */
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const PC = path.resolve(RAIZ, '..');
const WWW = path.join(RAIZ, 'www');

if (!fs.existsSync(path.join(PC, 'index.html')) || !fs.existsSync(path.join(PC, 'js', 'app.js'))) {
  console.error('Não achei a versão de PC em ' + PC + '. Esta pasta precisa estar dentro da pasta TabelaPeriodica3D.');
  process.exit(1);
}

function copiarPasta(origem, destino, filtro) {
  fs.mkdirSync(destino, {recursive: true});
  for (const nome of fs.readdirSync(origem)) {
    const o = path.join(origem, nome);
    if (fs.statSync(o).isFile() && filtro(nome)) fs.copyFileSync(o, path.join(destino, nome));
  }
}

// 1) CSS e JS (só os arquivos da raiz de cada pasta; "Nova pasta" e backups ficam de fora)
copiarPasta(path.join(PC, 'css'), path.join(WWW, 'css'), n => n.endsWith('.css') && n !== 'celular.css');
copiarPasta(path.join(PC, 'js'), path.join(WWW, 'js'), n => n.endsWith('.js') && n !== 'celular.js');

// 2) index.html com as adaptações do celular
let html = fs.readFileSync(path.join(PC, 'index.html'), 'utf8');
const trocas = [
  // tela de celular: sem zoom de página (o zoom é da cena 3D) e ocupando a área do entalhe
  [/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">\n<meta name="theme-color" content="#05070d">'],
  // fontes locais (funciona sem internet)
  [/<link rel="preconnect"[^>]*>\s*/g, ''],
  [/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="lib/fontes/fontes.css">'],
  // estilo extra do celular (depois de todos os outros estilos, para valer por cima deles)
  [/\s*<\/head>/, '\n<link rel="stylesheet" href="css/celular.css?v=7">\n</head>'],
  // ajustes do celular carregam antes do app.js
  [/(<script src="js\/app\.js[^"]*"><\/script>)/, '<script src="js/celular.js?v=7"></script>\n$1'],
  // Three.js local (funciona sem internet)
  ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', './lib/three/three.module.js'],
  ['https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/', './lib/three/addons/'],
  ['Verifique a conexão com a internet (Three.js é carregado da CDN jsDelivr) e se o navegador suporta WebGL.', 'Feche e abra o aplicativo de novo. Se continuar, o celular pode não ter suporte a gráficos 3D (WebGL).']
];
for (const [de, para] of trocas) {
  const antes = html;
  html = html.replace(de, para);
  if (html === antes) console.warn('Aviso: não encontrei no index.html do PC: ' + de);
}
fs.writeFileSync(path.join(WWW, 'index.html'), html);
console.log('Versão de PC copiada para www/ com as adaptações do celular.');
