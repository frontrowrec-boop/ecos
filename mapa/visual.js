/* Visual da maquete do Ecos: formas, materiais, texturas, terreno, gente, fumaça e fogo.
   Tudo é desenhado na hora (nenhuma imagem externa), para o mapa abrir rápido e funcionar sem internet. */
(function(glob){
'use strict';
const T=THREE,PI=Math.PI,TAU=PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a);
const U={uT:{value:0},uSirene:{value:0},uMultidao:{value:0},uBlocos:{value:[]},uDig:{value:null},
  uPraca:{value:new T.Vector2(0,37)},uQ:{value:[]},uQm:{value:[]},uCratera:{value:new T.Vector2(999,999)},uAnel:{value:[]},uAnelW:{value:[]},uAvW:{value:[]},uSol:{value:new T.Vector3(-.75,.2,.3).normalize()},uBrasa:{value:1}};

/* ---------- pedaços de shader ---------- */
const RUIDO=`
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.03)*.28+vn(p*4.1)*.17;}
vec2 vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 o=vec2(hs(n+g),hs(n+g+17.3));vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
 return sqrt(vec2(a,b));}
`;

/* fachadas por classe: 3 tijolo, 4 concreto, 5 ruína de tijolo, 6 reboco, 7 chapa, 8 ruína de concreto, 10/11 branco tecnológico, 13 madeira */
const FACHADA=`
vec3 emJ=vec3(0.);float gJan=0.;
#if CLS>0 && CLS<14
if(vTopo<.5){
  vec3 qente=vec3(1.,.66,.32);
  #if CLS==10
    vec2 cel=vec2(vQ.x/1.15,vQ.y/.62); vec2 f=fract(cel), id=floor(cel);
    float faixa=step(.16,f.y)*step(f.y,.8);
    float cheio=step(.74,hs(vec2(id.y,vSeed*13.)));
    float mont=step(.05,f.x)*step(f.x,.95);
    float jan=faixa*mont*(1.-cheio);
    vec3 painel=diffuseColor.rgb*(.95+.06*hs(id+vSeed))*(1.-.09*step(.965,f.x))*(1.-.05*step(f.y,.04));
    vec3 vidro=mix(vec3(.055,.08,.115),vec3(.5,.33,.24),clamp(smoothstep(0.,70.,vQ.y)*.55+.22*hs(id+2.),0.,1.));
    float fw=clamp(max(fwidth(cel.x),fwidth(cel.y))*1.4-.35,0.,1.);
    vec3 cor=mix(painel,vidro,jan);
    cor*=.8+.2*smoothstep(0.,2.6,vQ.z);
    diffuseColor.rgb=mix(cor,mix(painel*.9,vidro,.5),fw);
    gJan=jan*(1.-fw);
    float led=step(.9,f.y)*step(.4,hs(vec2(id.y,vSeed*5.)));
    float luz=jan*step(.82,hs(id+vSeed*7.));
    emJ=vec3(.6,.82,1.)*led*(.5+.3*sin(uT*1.4+id.y*.7))*.85*(1.-fw)+vec3(1.,.9,.74)*luz*.9*(1.-fw)+vec3(.6,.75,1.)*.05*fw;
  #elif CLS==11
    vec2 cel=vec2(vQ.x/.9,vQ.y/.5); vec2 f=fract(cel), id=floor(cel);
    float fenda=step(.36,f.y)*step(f.y,.58)*step(.12,f.x)*step(f.x,.88)*step(.4,hs(id+vSeed*3.));
    vec3 painel=diffuseColor.rgb*(.96+.05*hs(id+vSeed))*(1.-.08*step(.97,f.x))*(1.-.06*step(f.y,.03));
    float fw=clamp(max(fwidth(cel.x),fwidth(cel.y))*1.4-.35,0.,1.);
    diffuseColor.rgb=mix(mix(painel,vec3(.07,.1,.14),fenda),painel*.96,fw)*(.82+.18*smoothstep(0.,2.,vQ.z));
    gJan=fenda*(1.-fw);
    emJ=vec3(1.,.92,.78)*fenda*step(.7,hs(id+4.))*.7*(1.-fw);
  #elif CLS==3 || CLS==5 || CLS==6 || CLS==7
    vec2 tj=vec2(vQ.x/.24+.5*mod(floor(vQ.y/.085),2.),vQ.y/.085);
    float argamassa=max(step(.9,fract(tj.x)),step(.82,fract(tj.y)));
    float fwt=clamp(max(fwidth(tj.x),fwidth(tj.y))-.3,0.,1.);
    vec3 tijolo=diffuseColor.rgb*(.78+.45*hs(floor(tj)+vSeed))*mix(1.-.35*argamassa,.86,fwt);
    tijolo*=.7+.3*smoothstep(0.,1.6,vQ.z)+.15*(fbm(vec2(vQ.x*2.,vQ.y*.4)+vSeed)-.5);
    vec2 cel=vec2(vQ.x/.62,vQ.y/.42); vec2 f=fract(cel), id=floor(cel);
    float jan=step(.3,f.x)*step(f.x,.7)*step(.24,f.y)*step(f.y,.78)*step(.42,vQ.z);
    float fw=clamp(max(fwidth(cel.x),fwidth(cel.y))*1.4-.35,0.,1.);
    #if CLS==3 || CLS==6
      /* reboco que descasca: a parede de cima é rebocada, a de baixo mostra o tijolo */
      float pm=fbm(vQ.xy*vec2(.3,.55)+vSeed*9.)+.18*smoothstep(1.4,3.2,vQ.z)-.1;
      vec3 reboco=mix(vec3(.62,.54,.43),vec3(.48,.43,.37),hs(vec2(vSeed,4.)))*(.8+.35*fbm(vQ.xy*2.6+vSeed));
      #if CLS==6
        reboco=diffuseColor.rgb*(.82+.3*fbm(vQ.xy*1.8+vSeed*3.));
        pm=pm+.3;
      #endif
      float reb=smoothstep(.5,.6,pm);
      vec3 parede=mix(tijolo,reboco,reb*.9);
      /* fuligem escorrendo das janelas e umidade na base */
      parede*=1.-.32*smoothstep(.2,.9,fbm(vec2(vQ.x*3.2,vQ.y*.14)+vSeed))*step(.3,f.y)*(1.-jan);
      parede*=1.-.35*smoothstep(1.1,0.,vQ.z)*(.5+.5*fbm(vQ.xy*2.));
      float ac=step(.7,hs(id+vSeed*7.1));
      diffuseColor.rgb=mix(mix(parede,vec3(.05,.045,.04),jan),parede*.8,fw);
      emJ=mix(jan*ac*qente*(.5+.5*hs(id+1.7)),qente*.09,fw);
      if(jan>.5&&fw<.6){float persiana=step(.55,hs(id+vSeed*2.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.12,.09)*(.6+.8*step(.5,fract(vQ.y*9.))),persiana*.6);emJ*=1.-persiana*.7;}
      if(vBloco>.5&&SEM_MARCAS<.5){
        float terreo=step(.05,vQ.z)*step(vQ.z,.34);
        diffuseColor.rgb=mix(diffuseColor.rgb,vCorB*(.55+.25*step(.5,fract(vQ.x*1.6))),terreo*.85);
        if(hs(vec2(vSeed,7.))<.5&&fw<.55){
          vec2 q=vec2(vQ.x-(hs(vec2(vSeed,2.))-.5)*.5,vQ.z-1.12);
          if(abs(q.x)<.29&&abs(q.y)<.25){
            vec3 pc=vec3(.74,.72,.66);
            float listra=step(.5,fract((q.x+q.y)*6.))*step(q.y,-.13);
            pc=mix(pc,vCorB,listra);
            vec2 uvn=vec2((q.x+.2)/.4,(q.y+.09)/.3);
            float num=(uvn.x>0.&&uvn.x<1.&&uvn.y>0.&&uvn.y<1.)?texture2D(uDig,vec2((vBloco-1.+uvn.x)/12.,uvn.y)).a:0.;
            pc=mix(pc,vec3(.07,.06,.05),num);
            pc*=.62+.4*fbm(vQ.xy*4.+vSeed*5.);
            diffuseColor.rgb=mix(diffuseColor.rgb,pc,1.-fw*1.6);
            emJ*=fw;
          }
        }
      }
    #elif CLS==7
      float costela=.78+.22*sin(vQ.x*34.);
      float ferrugem=smoothstep(.45,.8,fbm(vec2(vQ.x*1.6,vQ.y*.22)+vSeed*4.));
      vec3 chapa=diffuseColor.rgb*costela*mix(1.,.62,ferrugem)*mix(vec3(1.),vec3(1.5,.82,.5),ferrugem*.8);
      chapa*=.72+.3*smoothstep(0.,1.6,vQ.z);
      chapa*=1.-.25*smoothstep(1.1,0.,vQ.z);
      float jan2=jan*step(.55,hs(id+vSeed*3.));
      diffuseColor.rgb=mix(mix(chapa,vec3(.05,.045,.04),jan2),chapa*.85,fw);
      emJ=mix(jan2*qente*(.5+.5*hs(id+2.7))*step(.5,hs(id+9.)),vec3(0.),fw);
    #else
      float fuligem=smoothstep(.2,2.6,vQ.z)*(.5+.5*fbm(vQ.xy*.9+vSeed));
      tijolo*=mix(1.,.25,fuligem);
      float brasa=step(.86,hs(id+vSeed*3.3))*(.55+.45*sin(uT*5.+id.x*2.+vSeed*9.));
      diffuseColor.rgb=mix(mix(tijolo,vec3(.02),jan),tijolo*.75,fw);
      emJ=mix(jan*brasa*vec3(1.,.36,.08)*1.4,vec3(0.),fw);
    #endif
  #elif CLS==4
    vec2 pl=vec2(vQ.x/2.4,vQ.y/1.6);
    float linha=max(step(.985,fract(pl.x)),step(.97,fract(pl.y)));
    float fwp=clamp(max(fwidth(pl.x),fwidth(pl.y))*8.-.3,0.,1.);
    float mancha=fbm(vQ.xy*vec2(.35,.18)+vSeed*3.);
    float escorrido=vn(vec2(vQ.x*2.2,vQ.y*.08));
    vec3 cor=diffuseColor.rgb*(.78+.38*mancha)*(1.-.28*escorrido*smoothstep(8.,0.,vQ.z));
    cor*=.72+.28*smoothstep(0.,3.,vQ.z);
    diffuseColor.rgb=mix(cor*(1.-.35*linha),cor*.96,fwp);
  #elif CLS==8
    vec2 cel=vec2(vQ.x/.9,vQ.y/.7); vec2 f=fract(cel), id=floor(cel);
    float buraco=step(.2,f.x)*step(f.x,.8)*step(.2,f.y)*step(f.y,.78)*step(.55,hs(id+vSeed*6.));
    float fw=clamp(max(fwidth(cel.x),fwidth(cel.y))*1.4-.35,0.,1.);
    float fu=smoothstep(.1,2.4,vQ.z)*(.5+.5*fbm(vQ.xy*.7+vSeed));
    vec3 conc=diffuseColor.rgb*(.7+.4*fbm(vQ.xy*vec2(.5,.3)+vSeed*2.))*mix(1.,.32,fu);
    diffuseColor.rgb=mix(mix(conc,vec3(.015),buraco),conc*.9,fw);
    emJ=buraco*(1.-fw)*step(.9,hs(id+vSeed))*vec3(1.,.32,.07)*(.5+.5*sin(uT*4.+id.x*3.))*.9;
  #elif CLS==13
    float tabua=.82+.18*sin(vQ.x*22.)*step(.2,hs(vec2(floor(vQ.x*3.),vSeed)));
    float veio=fbm(vec2(vQ.x*5.,vQ.y*.8)+vSeed);
    diffuseColor.rgb*=tabua*(.75+.4*veio)*(.7+.3*smoothstep(0.,1.2,vQ.z));
  #endif
}else{
  #if CLS==10 || CLS==11
    vec2 rt=vQ.xz*.0;diffuseColor.rgb*=.86+.06*hs(floor(vQ.xy*1.4)+vSeed);
  #else
    diffuseColor.rgb*=.5+.2*hs(vec2(vSeed,1.));
  #endif
}
#endif
`;

/* o pedaço do vértice: textura da parede, torção das torres e a curva que faz o prédio acompanhar a rua */
const VERT_BEGIN=`#include <begin_vertex>
vec3 esc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
vec4 wq=modelMatrix*instanceMatrix*vec4(position,1.);
#ifdef FORMA_CIL
  float uu=atan(position.z,position.x)*.5*esc.x;
#else
  float uu=abs(normal.x)>.5?position.z*esc.z:position.x*esc.x;
#endif
vQ=vec3(uu,wq.y,position.y*esc.y);
vTopo=abs(normal.y);vSemente=aSeed;vBloco=aBloco;
vCorB=uBlocos[int(clamp(aBloco-1.,0.,11.))];
float twA=aE.x*position.y;
if(abs(aE.x)>.0001){float cs=cos(twA),sn=sin(twA);transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;}
if(aE.y>.5){
  mat3 Rm=mat3(instanceMatrix[0].xyz/esc.x,instanceMatrix[1].xyz/esc.y,instanceMatrix[2].xyz/esc.z);
  vec3 C=instanceMatrix[3].xyz;
  vec3 wpos=(instanceMatrix*vec4(transformed,1.)).xyz;
  float rc=length(C.xz);
  if(rc>8.){
    vec2 er=C.xz/rc;vec2 tg=vec2(-er.y,er.x);
    vec2 d=wpos.xz-C.xz;float u=dot(d,tg),v=dot(d,er);
    float dl=u/rc;float cs=cos(dl),sn=sin(dl);
    vec2 np=(rc+v)*(cs*er+sn*tg);
    transformed=(transpose(Rm)*(vec3(np.x,wpos.y,np.y)-C))/esc;
  }
}`;
const VERT_NORMAL=`#include <beginnormal_vertex>
if(abs(aE.x)>.0001){float an=aE.x*position.y;float cs=cos(an),sn=sin(an);objectNormal.xz=mat2(cs,-sn,sn,cs)*objectNormal.xz;}`;
const VERT_DECL='attribute float aSeed;attribute float aBloco;attribute vec2 aE;uniform vec3 uBlocos[12];\nvarying vec3 vQ;varying float vTopo;varying float vSemente;varying float vBloco;varying vec3 vCorB;\n';

const CACHE={};
function materialPredio(cls,forma,sem){
  const k=cls+'_'+forma+'_'+sem;if(CACHE[k])return CACHE[k];
  let m;
  if(cls===9){m=new T.MeshBasicMaterial({color:'#ffffff'});m.fog=true;return CACHE[k]={mat:m,depth:null};}
  const brancos=cls===10||cls===11;
  if(brancos){m=new T.MeshStandardMaterial({color:'#ffffff',roughness:.5,metalness:0,envMapIntensity:.9});}
  else m=new T.MeshLambertMaterial({color:'#ffffff'});
  if(cls===0){return CACHE[k]={mat:m,depth:null};}
  m.extensions={derivatives:true};
  const defines=Object.assign({CLS:cls,SEM_MARCAS:sem?'1.':'0.'},forma===1?{FORMA_CIL:1}:{});
  m.onBeforeCompile=sh=>{
    sh.uniforms.uT=U.uT;sh.uniforms.uBlocos=U.uBlocos;sh.uniforms.uDig=U.uDig;
    sh.defines=Object.assign(sh.defines||{},defines);
    sh.vertexShader=VERT_DECL+sh.vertexShader.replace('#include <beginnormal_vertex>',VERT_NORMAL).replace('#include <begin_vertex>',VERT_BEGIN);
    let fs='uniform float uT;uniform sampler2D uDig;varying vec3 vQ;varying float vTopo;varying float vSemente;\n#define vSeed (floor(vSemente*256.+.5)/256.)\nvarying float vBloco;varying vec3 vCorB;\n'+RUIDO+sh.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+FACHADA)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emJ;');
    if(brancos)fs=fs.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nroughnessFactor=mix(.62,.08,gJan);metalnessFactor=mix(0.,.55,gJan);');
    sh.fragmentShader=fs;
  };
  m.customProgramCacheKey=()=>'predio'+cls+'_'+forma+'_'+sem;
  /* o mesmo desenho para a sombra, para torção e curva não ficarem sem sombra certa */
  const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  dm.onBeforeCompile=sh=>{
    sh.vertexShader='attribute vec2 aE;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 esc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      if(abs(aE.x)>.0001){float an=aE.x*position.y;float cs=cos(an),sn=sin(an);transformed.xz=mat2(cs,-sn,sn,cs)*transformed.xz;}
      if(aE.y>.5){
        mat3 Rm=mat3(instanceMatrix[0].xyz/esc.x,instanceMatrix[1].xyz/esc.y,instanceMatrix[2].xyz/esc.z);
        vec3 C=instanceMatrix[3].xyz;vec3 wpos=(instanceMatrix*vec4(transformed,1.)).xyz;float rc=length(C.xz);
        if(rc>8.){vec2 er=C.xz/rc;vec2 tg=vec2(-er.y,er.x);vec2 d=wpos.xz-C.xz;float u=dot(d,tg),v=dot(d,er);
          float dl=u/rc;float cs=cos(dl),sn=sin(dl);vec2 np=(rc+v)*(cs*er+sn*tg);
          transformed=(transpose(Rm)*(vec3(np.x,wpos.y,np.y)-C))/esc;}
      }`);
  };
  dm.customProgramCacheKey=()=>'depthbend';
  return CACHE[k]={mat:m,depth:dm};
}

/* ---------- formas repetidas: um desenho só para cada forma ---------- */
function prisma(){
  const g=new T.BufferGeometry(),p=[],n=[];
  const tri=(a,b,c)=>{p.push(...a,...b,...c);const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;for(let i=0;i<3;i++)n.push(nx/l,ny/l,nz/l);};
  const A=[-.5,0,-.5],B=[.5,0,-.5],Cc=[.5,0,.5],Dd=[-.5,0,.5],E=[-.5,1,0],F=[.5,1,0];
  tri(A,Dd,E);tri(B,F,Cc);               /* empenas */
  tri(A,E,F);tri(A,F,B);                 /* água de trás */
  tri(Dd,Cc,F);tri(Dd,F,E);              /* água da frente */
  tri(A,B,Cc);tri(A,Cc,Dd);              /* fundo */
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));return g;
}
function meiaCana(){
  const sh=new T.Shape();sh.moveTo(-.5,0);sh.absarc(0,0,.5,PI,0,true);sh.lineTo(-.5,0);
  const g=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false,curveSegments:14});
  g.translate(0,0,-.5);g.scale(1,2,1);g.rotateY(PI/2);g.rotateY(-PI/2);return g; /* arco ao longo do eixo z; o eixo longo vira x abaixo */
}
function formas(){
  const caps=new T.LatheGeometry([[0,0],[.5,0],[.5,.72],[.47,.82],[.38,.92],[.2,.985],[0,1]].map(p=>new T.Vector2(p[0],p[1])),24);
  const pedra=new T.DodecahedronGeometry(.5,0);{const pp=pedra.attributes.position;for(let i=0;i<pp.count;i++){pp.setXYZ(i,pp.getX(i)*(1+(Math.sin(i*12.9)*.5)*.3),pp.getY(i)*(1+(Math.sin(i*7.3)*.5)*.3),pp.getZ(i)*(1+(Math.sin(i*3.7)*.5)*.3));}pedra.computeVertexNormals();}
  pedra.translate(0,.32,0);
  const barril=meiaCana();barril.rotateY(PI/2);
  return [
    new T.BoxGeometry(1,1,1).translate(0,.5,0),                              /* 0 caixa */
    new T.CylinderGeometry(.5,.5,1,28).translate(0,.5,0),                    /* 1 cilindro */
    new T.ConeGeometry(.5,1,22).translate(0,.5,0),                           /* 2 cone */
    new T.SphereGeometry(.5,28,14,0,TAU,0,PI/2).scale(1,2,1),                /* 3 cúpula */
    (()=>{const a=new T.CylinderGeometry(.5,.5,1,32,1,false,0,PI);a.rotateZ(PI/2);a.scale(1,2,1);return a;})(), /* 4 arco */
    prisma(),                                                                /* 5 telhado de duas águas */
    barril,                                                                  /* 6 telhado em cana */
    caps,                                                                    /* 7 cápsula */
    new T.CylinderGeometry(.5,.33,1,28,14).translate(0,.5,0),                /* 8 torre afilada */
    new T.CylinderGeometry(.5,.5,1,40).translate(0,.5,0),                    /* 9 anel/disco */
    pedra,                                                                   /* 10 pedra */
    new T.SphereGeometry(.5,18,12).translate(0,.5,0),                        /* 11 esfera */
    new T.BoxGeometry(1,1,1,1,16,1).translate(0,.5,0)                        /* 12 caixa com segmentos (torção) */
  ];
}

/* ---------- texturas desenhadas na hora ---------- */
function hsj(x,y){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
function vnj(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=hsj(ix,iy),b=hsj(ix+1,iy),c=hsj(ix,iy+1),d=hsj(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;}
const fbmj=(x,y,o)=>{let s=0,a=.5,f=1;for(let i=0;i<(o||5);i++){s+=vnj(x*f,y*f)*a;f*=2.03;a*=.5;}return s;};
/* fumaça: 4 nuvens diferentes num só quadro; borda mole, miolo em lobos, luz vindo de cima à esquerda */
function texFumaca(){
  const S=192,c=document.createElement('canvas');c.width=c.height=S*2;const g=c.getContext('2d');
  for(let q=0;q<4;q++){
    const im=g.createImageData(S,S),d=im.data,ox=(q%2)*S,oy=Math.floor(q/2)*S,sd=q*13.7;
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
      const u=(x/S-.5)*2,v=(y/S-.5)*2,r=Math.hypot(u,v);
      const wx=fbmj(u*1.7+sd,v*1.7,3)-.5,wy=fbmj(u*1.7+9.1,v*1.7+sd,3)-.5;
      const n=fbmj(u*2.4+wx*1.6+sd,v*2.4+wy*1.6,5);
      let a=(n-.2)*2.2-r*r*1.35;a=Math.max(0,Math.min(1,a));a=a*a*(3-2*a);
      const luz=.55+.45*Math.max(0,Math.min(1,(-u*.55-v*.8)*.6+.5+(n-.5)*.7));
      const i=(y*S+x)*4,l=Math.floor(luz*255);d[i]=d[i+1]=d[i+2]=l;d[i+3]=Math.floor(a*255);
    }
    g.putImageData(im,ox,oy);
  }
  const t=new T.CanvasTexture(c);t.anisotropy=2;return t;
}
function texFogo(){
  const W=64,H=128,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=(x/W-.5)*2,h=1-y/H;               /* h: 0 no pé da chama, 1 na ponta */
    const n=fbmj(u*2.2+h*.6,h*3.4,4);
    const larg=Math.pow(Math.max(0,1-h),.75)*.62*(.65+.7*n);
    const dd=Math.abs(u)/Math.max(.001,larg);
    let a=Math.max(0,1-dd);a=Math.pow(a,1.4)*Math.min(1,h*9)*(1-Math.pow(h,2.4));
    const k=Math.min(1,Math.max(0,a*1.15-h*.2));
    const i=(y*W+x)*4;d[i]=255;d[i+1]=Math.floor(60+190*k*k);d[i+2]=Math.floor(10+190*Math.pow(k,4));d[i+3]=Math.floor(Math.min(1,a*1.3)*255);
  }
  g.putImageData(im,0,0);return new T.CanvasTexture(c);
}
function texBrilho(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.18,'rgba(255,255,255,.55)');gr.addColorStop(.5,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);}
function texMarca(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.strokeStyle='#ff6a1a';g.lineWidth=9;g.lineCap='round';g.beginPath();g.arc(64,64,34,0,TAU);g.stroke();
  g.fillStyle='#ff6a1a';g.beginPath();g.arc(64,64,9,0,TAU);g.fill();
  g.lineWidth=5;g.globalAlpha=.7;g.beginPath();g.arc(64,64,50,-.9,.9);g.stroke();g.globalAlpha=.4;g.beginPath();g.arc(64,64,58,-.9,.9);g.stroke();
  return new T.CanvasTexture(c);}
function texNumeros(){
  const c=document.createElement('canvas');c.width=12*64;c.height=64;const g=c.getContext('2d');
  g.fillStyle='#fff';g.font='bold 50px Impact, Arial Narrow, sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<12;i++)g.fillText(String(i+1),i*64+32,35);
  g.globalCompositeOperation='destination-out';for(let i=0;i<12;i++)g.fillRect(i*64,30,64,3);
  return new T.CanvasTexture(c);
}

/* ---------- nuvens e chamas: quadrados virados para a câmera, animados no shader ---------- */
function nuvem(lista,tex,aditivo,atlas){
  const n=lista.length,base=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry();
  g.index=base.index;g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv);
  const C=new Float32Array(n*3),P=new Float32Array(n*4),K=new Float32Array(n*3);
  lista.forEach((o,i)=>{C.set(o.c,i*3);P.set(o.p,i*4);K.set(o.k,i*3);});
  g.setAttribute('aC',new T.InstancedBufferAttribute(C,3));g.setAttribute('aP',new T.InstancedBufferAttribute(P,4));g.setAttribute('aK',new T.InstancedBufferAttribute(K,3));
  g.instanceCount=n;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:!aditivo,blending:aditivo?T.AdditiveBlending:T.NormalBlending,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{uTex:{value:tex},uT:{value:0},uSol:U.uSol}]),
    vertexShader:`uniform float uT;uniform vec3 uSol;attribute vec3 aC;attribute vec4 aP;attribute vec3 aK;varying vec2 vUv;varying float vA;varying float vY;varying float vFs;varying float vF;
    #include <fog_pars_vertex>
    void main(){
      float tam=aP.x, vel=aP.y, fase=aP.z, vida=aP.w; vec3 c=aC; float a=aK.y; float t=0.;
      if(aK.z>1.5){
        float f1=sin(uT*11.+fase*40.)+.5*sin(uT*23.+fase*9.);
        tam*=.88+.12*f1; c.y+=tam*.42; c.x+=sin(uT*5.+fase*20.)*tam*.06; a*=.82+.18*sin(uT*17.+fase*30.);
      }else if(aK.z>.5){
        t=fract(uT*vel/vida+fase); c.y+=t*vida; c.x+=t*t*vida*.5+sin(t*6.+fase*30.)*tam*.12*t; c.z+=t*vida*.14+cos(t*5.+fase*20.)*tam*.1*t;
        tam*=.42+t*1.9; a*=smoothstep(0.,.1,t)*(1.-t);
      }else{
        c.x+=sin(uT*.05+fase*6.28)*vel*10.; c.z+=cos(uT*.04+fase*5.)*vel*10.; c.y+=sin(uT*.1+fase*9.)*.8;
      }
      vec4 mvPosition=modelViewMatrix*vec4(c,1.);
      float g=fase*6.28+uT*.05*(fase-.5); vec2 q=mat2(cos(g),-sin(g),sin(g),cos(g))*position.xy;
      if(aK.z>1.5) q=position.xy*vec2(.62,1.);
      mvPosition.xy+=q*tam; vUv=uv; vA=a; vY=aK.x+t*.35;
      vec3 vd=normalize(c-cameraPosition); vFs=pow(max(dot(vd,uSol),0.),4.);
      vF=fase;
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader:`uniform sampler2D uTex;uniform vec3 uSol;varying vec2 vUv;varying float vA;varying float vY;varying float vFs;varying float vF;
    #include <fog_pars_fragment>
    void main(){
      ${aditivo?'vec4 t=texture2D(uTex,vUv);gl_FragColor=vec4(t.rgb*t.a*vA,1.);':
      `vec2 uv2=vUv;
      ${atlas?'float qv=floor(fract(vF*7.31)*4.);uv2=(vUv+vec2(mod(qv,2.),floor(qv*.5)))*.5;':''}
      vec4 t=texture2D(uTex,uv2); float a=t.a*vA; if(a<.004) discard;
      vec3 sombra=vec3(.13,.105,.1), sol=vec3(.78,.55,.4);
      vec3 cor=mix(sombra,sol,clamp(vY*.85+t.r*.5,0.,1.))*(.55+.7*t.r);
      cor+=vec3(.5,.2,.05)*(1.-vUv.y)*(1.-vY)*.75;
      cor+=vec3(1.,.5,.22)*vFs*(.35+.5*t.r);
      gl_FragColor=vec4(cor,a);
      #ifdef USE_FOG
      float ff=smoothstep(fogNear,fogFar,fogDepth)*.62; gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff);
      #endif`}
    }`});
  mat.uniforms.uT=U.uT;
  const m=new T.Mesh(g,mat);m.frustumCulled=false;m.userData.total=n;return m;
}

/* ---------- gente: bonecos com cabeça, tronco, braços e pernas que balançam, animados no shader ---------- */
function corpoGeo(detalhe){
  const partes=[],add=(geo,parte)=>{const g=geo.index?geo.toNonIndexed():geo;const n=g.attributes.position.count;const a=new Float32Array(n).fill(parte);g.setAttribute('aParte',new T.BufferAttribute(a,1));partes.push(g);};
  const L=detalhe?6:5,caixa=(w,h,d,x,y,z,p)=>add(new T.BoxGeometry(w,h,d).translate(x,y,z),p);
  /* tronco: ombros, cintura e barra do casaco */
  const perfil=(detalhe?[[0,.165],[.064,.165],[.051,.25],[.075,.34],[.036,.372],[0,.385]]:[[0,.165],[.066,.165],[.052,.25],[.074,.342],[0,.382]]).map(p=>new T.Vector2(p[0],p[1]));
  add(new T.LatheGeometry(perfil,L).scale(1.1,1,.66),0);
  add(new T.SphereGeometry(.041,L,detalhe?6:4).scale(.93,1.12,.98).translate(0,.42,0),1);
  for(const [x,parte] of [[-.033,2],[.033,3]]){
    add(new T.CylinderGeometry(.028,.019,.18,detalhe?6:4,2,true).translate(x,.102,0),parte);   /* com joelho */
    caixa(.042,.028,.074,x,.014,.013,parte);}
  for(const [x,parte] of [[-.092,4],[.092,5]]){add(new T.CylinderGeometry(.022,.015,.17,detalhe?6:4,1,true).rotateZ(x<0?-.09:.09).translate(x,.258,0),parte);
    if(detalhe)add(new T.SphereGeometry(.017,5,3).translate(x*1.09,.17,0),1);}
  caixa(.16,.11,.11,0,.405,-.075,6);                                   /* carga nas costas */
  add(new T.SphereGeometry(.047,L,detalhe?4:3,0,Math.PI*2,0,Math.PI*.47).translate(0,.426,-.004),7);  /* boina */
  add(new T.SphereGeometry(.054,L,2,Math.PI*.72,Math.PI*1.56,0,Math.PI*.72).translate(0,.42,-.008),8); /* capuz */
  add(new T.CylinderGeometry(.036,.084,.006,L,1,true).translate(0,.451,0),9);add(new T.CylinderGeometry(.03,.044,.042,L,1,false).translate(0,.468,0),9); /* chapéu de aba */
  add(new T.CylinderGeometry(.058,.098,.165,L,1,true).scale(1,1,.72).translate(0,.135,0),10);       /* casaco longo ou saia */
  add(new T.SphereGeometry(.048,L,3,0,Math.PI*2,0,Math.PI*.62).scale(1,1.25,1).translate(0,.412,-.012),11); /* cabelo comprido */
  caixa(.075,.095,.045,0,.29,-.066,12);                                /* mochila */
  if(detalhe){add(new T.PlaneGeometry(.011,.008).translate(-.015,.427,.042),13);add(new T.PlaneGeometry(.011,.008).translate(.015,.427,.042),13); /* olhos */
    caixa(.135,.018,.094,0,.232,0,14);                                 /* cinto */
    caixa(.066,.024,.07,0,.374,.002,15);}                              /* lenço */
  let n=0;partes.forEach(p=>n+=p.attributes.position.count);
  const P=new Float32Array(n*3),N=new Float32Array(n*3),A=new Float32Array(n);let o=0;
  partes.forEach(p=>{P.set(p.attributes.position.array,o*3);N.set(p.attributes.normal.array,o*3);A.set(p.attributes.aParte.array,o);o+=p.attributes.position.count;});
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('aParte',new T.BufferAttribute(A,1));
  return g;
}
function povo(lista,sol,detalhe){
  const n=lista.length,g=corpoGeo(detalhe);
  const A=new Float32Array(n*4),B=new Float32Array(n*4),Cc=new Float32Array(n*4),K=new Float32Array(n*3);
  lista.forEach((o,i)=>{A.set(o.a,i*4);B.set(o.b,i*4);Cc.set(o.c,i*4);K.set(o.cor,i*3);});
  g.setAttribute('aA',new T.InstancedBufferAttribute(A,4));g.setAttribute('aB',new T.InstancedBufferAttribute(B,4));g.setAttribute('aC',new T.InstancedBufferAttribute(Cc,4));g.setAttribute('aCor',new T.InstancedBufferAttribute(K,3));
  g.instanceCount=n;
  const comum=`uniform float uT,uSirene,uMultidao;uniform vec3 uSol;uniform vec4 uAnel[8];
    attribute vec4 aA;attribute vec4 aB;attribute vec4 aC;attribute vec3 aCor;attribute float aParte;
    const float PI_=3.14159265;
    void gente(out vec3 wp,out float hd,out float walk,out float vis){
      float tipo=aA.x;wp=vec3(0.);hd=0.;walk=0.;vis=1.;
      if(tipo<.5){
        int k=int(aA.y+.5);vec4 q=uAnel[k];float amp=aB.x,sp=aA.w;
        float x=aB.z+uT*abs(sp)/(4.*amp*q.x);float fr=fract(x);float tri=abs(fr-.5)*4.-1.;float dn=sign(fr-.5)*sign(sp);
        float a=aA.z+amp*tri;float rr=q.x+q.y*sin(q.z*a+q.w)+aC.x;
        wp=vec3(rr*sin(a),aB.y,-rr*cos(a));hd=a+(dn>0.?PI_*.5:-PI_*.5);walk=1.;
      }else if(tipo<1.5){
        float r0=aA.z,r1=aA.w,L=r1-r0;float x=aB.z+uT*aB.x/(2.*L);float fr=fract(x);float t=abs(fr-.5)*2.;
        float r=r0+L*t;float ar=aA.y+.016*sin(r*.085+aA.y*5.);
        wp=vec3(r*sin(ar),aB.y,-r*cos(ar));hd=ar+(fr>.5?0.:PI_);walk=1.;
      }else if(tipo<3.5||tipo>3.5&&tipo<4.5){
        wp=vec3(aA.y*sin(aA.z),aB.y,-aA.y*cos(aA.z));hd=aC.z+sin(uT*.3+aB.z*20.)*.25*step(2.5,tipo);
        if(tipo<2.5)vis=smoothstep(.25,.75,uSirene);else if(tipo>3.5)vis=smoothstep(.2,.8,uMultidao);
      }else if(tipo<6.5){
        vec2 P0=vec2(aA.y,aA.z),P1=vec2(aA.w,aB.y);float L=max(length(P1-P0),1.);float x=aB.z+uT*aB.x/(2.*L);float fr=fract(x);float t=abs(fr-.5)*2.;
        vec2 p=mix(P0,P1,t);wp=vec3(p.x,aB.w,-p.y);hd=atan(P1.x-P0.x,P1.y-P0.y)+(fr>.5?0.:PI_);walk=1.;
      }else{
        float a=aA.z+uT*aA.w;wp=vec3(aA.y*sin(a),aB.y,-aA.y*cos(a));hd=a+(aA.w>0.?PI_*.5:-PI_*.5);walk=1.;
      }
    }`;
  const mat=new T.ShaderMaterial({fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{uSol:{value:sol}}]),
    vertexShader:comum+`varying vec3 vCor;
    #include <fog_pars_vertex>
    void main(){
      vec3 wp;float hd,walk,vis;gente(wp,hd,walk,vis);
      float ph=uT*(5.+aB.z*2.)+aB.z*40.;
      vec3 p=position;float parte=aParte;vec3 nn=normal;
      float sw=sin(ph)*walk;
      float carrega=step(9.5,aC.y),tom=mod(aC.y,10.);
      /* cada um sorteia o que veste; agente (roupa quase preta) usa sempre capacete e cinto */
      float h1=fract(sin(aB.z*913.7)*4375.5),h2=fract(sin(aB.z*277.3+1.7)*9631.1),h3=fract(sin(aB.z*541.9+4.2)*1733.3);
      float agente=step(dot(aCor,vec3(1.)),.3),rico=step(1.75,dot(aCor,vec3(1.)));
      float liga=1.;
      if(parte>5.5&&parte<6.5)liga=carrega;
      else if(parte>6.5&&parte<7.5)liga=max(agente,step(h1,.34));
      else if(parte>7.5&&parte<8.5)liga=(1.-agente)*(1.-rico)*step(.34,h1)*step(h1,.55);
      else if(parte>8.5&&parte<9.5)liga=(1.-agente)*rico*step(.34,h1)*step(h1,.68);
      else if(parte>9.5&&parte<10.5)liga=max(agente,step(h2,mix(.3,.55,rico)));
      else if(parte>10.5&&parte<11.5)liga=(1.-agente)*step(.68,h1)*step(.45,h2);
      else if(parte>11.5&&parte<12.5)liga=(1.-rico)*(1.-carrega)*step(h3,.3);
      else if(parte>14.5)liga=(1.-agente)*step(.62,h3);
      p=mix(vec3(0.,.3,0.),p,liga);
      float largura=.9+.24*h3;if(parte<1.5&&parte<.5||parte>9.5&&parte<10.5)p.xz*=largura;
      if(parte>1.5&&parte<3.5){float lado=parte<2.5?1.:-1.;float s=sw*.62*lado;
        if(position.y<.1){float kk=max(0.,-cos(ph)*lado)*1.1*walk;vec3 j=p-vec3(0.,.102,0.);j.yz=vec2(j.y*cos(kk)-j.z*sin(kk),j.y*sin(kk)+j.z*cos(kk));p=j+vec3(0.,.102,0.);}vec3 q=p-vec3(0.,.17,0.);q.yz=vec2(q.y*cos(s)-q.z*sin(s),q.y*sin(s)+q.z*cos(s));p=q+vec3(0.,.17,0.);}
      else if(parte>3.5&&parte<5.5){p.x*=mix(1.,largura,.6);float s=carrega>.5?-2.5:(walk>.5?sw*.55:sin(uT*.8+aB.z*30.)*.08)*(parte<4.5?-1.:1.);vec3 q=p-vec3(0.,.33,0.);q.yz=vec2(q.y*cos(s)-q.z*sin(s),q.y*sin(s)+q.z*cos(s));p=q+vec3(0.,.33,0.);}
      p.y+=walk*abs(sin(ph))*.014;
      if(parte<1.5&&parte>.5)p.x+=sin(uT*.7+aB.z*50.)*.004;
      p*=aC.w*vis;
      float c=cos(hd),s=sin(hd);
      p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);nn.xz=vec2(nn.x*c-nn.z*s,nn.x*s+nn.z*c);
      vec3 pele=tom<.5?vec3(.89,.72,.58):tom<1.5?vec3(.72,.54,.4):tom<2.5?vec3(.56,.39,.27):vec3(.38,.26,.19);
      vec3 cabelo=h2<.6?vec3(.09,.07,.06):h2<.85?vec3(.28,.17,.09):vec3(.55,.54,.52);
      vec3 base=aCor,calca=h3<.5?aCor*.5+vec3(.02,.02,.03):vec3(.16,.15,.17)+aCor*.12;
      if(parte<.5)base=aCor;
      else if(parte<1.5)base=(position.y>.437||position.z<-.026&&position.y>.4)?cabelo:pele;
      else if(parte<3.5)base=position.y<.032?vec3(.07,.055,.05):calca;
      else if(parte<5.5)base=aCor*.9;
      else if(parte<6.5)base=vec3(.5,.37,.2);
      else if(parte<7.5)base=agente>.5?vec3(.03,.03,.035):aCor*.62;
      else if(parte<8.5)base=aCor*.78;
      else if(parte<9.5)base=h2<.5?vec3(.82,.76,.62):vec3(.2,.19,.21);
      else if(parte<10.5)base=aCor*.82;
      else if(parte<11.5)base=cabelo;
      else if(parte<12.5)base=vec3(.27,.2,.13);
      else if(parte<13.5)base=vec3(.08,.05,.04);
      else if(parte<14.5)base=agente>.5?vec3(.85,.34,.08):vec3(.14,.1,.07);
      else base=h2<.33?vec3(.66,.22,.14):h2<.66?vec3(.8,.6,.2):vec3(.25,.4,.5);
      vCor=base*(.46+.62*max(dot(nn,uSol),0.))*(.78+.22*smoothstep(0.,.3,position.y));
      vec4 mvPosition=modelViewMatrix*vec4(wp+p,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader:`varying vec3 vCor;
    #include <fog_pars_fragment>
    void main(){gl_FragColor=vec4(vCor,1.);
    #include <fog_fragment>
    }`});
  ['uT','uSirene','uMultidao','uAnel'].forEach(k=>mat.uniforms[k]=U[k]);
  const m=new T.Mesh(g,mat);m.frustumCulled=false;
  /* sombra de mancha embaixo de cada um */
  const gb=new T.InstancedBufferGeometry(),cp=new T.CircleGeometry(.17,10).rotateX(-PI/2);
  gb.setAttribute('position',cp.attributes.position);gb.index=cp.index;gb.setAttribute('normal',cp.attributes.normal);
  ['aA','aB','aC'].forEach(k=>gb.setAttribute(k,g.attributes[k]));gb.instanceCount=n;
  const matB=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uT:U.uT,uSirene:U.uSirene,uMultidao:U.uMultidao,uAnel:U.uAnel,uSol:{value:sol}},
    vertexShader:comum+`void main(){vec3 wp;float hd,walk,vis;gente(wp,hd,walk,vis);vec3 p=position*aC.w*vis;p.y+=.012;gl_Position=projectionMatrix*modelViewMatrix*vec4(wp+p,1.);}`,
    fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,.3);}'});
  const mb=new T.Mesh(gb,matB);mb.frustumCulled=false;mb.renderOrder=1;
  return {corpo:m,mancha:mb};
}

