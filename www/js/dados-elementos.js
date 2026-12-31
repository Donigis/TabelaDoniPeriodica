/* =====================================================================
   BANCO DE DADOS DOS 118 ELEMENTOS QUÍMICOS
   Formato: [Z, Símbolo, Nome, Massa atômica (string entre colchetes =
   número de massa do isótopo mais estável), Fusão °C, Ebulição °C,
   Curiosidade, flag]
   flag 'e' = pontos de fusão/ebulição estimados (elementos sintéticos).
   null = valor desconhecido / não aplicável a 1 atm.
   Fontes de referência: IUPAC (massas padrão, revisão de 2024), CRC Handbook / PubChem.
   ===================================================================== */
window.TP = window.TP || {};

TP.ELEMENTOS_RAW = [
[1,'H','Hidrogênio',1.008,-259.16,-252.88,'Elemento mais abundante do universo: abastece as estrelas por fusão nuclear e forma a água.'],
[2,'He','Hélio',4.0026,null,-268.93,'Mais leve que o ar, enche balões e resfria os ímãs supercondutores das máquinas de ressonância magnética. Não solidifica a 1 atm.'],
[3,'Li','Lítio',6.94,180.5,1342,'Coração das baterias de celulares e carros elétricos; seus sais também são usados como estabilizadores de humor.'],
[4,'Be','Berílio',9.0122,1287,2469,'Leve e rígido, forma os espelhos dourados do Telescópio Espacial James Webb.'],
[5,'B','Boro',10.81,2076,3927,'Presente no vidro borossilicato (tipo Pyrex) de utensílios de cozinha e de laboratório.'],
[6,'C','Carbono',12.011,3642,3642,'Base de toda a química da vida. Aparece como grafite no lápis e como diamante nas joias. Sublima a 1 atm.'],
[7,'N','Nitrogênio',14.007,-210.0,-195.79,'Forma cerca de 78% do ar. Nitrogênio líquido (−196 °C) congela amostras biológicas e sorvetes instantâneos.'],
[8,'O','Oxigênio',15.999,-218.79,-182.96,'Cerca de 21% do ar; essencial à respiração e à combustão. É o elemento mais abundante da crosta terrestre.'],
[9,'F','Flúor',18.998,-219.67,-188.11,'O elemento mais reativo de todos. Como fluoreto, fortalece o esmalte dos dentes; também compõe o Teflon das panelas.'],
[10,'Ne','Neônio',20.180,-248.59,-246.05,'Produz o brilho vermelho-alaranjado dos letreiros luminosos de neon.'],
[11,'Na','Sódio',22.990,97.79,882.9,'Metade do sal de cozinha. Reage violentamente com a água; lâmpadas de vapor de sódio iluminam ruas com luz amarela.'],
[12,'Mg','Magnésio',24.305,650,1090,'Queima com luz branca intensa (fogos de artifício e sinalizadores) e está no centro da molécula de clorofila.'],
[13,'Al','Alumínio',26.982,660.32,2519,'Metal mais abundante da crosta terrestre: latas, papel-alumínio, janelas e aviões. O Brasil recicla quase 100% das latas.'],
[14,'Si','Silício',28.085,1414,3265,'Base dos chips de computador e das células solares. A areia da praia é dióxido de silício.'],
[15,'P','Fósforo',30.974,44.15,280.5,'Está no DNA, nos ossos e na lixa das caixas de fósforo. O fósforo branco brilha no escuro ao reagir com o ar.'],
[16,'S','Enxofre',32.06,115.21,444.6,'Cristais amarelos encontrados perto de vulcões; matéria-prima da pólvora, da borracha vulcanizada e do ácido sulfúrico.'],
[17,'Cl','Cloro',35.45,-101.5,-34.04,'Desinfeta piscinas e a água potável; é a outra metade do sal de cozinha.'],
[18,'Ar','Argônio',39.95,-189.34,-185.85,'Terceiro gás mais abundante do ar (~0,93%). Protege soldas e preenche lâmpadas incandescentes.'],
[19,'K','Potássio',39.098,63.5,759,'Essencial para nervos e músculos; banana, feijão e batata são boas fontes. Componente de fertilizantes.'],
[20,'Ca','Cálcio',40.078,842,1484,'Forma ossos, dentes, conchas, o calcário e o cimento.'],
[21,'Sc','Escândio',44.956,1541,2836,'Ligas de alumínio-escândio deixam quadros de bicicleta e peças de aviões leves e resistentes.'],
[22,'Ti','Titânio',47.867,1668,3287,'Forte, leve e biocompatível: próteses, implantes dentários e aeronaves. O TiO₂ é o pigmento branco das tintas.'],
[23,'V','Vanádio',50.942,1910,3407,'Adicionado ao aço de ferramentas (chaves, brocas) para resistir a impactos; usado em baterias de fluxo.'],
[24,'Cr','Cromo',51.996,1907,2671,'Dá o brilho espelhado das peças cromadas e torna o aço inoxidável. Cromo em traços deixa o rubi vermelho.'],
[25,'Mn','Manganês',54.938,1246,2061,'Indispensável na fabricação do aço e presente nas pilhas alcalinas.'],
[26,'Fe','Ferro',55.845,1538,2861,'O metal mais usado pela humanidade (aço). Transporta oxigênio no sangue através da hemoglobina.'],
[27,'Co','Cobalto',58.933,1495,2927,'Dá a cor azul a vidros e azulejos; essencial em baterias de íon-lítio e no centro da vitamina B12.'],
[28,'Ni','Níquel',58.693,1455,2913,'Presente em moedas, no aço inoxidável e em baterias recarregáveis.'],
[29,'Cu','Cobre',63.546,1084.62,2562,'Excelente condutor elétrico: fios, cabos e circuitos. Misturado ao estanho forma o bronze e ao zinco, o latão.'],
[30,'Zn','Zinco',65.38,419.53,907,'Galvaniza o aço contra a ferrugem e é essencial para o sistema imunológico.'],
[31,'Ga','Gálio',69.723,29.76,2204,'Derrete na palma da mão (29,8 °C). Base dos LEDs azuis e de chips de alta frequência.'],
[32,'Ge','Germânio',72.630,938.25,2833,'Semicondutor dos primeiros transistores; hoje usado em fibras ópticas e lentes de visão noturna.'],
[33,'As','Arsênio',74.922,616,616,'Veneno famoso da história; hoje é usado em semicondutores de arseneto de gálio. Sublima a 1 atm.'],
[34,'Se','Selênio',78.971,221,685,'Usado em fotocopiadoras e células fotoelétricas. A castanha-do-pará é riquíssima em selênio.'],
[35,'Br','Bromo',79.904,-7.2,58.8,'Um dos dois únicos elementos líquidos a 25 °C; libera vapor castanho-avermelhado. Usado em retardantes de chama.'],
[36,'Kr','Criptônio',83.798,-157.37,-153.42,'Usado em flashes fotográficos de alta velocidade. Seu nome significa “escondido” em grego.'],
[37,'Rb','Rubídio',85.468,39.30,688,'Relógios atômicos de rubídio sincronizam redes de telefonia e satélites de GPS.'],
[38,'Sr','Estrôncio',87.62,777,1377,'Dá a cor vermelha intensa aos fogos de artifício e sinalizadores.'],
[39,'Y','Ítrio',88.906,1526,3345,'Componente dos LEDs brancos (granada YAG) e de supercondutores de alta temperatura.'],
[40,'Zr','Zircônio',91.222,1855,4377,'Reveste as varetas de combustível nuclear. A zircônia cúbica imita diamantes em joias.'],
[41,'Nb','Nióbio',92.906,2477,4744,'O Brasil detém cerca de 90% da produção mundial. Ímãs supercondutores de nióbio-titânio equipam a ressonância magnética.'],
[42,'Mo','Molibdênio',95.95,2623,4639,'Fortalece aços de alta resistência e é essencial para enzimas que fixam nitrogênio nas plantas.'],
[43,'Tc','Tecnécio','[97]',2157,4265,'Primeiro elemento produzido artificialmente (1937). O Tc-99m é o radioisótopo mais usado em exames médicos.'],
[44,'Ru','Rutênio',101.07,2334,4150,'Usado em contatos elétricos de alta durabilidade, discos rígidos e catalisadores.'],
[45,'Rh','Ródio',102.91,1964,3695,'Um dos metais mais caros do mundo; essencial nos catalisadores automotivos e no banho de joias.'],
[46,'Pd','Paládio',106.42,1554.9,2963,'Usado em catalisadores automotivos; absorve até 900 vezes o próprio volume em hidrogênio.'],
[47,'Ag','Prata',107.87,961.78,2162,'O melhor condutor elétrico e térmico entre os metais: joias, talheres, espelhos e eletrônicos.'],
[48,'Cd','Cádmio',112.41,321.07,767,'Usado em baterias Ni-Cd e pigmentos amarelos e vermelhos; é tóxico e acumulativo.'],
[49,'In','Índio',114.82,156.6,2072,'O óxido de índio-estanho (ITO) torna as telas sensíveis ao toque transparentes e condutoras.'],
[50,'Sn','Estanho',118.71,231.93,2602,'Reveste latas de alimentos (folha-de-flandres) e forma a solda e o bronze.'],
[51,'Sb','Antimônio',121.76,630.63,1587,'Usado em retardantes de chama e baterias de chumbo-ácido. No Egito antigo, o sulfeto de antimônio era maquiagem (kohl).'],
[52,'Te','Telúrio',127.60,449.51,988,'Compõe painéis solares de telureto de cádmio e discos regraváveis.'],
[53,'I','Iodo',126.90,113.7,184.3,'Adicionado ao sal de cozinha para prevenir o bócio; a tintura de iodo desinfeta feridas. Sublima formando vapor violeta.'],
[54,'Xe','Xenônio',131.29,-111.75,-108.10,'Ilumina faróis de xenônio dos carros e impulsiona motores iônicos de sondas espaciais.'],
[55,'Cs','Césio',132.91,28.44,671,'Define o segundo no Sistema Internacional (relógio atômico). Derrete a 28,4 °C, num dia quente.'],
[56,'Ba','Bário',137.33,727,1845,'O sulfato de bário é o contraste branco em radiografias do estômago; sais de bário dão cor verde aos fogos.'],
[57,'La','Lantânio',138.91,920,3464,'Usado em lentes de câmeras de alta qualidade e nas baterias de níquel-hidreto metálico de carros híbridos.'],
[58,'Ce','Cério',140.12,795,3443,'Faíscas das pedras de isqueiro (ferrocério) e pó de polimento de vidros e telas.'],
[59,'Pr','Praseodímio',140.91,935,3520,'Usado em ímãs potentes e nos óculos de proteção de sopradores de vidro e soldadores.'],
[60,'Nd','Neodímio',144.24,1024,3074,'Forma os ímãs permanentes mais fortes do mundo (NdFeB): fones de ouvido, motores elétricos e turbinas eólicas.'],
[61,'Pm','Promécio','[145]',1042,3000,'Raríssimo na natureza; foi usado em baterias nucleares de longa duração e tintas luminosas.'],
[62,'Sm','Samário',150.36,1072,1794,'Ímãs de samário-cobalto resistem ao calor em motores, guitarras elétricas e mísseis.'],
[63,'Eu','Európio',151.96,822,1529,'Produz o vermelho das telas e a fluorescência antifalsificação das notas de euro.'],
[64,'Gd','Gadolínio',157.25,1312,3273,'Agente de contraste injetado em exames de ressonância magnética.'],
[65,'Tb','Térbio',158.93,1356,3230,'Gera o verde de telas e lâmpadas fluorescentes compactas.'],
[66,'Dy','Disprósio',162.50,1407,2562,'Adicionado aos ímãs de neodímio dos carros elétricos para que suportem altas temperaturas.'],
[67,'Ho','Hólmio',164.93,1461,2720,'Tem o maior momento magnético entre os elementos; usado em lasers cirúrgicos e para quebrar cálculos renais.'],
[68,'Er','Érbio',167.26,1529,2868,'Amplifica sinais nas fibras ópticas da internet e dá tom rosado a vidros.'],
[69,'Tm','Túlio',168.93,1545,1950,'Um dos lantanídeos mais raros; usado em aparelhos portáteis de raios X.'],
[70,'Yb','Itérbio',173.05,819,1196,'Relógios atômicos de itérbio estão entre os mais precisos já construídos.'],
[71,'Lu','Lutécio',174.97,1652,3402,'Usado em detectores de tomografia PET; o Lu-177 é empregado em terapias contra o câncer.'],
[72,'Hf','Háfnio',178.49,2233,4603,'Absorve nêutrons nas barras de controle de reatores e isola transistores de processadores modernos.'],
[73,'Ta','Tântalo',180.95,3017,5458,'Capacitores minúsculos de celulares e implantes cirúrgicos, pois não reage com o corpo.'],
[74,'W','Tungstênio',183.84,3422,5930,'Maior ponto de fusão entre os metais (3422 °C): filamentos de lâmpadas e ferramentas de corte.'],
[75,'Re','Rênio',186.21,3186,5596,'Usado em superligas de turbinas de avião; um dos elementos mais raros da crosta.'],
[76,'Os','Ósmio',190.23,3033,5012,'O mais denso dos elementos encontrados na natureza (22,59 g/cm³); brilho azulado. Usado em pontas de canetas-tinteiro.'],
[77,'Ir','Irídio',192.22,2446,4130,'Metal mais resistente à corrosão. Uma camada rica em irídio marca o impacto do asteroide que extinguiu os dinossauros.'],
[78,'Pt','Platina',195.08,1768.3,3825,'Catalisadores automotivos, joias, eletrodos e marca-passos.'],
[79,'Au','Ouro',196.97,1064.18,2970,'Não enferruja nem mancha: joias, reservas financeiras e contatos de eletrônicos.'],
[80,'Hg','Mercúrio',200.59,-38.83,356.73,'Único metal líquido a 25 °C; foi usado em termômetros e barômetros. Seu vapor é tóxico.'],
[81,'Tl','Tálio',204.38,304,1473,'Extremamente tóxico, já foi usado em venenos para ratos; hoje é usado em exames cardíacos.'],
[82,'Pb','Chumbo',207.2,327.46,1749,'Baterias automotivas e blindagem contra raios X. Foi retirado da gasolina e das tintas por ser tóxico.'],
[83,'Bi','Bismuto',208.98,271.4,1564,'Cristaliza em “escadas” geométricas com iridescência de arco-íris (película de óxido). Presente em remédios estomacais.'],
[84,'Po','Polônio','[209]',254,962,'Descoberto por Marie Curie e nomeado em homenagem à Polônia, sua terra natal. Extremamente radioativo.'],
[85,'At','Astato','[210]',302,337,'Elemento natural mais raro da crosta: estima-se que menos de 1 grama exista na Terra a qualquer momento.','e'],
[86,'Rn','Radônio','[222]',-71,-61.7,'Gás radioativo que se acumula em porões; é a segunda maior causa de câncer de pulmão.'],
[87,'Fr','Frâncio','[223]',27,677,'Tão instável (meia-vida de 22 minutos) que nunca se viu uma amostra visível.','e'],
[88,'Ra','Rádio','[226]',700,1737,'Brilha no escuro; era usado em ponteiros de relógio até se descobrir seu perigo à saúde.'],
[89,'Ac','Actínio','[227]',1227,3200,'Emite brilho azulado no escuro; o Ac-225 é estudado em terapias contra o câncer.','e'],
[90,'Th','Tório',232.04,1750,4788,'Possível combustível nuclear do futuro; já foi usado nas camisas dos lampiões a gás.'],
[91,'Pa','Protactínio',231.04,1568,4027,'Um dos elementos naturais mais raros e caros; tem uso quase exclusivamente científico.'],
[92,'U','Urânio',238.03,1132.2,4131,'Combustível das usinas nucleares (como Angra). O U-238 tem meia-vida de 4,5 bilhões de anos.'],
[93,'Np','Netúnio','[237]',639,4174,'Primeiro elemento transurânico sintetizado (1940); presente em traços nos minérios de urânio.'],
[94,'Pu','Plutônio','[244]',639.4,3228,'O Pu-238 gera energia elétrica nas sondas Voyager e no robô Curiosity em Marte.'],
[95,'Am','Amerício','[243]',1176,2607,'O Am-241 está dentro dos detectores de fumaça domésticos.'],
[96,'Cm','Cúrio','[247]',1340,3110,'Homenageia Marie e Pierre Curie; fonte de partículas alfa em espectrômetros de robôs marcianos.'],
[97,'Bk','Berquélio','[247]',986,null,'Sintetizado em Berkeley (EUA) em 1949; usado como alvo para criar elementos mais pesados.','e'],
[98,'Cf','Califórnio','[251]',900,1470,'Potente fonte de nêutrons: dá partida em reatores e detecta ouro, petróleo e explosivos.','e'],
[99,'Es','Einstênio','[252]',860,996,'Descoberto nos detritos da primeira bomba de hidrogênio (1952); homenageia Albert Einstein.','e'],
[100,'Fm','Férmio','[257]',1527,null,'Também encontrado nos detritos da bomba H; homenageia Enrico Fermi.','e'],
[101,'Md','Mendelévio','[258]',827,null,'Homenageia Dmitri Mendeleiev, criador da tabela periódica.','e'],
[102,'No','Nobélio','[259]',827,null,'Homenageia Alfred Nobel, criador do Prêmio Nobel.','e'],
[103,'Lr','Laurêncio','[266]',1627,null,'Homenageia Ernest Lawrence, inventor do cíclotron (acelerador de partículas).','e'],
[104,'Rf','Rutherfórdio','[267]',2100,5500,'Homenageia Ernest Rutherford, que descobriu o núcleo atômico.','e'],
[105,'Db','Dúbnio','[268]',null,null,'Nome da cidade russa de Dubna, sede de um dos maiores laboratórios de física nuclear.'],
[106,'Sg','Seabórgio','[269]',null,null,'Homenageia Glenn Seaborg — o primeiro a ter um elemento batizado em sua homenagem ainda em vida.'],
[107,'Bh','Bóhrio','[270]',null,null,'Homenageia Niels Bohr, criador do modelo atômico de camadas que você pode ver no Modo Inspeção.'],
[108,'Hs','Hássio','[269]',null,null,'Nome do estado alemão de Hesse (Hassia, em latim), onde foi sintetizado.'],
[109,'Mt','Meitnério','[278]',null,null,'Homenageia Lise Meitner, que explicou a fissão nuclear.'],
[110,'Ds','Darmstádtio','[281]',null,null,'Nome da cidade de Darmstadt, na Alemanha, onde foi criado em 1994.'],
[111,'Rg','Roentgênio','[282]',null,null,'Homenageia Wilhelm Röntgen, descobridor dos raios X.'],
[112,'Cn','Copernício','[285]',null,null,'Homenageia Nicolau Copérnico. Previsões indicam que pode ser líquido ou gasoso à temperatura ambiente.'],
[113,'Nh','Nihônio','[286]',null,null,'Primeiro elemento descoberto na Ásia; “Nihon” significa Japão.'],
[114,'Fl','Fleróvio','[289]',null,null,'Nome do Laboratório Flerov de Reações Nucleares, na Rússia. Pode ser um metal volátil.'],
[115,'Mc','Moscóvio','[290]',null,null,'Homenageia a região de Moscou, onde fica o laboratório de Dubna.'],
[116,'Lv','Livermório','[293]',null,null,'Homenageia o Laboratório Nacional Lawrence Livermore, nos EUA.'],
[117,'Ts','Tenessino','[294]',null,null,'Homenageia o estado do Tennessee (EUA), sede de laboratórios que produziram o alvo de berquélio.'],
[118,'Og','Oganessônio','[294]',null,null,'Homenageia Yuri Oganessian; é o elemento mais pesado já sintetizado. Apenas 5 átomos foram detectados.']
];

