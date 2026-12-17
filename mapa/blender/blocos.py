# Corticos, pecas tipicas de cada Bloco e objetos de rua, modelados no Blender.
# Rodar: blender --background --factory-startup --python blender/blocos.py [-- --foto pasta]
# Gera ../blocos.js. Unidades do mapa (1 = ~4 m), z para cima, frente da peca em -y.
# Cada canto leva cor e "tipo": 0 parede (recebe a cor do predio), 1 janela, 2 cor propria, 3 cor do Bloco.
import bpy, math, random, base64, struct, sys, os
from mathutils import Vector, Matrix

SAIDA_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'blocos.js')
LEVE = False

def cor(h): return ((h >> 16 & 255)/255, (h >> 8 & 255)/255, (h & 255)/255)
BRANCO = (1, 1, 1)
VIDRO, MADEIRA, FERRO, ZINCO, ZINCO2, CONC, ESCURO = cor(0x171412), cor(0x5a3f2a), cor(0x2b2724), cor(0x8a8580), cor(0x8c5a40), cor(0x8d857a), cor(0x1c1916)
PANOS = [cor(x) for x in (0xb5432f, 0xd09a2c, 0x4d7f9e, 0x6f8c4a, 0xd9d0bc, 0x8a5aa0)]

class Malha:
    def __init__(self): self.tri = []   # (p0,p1,p2,cor,tipo)
    def t(self, a, b, c, co, tp): self.tri.append((Vector(a), Vector(b), Vector(c), co, tp))
    def q(self, a, b, c, d, co=BRANCO, tp=0): self.t(a, b, c, co, tp); self.t(a, c, d, co, tp)
    def cx(self, x0, x1, y0, y1, z0, z1, co=BRANCO, tp=0, fundo=False):
        """caixa pelos limites"""
        p = lambda i, j, k: Vector((x1 if i else x0, y1 if j else y0, z1 if k else z0))
        self.q(p(0,0,0), p(1,0,0), p(1,0,1), p(0,0,1), co, tp)
        self.q(p(1,1,0), p(0,1,0), p(0,1,1), p(1,1,1), co, tp)
        self.q(p(1,0,0), p(1,1,0), p(1,1,1), p(1,0,1), co, tp)
        self.q(p(0,1,0), p(0,0,0), p(0,0,1), p(0,1,1), co, tp)
        self.q(p(0,0,1), p(1,0,1), p(1,1,1), p(0,1,1), co, tp)
        if fundo: self.q(p(0,1,0), p(1,1,0), p(1,0,0), p(0,0,0), co, tp)
    def viga(self, a, b, e, co=FERRO, tp=2):
        a, b = Vector(a), Vector(b); d = (b-a).normalized()
        u = d.orthogonal().normalized()*e*.5; v = d.cross(u).normalized()*e*.5
        c = (u+v, -u+v, -u-v, u-v)
        for i in range(4):
            j = (i+1) % 4; self.q(a+c[i], a+c[j], b+c[j], b+c[i], co, tp)
    def cil(self, cx_, cy, z0, z1, r, co, tp=2, n=8, r2=None, tampa=True):
        r2 = r if r2 is None else r2
        if LEVE: n = max(5, n//2)
        p = [(math.cos(i/n*6.2832), math.sin(i/n*6.2832)) for i in range(n)]
        for i in range(n):
            a, b = p[i], p[(i+1) % n]
            self.q((cx_+a[0]*r, cy+a[1]*r, z0), (cx_+b[0]*r, cy+b[1]*r, z0), (cx_+b[0]*r2, cy+b[1]*r2, z1), (cx_+a[0]*r2, cy+a[1]*r2, z1), co, tp)
            if tampa: self.t((cx_, cy, z1), (cx_+a[0]*r2, cy+a[1]*r2, z1), (cx_+b[0]*r2, cy+b[1]*r2, z1), co, tp)

# ---------------- pecas de fachada ----------------
AND = .82   # altura de um andar

def face(m, lado, W, D, u, z, larg, alt, co, tp, fora=.02):
    """retangulo colado numa das quatro faces; u vai de 0 a 1 ao longo da face"""
    if lado in (0, 1):
        x = -W/2+u*W; y = (-D/2-fora) if lado == 0 else (D/2+fora); dx = larg/2 if lado == 0 else -larg/2
        m.q((x-dx, y, z), (x+dx, y, z), (x+dx, y, z+alt), (x-dx, y, z+alt), co, tp)
    else:
        y = -D/2+u*D; x = (W/2+fora) if lado == 2 else (-W/2-fora); dy = larg/2 if lado == 2 else -larg/2
        m.q((x, y-dy, z), (x, y+dy, z), (x, y+dy, z+alt), (x, y-dy, z+alt), co, tp)

def janelas(m, W, D, z0, andares, seed, lados=(0, 1, 2, 3)):
    r = random.Random(seed)
    for lado in lados:
        comp = W if lado < 2 else D
        n = max(1, int(comp/1.05))
        for k in range(andares):
            z = z0+k*AND+.24
            for i in range(n):
                if r.random() < .1: continue
                u = (i+.5)/n + r.uniform(-.02, .02); lg = r.choice((.36, .42, .5)); al = r.choice((.38, .44))
                if not LEVE: face(m, lado, W, D, u, z-.045, lg+.1, al+.09, CONC, 2, .014)
                face(m, lado, W, D, u, z, lg, al, VIDRO, 1, .028)
                if not LEVE and r.random() < .3:           # veneziana ou pano na janela
                    face(m, lado, W, D, u-lg*.22/comp, z+al*.35, lg*.45, al*.65, r.choice(PANOS), 2, .04)

def porta(m, W, D, u, lado=0, larg=.5):
    face(m, lado, W, D, u, 0, larg+.16, 1.0, CONC, 2, .016)
    face(m, lado, W, D, u, 0, larg, .92, BRANCO, 3, .032)

def laje(m, W, D, z, sai=.06, co=CONC):
    m.cx(-W/2-sai, W/2+sai, -D/2-sai, D/2+sai, z, z+.07, co, 2, True)

def caixa_dagua(m, x, y, z, r=.36):
    for a, b in ((-1,-1), (1,-1), (1,1), (-1,1)):
        if not LEVE: m.viga((x+a*r*.6, y+b*r*.6, z), (x+a*r*.6, y+b*r*.6, z+.35), .05)
    m.cil(x, y, z+(0 if LEVE else .35), z+.95, r, cor(0x5f6a70), 2, 8)

def duas_aguas(m, x0, x1, y0, y1, z, alt, co=ZINCO):
    ym = (y0+y1)/2
    m.q((x0, y0, z), (x1, y0, z), (x1, ym, z+alt), (x0, ym, z+alt), co, 2)
    m.q((x1, y1, z), (x0, y1, z), (x0, ym, z+alt), (x1, ym, z+alt), tuple(c*.85 for c in co), 2)
    for x in (x0, x1): m.t((x, y0, z), (x, y1, z), (x, ym, z+alt), BRANCO, 0)

def sacada(m, x, D, z, larg):
    m.cx(x-larg/2, x+larg/2, -D/2-.34, -D/2, z, z+.06, CONC, 2, True)
    if LEVE: return
    m.viga((x-larg/2, -D/2-.32, z+.36), (x+larg/2, -D/2-.32, z+.36), .045)
    for i in range(5):
        px = x-larg/2+larg*i/4
        m.viga((px, -D/2-.32, z), (px, -D/2-.32, z+.36), .03)
    if random.random() < .6:     # roupa estendida no parapeito
        for i in range(3):
            px = x-larg/2+.12+i*larg/3
            m.q((px, -D/2-.34, z+.02), (px+larg/4, -D/2-.34, z+.02), (px+larg/4, -D/2-.34, z+.35), (px, -D/2-.34, z+.35), random.choice(PANOS), 2)

def escada(m, W, D, andares, lado=1):
    """escada de ferro por fora, na lateral"""
    x = lado*(W/2+.28)
    for k in range(andares-1):
        z = k*AND+AND
        m.cx(min(x-.26, x+.26), max(x-.26, x+.26), -D/2+.1, D/2-.1, z, z+.05, FERRO, 2, True) if k % 1 == 0 else None
        dirv = 1 if k % 2 else -1
        a, b = (x, -dirv*(D/2-.35), z-AND), (x, dirv*(D/2-.35), z)
        m.viga(a, b, .2, cor(0x3a332e))
        if not LEVE:
            m.viga((x+lado*.24, -D/2+.12, z+.36), (x+lado*.24, D/2-.12, z+.36), .035)
            for y in (-D/2+.12, D/2-.12): m.viga((x+lado*.24, y, z), (x+lado*.24, y, z+.36), .035)

def telhado_plano(m, W, D, z, seed):
    r = random.Random(seed)
    laje(m, W, D, z)
    for x0, x1, y0, y1 in ((-W/2, W/2, -D/2, -D/2+.1), (-W/2, W/2, D/2-.1, D/2), (-W/2, -W/2+.1, -D/2, D/2), (W/2-.1, W/2, -D/2, D/2)):
        m.cx(x0, x1, y0, y1, z+.06, z+.28)
    caixa_dagua(m, r.uniform(-W*.25, W*.25), r.uniform(-D*.2, D*.2), z+.07)
    if W > 5: caixa_dagua(m, -W*.3, D*.18, z+.07, .28)
    if LEVE: return
    for i in range(r.randint(1, 3)):
        x, y = r.uniform(-W*.35, W*.35), r.uniform(-D*.3, D*.3)
        m.viga((x, y, z), (x, y, z+r.uniform(.7, 1.6)), .035)
        m.viga((x-.22, y, z+.8), (x+.22, y, z+.8), .025)
    x = r.uniform(-W*.3, W*.1)                       # varal no terraco
    m.viga((x, -D*.3, z), (x, -D*.3, z+.75), .04); m.viga((x+1.6, -D*.3, z), (x+1.6, -D*.3, z+.75), .04)
    m.viga((x, -D*.3, z+.72), (x+1.6, -D*.3, z+.72), .02)
    for i in range(4):
        px = x+.1+i*.38
        m.q((px, -D*.3, z+.3), (px+.28, -D*.3, z+.3), (px+.28, -D*.3, z+.72), (px, -D*.3, z+.72), r.choice(PANOS), 2)

def puxado(m, x0, x1, y0, y1, z0, h, seed):
    """um comodo a mais, erguido por cima ou pendurado, com telha de zinco"""
    m.cx(x0, x1, y0, y1, z0, z0+h, BRANCO, 0, True)
    r = random.Random(seed)
    cxm, w = (x0+x1)/2, x1-x0
    m.q((cxm-.2, y0-.02, z0+.22), (cxm+.2, y0-.02, z0+.22), (cxm+.2, y0-.02, z0+.62), (cxm-.2, y0-.02, z0+.62), VIDRO, 1)
    co = r.choice((ZINCO, ZINCO2))
    m.q((x0-.1, y0-.18, z0+h+.02), (x1+.1, y0-.18, z0+h+.02), (x1+.1, y1+.05, z0+h+.3), (x0-.1, y1+.05, z0+h+.3), co, 2)
    if not LEVE:
        for x in (x0+.08, x1-.08): m.viga((x, y0+.1, z0), (x, y1-.1, z0-.55), .07, MADEIRA)

# ---------------- os oito corticos (largura, fundo, altura nominais) ----------------
def base(m, W, D, andares, seed):
    H = andares*AND
    m.cx(-W/2, W/2, -D/2, D/2, 0, H)
    m.cx(-W/2-.012, W/2+.012, -D/2-.012, D/2+.012, 0, .14, ESCURO, 2)
    janelas(m, W, D, 0 if False else AND, andares-1, seed)
    janelas(m, W, D, 0, 1, seed+1, (1, 2, 3))
    r = random.Random(seed+2)
    porta(m, W, D, r.uniform(.15, .35))
    if W > 5: porta(m, W, D, r.uniform(.65, .85))
    face(m, 0, W, D, .58 if W <= 5 else .5, .12, .7, .66, VIDRO, 1, .02)       # venda no terreo
    if not LEVE:
        for k in range(1, andares): laje(m, W, D, k*AND-.035, .025)
        x = r.uniform(-W*.4, W*.4)                                             # cano descendo pela fachada
        m.viga((x, -D/2-.06, 0), (x, -D/2-.06, H), .07, cor(0x4d4a46))
    return H

def toldo(m, W, D, x, larg, co):
    m.q((x-larg/2, -D/2-.55, .92), (x+larg/2, -D/2-.55, .92), (x+larg/2, -D/2, 1.12), (x-larg/2, -D/2, 1.12), co, 2)
    if not LEVE:
        for px in (x-larg/2+.03, x+larg/2-.03): m.viga((px, -D/2-.53, 0), (px, -D/2-.53, .92), .04)

def c_casa(m):
    W, D = 4.2, 3.2; H = base(m, W, D, 2, 3)
    duas_aguas(m, -W/2-.15, W/2+.15, -D/2-.25, D/2+.25, H, .8, ZINCO2)
    toldo(m, W, D, .7, 1.6, PANOS[1])
def c_estreito(m):
    W, D = 4.2, 3.4; H = base(m, W, D, 3, 7)
    telhado_plano(m, W, D, H, 8)
    puxado(m, -W/2+.1, -W/2+2.1, -D/2-.1, D/2-.6, H+.06, .8, 9)
    sacada(m, .8, D, AND, 1.7)
def c_sacadas(m):
    W, D = 4.6, 3.4; H = base(m, W, D, 4, 11)
    for k in (1, 2, 3): sacada(m, -.9 if k % 2 else .9, D, k*AND, 1.9)
    duas_aguas(m, -W/2-.1, W/2+.1, -D/2-.12, D/2+.12, H, .7)
    toldo(m, W, D, -.6, 2.0, PANOS[0])
def c_alto(m):
    W, D = 4.6, 3.6; H = base(m, W, D, 6, 13)
    escada(m, W, D, 6, 1)
    telhado_plano(m, W, D, H, 14)
    puxado(m, -W/2-.3, -.2, -D/2-.34, -D/2+1.1, 3*AND, .8, 15)          # quarto pendurado sobre a rua
    puxado(m, -.4, W/2-.3, -D/2+.2, D/2-.2, H+.06, .85, 16)
def c_largo(m):
    W, D = 7.4, 3.6; H = base(m, W, D, 3, 17)
    telhado_plano(m, W, D, H, 18)
    puxado(m, .2, 2.8, -D/2+.1, D/2-.3, H+.06, .82, 19)
    toldo(m, W, D, -1.9, 2.4, PANOS[2]); toldo(m, W, D, 2.0, 1.8, PANOS[3])
    for x in (-2.2, 2.2): sacada(m, x, D, 2*AND, 1.8)
def c_balanco(m):
    W, D = 7.0, 3.6
    base(m, W, D, 2, 23)
    z = 2*AND                                                            # andares de cima avancam sobre a rua
    m.cx(-W/2, W/2, -D/2-.34, D/2, z, z+2*AND, BRANCO, 0, True)
    janelas(m, W, D+.68, z, 2, 24, (0,)); janelas(m, W, D, z, 2, 25, (1, 2, 3))
    if not LEVE:
        for i in range(6):
            x = -W/2+.3+i*(W-.6)/5
            m.viga((x, -D/2, z-.45), (x, -D/2-.3, z), .08, MADEIRA)
    duas_aguas(m, -W/2-.12, W/2+.12, -D/2-.5, D/2+.14, z+2*AND, .75, ZINCO2)
    toldo(m, W, D, 0, 3.0, PANOS[4])
def c_galeria(m):
    W, D = 7.6, 3.4; H = base(m, W, D, 5, 29)
    for k in range(1, 5):                                                # corredor de fora em cada andar
        z = k*AND
        m.cx(-W/2, W/2, -D/2-.4, -D/2, z-.05, z+.02, CONC, 2, True)
        if not LEVE:
            m.viga((-W/2, -D/2-.38, z+.36), (W/2, -D/2-.38, z+.36), .045)
            for i in range(6): m.viga((-W/2+i*W/5, -D/2-.38, z), (-W/2+i*W/5, -D/2-.38, z+.36), .03)
    if not LEVE:
        for x in (-W/2+.04, 0, W/2-.04): m.viga((x, -D/2-.38, 0), (x, -D/2-.38, H-AND), .09)
    escada(m, W, D, 5, -1)
    telhado_plano(m, W, D, H, 30)
def c_empilhado(m):
    W, D = 5.4, 3.6
    r = random.Random(37); z = 0
    medidas = ((5.4, 3.6, 2), (4.6, 3.3, 1), (5.0, 3.5, 1), (3.4, 2.9, 1), (2.6, 2.4, 1))
    for i, (w, d, n) in enumerate(medidas):
        dx = 0 if i == 0 else r.uniform(-.5, .5)
        antes = len(m.tri)
        m.cx(-w/2, w/2, -d/2, d/2, z, z+n*AND, BRANCO, 0, True)
        janelas(m, w, d, z if i else AND, n if i else n-1, 40+i)
        if i == 0: porta(m, w, d, .3); porta(m, w, d, .75)
        laje(m, w, d, z+n*AND-.04, .14, r.choice((CONC, ZINCO, ZINCO2)))
        m.tri[antes:] = [(a+Vector((dx,0,0)), b+Vector((dx,0,0)), c+Vector((dx,0,0)), co, tp) for a, b, c, co, tp in m.tri[antes:]]
        z += n*AND
    caixa_dagua(m, .3, 0, z+.05, .4)
    escada(m, 5.4, 3.6, 3, 1)

# ---------------- a peca tipica de cada Bloco (altas, para ler de longe) ----------------
def b1_torre(m):      # energia: torre de transmissao
    H = 13.0
    pe = [(-1.6,-1.6), (1.6,-1.6), (1.6,1.6), (-1.6,1.6)]
    topo = [(-.35,-.35), (.35,-.35), (.35,.35), (-.35,.35)]
    for i in range(4):
        m.viga((*pe[i], 0), (*topo[i], H), .2, ZINCO)
    for k in range(5):
        t0, t1 = k/5, (k+1)/5
        P = lambda i, t: (pe[i][0]+(topo[i][0]-pe[i][0])*t, pe[i][1]+(topo[i][1]-pe[i][1])*t, H*t)
        for i in range(4):
            m.viga(P(i, t0), P((i+1) % 4, t1), .08, ZINCO)
            m.viga(P(i, t1), P((i+1) % 4, t1), .08, ZINCO)
    for z in (9.6, 11.6):
        m.viga((-2.8, 0, z), (2.8, 0, z), .18, ZINCO)
        for x in (-2.6, 2.6): m.cil(x, 0, z-.55, z-.1, .13, BRANCO, 3, 6)
    m.cx(-.45, .45, -.45, .45, H, H+.5, BRANCO, 3)
def b1_transformador(m):
    m.cx(-1.1, 1.1, -.8, .8, 0, 1.3, cor(0x6d6e68), 2)
    for x in (-.7, 0, .7):
        m.cil(x, 0, 1.3, 2.1, .14, cor(0x8a6a58), 2, 6); m.cil(x, 0, 2.1, 2.25, .2, BRANCO, 3, 6)
    for y in (-.95, .95):
        for x in (-.9,-.45,0,.45,.9): m.cx(x-.06, x+.06, y-.14, y+.14, .15, 1.1, ESCURO, 2)
def b2_caixa(m):      # agua: castelo d'agua sobre pernas
    for a, b in ((-1,-1),(1,-1),(1,1),(-1,1)):
        m.viga((a*1.9, b*1.9, 0), (a*1.3, b*1.3, 7.2), .24, ZINCO)
    for z in (2.4, 4.8):
        k = 1.9-.6*z/7.2
        for a in range(4):
            p = [(-k,-k),(k,-k),(k,k),(-k,k)]
            m.viga((*p[a], z), (*p[(a+1) % 4], z), .1, ZINCO)
    m.cil(0, 0, 7.0, 10.4, 2.3, cor(0x7d858a), 2, 16)
    m.cil(0, 0, 8.4, 9.2, 2.34, BRANCO, 3, 16, None, False)
    m.cil(0, 0, 10.4, 11.3, 2.3, ZINCO2, 2, 16, .2)
    m.cil(0, 0, 0, 7.0, .3, cor(0x4a5a62), 2, 8)
def b2_canos(m):
    for i, y in enumerate((-.7, 0, .7)):
        m.viga((-4.5, y, .9+i*.12), (4.5, y, .9+i*.12), .34, BRANCO if i == 1 else cor(0x5d6b70), 3 if i == 1 else 2)
    for x in (-3.8, -1.2, 1.4, 4.0):
        m.viga((x, -1.1, 0), (x, -1.1, 1.3), .18); m.viga((x, 1.1, 0), (x, 1.1, 1.3), .18); m.viga((x, -1.1, .75), (x, 1.1, .75), .16)
def b3_silos(m):      # graos
    for x in (-2.5, 0, 2.5):
        m.cil(x, 0, 0, 8.0, 1.18, cor(0xb0a58f), 2, 14)
        m.cil(x, 0, 6.2, 6.9, 1.21, BRANCO, 3, 14, None, False)
        m.cil(x, 0, 8.0, 9.1, 1.18, ZINCO, 2, 14, .12)
    m.viga((-2.5, 0, 9.2), (2.5, 0, 9.2), .5, ZINCO2)
    m.viga((3.6, -1.6, 0), (2.5, 0, 9.0), .45, ZINCO2)
def b3_sacas(m):
    r = random.Random(3)
    for k in range(3):
        for i in range(4-k):
            for j in range(3-k if k < 2 else 1):
                x, y = -1.0+i*.62+k*.3, -.6+j*.55+k*.25
                m.cx(x-.28, x+.28, y-.22, y+.22, k*.28, k*.28+.3, cor(0xc2a878) if r.random() < .75 else cor(0xa8895a), 2)
def b4_panos(m):      # tecidos: varais altos de panos tingidos
    r = random.Random(4)
    for y in (-1.6, 0, 1.6):
        for x in (-3.4, 0, 3.4): m.viga((x, y, 0), (x, y, 5.6), .16, MADEIRA)
        m.viga((-3.4, y, 5.55), (3.4, y, 5.55), .1, MADEIRA)
        x = -3.2
        while x < 3.0:
            w = r.uniform(.6, 1.1); z = r.uniform(1.0, 3.0); tom = r.choice(PANOS)
            usa = 3 if r.random() < .5 else 2
            m.q((x, y-.08, z), (x+w, y+.1, z+.15), (x+w, y, 5.5), (x, y, 5.5), BRANCO if usa == 3 else tom, usa)
            x += w+.08
def b4_tinas(m):
    for i, (x, y) in enumerate(((-.9,-.3), (.3,.2), (1.3,-.5))):
        m.cil(x, y, 0, .55, .5, MADEIRA, 2, 10, None, False)
        m.cil(x, y, .3, .46, .47, BRANCO if i == 1 else PANOS[i], 3 if i == 1 else 2, 10)
def b5_fornalha(m):   # metal: alto-forno
    m.cil(0, 0, 0, 3.2, 2.0, cor(0x6a4a3c), 2, 12, 1.7)
    m.cil(0, 0, 3.2, 8.6, 1.7, cor(0x4e433d), 2, 12, .95)
    m.cil(0, 0, 8.6, 11.5, .55, cor(0x3a3230), 2, 10)
    m.cil(0, 0, 4.6, 5.1, 1.62, BRANCO, 3, 12, None, False)
    m.q((-.5, -2.02, .2), (.5, -2.02, .2), (.5, -1.97, 1.3), (-.5, -1.97, 1.3), cor(0xff8a2a), 1)
    m.viga((1.6, 0, 3.0), (4.4, 0, 0), .5, ZINCO2); m.viga((0, 1.2, 8.0), (-3.2, 2.0, 0), .35, ZINCO)
def b5_sucata(m):
    r = random.Random(5)
    for i in range(14 if LEVE else 34):
        a = r.uniform(0, 6.3); d = r.random()**.5*1.6
        x, y = math.cos(a)*d, math.sin(a)*d; z = (1-d/1.7)*.9
        m.viga((x, y, z), (x+r.uniform(-.9,.9), y+r.uniform(-.9,.9), z+r.uniform(-.2,.5)), r.uniform(.08,.24), r.choice((ZINCO2, ZINCO, FERRO)))
def b6_grua(m):       # construcao: grua amarela e andaime
    Y = cor(0xd8a02a)
    for a, b in ((-1,-1),(1,-1),(1,1),(-1,1)): m.viga((a*.45, b*.45, 0), (a*.45, b*.45, 13), .14, Y)
    for k in range(10):
        z = k*1.3
        m.viga((-.45,-.45,z), (.45,-.45,z+1.3), .07, Y); m.viga((.45,.45,z), (-.45,.45,z+1.3), .07, Y)
    m.viga((-3.0, 0, 13.2), (8.5, 0, 13.2), .34, Y); m.viga((0, 0, 14.8), (8.0, 0, 13.3), .07); m.viga((0, 0, 14.8), (-2.8, 0, 13.3), .07)
    m.viga((0, 0, 13.0), (0, 0, 14.9), .25, Y)
    m.cx(-3.1, -1.9, -.4, .4, 12.3, 13.0, CONC, 2, True)
    m.viga((6.4, 0, 13.0), (6.4, 0, 7.4), .04)
    m.cx(5.7, 7.1, -.35, .35, 6.9, 7.4, BRANCO, 3, True)
def b6_andaime(m):
    for k in range(3):
        m.cx(-2.0, 2.0, -.55, .55, (k+1)*1.2, (k+1)*1.2+.08, MADEIRA, 2, True)
    for x in (-2.0, -.7, .7, 2.0):
        for y in (-.55, .55): m.viga((x, y, 0), (x, y, 4.3), .08, ZINCO)
    for x in (-2.0, -.7, .7): m.viga((x, -.55, 0), (x+1.3, -.55, 1.2), .05, ZINCO); m.viga((x+1.3, -.55, 1.2), (x, -.55, 2.4), .05, ZINCO)
    m.cx(-2.0, .6, .55, .9, 0, 3.0)
def b7_portico(m):    # montagem: portico com esteira
    for x in (-4.5, 4.5):
        for y in (-1.8, 1.8): m.viga((x, y, 0), (x, y, 7.0), .34, ZINCO)
        m.viga((x, -1.8, 7.0), (x, 1.8, 7.0), .34, ZINCO)
    for y in (-1.8, 1.8): m.viga((-4.5, y, 7.0), (4.5, y, 7.0), .42, BRANCO, 3)
    m.viga((.8, -1.8, 7.3), (.8, 1.8, 7.3), .5, cor(0xd8a02a)); m.viga((.8, 0, 7.0), (.8, 0, 3.6), .06)
    m.cx(.2, 1.4, -.7, .7, 2.8, 3.6, cor(0x5d6b70), 2, True)
    m.cx(-4.2, 4.2, -.55, .55, .9, 1.05, ESCURO, 2, True)
    for i in range(7): m.viga((-3.9+i*1.3, -.6, 0), (-3.9+i*1.3, -.6, .9), .12); m.viga((-3.9+i*1.3, .6, 0), (-3.9+i*1.3, .6, .9), .12)
    for x in (-3.0, -.9, 2.8): m.cx(x-.4, x+.4, -.4, .4, 1.05, 1.65, cor(0x8a6a44), 2)
def b7_caixotes(m):
    r = random.Random(7)
    for i in range(11):
        x, y = r.uniform(-1.4, 1.4), r.uniform(-1, 1); s = r.uniform(.4, .75)
        z = .7 if i > 7 else 0
        m.cx(x-s/2, x+s/2, y-s/2, y+s/2, z, z+s*.85, cor(r.choice((0x8a6a44, 0x74593a, 0xa07c50))), 2)
def b8_esferas(m):    # quimica: tanques esfericos e canos
    def esfera(x, y, z, r_, co, tp):
        N, A = (5, 8) if LEVE else (8, 14)
        def P(i, j):
            t = i/N*math.pi; a = j/A*6.2832
            return (x+math.sin(t)*math.cos(a)*r_, y+math.sin(t)*math.sin(a)*r_, z-math.cos(t)*r_)
        for i in range(N):
            for j in range(A): m.q(P(i,j), P(i,j+1), P(i+1,j+1), P(i+1,j), co, tp)
    for x, r_ in ((-2.6, 1.7), (1.4, 2.1)):
        esfera(x, 0, r_+1.0, r_, cor(0xaab0a8), 2)
        for a, b in ((-1,-1),(1,-1),(1,1),(-1,1)): m.viga((x+a*r_*.8, b*r_*.8, 0), (x+a*r_*.65, b*r_*.65, r_+.6), .16, ZINCO)
        m.cil(x, 0, r_+.85, r_+1.15, r_*1.02, BRANCO, 3, 16, None, False)
    m.cil(4.6, 0, 0, 12.0, .42, cor(0x7a7670), 2, 10, .3)
    m.cil(4.6, 0, 10.6, 11.3, .46, BRANCO, 3, 10, None, False)
    m.viga((-2.6, 0, 4.5), (1.4, 0, 5.4), .22, cor(0x5d6b70)); m.viga((1.4, 0, 5.3), (4.6, 0, 6.2), .22, cor(0x5d6b70))
def b8_barris(m):
    r = random.Random(8)
    for i in range(12):
        x, y = -1.3+(i % 4)*.7+r.uniform(-.1,.1), -.7+(i//4)*.65
        m.cil(x, y, 0, .7, .29, cor(r.choice((0x3f6a4a, 0x8a6a22, 0x5a2f2a, 0x45555c))), 2, 8)
def b9_estufa(m):     # alimentos: estufas de arco
    for x in (-2.6, 2.6):
        N = 5 if LEVE else 9
        prev = None
        for i in range(N+1):
            a = math.pi*i/N; p = (x-math.cos(a)*2.2, math.sin(a)*2.4)
            if prev:
                m.q((prev[0], -3.4, prev[1]), (p[0], -3.4, p[1]), (p[0], 3.4, p[1]), (prev[0], 3.4, prev[1]), cor(0x9fc0a8), 2)
                m.t((x, -3.4, 0), (p[0], -3.4, p[1]), (prev[0], -3.4, prev[1]), cor(0x6f8f78), 2)
                m.t((x, 3.4, 0), (prev[0], 3.4, prev[1]), (p[0], 3.4, p[1]), cor(0x6f8f78), 2)
            prev = p
        for y in (-3.4, -1.1, 1.1, 3.4): m.viga((x, y, 2.42), (x, y, 2.5), .2, BRANCO, 3)
    m.cil(0, 0, 0, 5.2, .7, cor(0xc9c1ae), 2, 10); m.cil(0, 0, 5.2, 6.0, .75, BRANCO, 3, 10, .1)
def b9_horta(m):
    for k in range(4):
        y = -1.2+k*.8
        m.cx(-1.8, 1.8, y-.25, y+.25, 0, .18, cor(0x4a3626), 2)
        for i in range(8): m.cil(-1.6+i*.46, y, .18, .42, .16, cor(0x5a7a36), 2, 5, .02, False)
def b10_toras(m):     # madeira: pilhas de toras e serraria
    def tora(x, y, z, comp, r_):
        n = 5 if LEVE else 8
        p = [(math.cos(i/n*6.2832)*r_, math.sin(i/n*6.2832)*r_) for i in range(n)]
        for i in range(n):
            a, b = p[i], p[(i+1) % n]
            m.q((x-comp/2, y+a[0], z+a[1]), (x-comp/2, y+b[0], z+b[1]), (x+comp/2, y+b[0], z+b[1]), (x+comp/2, y+a[0], z+a[1]), cor(0x6a4a30), 2)
            for s in (-1, 1): m.t((x+s*comp/2, y, z), (x+s*comp/2, y+a[0], z+a[1]), (x+s*comp/2, y+b[0], z+b[1]), cor(0xc69a62), 2)
    for base_y in (-2.0, 1.2):
        for k in range(4):
            for i in range(5-k): tora(-1.0, base_y+i*.72+k*.36, .36+k*.62, 5.0, .36)
    for x in (2.4, 5.4):
        for y in (-2, 2): m.viga((x, y, 0), (x, y, 3.0), .2, MADEIRA)
    duas_aguas(m, 2.2, 5.6, -2.4, 2.4, 3.0, 1.1, BRANCO if False else ZINCO2)
    m.cil(3.9, 0, 1.0, 1.1, .9, ZINCO, 2, 16)
    m.cil(5.0, 1.6, 0, 7.5, .26, FERRO, 2, 8); m.cil(5.0, 1.6, 6.4, 7.0, .3, BRANCO, 3, 8, None, False)
def b10_tabuas(m):
    r = random.Random(10)
    for k in range(7):
        m.cx(-1.6+r.uniform(-.1,.1), 1.6+r.uniform(-.1,.1), -.5, .5, k*.14, k*.14+.1, cor(r.choice((0xb08a58, 0x9a7444, 0xc29c6a))), 2)
def caminhao(m, x, y, co, tp):
    m.cx(x-1.2, x+.55, y-.45, y+.45, .28, 1.15, co, tp, True)
    m.cx(x+.65, x+1.25, y-.45, y+.45, .28, .95, cor(0x3c3a36), 2, True)
    face_y = (y-.47, y+.47)
    for fy in face_y:
        for rx in (-.85, -.35, .95): m.cx(x+rx-.2, x+rx+.2, fy-.07, fy+.07, 0, .38, ESCURO, 2, True)
def b11_patio(m):     # transporte: conteineres empilhados e caminhoes
    r = random.Random(11)
    cores_ = (0xa8442f, 0x3f6f8c, 0x6a7a3a, 0xc08a2a, 0x5a5a62)
    for i in range(3):
        for k in range(r.randint(2, 4)):
            x = -3.0+i*3.0
            usa3 = r.random() < .3
            m.cx(x-1.35, x+1.35, .4, 1.5, k*1.05, k*1.05+1.0, BRANCO if usa3 else cor(r.choice(cores_)), 3 if usa3 else 2, True)
    for i in range(3): caminhao(m, -3.0+i*3.0, -1.4, cor(r.choice(cores_)), 2)
def b11_caminhao(m): caminhao(m, 0, 0, BRANCO, 3)
def b12_laboratorio(m):   # remedios: bloco claro com a cruz e tanques
    m.cx(-3.0, 3.0, -1.6, 1.6, 0, 6.0, cor(0xcfc9ba), 2)
    janelas(m, 6.0, 3.2, .9, 6, 120)
    m.cx(-.4, .4, -1.72, -1.6, 6.0, 8.4, BRANCO, 3, True); m.cx(-1.2, 1.2, -1.72, -1.6, 6.8, 7.6, BRANCO, 3, True)
    for x in (-2.0, 2.0):
        m.cil(x, .4, 6.0, 7.6, .75, cor(0x8f969a), 2, 12); m.cil(x, .4, 7.6, 8.0, .75, ZINCO, 2, 12, .15)
    m.cil(0, .8, 6.0, 10.0, .2, FERRO, 2, 6)

def b12_remedios(m):      # caixas brancas com faixa e tambores
    r = random.Random(12)
    for i in range(9):
        x, y = -1.0+(i % 3)*.75+r.uniform(-.08,.08), -.6+(i//3 % 2)*.7; z = .5 if i > 5 else 0
        m.cx(x-.3, x+.3, y-.26, y+.26, z, z+.48, cor(0xd6d0c2), 2)
        m.cx(x-.31, x+.31, y-.27, y+.27, z+.2, z+.3, BRANCO, 3)
    for x in (1.5, 2.1): m.cil(x, .2, 0, .8, .27, cor(0x8f969a), 2, 8)

# ---------------- objetos de rua e a mao da Cupula ----------------
def barraca(m):
    r = random.Random(1)
    m.cx(-.75, .75, -.35, .35, 0, .5, MADEIRA, 2)
    for x in (-.72, .72):
        for y in (-.32, .32): m.viga((x, y, .5), (x, y, 1.25), .05, MADEIRA)
    for i in range(5):
        x0 = -.9+i*.36
        m.q((x0, -.62, 1.14), (x0+.36, -.62, 1.14), (x0+.36, .45, 1.42), (x0, .45, 1.42), BRANCO if i % 2 else cor(0xd9d0bc), 3 if i % 2 else 2)
    for i in range(10):
        x, y = r.uniform(-.65, .65), r.uniform(-.25, .25)
        m.cx(x-.08, x+.08, y-.08, y+.08, .5, .64, cor(r.choice((0xc0602a, 0x7a9a34, 0xd0b040, 0x8a3a3a))), 2)
def carrinho(m):
    m.cx(-.45, .45, -.26, .26, .28, .5, MADEIRA, 2, True)
    for y in (-.3, .3): m.cx(-.14, .14, y-.04, y+.04, .0, .28, ESCURO, 2, True)
    m.viga((.45, -.2, .4), (.9, -.2, .55), .05, MADEIRA); m.viga((.45, .2, .4), (.9, .2, .55), .05, MADEIRA)
    for x, y, s in ((-.22,-.05,.26), (.1,.08,.22), (-.05,0,.18)): m.cx(x-s/2, x+s/2, y-s/2, y+s/2, .5 if s > .2 else .7, (.5 if s > .2 else .7)+s, cor(0xbca06a), 2)
def banco(m):
    m.cx(-.6, .6, -.16, .16, .24, .3, MADEIRA, 2, True)
    m.cx(-.6, .6, .12, .18, .3, .6, MADEIRA, 2, True)
    for x in (-.52, .52): m.cx(x-.04, x+.04, -.16, .16, 0, .24, FERRO, 2)
def varal(m):
    """corda com roupa atravessando um beco (4 unidades)"""
    r = random.Random(2)
    pts = [(-2+i*.5, 0, -.16*math.sin(math.pi*i/8)) for i in range(9)]
    for i in range(8): m.viga(pts[i], pts[i+1], .016)
    for i in range(8):
        if r.random() < .2: continue
        a, b = pts[i], pts[i+1]; h = r.uniform(.25, .55); w = .82
        c = (a[0]+(b[0]-a[0])*w, 0, a[2]+(b[2]-a[2])*w)
        usa3 = r.random() < .35
        m.q((a[0]+.04, 0, a[2]-h), (c[0], 0, c[2]-h), c, (a[0]+.04, 0, a[2]), BRANCO if usa3 else r.choice(PANOS), 3 if usa3 else 2)
def fios(m):
    """feixe de fios entre postes (8 unidades)"""
    r = random.Random(6)
    for k, y in enumerate((-.28, -.05, .2)):
        sag = .25+.2*k
        pts = [(-4+i, y+r.uniform(-.03,.03), -sag*math.sin(math.pi*i/8)) for i in range(9)]
        for i in range(8): m.viga(pts[i], pts[i+1], .018, ESCURO)
def altofalante(m):
    m.cil(0, 0, 0, 4.4, .1, FERRO, 2, 8, .07)
    for i, a in enumerate((0, 2.094, 4.189)):
        x, y = math.cos(a), math.sin(a); z = 3.7+i*.32
        n = 6 if LEVE else 10
        lat = (-y, x)
        for k in range(n):
            t0, t1 = k/n*6.2832, (k+1)/n*6.2832
            P = lambda t, r_, d: (x*d+lat[0]*math.cos(t)*r_, y*d+lat[1]*math.cos(t)*r_, z+math.sin(t)*r_)
            m.q(P(t0,.08,.14), P(t1,.08,.14), P(t1,.34,.62), P(t0,.34,.62), cor(0x8a847a), 2)
            m.t(P(t0,.34,.62), P(t1,.34,.62), (x*.5, y*.5, z), ESCURO, 2)
    m.cx(-.2, .2, -.2, .2, 4.4, 4.62, cor(0xff5a14), 2)
def guarita(m):
    m.cx(-.6, .6, -.5, .5, 0, 1.5, cor(0x3a3a3e), 2)
    m.cx(-.75, .75, -.65, .65, 1.5, 1.66, ESCURO, 2, True)
    m.q((-.42, -.52, .7), (.42, -.52, .7), (.42, -.52, 1.2), (-.42, -.52, 1.2), cor(0xbfe0ff), 1)
    m.cx(-.6, .6, -.52, -.5, .42, .52, cor(0xff5a14), 2, True)
    m.viga((.8, -.4, .0), (.8, -.4, .95), .1)
    for i in range(6): m.viga((.8+i*.34, -.4, .9), (.8+(i+1)*.34, -.4, .9), .09, cor(0xff5a14) if i % 2 else cor(0xe8e4da))
def portal(m):
    """portico entre um Bloco e outro, por cima da rua (vao de 3.4)"""
    for x in (-1.95, 1.95):
        m.cx(x-.28, x+.28, -.3, .3, 0, 3.3, CONC, 2)
        m.cx(x-.3, x+.3, -.32, .32, 1.6, 1.85, cor(0xff5a14), 2, True)
    m.cx(-2.23, 2.23, -.34, .34, 3.3, 4.1, cor(0x2c2a2a), 2, True)
    for x in (-1.2, 0, 1.2): m.cx(x-.12, x+.12, -.38, -.34, 3.55, 3.85, BRANCO, 3, True)
def passarela(m):
    """passagem de madeira entre predios (4 unidades)"""
    m.cx(-2, 2, -.35, .35, 0, .08, MADEIRA, 2, True)
    for y in (-.33, .33):
        m.viga((-2, y, .46), (2, y, .46), .05, MADEIRA)
        for i in range(5): m.viga((-2+i, y, 0), (-2+i, y, .46), .05, MADEIRA)

PECAS = [('casa', c_casa), ('estreito', c_estreito), ('sacadas', c_sacadas), ('alto', c_alto), ('largo', c_largo), ('balanco', c_balanco),
         ('galeria', c_galeria), ('empilhado', c_empilhado),
         ('b1a', b1_torre), ('b1b', b1_transformador), ('b2a', b2_caixa), ('b2b', b2_canos), ('b3a', b3_silos), ('b3b', b3_sacas),
         ('b4a', b4_panos), ('b4b', b4_tinas), ('b5a', b5_fornalha), ('b5b', b5_sucata), ('b6a', b6_grua), ('b6b', b6_andaime),
         ('b7a', b7_portico), ('b7b', b7_caixotes), ('b8a', b8_esferas), ('b8b', b8_barris), ('b9a', b9_estufa), ('b9b', b9_horta),
         ('b10a', b10_toras), ('b10b', b10_tabuas), ('b11a', b11_patio), ('b11b', b11_caminhao), ('b12a', b12_laboratorio), ('b12b', b12_remedios),
         ('barraca', barraca), ('carrinho', carrinho), ('banco', banco), ('varal', varal), ('fios', fios), ('altofalante', altofalante),
         ('guarita', guarita), ('portal', portal), ('passarela', passarela)]

def codifica(m):
    pos, cores_, tipos = bytearray(), bytearray(), bytearray()
    for a, b, c, co, tp in m.tri:
        for p in (a, b, c):
            pos.extend(struct.pack('<3h', *(max(-32000, min(32000, int(round(v*1000)))) for v in p)))
            cores_.extend(max(0, min(255, int(v*255))) for v in co)
            tipos.append(tp)
    b64 = lambda x: base64.b64encode(x).decode()
    return 'p:"%s",c:"%s",k:"%s"' % (b64(pos), b64(cores_), b64(tipos))

def grava():
    global LEVE
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    partes, resumo = [], []
    for idx, (nome, f) in enumerate(PECAS):
        LEVE = True; random.seed(500+idx); leve = Malha(); f(leve)
        LEVE = False; random.seed(500+idx); m = Malha(); f(m)
        xs = [p.x for t in m.tri for p in t[:3]]; zs = [p.z for t in m.tri for p in t[:3]]
        partes.append('"%s":{%s}' % (nome, codifica(m)))
        partes.append('"%s_leve":{%s}' % (nome, codifica(leve)))
        resumo.append('%s %d/%d' % (nome, len(m.tri), len(leve.tri)))
        me = bpy.data.meshes.new(nome)
        vs = [tuple(p) for t in m.tri for p in t[:3]]
        me.from_pydata(vs, [], [(i, i+1, i+2) for i in range(0, len(vs), 3)])
        for t in m.tri:
            pass
        atr = me.color_attributes.new('c', 'BYTE_COLOR', 'CORNER')
        for i, t in enumerate(m.tri):
            co = (.82, .66, .5) if t[4] == 0 else (.8, .3, .2) if t[4] == 3 else t[3]
            for k in range(3): atr.data[i*3+k].color = (*co, 1)
        ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
        ob['grupo'] = 0 if idx < 8 else 1 if idx < 32 else 2
        ob['pos'] = idx
    with open(SAIDA_JS, 'w', encoding='utf-8') as arq:
        arq.write('/* gerado por blender/blocos.py - nao editar a mao */\nwindow.BLOCOS={' + ',\n'.join(partes) + '};\n')
    print('PECAS', ', '.join(resumo))

grava()

if '--foto' in sys.argv:
    cena = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); cena.collection.objects.link(co); cena.camera = co
    cena.render.engine = 'BLENDER_WORKBENCH'
    sh = cena.display.shading; sh.light = 'STUDIO'; sh.show_cavity = True; sh.show_shadows = True; sh.color_type = 'VERTEX'
    cena.render.resolution_x, cena.render.resolution_y = 1600, 900
    pasta = sys.argv[sys.argv.index('--foto')+1]
    obs = [o for o in cena.collection.objects if o.type == 'MESH']
    for g, (arq, cols, passo, escala) in enumerate((('corticos', 4, 11, 48), ('tipicos', 6, 13, 84), ('rua', 3, 9, 34))):
        k = 0
        for o in obs:
            o.hide_render = o['grupo'] != g
            if o['grupo'] == g:
                o.location = ((k % cols)*passo, (k//cols)*passo*1.3, 0); k += 1
        linhas = (k+cols-1)//cols
        alvo = Vector(((cols-1)*passo/2, (linhas-1)*passo*.65, 3)); de = Vector((-.35, -1, .75)).normalized()*200
        cam.ortho_scale = escala; co.location = alvo+de; co.rotation_euler = (-de).to_track_quat('-Z', 'Y').to_euler()
        cena.render.filepath = pasta+'/'+arq+'.png'; bpy.ops.render.render(write_still=True)
