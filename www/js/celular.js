/* =====================================================================
   AJUSTES DO CELULAR (só existe na versão para celular)
   · qualidade gráfica "leve" na primeira vez (esquenta menos, gasta menos bateria)
   · leitura em voz alta pelo próprio celular (a tela do app Android não tem a voz do navegador)
   · botão "voltar" do Android fecha janelas (e o Laboratório) antes de sair do app
   · dica para deitar o celular
   · no navegador (iPhone), guarda a tabela no aparelho para abrir sem internet
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  TP.CELULAR = true;
  document.documentElement.classList.add('celular');
  const $ = id => document.getElementById(id);

  try { if (!localStorage.getItem('tp3d.qualidade')) localStorage.setItem('tp3d.qualidade', '"leve"'); } catch (e) {}

  const cap = window.Capacitor;
  const nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const P = (cap && cap.Plugins) || {};

  /* ---------- sem internet (só quando aberto pelo navegador; no aplicativo os arquivos já estão dentro) ---------- */
  if (!cap && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  /* ---------- voz (plugin nativo de texto-para-fala) ---------- */
  if (nativo && P.TextToSpeech && TP.Explica) {
    let vez = 0;
    TP.Explica.falar = function (txt, botao) {
      const jaFalando = botao && botao.classList.contains('falando');
      P.TextToSpeech.stop().catch(() => {});
      document.querySelectorAll('.falando').forEach(b => b.classList.remove('falando'));
      if (jaFalando) return;
      const minha = ++vez;
      if (botao) botao.classList.add('falando');
      P.TextToSpeech.speak({
        text: String(txt).replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)),
        lang: 'pt-BR', rate: 1.0, pitch: 1.05, volume: 1.0, category: 'ambient'
      }).catch(() => aviso('Instale a voz em português nas configurações do celular (saída de texto para fala).'))
        .finally(() => { if (botao && minha === vez) botao.classList.remove('falando'); });
    };
    TP.Explica.calar = function () {
      vez++; P.TextToSpeech.stop().catch(() => {});
      document.querySelectorAll('.falando').forEach(b => b.classList.remove('falando'));
    };
  }

  /* ---------- botão voltar ---------- */
  const paraTabela = () => { if (TP.Abas && TP.Abas.movel()) TP.Abas.ir('tabela'); };
  function fecharAlgo() {
    if (TP.Explica && TP.Explica.esc()) return true;
    if ($('ajuda') && !$('ajuda').hidden) { $('ajuda').hidden = true; return true; }
    if ($('caderno') && !$('caderno').hidden) { $('caderno').hidden = true; return true; }
    for (const id of ['escModal']) if ($(id) && !$(id).hidden) { $(id).hidden = true; return true; }
    if (document.body.classList.contains('ver-termo') || document.body.classList.contains('ver-opcoes')) { document.body.classList.remove('ver-termo', 'ver-opcoes'); return true; }
    if (TP.AcelUI && TP.AcelUI.aberto() && TP.AcelUI.voltar()) { if (!TP.AcelUI.aberto()) paraTabela(); return true; } // acelerador: resultado → missão → volta para a tabela
    if (TP.LabUI && TP.LabUI.aberto()) { // Modo Laboratório: janela → explicação → volta para a tabela
      if (!$('labModal').hidden) { $('labModal').hidden = true; return true; }
      const x = document.querySelector('#lab [data-l=fecharCartao]');
      if (x && x.getClientRects().length) x.click(); else { TP.LabUI.fechar(); paraTabela(); }
      return true;
    }
    if (TP.Tabela && TP.Tabela.emInspecao && TP.Tabela.emInspecao()) { TP.App.fecharInspecao(); return true; }
    if ($('selecao') && !$('selecao').hidden) { TP.App.selecionar(null); return true; }
    if (TP.Abas && TP.Abas.movel() && TP.Abas.tela() !== 'tabela') { TP.Abas.ir('tabela'); return true; } // das outras abas, volta para a tabela
    return false;
  }
  TP.voltarCelular = fecharAlgo;
  if (nativo && P.App) {
    P.App.addListener('backButton', () => { if (!fecharAlgo()) P.App.exitApp(); });
    // ao sair do app, para a voz
    P.App.addListener('pause', () => { if (TP.Explica && TP.Explica.calar) TP.Explica.calar(); });
  }

  /* ---------- avisos ---------- */
  let tAviso;
  function aviso(txt) { const a = $('aviso'); if (!a) return; a.textContent = txt; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 4200); }
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (innerHeight > innerWidth && innerWidth < 700 && TP.Abas && TP.Abas.tela() === 'tabela' && !document.body.classList.contains('grande') && !sessionStorage.getItem('tp3d.dicaDeitar')) {
        sessionStorage.setItem('tp3d.dicaDeitar', '1');
        aviso('Dica: deite o celular para ver a tabela maior');
      }
    }, 9000);
  });

  // ao girar a tela, reenquadra a tabela
  window.addEventListener('orientationchange', () => setTimeout(() => { if (TP.Tabela && TP.Tabela.reenquadrar) TP.Tabela.reenquadrar(); }, 350));
})();