/* Exceções reais à regra de Madelung (configurações do estado fundamental, NIST) */
TP.CONFIG_EXCECOES = {
  24:'[Ar] 3d5 4s1', 29:'[Ar] 3d10 4s1', 41:'[Kr] 4d4 5s1', 42:'[Kr] 4d5 5s1',
  44:'[Kr] 4d7 5s1', 45:'[Kr] 4d8 5s1', 46:'[Kr] 4d10', 47:'[Kr] 4d10 5s1',
  57:'[Xe] 5d1 6s2', 58:'[Xe] 4f1 5d1 6s2', 64:'[Xe] 4f7 5d1 6s2',
  78:'[Xe] 4f14 5d9 6s1', 79:'[Xe] 4f14 5d10 6s1', 89:'[Rn] 6d1 7s2',
  90:'[Rn] 6d2 7s2', 91:'[Rn] 5f2 6d1 7s2', 92:'[Rn] 5f3 6d1 7s2',
  93:'[Rn] 5f4 6d1 7s2', 96:'[Rn] 5f7 6d1 7s2', 103:'[Rn] 5f14 7s2 7p1'
};

/* Famílias */
TP.FAMILIAS = {
  alcalino:      {nome:'Metais alcalinos',        cor:'#ff6b6b'},
  alcalinoterroso:{nome:'Metais alcalinoterrosos', cor:'#ffa94d'},
  transicao:     {nome:'Metais de transição',     cor:'#74c0fc'},
  postransicao:  {nome:'Outros metais',           cor:'#8ce99a'},
  metaloide:     {nome:'Semimetais (metaloides)', cor:'#3bc9db'},
  naometal:      {nome:'Não metais',              cor:'#ffe066'},
  halogenio:     {nome:'Halogênios',              cor:'#da77f2'},
  nobre:         {nome:'Gases nobres',            cor:'#f783ac'},
  lantanideo:    {nome:'Lantanídeos',             cor:'#f4b183'},
  actinideo:     {nome:'Actinídeos',              cor:'#a9e34b'},
  desconhecido:  {nome:'Propriedades desconhecidas', cor:'#adb5bd'}
};

