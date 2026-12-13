/* =====================================================================
   AJUSTAR ANDROID — roda no GitHub depois de "npx cap add android".
   Coloca o número da versão (cada APK novo tem número maior, assim o
   Android aceita instalar por cima do anterior).
       node scripts/ajustar-android.js <numero>
   ===================================================================== */
const fs = require('fs');
const path = require('path');

const n = Math.max(1, parseInt(process.argv[2] || process.env.GITHUB_RUN_NUMBER || '1', 10) || 1);
const versao = require('../package.json').version.split('.').slice(0, 2).join('.') + '.' + n;
const gradle = path.resolve(__dirname, '..', 'android', 'app', 'build.gradle');

let txt = fs.readFileSync(gradle, 'utf8');
txt = txt.replace(/versionCode\s+\d+/, 'versionCode ' + n).replace(/versionName\s+"[^"]*"/, `versionName "${versao}"`);
fs.writeFileSync(gradle, txt);
console.log(`Versão do aplicativo: ${versao} (código ${n})`);
