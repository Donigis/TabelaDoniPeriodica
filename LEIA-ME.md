# Tabela Periódica 3D — versão para celular (Android)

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
- **Ouvir**: os botões de leitura usam a voz do próprio Android.
- **Botão voltar do Android**: fecha a janela aberta (ficha, jogo, dicionário…). Das outras abas, volta para a Tabela. Só sai do aplicativo quando não há mais nada aberto.
- **Tela mais limpa**: as barras deslizam para o lado e o celular começa na qualidade "leve", que esquenta menos e gasta menos bateria. Dá para trocar no botão **Qualidade**.
- **Celular em pé ou deitado**: as duas formas funcionam. Deitado, a tabela fica maior.
- **Modo Laboratório**: toque na aba **Tubos** para usar os 4 tubos de ensaio em 3D, com sons e 15 experimentos guiados.
  - Toque em um tubo para escolhê-lo e depois nos ingredientes. Para despejar, use os botões **Despejar o Tubo 1 no: Tubo 2, 3 ou 4** (no celular não é preciso arrastar).
  - Em pé, os tubos ficam no alto. Deitado, ficam parados à esquerda, e o resto rola à direita.
  - O botão voltar fecha a explicação ou a janela aberta, depois volta para a tabela.
  - Se o celular não der conta do 3D, os tubos passam sozinhos para um desenho simples. Tudo continua funcionando.

---

## Como gerar o APK no GitHub (passo a passo)

O GitHub monta o APK sozinho, de graça. Você não precisa instalar nada no computador.

### 1. Criar o repositório

1. Entre em **github.com** com a sua conta.
2. Clique no **+** (canto de cima, à direita) e depois em **New repository**.
3. Em *Repository name*, escreva por exemplo `tabela-periodica-3d`.
4. Escolha **Public** ou **Private** (os dois funcionam) e clique em **Create repository**.

### 2. Enviar os arquivos

1. Na página do repositório novo, clique no link **uploading an existing file**. (Se o repositório já tiver arquivos, use **Add file → Upload files**.)
2. Abra esta pasta `ParaCelular` no Windows, selecione **tudo o que está dentro dela** (Ctrl+A) e **arraste** para a página do GitHub. Isso inclui as pastas `.github`, `www`, `scripts`, `assets` e `android-chave`.
3. Espere terminar de carregar e clique em **Commit changes**.

> **Importante:** a pasta `.github` precisa ir junto, porque é ela que manda o GitHub montar o APK. Confira se, depois de enviar, aparece **.github** na lista de arquivos do repositório.
> Se ela não aparecer, crie o arquivo à mão:
> 1. Clique em **Add file → Create new file**.
> 2. No nome, escreva `.github/workflows/gerar-apk.yml`.
> 3. Cole o conteúdo do arquivo `gerar-apk.yml` desta pasta.
> 4. Clique em **Commit changes**.

### 3. Esperar o APK ficar pronto (uns 5 a 10 minutos)

1. Clique na aba **Actions** do repositório. Vai aparecer **Gerar APK** rodando (bolinha amarela).
2. Quando ficar com o **✓ verde**, o APK está pronto.
   - Se ficar com **✗ vermelho**, clique nele para ver em qual passo parou. Copie a mensagem de erro e me mande.
   - Se a aba Actions pedir para ativar, clique em **I understand my workflows, go ahead and enable them**. Depois rode pelo botão **Run workflow**.

### 4. Instalar no celular

1. No celular, abra o repositório no navegador e toque em **Releases** (fica na lateral, ou no fim da página no celular).
2. Toque em **TabelaPeriodica3D.apk** para baixar.
3. Abra o arquivo baixado e toque em **Instalar**.
   - Se o Android avisar *"instalação de apps desconhecidos"*, toque em **Configurações** e permita para o navegador. Depois volte e instale.
   - O Google Play Protect pode avisar que o app não é conhecido. Isso é normal em apps feitos por você: toque em **Instalar mesmo assim**.

O APK também fica em **Actions → (a execução) → Artifacts**, mas ali ele vem dentro de um .zip.

---

## Como atualizar o aplicativo depois

Mudou algo na versão de PC e quer levar para o celular?

1. No computador, abra o PowerShell dentro desta pasta `ParaCelular` e rode:
   ```powershell
   node scripts/copiar-do-pc.js
   ```
   Isso copia os arquivos da versão de PC para `www/` e aplica as adaptações do celular. Precisa do Node.js instalado.
2. No GitHub, envie de novo a pasta `www` (**Add file → Upload files**, arraste a pasta `www`, **Commit changes**).
3. O GitHub monta um APK novo com um número de versão maior. Basta instalar **por cima** do antigo: os recordes e o caderno continuam salvos.

*Outro jeito:* em vez de só esta pasta, envie para o GitHub a **pasta inteira do PC** (`TabelaPeriodica3D`), com `ParaCelular` dentro. Nesse caso, mova a pasta `.github` desta pasta para a raiz do repositório. Assim o GitHub copia a versão de PC sozinho toda vez.

---

## Para quem entende de programação

| Arquivo | Para que serve |
|---|---|
| `www/` | o site que vira aplicativo (cópia da versão de PC + `css/celular.css` e `js/celular.js`) |
| `scripts/copiar-do-pc.js` | copia a versão de PC para `www/` e troca CDN → arquivos locais |
| `scripts/preparar.js` | copia o Three.js 0.160 e as fontes Sora/Inter de `node_modules` para `www/lib` |
| `scripts/ajustar-android.js` | coloca o número da versão no projeto Android |
| `assets/logo.png` | ícone e tela de abertura (gerados com `@capacitor/assets`) |
| `android-chave/debug.keystore` | chave de assinatura fixa, para cada APK novo instalar por cima do anterior. É uma chave de teste (senha `android`), sem valor para a Play Store |
| `.github/workflows/gerar-apk.yml` | o roteiro que o GitHub segue para montar o APK |

O aplicativo usa **Capacitor 6** com os plugins `@capacitor/app` (botão voltar) e `@capacitor-community/text-to-speech` (voz). As pastas `android/` e `node_modules/` são criadas na hora pelo GitHub e não precisam ser enviadas.

Para montar o APK no próprio computador, é preciso ter o Android Studio instalado. Depois rode:

```powershell
npm install
```
```powershell
npm run preparar
```
```powershell
npx cap add android
```
```powershell
npx cap open android
```

O último comando abre o projeto no Android Studio, onde o APK é montado.