TP.familiaDe = function (z) {
  if ([3,11,19,37,55,87].includes(z)) return 'alcalino';
  if ([4,12,20,38,56,88].includes(z)) return 'alcalinoterroso';
  if ([2,10,18,36,54,86].includes(z)) return 'nobre';
  if ([9,17,35,53,85].includes(z)) return 'halogenio';
  if ([1,6,7,8,15,16,34].includes(z)) return 'naometal';
  if ([5,14,32,33,51,52].includes(z)) return 'metaloide';
  if ([13,31,49,50,81,82,83,84].includes(z)) return 'postransicao';
  if (z >= 57 && z <= 71) return 'lantanideo';
  if (z >= 89 && z <= 103) return 'actinideo';
  if (z >= 109) return 'desconhecido';
  return 'transicao';
};

/* =====================================================================
   APARÊNCIA REAL DE CADA ELEMENTO (amostra dentro do cubo)
   c = cor, m = metalicidade, r = rugosidade, f = forma
   formas: lingote, pepita, bloco, cristal, escada (bismuto), gema,
           cera, laminas, tubo (gás nobre), gas, liquido, nucleo
   liq/gas/sol = cores em outros estados físicos; brilho = emissão
   ===================================================================== */
TP.VISUAL = {
  H:{f:'gas',c:'#cfe3ff',gas:'#bcd8ff',liq:'#e9f3ff',sol:'#f2f7ff'},
  He:{f:'tubo',brilho:'#ffb08a',c:'#ffd9c4',liq:'#eaf4ff',sol:'#f4f8ff'},
  Li:{f:'bloco',c:'#c9ccd0',m:1,r:.35},
  Be:{f:'bloco',c:'#a9adb2',m:1,r:.32},
  B:{f:'cristal',c:'#3c3532',m:.45,r:.3},
  C:{f:'gema',c:'#ffffff',liq:'#ffb46a',gas:'#ffd7a0'},
  N:{f:'gas',c:'#b9cfff',gas:'#a9c4ff',liq:'#f0f6ff',sol:'#f4f7ff'},
  O:{f:'gas',c:'#9cc6ff',gas:'#8dbcff',liq:'#6aa6ff',sol:'#86b6ff'},
  F:{f:'gas',c:'#e6e27a',gas:'#e9e36e',liq:'#f2ea8c',sol:'#f5f0b0'},
  Ne:{f:'tubo',brilho:'#ff4a1c',c:'#ffb09a',liq:'#f1f7ff',sol:'#f6f9ff'},
  Na:{f:'bloco',c:'#d0d3d6',m:1,r:.3,gas:'#ffcc44'},
  Mg:{f:'bloco',c:'#c4c7c9',m:1,r:.3},
  Al:{f:'lingote',c:'#d3d6d9',m:1,r:.22},
  Si:{f:'cristal',c:'#6d7b8f',m:.75,r:.22},
  P:{f:'cera',c:'#efe9cf',m:0,r:.55,brilho:'#7dff9a',liq:'#f2ecd2',gas:'#eef6d8'},
  S:{f:'cristal',c:'#f2dc3a',m:0,r:.35,liq:'#d8781c',gas:'#e8b04a'},
  Cl:{f:'gas',c:'#b9d43c',gas:'#b5d33a',liq:'#d9d23a',sol:'#e2dd6a',dens:1},
  Ar:{f:'tubo',brilho:'#a98bff',c:'#d8ccff',liq:'#eef4ff',sol:'#f4f8ff'},
  K:{f:'bloco',c:'#c6c9cd',m:1,r:.35,gas:'#c79bff'},
  Ca:{f:'bloco',c:'#d6d4cc',m:1,r:.45},
  Sc:{f:'bloco',c:'#c9cbcd',m:1,r:.3},
  Ti:{f:'cristal',c:'#a3a6aa',m:1,r:.28},
  V:{f:'bloco',c:'#a6aab0',m:1,r:.28},
  Cr:{f:'cristal',c:'#d4d8de',m:1,r:.06},
  Mn:{f:'bloco',c:'#a8a49e',m:1,r:.4},
  Fe:{f:'bloco',c:'#8e9298',m:1,r:.34},
  Co:{f:'bloco',c:'#9da3ab',m:1,r:.25},
  Ni:{f:'pepita',c:'#c8c3b4',m:1,r:.2},
  Cu:{f:'pepita',c:'#dc7a4c',m:1,r:.2},
  Zn:{f:'cristal',c:'#b7c2c9',m:1,r:.32},
  Ga:{f:'cristal',c:'#c9ced4',m:1,r:.08},
  Ge:{f:'cristal',c:'#a0a5aa',m:.85,r:.2},
  As:{f:'cristal',c:'#787d82',m:.8,r:.3},
  Se:{f:'cristal',c:'#5e6166',m:.7,r:.3,liq:'#3a2626',gas:'#d9a05a'},
  Br:{f:'liquido',c:'#6b1a0c',liq:'#6b1a0c',gas:'#c2571c',sol:'#5a1a10',vapor:'#c2571c'},
  Kr:{f:'tubo',brilho:'#e2dcff',c:'#efeaff',liq:'#f0f6ff',sol:'#f6f9ff'},
  Rb:{f:'bloco',c:'#c8c9c5',m:1,r:.35},
  Sr:{f:'bloco',c:'#d9d1b0',m:1,r:.45},
  Y:{f:'bloco',c:'#c3c6c9',m:1,r:.3},
  Zr:{f:'bloco',c:'#bfc3c8',m:1,r:.28},
  Nb:{f:'cristal',c:'#9fa3b0',m:1,r:.25},
  Mo:{f:'bloco',c:'#b0b4b8',m:1,r:.28},
  Tc:{f:'bloco',c:'#b6b9bd',m:1,r:.3},
  Ru:{f:'cristal',c:'#c0c3c7',m:1,r:.2},
  Rh:{f:'lingote',c:'#d3d4d8',m:1,r:.12},
  Pd:{f:'lingote',c:'#cfd0cd',m:1,r:.14},
  Ag:{f:'lingote',c:'#e9eaee',m:1,r:.1},
  Cd:{f:'bloco',c:'#b5bcc3',m:1,r:.3},
  In:{f:'bloco',c:'#c3c7cc',m:1,r:.25},
  Sn:{f:'bloco',c:'#c5c7c9',m:1,r:.28},
  Sb:{f:'cristal',c:'#b9bdc2',m:.9,r:.2},
  Te:{f:'cristal',c:'#aeb3b8',m:.85,r:.22},
  I:{f:'laminas',c:'#3b3346',m:.6,r:.25,halo:'#9a4dff',liq:'#4a1430',gas:'#9a4dff'},
  Xe:{f:'tubo',brilho:'#5cb8ff',c:'#cfe8ff',liq:'#eef6ff',sol:'#f4f9ff'},
  Cs:{f:'bloco',c:'#e6cf86',m:1,r:.3},
  Ba:{f:'bloco',c:'#c9c9bf',m:1,r:.45},
  La:{f:'bloco',c:'#c4c6c3',m:1,r:.35}, Ce:{f:'bloco',c:'#c0c0b6',m:1,r:.38},
  Pr:{f:'bloco',c:'#bcbfb4',m:1,r:.38}, Nd:{f:'bloco',c:'#c2c3c4',m:1,r:.35},
  Pm:{f:'bloco',c:'#bfc2c6',m:1,r:.35}, Sm:{f:'bloco',c:'#c7c6bf',m:1,r:.35},
  Eu:{f:'bloco',c:'#c9c4b0',m:1,r:.42}, Gd:{f:'bloco',c:'#c6c8ca',m:1,r:.32},
  Tb:{f:'bloco',c:'#c3c5c7',m:1,r:.32}, Dy:{f:'bloco',c:'#c5c7ca',m:1,r:.3},
  Ho:{f:'bloco',c:'#c7c8cb',m:1,r:.3}, Er:{f:'bloco',c:'#c8c9cc',m:1,r:.3},
  Tm:{f:'bloco',c:'#c6c8cb',m:1,r:.3}, Yb:{f:'bloco',c:'#cfd0cc',m:1,r:.3},
  Lu:{f:'bloco',c:'#c9cbcf',m:1,r:.3},
  Hf:{f:'bloco',c:'#b9bdc2',m:1,r:.28},
  Ta:{f:'bloco',c:'#8f949a',m:1,r:.3},
  W:{f:'lingote',c:'#8e9196',m:1,r:.25},
  Re:{f:'bloco',c:'#b8bbc0',m:1,r:.25},
  Os:{f:'cristal',c:'#a7b4c6',m:1,r:.15},
  Ir:{f:'lingote',c:'#d0d2d6',m:1,r:.14},
  Pt:{f:'lingote',c:'#d9dadc',m:1,r:.12},
  Au:{f:'lingote',c:'#ffc93c',m:1,r:.1},
  Hg:{f:'liquido',c:'#d5dbe1',m:1,r:.04,liq:'#d5dbe1',gas:'#c8d0ff',sol:'#c4cad0'},
  Tl:{f:'bloco',c:'#9a9ea2',m:1,r:.45},
  Pb:{f:'lingote',c:'#6e7177',m:1,r:.5},
  Bi:{f:'escada',c:'#d4c3e0',m:1,r:.18,iri:1},
  Po:{f:'bloco',c:'#9a9da0',m:1,r:.35},
  At:{f:'cristal',c:'#4a4d52',m:.7,r:.3},
  Rn:{f:'tubo',brilho:'#ff5a5a',c:'#ffd0d0',liq:'#fff0e0',sol:'#ffe066'},
  Fr:{f:'bloco',c:'#c8c4b8',m:1,r:.35},
  Ra:{f:'bloco',c:'#e8e8e2',m:1,r:.35},
  Ac:{f:'bloco',c:'#c0c4c8',m:1,r:.3},
  Th:{f:'bloco',c:'#a7aaa8',m:1,r:.32},
  Pa:{f:'bloco',c:'#b2b5b5',m:1,r:.3},
  U:{f:'bloco',c:'#8c9091',m:1,r:.32},
  Np:{f:'bloco',c:'#a3a7a9',m:1,r:.3},
  Pu:{f:'bloco',c:'#a8aaa8',m:1,r:.38},
  Am:{f:'bloco',c:'#c2c4c4',m:1,r:.3},
  Cm:{f:'bloco',c:'#b9bbbd',m:1,r:.3}
};

