/* =====================================================================
   DADOS DO ACELERADOR DE PARTÍCULAS
   · partículas que o acelerador dispara
   · reações nucleares conhecidas (medidas em laboratório)
   · missões guiadas (experimentos históricos e de hoje)
   · moléculas atingidas por feixe de elétrons (radiólise)
   As massas e meias-vidas ficam em js/dados-nucleos.js (NUBASE2020).
   Este arquivo não usa a página: pode ser testado fora do navegador
   (node testes/testar-acelerador.js).
   ===================================================================== */
window.TP = window.TP || {};
(function () {
  const D = TP.ACEL = {};

  /* ---------------- partículas: z prótons, a núcleons; min/max = energia em MeV ---------------- */
  D.PROJETEIS = {
    n:    {z: 0,  a: 1,  nome: 'Nêutron',     art: 'o', cor: '#b8c8d8', min: 2.5e-8, max: 20, txt: 'Não tem carga: entra em qualquer núcleo sem ser empurrado para fora.'},
    p:    {z: 1,  a: 1,  nome: 'Próton',      art: 'o', cor: '#ff6b5e', min: .05, max: 40, txt: 'O núcleo do hidrogênio. É o mais usado para fazer remédios radioativos.'},
    d:    {z: 1,  a: 2,  nome: 'Dêuteron',    art: 'o', cor: '#ff9d73', min: .05, max: 40, txt: 'Um próton e um nêutron juntos (hidrogênio pesado).'},
    alfa: {z: 2,  a: 4,  nome: 'Partícula alfa', art: 'a', cor: '#ffd43b', min: .5, max: 60, txt: 'O núcleo do hélio. Foi a primeira "bala" usada para transformar átomos.'},
    c12:  {z: 6,  a: 12, nome: 'Carbono-12',  art: 'o', cor: '#8b9bb5', min: 5, max: 130, txt: 'Núcleo de carbono: pula 6 casas na tabela de uma vez.'},
    ca48: {z: 20, a: 48, nome: 'Cálcio-48',   art: 'o', cor: '#8aff6a', min: 80, max: 320, txt: 'Raro e caro. Foi com ele que se criaram os elementos 114 a 118.'},
    zn70: {z: 30, a: 70, nome: 'Zinco-70',    art: 'o', cor: '#9aa0ff', min: 120, max: 450, txt: 'Usado no Japão para criar o nihônio (elemento 113).'}
  };

  /* isótopo que aparece primeiro como alvo, quando não é o mais abundante nem o mais duradouro */
  D.ALVO_PADRAO = {96: 248, 97: 249, 98: 249, 99: 253};
  D.ALVOS_RAPIDOS = ['N', 'O', 'Al', 'Fe', 'Mo', 'Hg', 'Bi', 'Pb', 'U'];

  /* ---------------- reações medidas: [partícula, alvo Z, alvo A, energia mínima, energia máxima, {o que sai}] ----------------
     Nestas faixas vale o que foi observado de verdade; fora delas, o programa calcula o caminho mais provável. */
  D.CONHECIDAS = [
    ['alfa', 7, 14, 0, 12, {p: 1}], ['p', 3, 7, 0, 12, {}, [2, 4]], ['alfa', 4, 9, 0, 15, {n: 1}], ['alfa', 13, 27, 0, 15, {n: 1}],
    ['p', 8, 18, 0, 18, {n: 1}], ['p', 7, 14, 0, 18, {a: 1}], ['p', 8, 16, 0, 18, {a: 1}], ['p', 5, 11, 0, 8, {a: 1}],
    ['d', 42, 96, 0, 14, {n: 1}], ['p', 42, 100, 9, 24, {n: 2}], ['alfa', 83, 209, 0, 29, {n: 2}],
    ['n', 7, 14, 0, 3, {p: 1}], ['n', 3, 6, 0, 10, {a: 1}], ['n', 5, 10, 0, 6, {a: 1}],
    ['d', 1, 3, 0, 10, {n: 1}], ['d', 1, 2, 0, 10, {n: 1}],
    ['d', 92, 238, 0, 20, {n: 2}], ['alfa', 94, 239, 0, 36, {n: 1}], ['alfa', 95, 241, 0, 40, {n: 2}], ['alfa', 96, 242, 0, 38, {n: 1}], ['alfa', 99, 253, 0, 45, {n: 1}],
    ['c12', 98, 249, 0, 90, {n: 4}],
    ['zn70', 82, 208, 0, 370, {n: 1}], ['zn70', 83, 209, 0, 380, {n: 1}],
    ['ca48', 92, 238, 0, 265, {n: 3}], ['ca48', 93, 237, 0, 265, {n: 3}], ['ca48', 94, 244, 0, 265, {n: 3}], ['ca48', 94, 242, 0, 265, {n: 3}], ['ca48', 95, 243, 0, 265, {n: 3}],
    ['ca48', 96, 248, 0, 265, {n: 3}], ['ca48', 97, 249, 0, 265, {n: 3}], ['ca48', 98, 249, 0, 265, {n: 3}]
  ];

  D.NIVEIS = {
    comeco: {nome: 'Para começar', cor: '#63e6be'}, medicina: {nome: 'Na medicina', cor: '#5ee7ff'},
    ouro: {nome: 'Fabricar ouro e novos elementos', cor: '#ffd43b'}, energia: {nome: 'Energia dos átomos', cor: '#ff8a3d'}, extremo: {nome: 'No limite da tabela', cor: '#c49bff'}
  };

  /* ---------------- missões ----------------
     proj, alvo [Z, A], E (MeV), prod [Z, A] = núcleo que precisa aparecer (logo ou depois de decair) */
  D.MISSOES = [
    {id: 'rutherford', nivel: 'comeco', nome: 'A primeira transformação', ano: '1919', proj: 'alfa', alvo: [7, 14], E: 7.7, prod: [8, 17],
      txt: 'Transforme nitrogênio do ar em oxigênio, como fez Ernest Rutherford. Ele ainda não tinha acelerador: usou partículas alfa que saem de um material radioativo.',
      fim: 'O nitrogênio engoliu a partícula alfa e cuspiu um próton: virou oxigênio! Foi a primeira vez que alguém transformou um elemento em outro de propósito.'},
    {id: 'litio', nivel: 'comeco', nome: 'Partir o lítio ao meio', ano: '1932', proj: 'p', alvo: [3, 7], E: .7, prod: [2, 4],
      txt: 'Esta foi a primeira transformação feita com um acelerador de verdade, por John Cockcroft e Ernest Walton, na Inglaterra.',
      fim: 'O lítio partiu em dois núcleos de hélio! A energia que saiu é mais de 20 vezes maior que a do próton que entrou. Cockcroft e Walton ganharam o Nobel de Física.'},
    {id: 'neutron', nivel: 'comeco', nome: 'A descoberta do nêutron', ano: '1932', proj: 'alfa', alvo: [4, 9], E: 5.3, prod: [6, 12],
      txt: 'Atire partículas alfa no berílio e descubra o que James Chadwick viu: uma partícula sem carga que ninguém conhecia.',
      fim: 'O berílio virou carbono e soltou um nêutron. Até hoje se fabricam fontes de nêutrons assim.'},
    {id: 'joliot', nivel: 'comeco', nome: 'Radioatividade fabricada', ano: '1934', proj: 'alfa', alvo: [13, 27], E: 5.3, prod: [15, 30],
      txt: 'Irène e Frédéric Joliot-Curie transformaram alumínio num fósforo que não existe na natureza. Depois do disparo, espere ele decair.',
      fim: 'O alumínio virou fósforo-30, o primeiro material radioativo feito pelo ser humano. Em poucos minutos ele vira silício comum.'},
    {id: 'carbono14', nivel: 'comeco', nome: 'O relógio dos arqueólogos', ano: 'acontece no céu todo dia', proj: 'n', alvo: [7, 14], E: 2.5e-8, prod: [6, 14],
      txt: 'Raios vindos do espaço criam nêutrons no alto do céu, e eles transformam o nitrogênio do ar em carbono-14. Repita isso aqui.',
      fim: 'Surgiu o carbono-14! Plantas e animais o absorvem enquanto vivem. Medindo quanto sobrou, os cientistas descobrem a idade de múmias e fósseis de até uns 50 mil anos.'},

    {id: 'pet', nivel: 'medicina', nome: 'Flúor para o exame PET', ano: 'usado todo dia em hospitais', proj: 'p', alvo: [8, 18], E: 11, prod: [9, 18],
      txt: 'Um cíclotron pequeno dispara prótons em uma água especial, feita com oxigênio-18. É assim que se fabrica o flúor-18.',
      fim: 'O oxigênio virou flúor-18! Ele é colocado em um açúcar que os tumores adoram, e o exame PET mostra onde ele brilha. Como dura só umas 2 horas, precisa ser feito perto do hospital.'},
    {id: 'tecnecio', nivel: 'medicina', nome: 'O elemento que faltava', ano: '1937', proj: 'd', alvo: [42, 96], E: 8, prod: [43, 97],
      txt: 'Havia um buraco na tabela: o elemento 43. Carlo Perrier e Emilio Segrè o acharam em uma peça de molibdênio que tinha ficado dentro de um cíclotron.',
      fim: 'Nasceu o tecnécio, o primeiro elemento fabricado pelo ser humano! O nome vem do grego "artificial".'},
    {id: 'tc99', nivel: 'medicina', nome: 'O campeão dos exames', ano: 'hoje', proj: 'p', alvo: [42, 100], E: 18, prod: [43, 99],
      txt: 'O tecnécio-99 (na forma agitada, chamada 99m) é o mais usado em exames de coração e ossos. Cíclotrons conseguem fazê-lo a partir do molibdênio.',
      fim: 'Feito! No hospital usa-se a forma "agitada" (99m), que solta luz invisível por 6 horas e depois se acalma, virando o tecnécio-99 que você vê aqui.'},
    {id: 'boro', nivel: 'medicina', nome: 'Boro contra tumores', ano: 'em testes e em uso no Japão', proj: 'n', alvo: [5, 10], E: 2.5e-8, prod: [3, 7],
      txt: 'O remédio com boro se junta no tumor. Depois, um feixe de nêutrons lentos acerta o boro lá dentro.',
      fim: 'O boro se partiu em lítio e hélio, que andam menos que o tamanho de uma célula. O estrago fica quase todo dentro do tumor.'},

    {id: 'mercurio', nivel: 'ouro', nome: 'Mercúrio em ouro', ano: 'o sonho dos alquimistas', proj: 'n', alvo: [80, 196], E: 2.5e-8, prod: [79, 197],
      txt: 'Os alquimistas tentaram por séculos. O truque: um nêutron lento em um mercúrio raro, o mercúrio-196. Depois do disparo, espere ele decair.',
      fim: 'Ouro de verdade, igual ao das joias! Mas só 0,15% do mercúrio é do tipo certo, e fabricar custa muito mais do que o ouro vale.'},
    {id: 'chumbo', nivel: 'ouro', nome: 'Chumbo em ouro no LHC', ano: '2015 a 2018, resultado de 2025', especial: 'alice', alvo: [82, 208], prod: [79, 203],
      txt: 'No maior acelerador do mundo, núcleos de chumbo passam raspando um no outro quase na velocidade da luz. O empurrão elétrico arranca 3 prótons, e chumbo menos 3 é... ouro!',
      fim: 'O experimento ALICE calculou 86 bilhões de núcleos de ouro em 4 anos. Parece muito, mas são só 29 trilionésimos de grama, e eles se desfazem num instante.'},
    {id: 'astato', nivel: 'ouro', nome: 'O elemento mais raro', ano: '1940', proj: 'alfa', alvo: [83, 209], E: 28, prod: [85, 211],
      txt: 'Quase não existe astato na Terra. O jeito é fabricar: partículas alfa em bismuto.',
      fim: 'O bismuto virou astato-211. Ele dura umas 7 horas e está sendo estudado para tratar câncer.'},
    {id: 'neptunio', nivel: 'ouro', nome: 'Além do urânio', ano: '1940', proj: 'n', alvo: [92, 238], E: 2.5e-8, prod: [93, 239],
      txt: 'Por muito tempo o urânio foi o fim da tabela. Edwin McMillan e Philip Abelson passaram do limite. Depois do disparo, espere decair.',
      fim: 'O urânio engoliu um nêutron e, minutos depois, virou netúnio: o primeiro elemento além do urânio.'},

    {id: 'fusao', nivel: 'energia', nome: 'A energia das estrelas', ano: 'o sonho da energia limpa', proj: 'd', alvo: [1, 3], E: .1, prod: [2, 4],
      txt: 'Junte dois tipos de hidrogênio pesado: deutério e trítio. É a fusão mais fácil de fazer na Terra, prima da que acende o Sol.',
      fim: 'Eles se fundiram em hélio, e saiu muito mais energia do que entrou em cada batida. O difícil é fazer isso o tempo todo: é o que as usinas de fusão tentam conseguir.'},
    {id: 'fissao', nivel: 'energia', nome: 'Partir o urânio', ano: '1938', proj: 'n', alvo: [92, 235], E: 2.5e-8, prod: [56, 141],
      txt: 'Otto Hahn e Fritz Strassmann viram bário onde só havia urânio. Lise Meitner e Otto Frisch explicaram: o núcleo tinha rachado ao meio!',
      fim: 'O urânio se partiu em bário e criptônio e soltou 3 nêutrons, que podem partir outros átomos. É essa corrente, bem controlada, que gera luz nas usinas como as de Angra.'},

    {id: 'mendelevio', nivel: 'extremo', nome: 'Um átomo de cada vez', ano: '1955', proj: 'alfa', alvo: [99, 253], E: 41, prod: [101, 256],
      txt: 'O alvo tinha tão pouco einstênio que era invisível. A equipe de Berkeley criou o elemento 101 átomo por átomo.',
      fim: 'Mendelévio! Naquela primeira experiência apareceram só 17 átomos. O nome homenageia Mendeleiev, criador da tabela periódica.'},
    {id: 'nihonio', nivel: 'extremo', nome: 'O elemento do Japão', ano: '2004', proj: 'zn70', alvo: [83, 209], E: 350, prod: [113, 278],
      txt: 'Zinco (30 prótons) + bismuto (83 prótons) = 113! Na vida real, os cientistas japoneses conseguiram só 3 átomos em 9 anos.',
      fim: 'Você criou o nihônio, o primeiro elemento descoberto na Ásia. Espere decair e veja ele descer pela tabela soltando partículas alfa.'},
    {id: 'oganessonio', nivel: 'extremo', nome: 'O último da tabela', ano: '2002 a 2005', proj: 'ca48', alvo: [98, 249], E: 251, prod: [118, 294],
      txt: 'Cálcio (20) + califórnio (98) = 118. É o elemento mais pesado já criado. Na vida real, foram meses de feixe para poucos átomos.',
      fim: 'Oganessônio! Ele dura menos de um milésimo de segundo. O 119 e o 120 já foram tentados, mas ninguém conseguiu ainda.'}
  ];

  /* ---------------- moléculas e feixe de elétrons ----------------
     Os elétrons quebram ligações entre átomos, mas não mudam o núcleo: os átomos continuam os mesmos.
     eV = energia da ligação mais fácil de quebrar · r/p = moléculas do catálogo · extra = produto fora do catálogo */
  D.MOLECULAS = [
    {id: 'agua', eV: 5.1, r: {agua: 2}, p: {h2: 1, h2o2: 1}, titulo: 'A água se quebrou!',
      txt: 'O feixe arrancou hidrogênios da água. Os pedaços se juntaram de outro jeito: gás hidrogênio e água oxigenada.', uso: 'Isso acontece na água que refrigera os reatores nucleares, e os engenheiros precisam controlar.'},
    {id: 'o2', eV: 5.2, r: {o2: 3}, p: {o3: 2}, titulo: 'Oxigênio virou ozônio!',
      txt: 'O feixe separou os pares de oxigênio, e os átomos soltos se agarraram a outros pares, formando trios.', uso: 'Perto de máquinas de feixe de elétrons dá para sentir o cheiro de ozônio. Por isso a sala precisa de exaustor.'},
    {id: 'ar', nome: 'Ar (nitrogênio + oxigênio)', eV: 5.2, r: {n2: 1, o2: 1}, p: {no: 2}, titulo: 'O ar formou óxido nítrico!',
      txt: 'Nitrogênio e oxigênio se ignoram no ar comum, mas o feixe quebra os dois e eles se misturam.', uso: 'Raios de tempestade fazem a mesma coisa e ajudam a adubar o solo.'},
    {id: 'ch4', eV: 4.5, r: {ch4: 2}, p: {etano: 1, h2: 1}, titulo: 'Dois metanos viraram etano!',
      txt: 'Cada metano perdeu um hidrogênio. Os carbonos ficaram com uma "mão" livre e se seguraram um no outro.', uso: 'Reações assim, causadas por radiação do espaço, criam moléculas maiores em Titã, a lua de Saturno.'},
    {id: 'etano', eV: 4.3, r: {etano: 1}, p: {etileno: 1, h2: 1}, titulo: 'Etano virou etileno!',
      txt: 'O etano perdeu dois hidrogênios, e os carbonos passaram a se segurar com duas mãos (ligação dupla).', uso: 'O etileno é a matéria-prima do plástico mais usado do mundo.'},
    {id: 'etileno', eV: 2.8, r: {etileno: 1}, p: {}, extra: {f: '(C₂H₄)ₙ', nome: 'Polietileno (plástico)', igual: 'etileno'}, titulo: 'O gás virou plástico!',
      txt: 'O feixe abriu a ligação dupla, e milhares de moléculas se deram as mãos numa corrente comprida: polietileno.', uso: 'Na indústria, feixes de elétrons deixam o plástico mais resistente: fios elétricos, canos de água quente e até pneus passam por isso.'},
    {id: 'co2', eV: 5.5, r: {co2: 2}, p: {co: 2, o2: 1}, titulo: 'O gás carbônico se partiu!',
      txt: 'Cada molécula soltou um oxigênio e virou monóxido de carbono. Os oxigênios soltos formaram pares.', uso: 'Cientistas estudam isso para reaproveitar o gás carbônico das fábricas.'},
    {id: 'nh3', eV: 4.6, r: {nh3: 2}, p: {n2: 1, h2: 3}, titulo: 'A amônia se desmontou!',
      txt: 'Os hidrogênios se soltaram do nitrogênio e tudo voltou aos gases de onde a amônia nasceu.', uso: 'É o caminho inverso do processo que fabrica adubo.'},
    {id: 'n2o', eV: 1.7, r: {n2o: 2}, p: {n2: 2, o2: 1}, titulo: 'O gás hilariante se desfez!',
      txt: 'O oxigênio dessa molécula está preso por um fio. Com pouca energia ele já se solta.', uso: 'Como a quebra é fácil de medir, esse gás já foi usado para medir doses de radiação.'},
    {id: 'hcl', eV: 4.4, r: {hcl: 2}, p: {h2: 1, cl2: 1}, titulo: 'O ácido voltou a ser gás!',
      txt: 'O feixe separou o hidrogênio do cloro, e cada um achou um par igual.', uso: 'Mostra que nenhuma ligação é para sempre: basta energia suficiente.'},
    {id: 'metanol', eV: 4.1, r: {metanol: 2}, p: {h2: 1}, extra: {f: 'C₂H₆O₂', nome: 'Etilenoglicol'}, titulo: 'Dois metanóis se juntaram!',
      txt: 'Cada metanol perdeu um hidrogênio do lado do carbono, e os dois pedaços se uniram em uma molécula maior.', uso: 'O etilenoglicol é o líquido que não deixa o radiador do carro congelar. Em nuvens geladas do espaço, a radiação cria moléculas assim.'},
    {id: 'agcl', eV: 3.2, r: {agcl: 2}, p: {cl2: 1}, extra: {f: '2 Ag', nome: 'Prata metálica', atomos: {Ag: 2}}, titulo: 'Apareceu prata!',
      txt: 'O feixe devolveu os elétrons à prata. O pó branco escurece porque surgem grãozinhos de metal.', uso: 'É o mesmo princípio das chapas de raio X antigas e do filme fotográfico.'}
  ];

  /* desenho das moléculas no telão: átomo x y (o tamanho 1 é uma ligação) */
  D.DESENHO = {
    h2: 'H-.4,0 H.4,0', o2: 'O-.5,0 O.5,0', n2: 'N-.45,0 N.45,0', cl2: 'Cl-.6,0 Cl.6,0', o3: 'O0,-.3 O-.85,.3 O.85,.3', agua: 'O0,-.15 H-.72,.42 H.72,.42', h2o2: 'O-.5,0 O.5,0 H-.95,-.65 H.95,.65',
    no: 'N-.5,0 O.5,0', ch4: 'C0,0 H-.8,-.3 H.8,-.3 H-.35,.75 H.35,-.85', etano: 'C-.55,0 C.55,0 H-1.1,-.6 H-1.1,.6 H-.45,-.95 H1.1,-.6 H1.1,.6 H.45,.95',
    etileno: 'C-.5,0 C.5,0 H-1.05,-.65 H-1.05,.65 H1.05,-.65 H1.05,.65', co2: 'C0,0 O-1,0 O1,0', co: 'C-.5,0 O.5,0', nh3: 'N0,-.15 H-.75,.35 H.75,.35 H0,.75', n2o: 'N0,0 N-1,0 O1,0', hcl: 'H-.6,0 Cl.4,0',
    metanol: 'C-.55,0 O.55,0 H-1.1,-.6 H-1.1,.6 H-.45,-.95 H1.05,.6', agcl: 'Ag-.6,0 Cl.6,0', etilenoglicol: 'C-.55,0 C.55,0 O-1.3,-.6 O1.3,.6 H-1.95,-.1 H1.95,.1 H-.6,.9 H-1.05,.65 H.6,-.9 H1.05,-.65',
    polietileno: 'C-2,.25 C-1,-.25 C0,.25 C1,-.25 C2,.25 H-2,1 H-1,-1 H0,1 H1,-1 H2,1', prata: 'Ag-.55,0 Ag.55,0'
  };

  /* palavras novas para o Dicionário e os botões "?" */
  D.GLOSSARIO = [
    ['Acelerador de partículas', 'Uma máquina que empurra partículas (como prótons) com eletricidade até ficarem rapidíssimas e depois bate com elas em um alvo. Ímãs fortes fazem a curva. Existe pequeno, em hospital, e gigante, como o LHC, com 27 km de volta.'],
    ['Transmutação', 'Quando um elemento vira outro porque o número de prótons do núcleo mudou. Nenhuma reação química consegue fazer isso: é preciso mexer no núcleo.'],
    ['MeV (energia do feixe)', 'A medida da "força" da partícula. 1 MeV é a energia que um elétron ganha com 1 milhão de volts. É pouquíssimo para nós, mas enorme para um átomo.'],
    ['Barreira elétrica', 'Núcleos têm carga positiva e se empurram, como dois ímãs virados do lado errado. A partícula só entra se vier rápido o bastante para vencer esse empurrão.'],
    ['Meia-vida', 'O tempo que leva para metade dos átomos radioativos se desfazer. Pode ser menos de um segundo ou bilhões de anos.'],
    ['Decaimento', 'Quando um núcleo instável solta uma partícula para se acalmar. Muitas vezes ele vira outro elemento.'],
    ['Partícula alfa', 'Dois prótons e dois nêutrons grudados: é o núcleo do hélio. Quando um núcleo solta uma, anda duas casas para trás na tabela.'],
    ['Decaimento beta', 'Um nêutron vira próton (ou o contrário) dentro do núcleo. O peso quase não muda, mas o elemento anda uma casa na tabela.'],
    ['Fissão', 'Quando um núcleo pesado se parte em dois menores e solta muita energia. É o que acontece nas usinas nucleares.'],
    ['Fusão nuclear', 'Quando dois núcleos leves se juntam em um maior e soltam muita energia. É o que faz o Sol brilhar.'],
    ['Feixe de elétrons', 'Um jato de elétrons rápidos. Ele quebra as ligações entre os átomos e muda a molécula, mas os átomos continuam os mesmos.']
  ];
  if (TP.GLOSSARIO) D.GLOSSARIO.forEach(g => { if (!TP.GLOSSARIO.some(x => x[0] === g[0])) TP.GLOSSARIO.push(g); });
})();
