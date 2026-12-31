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
const {threeSemMapa, gerarOffline} = require('./comum.js');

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

const versao = require('../package.json').version;
if (!fs.readFileSync(path.join(PC, 'js', 'marca.js'), 'utf8').includes(`versao: '${versao}'`)) {
  console.error(`A versão de js/marca.js é diferente da versão ${versao} do package.json. Deixe as duas iguais.`);
  process.exit(1);
}

// 1) CSS e JS (só os arquivos da raiz de cada pasta; "Nova pasta" e backups ficam de fora)
copiarPasta(path.join(PC, 'css'), path.join(WWW, 'css'), n => n.endsWith('.css') && n !== 'celular.css');
copiarPasta(path.join(PC, 'js'), path.join(WWW, 'js'), n => n.endsWith('.js') && n !== 'celular.js');
fs.copyFileSync(path.join(PC, 'LICENCAS.txt'), path.join(WWW, 'LICENCAS.txt'));

// 2) index.html com as adaptações do celular
let html = fs.readFileSync(path.join(PC, 'index.html'), 'utf8');
const trocas = [
  // tela de celular: sem zoom de página (o zoom é da cena 3D) e ocupando a área do entalhe
  [/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">\n<meta name="theme-color" content="#05070d">\n' +
    // iPhone: "Adicionar à Tela de Início" abre em tela cheia, com ícone e nome próprios
    '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" type="image/png" href="icones/icone-192.png">\n<link rel="apple-touch-icon" href="icones/icone-iphone-180.png">\n' +
    '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Don Periódica">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">'],
  // fontes locais (funciona sem internet)
  [/<link rel="preconnect"[^>]*>\s*/g, ''],
  [/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="lib/fontes/fontes.css">'],
  // estilo extra do celular (depois de todos os outros estilos, para valer por cima deles)
  [/\s*<\/head>/, '\n<link rel="stylesheet" href="css/celular.css?v=8">\n</head>'],
  // ajustes do celular carregam antes do app.js
  [/(<script src="js\/app\.js[^"]*"><\/script>)/, '<script src="js/celular.js?v=8"></script>\n$1'],
  // Three.js local (funciona sem internet)
  // (os endereços vão direto nos import, sem "importmap", que celulares antigos não têm)
  [/<script type="importmap">[\s\S]*?<\/script>\s*/, ''],
  ["import('three')", "import('./lib/three/three.module.js')"],
  [/import\('three\/addons\//g, "import('./lib/three/addons/"],
  ['Verifique a conexão com a internet (Three.js é carregado da CDN jsDelivr) e se o navegador suporta WebGL.', 'Feche e abra o aplicativo de novo. Se continuar, o celular pode não ter suporte a gráficos 3D (WebGL).']
];
for (const [de, para] of trocas) {
  const antes = html;
  html = html.replace(de, para);
  if (html === antes) { console.error('ERRO: não encontrei no index.html do PC: ' + de); process.exit(1); }
}
if (/https?:\/\//.test(html)) { console.error('ERRO: sobrou um endereço da internet no index.html.'); process.exit(1); }
fs.writeFileSync(path.join(WWW, 'index.html'), html);

// 3) Three.js com caminhos diretos e a lista de arquivos para usar sem internet no navegador
threeSemMapa();
const off = gerarOffline();
console.log(`Versão ${versao} copiada para www/ com as adaptações do celular (${off.total} arquivos).`);