/* Cores CPK/Jmol para os átomos na Câmara de Síntese */
TP.CPK = {
  H:'#ffffff',He:'#d9ffff',Li:'#cc80ff',Be:'#c2ff00',B:'#ffb5b5',C:'#404040',N:'#3050f8',O:'#ff2a1a',F:'#90e050',Ne:'#b3e3f5',
  Na:'#ab5cf2',Mg:'#8aff00',Al:'#bfa6a6',Si:'#f0c8a0',P:'#ff8000',S:'#ffff30',Cl:'#1ff01f',Ar:'#80d1e3',K:'#8f40d4',Ca:'#3dff00',
  Sc:'#e6e6e6',Ti:'#bfc2c7',V:'#a6a6ab',Cr:'#8a99c7',Mn:'#9c7ac7',Fe:'#e06633',Co:'#f090a0',Ni:'#50d050',Cu:'#c88033',Zn:'#7d80b0',
  Ga:'#c28f8f',Ge:'#668f8f',As:'#bd80e3',Se:'#ffa100',Br:'#a62929',Kr:'#5cb8d1',Rb:'#702eb0',Sr:'#00ff00',Y:'#94ffff',Zr:'#94e0e0',
  Nb:'#73c2c9',Mo:'#54b5b5',Tc:'#3b9e9e',Ru:'#248f8f',Rh:'#0a7d8c',Pd:'#006985',Ag:'#c0c0c0',Cd:'#ffd98f',In:'#a67573',Sn:'#668080',
  Sb:'#9e63b5',Te:'#d47a00',I:'#940094',Xe:'#429eb0',Cs:'#57178f',Ba:'#00c900',La:'#70d4ff',Ce:'#ffffc7',Pr:'#d9ffc7',Nd:'#c7ffc7',
  Pm:'#a3ffc7',Sm:'#8fffc7',Eu:'#61ffc7',Gd:'#45ffc7',Tb:'#30ffc7',Dy:'#1fffc7',Ho:'#00ff9c',Er:'#00e675',Tm:'#00d452',Yb:'#00bf38',
  Lu:'#00ab24',Hf:'#4dc2ff',Ta:'#4da6ff',W:'#2194d6',Re:'#267dab',Os:'#266696',Ir:'#175487',Pt:'#d0d0e0',Au:'#ffd123',Hg:'#b8b8d0',
  Tl:'#a6544d',Pb:'#575961',Bi:'#9e4fb5',Po:'#ab5c00',At:'#754f45',Rn:'#428296',Fr:'#420066',Ra:'#007d00',Ac:'#70abfa',Th:'#00baff',
  Pa:'#00a1ff',U:'#008fff',Np:'#0080ff',Pu:'#006bff',Am:'#545cf2',Cm:'#785ce3',Bk:'#8a4fe3',Cf:'#a136d4',Es:'#b31fd4',Fm:'#b31fba',
  Md:'#b30da6',No:'#bd0d87',Lr:'#c70066',Rf:'#cc0059',Db:'#d1004f',Sg:'#d90045',Bh:'#e00038',Hs:'#e6002e',Mt:'#eb0026'
};