/* ---------- terreno da Terra Queimada: dunas, crateras e morros ao longe ---------- */
function terreno(alt){
  const NR=170,NA=288,pos=new Float32Array((NR+1)*(NA+1)*3),idx=[];
  const rr=i=>i<=44?i/44*112:112*Math.pow(1750/112,(i-44)/(NR-44));
  for(let i=0;i<=NR;i++){const r=rr(i);for(let j=0;j<=NA;j++){const a=j/NA*TAU,x=r*Math.sin(a),y=r*Math.cos(a),o=(i*(NA+1)+j)*3;pos[o]=x;pos[o+1]=alt(x,y);pos[o+2]=-y;}}
  for(let i=0;i<NR;i++)for(let j=0;j<NA;j++){const a=i*(NA+1)+j,b=a+1,c=a+NA+1,d=c+1;idx.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function materialChao(){
  const m=new T.MeshLambertMaterial({color:'#ffffff'});m.extensions={derivatives:true};
  m.onBeforeCompile=sh=>{
    sh.uniforms.uT=U.uT;sh.uniforms.uAnel=U.uAnel;sh.uniforms.uAnelW=U.uAnelW;sh.uniforms.uAvW=U.uAvW;sh.uniforms.uPraca=U.uPraca;sh.uniforms.uQ=U.uQ;sh.uniforms.uQm=U.uQm;sh.uniforms.uCratera=U.uCratera;
    sh.vertexShader='varying vec3 vW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader='uniform vec4 uQ[15];uniform vec2 uQm[15];uniform vec2 uCratera;uniform float uT;uniform vec4 uAnel[8];uniform float uAnelW[8];uniform float uAvW[12];uniform vec2 uPraca;varying vec3 vW;\n'+RUIDO+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 emJ=vec3(0.);
      float r=length(vW.xz);float ang=atan(vW.x,-vW.z);
      float n1=fbm(vW.xz*.06),n2=fbm(vW.xz*.5),n3=vn(vW.xz*2.6);
      /* ---- Terra Queimada ---- */
      float alt=vW.y;
      vec3 cinza=mix(vec3(.15,.12,.1),vec3(.4,.33,.26),n1*.8+n2*.35);
      vec3 carvao=mix(vec3(.03,.026,.024),vec3(.13,.09,.07),n2);
      float perto=1.-smoothstep(112.,230.,r);
      vec3 tq=mix(cinza,carvao,perto*.9);
      tq=mix(tq,tq*.45,smoothstep(-.3,-3.,alt));                  /* fundo das crateras: carvão */
      tq=mix(tq,tq*1.35+vec3(.04,.03,.02),smoothstep(2.,8.,alt)*.6);   /* topo das dunas: cinza clara */
      float vento=sin(dot(vW.xz,vec2(.9,.4))*.9+n1*9.)*.5+.5;
      tq*=.92+.14*vento*smoothstep(150.,300.,r);
      vec2 torto=vec2(fbm(vW.xz*.21),fbm(vW.xz*.21+17.))*1.7;vec2 cv=vor(vW.xz*.2+torto);float crack=1.-smoothstep(0.,.07,cv.y-cv.x);
      float zona=smoothstep(.54,.72,fbm(vW.xz*.035+3.));   /* a brasa só em manchas */
      float fora=smoothstep(115.,123.,r);
      float lava=fora*crack*zona*smoothstep(205.,130.,r)*smoothstep(.25,.6,n2);
      float pulso=.6+.4*sin(uT*1.5+vW.x*.2+vW.z*.17);
      tq=mix(tq,vec3(.02,.015,.012),crack*(.12+.5*zona)*step(120.,r));
      tq*=.82+.36*fbm(vW.xz*.017);
      emJ+=vec3(1.,.28,.04)*lava*pulso*1.5;
      emJ+=vec3(1.,.4,.1)*fora*step(.992,n3)*smoothstep(260.,125.,r)*.9*(.5+.5*sin(uT*7.+vW.x));
      /* quarteirões mortos: o asfalto velho ainda aparece, rachado e coberto de cinza */
      if(r>130.&&r<310.){
        for(int k=0;k<15;k++){vec4 q=uQ[k];vec2 h=uQm[k];if(h.x<=0.)continue;
          vec2 d=vec2(vW.x,-vW.z)-q.xy;vec2 l=vec2(d.x*q.z+d.y*q.w,-d.x*q.w+d.y*q.z);
          if(abs(l.x)>h.x+2.||abs(l.y)>h.y+2.)continue;
          vec2 m=abs(mod(l+h+5.,10.)-5.);float rua=max(1.-smoothstep(1.5,1.75,m.x),1.-smoothstep(1.5,1.75,m.y));
          float borda=max(1.-smoothstep(1.75,2.05,m.x),1.-smoothstep(1.75,2.05,m.y));
          float falha=smoothstep(.3,.62,fbm(vW.xz*.22));
          vec2 rc=vor(vW.xz*.9);float racha=1.-smoothstep(0.,.05,rc.y-rc.x);
          tq=mix(tq,vec3(.23,.2,.17)*(.8+.3*n2),borda*.55*falha);
          tq=mix(tq,vec3(.07,.065,.062)*(.8+.5*n2)*(1.-.45*racha),rua*(.45+.5*falha));
          tq=mix(tq,vec3(.45,.33,.14),(1.-smoothstep(.06,.11,min(m.x,m.y)))*step(.5,fract((l.x+l.y)*.45))*falha*rua*.35);
        }
      }
      /* cratera de guerra: fundo vitrificado e anéis de queimado */
      float dc=length(vec2(vW.x,-vW.z)-uCratera);
      tq=mix(tq,vec3(.025,.02,.018),(1.-smoothstep(12.,30.,dc))*.85);
      tq*=1.-.3*(1.-smoothstep(.0,3.,abs(dc-36.-n2*5.)));
      emJ+=vec3(1.,.3,.05)*(1.-smoothstep(2.,11.,dc))*smoothstep(.45,.75,fbm(vW.xz*.3))*(.7+.3*sin(uT*1.3+dc));
      /* de perto: brita, cascalho escuro e rachaduras finas */
      {float perto2=1.-smoothstep(16.,48.,distance(cameraPosition,vW));
        if(perto2>0.){vec2 g1=vW.xz*3.1;float brita=vn(vW.xz*11.),pedra=step(.82,vn(g1))*step(.45,vn(g1*2.3+5.));
          vec2 fc=vor(vW.xz*1.15+vec2(fbm(vW.xz*.8),fbm(vW.xz*.8+9.))*1.4);float fina=(1.-smoothstep(0.,.045,fc.y-fc.x))*smoothstep(.35,.6,n1+.3*n2);
          tq*=mix(1.,.72+.56*brita,perto2);tq=mix(tq,tq*.4,pedra*perto2);tq=mix(tq,tq*.45,fina*perto2*.8);
          tq*=mix(1.,.8+.4*fbm(vW.xz*.55),perto2);}}
      vec3 solo=tq;
      /* ---- Blocos ---- */
      if(r<118.){
        vec3 chao=mix(vec3(.2,.165,.13),vec3(.15,.12,.1),n1)*(.75+.5*n2);
        float estrada=0.,calcada=0.,faixa=0.;
        for(int k=0;k<8;k++){vec4 q=uAnel[k];float R=q.x+q.y*sin(q.z*ang+q.w);float d=abs(r-R);float w=uAnelW[k];
          estrada=max(estrada,1.-smoothstep(w,w+.15,d));calcada=max(calcada,1.-smoothstep(w+.3,w+.5,d));
          faixa=max(faixa,(1.-smoothstep(.05,.09,d))*step(.5,fract(ang*r/4.)));}
        for(int s=0;s<12;s++){float a0=float(s)*.5235988;float ab=a0+.016*sin(r*.085+a0*5.);float da=abs(mod(ang-ab+3.14159265,6.2831853)-3.14159265)*r;float w=uAvW[s];
          estrada=max(estrada,1.-smoothstep(w,w+.15,da));calcada=max(calcada,1.-smoothstep(w+.3,w+.5,da));
          faixa=max(faixa,(1.-smoothstep(.05,.09,da))*step(.5,fract(r/4.))*step(w,3.));}
        float mancha=fbm(vW.xz*.9)*.6+n2*.4;
        vec3 asfalto=vec3(.15,.135,.122)*(.7+.65*mancha);
        vec3 passeio=vec3(.27,.24,.21)*(.7+.5*n2);
        chao=mix(chao,passeio,calcada);chao=mix(chao,asfalto,estrada);
        chao=mix(chao,vec3(.55,.34,.12),faixa*estrada*.45);
        chao=mix(chao,chao*.6,smoothstep(.55,.8,fbm(vW.xz*1.7))*estrada*.55);
        float pdist=length(vW.xz-uPraca);
        float praca=1.-smoothstep(5.,5.4,pdist);
        vec3 pav=vec3(.33,.3,.26)*(.75+.5*step(.5,fract(pdist*1.2)));chao=mix(chao,pav,praca);
        chao=mix(chao,vec3(.13,.1,.08),smoothstep(112.,117.,r)*.0);
        /* margem: o carvão da Terra Queimada invade a beira dos Blocos */
        float borda=smoothstep(101.,117.,r)*(.45+.55*n1);
        chao=mix(chao,tq,borda);
        /* ---- Cidade 1: praças brancas de pedra com linhas de luz ---- */
        if(r<33.5){
          float apron=smoothstep(29.4,30.4,r);
          vec2 gp=vW.xz*.5;float grade=max(step(.96,fract(gp.x)),step(.96,fract(gp.y)));
          vec3 branco=vec3(.74,.72,.68)*(.9+.12*n2)*(1.-.07*grade);
          float aneis=1.-smoothstep(.0,.06,abs(fract(r/4.8)-.5)-.455);
          branco=mix(branco,vec3(.6,.62,.64),aneis*.6);
          float eixo=1.-smoothstep(1.7,1.9,abs(vW.x));
          branco=mix(branco,vec3(.62,.6,.57),eixo*.55);
          float onda=smoothstep(.96,1.,sin(r*1.1-uT*1.1));
          emJ+=vec3(.5,.74,1.)*aneis*(.12+.55*onda)*(1.-apron)+vec3(.5,.74,1.)*eixo*step(.5,fract(vW.z*.5))*.15*(1.-apron);
          vec3 concreto=vec3(.3,.28,.25)*(.8+.4*n2);
          chao=mix(branco,concreto,apron);
          chao=mix(chao,vec3(.19,.17,.15),smoothstep(31.4,33.4,r));
          chao=mix(chao,vec3(.17,.14,.11),smoothstep(31.5,33.5,r)*.0);
          solo=mix(chao,solo,0.);
        }
        solo=mix(solo,chao,1.-smoothstep(112.,118.,r));
        emJ*=1.-smoothstep(116.,128.,r)*step(33.5,r)*.0;
      }
      diffuseColor.rgb=solo;`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emJ;');
  };
  m.customProgramCacheKey=()=>'chao2';return m;
}

/* ---------- muralha: concreto liso que gira em volta da cidade ---------- */
function materialMuralha(){
  const m=new T.MeshLambertMaterial({color:'#ffffff'});m.extensions={derivatives:true};
  m.onBeforeCompile=sh=>{sh.uniforms.uT=U.uT;
    sh.vertexShader='varying vec3 vW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader='uniform float uT;varying vec3 vW;\n'+RUIDO+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float ang=atan(vW.x,-vW.z);float r=length(vW.xz);
      vec2 pl=vec2(ang*30.6/2.6,vW.y/1.7);float linha=max(step(.985,fract(pl.x)),step(.97,fract(pl.y)));
      float mancha=fbm(vec2(ang*60.,vW.y*.3));float esc=vn(vec2(ang*220.,vW.y*.05));
      vec3 cor=vec3(.6,.58,.54)*(.78+.34*mancha)*(1.-.3*esc*smoothstep(8.,0.,vW.y));cor*=.72+.28*smoothstep(0.,3.,vW.y);
      cor*=1.-.3*linha*step(vW.y,11.);
      diffuseColor.rgb=cor;
      float led=step(.5,fract(ang*38.))*(1.-smoothstep(.0,.08,abs(vW.y-10.6)));
      float fio=1.-smoothstep(0.,.07,abs(vW.y-11.2));
      vec3 emJ=vec3(1.,.4,.1)*fio*.7+vec3(1.,.9,.7)*led*.6;`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emJ;');};
  m.customProgramCacheKey=()=>'muralha';return m;
}
function geoMuralha(){
  const perfil=[[29.2,0],[29.35,.4],[29.55,11.4],[29.9,12.05],[31.1,12.05],[31.3,11.4],[31.55,.9],[32.1,0]].map(p=>new T.Vector2(p[0],p[1]));
  const D=PI/180,g1=4.0/30.6,g2=3.5/30.6;
  const seg=(A0,A1)=>{const L=new T.LatheGeometry(perfil,Math.max(8,Math.ceil((A1-A0)*60)),PI-A1,A1-A0);return L;};
  return [seg(90*D+g2,180*D-g1),seg(180*D+g1,450*D-g2)];
}
function geoAnelElevado(r,y,larg){
  const p=[[r-larg/2,y-.35],[r+larg/2,y-.35],[r+larg/2,y],[r+larg/2-.04,y],[r+larg/2-.04,y+.5],[r+larg/2-.1,y+.5],[r+larg/2-.1,y],[r-larg/2+.1,y],[r-larg/2+.1,y+.5],[r-larg/2+.04,y+.5],[r-larg/2+.04,y],[r-larg/2,y]].map(q=>new T.Vector2(q[0],q[1]));
  return new T.LatheGeometry(p,160);
}

/* ---------- ruínas modeladas: concreto queimado, com fuligem e manchas ---------- */
function geoRuina(d){
  const bytes=t=>{const b=atob(t),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;};
  const p=new Int16Array(bytes(d.p).buffer),t=bytes(d.t),n=t.length,pos=new Float32Array(n*3),cor=new Float32Array(n*3);
  for(let i=0;i<n;i++){const x=p[i*3]/500,y=p[i*3+1]/500,z=p[i*3+2]/500;pos[i*3]=x;pos[i*3+1]=z;pos[i*3+2]=-y;cor[i*3]=cor[i*3+1]=cor[i*3+2]=t[i]/255;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(cor,3));
  g.computeVertexNormals();return g;
}
function materialRuina(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vW;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 w=vec4(position,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvW=(modelMatrix*w).xyz;}');
    sh.fragmentShader='varying vec3 vW;\n'+RUIDO+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float mancha=fbm(vec2(vW.x+vW.z,vW.y*.6)*.8),grao=vn(vec2(vW.x-vW.z,vW.y)*6.);
      diffuseColor.rgb*=(.68+.62*mancha)*(.9+.2*grao);
      diffuseColor.rgb*=1.-.35*smoothstep(.55,.8,fbm(vec2((vW.x-vW.z)*1.4,vW.y*.16+7.)));`);
  };
  m.customProgramCacheKey=()=>'ruina';return m;
}

/* ---------- céu de fim de tarde enfumaçado, com nuvens de fumaça e raios ---------- */
function ceu(NEVOA,SOL){
  return new T.Mesh(new T.SphereGeometry(1800,40,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{uSol:{value:SOL},uN:{value:NEVOA},uT:U.uT},
    vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uSol,uN;uniform float uT;varying vec3 vD;${RUIDO}void main(){
      vec3 d=normalize(vD); float h=d.y;
      vec3 cor=mix(uN,vec3(.86,.4,.16),smoothstep(-.02,.05,h));
      cor=mix(cor,vec3(.42,.19,.12),smoothstep(.05,.26,h));
      cor=mix(cor,vec3(.12,.085,.11),smoothstep(.26,.75,h));
      float s=max(dot(d,uSol),0.);
      cor+=vec3(1.,.62,.26)*pow(s,60.)*1.3+vec3(1.,.5,.2)*pow(s,8.)*.5+vec3(.9,.38,.14)*pow(s,2.)*.18;
      float az=atan(d.x,d.z);
      float nuv=fbm(vec2(az*3.2+uT*.004,h*10.));float nuv2=fbm(vec2(az*7.+3.,h*22.-uT*.006));
      float banda=smoothstep(.0,.2,h)*(1.-smoothstep(.5,.9,h));
      cor*=.8+.38*nuv*banda;
      cor=mix(cor,cor*vec3(1.25,.82,.62),nuv2*banda*.5);
      float raios=pow(max(dot(normalize(d.xz+1e-4),normalize(uSol.xz)),0.),16.)*smoothstep(.25,.0,h)*smoothstep(-.02,.04,h);
      cor+=vec3(1.,.5,.2)*raios*(.1+.12*fbm(vec2(az*40.,uT*.03)));
      cor*=1.-.25*smoothstep(.55,.95,h);
      gl_FragColor=linearToOutputTexel(vec4(cor,1.));}`}));
}

