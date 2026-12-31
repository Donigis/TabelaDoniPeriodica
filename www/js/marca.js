/* =====================================================================
   MARCA — nome, versão e aviso de direitos, num lugar só.
   Mudou de versão? Mude aqui e em ParaCelular/package.json e
   ParaComputador/package.json (o ParaComputador/scripts/preparar.js confere).
   Obs.: "™" indica marca em uso. O "®" só pode ser usado depois do registro no INPI.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const M = TP.MARCA = {nome: 'Tabela Don Periódica', simbolo: '™', versao: '2.0.0', ano: 2026, dono: 'Don'};
  M.aviso = `${M.nome}${M.simbolo} · versão ${M.versao} · © ${M.ano} ${M.dono}. Todos os direitos reservados.`;
  document.querySelectorAll('[data-marca-aviso]').forEach(e => { e.textContent = M.aviso; });
})();
