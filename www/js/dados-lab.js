/* =====================================================================
   DADOS DO MODO LABORATÓRIO (bancada com tubos de ensaio)
   · reações químicas com condições reais (temperatura, pressão, faísca...)
   · ponto de fusão/ebulição das substâncias do catálogo
   · referências do dia a dia para temperatura e pressão
   · equipamentos explicados (entram também no Dicionário)
   · experimentos guiados passo a passo

   Formato de uma reação:
     r / p           reagentes e produtos. Elementos contam em ÁTOMOS (H:2 = 1 H₂)
                     e substâncias em moléculas. A equação exibida é gerada sozinha.
     tempMin/tempMax temperatura em kelvin (use C(graus) para escrever em °C)
     pressaoMin/Max  pressão em atm
     requerFaisca · requerEletrolise · requerAgitador · requerLiquido:'agua'
     catalisador     'Pt' | 'Fe' | 'Ni' | 'UV'
     ou              outros conjuntos de condições que também funcionam
     exato           só acontece na proporção exata
     sozinho         só acontece se não houver mais nada no tubo
     tipoEnergia     'exo' (libera) | 'endo' (absorve)
     violencia       0 calma · 1 viva · 2 forte · 3 explosiva
     toxico/naoFaca  avisos de segurança
     titulo · explicacaoSimples · analogia · dicaLeigo   textos para leigos
   Sem tempMin vale 200 K (no frio extremo quase nada reage).
   Este arquivo não usa Three.js nem a página: pode ser testado fora do navegador.
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const L = TP.LAB = {};
  const C = g => g + 273.15; // °C → K

  /* ---------------- presets com referência do cotidiano ---------------- */
  L.TEMPERATURAS = [
    {id: 'n2liq', nome: 'Nitrogênio líquido', K: 77, ref: '−196 °C: congela uma flor em segundos'},
    {id: 'geladeira', nome: 'Geladeira', K: C(4), ref: '4 °C: a água fica fria, mas não congela'},
    {id: 'ambiente', nome: 'Ambiente', K: 298.15, ref: '25 °C: a temperatura da sua sala'},
    {id: 'fervura', nome: 'Fervura', K: 373.15, ref: '100 °C: a panela de água borbulhando'},
    {id: 'fundicao', nome: 'Forno de fundição', K: C(1600), ref: '1.600 °C: derrete até o ferro'},
    {id: 'sol', nome: 'Superfície do Sol', K: 5778, ref: '5.505 °C: nenhuma molécula aguenta inteira'}
  ];
  L.PRESSOES = [
    {id: 'vacuo', nome: 'Espaço (vácuo)', atm: .001, ref: 'quase nenhum ar, como no espaço'},
    {id: 'normal', nome: 'Ar normal', atm: 1, ref: '1 atm: o peso do ar que está sobre você agora'},
    {id: 'mar', nome: 'Fundo do mar', atm: 100, ref: '100 atm: a força da água a 1 km de profundidade'},
    {id: 'industria', nome: 'Indústria química', atm: 300, ref: '300 atm: mais de 100 vezes um pneu de carro'},
    {id: 'terra', nome: 'Interior da Terra', atm: 50000, ref: '50.000 atm: a 150 km de profundidade, onde nascem os diamantes'}
  ];
  /* frase para qualquer valor: vale a primeira linha cujo limite for maior que o valor */
  L.REF_TEMP = [
    [1, 'o frio máximo possível no universo'], [60, 'mais frio que a superfície de Plutão'], [120, 'frio de nitrogênio líquido'], [200, 'mais frio que a Antártida no inverno'],
    [273.15, 'frio de congelador'], [288, 'frio de geladeira'], [308, 'temperatura de uma sala'], [333, 'água de banho bem quente'], [373.15, 'quase fervendo'],
    [380, 'água fervendo'], [425, 'mais quente que água fervendo'], [523, 'forno de assar bolo'], [773, 'forno de pizza'], [1073, 'brasa vermelha de churrasco'], [1573, 'lava de vulcão'], [1811, 'quase derretendo ferro'],
    [2073, 'forno que derrete ferro'], [3300, 'filamento de lâmpada antiga'], [4500, 'arco de solda elétrica'], [Infinity, 'superfície do Sol']
  ];
  L.REF_PRESSAO = [
    [.1, 'vácuo, quase como no espaço'], [.9, 'ar rarefeito, como no alto de uma montanha'], [1.5, 'o ar à sua volta'], [5, 'garrafa de refrigerante fechada'],
    [12, 'pneu de bicicleta de corrida'], [60, 'mergulho bem fundo'], [200, 'fundo do mar, a mais de 1 km'], [1200, 'indústria química'],
    [9000, 'a maior profundidade do oceano, ou mais'], [40000, 'dezenas de quilômetros dentro da Terra'], [Infinity, 'interior da Terra, onde nascem os diamantes']
  ];

  /* ---------------- equipamentos e palavras novas (vão para o Dicionário e os "?") ---------------- */
  L.GLOSSARIO = [
    ['Bico de Bunsen', 'É o "fogão" do laboratório: uma chama de gás que esquenta o tubo. Chama azul é mais quente que chama amarela.'],
    ['Banho criogênico', 'Um banho de líquido geladíssimo em volta do tubo. Gases viram líquido e quase toda reação para.'],
    ['Forno de indução', 'Uma bobina que esquenta metais por ímã e eletricidade, sem chama. É como um cooktop de indução, só que derrete ferro.'],
    ['Pressão', 'O quanto tudo está sendo apertado. Com muita pressão os átomos ficam espremidos e se juntam de jeitos novos.'],
    ['Vedação reforçada', 'Uma tampa e um vidro bem grossos, que seguram o aperto sem quebrar. Entram sozinhos quando a pressão sobe, como a trava da panela de pressão.'],
    ['Vácuo', 'Tirar quase todo o ar do tubo. Sem ar empurrando, a água ferve até na temperatura da sala!'],
    ['Faísca', 'Um choquinho que dá o "empurrão inicial" na reação, como riscar um fósforo. Depois ela continua sozinha.'],
    ['Eletrólise', 'Passar eletricidade para separar o que estava unido. Transforma água em dois gases e faz gases nobres brilharem.'],
    ['Agitador magnético', 'Uma barrinha que gira no fundo puxada por um ímã. Mistura tudo, como a colher no café com açúcar.'],
    ['Catalisador', 'Ajuda a reação a acontecer sem ser gasto, como um atalho num caminho comprido. No fim ele continua lá, inteirinho.'],
    ['Luz UV', 'Luz invisível e cheia de energia, a mesma que queima a pele no Sol. Ela consegue quebrar algumas moléculas.'],
    ['Plasma', 'O quarto estado da matéria: um gás tão cheio de energia que brilha. É o que existe nos raios, no neon e nas estrelas.'],
    ['Reação exotérmica', 'Reação que solta energia: esquenta, brilha ou explode. Uma fogueira é exotérmica.'],
    ['Reação endotérmica', 'Reação que precisa receber energia para acontecer, como cozinhar um ovo: se apagar o fogo, ela para.'],
    ['Precipitado', 'Um sólido que aparece do nada quando dois líquidos se misturam, e depois desce para o fundo.'],
    ['Ácido', 'Substâncias azedas e, quando fortes, corrosivas. Vinagre e limão são ácidos fracos; o ácido da bateria é fortíssimo.'],
    ['Base', 'O "contrário" do ácido: costuma ser escorregadia, como sabão. Junto com um ácido, um anula o outro.']
  ];
  if (TP.GLOSSARIO) L.GLOSSARIO.forEach(g => { if (!TP.GLOSSARIO.some(x => x[0] === g[0])) TP.GLOSSARIO.push(g); });

  L.CATALISADORES = {
    Pt: {nome: 'Platina', f: 'Pt', cor: '#dfe2e6', txt: 'Ajuda a reação a acontecer sem ser gasta. Está no escapamento dos carros, limpando a fumaça.'},
    Fe: {nome: 'Ferro', f: 'Fe', cor: '#8e959e', txt: 'Ajuda o nitrogênio do ar a virar amônia, sem ser gasto. Sem ele faltaria adubo no mundo.'},
    Ni: {nome: 'Níquel', f: 'Ni', cor: '#cec6b4', txt: 'Ajuda o hidrogênio a se juntar a outras moléculas, sem ser gasto. É usado para fazer margarina.'},
    UV: {nome: 'Luz UV', f: 'luz', cor: '#a678ff', txt: 'Não é um catalisador de verdade: é energia em forma de luz que dá o empurrão na reação.'}
  };

  /* como cada elemento é descrito na linha do tempo; os demais usam o estado físico */
  L.APELIDOS = {
    H: 'gás inflamável', O: 'gás que faz o fogo queimar', N: 'gás que forma quase todo o ar', C: 'grafite, como o do lápis', Na: 'metal mole que explode na água',
    K: 'metal que pega fogo na água', Cl: 'gás verde e venenoso', F: 'gás que ataca quase tudo', S: 'pó amarelo dos vulcões', Fe: 'metal dos pregos e das pontes',
    Cu: 'metal avermelhado dos fios', Zn: 'metal que protege pregos', Al: 'metal das latinhas', Mg: 'metal que queima com luz branca', Ca: 'metal que existe nos ossos',
    Sn: 'metal da solda', Pb: 'metal pesado e venenoso', Ag: 'metal das joias', Au: 'metal das alianças', Hg: 'metal líquido', Ni: 'metal das moedas', Cr: 'metal que brilha como espelho',
    Si: 'material dos chips', Ti: 'metal leve e forte', He: 'gás dos balões', Ne: 'gás dos letreiros', Ar: 'gás das lâmpadas', Kr: 'gás dos flashes', Xe: 'gás dos faróis',
    Mn: 'metal das pilhas', P: 'sólido que brilha no escuro', I: 'cristal de vapor roxo', Br: 'líquido cor de ferrugem', Pt: 'metal precioso',
    agua: 'a de beber', acetico: 'o azedo do vinagre', nahco3: 'o pozinho do bolo', hcl: 'ácido forte, existe no estômago', naoh: 'a que desentope pia',
    nacl: 'o do saleiro', caco3: 'pedra, mármore e conchas', h2o2: 'a de passar em machucado', co2: 'gás do refrigerante', nh3: 'cheiro forte de produto de limpeza',
    agno3: 'sal de prata', sacarose: 'o do cafezinho', etanol: 'o do posto de gasolina', naclo: 'água sanitária', cao: 'a cal das obras', caoh2: 'cal de pintura'
  };
  /* cor do brilho quando a eletricidade passa pelo gás */
  L.BRILHO = {He: '#ffaa7c', Ne: '#ff3b14', Ar: '#9678ff', Kr: '#e4dcff', Xe: '#4cb8ff', Rn: '#ff4f62', H: '#ff4fa3', N: '#c66bff', O: '#d9c4ff', Hg: '#8fd8ff', Na: '#ffb52e', Cl: '#b8ff9a'};

  /* substâncias oferecidas mesmo sem terem sido descobertas ainda */
  L.PRATELEIRA = ['agua', 'acetico', 'nahco3', 'hcl', 'naoh', 'nacl', 'caco3', 'h2o2', 'co2', 'nh3', 'agno3', 'sacarose', 'etanol'];

  /* ---------------- fusão e ebulição (°C, 1 atm) ----------------
     null na fusão = se desfaz antes de derreter. hv = calor de vaporização (J/mol),
     tc = temperatura crítica (K). Valores de referência (CRC Handbook / PubChem), arredondados. */
  L.PROPS = {
    agua: [0, 100, {hv: 40660, tc: 647}], h2o2: [-.4, 150.2], o3: [-192.2, -111.9], co2: [-56.6, -78.5, {hv: 25200, tc: 304}], co: [-205, -191.5],
    n2o: [-90.9, -88.5], no: [-163.6, -151.7], no2: [-9.3, 21.2], nh3: [-77.7, -33.3, {hv: 23350, tc: 405}], h2s: [-85.5, -60.3], hcl: [-114.2, -85], hf: [-83.6, 19.5],
    hcn: [-13.3, 26], h2so4: [10.4, 337], hno3: [-42, 83], h3po4: [42.4, 407], h2co3: [0, 100],
    nacl: [800.7, 1465], kcl: [770, 1420], naf: [993, 1704], agcl: [455, 1547], cacl2: [772, 1935], caf2: [1418, 2533], nahco3: [null, null], na2co3: [851, 1600],
    caco3: [null, null], kno3: [334, 400], cuso4: [null, null], caso4: [1460, null], naclo: [-6, 101], kmno4: [null, null], nh4cl: [null, null], fes2: [1177, null], pbs: [1118, 1281],
    acetato: [324, 881], agno3: [212, 440], nano3: [308, 380], zncl2: [290, 732],
    naoh: [323, 1388], koh: [360, 1327], caoh2: [null, null], mgoh2: [null, null],
    cao: [2613, 2850], mgo: [2852, 3600], na2o: [1132, 1950], al2o3: [2072, 2977], fe2o3: [1565, null], fe3o4: [1597, 2623], cuo: [1326, 2000], cu2o: [1232, 1800],
    zno: [1974, 2360], tio2: [1843, 2972], sio2: [1713, 2950], so2: [-72, -10], so3: [16.9, 45],
    sic: [2730, null], cac2: [2160, 2300], fe3c: [1227, null], diamante: [4000, 4400], grafeno: [3642, 3642], fulereno: [600, 600],
    ch4: [-182.5, -161.5], etano: [-182.8, -88.5], propano: [-187.7, -42.1], butano: [-138.3, -.5], etileno: [-169.2, -103.7], acetileno: [-80.8, -84], benzeno: [5.5, 80.1],
    metanol: [-97.6, 64.7], etanol: [-114.1, 78.2], formaldeido: [-92, -19], acetico: [16.6, 118], acetona: [-94.7, 56.1], ureia: [133, null], ccl4: [-22.9, 76.7],
    glicose: [146, null], sacarose: [186, null], xef2: [129, 114.3],
    bronze: [950, 2300], latao: [920, 2000], aco: [1450, 2870], ferrofundido: [1150, 2800], inox: [1420, 2800], solda: [183, 1700], nicromo: [1400, 2730], ourorose: [905, 2600],
    eletro: [1000, 2300], esterlina: [893, 2200], amalgama: [127, 400], 'duralumínio': [640, 2470]
  };
  /* dissolvem em água (valor = cor que a água ganha, se ganhar) */
  L.SOLUVEIS = {nacl: 1, kcl: 1, naf: 1, cacl2: 1, nahco3: 1, na2co3: 1, kno3: 1, cuso4: '#2a8fe0', naclo: 1, kmno4: '#7a1fa2', nh4cl: 1, acetato: 1, agno3: 1, nano3: 1, zncl2: 1,
    naoh: 1, koh: 1, hcl: 1, hf: 1, hcn: 1, nh3: 1, h2so4: 1, hno3: 1, h3po4: 1, h2co3: 1, h2o2: 1, metanol: 1, etanol: 1, formaldeido: 1, acetico: 1, acetona: 1, ureia: 1, glicose: 1, sacarose: 1};
  L.ACIDOS = ['hcl', 'hf', 'hcn', 'h2so4', 'hno3', 'h3po4', 'h2co3', 'acetico', 'h2s'];
  L.BASES = ['naoh', 'koh', 'caoh2', 'mgoh2', 'nh3'];

  /* condições especiais de substâncias criadas direto dos elementos (as demais seguem a regra geral) */
  const SINTESE = {
    ferrofundido: {tempMin: C(1200)}, // com tanto carbono, derrete bem antes do ferro puro
    amalgama: {tempMin: 250}          // o mercúrio já é líquido: basta encostar
  };
  Object.entries(SINTESE).forEach(([id, c]) => { if (TP.SUB && TP.SUB[id] && !TP.SUB[id].lab) TP.SUB[id].lab = c; });
  /* têm um caminho real em etapas no laboratório: não entram na "montagem simplificada" */
  L.SO_POR_ETAPAS = ['no2', 'so3'];

  /* =====================================================================
     REAÇÕES
     ===================================================================== */
  const R = L.REACOES = [
  /* ---------- água, hidrogênio e oxigênio ---------- */
  {id: 'agua-sintese', r: {H: 2, O: 1}, p: {agua: 1}, requerFaisca: true, tempMax: 2700, ou: [{tempMin: C(570), tempMax: 2700}], tipoEnergia: 'exo', violencia: 2, naoFaca: true,
    titulo: 'Água criada!', explicacaoSimples: 'Cada oxigênio deu as mãos para dois hidrogênios e nasceu a água. Essa união solta tanta energia que faz um estouro!',
    analogia: 'É como uma fila de dominós: a faísca derruba o primeiro e o resto cai sozinho.', dicaLeigo: 'Os dois gases ficam quietinhos até alguém dar o empurrão inicial.'},
  {id: 'agua-eletrolise', r: {agua: 1}, p: {H: 2, O: 1}, requerEletrolise: true, requerLiquido: 'agua', tipoEnergia: 'endo',
    titulo: 'Água separada em dois gases!', explicacaoSimples: 'A eletricidade soltou as mãos dos átomos: de um lado borbulha hidrogênio, do outro oxigênio. Sai o dobro de hidrogênio, porque a água é H₂O!',
    analogia: 'É como desmontar um brinquedo de blocos: as peças continuam lá, só que separadas.', dicaLeigo: 'Na vida real coloca-se uma pitada de sal ou ácido, porque água pura quase não conduz eletricidade.'},
  {id: 'agua-calor', r: {agua: 1}, p: {H: 2, O: 1}, tempMin: 2800, tipoEnergia: 'endo',
    titulo: 'O calor quebrou a água!', explicacaoSimples: 'Acima de 2.500 °C os átomos tremem tanto que a molécula de água não aguenta e se separa em hidrogênio e oxigênio.',
    analogia: 'É como sacudir um castelo de cartas até ele desmontar.'},
  {id: 'h2o2-quebra', r: {h2o2: 1}, p: {agua: 1, O: 1}, catalisador: 'Pt', ou: [{tempMin: C(150)}, {catalisador: 'UV'}], tipoEnergia: 'exo', violencia: 1,
    titulo: 'Pasta de elefante!', explicacaoSimples: 'A água oxigenada tem um oxigênio "sobrando" que escapa com facilidade. Ela vira água comum e solta muitas bolhas de oxigênio.',
    analogia: 'É o mesmo borbulhar de quando você passa água oxigenada num machucado.'},
  {id: 'ozonio', r: {O: 3}, p: {o3: 1}, requerEletrolise: true, tempMax: 500, sozinho: true, ou: [{catalisador: 'UV', tempMax: 500}], tipoEnergia: 'endo', toxico: true,
    titulo: 'Ozônio criado!', explicacaoSimples: 'A descarga elétrica quebrou o oxigênio comum (de 2 em 2 átomos) e ele se juntou de 3 em 3. Virou ozônio, que tem cheiro forte.',
    analogia: 'É o "cheiro de chuva" depois de uma tempestade com raios: os raios fazem a mesma coisa no céu!'},
  {id: 'ozonio-quebra', r: {o3: 1}, p: {O: 3}, tempMin: C(250), tipoEnergia: 'exo',
    titulo: 'O ozônio voltou a ser oxigênio', explicacaoSimples: 'O trio de oxigênios é instável: com calor ele se desfaz e volta a ser oxigênio comum, o que respiramos.', analogia: 'Como um banquinho de três pés bambos: qualquer empurrão derruba.'},

  /* ---------- hidrogênio com outros não metais ---------- */
  {id: 'hcl-sintese', r: {H: 1, Cl: 1}, p: {hcl: 1}, catalisador: 'UV', ou: [{requerFaisca: true}, {tempMin: C(250)}], tipoEnergia: 'exo', violencia: 2, toxico: true, naoFaca: true,
    titulo: 'Cloreto de hidrogênio criado!', explicacaoSimples: 'Basta luz forte para o cloro se partir e atacar o hidrogênio num estouro. Na água, o resultado vira o ácido que existe no seu estômago.',
    analogia: 'É como a faísca no pavio: um átomo solto liberta o próximo, e o próximo, e o próximo...'},
  {id: 'hf-sintese', r: {H: 1, F: 1}, p: {hf: 1}, tempMin: 25, tipoEnergia: 'exo', violencia: 3, toxico: true, naoFaca: true,
    titulo: 'Explodiu sem precisar de faísca!', explicacaoSimples: 'O flúor é o elemento mais "briguento" da tabela: arranca o elétron do hidrogênio na hora, até no frio extremo.', analogia: 'É como juntar dois ímãs fortíssimos: eles se grudam antes de você soltar.'},
  {id: 'h2s-sintese', r: {H: 2, S: 1}, p: {h2s: 1}, tempMin: C(300), tipoEnergia: 'exo', toxico: true,
    titulo: 'Gás sulfídrico criado (ovo podre!)', explicacaoSimples: 'Quente, o enxofre derrete e se junta ao hidrogênio, formando um gás venenoso e fedorento.', analogia: 'É o mesmo cheiro do ovo estragado, e o nosso nariz percebe até um pouquinho.'},
  {id: 'haber', r: {N: 1, H: 3}, p: {nh3: 1}, catalisador: 'Fe', pressaoMin: 150, tempMin: C(380), tempMax: C(600), tipoEnergia: 'exo',
    titulo: 'Amônia criada (Haber-Bosch)!', explicacaoSimples: 'O nitrogênio do ar é preguiçoso: seus dois átomos se seguram muito forte. Com aperto, calor e a ajuda do ferro, ele se solta e se junta ao hidrogênio.',
    analogia: 'É como tirar um nó apertado: precisa de força (pressão), jeito (catalisador) e paciência (calor). Metade da comida do mundo depende deste adubo!',
    dicaLeigo: 'Aqui são três ajudas ao mesmo tempo: pressão, calor e catalisador.'},
  {id: 'nh3-quebra', r: {nh3: 1}, p: {N: 1, H: 3}, tempMin: C(700), pressaoMax: 50, tipoEnergia: 'endo',
    titulo: 'A amônia se desfez', explicacaoSimples: 'Quente demais e sem pressão, a amônia se separa de volta em nitrogênio e hidrogênio.', analogia: 'É a reação Haber-Bosch passando de trás para frente.'},
  {id: 'nh3-queima', r: {nh3: 2, O: 5}, p: {no: 2, agua: 3}, catalisador: 'Pt', tempMin: C(800), tipoEnergia: 'exo', toxico: true,
    titulo: 'Amônia virou óxido nítrico!', explicacaoSimples: 'Sobre a platina quente, a amônia queima de um jeito especial. É o primeiro passo para fabricar ácido nítrico e adubos.', analogia: 'A platina é como um guarda de trânsito: leva cada átomo para a rua certa.'},

  /* ---------- nitrogênio e enxofre: raios, poluição e chuva ácida ---------- */
  {id: 'no-sintese', r: {N: 1, O: 1}, p: {no: 1}, requerFaisca: true, ou: [{tempMin: C(2000)}], tipoEnergia: 'endo', toxico: true,
    titulo: 'Óxido nítrico criado!', explicacaoSimples: 'Só uma faísca muito quente consegue separar o nitrogênio do ar e juntá-lo ao oxigênio.', analogia: 'É o que cada raio faz no céu durante a tempestade, e o que o motor do carro faz sem querer.'},
  {id: 'no2-sintese', r: {no: 1, O: 1}, p: {no2: 1}, tempMax: C(600), tipoEnergia: 'exo', toxico: true,
    titulo: 'Surgiu um gás marrom!', explicacaoSimples: 'O óxido nítrico, que não tem cor, agarra mais um oxigênio e vira um gás castanho-avermelhado e tóxico.', analogia: 'É essa a cor da faixa de poluição que aparece sobre as cidades grandes.'},
  {id: 'hno3-sintese', r: {no2: 3, agua: 1}, p: {hno3: 2, no: 1}, tipoEnergia: 'exo', toxico: true,
    titulo: 'Ácido nítrico criado!', explicacaoSimples: 'O gás marrom se mistura com a água e vira ácido nítrico.', analogia: 'É assim que a poluição das cidades vira chuva ácida.'},
  {id: 'so2-sintese', r: {S: 1, O: 2}, p: {so2: 1}, requerFaisca: true, ou: [{tempMin: C(232)}], tipoEnergia: 'exo', violencia: 1, toxico: true,
    titulo: 'O enxofre queimou!', explicacaoSimples: 'O enxofre pega fogo com uma chama azul e vira um gás de cheiro sufocante.', analogia: 'É o cheiro de fósforo riscado, e também o dos vulcões.'},
  {id: 'so3-sintese', r: {so2: 1, O: 1}, p: {so3: 1}, catalisador: 'Pt', tempMin: C(400), tempMax: C(700), tipoEnergia: 'exo', toxico: true,
    titulo: 'Trióxido de enxofre criado!', explicacaoSimples: 'Com a ajuda da platina, o gás do enxofre recebe mais um oxigênio. É o penúltimo passo para o ácido sulfúrico.', analogia: 'Sem o catalisador demoraria dias: é como ir a pé em vez de pegar um atalho.'},
  {id: 'h2so4-sintese', r: {so3: 1, agua: 1}, p: {h2so4: 1}, tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'Ácido sulfúrico criado!', explicacaoSimples: 'O trióxido de enxofre agarra a água com tanta vontade que tudo esquenta muito.', analogia: 'É o ácido da bateria do carro, o produto químico mais fabricado do mundo.'},

  /* ---------- carbono ---------- */
  {id: 'co2-sintese', r: {C: 1, O: 2}, p: {co2: 1}, tempMin: C(600), tipoEnergia: 'exo', violencia: 1,
    titulo: 'O carvão queimou!', explicacaoSimples: 'Cada átomo de carbono pegou dois oxigênios do ar e virou gás carbônico, soltando calor.', analogia: 'É o churrasco: o carvão some aos poucos porque vira gás.'},
  {id: 'co-sintese', r: {C: 1, O: 1}, p: {co: 1}, tempMin: C(900), tipoEnergia: 'exo', toxico: true, naoFaca: true,
    titulo: 'Queima incompleta: monóxido de carbono', explicacaoSimples: 'Faltou oxigênio! Cada carbono só conseguiu um oxigênio e virou um gás venenoso sem cheiro nenhum.', analogia: 'Por isso nunca se acende churrasqueira nem carro em lugar fechado.'},
  {id: 'boudouard', r: {C: 1, co2: 1}, p: {co: 2}, tempMin: C(900), tipoEnergia: 'endo', toxico: true, naoFaca: true,
    titulo: 'O carvão roubou oxigênio do gás!', explicacaoSimples: 'Em brasa e sem ar, o carvão divide o oxigênio do gás carbônico e surge o monóxido de carbono, que é venenoso.', analogia: 'É o que acontece no fundo da churrasqueira abafada: por isso o lugar precisa ser ventilado.'},
  {id: 'co-queima', r: {co: 1, O: 1}, p: {co2: 1}, requerFaisca: true, ou: [{tempMin: C(609)}], tipoEnergia: 'exo', violencia: 1,
    titulo: 'O monóxido terminou de queimar', explicacaoSimples: 'O gás venenoso ganhou o oxigênio que faltava e virou gás carbônico.', analogia: 'É a chama azul que dança em cima da brasa do carvão.'},
  {id: 'ch4-sintese', r: {C: 1, H: 4}, p: {ch4: 1}, catalisador: 'Ni', tempMin: C(400), tempMax: C(700), tipoEnergia: 'exo',
    titulo: 'Gás natural criado!', explicacaoSimples: 'Com a ajuda do níquel, cada carbono segurou quatro hidrogênios e virou metano.', analogia: 'É o mesmo gás do fogão encanado e do pum da vaca!'},
  {id: 'diamante-sintese', r: {C: 8}, p: {diamante: 1}, pressaoMin: 50000, tempMin: C(1300), tempMax: 4000, tipoEnergia: 'endo',
    titulo: 'Grafite virou diamante!', explicacaoSimples: 'São os mesmos átomos! No grafite eles formam folhas soltas. Espremidos e quentes, cada um agarra quatro vizinhos e tudo fica duríssimo.',
    analogia: 'É como papel: folhas soltas escorregam (grafite do lápis); tudo colado e prensado vira um bloco duro (diamante).', dicaLeigo: 'Só calor não basta: sem o aperto, o grafite continua sendo grafite.'},
  {id: 'diamante-volta', r: {diamante: 1}, p: {C: 8}, tempMin: C(1700), pressaoMax: 10000, tipoEnergia: 'exo',
    titulo: 'O diamante virou grafite!', explicacaoSimples: 'Sem a pressão enorme, o calor deixa os átomos voltarem ao jeito que eles preferem: folhas de grafite.', analogia: 'Uma joia caríssima virando ponta de lápis. Os diamantes não são eternos!'},
  {id: 'grafeno-sintese', r: {C: 6}, p: {grafeno: 1}, pressaoMax: .01, tempMin: C(1200), tipoEnergia: 'endo',
    titulo: 'Folha de grafeno criada!', explicacaoSimples: 'No vácuo e bem quente, sem ar para atrapalhar, o carbono se organiza em uma folha com um átomo de espessura.', analogia: 'É uma tela de galinheiro feita de átomos, mais forte que o aço.'},
  {id: 'fulereno-sintese', r: {C: 60}, p: {fulereno: 1}, requerFaisca: true, pressaoMax: .5, tipoEnergia: 'endo',
    titulo: 'Bola de futebol de carbono!', explicacaoSimples: 'A faísca vaporiza o grafite e, com pouco ar em volta, 60 átomos se fecham numa bolinha perfeita.', analogia: 'Tem o mesmo desenho de uma bola de futebol: 12 pentágonos e 20 hexágonos.'},
  {id: 'acetileno-arco', r: {C: 2, H: 2}, p: {acetileno: 1}, exato: true, tempMin: C(2000), tipoEnergia: 'endo',
    titulo: 'Acetileno criado no calor do arco!', explicacaoSimples: 'Só um calor de arco elétrico faz o carbono e o hidrogênio se juntarem direto neste gás.', analogia: 'É o gás do maçarico de solda.'},
  {id: 'sic-sintese', r: {Si: 1, C: 1}, p: {sic: 1}, tempMin: C(1600), tipoEnergia: 'endo',
    titulo: 'Carborundum criado!', explicacaoSimples: 'Silício e carbono se prendem numa rede quase tão dura quanto o diamante.', analogia: 'É o pó áspero das lixas e dos discos que cortam pedra.'},
  {id: 'sic-areia', r: {sio2: 1, C: 3}, p: {sic: 1, co: 2}, tempMin: C(1700), tipoEnergia: 'endo', toxico: true,
    titulo: 'Areia + carvão = lixa!', explicacaoSimples: 'O carbono rouba o oxigênio da areia e ainda se junta ao silício que sobrou.', analogia: 'É assim que se fabrica lixa desde 1891.'},
  {id: 'cac2-sintese', r: {Ca: 1, C: 2}, p: {cac2: 1}, tempMin: C(1000), tipoEnergia: 'exo',
    titulo: 'Carbureto criado!', explicacaoSimples: 'O cálcio e o carbono, bem quentes, se unem numa pedra cinzenta.', analogia: 'É a pedrinha das antigas lanternas de caverna: com água, ela solta um gás que pega fogo.'},
  {id: 'cac2-cal', r: {cao: 1, C: 3}, p: {cac2: 1, co: 1}, tempMin: C(2000), tipoEnergia: 'endo', toxico: true,
    titulo: 'Carbureto criado com cal e carvão!', explicacaoSimples: 'No calor de um forno elétrico, o carbono toma o lugar do oxigênio da cal.', analogia: 'É como uma dança das cadeiras entre átomos.'},
  {id: 'cac2-agua', r: {cac2: 1, agua: 2}, p: {acetileno: 1, caoh2: 1}, tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'O carbureto borbulhou acetileno!', explicacaoSimples: 'A água ataca o carbureto e solta um gás que pega fogo com chama muito clara.', analogia: 'Os mineiros usavam isso como lanterna: pingava água na pedra e a chama acendia.'},
  {id: 'fe3c-sintese', r: {Fe: 3, C: 1}, p: {fe3c: 1}, exato: true, tempMin: C(800), tempMax: C(1200), tipoEnergia: 'endo',
    titulo: 'Cementita criada!', explicacaoSimples: 'O carbono se encaixou entre os átomos de ferro e formou um material duro, mas quebradiço.', analogia: 'É o "tempero" escondido do aço: um pouquinho deixa duro, demais faz quebrar.'},

  /* ---------- metais com cloro, flúor e enxofre ---------- */
  {id: 'nacl-sintese', r: {Na: 1, Cl: 1}, p: {nacl: 1}, tempMin: C(98), semEletrolise: true, ou: [{requerFaisca: true, semEletrolise: true}], tipoEnergia: 'exo', violencia: 2, naoFaca: true,
    titulo: 'Sal de cozinha criado!', explicacaoSimples: 'O sódio deu um elétron de presente para o cloro. Um metal que explode e um gás venenoso viraram o sal que tempera a comida!',
    analogia: 'É como dois amigos: um tem uma figurinha sobrando e o outro precisa dela. Depois da troca, ficam grudados.', dicaLeigo: 'Com um pouco de calor o sódio derrete e a reação dispara.'},
  {id: 'nacl-eletrolise', r: {nacl: 1}, p: {Na: 1, Cl: 1}, requerEletrolise: true, tempMin: C(801), tipoEnergia: 'endo', toxico: true,
    titulo: 'O sal se separou em sódio e cloro!', explicacaoSimples: 'Derretido, o sal conduz eletricidade, e ela devolve o elétron ao sódio. É assim que se fabrica sódio metálico.', analogia: 'É desfazer a troca de figurinhas.'},
  {id: 'kcl-sintese', r: {K: 1, Cl: 1}, p: {kcl: 1}, tempMin: C(63), ou: [{requerFaisca: true}], tipoEnergia: 'exo', violencia: 2, naoFaca: true,
    titulo: 'Cloreto de potássio criado!', explicacaoSimples: 'O potássio entrega seu elétron ao cloro num clarão lilás e forma cristais brancos.', analogia: 'É o "sal light" e também um dos adubos mais usados do mundo.'},
  {id: 'naf-sintese', r: {Na: 1, F: 1}, p: {naf: 1}, tipoEnergia: 'exo', violencia: 2, toxico: true, naoFaca: true,
    titulo: 'Fluoreto de sódio criado!', explicacaoSimples: 'O flúor nem espera a faísca: toma o elétron do sódio na hora.', analogia: 'É o flúor do creme dental, agora calminho depois da briga.'},
  {id: 'caf2-sintese', r: {Ca: 1, F: 2}, p: {caf2: 1}, tipoEnergia: 'exo', violencia: 2, naoFaca: true,
    titulo: 'Fluorita criada!', explicacaoSimples: 'O cálcio tem dois elétrons para doar, então precisa de dois flúors.', analogia: 'Na natureza, vira cristais roxos que brilham sob luz negra.'},
  {id: 'cacl2-sintese', r: {Ca: 1, Cl: 2}, p: {cacl2: 1}, tempMin: C(100), tipoEnergia: 'exo', violencia: 1,
    titulo: 'Cloreto de cálcio criado!', explicacaoSimples: 'O cálcio doa dois elétrons, um para cada cloro.', analogia: 'É o pó do pote antimofo do armário, que enche de água sozinho.'},
  {id: 'agcl-sintese', r: {Ag: 1, Cl: 1}, p: {agcl: 1}, tempMin: C(200), tipoEnergia: 'exo',
    titulo: 'Cloreto de prata criado!', explicacaoSimples: 'O cloro ataca a prata devagar e forma um pó branco que escurece com a luz.', analogia: 'É o segredo das fotos antigas de filme.'},
  {id: 'zncl2-sintese', r: {Zn: 1, Cl: 2}, p: {zncl2: 1}, tempMin: C(200), tipoEnergia: 'exo', violencia: 1,
    titulo: 'Cloreto de zinco criado!', explicacaoSimples: 'O zinco entrega dois elétrons, um para cada cloro, e vira um sal branco.', analogia: 'Está dentro das pilhas comuns.'},
  {id: 'fes2-sintese', r: {Fe: 1, S: 2}, p: {fes2: 1}, tempMin: C(300), tempMax: C(740), tipoEnergia: 'exo',
    titulo: 'Ouro de tolo criado!', explicacaoSimples: 'Ferro cinza e enxofre amarelo se juntam em cubinhos dourados.', analogia: 'Enganou muito garimpeiro: brilha como ouro, mas não vale quase nada.'},
  {id: 'pbs-sintese', r: {Pb: 1, S: 1}, p: {pbs: 1}, tempMin: C(327), tipoEnergia: 'exo',
    titulo: 'Galena criada!', explicacaoSimples: 'O chumbo derretido se junta ao enxofre e forma cubos cinzentos e brilhantes.', analogia: 'Os primeiros rádios usavam este cristal para pegar as estações.'},
  {id: 'xef2-sintese', r: {Xe: 1, F: 2}, p: {xef2: 1}, catalisador: 'UV', ou: [{tempMin: C(300)}], tipoEnergia: 'exo',
    titulo: 'Um gás nobre reagiu!', explicacaoSimples: 'Gases nobres não se juntam com ninguém... menos quando o flúor insiste muito! O xenônio é grande e deixa escapar um pouco dos seus elétrons.', analogia: 'É o amigo quietinho que só o colega mais insistente convence a brincar.'},

  /* ---------- metais queimando ---------- */
  {id: 'mgo-sintese', r: {Mg: 1, O: 1}, p: {mgo: 1}, tempMin: C(550), ou: [{requerFaisca: true}], tipoEnergia: 'exo', violencia: 2, naoFaca: true,
    titulo: 'Clarão branco do magnésio!', explicacaoSimples: 'O magnésio queima com uma luz tão forte que não se deve olhar direto. Sobra um pó branco.', analogia: 'É o branco brilhante dos fogos de artifício.'},
  {id: 'mg-co2', r: {Mg: 2, co2: 1}, p: {mgo: 2, C: 1}, tempMin: C(650), tipoEnergia: 'exo', violencia: 2, naoFaca: true,
    titulo: 'Fogo dentro do gás carbônico!', explicacaoSimples: 'O magnésio quer tanto o oxigênio que o arranca até do gás carbônico, e sobra carvão preto.', analogia: 'O CO₂ do extintor apaga quase todo fogo, menos o do magnésio!'},
  {id: 'cao-sintese', r: {Ca: 1, O: 1}, p: {cao: 1}, tempMin: C(300), tipoEnergia: 'exo', violencia: 1,
    titulo: 'Cal virgem criada!', explicacaoSimples: 'O cálcio queima com chama avermelhada e vira um pó branco.', analogia: 'É a cal usada em obras há milhares de anos.'},
  {id: 'na2o-sintese', r: {Na: 2, O: 1}, p: {na2o: 1}, tempMin: C(120), tipoEnergia: 'exo', violencia: 1,
    titulo: 'O sódio queimou!', explicacaoSimples: 'O sódio pega fogo com chama amarela e vira um pó claro. Por isso ele é guardado dentro de óleo, longe do ar.', analogia: 'É o mesmo amarelo das luzes de poste.'},
  {id: 'al2o3-sintese', r: {Al: 2, O: 3}, p: {al2o3: 1}, requerFaisca: true, semEletrolise: true, ou: [{tempMin: C(660), semEletrolise: true}], tipoEnergia: 'exo', violencia: 2,
    titulo: 'Alumina criada!', explicacaoSimples: 'Em pó, o alumínio queima com clarão branco e vira alumina, duríssima.', analogia: 'Com uma pitada de cromo, isso seria um rubi. Com ferro e titânio, uma safira!'},
  {id: 'al2o3-eletrolise', r: {al2o3: 1}, p: {Al: 2, O: 3}, requerEletrolise: true, tempMin: C(960), tipoEnergia: 'endo',
    titulo: 'Alumínio fabricado!', explicacaoSimples: 'Com muito calor e muita eletricidade, o oxigênio larga o alumínio, que escorre líquido no fundo.', analogia: 'Reciclar uma latinha gasta só 5% dessa energia. Por isso vale tanto a pena!'},
  {id: 'fe3o4-sintese', r: {Fe: 3, O: 4}, p: {fe3o4: 1}, tempMin: C(570), tipoEnergia: 'exo',
    titulo: 'Magnetita criada (um ímã natural)!', explicacaoSimples: 'Bem quente, o ferro reage depressa com o oxigênio e cria uma casca preta e magnética.', analogia: 'É a pedra das primeiras bússolas, e a casquinha preta do ferro recém-forjado.'},
  {id: 'fe3o4-ferrugem', r: {fe2o3: 4, Fe: 1}, p: {fe3o4: 3}, tempMin: C(570), tipoEnergia: 'endo',
    titulo: 'Ferrugem virou magnetita!', explicacaoSimples: 'Muito quente, a ferrugem divide o oxigênio com o ferro que sobrou e os dois viram um pó preto e magnético.', analogia: 'É a casquinha preta que protege as panelas de ferro.'},
  {id: 'fe3o4-sobras', r: {fe2o3: 1, Fe: 1, O: 1}, p: {fe3o4: 1}, tempMin: C(570), prio: 1, tipoEnergia: 'exo',
    titulo: 'Magnetita criada (um ímã natural)!', explicacaoSimples: 'A ferrugem, o ferro e o oxigênio que sobraram se juntaram num mineral preto que o ímã puxa.', analogia: 'É a pedra das primeiras bússolas.'},
  {id: 'fe2o3-sintese', r: {Fe: 2, O: 3}, p: {fe2o3: 1}, tempMin: C(250), tipoEnergia: 'exo',
    titulo: 'O ferro enferrujou!', explicacaoSimples: 'O oxigênio se agarra ao ferro e vira um pó avermelhado. Aqui o calor acelera o que na chuva levaria meses.', analogia: 'É a ferrugem do portão, e também a cor do planeta Marte.'},
  {id: 'cuo-sintese', r: {Cu: 1, O: 1}, p: {cuo: 1}, tempMin: C(300), tempMax: C(1020), tipoEnergia: 'exo',
    titulo: 'O cobre ficou preto!', explicacaoSimples: 'Quente, o cobre brilhante se cobre de uma casca preta: o cobre juntou-se ao oxigênio.', analogia: 'É o escurecido das panelas de cobre no fogão.'},
  {id: 'cu2o-sintese', r: {Cu: 2, O: 1}, p: {cu2o: 1}, tempMin: C(1025), tipoEnergia: 'exo',
    titulo: 'Cobre vermelho-rubi!', explicacaoSimples: 'Muito quente, o cobre segura só metade do oxigênio e vira um cristal vermelho.', analogia: 'É a tinta do fundo dos navios, que espanta cracas e algas.'},
  {id: 'cu2o-mistura', r: {cuo: 1, Cu: 1}, p: {cu2o: 1}, tempMin: C(1025), tipoEnergia: 'endo',
    titulo: 'O preto virou vermelho!', explicacaoSimples: 'Muito quente, o óxido preto divide seu oxigênio com o cobre puro e os dois ficam vermelhos.', analogia: 'É dividir o lanche com quem não trouxe: cada um fica com metade.'},
  {id: 'zno-sintese', r: {Zn: 1, O: 1}, p: {zno: 1}, tempMin: C(500), tipoEnergia: 'exo', violencia: 1,
    titulo: 'Óxido de zinco criado!', explicacaoSimples: 'O zinco queima com chama verde-azulada e solta flocos brancos.', analogia: 'É a pomada branca contra assaduras e o protetor solar do nariz.'},
  {id: 'tio2-sintese', r: {Ti: 1, O: 2}, p: {tio2: 1}, tempMin: C(1200), tipoEnergia: 'exo', violencia: 1,
    titulo: 'O branco mais branco!', explicacaoSimples: 'O titânio queima e vira o pigmento branco mais usado no mundo.', analogia: 'Está na tinta da parede, no papel e na pasta de dente.'},
  {id: 'sio2-sintese', r: {Si: 1, O: 2}, p: {sio2: 1}, tempMin: C(900), tipoEnergia: 'exo',
    titulo: 'Quartzo criado!', explicacaoSimples: 'Cada silício se prende a quatro oxigênios numa rede gigante: é a areia da praia.', analogia: 'Derreta e esfrie rápido: você tem vidro.'},

  /* ---------- fabricando metais ---------- */
  {id: 'termita', r: {fe2o3: 1, Al: 2}, p: {Fe: 2, al2o3: 1}, requerFaisca: true, ou: [{tempMin: C(930)}], tipoEnergia: 'exo', violencia: 3, naoFaca: true,
    titulo: 'Ferrugem virou ferro derretido!', explicacaoSimples: 'O alumínio quer o oxigênio muito mais que o ferro, e o arranca com tanta força que tudo chega a mais de 2.000 °C.', analogia: 'É assim que se soldam os trilhos do trem.'},
  {id: 'altoforno', r: {fe2o3: 1, co: 3}, p: {Fe: 2, co2: 3}, tempMin: C(900), tipoEnergia: 'exo',
    titulo: 'Ferro tirado da pedra!', explicacaoSimples: 'O monóxido de carbono rouba o oxigênio do minério, e sobra ferro puro.', analogia: 'É o alto-forno de uma siderúrgica dentro de um tubo.'},
  {id: 'ferro-carvao', r: {fe2o3: 2, C: 3}, p: {Fe: 4, co2: 3}, tempMin: C(1000), tipoEnergia: 'endo',
    titulo: 'Minério + carvão = ferro!', explicacaoSimples: 'O carvão toma o oxigênio do minério e deixa o ferro livre.', analogia: 'Foi assim que começou a Idade do Ferro, há mais de 3 mil anos.'},
  {id: 'cuo-h2', r: {cuo: 1, H: 2}, p: {Cu: 1, agua: 1}, tempMin: C(250), tipoEnergia: 'exo',
    titulo: 'O cobre voltou a brilhar!', explicacaoSimples: 'O hidrogênio leva embora o oxigênio e vira água. O pó preto volta a ser cobre avermelhado.', analogia: 'É como limpar a moeda escura até ela brilhar de novo.'},
  {id: 'zno-carvao', r: {zno: 1, C: 1}, p: {Zn: 1, co: 1}, tempMin: C(950), tipoEnergia: 'endo', toxico: true,
    titulo: 'Zinco metálico criado!', explicacaoSimples: 'O carbono puxa o oxigênio do pó branco e liberta o metal.', analogia: 'O zinco protege pregos e telhas contra a ferrugem.'},

  /* ---------- metais com água e ácidos ---------- */
  {id: 'na-agua', r: {Na: 1, agua: 1}, p: {naoh: 1, H: 1}, tempMin: 273.15, tipoEnergia: 'exo', violencia: 3, naoFaca: true,
    titulo: 'Sódio na água: explosão!', explicacaoSimples: 'O sódio corre pela água, derrete e solta hidrogênio, que pega fogo. No fim, a água vira soda cáustica.', analogia: 'É como jogar uma bombinha na poça. Por isso o sódio mora dentro de um pote de óleo.'},
  {id: 'k-agua', r: {K: 1, agua: 1}, p: {koh: 1, H: 1}, tempMin: 273.15, tipoEnergia: 'exo', violencia: 3, naoFaca: true,
    titulo: 'Potássio na água: fogo lilás!', explicacaoSimples: 'O potássio é ainda mais apressado que o sódio: pega fogo no instante em que toca a água.', analogia: 'Quanto mais para baixo na primeira coluna da tabela, mais bravo é o metal.'},
  {id: 'ca-agua', r: {Ca: 1, agua: 2}, p: {caoh2: 1, H: 2}, tempMin: 273.15, tipoEnergia: 'exo', violencia: 1,
    titulo: 'O cálcio borbulhou!', explicacaoSimples: 'O cálcio solta bolhas de hidrogênio e deixa a água branca como leite.', analogia: 'Parece um comprimido efervescente.'},
  {id: 'mg-agua', r: {Mg: 1, agua: 2}, p: {mgoh2: 1, H: 2}, tempMin: C(90), tipoEnergia: 'exo',
    titulo: 'Leite de magnésia criado!', explicacaoSimples: 'Só em água quente o magnésio reage, soltando bolhas e formando um líquido branco.', analogia: 'É o remédio de farmácia para azia.'},
  {id: 'zn-hcl', r: {Zn: 1, hcl: 2}, p: {zncl2: 1, H: 2}, tipoEnergia: 'exo', violencia: 1,
    titulo: 'O ácido atacou o zinco!', explicacaoSimples: 'O zinco troca de lugar com o hidrogênio do ácido, que escapa em bolhas.', analogia: 'É o jeito clássico de fazer hidrogênio na escola.'},
  {id: 'ag-hno3', r: {Ag: 1, hno3: 2}, p: {agno3: 1, no2: 1, agua: 1}, tipoEnergia: 'exo', toxico: true, naoFaca: true,
    titulo: 'A prata se dissolveu!', explicacaoSimples: 'Quase nada ataca a prata, mas o ácido nítrico consegue, soltando um gás marrom.', analogia: 'Os ourives usavam isso para separar prata de ouro: o ouro nem se mexe.'},

  /* ---------- ácido + base ---------- */
  {id: 'neutro-nacl', r: {hcl: 1, naoh: 1}, p: {nacl: 1, agua: 1}, tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'Ácido + base = água salgada!', explicacaoSimples: 'Dois produtos que queimariam a pele se anularam: sobraram só água e sal de cozinha.', analogia: 'É como somar +1 e −1: um cancela o outro.'},
  {id: 'neutro-kcl', r: {hcl: 1, koh: 1}, p: {kcl: 1, agua: 1}, tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'Neutralizou!', explicacaoSimples: 'O ácido e a base se anularam e formaram água com cloreto de potássio.', analogia: 'É o que o remédio para azia faz com o ácido do estômago.'},
  {id: 'neutro-cacl2', r: {hcl: 2, caoh2: 1}, p: {cacl2: 1, agua: 2}, tipoEnergia: 'exo', violencia: 1,
    titulo: 'Neutralizou!', explicacaoSimples: 'A cal tem força para anular dois ácidos de uma vez. Sobra água com um sal.', analogia: 'Agricultores jogam cal na terra azeda pelo mesmo motivo.'},
  {id: 'neutro-kno3', r: {hno3: 1, koh: 1}, p: {kno3: 1, agua: 1}, tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'Salitre criado!', explicacaoSimples: 'O ácido nítrico e a potassa se anularam e formaram um adubo: o salitre.', analogia: 'Dois produtos perigosos viraram comida de planta.'},
  {id: 'neutro-nano3', r: {hno3: 1, naoh: 1}, p: {nano3: 1, agua: 1}, tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'Neutralizou!', explicacaoSimples: 'O ácido e a base se anularam: sobrou água com nitrato de sódio.', analogia: 'É como misturar água quente e fria até ficar morna.'},
  {id: 'neutro-naf', r: {hf: 1, naoh: 1}, p: {naf: 1, agua: 1}, tipoEnergia: 'exo', violencia: 1, toxico: true, naoFaca: true,
    titulo: 'Neutralizou!', explicacaoSimples: 'O ácido que corrói vidro foi domado pela base e virou o flúor do creme dental.', analogia: 'De vilão a protetor dos dentes.'},
  {id: 'neutro-caf2', r: {hf: 2, caoh2: 1}, p: {caf2: 1, agua: 2}, tipoEnergia: 'exo', violencia: 1, toxico: true, naoFaca: true,
    titulo: 'Surgiu um sólido branco!', explicacaoSimples: 'A cal prende o flúor do ácido em um cristal que não se dissolve.', analogia: 'É assim que as fábricas limpam esse ácido da água.'},
  {id: 'neutro-caso4', r: {h2so4: 1, caoh2: 1}, p: {caso4: 1, agua: 2}, tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'Gesso criado!', explicacaoSimples: 'O ácido sulfúrico e a cal se anularam e formaram gesso.', analogia: 'É parente do gesso de braço quebrado e das paredes.'},
  {id: 'neutro-acetato', r: {acetico: 1, naoh: 1}, p: {acetato: 1, agua: 1}, tipoEnergia: 'exo',
    titulo: 'Vinagre neutralizado!', explicacaoSimples: 'O azedo do vinagre sumiu: sobrou água com acetato de sódio.', analogia: 'É o sal das bolsinhas térmicas que esquentam quando você clica.'},
  {id: 'cuso4-sintese', r: {h2so4: 1, cuo: 1}, p: {cuso4: 1, agua: 1}, requerAgitador: true, tipoEnergia: 'exo', naoFaca: true,
    titulo: 'Azul-piscina do cobre!', explicacaoSimples: 'O pó preto some no ácido e a água fica azul intensa: é o sulfato de cobre.', analogia: 'Agricultores usam esse azul para proteger as uvas de fungos.'},
  {id: 'cuso4-quebra', r: {cuso4: 1}, p: {cuo: 1, so3: 1}, tempMin: C(650), tipoEnergia: 'endo', toxico: true,
    titulo: 'O sulfato de cobre se desfez', explicacaoSimples: 'Com muito calor ele solta um gás e deixa um pó preto.', analogia: 'Como um bolo esquecido no forno.'},

  /* ---------- bicarbonato, cal e calcário ---------- */
  {id: 'vulcao', r: {nahco3: 1, acetico: 1}, p: {acetato: 1, agua: 1, co2: 1}, tipoEnergia: 'endo', violencia: 1,
    titulo: 'Vulcão de espuma!', explicacaoSimples: 'O vinagre desmonta o bicarbonato, que solta gás carbônico. São as bolhas do gás que empurram tudo para cima.', analogia: 'É o mesmo gás que faz o refrigerante espirrar quando você chacoalha.'},
  {id: 'bicarbonato-hcl', r: {nahco3: 1, hcl: 1}, p: {nacl: 1, agua: 1, co2: 1}, tipoEnergia: 'endo', violencia: 1,
    titulo: 'Efervesceu!', explicacaoSimples: 'O bicarbonato anula o ácido e solta bolhas de gás carbônico. Sobra água com sal.', analogia: 'É o antiácido no seu estômago. Daí vem o arroto!'},
  {id: 'barrilha-hcl', r: {na2co3: 1, hcl: 2}, p: {nacl: 2, agua: 1, co2: 1}, tipoEnergia: 'exo', violencia: 1,
    titulo: 'Efervesceu!', explicacaoSimples: 'A barrilha anula o ácido e solta gás carbônico.', analogia: 'Piscineiros usam barrilha para tirar a acidez da água.'},
  {id: 'bicarbonato-calor', r: {nahco3: 2}, p: {na2co3: 1, agua: 1, co2: 1}, tempMin: C(100), tipoEnergia: 'endo',
    titulo: 'O bicarbonato soltou gás!', explicacaoSimples: 'No calor do forno ele se desfaz e solta gás carbônico.', analogia: 'São essas bolhinhas que deixam o bolo fofo!'},
  {id: 'calcinacao', r: {caco3: 1}, p: {cao: 1, co2: 1}, tempMin: C(900), tipoEnergia: 'endo',
    titulo: 'Calcário virou cal!', explicacaoSimples: 'O calor expulsa o gás carbônico que estava preso na pedra. Sobra a cal virgem.', analogia: 'É como assar a pedra até ela "suspirar" todo o gás.'},
  {id: 'cal-agua', r: {cao: 1, agua: 1}, p: {caoh2: 1}, tempMin: 273.15, tempMax: C(400), tipoEnergia: 'exo', violencia: 1, naoFaca: true,
    titulo: 'A cal esquentou sozinha!', explicacaoSimples: 'A cal virgem tem muita sede: agarra a água e solta tanto calor que chega a ferver.', analogia: 'Existem latas de comida que esquentam sozinhas usando essa reação.'},
  {id: 'caoh2-calor', r: {caoh2: 1}, p: {cao: 1, agua: 1}, tempMin: C(512), tipoEnergia: 'endo',
    titulo: 'A cal perdeu a água', explicacaoSimples: 'O calor arranca a água que a cal tinha bebido.', analogia: 'Como secar uma esponja no forno.'},
  {id: 'cal-co2', r: {caoh2: 1, co2: 1}, p: {caco3: 1, agua: 1}, requerAgitador: true, tempMin: 273.15, tempMax: C(400), tipoEnergia: 'exo',
    titulo: 'A cal voltou a ser pedra!', explicacaoSimples: 'A cal puxa o gás carbônico e endurece como calcário. O ciclo fechou!', analogia: 'É assim que a argamassa da parede fica dura com o tempo. E se você soprar na água de cal, ela fica branca!'},
  {id: 'calcario-hcl', r: {caco3: 1, hcl: 2}, p: {cacl2: 1, agua: 1, co2: 1}, tipoEnergia: 'exo', violencia: 1,
    titulo: 'A pedra borbulhou!', explicacaoSimples: 'O ácido dissolve o calcário e solta bolhas de gás carbônico.', analogia: 'Faça com casca de ovo no vinagre: ela some e o ovo fica de borracha!'},
  {id: 'mgoh2-calor', r: {mgoh2: 1}, p: {mgo: 1, agua: 1}, tempMin: C(350), tipoEnergia: 'endo',
    titulo: 'A água foi embora', explicacaoSimples: 'O calor tira a água e deixa magnésia seca.', analogia: 'Por isso ele é usado em plásticos que não pegam fogo: a água que sai apaga a chama.'},
  {id: 'co2-naoh', r: {co2: 1, naoh: 2}, p: {na2co3: 1, agua: 1}, tipoEnergia: 'exo',
    titulo: 'A soda prendeu o gás carbônico!', explicacaoSimples: 'A soda cáustica captura o gás carbônico e o prende dentro de um sal.', analogia: 'Astronautas e submarinos usam esse truque para limpar o ar que respiram.'},
  {id: 'co2-naoh-bicarbonato', r: {co2: 1, naoh: 1}, p: {nahco3: 1}, exato: true, prio: 1, tipoEnergia: 'exo',
    titulo: 'Bicarbonato criado!', explicacaoSimples: 'Com a mesma quantidade de cada um, o gás carbônico fica preso como bicarbonato.', analogia: 'É o fermento do bolo nascendo.'},
  {id: 'h2co3-sintese', r: {co2: 1, agua: 1}, p: {h2co3: 1}, pressaoMin: 2, pressaoMax: 20000, tempMin: 273.15, tempMax: 313, tipoEnergia: 'exo',
    titulo: 'Água com gás!', explicacaoSimples: 'Apertado, o gás carbônico entra na água e a deixa levemente azeda.', analogia: 'É a garrafa de refrigerante fechada. Abriu, a pressão cai e o gás foge!'},
  {id: 'h2co3-quebra', r: {h2co3: 1}, p: {co2: 1, agua: 1}, tempMin: 320, tipoEnergia: 'endo',
    titulo: 'O gás escapou!', explicacaoSimples: 'Morna, a água não consegue segurar o gás carbônico, que foge em bolhas.', analogia: 'Por isso refrigerante quente faz tanta espuma.'},

  /* ---------- precipitados ---------- */
  {id: 'ppt-nacl', r: {agno3: 1, nacl: 1}, p: {agcl: 1, nano3: 1}, requerLiquido: 'agua', tipoEnergia: 'exo',
    titulo: 'Surgiu um sólido branco!', explicacaoSimples: 'A prata e o cloro se encontram na água e se agarram tão forte que viram um sólido que não se dissolve.', analogia: 'É como encontrar seu par no meio da festa: eles se juntam e saem da pista.'},
  {id: 'ppt-kcl', r: {agno3: 1, kcl: 1}, p: {agcl: 1, kno3: 1}, requerLiquido: 'agua', tipoEnergia: 'exo',
    titulo: 'Surgiu um sólido branco!', explicacaoSimples: 'A prata trocou de par: largou o nitrato e grudou no cloro, formando um pó que desce.', analogia: 'Dois casais que trocam de par na dança.'},
  {id: 'ppt-hcl', r: {agno3: 1, hcl: 1}, p: {agcl: 1, hno3: 1}, requerLiquido: 'agua', tipoEnergia: 'exo',
    titulo: 'Surgiu um sólido branco!', explicacaoSimples: 'A prata encontra o cloro do ácido e os dois afundam juntos.', analogia: 'É um detetive de cloro: se a água ficar branca, tem cloro ali.'},

  /* ---------- amônia e companhia ---------- */
  {id: 'fumaca', r: {nh3: 1, hcl: 1}, p: {nh4cl: 1}, tempMax: C(330), tipoEnergia: 'exo', violencia: 1, toxico: true,
    titulo: 'Fumaça branca do nada!', explicacaoSimples: 'Dois gases invisíveis se encontram e viram um pozinho sólido, que flutua como fumaça.', analogia: 'Parece mágica: é um truque clássico de shows de ciência.'},
  {id: 'nh4cl-quebra', r: {nh4cl: 1}, p: {nh3: 1, hcl: 1}, tempMin: C(338), tipoEnergia: 'endo', toxico: true,
    titulo: 'O pó virou dois gases', explicacaoSimples: 'Com calor, o pó branco se separa de novo nos dois gases que o formaram.', analogia: 'Se esfriar, eles se reencontram e o pó reaparece.'},
  {id: 'ureia-sintese', r: {nh3: 2, co2: 1}, p: {ureia: 1, agua: 1}, pressaoMin: 140, tempMin: C(170), tempMax: C(250), tipoEnergia: 'exo',
    titulo: 'Ureia criada!', explicacaoSimples: 'Espremidos e quentes, a amônia e o gás carbônico viram o adubo mais usado do planeta.', analogia: 'É a mesma substância que o seu corpo joga fora no xixi.'},

  /* ---------- água sanitária (lição de segurança) ---------- */
  {id: 'salmoura', r: {nacl: 1, agua: 1}, p: {naoh: 1, H: 1, Cl: 1}, requerEletrolise: true, requerLiquido: 'agua', prio: 2, bloqueia: ['agua-eletrolise'], tipoEnergia: 'endo', toxico: true, naoFaca: true,
    titulo: 'Água salgada virou três produtos!', explicacaoSimples: 'A eletricidade transforma água com sal em soda cáustica, hidrogênio e cloro.', analogia: 'Uma fábrica inteira de produtos de limpeza começa com sal e tomada.'},
  {id: 'agua-sanitaria', r: {naoh: 2, Cl: 2}, p: {naclo: 1, nacl: 1, agua: 1}, requerAgitador: true, tipoEnergia: 'exo', toxico: true, naoFaca: true,
    titulo: 'Água sanitária criada!', explicacaoSimples: 'O cloro borbulhando na soda cáustica vira hipoclorito, que mata germes e clareia roupas.', analogia: 'É a garrafa de água sanitária da sua lavanderia.'},
  {id: 'sanitaria-acido', r: {naclo: 1, hcl: 2}, p: {nacl: 1, Cl: 2, agua: 1}, tipoEnergia: 'exo', violencia: 2, toxico: true, naoFaca: true,
    titulo: 'PERIGO: saiu gás cloro!', explicacaoSimples: 'Água sanitária com ácido solta cloro, um gás verde que machuca os pulmões.', analogia: 'É por isso que NUNCA se misturam produtos de limpeza. Aqui é seguro porque é um simulador!'},

  /* ---------- mais carbono ---------- */
  {id: 'ccl4-sintese', r: {ch4: 1, Cl: 8}, p: {ccl4: 1, hcl: 4}, catalisador: 'UV', tipoEnergia: 'exo', violencia: 1, toxico: true, naoFaca: true,
    titulo: 'O cloro expulsou os hidrogênios!', explicacaoSimples: 'Com a luz, o cloro toma o lugar de cada hidrogênio do metano, um por um.', analogia: 'É uma dança das cadeiras em que o cloro sempre ganha.'},
  {id: 'sabatier', r: {co2: 1, H: 8}, p: {ch4: 1, agua: 2}, catalisador: 'Ni', tempMin: C(300), tempMax: C(550), tipoEnergia: 'exo',
    titulo: 'Gás carbônico virou combustível e água!', explicacaoSimples: 'Com níquel, o ar que expiramos vira metano e água de novo.', analogia: 'A Estação Espacial faz isso para reaproveitar a água dos astronautas!'},
  {id: 'reforma', r: {ch4: 1, agua: 1}, p: {co: 1, H: 6}, catalisador: 'Ni', tempMin: C(800), tipoEnergia: 'endo', toxico: true,
    titulo: 'Hidrogênio tirado do gás natural!', explicacaoSimples: 'Vapor muito quente arranca o hidrogênio do metano.', analogia: 'Quase todo o hidrogênio industrial do mundo é feito assim.'},
  {id: 'etano-hidrogenacao', r: {etileno: 1, H: 2}, p: {etano: 1}, catalisador: 'Ni', tempMin: C(150), tipoEnergia: 'exo',
    titulo: 'O hidrogênio entrou na molécula!', explicacaoSimples: 'A ligação dupla se abre e cada carbono ganha mais um hidrogênio.', analogia: 'É assim que óleo líquido vira margarina.'},
  {id: 'benzeno-trio', r: {acetileno: 3}, p: {benzeno: 1}, catalisador: 'Fe', tempMin: C(600), tempMax: C(900), tipoEnergia: 'exo', toxico: true,
    titulo: 'Três gases deram as mãos em roda!', explicacaoSimples: 'Sobre o ferro quente, três moléculas de acetileno se ligam e fecham um anel: o benzeno.', analogia: 'É uma ciranda de seis carbonos. Foi feita assim pela primeira vez em 1866.'},
  {id: 'fotossintese', r: {co2: 6, agua: 6}, p: {glicose: 1, O: 12}, catalisador: 'UV', requerAgitador: true, tempMin: 278, tempMax: 318, didatica: true, tipoEnergia: 'endo',
    titulo: 'Fotossíntese: luz virou açúcar!', explicacaoSimples: 'Gás carbônico, água e luz viraram açúcar e oxigênio. Na vida real só as plantas conseguem, usando a clorofila.', analogia: 'Cada folha é uma cozinha movida a Sol.'},
  {id: 'carameliza-sacarose', r: {sacarose: 1}, p: {C: 12, agua: 11}, tempMin: C(250), tipoEnergia: 'endo',
    titulo: 'O açúcar virou carvão!', explicacaoSimples: 'O calor expulsa toda a água de dentro do açúcar e sobra só carbono preto.', analogia: 'É o caramelo que passou do ponto na panela.'},
  {id: 'carameliza-glicose', r: {glicose: 1}, p: {C: 6, agua: 6}, tempMin: C(250), tipoEnergia: 'endo',
    titulo: 'A glicose virou carvão!', explicacaoSimples: 'O calor expulsa a água e deixa apenas o carbono.', analogia: 'É a torrada queimada: o preto é carvão!'}
  ];

  /* ---------- combustíveis: [id, átomos de O, CO₂, água, autoignição °C, título, explicação, analogia] ---------- */
  [
    ['ch4', 4, 1, 2, 580, 'O gás natural queimou!', 'O metano se juntou ao oxigênio e virou gás carbônico e água, soltando calor.', 'É a chama azul do fogão com gás encanado.'],
    ['etano', 7, 2, 3, 472, 'O etano queimou!', 'Os carbonos viraram gás carbônico e os hidrogênios viraram água.', 'Toda queima de combustível faz essa troca: fumaça invisível e vapor.'],
    ['propano', 10, 3, 4, 470, 'O gás de cozinha queimou!', 'O propano do botijão virou gás carbônico, água e muito calor.', 'É o fogão da sua casa. Repare como a tampa da panela fica molhada.'],
    ['butano', 13, 4, 5, 405, 'O gás do isqueiro queimou!', 'O butano pegou fogo com a faísca e virou gás carbônico e água.', 'É exatamente o que acontece dentro de um isqueiro.'],
    ['etileno', 6, 2, 2, 490, 'O etileno queimou!', 'O gás que amadurece as frutas também é combustível.', 'A banana solta esse gás, mas tão pouquinho que não pega fogo!'],
    ['acetileno', 5, 2, 1, 305, 'Chama de maçarico!', 'O acetileno queima com a chama mais quente dos gases comuns: mais de 3.000 °C.', 'É o maçarico que corta aço como manteiga.'],
    ['benzeno', 15, 6, 3, 498, 'O benzeno queimou!', 'Com tanto carbono, ele precisa de muito oxigênio para queimar por inteiro.', 'Quando falta ar, sobra fuligem preta, como na fumaça de pneu.'],
    ['metanol', 3, 1, 2, 464, 'O metanol queimou!', 'Queima com uma chama quase invisível, e por isso é perigoso.', 'É combustível de carros de corrida.'],
    ['etanol', 6, 2, 3, 363, 'O álcool queimou!', 'O álcool virou gás carbônico, água e calor.', 'É o que move os carros flex e o que faz a sobremesa flambar.'],
    ['acetona', 8, 3, 3, 465, 'A acetona queimou!', 'O vapor da acetona pega fogo com muita facilidade.', 'Por isso ninguém usa removedor de esmalte perto do fogão.'],
    ['glicose', 12, 6, 6, 400, 'O açúcar queimou!', 'A glicose se juntou ao oxigênio e soltou energia, gás carbônico e água.', 'Seu corpo faz isso o tempo todo, devagar e sem fogo: é a respiração!']
  ].forEach(([id, o, co2, agua, t, titulo, ex, an]) => R.push({id: 'queima-' + id, r: {[id]: 1, O: o}, p: {co2, agua}, requerFaisca: true, ou: [{tempMin: C(t)}], prio: 1,
    tipoEnergia: 'exo', violencia: id === 'glicose' ? 1 : 2, naoFaca: true, titulo, explicacaoSimples: ex, analogia: an}));
  R.push({id: 'queima-h2s', r: {h2s: 1, O: 3}, p: {so2: 1, agua: 1}, requerFaisca: true, ou: [{tempMin: C(260)}], prio: 1, tipoEnergia: 'exo', violencia: 1, toxico: true, naoFaca: true,
    titulo: 'O gás fedorento queimou!', explicacaoSimples: 'O cheiro de ovo podre virou cheiro de fósforo riscado e um pouco de água.', analogia: 'As refinarias queimam esse gás para ele não fazer mal.'});

  /* =====================================================================
     EXPERIMENTOS GUIADOS
     passo: tubo (0 a 3), txt, cmd [ação, ...valores] e ok (o que precisa acontecer):
       col {chave:n} colocado · temp [mín,máx] K · pressao [mín,máx] · cat · eletrodos · agitador
       formou id · estado [id, estado] · plasma · misturou
     ===================================================================== */
  L.NIVEIS = {iniciante: {nome: 'Iniciante', cor: '#63e6be'}, intermediario: {nome: 'Intermediário', cor: '#ffb547'}, extremo: {nome: 'Extremo', cor: '#ff6b6b'}};
  L.EXPERIMENTOS = [
  /* ---------- iniciante ---------- */
  {id: 'agua', nivel: 'iniciante', nome: 'Fazer água do zero', resumo: 'Dois gases invisíveis e uma faísca', alvo: 'agua', passos: [
    {txt: 'Coloque 4 hidrogênios no tubo. É um gás invisível e muito leve.', cmd: ['adicionar', 'H', 4], ok: {col: {H: 4}}},
    {txt: 'Agora coloque 2 oxigênios. Para cada oxigênio são dois hidrogênios: H₂O!', cmd: ['adicionar', 'O', 2], ok: {col: {O: 2}}},
    {txt: 'Os gases estão misturados, mas nada acontece: falta o empurrão. Clique em Faísca!', cmd: ['faisca'], ok: {formou: 'agua'}}]},
  {id: 'sal', nivel: 'iniciante', nome: 'Fazer sal de cozinha', resumo: 'Um metal que explode + um gás venenoso = tempero', alvo: 'nacl', passos: [
    {txt: 'Coloque 2 sódios, um metal tão mole que se corta com faca.', cmd: ['adicionar', 'Na', 2], ok: {col: {Na: 2}}},
    {txt: 'Coloque 2 cloros, um gás verde e venenoso.', cmd: ['adicionar', 'Cl', 2], ok: {col: {Cl: 2}}},
    {txt: 'Aqueça com o Bico de Bunsen até uns 120 °C: o sódio derrete e a reação dispara.', cmd: ['temperatura', C(120)], ok: {formou: 'nacl'}}]},
  {id: 'vulcao', nivel: 'iniciante', nome: 'Vulcão de bicarbonato e vinagre', resumo: 'Espuma que sobe sozinha (esta dá para fazer em casa!)', alvo: 'co2', passos: [
    {txt: 'Coloque 3 porções de bicarbonato de sódio, o pozinho do bolo.', cmd: ['adicionar', 'nahco3', 3], ok: {col: {nahco3: 3}}},
    {txt: 'Despeje 3 porções de vinagre (ácido acético) e veja a espuma subir!', cmd: ['adicionar', 'acetico', 3], ok: {formou: 'co2'}}]},
  {id: 'estados', nivel: 'iniciante', nome: 'Gelo, água e vapor', resumo: 'A mesma água de três jeitos (e fervendo sem fogo!)', alvo: 'agua', passos: [
    {txt: 'Coloque 5 porções de água no tubo.', cmd: ['adicionar', 'agua', 5], ok: {col: {agua: 5}}},
    {txt: 'Use o Nitrogênio líquido para congelar tudo num instante.', cmd: ['temperatura', 77], ok: {estado: ['agua', 'solido']}},
    {txt: 'Volte para a temperatura Ambiente e veja o gelo derreter.', cmd: ['temperatura', 298.15], ok: {estado: ['agua', 'liquido']}},
    {txt: 'Clique em Fervura: a água vira vapor.', cmd: ['temperatura', 373.15], ok: {estado: ['agua', 'gas']}},
    {txt: 'Esfrie de novo para Ambiente: o vapor volta a ser água.', cmd: ['temperatura', 298.15], ok: {estado: ['agua', 'liquido']}},
    {txt: 'Agora a surpresa: sem aquecer, ligue o Espaço (vácuo). A água ferve fria!', cmd: ['pressao', .001], ok: {estado: ['agua', 'gas']}}]},
  {id: 'neon', nivel: 'iniciante', nome: 'Acender um neon', resumo: 'O gás preguiçoso que adora eletricidade', alvo: 'Ne', passos: [
    {txt: 'Coloque 3 neônios. É um gás nobre: não se junta com ninguém.', cmd: ['adicionar', 'Ne', 3], ok: {col: {Ne: 3}}},
    {txt: 'Ligue os eletrodos (Eletrólise) e veja o gás brilhar como um letreiro!', cmd: ['eletrodos', true], ok: {plasma: true}}]},

  /* ---------- intermediário ---------- */
  {id: 'eletrolise', nivel: 'intermediario', nome: 'Quebrar a água em dois gases', resumo: 'Desmonte a água com eletricidade e monte de novo', alvo: 'agua', passos: [
    {txt: 'Coloque 4 porções de água.', cmd: ['adicionar', 'agua', 4], ok: {col: {agua: 4}}},
    {txt: 'Ligue os eletrodos: a eletricidade separa a água em hidrogênio e oxigênio.', cmd: ['eletrodos', true], ok: {formou: 'H'}},
    {txt: 'Desligue os eletrodos. Repare: sobrou o dobro de hidrogênio!', cmd: ['eletrodos', false], ok: {eletrodos: false}},
    {txt: 'Dê uma Faísca e os gases voltam a ser água.', cmd: ['faisca'], ok: {formou: 'agua'}}]},
  {id: 'neutralizar', nivel: 'intermediario', nome: 'Neutralizar ácido com base', resumo: 'Dois produtos perigosos viram água com sal', alvo: 'nacl', passos: [
    {tubo: 0, txt: 'No Tubo 1, coloque 3 porções de água.', cmd: ['adicionar', 'agua', 3], ok: {col: {agua: 3}}},
    {tubo: 0, txt: 'Ainda no Tubo 1, coloque 3 porções de ácido clorídrico: ele se dissolve na água.', cmd: ['adicionar', 'hcl', 3], ok: {col: {hcl: 3}}},
    {tubo: 1, txt: 'No Tubo 2, coloque 3 porções de soda cáustica, que é uma base.', cmd: ['adicionar', 'naoh', 3], ok: {col: {naoh: 3}}},
    {tubo: 1, txt: 'Despeje o Tubo 1 no Tubo 2: um anula o outro!', cmd: ['transferir', 0, 1], ok: {formou: 'nacl'}}]},
  {id: 'cal', nivel: 'intermediario', nome: 'O ciclo da cal', resumo: 'Pedra vira cal, e a cal volta a ser pedra', alvo: 'caco3', passos: [
    {txt: 'Coloque 2 porções de calcário, a pedra das conchas e do mármore.', cmd: ['adicionar', 'caco3', 2], ok: {col: {caco3: 2}}},
    {txt: 'Aqueça até 1.000 °C: o gás carbônico sai e sobra cal virgem.', cmd: ['temperatura', C(1000)], ok: {formou: 'cao'}},
    {txt: 'Deixe esfriar até a temperatura Ambiente.', cmd: ['temperatura', 298.15], ok: {temp: [275, 340]}},
    {txt: 'Coloque 2 porções de água: a cal bebe a água e esquenta sozinha.', cmd: ['adicionar', 'agua', 2], ok: {formou: 'caoh2'}},
    {txt: 'Ligue o Agitador para o gás carbônico encontrar a cal: ela volta a ser pedra!', cmd: ['agitador', true], ok: {formou: 'caco3'}}]},
  {id: 'fumaca', nivel: 'intermediario', nome: 'Fumaça branca mágica', resumo: 'Dois gases invisíveis viram pó no ar', alvo: 'nh4cl', passos: [
    {tubo: 0, txt: 'No Tubo 1, coloque 3 porções de amônia (cheiro de produto de limpeza).', cmd: ['adicionar', 'nh3', 3], ok: {col: {nh3: 3}}},
    {tubo: 1, txt: 'No Tubo 2, coloque 3 porções de ácido clorídrico em gás.', cmd: ['adicionar', 'hcl', 3], ok: {col: {hcl: 3}}},
    {tubo: 1, txt: 'Junte os dois: despeje o Tubo 1 no Tubo 2.', cmd: ['transferir', 0, 1], ok: {formou: 'nh4cl'}}]},
  {id: 'precipitado', nivel: 'intermediario', nome: 'O sólido que surge na água', resumo: 'Duas águas transparentes ficam brancas', alvo: 'agcl', passos: [
    {tubo: 0, txt: 'No Tubo 1, coloque 4 porções de água.', cmd: ['adicionar', 'agua', 4], ok: {col: {agua: 4}}},
    {tubo: 0, txt: 'Ainda no Tubo 1, coloque 2 porções de nitrato de prata.', cmd: ['adicionar', 'agno3', 2], ok: {col: {agno3: 2}}},
    {tubo: 0, txt: 'Ligue o Agitador para dissolver: a água continua transparente.', cmd: ['agitador', true], ok: {estado: ['agno3', 'dissolvido']}},
    {tubo: 1, txt: 'No Tubo 2, coloque 2 porções de sal de cozinha.', cmd: ['adicionar', 'nacl', 2], ok: {col: {nacl: 2}}},
    {tubo: 0, txt: 'Despeje o Tubo 2 no Tubo 1 e veja surgir um pó branco.', cmd: ['transferir', 1, 0], ok: {formou: 'agcl'}}]},

  /* ---------- extremo ---------- */
  {id: 'diamante', nivel: 'extremo', nome: 'Transformar grafite em diamante', resumo: 'A ponta do lápis vira joia', alvo: 'diamante', passos: [
    {txt: 'Coloque 8 carbonos. Aqui eles são grafite, como na ponta do lápis.', cmd: ['adicionar', 'C', 8], ok: {col: {C: 8}}},
    {txt: 'Escolha a pressão Interior da Terra (50.000 atm).', cmd: ['pressao', 50000], ok: {pressao: [50000, Infinity]}},
    {txt: 'Aqueça até 1.500 °C, mais quente que lava.', cmd: ['temperatura', C(1500)], ok: {formou: 'diamante'}}]},
  {id: 'haber', nivel: 'extremo', nome: 'Amônia (processo Haber-Bosch)', resumo: 'A reação que alimenta metade do mundo', alvo: 'nh3', passos: [
    {txt: 'Coloque 2 nitrogênios, o gás mais comum do ar.', cmd: ['adicionar', 'N', 2], ok: {col: {N: 2}}},
    {txt: 'Coloque 6 hidrogênios: são três para cada nitrogênio (NH₃).', cmd: ['adicionar', 'H', 6], ok: {col: {H: 6}}},
    {txt: 'Coloque o catalisador de Ferro, que ajuda sem ser gasto.', cmd: ['catalisador', 'Fe'], ok: {cat: 'Fe'}},
    {txt: 'Aumente a pressão para Indústria química (300 atm).', cmd: ['pressao', 300], ok: {pressao: [150, Infinity]}},
    {txt: 'Aqueça até 450 °C e pronto: amônia!', cmd: ['temperatura', C(450)], ok: {formou: 'nh3'}}]},
  {id: 'ozonio', nivel: 'extremo', nome: 'Fazer ozônio com eletricidade', resumo: 'O cheiro de chuva dentro do tubo', alvo: 'o3', passos: [
    {txt: 'Coloque 6 oxigênios. No ar eles andam sempre de 2 em 2 (O₂).', cmd: ['adicionar', 'O', 6], ok: {col: {O: 6}}},
    {txt: 'Ligue os eletrodos: a descarga faz os oxigênios se juntarem de 3 em 3 (O₃).', cmd: ['eletrodos', true], ok: {formou: 'o3'}}]},
  {id: 'sodio', nivel: 'extremo', nome: 'Sódio na água', resumo: 'A explosão mais famosa da química', alvo: 'naoh', passos: [
    {txt: 'Coloque 4 porções de água.', cmd: ['adicionar', 'agua', 4], ok: {col: {agua: 4}}},
    {txt: 'Afaste-se... e coloque 2 sódios!', cmd: ['adicionar', 'Na', 2], ok: {formou: 'naoh'}}]},
  {id: 'bronze', nivel: 'extremo', nome: 'Fundir bronze', resumo: 'A liga que deu nome a uma era', alvo: 'bronze', passos: [
    {txt: 'Coloque 7 cobres, o metal avermelhado.', cmd: ['adicionar', 'Cu', 7], ok: {col: {Cu: 7}}},
    {txt: 'Coloque 1 estanho, que deixa o cobre mais duro.', cmd: ['adicionar', 'Sn', 1], ok: {col: {Sn: 1}}},
    {txt: 'Clique em Forno de fundição: os metais derretem e se misturam.', cmd: ['temperatura', C(1600)], ok: {formou: 'bronze'}},
    {txt: 'Esfrie até a temperatura Ambiente para endurecer o seu bronze.', cmd: ['temperatura', 298.15], ok: {estado: ['bronze', 'solido']}}]}
  ];
})();
