# Tabela Don Periódica™ — versão para celular (Android e iPhone)

Esta pasta é o aplicativo de celular. É a mesma tabela da versão de PC, com estas adaptações:

- **Funciona sem internet**: o Three.js e as letras (fontes) estão dentro do aplicativo, na pasta `www/lib`.
- **Feita para o dedo**:
  - arrastar gira a tabela;
  - dois dedos dão zoom;
  - **um toque** no elemento abre um menu: ver a ficha, colocar na câmara, levar ao tubo ou ao acelerador.
- **Cinco abas**, sempre à vista (embaixo com o celular em pé, na lateral com ele deitado):
  - **Tabela**: em tamanho grande, fácil de tocar. O botão **Ver em 3D** mostra os cubos;
  - **Criar**: a câmara em cima e os elementos logo embaixo, para juntar e sintetizar;
  - **Tubos**: os 4 tubos de ensaio;
  - **Acelerar**: o acelerador de partículas, com 18 missões;
  - **Mais**: jogo, dicionário, caderno, ajuda, som e qualidade.
- **Ouvir**: os botões de leitura usam a voz do próprio celular.
- **Botão voltar do Android**: fecha a janela aberta (ficha, jogo, dicionário…). Das outras abas, volta para a Tabela. Só sai do aplicativo quando não há mais nada aberto.
- **Tela mais limpa**: as barras deslizam para o lado e o celular começa na qualidade "leve", que esquenta menos e gasta menos bateria. Dá para trocar no botão **Qualidade**.
- **Celular em pé ou deitado**: as duas formas funcionam. Deitado, a tabela fica maior.
- **Modo Laboratório**: toque na aba **Tubos** para usar os 4 tubos de ensaio em 3D, com sons e 15 experimentos guiados.
  - Toque em um tubo para escolhê-lo e depois nos ingredientes. Para despejar, use os botões **Despejar o Tubo 1 no: Tubo 2, 3 ou 4** (no celular não é preciso arrastar).
  - Em pé, os tubos ficam no alto. Deitado, ficam parados à esquerda, e o resto rola à direita.
  - O botão voltar fecha a explicação ou a janela aberta, depois volta para a tabela.
  - Se o celular não der conta do 3D, os tubos passam sozinhos para um desenho simples. Tudo continua funcionando.

---

## Android: como instalar

1. Passe o arquivo `TabelaDonPeriodica-<versão>.apk` para o celular (cabo USB, por exemplo), ou baixe em **Releases**, no repositório do GitHub.
2. Abra o arquivo e toque em **Instalar**. Se aparecer *"apps desconhecidos"*, toque em **Configurações** e permita.
   Se o Google Play Protect avisar, toque em **Instalar mesmo assim**: isso é normal em aplicativos que não vêm da loja.
3. Já tinha a "Tabela Periódica 3D" (1.0.1 ou 1.0.2)? **Desinstale a antiga antes**, senão aparece "App não instalado". O Caderno e os recordes que estavam nela são apagados.
   As versões antigas saíram com uma assinatura diferente a cada montagem. Da 2.0.0 em diante a assinatura é sempre a mesma: as próximas instalam por cima, sem perder nada.

## iPhone: como usar

A Apple não deixa instalar aplicativos de fora da loja só com um toque. Existem três caminhos:

| Caminho | Custo | Como é |
|---|---|---|
| **Pelo Safari** (o mais fácil) | grátis | abrir o site, tocar em **Compartilhar** e em **Adicionar à Tela de Início**. Fica com ícone, em tela cheia, e abre sem internet depois da primeira vez. Precisa do GitHub Pages ligado |
| **Arquivo .ipa com o Sideloadly** | grátis | instalar pelo computador com um Apple ID comum. O aplicativo vale 7 dias e depois precisa ser instalado de novo |
| **App Store** | conta de desenvolvedor da Apple, paga por ano | o único jeito de aparecer na loja |

O recomendado é iOS 16.4 ou mais novo.

---

## Como gerar os aplicativos no GitHub

O GitHub monta o APK e o arquivo do iPhone sozinho, de graça, a cada envio.

1. Mudou algo na versão de PC? Dentro desta pasta, rode:
   ```powershell
   node scripts/copiar-do-pc.js
   ```
   Isso copia a versão de PC para `www/` e aplica as adaptações do celular.
2. Envie para o repositório **tudo o que está dentro desta pasta**, inclusive a pasta `.github`.
3. Abra a aba **Actions** e espere **Gerar aplicativos** ficar com o ✓ verde.
4. Os arquivos aparecem em **Releases**.

---

## Para quem entende de programação

| Arquivo | Para que serve |
|---|---|
| `www/` | o site que vira aplicativo (cópia da versão de PC + `css/celular.css` e `js/celular.js`) |
| `www/sw.js`, `www/manifest.webmanifest` | guardam a tabela no aparelho quando ela é usada pelo navegador |
| `scripts/copiar-do-pc.js` | copia a versão de PC para `www/` e troca CDN → arquivos locais |
| `scripts/preparar.js` | copia o Three.js 0.160 e as fontes Sora/Inter de `node_modules` para `www/lib` |
| `scripts/comum.js` | caminhos do Three.js e lista de arquivos para usar sem internet |
| `scripts/ajustar-android.js` | versão e assinatura do APK |
| `scripts/ajustar-iphone.js` | versão, idioma e ícone do iPhone |
| `assets/logo.png`, `assets/icone-iphone.png` | ícones e tela de abertura |
| `android-chave/debug.keystore` | chave de assinatura fixa, para cada APK novo instalar por cima do anterior. É uma chave de teste (senha `android`), sem valor para a Play Store |
| `.github/workflows/gerar-apk.yml` | monta o APK e o arquivo do iPhone. Não mude o nome dele: a contagem das montagens recomeçaria e o Android recusaria instalar por cima |
| `.github/workflows/publicar-site.yml` | publica `www/` no GitHub Pages, para usar pelo Safari |

O aplicativo usa **Capacitor 6** com os plugins `@capacitor/app` (botão voltar) e `@capacitor-community/text-to-speech` (voz).
As pastas `android/`, `ios/` e `node_modules/` são criadas na hora e não precisam ser enviadas.
O `appId` (`br.tabelaperiodica3d.app`) e a chave de `android-chave/` não podem mudar: são eles que permitem atualizar a partir da 2.0.0 sem perder o Caderno.
