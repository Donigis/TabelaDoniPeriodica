/* =====================================================================
   AJUSTAR ANDROID — roda no GitHub depois de "npx cap add android".
   · versão que aparece no celular = a do package.json (ex.: 2.0.0)
   · número interno = número da montagem (sempre maior que o anterior, assim
     o Android aceita instalar por cima)
   · assina o APK final com a chave fixa (android-chave/), para atualizar sem
     desinstalar e sem perder o Caderno. (Até a 1.0.2 a chave fixa não era usada:
     cada montagem saía com uma assinatura sorteada.)
       node scripts/ajustar-android.js <numero>
   ===================================================================== */
const fs = require('fs'), path = require('path');
const n = parseInt(process.argv[2] || process.env.GITHUB_RUN_NUMBER || '', 10);
if (!(n > 0)) { console.error('ERRO: falta o número da montagem.'); process.exit(1); }
const versao = require('../package.json').version;
const gradle = path.resolve(__dirname, '..', 'android', 'app', 'build.gradle');

let txt = fs.readFileSync(gradle, 'utf8');
const trocar = (de, para) => { const antes = txt; txt = txt.replace(de, para); if (txt === antes) { console.error('ERRO: não encontrei no build.gradle: ' + de); process.exit(1); } };
trocar(/versionCode\s+\d+/, 'versionCode ' + n);
trocar(/versionName\s+"[^"]*"/, `versionName "${versao}"`);
trocar(/\n(\s*)buildTypes\s*\{\s*release\s*\{/, `
    signingConfigs {
        don {
            storeFile file('../../android-chave/debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.don`);
fs.writeFileSync(gradle, txt);
console.log(`Versão do aplicativo: ${versao} (montagem ${n})`);
