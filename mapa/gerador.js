/* Gerador da maquete do Ecos.
   Tudo sai de uma semente: o mapa é sempre o mesmo, em qualquer aparelho.
   Convenção (a mesma do mapa antigo): x = leste, y = norte, z = altura. No 3D vira (x, z, -y).
   Ângulos em graus no texto e em radianos no código; a = 0 é o norte e cresce para o leste. */
(function(glob){
'use strict';
const PI=Math.PI,TAU=PI*2,D=PI/180;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function semente(s){return function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const R=semente(20261215);
const rnd=(a,b)=>a+R()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+.9999)),pk=a=>a[Math.floor(R()*a.length)],ch=p=>R()<p;
function h2(x,y){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
function vn(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=h2(ix,iy),b=h2(ix+1,iy),c=h2(ix,iy+1),d=h2(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;}
const fbm=(x,y)=>vn(x,y)*.55+vn(x*2.03,y*2.03)*.28+vn(x*4.1,y*4.1)*.17;
const hyp=Math.hypot;
const XY=(r,a)=>[r*Math.sin(a),r*Math.cos(a)];

/* formas e classes de material (o visual.js usa os mesmos números) */
const F={BOX:0,CIL:1,CONE:2,DOME:3,ARCO:4,TELHA:5,BARRIL:6,CAPS:7,AFIL:8,ANEL:9,PEDRA:10,ESF:11,BSEG:12};
const C={PROP:0,TIJOLO:3,CONCRETO:4,RUINA:5,REBOCO:6,CHAPA:7,RUINAC:8,EMISS:9,BRANCO:10,BRANCOB:11,MADEIRA:13};

/* medidas do mundo */
const W={RC:31,RB0:33.2,RB1:114,PORTAO:180*D,SERVICO:90*D};
const ANEIS=[];[38,47.5,57,67,77.5,88,98.5,109].forEach((r,k)=>ANEIS.push({r,A:rnd(.7,1.5),m:pk([2,3,4,5,6,7]),p:rnd(0,TAU),w:k%3===0?1.5:1.05}));
const ringR=(k,a)=>{const q=ANEIS[k];return q.r+q.A*Math.sin(q.m*a+q.p);};
const AVA=[];for(let s=0;s<12;s++)AVA.push({a0:s*30*D,w:s===6?2.5:s===3?1.7:s===0?1.5:.9});
const avA=(a0,r)=>a0+.016*Math.sin(r*.085+a0*5);

/* terreno: plano até a beira dos Blocos, depois dunas, crateras e morros ao longe */
const CRATERAS=[];
for(let i=0;i<46;i++){const r=rnd(128,520),a=rnd(0,TAU),[x,y]=XY(r,a);CRATERAS.push({x,y,R:rnd(5,22),d:rnd(1.2,5)});}
CRATERAS.push({x:-60,y:-128,R:11,d:3.2},{x:70,y:140,R:14,d:3.8});
/* plano da Terra Queimada: os marcos e os quarteirões precisam de chão quase plano */
const MARCOS=[
  {tipo:6,x:XY(178,132*D)[0],y:XY(178,132*D)[1],R:30,esc:1,rot:-132*D,cor:0x9c8e80},
  {tipo:7,x:XY(196,283*D)[0],y:XY(196,283*D)[1],R:27,esc:1.05,rot:.5,cor:0xa89a8a},
  {tipo:8,x:XY(166,160*D)[0],y:XY(166,160*D)[1],R:24,esc:1,rot:-160*D,cor:0x9a8a7c},
  {x:XY(214,347*D)[0],y:XY(214,347*D)[1],R:36}     /* a grande cratera de guerra */
];
CRATERAS.push({x:MARCOS[3].x,y:MARCOS[3].y,R:30,d:9});
const QUADRA=10,RUA=3.2,QUARTEIROES=[];
for(let k=0;k<4000&&QUARTEIROES.length<15;k++){
  const r=rnd(144,245),a=rnd(0,TAU),[x,y]=XY(r,a),nx=ri(3,5),ny=ri(2,4),hw=nx*QUADRA/2,hh=ny*QUADRA/2,R0=hyp(hw,hh);
  if(MARCOS.some(m=>hyp(x-m.x,y-m.y)<m.R+R0))continue;
  if(QUARTEIROES.some(q=>hyp(x-q.x,y-q.y)<q.R*.82+R0*.82))continue;
  if(hyp(x-XY(122,52*D)[0],y-XY(122,52*D)[1])<24+R0)continue;
  QUARTEIROES.push({x,y,nx,ny,hw,hh,R:R0,th:rnd(0,TAU)});
}
const noQuarteirao=(x,y,folga)=>QUARTEIROES.some(q=>{const dx=x-q.x,dy=y-q.y,c=Math.cos(q.th),s=Math.sin(q.th);return Math.abs(dx*c+dy*s)<q.hw+folga&&Math.abs(-dx*s+dy*c)<q.hh+folga;});
function alt(x,y){
  const r=hyp(x,y);if(r<112)return 0;
  const k=sm(112,170,r);
  let h=((fbm(x*.011+3,y*.011)-.42)*16+(fbm(x*.04,y*.04+9)-.5)*3.4)*k;
  h+=sm(380,900,r)*(fbm(x*.004+40,y*.004)*70+fbm(x*.01,y*.01)*14);
  for(let i=0;i<CRATERAS.length;i++){const c=CRATERAS[i],d=hyp(x-c.x,y-c.y);if(d<c.R*1.7){const u=d/c.R;h+=-c.d*(1-u*u)*(u<1?1:0)+c.d*.35*Math.exp(-Math.pow((u-1.05)/.28,2));}}
  /* chão quase plano onde há marcos e quarteirões */
  for(let i=0;i<3;i++){const m=MARCOS[i];h*=sm(m.R*.8,m.R*1.5,hyp(x-m.x,y-m.y));}
  for(const q of QUARTEIROES){const d=hyp(x-q.x,y-q.y);if(d<q.R+10)h*=.12+.88*sm(q.R-2,q.R+10,d);}
  return h;
}

const G={};
let MUDO=false;const TORRES=[];
function add(f,c,x,y,z,sx,sy,h,rot,cor,bl,o){if(MUDO)return;o=o||{};
  (G[f+'|'+c+'|'+(o.seg||0)]=G[f+'|'+c+'|'+(o.seg||0)]||[]).push([x,y,z,sx,sy,h,rot,cor,bl||0,o.tw||0,o.bd||0,o.tx||0,o.tz||0]);}
const SAIDA={povoRaiz:[],fogos:[],chamines:[],sirenes:[],holofotes:[],fabricas:[],lampadas:[],lampadasC:[],farois:[],marcas:[],povo:[],drones:[],trens:[],arvores:[],ruinas:[],corticos:[],pecas:[],cartazes:[],cozinhas:[],raizFogos:[],lotes:[],telas:[]};

/* ---------- paletas ---------- */
const BRANCOS=[0xf4f1ea,0xece9e1,0xf8f6f1,0xe3e1da,0xf1eee6];
const TIJOLOS=[0x92503a,0x9d5a3d,0x82442f,0xa56a42,0x74402f,0x8a4f3d];
const REBOCOS=[0xb99b73,0xa68a6a,0x9a8f7c,0xb48b66,0x8f8472,0xc0a888,0x9b7a62];
const CHAPAS=[0x7e6f62,0x8a7a68,0x6a5d52,0x8f6a4c,0x705c4a];
const CARVAO=[0x1b1613,0x241d19,0x2d241f,0x171210,0x35291f];
const CINZAS=[0x4a423c,0x585049,0x3b3530,0x625a50];

/* =======================================================
   CIDADE 1: torres brancas, curvas, pontes e jardins
   ======================================================= */
function torreBranca(r,a,hmin,hmax,anel){
  const [x,y]=XY(r,a),rot=-a,h=rnd(hmin,hmax),cor=pk(BRANCOS);
  const tipo=ri(0,5);
  if(tipo===0){/* lâmina torcida */
    const w=rnd(2.4,3.6);add(F.BSEG,C.BRANCO,x,y,0,w,w*rnd(.8,1.2),h,rot,cor,0,{tw:rnd(-.9,.9)*(ch(.5)?1:-1)});
    add(F.BOX,C.BRANCOB,x,y,0,w*1.5,w*1.5,1.1,rot,cor,0);
    add(F.ANEL,C.EMISS,x,y,h-.1,w*1.05,w*1.05,.3,0,0xdfeaff,0);
  }else if(tipo===1){/* cilindro afilado */
    const d=rnd(2.6,4.2);add(F.AFIL,C.BRANCO,x,y,0,d,d,h,rot,cor,0,{tw:rnd(-.5,.5)});
    add(F.CIL,C.BRANCOB,x,y,0,d*1.5,d*1.5,1.2,rot,cor,0);
    add(F.CONE,C.BRANCOB,x,y,h,d*.3,d*.3,rnd(2,5),0,0xf8f6f1,0);
    SAIDA.farois.push([x,y,h+rnd(2,5),1]);
  }else if(tipo===2){/* cápsula */
    const d=rnd(2.2,3.2);add(F.CAPS,C.BRANCO,x,y,0,d,d,h,rot,cor,0);add(F.CIL,C.BRANCOB,x,y,0,d*1.6,d*1.6,1,rot,cor,0);
  }else if(tipo===3){/* escalonada, com jardins nos terraços */
    const w=rnd(4,6),d=rnd(3,4.5);let z=0,k=ri(3,4),hh=h/k*1.2,ww=w,dd=d;
    for(let i=0;i<k;i++){add(F.BOX,C.BRANCO,x,y,z,ww,dd,hh,rot,pk(BRANCOS),0,{bd:1});
      for(let t=0;t<ri(2,4);t++){const [tx,ty]=XY(r+rnd(-dd*.3,dd*.3),a+rnd(-.5,.5)*ww*.8/r);SAIDA.arvores.push([tx,ty,z+hh,rnd(.5,.9)]);}
      z+=hh;ww*=.74;dd*=.78;hh*=.85;}
    SAIDA.farois.push([x,y,z+.4,0]);
  }else if(tipo===4){/* minarete duplo ligado por ponte */
    const d=rnd(1.8,2.6),g=rnd(3.4,5),[x1,y1]=XY(r,a-g/2/r),[x2,y2]=XY(r,a+g/2/r);
    add(F.AFIL,C.BRANCO,x1,y1,0,d,d,h,rot,cor,0);add(F.AFIL,C.BRANCO,x2,y2,0,d,d,h*rnd(.8,1.1),rot,cor,0);
    const zb=h*rnd(.45,.65);add(F.BOX,C.BRANCOB,x,y,zb,g,.9,.55,rot,0xeeeeee,0,{bd:1});
    add(F.ANEL,C.EMISS,x,y,zb-.05,g*.95,.9,.08,rot,0xcfe6ff,0,{bd:1});
  }else{/* crescente: laje longa que acompanha o anel */
    const arc=rnd(8,13);add(F.BOX,C.BRANCO,x,y,0,arc,rnd(2,2.8),h*.7,rot,cor,0,{bd:1});
    add(F.BOX,C.BRANCOB,x,y,h*.7,arc*.8,1.5,h*.22,rot,pk(BRANCOS),0,{bd:1});
    SAIDA.farois.push([x,y,h*.92+.3,0]);
  }
  if(anel&&ch(.5)){const w=rnd(3.2,4.5);add(F.ANEL,C.EMISS,x,y,h*rnd(.5,.8),w,w,.2,0,0xdff0ff,0);}
  TORRES.push({x,y,r,a,h,tipo,rot,cor});
}
function cidade(){
  /* anéis de torres */
  const LAD=[{r:9.6,n:7,h:[15,28]},{r:15.2,n:12,h:[11,23]},{r:21.6,n:16,h:[7,16]},{r:26.8,n:19,h:[3,8]}];
  const livre=(a,w)=>{const d=a=>Math.abs(((a%TAU)+TAU+PI)%TAU-PI);return d(a)>w&&d(a-PI)>w&&d(a-PI/2)>w*.8&&d(a-PI*1.5)>w*.8;};
  LAD.forEach((L,ri_)=>{const ph=rnd(0,1);
    for(let i=0;i<L.n;i++){const a=(i+ph+rnd(-.16,.16))/L.n*TAU,r=L.r+rnd(-.7,.7);
      if(!livre(a,(L.r<12?2.8:4.2)/r))continue;
      if(hyp(...[0,1].map(k=>XY(r,a)[k]-XY(9.8,0)[k]))<5.5)continue;
      if(hyp(...[0,1].map(k=>XY(r,a)[k]-XY(9.6,235*D)[k]))<6.5)continue;
      /* o desenho antigo só consome o sorteio (o resto do mapa não muda); o prédio novo entra em cidadeRica() */
      const na=SAIDA.arvores.length,nf=SAIDA.farois.length;MUDO=true;torreBranca(r,a,L.h[0],L.h[1],ri_<3);MUDO=false;SAIDA.arvores.length=na;SAIDA.farois.length=nf;}
  });
  /* pontes elevadas entre as torres do anel 2 e anel viário elevado */
  for(let i=0;i<12;i++)if(ch(.7)){const a=(i+.5)/12*TAU+.04,r=15.2;if(!livre(a,2.2/r))continue;add(F.BOX,C.BRANCOB,...XY(r,a),rnd(7,11),rnd(.55,.8),.3,-a,0xf1efe9,0,{bd:1});}
  /* anel de serviço: galpões baixos encostados na muralha */
  for(let i=0;i<22;i++){const a=(250+i*5.1)*D,r=27.8+rnd(-.5,.5);if(!livre(a,3/r))continue;const [x,y]=XY(r,a);add(F.BOX,C.BRANCOB,x,y,0,rnd(3.4,4.6),rnd(1.6,2.4),rnd(1.2,2.6),-a,pk([0xd9d6cf,0xcfccc4,0xe3e0d9]),0,{bd:1});}
  /* árvores nas avenidas e na praça: só a cidade tem verde */
  for(let k=0;k<70;k++){const side=k%2?1:-1,r=rnd(4.5,29),[x,y]=XY(r,k%4<2?0:PI);SAIDA.arvores.push([x+side*rnd(1.9,2.5),y,0,rnd(.7,1.2)]);}
  for(let k=0;k<26;k++){const a=k/26*TAU,[x,y]=XY(5.6,a);SAIDA.arvores.push([x,y,.8,rnd(.6,.9)]);}
  /* postes de luz brancos */
  for(let r=6.5;r<29;r+=2.6)for(const s of[-1,1])for(const a of[0,PI]){const [x,y]=XY(r,a),px=x+s*1.75;add(F.CIL,C.BRANCOB,px,y,0,.08,.08,1.7,0,0xe8e6e0,0);SAIDA.lampadasC.push([px,y,1.75,R()]);}
  /* anel elevado e trem: o visual.js desenha o anel; aqui só os vagões */
  for(let i=0;i<4;i++)SAIDA.trens.push({r:14,y:6.2,a:i*1.57+.2,v:.55,n:3});
  for(let i=0;i<3;i++)SAIDA.trens.push({r:23.4,y:5.0,a:i*2.1,v:-.45,n:2});
  for(const [rr,zz] of [[14,6.2],[23.4,5.0]])for(let k=0;k<24;k++){const [cx,cy]=XY(rr,(k+.5)/24*TAU);add(F.CIL,C.BRANCOB,cx,cy,0,.7,.7,zz-.3,0,0xf1efe9,0);}
  /* drones brancos rondando */
  for(let i=0;i<46;i++)SAIDA.drones.push({r:rnd(4,30),y:rnd(9,34),a:rnd(0,TAU),v:rnd(.05,.16)*(ch(.5)?1:-1),f:R()});
}

/* =======================================================
   MURALHA, TORRES DE VIGIA E PORTÕES
   ======================================================= */
function muralha(){
  for(let k=0;k<12;k++){const a=(k*30+15)*D,[x,y]=XY(30.6,a);
    SAIDA.holofotes.push([x,y,17.5]);
    SAIDA.sirenes.push([x,y,19.2]);
  }
  /* pilares e viga dos portões */
  for(const [ag,w,hh] of [[180,3.8,15],[90,2.8,11]]){const a=ag*D;
    add(F.BOX,C.EMISS,...XY(31.9,a),w*.9,.12,.3,-a,0xff5a14,0);
    if(ag===90)for(const s of[-1,1]){const [dx,dy]=XY(30.6,a+s*(w/4)/30.6);add(F.BOX,C.CONCRETO,dx,dy,0,w/2-.05,.5,hh-3.1,-a,0x302d2b,0);}
  }
}

/* a muralha por cima do muro liso: torres, contrafortes, ameias, estandartes e portais (sem sorteio) */
function muralhaNova(){
  const R0=30.6,poe=(n,a,r,sx,sy,sz)=>{const [x,y]=XY(r,a);SAIDA.pecas.push([n,x,y,0,PI-a,1,sx,sy,sz,0xf4f1ea]);};
  const perto=(g,c,f)=>Math.abs(((g-c+540)%360)-180)<f;
  const portao=(g,f)=>perto(g,180,f)||perto(g,90,f*.85);
  const numero=(tp,a,r,z,e)=>{const [x,y]=XY(r,a);SAIDA.cartazes.push([x,y,z,a,tp,e]);};
  for(let k=0;k<12;k++)poe('c_vigia',(k*30+15)*D,R0,1,1,1);
  for(let g=5;g<360;g+=10){if(perto(g%30,15,3)||portao(g,9))continue;poe('c_pilar',g*D,R0,1,1,1);}
  for(let i=0,n=96;i<n;i++){const g=(i+.5)*360/n;if(portao(g,8)||perto(g%30,15,4.2))continue;poe('c_parapeito',g*D,R0,TAU*31.1/n/2,1,1);}
  for(let g=0;g<360;g+=30){if(!portao(g,9))poe('c_estandarte',g*D,R0,1,1,1);}
  for(let s=0;s<12;s++){const g=s*30+22;if(portao(g,10))continue;numero(blocoDe(s)-1,g*D,R0+1.03,7.4,2.9);}
  poe('c_portao',PI,R0,1,1,1);poe('c_portao',PI/2,R0,.8,.85,.74);
  numero(12,PI,R0+1.5,13.5,2.3);
}

/* =======================================================
   OS BLOCOS: doze setores de cortiços, em ruas que curvam
   ======================================================= */
/* largura, fundo e altura de cada modelo de blender/blocos.py */
const CORTICOS=[{w:4.2,d:3.2,h:2.1},{w:4.2,d:3.4,h:2.9},{w:4.6,d:3.4,h:3.7},{w:4.6,d:3.6,h:5.2},{w:7.4,d:3.6,h:2.9},{w:7,d:3.6,h:3.9},{w:7.6,d:3.4,h:4.5},{w:5.4,d:3.6,h:5}];
const PAREDES=[0xd9a184,0xc7866a,0xb9745c,0xd8c6a2,0xc9b38e,0xbfa58c,0xa9a294,0xd4b07a,0xb8897a,0x9fa6a0,0xcdbb9f,0xab8468];
const INDUSTRIAS=['Energia','Água','Grãos','Tecidos','Metal','Construção','Montagem','Química','Alimentos','Madeira','Transporte','Remédios'];
const FAB_CELULA=3;
function blocoDe(s){return s===0?12:s;}
function limiteCel(c,a,fora){/* limite interno (fora=false) ou externo da célula c entre os anéis c e c+1 */
  if(c<0)return fora?ringR(0,a)-ANEIS[0].w-.2:W.RB0;
  if(c>=7)return fora?W.RB1:ringR(7,a)+ANEIS[7].w+.2;
  return fora?ringR(c+1,a)-ANEIS[c+1].w-.2:ringR(c,a)+ANEIS[c].w+.2;
}
function lote(s,c,a,rc,w,d,fila,rotRaio){
  const x0=XY(rc,a),[x,y]=x0,rot=-a,g=blocoDe(s);
  const inner=c<=1,mid=c>=2&&c<=4;
  let h=inner?rnd(3,7.4):mid?rnd(2.2,5.6):rnd(1.6,4);
  if(ch(.1))h*=1.4;
  /* escolhe o modelo de largura e altura mais parecidas */
  const serve=CORTICOS.map((m,i)=>({i,n:Math.abs(Math.log(w/m.w))*2.2+Math.abs(Math.log(h/m.h))+R()*.5})).sort((p,q)=>p.n-q.n);
  const tipo=serve[0].i,M=CORTICOS[tipo],sz=clamp(h/M.h,.84,1.3);
  const cor=pk(PAREDES);
  SAIDA.corticos.push([tipo,x,y,w*.97/M.w,d*.94/M.d,sz,rot+(rotRaio>0?PI:0),cor,g]);
  h=M.h*sz;
  if(ch(.13)){const [fx,fy]=XY(rc,a+rnd(-.3,.3)*w/rc);SAIDA.cozinhas.push([fx,fy,h+.3]);}
  /* cartazes da Cúpula e o número do Bloco, virados para a rua */
  if(w>4.2){const q=R(),frente=(z,tp,esc)=>{const [px,py]=XY(rc+rotRaio*(d*.47+.06),a+rnd(-.12,.12)*w/rc);SAIDA.cartazes.push([px,py,z,rotRaio>0?a:a+PI,tp,esc]);};
    if(q<.2)frente(rnd(1.35,1.7),12+ri(0,3),rnd(.9,1.2));else if(q<.36&&h>3)frente(h-.8,g-1,rnd(1,1.3));}
  SAIDA.lotes.push({x,y,a,rc,w,d,side:rotRaio,h});
}
function peca(nome,x,y,z,rot,bl,sx,sy,sz){SAIDA.pecas.push([nome,x,y,z||0,rot,bl||0,sx||1,sy||sx||1,sz||sx||1]);}
const PATIOS=s=>[{c:5,larg:26},{c:s===7?4:(s===5||s===6)?2:1,larg:13}];
/* corredor do passeio pelos Blocos: nada de rua em cima */
function naRota(x,y,folga){const r=hyp(x,y),a=((Math.atan2(x,y)/D)%360+360)%360,dif=(p,q)=>Math.abs(((p-q+540)%360)-180)*D*r;
  return (r>30&&dif(a,180)<2+folga)||(a>176&&a<213&&Math.abs(r-ringR(0,a*D))<1.4+folga)||(r>36&&r<62&&dif(a,210)<1.8+folga);}
function blocos(){
  const nLotes=[];
  for(let s=0;s<12;s++){
    const g=blocoDe(s),aIni=s*30*D,aFim=(s+1)*30*D;
    /* a fábrica ocupa um pedaço da célula do meio */
    const aFab=(s*30+15)*D,largFab=26;
    for(let c=-1;c<=7;c++){
      const linhas=c===-1||c===7?1:2;
      for(let ln=0;ln<linhas;ln++){
        let a=aIni,guard=0;
        while(guard++<400){
          const rIn0=limiteCel(c,a,false),rOut0=limiteCel(c,a,true),prof=rOut0-rIn0;if(prof<2.4)break;
          const rM0=(rIn0+rOut0)/2,aMin=avA(aIni,rM0)+(AVA[s].w+.9)/rM0;if(a<aMin)a=aMin;
          let d,rc,side;
          if(linhas===2){const dd=(prof-.9)/2;d=dd*rnd(.78,.98);if(ln===0){rc=rIn0+d/2+.05;side=-1;}else{rc=rOut0-d/2-.05;side=1;}}
          else{d=prof*rnd(.8,.97);rc=(rIn0+rOut0)/2;side=c<0?1:-1;}
          const w=rnd(3.4,9.6),da=w/rc;
                    const aFimLocal=aFim-(AVA[(s+1)%12].w+.9)/rc+(avA(aFim,rc)-aFim);
          if(a+da>aFimLocal){break;}
          if(c===FAB_CELULA&&Math.abs(a+da/2-aFab)<largFab/2/rc){a=aFab+largFab/2/rc;continue;}
          {const pt=PATIOS(s).find(p=>p.c===c&&Math.abs(a+da/2-aFab)<(p.larg/2)/rc+da/2);if(pt){a=aFab+(pt.larg/2+.2)/rc;continue;}}
          if(ch(.09)){const vao=rnd(1.3,1.9),am=a+(vao-.12)/2/rc,[vx,vy]=XY(rc,am);
            for(const z of[rnd(1.1,1.5),rnd(2,2.7)])if(ch(.7))peca('varal',vx+rnd(-.3,.3),vy+rnd(-.3,.3),z,-am,g,(vao+.3)/4,1,1);
            if(ch(.45))peca('passarela',vx,vy,rnd(1.6,2.4),-am,g,(vao+.35)/4,1,1);
            a+=vao/rc;continue;}
          lote(s,c,a+da/2,rc,w,d,ln,side);a+=da+.12/rc;
        }
      }
    }
    /* fábrica do Bloco */
    const rF=(ringR(FAB_CELULA,aFab)+ringR(FAB_CELULA+1,aFab))/2-1.2,[fx,fy]=XY(rF,aFab),rot=-aFab;
    add(F.BOX,C.CHAPA,fx,fy,0,largFab,7.6,5.6,rot,pk(CHAPAS),g,{bd:1});
    for(let k=0;k<4;k++){const [sx_,sy_]=XY(rF,aFab+(k-1.5)*6/rF);add(F.TELHA,C.CHAPA,sx_,sy_,5.6,5.8,7.7,1.8,rot,0x6a5b4e,g,{bd:1});}
    const ch1=XY(rF+1.5,aFab-8/rF),ch2=XY(rF+1.5,aFab+4/rF),ch3=XY(rF-1,aFab+10/rF);
    [ch1,ch2,ch3].forEach((p,i)=>{if(i===2&&ch(.5))return;const hh=rnd(11,16);add(F.CIL,C.TIJOLO,p[0],p[1],0,1.15,1.15,hh,0,pk(TIJOLOS),g);add(F.ANEL,C.PROP,p[0],p[1],hh-.4,1.5,1.5,.3,0,0x222222,g);SAIDA.chamines.push([p[0],p[1],hh]);});
    for(let k=0;k<3;k++){const [tx,ty]=XY(rF-2.6,aFab+(k-1)*7/rF);add(F.CIL,C.CHAPA,tx,ty,0,2.4,2.4,3.4,0,pk([0x6d6a62,0x5d6a70,0x7a6a55]),g);add(F.DOME,C.CHAPA,tx,ty,3.4,2.4,2.4,.9,0,0x77736a,g);}
    const [qx,qy]=XY(rF-4,aFab);add(F.BOX,C.PROP,qx,qy,0,4.2,.4,3.4,rot,0x1d1816,g);
    SAIDA.fabricas.push([g,aFab/D,rF-4.9]);
    const [sx2,sy2]=XY(rF,aFab+13/rF);add(F.CIL,C.PROP,sx2,sy2,0,.28,.28,9,0,0x333333,g);add(F.BOX,C.PROP,sx2,sy2,8.6,.7,.5,.5,rot,0x777777,g);SAIDA.sirenes.push([sx2,sy2,9.2]);
  }
  /* Bloco 7: a casa que esconde a HUB, por fora igual às outras */
  let melhor=null;for(const l of SAIDA.lotes){const aa=((l.a/D)%360+360)%360;if(aa>217&&aa<228&&l.rc>46&&l.rc<58&&l.w>6&&(!melhor||l.w>melhor.w))melhor=l;}
  if(!melhor)melhor=SAIDA.lotes[0];
  SAIDA.hub=[melhor.x,melhor.y,.6,melhor.rc,melhor.a];
    add(F.BOX,C.CONCRETO,melhor.x,melhor.y,0,melhor.w*1.04,melhor.d*1.04,.9,-melhor.a,0x4a4540,7,{seg:1,bd:1});
  add(F.ANEL,C.EMISS,melhor.x,melhor.y,.9,melhor.w*.9,melhor.d*.9,.12,-melhor.a,0xff5a14,7,{seg:1,bd:1});
  add(F.CIL,C.EMISS,melhor.x,melhor.y,.9,.5,.5,60,0,0xff7a2a,7,{seg:1});
}
function ruas(){
  /* postes de luz nas ruas dos anéis e nas avenidas; postes de alto-falante da Cúpula */
  for(let k=0;k<ANEIS.length;k++){const r0=ANEIS[k].r,n=Math.round(TAU*r0/9);
    for(let i=0;i<n;i++){const a=i/n*TAU+rnd(-.02,.02),side=i%2?1:-1,r=ringR(k,a)+side*(ANEIS[k].w+.35),[x,y]=XY(r,a);
      add(F.CIL,C.PROP,x,y,0,.07,.07,1.9,0,0x2b2724,0);SAIDA.lampadas.push([x,y,1.95,R()]);
    }}
  /* caixas, barris e entulho leve de rua */
  for(let i=0;i<900;i++){const k=ri(0,7),a=rnd(0,TAU),side=ch(.5)?1:-1,r=ringR(k,a)+side*(ANEIS[k].w+.15),[x,y]=XY(r,a);
    if(ch(.5))add(F.CIL,C.PROP,x,y,0,rnd(.2,.34),rnd(.2,.34),rnd(.25,.45),0,pk([0x5a3f2d,0x3c4a52,0x6a2f26,0x4a4a3d]),0);
    else add(F.BOX,C.PROP,x,y,0,rnd(.22,.55),rnd(.22,.55),rnd(.2,.55),rnd(0,TAU),pk([0x6a5334,0x7a6240,0x40372f]),0);}
}

/* marcas do Amato: círculo com um ponto, nas paredes do caminho até a HUB */
function caraDosBlocos(){
  for(let s=0;s<12;s++){const g=blocoDe(s),aFab=(s*30+15)*D,A='b'+g+'a',B='b'+g+'b';
    PATIOS(s).forEach((p,k)=>{
      const r=(limiteCel(p.c,aFab,false)+limiteCel(p.c,aFab,true))/2,em=(ao,dr)=>XY(r+dr,aFab+ao/r);
      const [x1,y1]=em(k?0:-6,0);peca(A,x1,y1,0,-(aFab+(k?0:-6)/r),g,k?1.05:g===6?1.25:1.55);
      /* o chão do pátio é marcado na cor do Bloco */
      {const hx=p.larg/2-.4,cz=hexn(CORES_BLOCO[g-1]);for(const dr of[-3.9,3.9]){const [x,y]=em(0,dr);add(F.BOX,C.PROP,x,y,0,hx*2,.3,.07,-aFab,cz,g);}
       for(const u of[-hx,hx]){const [x,y]=em(u,0);add(F.BOX,C.PROP,x,y,0,.3,8,.07,-(aFab+u/r),cz,g);}}
      if(!k){const [x2,y2]=em(8,0);peca(A,x2,y2,0,-(aFab+8/r)+(g===6?PI:0),g,g===6?.95:1.15);}
      for(let i=0;i<(k?4:9);i++){const u=rnd(-p.larg/2+1,p.larg/2-1),v=(i%2?1:-1)*rnd(2.4,3.4),[x,y]=em(u,v);peca(B,x,y,0,-(aFab+u/r)+rnd(-.2,.2),g,rnd(.75,1));}
      /* gente trabalhando no pátio */
      for(let i=0;i<(k?5:12);i++){const u=rnd(-p.larg/2,p.larg/2),v=rnd(-3.4,3.4),[x,y]=em(u,v),[x2,y2]=em(u+rnd(-4,4),v);
        pessoa(6,x,y,x2,rnd(.15,.35),y2,R(),0,uniforme(g),0,ri(0,3)+(ch(.4)?10:0),0,rnd(.92,1.06));}
    });
    /* fábrica: tanques e sacas do próprio Bloco encostados nela */
    for(let i=0;i<4;i++){const r=(ringR(FAB_CELULA,aFab)+ringR(FAB_CELULA+1,aFab))/2+rnd(2.6,3.6),a=aFab+rnd(-12,12)/r,[x,y]=XY(r,a);peca(B,x,y,0,-a,g,rnd(.7,.95));}
  }
}
function maoDaCupula(){
  for(let s=0;s<12;s++){const g=blocoDe(s);
    /* portões entre um Bloco e outro, por cima da rua */
    for(const k of[0,2,4,6]){const a0=AVA[s].a0,r=ringR(k,a0),a=a0+(AVA[s].w+1.3)/r,rr=ringR(k,a),[x,y]=XY(rr,a);
      if(naRota(x,y,1))continue;peca('portal',x,y,0,-a+PI/2,g,(ANEIS[k].w*2+.5)/3.4,1,1);}
    /* postos de agentes nas esquinas das avenidas */
    for(const k of[1,3,5]){const a0=AVA[s].a0,r=ringR(k,a0)+ANEIS[k].w+1,a=avA(a0,r)-(AVA[s].w+.75)/r,[x,y]=XY(r,a);
      if(naRota(x,y,1.2))continue;peca('guarita',x,y,0,-a+PI/2,g,1);
      for(const d of[-.9,.9]){const [px,py]=XY(r+d,a+.75/r);pessoa(3,hyp(px,py),Math.atan2(px,py),0,0,0,R(),0,[.06,.06,.07],0,ri(0,3),a+PI/2,1.08);}}
  }
  /* alto-falantes: a voz da Cúpula em todo canto */
  for(let k=0;k<8;k++){const n=Math.round(TAU*ANEIS[k].r/24);for(let i=0;i<n;i++){const a=(i+.35+k*.17)/n*TAU,r=ringR(k,a)+(ANEIS[k].w+.3)*(i%2?1:-1),[x,y]=XY(r,a);if(!naRota(x,y,.3))peca('altofalante',x,y,0,-a+rnd(-.4,.4),blocoDe(Math.floor(a/(30*D))%12),rnd(.9,1.1));}}
}
function vidaNaRua(){
  const bl=a=>blocoDe(Math.floor((((a%TAU)+TAU)%TAU)/(30*D))%12);
  const naBeira=(n,nome,dentro,esc,f)=>{for(let i=0;i<n;i++){const k=ri(0,7),a=rnd(0,TAU),lado=ch(.5)?1:-1,r=ringR(k,a)+lado*(ANEIS[k].w+dentro),[x,y]=XY(r,a);
    if(naRota(x,y,.4))continue;peca(nome,x,y,0,lado>0?-a:-a+PI,bl(a),esc());if(f)f(r,a,lado,k);}};
  naBeira(200,'barraca',-.3,()=>rnd(.75,.95),(r,a,lado)=>{const g=bl(a);for(let j=0;j<ri(1,3);j++){const [x,y]=XY(r-lado*rnd(.7,1),a+rnd(-.9,.9)/r);
    pessoa(3,hyp(x,y),Math.atan2(x,y),0,0,0,R(),0,uniforme(g),0,ri(0,3),Math.atan2(x,y)+(lado>0?0:PI),rnd(.9,1.05));}});
  naBeira(150,'carrinho',-.45,()=>rnd(.85,1));
  naBeira(160,'banco',.2,()=>1);
  /* roupa e fios atravessando a rua */
  for(let i=0;i<240;i++){const k=ri(0,7),a=rnd(0,TAU),r=ringR(k,a),[x,y]=XY(r,a);if(naRota(x,y,0))continue;peca('varal',x,y,rnd(2.1,3),-a+PI/2+rnd(-.25,.25),bl(a),(ANEIS[k].w*2+.7)/4,1,1);}
  for(let k=0;k<8;k++){const n=Math.round(TAU*ANEIS[k].r/7.6);
    for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,r=ringR(k,a)-ANEIS[k].w-.3,[x,y]=XY(r,a);if(naRota(x,y,0))continue;
      peca('fios',x,y,rnd(1.75,2),-a,0,(TAU*r/n)/8,1,1);const [px,py]=XY(r,a-PI/n);add(F.CIL,C.PROP,px,py,0,.08,.08,1.95,0,0x2b2724,0);}}
  /* gente: conversa na porta, carrega peso, e criança correndo */
  for(const l of SAIDA.lotes){if(!ch(.3))continue;const g=bl(l.a),r=l.rc+l.side*(l.d*.5+.45),a=l.a+rnd(-.3,.3)*l.w/l.rc,[x0,y0]=XY(r,a);if(naRota(x0,y0,.3))continue;
    const n=ch(.6)?2:1;for(let j=0;j<n;j++){const [x,y]=XY(r,a+(j-.5)*.42/r);pessoa(3,hyp(x,y),Math.atan2(x,y),0,0,0,R(),0,uniforme(g),0,ri(0,3),n>1?a+(j?-PI/2:PI/2):(l.side>0?a+PI:a),rnd(.9,1.05));}}
  for(let i=0;i<110;i++){const k=ri(0,7),a=rnd(0,TAU),r=ringR(k,a)+rnd(-.6,.6),g=bl(a),[x,y]=XY(r,a),vel=rnd(.7,1.1),L=rnd(3,7);
    for(let j=0;j<ri(2,4);j++){const d=j*.5,[x1,y1]=XY(r+rnd(-.3,.3),a+d/r),[x2,y2]=XY(r+rnd(-.3,.3),a+(d+L)/r);
      pessoa(6,x1,y1,x2,vel,y2,R()*.15,0,misturaCor(hexn(CORES_BLOCO[g-1]),0xd8cfc0,.45),0,ri(0,3),0,rnd(.55,.68));}}
}

function marcas(){
  const hub=SAIDA.hub,trilha=[],a0=W.PORTAO;
  for(let u=0;u<=1;u+=.015){const a=a0+u*30*D;trilha.push(XY(ringR(0,a),a));}
  for(let r=ringR(0,210*D);r<hub[3]+1;r+=.7){trilha.push(XY(r,avA(210*D,r)+(AVA[7].w+.3)/r));}
  SAIDA.trilhaMarcas=trilha;
  let acum=0,ant=trilha[0],n=0;
  for(const p of trilha){acum+=hyp(p[0]-ant[0],p[1]-ant[1]);ant=p;if(acum<1.8)continue;acum=0;
    let best=null,bd=2.6;
    for(const l of SAIDA.lotes){
      const dx=p[0]-l.x,dy=p[1]-l.y,tx=Math.cos(l.a),ty=-Math.sin(l.a),rx=Math.sin(l.a),ry=Math.cos(l.a);
      const u=dx*tx+dy*ty,v=dx*rx+dy*ry,cu=clamp(u,-l.w/2,l.w/2),cv=clamp(v,-l.d/2,l.d/2),dist=hyp(u-cu,v-cv);
      if(dist<bd&&l.h>1.6){bd=dist;best={x:l.x+cu*tx+cv*rx,y:l.y+cu*ty+cv*ry,nx:p[0]-(l.x+cu*tx+cv*rx),ny:p[1]-(l.y+cu*ty+cv*ry)};}
    }
    if(best&&n<90){const m=hyp(best.nx,best.ny)||1;SAIDA.marcas.push([best.x+best.nx/m*.05,best.y+best.ny/m*.05,rnd(.55,1.25),Math.atan2(best.nx,best.ny)]);n++;}}
}

/* =======================================================
   TERRA QUEIMADA: ruínas, esqueletos de prédio, árvores mortas
   ======================================================= */
const RAIZ={r:330,a:208*D};RAIZ.x=XY(RAIZ.r,RAIZ.a)[0];RAIZ.y=XY(RAIZ.r,RAIZ.a)[1];
/* o caminho que o Amato anda no passeio (pontos em [r, a°]) */
const ROTA=[[300,206],[240,200],[190,194],[150,189],[125,184],[112,181],[100,180],[88,180],[70,180],[52,180],[40,180]];
function distRota(x,y){let m=1e9;const pts=[[RAIZ.x,RAIZ.y]].concat(ROTA.map(p=>XY(p[0],p[1]*D)));for(let i=0;i<pts.length-1;i++){const [x1,y1]=pts[i],[x2,y2]=pts[i+1],dx=x2-x1,dy=y2-y1,t=clamp(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy),0,1);m=Math.min(m,hyp(x-x1-dx*t,y-y1-dy*t));}return m;}
/* posição de um ponto local (lx ao longo do eixo x da peça, lz ao longo do eixo z) para uma peça girada por th */
const loc=(x,y,th,lx,lz)=>[x+lx*Math.cos(th)+lz*Math.sin(th),y+lx*Math.sin(th)-lz*Math.cos(th)];
function arvoreMorta(x,y,z){
  const h=rnd(2.2,5),ang=rnd(0,TAU),tx=rnd(-.22,.22),tz=rnd(-.22,.22);
  add(F.AFIL,C.PROP,x,y,z,.35,.35,h,ang,pk(CARVAO),0,{tx,tz});
  for(let i=0;i<ri(3,6);i++){const hz=h*rnd(.4,.95);add(F.AFIL,C.PROP,x+rnd(-.1,.1),y+rnd(-.1,.1),z+hz,.16,.16,rnd(1,2.4),rnd(0,TAU),pk(CARVAO),0,{tx:rnd(-1.2,1.2),tz:rnd(-1.2,1.2)});}
}
function carro(x,y,z,ang){
  const c=pk([0x8a4a2c,0x6e3320,0x55595c,0x9a6a3a,0x4a3a30]),inc=rnd(-.08,.08);
  add(F.BOX,C.PROP,x,y,z+.14,1.15,.55,.26,ang,c,0,{tz:inc});
  const [cx,cy]=loc(x,y,ang,-.08,0);add(F.BOX,C.PROP,cx,cy,z+.4,.6,.5,.24,ang,c,0,{tz:inc});add(F.BOX,C.PROP,cx,cy,z+.42,.5,.52,.17,ang,0x0d0b0a,0,{tz:inc});
  for(const lx of[-.38,.38])for(const lz of[-.27,.27]){const [px,py]=loc(x,y,ang,lx,lz);add(F.BOX,C.PROP,px,py,z+.02,.24,.1,.24,ang,0x0b0a09,0,{});}
}
/* monte de entulho com vigas espetadas */
function entulho(x,y,z){
  const R0=rnd(1.2,3);
  for(let i=0;i<ri(8,14);i++){const a=rnd(0,TAU),d=Math.sqrt(R())*R0;add(F.PEDRA,C.PROP,x+Math.cos(a)*d,y+Math.sin(a)*d,z+(1-d/R0)*R0*.3-.15,rnd(.4,1.3),rnd(.4,1.2),rnd(.25,.75),rnd(0,TAU),pk(CARVAO.concat(CINZAS)),0,{tx:rnd(-.7,.7),tz:rnd(-.7,.7)});}
  for(let i=0;i<ri(1,4);i++)add(F.BOX,C.PROP,x+rnd(-R0,R0)*.6,y+rnd(-R0,R0)*.6,z,.12,.12,rnd(1.2,3.2),rnd(0,TAU),0x231c18,0,{tx:rnd(-.9,.9),tz:rnd(-.9,.9)});
}
function posteCaido(x,y,z,ang){
  const caiu=ch(.6);
  if(caiu){add(F.BOX,C.PROP,x,y,z+.12,4.2,.16,.16,ang,0x1f1a16,0,{tz:rnd(.02,.2)});const [px,py]=loc(x,y,ang,1.8,0);add(F.BOX,C.PROP,px,py,z+.3,.14,1.2,.1,ang,0x1f1a16,0,{});}
  else{const h=rnd(3.2,4.6);add(F.AFIL,C.PROP,x,y,z,.26,.26,h,ang,0x1f1a16,0,{tx:rnd(-.25,.25),tz:rnd(-.25,.25)});add(F.BOX,C.PROP,x,y,z+h*.85,1.3,.1,.1,ang,0x1f1a16,0,{});}
}

/* ---- ruínas modeladas no Blender (blender/ruinas.py): tipo, posição, tamanho, giro e tom ---- */
const RUINA={CANTO:0,FACHADA:1,PANQUECA:2,TORRE:3,CASA:4,MEIA:5,PONTE:6,ESTADIO:7,TOMBADO:8};
const TONS_PERTO=[0x8a7668,0x75655a,0x6a5a50,0x8c6450],TONS_MEIO=[0xc2b2a0,0xa89886,0x93857a,0xb08068,0x8a7d72],TONS_LONGE=[0xcbbba6,0xb3a18c,0x9d8d7c];
function ruina(tipo,x,y,esc,rot,tons,afunda){SAIDA.ruinas.push([tipo,x,y,alt(x,y)-(afunda||0)-.12,esc,rot,pk(tons)]);}
function sorteia(){const t=R();return t<.24?RUINA.CASA:t<.42?RUINA.FACHADA:t<.60?RUINA.CANTO:t<.74?RUINA.PANQUECA:t<.90?RUINA.MEIA:RUINA.TORRE;}
/* lugares reservados: nada é jogado em cima */
const reservado=(x,y,folga)=>MARCOS.some(m=>hyp(x-m.x,y-m.y)<m.R+folga)||hyp(x-RAIZ.x,y-RAIZ.y)<26+folga||hyp(x-XY(122,52*D)[0],y-XY(122,52*D)[1])<24+folga;

function terraQueimada(){
  const foraRota=(x,y,f)=>distRota(x,y)>3.6+f;
  const catador=(x,y)=>pessoa(3,hyp(x,y),Math.atan2(x,y),0,0,alt(x,y),R(),0,cor3(pk([0x5a4a3c,0x6a5844,0x3c342e,0x74604a]),rnd(.8,1.1)),0,2,rnd(0,TAU),rnd(.9,1.05));

  /* marcos: a ponte partida, o estádio afundado e o prédio tombado (vistos de longe) */
  for(const m of MARCOS)if(m.tipo!==undefined){SAIDA.ruinas.push([m.tipo,m.x,m.y,-.15,m.esc,m.rot,m.cor]);
    for(let i=0;i<46;i++){const a=rnd(0,TAU),d=rnd(m.R*.45,m.R*1.15),x=m.x+Math.cos(a)*d,y=m.y+Math.sin(a)*d;if(foraRota(x,y,1))(ch(.75)?entulho:((px,py,pz)=>carro(px,py,pz,rnd(0,TAU))))(x,y,alt(x,y));}}

  /* o caminho do Amato passa entre ruínas: dos dois lados, a alguns passos */
  {const pts=[[RAIZ.x,RAIZ.y]].concat(ROTA.map(p=>XY(p[0],p[1]*D)));let sobra=0,lado=1;
    for(let i=0;i<pts.length-1;i++){const [x1,y1]=pts[i],[x2,y2]=pts[i+1],L=hyp(x2-x1,y2-y1),tx=(x2-x1)/L,ty=(y2-y1)/L;
      for(;sobra<L;sobra+=6.5){lado=-lado;const off=rnd(8,13)*lado,x=x1+tx*sobra-ty*off,y=y1+ty*sobra+tx*off,r=hyp(x,y);
        if(r<123||r>290||distRota(x,y)<7||reservado(x,y,3)||noQuarteirao(x,y,2))continue;
        ruina(pk([0,0,1,2,5,5,4]),x,y,rnd(.8,1.1),rnd(0,TAU),r<170?TONS_PERTO:TONS_MEIO);
        const k=rnd(3.8,5.2)/Math.abs(off);entulho(x1+tx*sobra-ty*off*k,y1+ty*sobra+tx*off*k,alt(x1+tx*sobra-ty*off*k,y1+ty*sobra+tx*off*k));
        if(ch(.3)){const cx=x1+tx*sobra-ty*2.4*lado,cy=y1+ty*sobra+tx*2.4*lado;carro(cx,cy,alt(cx,cy),Math.atan2(ty,tx)+rnd(-.5,.5));}}
      sobra-=L;}
    /* miudezas pelo chão do caminho: pedras, cacos e ferros */
    for(let i=0;i<pts.length-1;i++){const [x1,y1]=pts[i],[x2,y2]=pts[i+1],L=hyp(x2-x1,y2-y1),tx=(x2-x1)/L,ty=(y2-y1)/L;
      for(let d=0;d<L;d+=.7){const off=rnd(.6,7)*(ch(.5)?1:-1),x=x1+tx*d-ty*off,y=y1+ty*d+tx*off,r=hyp(x,y);if(r<117||distRota(x,y)<.5)continue;
        const z=alt(x,y);
        if(ch(.82))add(F.PEDRA,C.PROP,x,y,z-.03,rnd(.08,.34),rnd(.08,.3),rnd(.05,.18),rnd(0,TAU),pk(CARVAO.concat(CINZAS)),0,{tx:rnd(-.5,.5),tz:rnd(-.5,.5)});
        else if(ch(.6))add(F.BOX,C.PROP,x,y,z+.02,rnd(.3,.8),rnd(.2,.5),.05,rnd(0,TAU),pk(CINZAS),0,{tx:rnd(-.15,.15),tz:rnd(-.15,.15)});
        else add(F.BOX,C.PROP,x,y,z+.02,rnd(.6,1.5),.04,.04,rnd(0,TAU),0x3a2418,0,{tz:rnd(-.2,.5)});}}}

  /* faixa do meio: restos de quarteirões, com o traçado das ruas */
  for(const q of QUARTEIROES){
    const c=Math.cos(q.th),s=Math.sin(q.th),mundo=(u,v)=>[q.x+u*c-v*s,q.y+u*s+v*c];
    for(let i=0;i<q.nx;i++)for(let j=0;j<q.ny;j++){
      const u=-q.hw+i*QUADRA+QUADRA*.5+RUA*.5,v=-q.hh+j*QUADRA+QUADRA*.5+RUA*.5,[x,y]=mundo(u+rnd(-.5,.5),v+rnd(-.5,.5));
      if(!foraRota(x,y,2.6)||reservado(x,y,3))continue;
      const meio=Math.abs(i-(q.nx-1)/2)<1&&Math.abs(j-(q.ny-1)/2)<1;
      if(ch(.08)){entulho(x,y,alt(x,y));entulho(x+rnd(-2,2),y+rnd(-2,2),alt(x,y));continue;}
      ruina(meio&&ch(.5)?RUINA.TORRE:sorteia(),x,y,rnd(.92,1.18),q.th+ri(0,3)*PI/2,TONS_MEIO);
      if(ch(.5))entulho(x+rnd(-3.5,3.5),y+rnd(-3.5,3.5),alt(x,y));
    }
    /* nas ruas: carros enferrujados (alguns em fila) e postes */
    for(let i=0;i<=q.nx;i++){const u=-q.hw+i*QUADRA;
      for(let v=-q.hh;v<q.hh;v+=2.4){const [x,y]=mundo(u+rnd(-.5,.5),v);if(!foraRota(x,y,0)||reservado(x,y,1))continue;
        if(ch(.17))carro(x,y,alt(x,y),q.th+PI/2+rnd(-.3,.3));
        else if(ch(.09)){const [px,py]=mundo(u+1.6,v);posteCaido(px,py,alt(px,py),q.th+rnd(-.5,.5));}}}
  }

  /* espalhados: perto dos Blocos (brasa), no meio e longe (deserto de cinza) */
  const solto=(n,r0,r1,f)=>{for(let k=0,feitos=0;feitos<n&&k<n*6;k++){const r=Math.sqrt(rnd(r0*r0,r1*r1)),a=rnd(0,TAU),[x,y]=XY(r,a);
    if(!foraRota(x,y,2.4)||reservado(x,y,4)||noQuarteirao(x,y,3))continue;f(x,y,alt(x,y),r);feitos++;}};
  solto(140,121,172,(x,y)=>{ruina(pk([4,4,1,1,2,2,0,5]),x,y,rnd(.65,.95),rnd(0,TAU),TONS_PERTO);
    if(ch(.35)){const fx=x+rnd(-4,4),fy=y+rnd(-4,4);SAIDA.fogos.push([fx,fy,alt(fx,fy)+.1,rnd(.5,1.3)]);
      if(ch(.6))for(let i=0;i<ri(1,3);i++)catador(fx+rnd(-1.6,1.6),fy+rnd(-1.6,1.6));}});
  solto(260,119,185,(x,y,z)=>entulho(x,y,z));
  solto(130,120,190,(x,y,z)=>arvoreMorta(x,y,z));
  solto(70,120,190,(x,y,z)=>carro(x,y,z,rnd(0,TAU)));
  solto(110,168,290,(x,y)=>ruina(sorteia(),x,y,rnd(.85,1.15),rnd(0,TAU),TONS_MEIO,ch(.3)?rnd(.6,1.6):0));
  solto(150,170,290,(x,y,z)=>ch(.5)?entulho(x,y,z):arvoreMorta(x,y,z));
  solto(30,295,520,(x,y)=>ruina(pk([1,2,0,5,3,4]),x,y,rnd(.8,1.25),rnd(0,TAU),TONS_LONGE,rnd(1.2,3.6)));
  solto(150,295,520,(x,y,z)=>add(F.PEDRA,C.PROP,x,y,z-.3,rnd(.8,3),rnd(.8,2.6),rnd(.5,1.8),rnd(0,TAU),pk(CINZAS),0,{tx:rnd(-.3,.3),tz:rnd(-.3,.3)}));
  solto(45,295,480,(x,y,z)=>arvoreMorta(x,y,z));
  /* chaminés de fábricas antigas, as únicas coisas ainda em pé ao longe */
  solto(9,200,360,(x,y,z)=>{const h=rnd(10,19);add(F.AFIL,C.RUINA,x,y,z-.5,rnd(2,3),rnd(2,3),h,0,0x5a3a2e,0,{tx:rnd(-.1,.1),tz:rnd(-.1,.1)});entulho(x+2,y+1,alt(x+2,y+1));});
  /* fogueiras e focos de incêndio mais perto dos Blocos */
  for(let i=0;i<34;i++){const r=rnd(119,178),a=rnd(0,TAU),[x,y]=XY(r,a);if(distRota(x,y)<5||reservado(x,y,0))continue;SAIDA.fogos.push([x,y,alt(x,y)+.1,rnd(.5,1.6)]);}
}

/* =======================================================
   RAIZ (vila do Amato) e PRISÃO
   ======================================================= */
function raiz(){
  const cx=RAIZ.x,cy=RAIZ.y;
  /* casas de madeira e barro em volta de uma praça com fogueira */
  for(let i=0;i<13;i++){const a=i/13*TAU+rnd(-.12,.12),r=rnd(10,17),x=cx+Math.sin(a)*r,y=cy+Math.cos(a)*r,z=alt(x,y),rot=-a,w=rnd(3.2,4.6),d=rnd(2.8,3.8);
    if(distRota(x,y)<6)continue;
    add(F.BOX,C.MADEIRA,x,y,z,w,d,rnd(1.5,2.2),rot,pk([0x7a5a3c,0x8a6840,0x6a4c34]),0,{tz:rnd(-.04,.04),seg:2});
    add(F.TELHA,C.MADEIRA,x,y,z+1.7,w*1.12,d*1.1,rnd(1,1.5),rot,pk([0xb59a5c,0xa88c52,0x9a7e48]),0,{seg:2});
    if(ch(.5))add(F.CIL,C.PROP,x+Math.sin(a)*3,y+Math.cos(a)*3,z,.3,.3,.7,0,0x5a4632,0,{seg:2});}
  /* hortas e cercas */
  for(let i=0;i<26;i++){const a=rnd(0,TAU),r=rnd(21,31),x=cx+Math.sin(a)*r,y=cy+Math.cos(a)*r;if(distRota(x,y)<5)continue;
    add(F.BOX,C.PROP,x,y,alt(x,y),rnd(4,7),rnd(1.2,2),.18,rnd(0,TAU),pk([0x6a6a2c,0x5a6a2e,0x7a6a30,0x504a28]),0,{seg:2});}
  for(let i=0;i<46;i++){const a=i/46*TAU,r=19.5,x=cx+Math.sin(a)*r,y=cy+Math.cos(a)*r;if(distRota(x,y)<3.2)continue;add(F.CIL,C.PROP,x,y,alt(x,y),.12,.12,rnd(.8,1.3),0,0x4e3a26,0,{tx:rnd(-.1,.1),seg:2});}
  add(F.CIL,C.PROP,cx,cy,alt(cx,cy),1.5,1.5,.5,0,0x3a2f26,0,{seg:2});add(F.CIL,C.PROP,cx+6,cy+2,alt(cx,cy),1.1,1.1,.9,0,0x504030,0,{seg:2});
  SAIDA.raizFogos.push([cx,cy,alt(cx,cy)+.3,1.1]);
  for(let i=0;i<10;i++){const a=i/10*TAU,r=rnd(9,17);SAIDA.raizFogos.push([cx+Math.sin(a)*r,cy+Math.cos(a)*r,alt(cx,cy)+2,rnd(1.2,2.2)]);}
  SAIDA.raiz=[cx,cy,alt(cx,cy)];
}
function prisao(){
  const [cx,cy]=XY(124,52*D),a=52*D,rot=-a;
  const P=(l,t)=>[cx+Math.cos(a)*l+Math.sin(a)*t,cy-Math.sin(a)*l+Math.cos(a)*t];
  for(const [l,t,w,d] of [[0,-15,32,1.4],[0,15,32,1.4],[-16,0,1.4,30],[16,0,1.4,30]]){const [x,y]=P(l,t);add(F.BOX,C.CONCRETO,x,y,0,w,d,6.4,rot,0x827b71,0);}
  for(const [l,t] of [[-16,-15],[16,-15],[-16,15],[16,15]]){const [x,y]=P(l,t);add(F.CIL,C.CONCRETO,x,y,0,3.2,3.2,12,0,0x7a746a,0);add(F.CONE,C.CONCRETO,x,y,12,3.6,3.6,2,0,0x4e4a44,0);add(F.BOX,C.EMISS,x,y,10.5,1,1,.5,0,0xfff0c8,0);SAIDA.holofotes.push([x,y,11]);}
  for(let k=0;k<3;k++){const [x,y]=P(-6+k*6,-4);add(F.BOX,C.CONCRETO,x,y,0,5,9,4.2,rot,0x6c665d,0);}
  const [x,y]=P(0,8);add(F.BOX,C.CONCRETO,x,y,0,18,6,5.5,rot,0x655f56,0);
  const [gx,gy]=P(-16,0);add(F.BOX,C.PROP,gx,gy,0,1.8,2.2,4.6,rot,0x1a1715,0);
  SAIDA.prisao=[cx,cy,0];
}

/* =======================================================
   GENTE
   tipo 0: vai e volta num arco da rua do anel, dentro do Bloco
   tipo 1: vai e volta numa avenida
   tipo 2: fila diante da fábrica (só quando a sirene toca)
   tipo 3: parado, conversando
   tipo 4: multidão dos portões (só na hora da execução)
   tipo 6: caminha devagar entre dois pontos do chão
   tipo 7: roda num círculo de raio fixo (cidade, muralha)
   ======================================================= */
/* =======================================================
   CIDADE 1, por cima: prédios do blender/cidade.py, praças, cafés e vigilância.
   Sorteio próprio, para não mexer no resto do mapa.
   ======================================================= */
function cidadeRica(){
  const S_=semente(1533),rd=(a,b)=>a+S_()*(b-a),qi=(a,b)=>Math.floor(rd(a,b+.9999)),um=a=>a[Math.floor(S_()*a.length)];
  const poe=(n,x,y,rot,sx,sy,sz,c,z)=>SAIDA.pecas.push([n,x,y,z||0,rot,1,sx,sy===undefined?sx:sy,sz===undefined?sx:sz,c||0xf4f1ea]);
  const MODELO=['c_torcida','c_gomos','c_vela','c_terraco','c_dupla','c_vela'];
  for(const t of TORRES){
    const n=t.h<7?um(['c_terraco','c_gomos']):MODELO[t.tipo],e=clamp(.5+t.h/36,.62,1.12);
    poe(n,t.x,t.y,t.rot+(n==='c_dupla'?0:rd(-.3,.3)),e*(t.tipo===5?1.35:1),e,t.h/14,um(BRANCOS));
    if(t.h>12)SAIDA.farois.push([t.x,t.y,t.h*1.08,t.tipo%2]);
  }
  /* os três lugares da história */
  const [ax,ay]=XY(9.6,235*D),[mx,my]=XY(9.8,0);
  poe('c_radio',0,0,0,1);poe('c_ministro',mx,my,0,.95);poe('c_acervo',ax,ay,0,.93);
  SAIDA.farois.push([0,0,49,2]);
  /* guardas na escadaria do Ministro e na porta do Acervo */
  const guarda=(x,y,olha)=>pessoa(3,hyp(x,y),Math.atan2(x,y),0,0,0,S_(),0,[.06,.06,.07],0,qi(0,3),olha,1.12);
  for(const s of[-1,1]){for(const dx of[1.5,3.4])guarda(mx+s*dx,my-5.4,PI);guarda(ax+Math.sin(55*D+s*.25)*6,ay+Math.cos(55*D+s*.25)*6,55*D);}

  /* onde dá para pôr coisa: fora dos prédios, dos lugares e do caminho do passeio */
  function livre(x,y,f){
    const r=hyp(x,y),a=((Math.atan2(x,y)/D)+360)%360;
    if(r<5.6+f||r>28.6)return false;
    if(Math.abs(x)<1.9+f||Math.abs(y)<1.9+f)return false;
    if(hyp(x-ax,y-ay)<6+f||(Math.abs(x-mx)<6.2+f&&y>my-6-f&&y<my+4+f))return false;
    if(r<8&&a>85&&a<195)return false;
    if(r<17&&a>142&&a<168)return false;
    return !TORRES.some(t=>hyp(x-t.x,y-t.y)<(t.h<7?1.7:2.3)+f);
  }
  const gente_=(x,y,olha,esc)=>pessoa(3,hyp(x,y),Math.atan2(x,y),0,0,0,S_(),0,cor3(um([0xe8e0cc,0xf0ece2,0xc9b89a,0xffffff,0xb9c3d0,0x2b2a2e]),rd(.85,1.05)),0,qi(0,3),olha,esc||1.05);
  const espalha=(q,r0,r1,f,fn)=>{let n=0;for(let k=0;k<q*25&&n<q;k++){const a=rd(0,TAU),r=rd(r0,r1),[x,y]=XY(r,a);if(!livre(x,y,f))continue;fn(x,y,a,r);n++;}};
  const usados=[];
  const sozinho=(x,y,d)=>{if(usados.some(p=>hyp(x-p[0],y-p[1])<d))return false;usados.push([x,y]);return true;};
  /* fontes */
  espalha(12,7,26,.9,(x,y)=>{if(!sozinho(x,y,5))return;poe('c_fonte',x,y,0,1);for(let k=0;k<qi(1,3);k++){const a=rd(0,TAU);gente_(x+Math.sin(a)*1.5,y+Math.cos(a)*1.5,a+PI);}});
  /* cafés: mesa com guarda-sol e gente em volta, sem pressa */
  espalha(70,7,27,.4,(x,y)=>{if(!sozinho(x,y,1.3))return;poe('c_cafe',x,y,rd(0,TAU),rd(.85,1));for(let k=0;k<qi(1,3);k++){const a=rd(0,TAU);gente_(x+Math.sin(a)*.55,y+Math.cos(a)*.55,a+PI,.92);}});
  espalha(80,7,27,.3,(x,y,a)=>{if(sozinho(x,y,1))poe('c_banco',x,y,-a+(S_()<.5?0:PI),1);});
  espalha(130,7,27,.3,(x,y,a)=>{if(sozinho(x,y,1))poe('c_canteiro',x,y,-a,rd(.8,1.1));});
  /* canteiros e passeio nas avenidas */
  for(const a of[0,PI/2,PI,PI*1.5])for(let r=7;r<28;r+=2.6)for(const s of[-1,1]){
    const [x,y]=XY(r+1.3,a),ox=Math.cos(a)*s*3,oy=-Math.sin(a)*s*3;
    if(!(Math.abs(x+ox-mx)<6&&y+oy>my-6&&y+oy<my+4)&&hyp(x+ox-ax,y+oy-ay)>6)poe('c_canteiro',x+ox,y+oy,-a+PI/2,1);}
  for(let i=0;i<70;i++){const a=um([0,PI/2,PI,PI*1.5]),s=um([-1,1]),r0=rd(6,14),r1=r0+rd(8,15),ox=Math.cos(a)*s*rd(2,2.5),oy=-Math.sin(a)*s*rd(2,2.5),[x,y]=XY(r0,a),[x2,y2]=XY(r1,a),f=S_(),v=rd(.18,.3);
    for(let j=0;j<(S_()<.6?2:1);j++)pessoa(6,x+ox+j*.22,y+oy,x2+ox+j*.22,v,y2+oy,f,0,cor3(um([0xe8e0cc,0xf0ece2,0xc9b89a,0xffffff,0x2b2a2e]),rd(.85,1.05)),0,qi(0,3),0,1.05);}
  /* árvores nos jardins */
  espalha(170,13,27,.2,(x,y)=>SAIDA.arvores.push([x,y,0,rd(.55,1)]));
  /* vigilância elegante: câmeras discretas e telas brancas */
  for(const a of[0,PI/2,PI,PI*1.5])for(const r of[8.5,15,21,27])for(const s of[-1,1]){
    const [x,y]=XY(r,a),px=x+Math.cos(a)*s*2.3,py=y-Math.sin(a)*s*2.3;
    if(hyp(px-ax,py-ay)<6||(Math.abs(px-mx)<6&&py>my-6&&py<my+4))continue;
    poe('c_camera',px,py,PI-Math.atan2(-px+x,-py+y),1);}
  let n=0;
  for(const a of[0,PI/2,PI,PI*1.5])for(const r of[12,18.6,25])for(const s of[-1,1]){
    if((r===18.6)!==(s>0))continue;const [x,y]=XY(r,a),px=x+Math.cos(a)*s*3.3,py=y-Math.sin(a)*s*3.3;
    if(hyp(px-ax,py-ay)<6.5||(Math.abs(px-mx)<6.5&&py>my-7&&py<my+4))continue;
    const ang=Math.atan2(x-px,y-py);poe('c_tela',px,py,PI-ang,1);SAIDA.telas.push([px+Math.sin(ang)*.08,py+Math.cos(ang)*.08,1.68,ang,n++%3]);}
}

function cor3(hex,k){const r=(hex>>16&255)/255,g=(hex>>8&255)/255,b=(hex&255)/255;return [r*k,g*k,b*k];}
const CORES_BLOCO=['#b8472f','#d0952e','#5e8c4c','#3f7ea4','#8a5aa8','#c2662f','#d9b14a','#4aa39a','#a8443f','#7d8f3a','#5a6fb0','#b85a86'];
function hexn(s){return parseInt(s.slice(1),16);}
function misturaCor(h1,h2,t){const a=cor3(h1,1),b=cor3(h2,1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function uniforme(g){const k=rnd(.82,1.1),c=misturaCor(hexn(CORES_BLOCO[g-1]),0x6d6a66,.45);return [c[0]*k,c[1]*k,c[2]*k];}
const pessoa=(t,p1,p2,p3,q1,q2,q3,q4,cor,l1,l2,l3,esc)=>SAIDA.povo.push({a:[t,p1,p2,p3],b:[q1,q2,q3,q4],c:[l1||0,l2||0,l3||0,esc||1],cor});
const pessoaR=(...q)=>{const n=SAIDA.povo.length;pessoa(...q);SAIDA.povoRaiz.push(SAIDA.povo.pop());};
function gente(){
  for(let s=0;s<12;s++){const g=blocoDe(s),ac=(s*30+15)*D;
    for(let k=0;k<8;k++){const n=Math.round(ANEIS[k].r*.34*(k<4?1.1:.8));
      for(let i=0;i<n;i++)pessoa(0,k,ac,rnd(.35,.75)*(ch(.5)?1:-1),rnd(.08,.24),0,R(),0,uniforme(g),(ch(.5)?-1:1)*rnd(.15,ANEIS[k].w+.1),ri(0,3)+(ch(.22)?10:0),0,rnd(.92,1.08));}
    for(let i=0;i<26;i++){pessoa(1,s*30*D+(ch(.5)?-1:1)*(AVA[s].w*.4*R()+.2)/60,rnd(36,60),rnd(75,110),rnd(.3,.65),0,R(),0,uniforme(ch(.5)?g:blocoDe((s+11)%12)),0,ri(0,3),0,rnd(.9,1.08));}
    for(let i=0;i<26;i++){const c=rnd(2,6)|0,rr=(ringR(c,ac)+ringR(c+1,ac))/2+rnd(-2,2);pessoa(3,rr,ac+rnd(-.2,.2),0,0,0,R(),0,uniforme(g),0,ri(0,3),rnd(0,TAU),rnd(.85,1.05));}
    for(let i=0;i<5;i++){const cx=rnd(.18,.82),c=ri(1,5),rr=(ringR(c,ac)+ringR(c+1,ac))/2,aa=ac+rnd(-.2,.2);for(let k=0;k<ri(3,5);k++)pessoa(3,rr+rnd(-.7,.7),aa+rnd(-.7,.7)/rr,0,0,0,R(),0,uniforme(g),0,ri(0,3),rnd(0,TAU),rnd(.8,1));}
    for(let i=0;i<8;i++)pessoa(6,0,0,0,0,0,R(),0,uniforme(g),0,3,0,.6);/* crianças correndo: preenchido depois */
  }
  /* filas das fábricas */
  SAIDA.fabricas.forEach(([g,ang,r])=>{const a=ang*D;for(let k=0;k<16;k++)pessoa(2,r,a+(k-7.5)*.5/r,0,0,0,R(),0,uniforme(g),0,ri(0,3),a+(k-7.5)*.5/r,rnd(.9,1.05));});
  /* cidade: gente de roupa clara, caminhando em voltas e parada nas praças */
  [[6.2,.18],[12.2,-.22],[18.2,.2],[23.6,-.16]].forEach(([r,v],i)=>{for(let k=0;k<54;k++){const rr=r+rnd(-.9,.9);pessoa(7,rr,rnd(0,TAU),v*rnd(.6,1.4)*2.4/rr,0,.15,R(),0,cor3(pk([0xe8e0cc,0xf0ece2,0xc9b89a,0x2b2a2e,0xd9c9a0,0xb9c3d0,0xffffff]),rnd(.85,1.05)),0,ri(0,3),0,rnd(.95,1.12));}});
  for(let i=0;i<60;i++){const a=rnd(0,TAU),r=rnd(5,26);if(Math.abs(Math.sin(a*2))<.12)continue;pessoa(3,r,a,0,0,.15,R(),0,cor3(pk([0xe8e0cc,0xf0ece2,0xc9b89a,0x2b2a2e,0xffffff]),rnd(.85,1.05)),0,ri(0,3),rnd(0,TAU),1.05);}
  /* muralha: guardas fazendo a ronda no alto, e na porta dos portões */
  for(let i=0;i<46;i++)pessoa(7,30.4,rnd(0,TAU),rnd(.01,.03)*(ch(.5)?1:-1),0,12.35,R(),0,[.07,.07,.08],0,ri(0,3),1,1.05);
  for(const ag of[180,90])for(const s of[-1,1])for(let k=0;k<3;k++){const aa=ag*D+s*(4.2+k*.5)*D;pessoa(3,32.4,aa,0,0,0,R(),0,[.07,.07,.08],0,ri(0,3),aa,1.05);}
  /* execução: a multidão na praça dos portões e a fileira de soldados */
  const [px,py]=XY(37,180*D);
  for(let i=0;i<190;i++){const rr=Math.sqrt(R())*4.6,aa=rnd(0,TAU),x=px+Math.cos(aa)*rr,y=py+Math.sin(aa)*rr*.8-.8,r=hyp(x,y);pessoa(4,r,Math.atan2(x,y),0,0,0,R(),0,uniforme(1+Math.floor(R()*12)),0,ri(0,3),Math.atan2(x,y)+PI,rnd(.9,1.06));}
  for(let i=0;i<28;i++){const aa=(162+i*1.3)*D;pessoa(4,32.3,aa,0,0,0,R(),0,[.04,.04,.045],0,ri(0,3),aa,1.06);}
  /* quem anda pela Terra Queimada: gente encapuzada */
  for(let i=0;i<34;i++){const r=rnd(125,300),a=rnd(0,TAU),[x,y]=XY(r,a),a2=rnd(0,TAU),L=rnd(14,40);pessoa(6,x,y,x+Math.sin(a2)*L,rnd(.12,.28),y+Math.cos(a2)*L,R(),alt(x,y),cor3(pk([0x3a3028,0x4a3c30,0x2c2724,0x5a4838]),rnd(.8,1.1)),0,2,0,rnd(.92,1.06));}
  /* Raiz: moradores */
  for(let i=0;i<30;i++){const a=rnd(0,TAU),r=rnd(3,15);const x=RAIZ.x+Math.sin(a)*r,y=RAIZ.y+Math.cos(a)*r;
    if(i%3)pessoaR(3,hyp(x,y),Math.atan2(x,y),0,0,alt(x,y),R(),0,cor3(pk([0x8a6a48,0x6a7a52,0x9a8a68,0x7a4a3a]),rnd(.85,1.1)),0,ri(0,3),rnd(0,TAU),1);
    else {const a2=rnd(0,TAU),L=rnd(5,10);pessoaR(6,x,y,x+Math.sin(a2)*L,.2,y+Math.cos(a2)*L,R(),alt(x,y),cor3(pk([0x8a6a48,0x6a7a52,0x9a8a68]),1),0,ri(0,3),0,1);}}
  /* crianças dos Blocos, em ziguezague nas ruas */
  SAIDA.povo.forEach(p=>{if(p.a[0]===6&&p.a[1]===0&&p.a[2]===0){const k=ri(0,6),a=rnd(0,TAU),r=ringR(k,a),[x,y]=XY(r,a),a2=a+PI/2;p.a=[6,x,y,x+Math.sin(a2)*rnd(10,26)];p.b[0]=rnd(.5,.9);p.b[1]=y+Math.cos(a2)*rnd(10,26);}});
  /* guardas e presos na prisão */
  const [pcx,pcy]=SAIDA.prisao;for(let i=0;i<14;i++){const a=rnd(0,TAU),r=rnd(2,9);pessoa(3,hyp(pcx+Math.sin(a)*r,pcy+Math.cos(a)*r),Math.atan2(pcx+Math.sin(a)*r,pcy+Math.cos(a)*r),0,0,0,R(),0,i%4?[.07,.07,.08]:[.5,.42,.3],0,ri(0,3),rnd(0,TAU),1);}
}

function gerar(){
  cidade();muralha();blocos();caraDosBlocos();ruas();maoDaCupula();vidaNaRua();marcas();terraQueimada();raiz();prisao();gente();cidadeRica();muralhaNova();
  return {G,saida:SAIDA,QUARTEIROES,QUADRA,RUA,ANEIS,AVA,CORES_BLOCO,INDUSTRIAS,RAIZ,ROTA,F,C,W};
}
glob.GERADOR={gerar,alt,ringR,avA,fbm,vn,XY,distRota,ANEIS,AVA,RAIZ,ROTA,F,C,W,CRATERAS,INDUSTRIAS,CORES_BLOCO,MARCOS};
})(typeof window!=='undefined'?window:globalThis);