/* ---------- luzinhas: postes, faróis e sirenes ---------- */
function brilhos(lista,cor,tam,pisca,uPx){
  const n=lista.length,p=new Float32Array(n*3),s=new Float32Array(n);
  lista.forEach((q,i)=>{p.set([q[0],q[2],-q[1]],i*3);s[i]=q[3]!==undefined?q[3]:Math.random();});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aS',new T.BufferAttribute(s,1));
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{uT:U.uT,uPx,uCor:{value:new T.Color(cor)},uTam:{value:tam},uPisca:{value:pisca}},
    vertexShader:`uniform float uT,uPx,uTam,uPisca;attribute float aS;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=uPx*clamp(uTam/-mv.z,1.,34.);
      vA=mix(.8+.2*sin(uT*3.+aS*40.),pow(.5+.5*sin(uT*2.2+aS*30.),3.),uPisca);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uCor;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(uCor*vA*(smoothstep(.5,.0,d)*.9+smoothstep(.15,0.,d)*.8),1.);}`}));
  m.frustumCulled=false;return m;
}

/* ---------- os cortiços e as peças dos Blocos (modelados no Blender) ---------- */
function geoBloco(d){
  const bytes=t=>{const b=atob(t),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;};
  const p=new Int16Array(bytes(d.p).buffer),c=bytes(d.c),k=bytes(d.k),n=k.length;
  const pos=new Float32Array(n*3),cor=new Float32Array(n*3),tipo=new Float32Array(n),id=new Float32Array(n);
  let q=0,v=0;
  for(let i=0;i<n;i++){
    const x=p[i*3]/1000,y=p[i*3+1]/1000,z=p[i*3+2]/1000;pos[i*3]=x;pos[i*3+1]=z;pos[i*3+2]=-y;
    cor[i*3]=c[i*3]/255;cor[i*3+1]=c[i*3+1]/255;cor[i*3+2]=c[i*3+2]/255;tipo[i]=k[i];
    if(k[i]===1){if(q%6===0)v=Math.random();id[i]=v;q++;}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(cor,3));
  g.setAttribute('aTipo',new T.BufferAttribute(tipo,1));g.setAttribute('aId',new T.BufferAttribute(id,1));
  g.computeVertexNormals();return g;
}
function materialBloco(cidade){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=sh=>{
    sh.uniforms.uT=U.uT;
    sh.vertexShader='uniform float uT;attribute float aTipo;attribute float aId;attribute float aSeed;attribute vec3 aBl;varying vec3 vW;varying float vTipo;varying float vSeed;varying float vAcesa;\n'+
      sh.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
      vColor.xyz=aTipo<.5?color.xyz*instanceColor:aTipo>2.5&&aTipo<3.5?aBl:color.xyz;
      #endif
      vTipo=aTipo;vSeed=aSeed;
      {float h=fract(sin(aId*91.7+floor(aSeed*97.)*13.1)*4375.5);float vez=floor(uT*.07+h*9.);
       vAcesa=aTipo>.5&&aTipo<1.5?step(.78,fract(sin((h+vez*.137)*523.3)*917.7)):0.;}`)
      .replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 w=vec4(position,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvW=(modelMatrix*w).xyz;}');
    sh.fragmentShader='varying vec3 vW;varying float vTipo;varying float vSeed;varying float vAcesa;\n'+RUIDO+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      if(vTipo<.5&&${cidade?'false':'true'}){
        float mancha=fbm(vec2(vW.x+vW.z,vW.y*.7)*.9),grao=vn(vec2(vW.x-vW.z,vW.y)*7.);
        diffuseColor.rgb*=(.72+.5*mancha)*(.9+.2*grao);
        float perto=1.-smoothstep(12.,34.,distance(cameraPosition,vW));
        if(fract(vSeed*7.3)<.55&&perto>0.){
          float fy=vW.y*8.5,fx=(vW.x+vW.z)*4.2+step(.5,fract(fy*.5))*.5;
          float junta=max(1.-smoothstep(.05,.16,fract(fy)),1.-smoothstep(.02,.07,fract(fx)));
          diffuseColor.rgb*=1.-.3*junta*perto;
        }
        diffuseColor.rgb*=1.-.3*smoothstep(.55,.8,fbm(vec2((vW.x-vW.z)*1.7,vW.y*.18+vSeed*9.)));
      }
      diffuseColor.rgb*=${cidade?'.86+.14':'.62+.38'}*smoothstep(0.,1.3,vW.y);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vAcesa*${cidade?'vec3(.72,.86,1.)*.6':'vec3(1.,.62,.26)*.85'};
      if(vTipo>3.5)totalEmissiveRadiance+=vColor.rgb*.8;`);
  };
  m.customProgramCacheKey=()=>cidade?'cidade':'bloco';return m;
}
/* telas brancas da Cúpula, na cidade */
function texTelas(){
  const L=256,c=document.createElement('canvas');c.width=L*3;c.height=L;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  [['PRODUZIR','É','PROSPERAR'],['A CÚPULA','CUIDA DE','VOCÊ'],['CUMPRA','O SEU','TURNO']].forEach((t,k)=>{const x=k*L;
    g.fillStyle='#f7f8fa';g.fillRect(x,0,L,L);g.strokeStyle='#d9541c';g.lineWidth=5;g.beginPath();g.arc(x+L/2,54,22,Math.PI,0);g.lineTo(x+L/2-22,54);g.stroke();
    g.fillStyle='#232a35';g.font='bold 34px Arial Narrow, Arial, sans-serif';t.forEach((l,j)=>g.fillText(l,x+L/2,110+j*42,L-30));
    g.fillStyle='#d9541c';g.fillRect(x+L/2-40,232,80,5);});
  const t=new T.CanvasTexture(c);t.anisotropy=4;return t;
}
/* cartazes da Cúpula e o número de cada Bloco, pintados nas paredes */
function texCartazes(cores){
  const L=256,H=320,c=document.createElement('canvas');c.width=L*5;c.height=H*3;const g=c.getContext('2d');
  g.textAlign='center';g.textBaseline='middle';
  const em=i=>[(i%5)*L,Math.floor(i/5)*H];
  for(let i=0;i<12;i++){const [x,y]=em(i);
    g.fillStyle='rgba(232,224,208,.92)';g.fillRect(x+14,y+40,L-28,H-80);
    g.fillStyle=cores[i];g.fillRect(x+14,y+40,L-28,38);
    g.fillStyle='#1c1916';g.font='bold 150px Impact, Arial Narrow, sans-serif';g.fillText(String(i+1),x+L/2,y+170);
    g.font='bold 30px Arial Narrow, Arial, sans-serif';g.fillText('BLOCO',x+L/2,y+258);}
  [['PRODUZIR','É','PROSPERAR'],['A CÚPULA','CUIDA DE','VOCÊ'],['CUMPRA','O SEU','TURNO']].forEach((t,k)=>{const [x,y]=em(12+k);
    g.fillStyle=['#e9e2d2','#20242c','#d9541c'][k];g.fillRect(x+8,y+8,L-16,H-16);
    const tinta=['#1c1916','#dfe9f5','#140d08'][k];g.strokeStyle=tinta;g.lineWidth=6;g.strokeRect(x+20,y+20,L-40,H-40);
    g.beginPath();g.arc(x+L/2,y+80,34,Math.PI,0);g.lineTo(x+L/2-34,y+80);g.stroke();g.beginPath();g.moveTo(x+L/2-52,y+92);g.lineTo(x+L/2+52,y+92);g.stroke();
    g.fillStyle=tinta;g.font='bold 46px Impact, Arial Narrow, sans-serif';t.forEach((l,j)=>g.fillText(l,x+L/2,y+158+j*54,L-50));});
  for(let i=0;i<1400;i++){g.fillStyle='rgba(40,25,15,'+Math.random()*.22+')';g.fillRect(Math.random()*c.width,Math.random()*c.height,2+Math.random()*9,1+Math.random()*4);}
  const t=new T.CanvasTexture(c);t.anisotropy=4;return t;
}
function materialCartaz(tex){
  const m=new T.MeshLambertMaterial({map:tex,alphaTest:.5,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});
  m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 aCel;\n'+sh.vertexShader.replace('#include <uv_vertex>','vUv=(uv+aCel)/vec2(5.,3.);');};
  m.customProgramCacheKey=()=>'cartaz';return m;
}

glob.VIS={texTelas,geoBloco,materialBloco,texCartazes,materialCartaz,geoRuina,materialRuina,U,RUIDO,materialPredio,formas,texFumaca,texFogo,texBrilho,texMarca,texNumeros,nuvem,povo,terreno,materialChao,materialMuralha,geoMuralha,geoAnelElevado,ceu,brilhos};
})(window);
