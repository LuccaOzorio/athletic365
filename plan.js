'use strict';
const PLAN = {
  start:'2026-12-21', end:'2028-01-02',
  phases:[
    {id:0,n:'Preparação',a:'2026-12-21',b:'2027-01-03',kcal:2500,sets:2,rir:'3',note:'Testes iniciais em dias separados. 2 séries por exercício.'},
    {id:1,n:'Base',a:'2027-01-04',b:'2027-02-07',kcal:2500,rir:'2',note:'Técnica e constância. RIR 3 na semana de 04/01.'},
    {id:2,n:'Recomposição',a:'2027-02-08',b:'2027-05-09',kcal:2300,rir:'1–3',note:'Déficit leve. Férias de fevereiro: até 5–6 sessões, no máximo 30% mais séries.'},
    {id:3,n:'Férias de maio',a:'2027-05-10',b:'2027-05-30',kcal:2700,rir:'1–3',note:'11 a 24/05: 5–6 sessões. Depois, semana com metade das séries.'},
    {id:4,n:'Músculo e força',a:'2027-05-31',b:'2027-08-29',kcal:2750,rir:'1–3',note:'Prioridade: ombros, braços e costas. Se a cintura subir 2 cm, voltar à manutenção.'},
    {id:5,n:'Definição',a:'2027-08-30',b:'2027-11-28',kcal:2200,rir:'1–3',note:'Manter cargas. Perder no máximo 0,5–0,7% do peso por semana.'},
    {id:6,n:'Consolidação',a:'2027-11-29',b:'2028-01-02',kcal:2600,rir:'2',note:'Manter e repetir os testes.'}
  ],
  week:{1:'A',2:'B',3:'run',4:'C',5:'D',6:'run',0:'rest'},
  sessions:{A:'Tronco A',B:'Pernas A',C:'Tronco B',D:'Pernas B'},
  // [id, nome, séries, repMin, repMax, descanso(s), cargaInicial, instrução, incremento]
  ex:{
    A:[['flexexp','Flexão explosiva com mãos no banco',3,5,5,60,null,'Rápido e sem cansar',0],
       ['supino','Supino reto com barra',3,6,8,150,24,'Escápulas juntas, pés firmes. Carga por lado, sem a barra.',2.5],
       ['puxada','Puxada na frente',3,8,10,120,60,'Cotovelos em direção às costelas',2.5],
       ['desenv','Desenvolvimento sentado',3,8,10,120,null,'Lombar apoiada',2.5],
       ['remapoio','Remada com peito apoiado',3,8,10,120,null,'Sem tirar o peito do apoio',2.5],
       ['latcabo','Elevação lateral no cabo',3,12,15,60,null,'Sem balanço',2.5],
       ['roscainc','Rosca inclinada',3,8,12,60,null,'Braço estendido embaixo',1],
       ['corda','Tríceps corda',3,10,15,60,null,'Cotovelos parados',2.5]],
    B:[['salto','Salto vertical no chão',3,4,4,60,null,'Aterrissar suave e parar entre saltos',0],
       ['agacha','Agachamento livre',3,5,8,180,47,'Pés inteiros no chão. Carga por lado, sem a barra.',2.5],
       ['flexmesa','Mesa flexora',3,10,12,90,null,'Descida controlada',2.5],
       ['leg','Leg press',3,10,15,120,null,'Sem tirar o quadril do banco',5],
       ['pantpe','Panturrilha em pé',4,10,15,60,null,'Pausa embaixo',5],
       ['crunch','Crunch na polia',3,10,15,60,null,'Enrolar o tronco',2.5],
       ['farmer','Caminhada do fazendeiro (segundos)',3,30,45,90,null,'Tronco ereto',2]],
    C:[['barra','Barra fixa (auxílio se preciso)',3,4,8,150,null,'Braços estendidos embaixo',0],
       ['incl','Supino inclinado com halteres',3,8,10,120,24,'Descer controlado. Carga por halter.',2],
       ['rembaixa','Remada baixa',3,10,12,90,null,'Sem jogar o tronco',2.5],
       ['crucif','Crucifixo na máquina',2,12,15,60,null,'Amplitude confortável',2.5],
       ['lathalt','Elevação lateral com halteres',4,12,20,60,null,'Até a altura dos ombros',1],
       ['inverso','Crucifixo inverso',3,15,20,60,null,'Movimento pelos ombros',2.5],
       ['martelo','Rosca martelo',3,10,12,60,null,'Punho neutro',1],
       ['frances','Tríceps francês',3,10,12,60,null,'Alongar sem dor no cotovelo',1]],
    D:[['stiff','Stiff',3,6,8,150,25,'Quadril para trás, coluna neutra. Carga por lado, sem a barra.',2.5],
       ['bulgaro','Agachamento búlgaro com apoio (por perna)',2,8,10,90,null,'Apoie uma mão para não desequilibrar',2],
       ['extensora','Cadeira extensora',3,12,15,60,null,'Pausa em cima',2.5],
       ['flexora','Cadeira ou mesa flexora',3,10,15,90,null,'Sem impulso',2.5],
       ['pantsent','Panturrilha sentado',4,12,20,60,null,'Amplitude completa',5],
       ['elevpernas','Elevação de pernas',3,8,15,60,null,'Enrolar a pelve',0],
       ['pallof','Pallof press (por lado)',3,10,10,45,null,'Não deixar o tronco girar',2.5]]
  },
  // kcal, P, C, G por 100 g/ml ou por unidade (u:1)
  foods:{
    leite:['Leite (ml)',61,3.1,4.7,3.3], aveia:['Aveia',394,14,67,8.5], banana:['Banana',98,1.3,26,.1], maca:['Maçã',56,.3,15,0], laranja:['Laranja',47,1,11.5,.1], mamao:['Mamão',40,.5,10,.1],
    pao:['Pão de forma integral',253,9.4,50,3.7], mucarela:['Muçarela',330,22.6,3,25.2], ovo:['Ovo (un.)',72,6.5,.5,4.8,1], arroz:['Arroz cozido',128,2.5,28,.2], batatadoce:['Batata-doce cozida',77,.6,18,.1],
    batata:['Batata cozida',52,1.2,12,0], macarrao:['Macarrão cozido',150,5,30,1], feijao:['Feijão cozido',76,4.8,13.6,.5], carne:['Carne magra pronta',219,36,0,7], frango:['Frango grelhado',159,32,0,2.5], peixe:['Peixe grelhado',128,26,0,2.7],
    salada:['Salada/legumes',20,1,4,0], azeite:['Azeite',884,0,0,100], whey:['Whey',400,77,10,7], iogurte:['Iogurte natural',51,4.1,1.9,3], granola:['Granola',425,10,68,13], pacoca:['Paçoca ou bombom (un.)',105,3,10,6,1]
  },
  meals:[
    {id:'cafe',t:'08:00',n:'Café no trabalho',i:[['leite',200],['aveia',40],['banana',100]]},
    {id:'pre',t:'10:00',n:'Pré-treino',i:[['pao',50],['mucarela',30],['maca',130]]},
    {id:'almoco',t:'12:15',n:'Almoço pós-treino',i:[['arroz',250],['feijao',140],['carne',100],['salada',150],['azeite',8]]},
    {id:'lanche',t:'15:30',n:'Lanche',i:[['whey',30],['granola',40],['banana',100]]},
    {id:'jantar',t:'20:00',n:'Jantar',i:[['arroz',150],['feijao',100],['ovo',2],['salada',150],['azeite',8],['laranja',150]]},
    {id:'doce',t:'livre',n:'Doce',i:[['pacoca',1]]}
  ],
  // ajustes por fase: "refeição:índice": quantidade
  adjust:{2:{'doce:0':0,'almoco:0':170},3:{'almoco:0':350,'cafe:2':200},4:{'almoco:0':350,'cafe:1':60,'jantar:0':200},5:{'doce:0':0,'almoco:0':200,'lanche:1':20,'jantar:4':0},6:{'almoco:0':330}},
  swaps:{carne:{frango:1.1,peixe:1.3,ovo:.04},frango:{carne:.91},arroz:{batatadoce:1.5,batata:2,macarrao:.8},ovo:{carne:25},whey:{iogurte:8},banana:{maca:1.3,mamao:2,laranja:1.5},maca:{banana:.75,laranja:1.2,mamao:1.4},laranja:{banana:.6,mamao:1.2,maca:.85}},
  shopping:[['Arroz cru','1 kg'],['Feijão cru','700 g'],['Carne magra crua','1 kg'],['Ovos','14'],['Leite','1,5 L'],['Muçarela','210 g'],['Pão integral','1 pacote'],['Aveia','280 g'],['Granola','280 g'],['Whey','210 g'],['Banana','14'],['Maçã','7'],['Laranja','7'],['Tomate, folhas e legumes','2 kg'],['Azeite','120 ml'],['Paçoca ou bombom','7']]
};