/* Raios covalentes (Å) — Cordero et al. 2008 (valores principais) */
TP.RAIO = {
  H:.31,He:.28,Li:1.28,Be:.96,B:.84,C:.76,N:.71,O:.66,F:.57,Ne:.58,Na:1.66,Mg:1.41,Al:1.21,Si:1.11,P:1.07,S:1.05,Cl:1.02,Ar:1.06,
  K:2.03,Ca:1.76,Sc:1.70,Ti:1.60,V:1.53,Cr:1.39,Mn:1.39,Fe:1.32,Co:1.26,Ni:1.24,Cu:1.32,Zn:1.22,Ga:1.22,Ge:1.20,As:1.19,Se:1.20,
  Br:1.20,Kr:1.16,Rb:2.20,Sr:1.95,Y:1.90,Zr:1.75,Nb:1.64,Mo:1.54,Tc:1.47,Ru:1.46,Rh:1.42,Pd:1.39,Ag:1.45,Cd:1.44,In:1.42,Sn:1.39,
  Sb:1.39,Te:1.38,I:1.39,Xe:1.40,Cs:2.44,Ba:2.15,La:2.07,Hf:1.75,Ta:1.70,W:1.62,Re:1.51,Os:1.44,Ir:1.41,Pt:1.36,Au:1.36,Hg:1.32,
  Tl:1.45,Pb:1.46,Bi:1.48,Po:1.40,At:1.50,Rn:1.50,Fr:2.60,Ra:2.21,Ac:2.15,Th:2.06,Pa:2.00,U:1.96,Np:1.90,Pu:1.87,Am:1.80,Cm:1.69
};

/* Elétrons de valência (grupos principais) para prever pares livres */
TP.VALENCIA = {H:1,He:2,Li:1,Be:2,B:3,C:4,N:5,O:6,F:7,Ne:8,Na:1,Mg:2,Al:3,Si:4,P:5,S:6,Cl:7,Ar:8,K:1,Ca:2,Ga:3,Ge:4,As:5,Se:6,Br:7,Kr:8,
  Rb:1,Sr:2,In:3,Sn:4,Sb:5,Te:6,I:7,Xe:8,Cs:1,Ba:2,Tl:3,Pb:4,Bi:5,Po:6,At:7,Rn:8};

/* Íons mais comuns (para o feedback químico) */
TP.CARGA_ION = {Li:1,Na:1,K:1,Rb:1,Cs:1,Ag:1,Be:2,Mg:2,Ca:2,Sr:2,Ba:2,Zn:2,Cu:2,Ni:2,Pb:2,Fe:3,Al:3,Cr:3,
  F:-1,Cl:-1,Br:-1,I:-1,O:-2,S:-2,Se:-2,N:-3,P:-3};
