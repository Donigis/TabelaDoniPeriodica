/* =====================================================================
   PREPARAR — coloca o Three.js e as fontes dentro de www/lib, para o
   aplicativo funcionar SEM internet. Roda depois de "npm install":
       npm run preparar
   Copia só os arquivos realmente usados (e os que eles importam).
   ===================================================================== */
const fs = require('fs');
const path = require('path');
const {threeSemMapa, gerarOffline} = require('./comum.js');

const RAIZ = path.resolve(__dirname, '..');
const NM = path.join(RAIZ, 'node_modules');
const LIB = path.join(RAIZ, 'www', 'lib');
const THREE = path.join(NM, 'three');

if (!fs.existsSync(THREE)) { console.error('Rode "npm install" antes.'); process.exit(1); }
fs.rmSync(path.join(LIB, 'three'), {recursive: true, force: true});

function copiar(o, d) { fs.mkdirSync(path.dirname(d), {recursive: true}); fs.copyFileSync(o, d); }

// 1) Three.js
copiar(path.join(THREE, 'build', 'three.module.js'), path.join(LIB, 'three', 'three.module.js'));
const JSM = path.join(THREE, 'examples', 'jsm');
const entradas = ['controls/OrbitControls.js', 'environments/RoomEnvironment.js', 'geometries/RoundedBoxGeometry.js',
  'utils/BufferGeometryUtils.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js',
  'postprocessing/UnrealBloomPass.js', 'postprocessing/OutputPass.js'];
const feitos = new Set();
function addon(rel) {
  rel = rel.split(path.sep).join('/');
  if (feitos.has(rel)) return;
  feitos.add(rel);
  const o = path.join(JSM, rel);
  copiar(o, path.join(LIB, 'three', 'addons', rel));
  const txt = fs.readFileSync(o, 'utf8');
  for (const m of txt.matchAll(/(?:import|export)[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/g)) addon(path.posix.join(path.posix.dirname(rel), m[1]));
}
entradas.forEach(addon);
threeSemMapa();
console.log(`Three.js: ${feitos.size} complementos copiados.`);

// 2) Fontes Sora e Inter (latin + latin-ext, para os acentos)
const FONTES = [['sora', 'Sora', [300, 400, 500, 600, 700]], ['inter', 'Inter', [400, 500, 600]]];
fs.rmSync(path.join(LIB, 'fontes'), {recursive: true, force: true});
let css = '/* Fontes locais (copiadas de @fontsource por scripts/preparar.js) */\n';
for (const [pac, familia, pesos] of FONTES) {
  const dir = path.join(NM, '@fontsource', pac, 'files');
  for (const peso of pesos) for (const sub of ['latin-ext', 'latin']) {
    const nome = `${pac}-${sub}-${peso}-normal.woff2`;
    if (!fs.existsSync(path.join(dir, nome))) { console.warn('Fonte não encontrada: ' + nome); continue; }
    copiar(path.join(dir, nome), path.join(LIB, 'fontes', nome));
    const faixa = sub === 'latin'
      ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
      : 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
    css += `@font-face{font-family:'${familia}';font-style:normal;font-weight:${peso};font-display:swap;src:url(${nome}) format('woff2');unicode-range:${faixa}}\n`;
  }
}
fs.writeFileSync(path.join(LIB, 'fontes', 'fontes.css'), css);
gerarOffline();
console.log('Fontes copiadas. Pronto: www/ funciona sem internet.');
