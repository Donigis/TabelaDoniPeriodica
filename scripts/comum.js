/* =====================================================================
   COMUM — partes usadas por copiar-do-pc.js e preparar.js
   · threeSemMapa: troca  from 'three'  pelo caminho do arquivo local, para o
     aplicativo abrir também em celulares mais antigos (que não têm "importmap")
   · gerarOffline: escreve www/sw.js com a lista de arquivos guardados no
     celular quando a tabela é usada pelo navegador (iPhone) sem internet
   ===================================================================== */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.resolve(__dirname, '..'), WWW = path.join(RAIZ, 'www');

const listar = (dir, base = '') => fs.readdirSync(dir).sort().flatMap(n => {
  const a = path.join(dir, n), r = base + n;
  return fs.statSync(a).isDirectory() ? listar(a, r + '/') : [r];
});

function threeSemMapa() {
  const three = path.join(WWW, 'lib', 'three'), add = path.join(three, 'addons');
  for (const rel of listar(add)) {
    const arq = path.join(add, rel), txt = fs.readFileSync(arq, 'utf8');
    const caminho = '../'.repeat(rel.split('/').length) + 'three.module.js';
    const novo = txt.replace(/(from\s*)(['"])three\2/g, `$1$2${caminho}$2`);
    if (novo !== txt) fs.writeFileSync(arq, novo);
  }
}

function gerarOffline() {
  const versao = require('../package.json').version;
  const arquivos = listar(WWW).filter(n => n !== 'sw.js');
  const h = crypto.createHash('sha256');
  for (const n of arquivos) h.update(n).update(fs.readFileSync(path.join(WWW, n)));
  const nome = `don-periodica-${versao}-${h.digest('hex').slice(0, 10)}`;
  fs.writeFileSync(path.join(WWW, 'sw.js'), `/* Gerado por scripts/comum.js. Guarda a tabela no aparelho para abrir sem internet (só na versão usada pelo navegador). */
const NOME = '${nome}';
const ARQUIVOS = ${JSON.stringify(['./', ...arquivos], null, 1)};
self.addEventListener('install', e => e.waitUntil(caches.open(NOME).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('don-periodica-') && n !== NOME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NOME).then(async c => {
    const guardado = await c.match(e.request, {ignoreSearch: true}) || (e.request.mode === 'navigate' && await c.match('./'));
    return guardado || fetch(e.request);
  }));
});
`);
  return {nome, total: arquivos.length};
}
module.exports = {RAIZ, WWW, listar, threeSemMapa, gerarOffline};
