# Cidade 1: torres brancas, Acervo, Radio da Cupula, casa do Primeiro Ministro e mobiliario de praca.
# Rodar: blender --background --factory-startup --python blender/cidade.py [-- --foto pasta]
# Gera ../cidade.js (soma pecas em window.BLOCOS, com o prefixo c_). Mesmas unidades do blocos.py.
# Tipos de canto: 0 recebe a cor da peca, 1 janela (algumas acendem), 2 cor propria, 4 sempre aceso.
import bpy, math, random, os, sys
from mathutils import Vector

_base = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blocos.py'), encoding='utf-8').read()
exec(_base.split('# ---------------- pecas de fachada ----------------')[0])          # Malha e cores
exec('def codifica' + _base.split('def codifica')[1].split('def grava')[0])
SAIDA_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cidade.js')

ALVO, ALVO2, PEDRA = cor(0xf4f1ea), cor(0xe4e1d9), cor(0xcfccc4)
GLASS, GLASS2, LUZ, LUZQ, ACENTO = cor(0x86b6cc), cor(0x55829a), cor(0xd8ecff), cor(0xffd59a), cor(0xff5a14)
FOLHA, FOLHA2, AGUA, OURO, PRETO = cor(0x4f8a45), cor(0x6fa858), cor(0x6cc4de), cor(0xc9a86a), cor(0x1d1d22)
LIVROS = [cor(x) for x in (0x8c3b2e, 0x2f4d6e, 0x3f6b45, 0xa8823c, 0x5c3a63, 0x6e4a2c)]
TAU = math.tau

def anel(m, z, rx, ry, n, giro=0.0, cx=0.0, cy=0.0):
    return [Vector((cx+rx*math.cos(giro+i/n*TAU), cy+ry*math.sin(giro+i/n*TAU), z)) for i in range(n)]

def liga(m, a, b, co, tp):
    n = len(a)
    for i in range(n):
        j = (i+1) % n; m.q(a[i], a[j], b[j], b[i], co, tp)

def tampa(m, a, co, tp):
    c = sum(a, Vector())/len(a)
    for i in range(len(a)): m.t(c, a[i], a[(i+1) % len(a)], co, tp)

def disco(m, z0, z1, rx, ry, co, tp=0, n=16, giro=0.0, cx=0.0, cy=0.0, topo=True):
    if LEVE: n = max(6, n//2)
    a, b = anel(m, z0, rx, ry, n, giro, cx, cy), anel(m, z1, rx, ry, n, giro, cx, cy)
    liga(m, a, b, co, tp)
    if topo: tampa(m, b, co, tp)

def moita(m, x, y, z, r, co=FOLHA):
    if LEVE: return
    a = anel(m, z, r, r, 6, 0, x, y); b = anel(m, z+r*.7, r*.75, r*.75, 6, .5, x, y)
    liga(m, a, b, co, 2)
    for i in range(6): m.t((x, y, z+r*1.25), b[i], b[(i+1) % 6], FOLHA2, 2)

def jardim(m, z, rx, ry, n, seed):
    r = random.Random(seed)
    for i in range(n):
        a = i/n*TAU + r.uniform(-.15, .15)
        moita(m, math.cos(a)*rx, math.sin(a)*ry, z, r.uniform(.13, .24), r.choice((FOLHA, FOLHA2)))

def janela_disco(m, z0, z1, rx, ry, n=16, giro=0.0, cx=0.0, cy=0.0):
    """faixa de vidro: alguns paineis acendem"""
    if LEVE: n = max(6, n//2)
    a, b = anel(m, z0, rx, ry, n, giro, cx, cy), anel(m, z1, rx, ry, n, giro, cx, cy)
    for i in range(n):
        j = (i+1) % n
        m.q(a[i], a[j], b[j], b[i], GLASS if i % 3 else GLASS2, 1)

# ------------------------------- torres (altura nominal 14) -------------------------------
def t_gomos(m):
    """discos arredondados empilhados, com jardins suspensos"""
    z = 0
    disco(m, 0, .5, 2.0, 2.0, PEDRA, 2)
    z = .5
    for k in range(9):
        r = 1.35 - .05*k + (.22 if k % 3 == 0 else 0)
        janela_disco(m, z, z+1.05, r*.9, r*.9)
        disco(m, z+1.05, z+1.34, r+.14, r+.14, BRANCO, 0)
        if k % 3 == 2: jardim(m, z+1.34, r*.98, r*.98, 7, k)
        z += 1.34
    disco(m, z, z+.55, .55, .55, BRANCO, 0); disco(m, z+.55, z+1.6, .05, .05, PEDRA, 2, 6)

def t_terraco(m):
    """torre escalonada: cada degrau um terraco com jardim e guarda-corpo de vidro"""
    z, r = 0.0, 1.85
    for k in range(4):
        h = (4.6, 3.8, 3.0, 2.4)[k]
        nf = int(h/.62)
        for i in range(nf):
            janela_disco(m, z+i*h/nf, z+i*h/nf+h/nf*.72, r*.93, r*.93, 8, TAU/16)
            disco(m, z+i*h/nf+h/nf*.72, z+(i+1)*h/nf, r, r, BRANCO, 0, 8, TAU/16, topo=(i == nf-1))
        z += h
        if not LEVE: liga(m, anel(m, z, r, r, 8, TAU/16), anel(m, z+.2, r, r, 8, TAU/16), GLASS, 2)
        jardim(m, z, r*.82, r*.82, 8-k, 40+k)
        r *= .76
    moita(m, 0, 0, z, .32)

def t_torcida(m):
    """andares quadrados que vao girando"""
    n = 22
    for k in range(n):
        z = k*.62; g = k*.072 + TAU/8; r = 1.6 - .016*k
        a, b = anel(m, z, r*.92, r*.92, 4, g), anel(m, z+.42, r*.92, r*.92, 4, g+.03)
        for i in range(4):
            j = (i+1) % 4
            m.q(a[i], a[i].lerp(a[j], .5), b[i].lerp(b[j], .5), b[i], GLASS, 1)
            m.q(a[i].lerp(a[j], .5), a[j], b[j], b[i].lerp(b[j], .5), GLASS2, 1)
        s0, s1 = anel(m, z+.42, r*1.06, r*1.06, 4, g+.04), anel(m, z+.62, r*1.06, r*1.06, 4, g+.05)
        liga(m, s0, s1, BRANCO, 0); tampa(m, s1, BRANCO, 0)
    jardim(m, n*.62, .55, .55, 6, 7)

def t_vela(m):
    """lamina curva que afina, com um risco de luz"""
    passos = 7 if LEVE else 16
    ant = None
    for k in range(passos+1):
        t = k/passos; z = 14*t
        rx = 2.1*math.sqrt(max(.04, 1-t*t*.93)); ry = .95*(1-.45*t)
        cur = anel(m, z, rx, ry, 10 if LEVE else 18, 0, math.sin(t*2.2)*.5, 0)
        if ant:
            n = len(cur)
            for i in range(n):
                j = (i+1) % n
                luz = i == int(n*.75)
                m.q(ant[i], ant[j], cur[j], cur[i], LUZ if luz else (GLASS if i % 2 else GLASS2), 4 if luz else 1)
            liga(m, [p+Vector((0, 0, -.11)) for p in cur], [p+Vector((0, 0, .05)) for p in cur], BRANCO, 0)
        ant = cur
    tampa(m, ant, BRANCO, 0)

def t_dupla(m):
    """duas hastes ligadas por passarelas de vidro"""
    for x, h in ((-1.35, 14.0), (1.35, 11.6)):
        n = int(h/1.0)
        for k in range(n):
            janela_disco(m, k*h/n, (k+.74)*h/n, .72, .72, 12, 0, x)
            disco(m, (k+.74)*h/n, (k+1)*h/n, .82, .82, BRANCO, 0, 12, 0, x, 0, topo=(k == n-1))
        disco(m, h, h+.35, .45, .45, BRANCO, 0, 12, 0, x); disco(m, h+.35, h+1.3, .04, .04, PEDRA, 2, 5, 0, x)
    for z in (4.2, 8.6):
        m.cx(-.66, .66, -.3, .3, z, z+.1, ALVO, 2, True); m.cx(-.66, .66, -.28, .28, z+.1, z+.56, GLASS, 1); m.cx(-.66, .66, -.32, .32, z+.56, z+.66, ALVO, 2, True)

# ------------------------------- lugares da historia -------------------------------
def acervo(m):
    """rotunda aberta: estantes cheias de livros sob uma cupula de arcos"""
    r = random.Random(5)
    for k, (raio, z) in enumerate(((5.9, 0), (5.5, .25), (5.1, .5))): disco(m, z, z+.25, raio, raio, ALVO if k % 2 else ALVO2, 2, 32)
    base = .75
    for i in range(24):                                   # colunas
        a = i/24*TAU
        x, y = math.cos(a)*4.7, math.sin(a)*4.7
        disco(m, base, base+3.4, .17, .17, ALVO, 2, 8, 0, x, y, False)
        if not LEVE: m.cx(x-.25, x+.25, y-.25, y+.25, base+3.3, base+3.46, ALVO2, 2, True)
    liga(m, anel(m, base+3.46, 4.95, 4.95, 32), anel(m, base+3.95, 4.95, 4.95, 32), ALVO, 2)
    liga(m, anel(m, base+3.95, 4.95, 4.95, 32), anel(m, base+3.95, 4.3, 4.3, 32), ALVO2, 2)
    liga(m, anel(m, base+3.6, 4.98, 4.98, 32), anel(m, base+3.72, 4.98, 4.98, 32), LUZQ, 4)
    for i in range(10):                                   # estantes em raios
        a = (i+.5)/10*TAU
        d = Vector((math.cos(a), math.sin(a), 0)); t = Vector((-d.y, d.x, 0))*.14
        def bloco(r0, r1, z0, z1, esp, co, tp=2):
            e = t*(esp/.14)
            p = [d*r0+e, d*r1+e, d*r1-e, d*r0-e]
            v = lambda q, z: Vector((q.x, q.y, z))
            for u in range(4):
                w = (u+1) % 4; m.q(v(p[u], z0), v(p[w], z0), v(p[w], z1), v(p[u], z1), co, tp)
            m.q(v(p[0], z1), v(p[1], z1), v(p[2], z1), v(p[3], z1), co, tp)
        bloco(1.9, 3.9, base, base+2.7, .13, MADEIRA)
        for andar in range(4):
            z = base+.14+andar*.64
            if LEVE:
                bloco(2.0, 3.8, z, z+.45, .17, LIVROS[(i+andar) % 6]); continue
            u = 1.98
            while u < 3.75:
                lg = r.uniform(.1, .24)
                bloco(u, min(u+lg-.015, 3.82), z, z+r.uniform(.34, .5), .19, r.choice(LIVROS))
                u += lg
    disco(m, base, base+.5, 1.0, 1.0, MADEIRA, 2); disco(m, base+.5, base+.58, 1.15, 1.15, ALVO, 2)
    disco(m, base+.58, base+.75, .5, .35, LUZQ, 4, 10)
    for i in range(16):                                   # arcos da cupula
        a = i/16*TAU; ant = None
        for k in range(8):
            t = k/7*(math.pi/2*.92)
            p = Vector((math.cos(a)*4.7*math.cos(t), math.sin(a)*4.7*math.cos(t), base+3.95+3.6*math.sin(t)))
            if ant: m.viga(ant, p, .1, ALVO, 2)
            ant = p
    for t in (.45, .95):
        liga(m, anel(m, base+3.95+3.6*math.sin(t), 4.7*math.cos(t), 4.7*math.cos(t), 32), anel(m, base+4.03+3.6*math.sin(t), 4.66*math.cos(t), 4.66*math.cos(t), 32), ALVO, 2)
    disco(m, base+7.35, base+7.75, 1.0, 1.0, ALVO, 2, 16); disco(m, base+7.75, base+8.1, .45, .45, LUZQ, 4, 12)

def radio(m):
    """mastro da Radio: plataforma, aletas, quatro aneis de cornetas e antena"""
    for k in range(5): disco(m, k*.3, (k+1)*.3, 5.0-k*.5, 5.0-k*.5, ALVO if k % 2 else ALVO2, 2, 32)
    liga(m, anel(m, 1.52, 3.0, 3.0, 32), anel(m, 1.52, 2.75, 2.75, 32), ACENTO, 4)
    seg = 12
    for k in range(seg):
        z0, z1 = 1.5+k*34/seg, 1.5+(k+1)*34/seg
        r0, r1 = 1.7-1.05*k/seg, 1.7-1.05*(k+1)/seg
        liga(m, anel(m, z0, r0, r0, 12), anel(m, z1, r1, r1, 12), ALVO, 2)
        if k % 2 == 1: disco(m, z0, z0+.16, r0+.14, r0+.14, ALVO2, 2, 12)
    for i in range(4):                                    # aletas
        a = i/4*TAU+TAU/8; d = Vector((math.cos(a), math.sin(a), 0))
        p0, p1, p2, p3 = d*1.4+Vector((0, 0, 1.5)), d*3.4+Vector((0, 0, 1.5)), d*1.25+Vector((0, 0, 12)), d*1.0+Vector((0, 0, 1.5))
        m.t(p0, p1, p2, ALVO, 2); m.viga(p1, p2, .1, ACENTO, 4)
    for i, z in enumerate((13, 20, 27, 33)):
        ra = 2.7-i*.3
        liga(m, anel(m, z, ra, ra, 24), anel(m, z+.3, ra, ra, 24), ACENTO, 4)
        liga(m, anel(m, z+.3, ra, ra, 24), anel(m, z+.3, ra-.3, ra-.3, 24), ALVO, 2)
        for k in range(6):                                # cornetas viradas para fora
            a = k/6*TAU+i*.4; d = Vector((math.cos(a), math.sin(a), 0)); t = Vector((-d.y, d.x, 0))
            base = d*(ra-.15)+Vector((0, 0, z+.75))
            m.viga((0, 0, z+.75), base, .12, PEDRA, 2)
            boca = base+d*1.0
            na = [base+t*.1+Vector((0, 0, .1)), base-t*.1+Vector((0, 0, .1)), base-t*.1-Vector((0, 0, .1)), base+t*.1-Vector((0, 0, .1))]
            nb = [boca+t*.45+Vector((0, 0, .42)), boca-t*.45+Vector((0, 0, .42)), boca-t*.45-Vector((0, 0, .42)), boca+t*.45-Vector((0, 0, .42))]
            liga(m, na, nb, ALVO, 2); m.q(*[p-d*.06 for p in nb], PRETO, 2)
    disco(m, 35.5, 37, .8, .8, ALVO, 2, 12); disco(m, 37, 43, .22, .22, ALVO2, 2, 8); disco(m, 43, 49, .06, .06, PRETO, 2, 5)

def ministro(m):
    """casa do Primeiro Ministro: escadaria, colunata, torre com fenda de luz e jardins (frente em -y)"""
    for k in range(7):                                    # escadaria
        m.cx(-2.9+k*.05, 2.9-k*.05, -5.2+k*.34, -2.4, k*.16, (k+1)*.16, ALVO if k % 2 else ALVO2, 2)
    m.cx(-5.2, 5.2, -2.5, 3.1, 0, 1.12, ALVO2, 2)
    for i in range(8):                                    # colunata
        x = -3.85+i*1.1
        disco(m, 1.12, 4.9, .22, .22, ALVO, 2, 10, 0, x, -2.0, False)
        if not LEVE:
            m.cx(x-.3, x+.3, -2.3, -1.7, 1.12, 1.3, ALVO2, 2); m.cx(x-.3, x+.3, -2.3, -1.7, 4.72, 4.9, ALVO2, 2, True)
    m.cx(-4.4, 4.4, -2.45, 2.2, 4.9, 5.55, ALVO, 2, True)
    a, b, c = Vector((-4.5, -2.5, 5.55)), Vector((4.5, -2.5, 5.55)), Vector((0, -2.5, 7.0))
    m.t(a, b, c, ALVO2, 2); m.q(a, c, c+Vector((0, 1.3, 0)), a+Vector((0, 1.3, 0)), ALVO, 2); m.q(c, b, b+Vector((0, 1.3, 0)), c+Vector((0, 1.3, 0)), ALVO, 2)
    disco(m, 5.95, 6.0, .34, .34, OURO, 4, 16, 0, 0, -2.55)
    m.cx(-3.7, 3.7, -1.0, 2.6, 1.12, 4.9, ALVO, 2)
    for x in (-3.0, -1.9, 1.9, 3.0):
        for z in (1.7, 3.3): m.q((x-.3, -1.02, z), (x+.3, -1.02, z), (x+.3, -1.02, z+1.1), (x-.3, -1.02, z+1.1), GLASS, 1)
    m.q((-.6, -1.02, 1.12), (.6, -1.02, 1.12), (.6, -1.02, 3.4), (-.6, -1.02, 3.4), OURO, 2)
    z = 5.55                                              # torre
    for w, d, h in ((5.0, 3.2, 6.0), (3.9, 2.6, 6.0), (2.7, 2.0, 6.5)):
        m.cx(-w/2, w/2, .2-d/2, .2+d/2, z, z+h, ALVO, 2)
        for x in (-w*.33, w*.33):
            m.q((x-.14, .2-d/2-.02, z+.5), (x+.14, .2-d/2-.02, z+.5), (x+.14, .2-d/2-.02, z+h-.5), (x-.14, .2-d/2-.02, z+h-.5), GLASS, 1)
        m.q((-.16, .2-d/2-.03, z+.2), (.16, .2-d/2-.03, z+.2), (.16, .2-d/2-.03, z+h-.2), (-.16, .2-d/2-.03, z+h-.2), LUZ, 4)
        m.cx(-w/2-.15, w/2+.15, .05-d/2, .35+d/2, z+h, z+h+.18, ALVO2, 2, True)
        z += h+.18
    disco(m, z, z+2.4, .06, .06, OURO, 2, 6, 0, 0, .2)
    for s in (-1, 1):                                     # jardins e espelhos d'agua ao lado da escada
        m.cx(min(s*3.3, s*5.6), max(s*3.3, s*5.6), -5.2, -2.7, 0, .22, ALVO, 2)
        m.q((s*3.5, -5.0, .24), (s*5.4, -5.0, .24), (s*5.4, -2.9, .24), (s*3.5, -2.9, .24), AGUA, 2)
        for i in range(4):
            y = -4.8+i*.65
            disco(m, .2, .55, .06, .06, MADEIRA, 2, 6, 0, s*5.75, y); moita(m, s*5.75, y, .5, .34)
        m.cx(s*3.05-.09, s*3.05+.09, -5.1, -4.9, 0, 1.5, ALVO, 2, True)
        m.cx(s*3.05-.14, s*3.05+.14, -5.14, -4.86, 1.5, 1.72, LUZQ, 4, True)

# ------------------------------- praca -------------------------------
def banco_branco(m):
    m.cx(-.4, .4, -.12, .12, .14, .19, ALVO, 2, True); m.cx(-.4, .4, .09, .13, .19, .36, ALVO, 2, True)
    for x in (-.32, .32): m.cx(x-.03, x+.03, -.1, .1, 0, .14, PEDRA, 2)

def mesa_cafe(m):
    disco(m, .2, .23, .2, .2, ALVO, 2, 10); disco(m, 0, .2, .025, .025, PEDRA, 2, 5)
    disco(m, .23, .86, .018, .018, PEDRA, 2, 5)
    a = anel(m, .7, .56, .56, 8)
    for i in range(8): m.t((0, 0, .9), a[i], a[(i+1) % 8], ALVO if i % 2 else cor(0xe9d9bd), 2)
    for k in range(3):
        g = k/3*TAU+.5; x, y = math.cos(g)*.36, math.sin(g)*.36
        disco(m, .11, .14, .09, .09, ALVO, 2, 8, 0, x, y); disco(m, 0, .11, .02, .02, PEDRA, 2, 4, 0, x, y, False)

def fonte(m):
    disco(m, 0, .22, 1.05, 1.05, ALVO, 2, 20, topo=False)
    tampa(m, anel(m, .18, 1.0, 1.0, 10 if LEVE else 20), AGUA, 2)
    disco(m, .18, .6, .14, .14, ALVO, 2, 8); disco(m, .6, .68, .48, .48, ALVO, 2, 14)
    tampa(m, anel(m, .7, .42, .42, 8), AGUA, 2)
    disco(m, .68, 1.25, .035, .035, LUZ, 4, 5)
    if LEVE: return
    for i in range(8):
        a = i/8*TAU; d = Vector((math.cos(a), math.sin(a), 0))
        m.viga((0, 0, 1.25), d*.24+Vector((0, 0, 1.1)), .025, LUZ, 4); m.viga(d*.24+Vector((0, 0, 1.1)), d*.4+Vector((0, 0, .72)), .02, LUZ, 4)

def canteiro(m):
    m.cx(-.6, .6, -.22, .22, 0, .16, ALVO, 2)
    r = random.Random(3)
    for i in range(5):
        x = -.45+i*.22
        moita(m, x, r.uniform(-.05, .05), .16, .13)
        if not LEVE: m.cx(x-.025, x+.025, -.08, -.03, .3, .34, r.choice((cor(0xf2c14e), cor(0xe86a6a), ALVO)), 2, True)
    if LEVE: m.cx(-.55, .55, -.18, .18, .16, .3, FOLHA, 2)

def camera(m):
    """poste fino com cupula escura e um ponto vermelho"""
    disco(m, 0, 2.1, .035, .035, ALVO, 2, 6); m.viga((0, 0, 2.05), (0, -.3, 2.12), .05, ALVO, 2)
    disco(m, 1.96, 2.1, .11, .11, ALVO, 2, 10, 0, 0, -.3); disco(m, 1.86, 1.96, .08, .08, PRETO, 2, 8, 0, 0, -.3)
    m.cx(-.022, .022, -.4, -.37, 1.89, 1.93, cor(0xff2a1a), 4, True)

def tela(m):
    """moldura branca da tela de propaganda (o texto entra por cima, no mapa)"""
    for x in (-.55, .55): disco(m, 0, .8, .045, .045, PEDRA, 2, 6, 0, x)
    m.cx(-.8, .8, -.05, .05, .75, 2.55, ALVO, 2, True)
    m.cx(-.72, .72, -.062, -.05, .83, .87, LUZ, 4, True)

# ------------------------------- muralha (origem no eixo do muro, frente -y = lado de fora) -------------------------------
CONC1, CONC2, CONC3, ACO, BANDEIRA = cor(0x8d877d), cor(0x777168), cor(0x9d968a), cor(0x34373a), cor(0x231d1b)

def cunha(m, x0, x1, yb0, yb1, yt0, yt1, z0, z1, co, tp=2):
    """bloco inclinado: fundo em yb0..yb1, topo em yt0..yt1"""
    a = [Vector((x0, yb0, z0)), Vector((x1, yb0, z0)), Vector((x1, yb1, z0)), Vector((x0, yb1, z0))]
    b = [Vector((x0, yt0, z1)), Vector((x1, yt0, z1)), Vector((x1, yt1, z1)), Vector((x0, yt1, z1))]
    liga(m, a, b, co, tp); m.q(b[0], b[1], b[2], b[3], co, tp)

def pilar(m):
    """contraforte do lado de fora e nervura branca do lado da cidade"""
    cunha(m, -.55, .55, -2.35, -.8, -1.05, -.6, 0, 12.1, CONC2)
    cunha(m, -.75, .75, -2.6, -.9, -2.4, -.9, 0, 1.1, CONC1)
    m.cx(-.66, .66, -1.2, -.55, 12.1, 12.75, CONC3, 2, True)
    cunha(m, -.22, .22, 1.0, 1.42, .7, 1.22, 0, 11.6, ALVO)
    if LEVE: return
    cunha(m, -.04, .04, 1.42, 1.47, 1.22, 1.27, 1.0, 10.8, LUZ, 4)
    for z in (3.6, 7.2):
        y = -2.35+1.3*z/12.1
        m.cx(-.62, .62, y-.08, y+.5, z, z+.16, CONC3, 2, True)
    m.cx(-.1, .1, -1.32, -1.2, 12.25, 12.55, LUZQ, 4)

def parapeito(m):
    """trecho de 2 unidades do alto do muro: mureta, ameias e guarda-corpo"""
    m.cx(-1.02, 1.02, -.66, -.46, 11.85, 12.3, CONC3, 2)
    m.cx(-1.02, 1.02, .6, .76, 11.95, 12.18, CONC1, 2)
    for x in (-.55, .45): m.cx(x-.28, x+.28, -.66, -.46, 12.3, 12.68, CONC3, 2)
    if LEVE: return
    m.cx(-1.02, 1.02, -.74, -.66, 11.7, 11.86, CONC2, 2, True)
    m.viga((-1.0, .68, 12.55), (1.0, .68, 12.55), .045, ACO)
    for x in (-.7, .1, .8): m.viga((x, .68, 12.18), (x, .68, 12.55), .035, ACO)

def torre_vigia(m):
    n = 8; g = TAU/16
    def oct_(z, r): return anel(m, z, r, r, n, g)
    perfil = ((0, 2.75), (1.2, 2.3), (13.2, 1.9), (14.4, 2.65), (14.75, 2.65))
    for (z0, r0), (z1, r1) in zip(perfil, perfil[1:]):
        liga(m, oct_(z0, r0), oct_(z1, r1), CONC1 if z1 < 13.5 else CONC2, 2)
    tampa(m, oct_(14.75, 2.65), CONC3, 2)
    a, b = oct_(14.75, 1.85), oct_(16.35, 2.05)
    for i in range(n):
        j = (i+1) % n
        m.q(a[i], a[j], b[j], b[i], LUZQ if i % 2 == 0 else GLASS2, 4 if i % 2 == 0 else 1)
        if not LEVE: m.viga(a[i], b[i], .12, ACO)
    liga(m, oct_(16.35, 2.55), oct_(16.65, 2.55), CONC2, 2)
    liga(m, oct_(16.65, 2.55), oct_(17.9, .75), ACO, 2); tampa(m, oct_(17.9, .75), ACO, 2)
    tampa(m, oct_(16.35, 2.55), CONC2, 2)
    disco(m, 17.9, 19.0, .09, .09, ACO, 2, 6)
    if LEVE: return
    for z in (4.6, 8.8):
        r = 2.3-.4*(z-1.2)/12+.06
        liga(m, oct_(z, r), oct_(z+.22, r-.01), CONC3, 2)
    for z in (6.0, 10.2):                                  # frestas de vigia
        r = 2.3-.4*(z-1.2)/12
        y = -r*math.cos(g)-.03
        m.q((-.12, y, z), (.12, y, z), (.12, y+.03, z+1.0), (-.12, y+.03, z+1.0), LUZQ, 4)
    topo = oct_(15.3, 2.62)
    for i in range(n):
        m.viga(topo[i], topo[(i+1) % n], .06, ACO)
        m.viga(oct_(14.75, 2.62)[i], topo[i], .05, ACO)
    m.cx(-.35, .35, -2.75, -2.2, 14.75, 15.35, ACO, 2, True); m.q((-.27, -2.78, 14.82), (.27, -2.78, 14.82), (.27, -2.78, 15.28), (-.27, -2.78, 15.28), LUZ, 4)

def estandarte(m):
    """pano comprido com o simbolo da Cupula"""
    def yy(z): return -(.99-.022*z)-.06
    def faixa(x0, x1, z0, z1, co, tp=2, fr=0.0):
        m.q((x0, yy(z0)-fr, z0), (x1, yy(z0)-fr, z0), (x1, yy(z1)-fr, z1), (x0, yy(z1)-fr, z1), co, tp)
    faixa(-1.15, 1.15, 3.4, 10.7, BANDEIRA)
    m.t((-1.15, yy(3.4), 3.4), (0, yy(2.6), 2.6), (1.15, yy(3.4), 3.4), BANDEIRA, 2)
    m.viga((-1.35, yy(10.75)-.08, 10.75), (1.35, yy(10.75)-.08, 10.75), .14, ACO)
    for x in (-1.02, .9): faixa(x, x+.12, 3.6, 10.5, ACENTO, 2, .02)
    faixa(-.7, .7, 7.2, 7.36, ACENTO, 4, .03)
    n = 5 if LEVE else 12
    for i in range(n):                                     # meia cupula
        a0, a1 = math.pi*i/n, math.pi*(i+1)/n
        def p(a, r): z = 7.55+math.sin(a)*r; return (math.cos(a)*r, yy(z)-.03, z)
        m.q(p(a0, .7), p(a1, .7), p(a1, .52), p(a0, .52), ACENTO, 4)
    faixa(-.04, .04, 8.25, 8.75, ACENTO, 4, .03)

def portao(m):
    """portal monumental: dois pilones e uma verga com o simbolo (vao de 3,9)"""
    for s in (-1, 1):
        x0, x1 = sorted((s*1.95, s*4.5))
        cunha(m, x0, x1, -2.3, 2.0, -1.65, 1.55, 0, 15.2, CONC1)
        x0, x1 = sorted((s*2.35, s*4.1)); m.cx(x0, x1, -1.5, 1.4, 15.2, 16.6, CONC2, 2, True)
        x0, x1 = sorted((s*2.8, s*3.65)); m.cx(x0, x1, -1.1, 1.0, 16.6, 17.8, CONC3, 2, True)
        x0, x1 = sorted((s*2.05, s*2.2)); cunha(m, x0, x1, -2.38, -2.3, -1.86, -1.78, .4, 11.6, ACENTO, 4)
        if not LEVE:
            for z in (3.8, 7.6, 11.4):
                y = -2.3+.65*z/15.2
                x0, x1 = sorted((s*2.3, s*4.62)); m.cx(x0, x1, y-.1, y+.3, z, z+.2, CONC3, 2, True)
    m.cx(-1.95, 1.95, -1.35, 1.25, 12.0, 15.0, CONC2, 2, True)
    m.cx(-2.0, 2.0, -1.45, 1.35, 15.0, 15.4, CONC3, 2, True)
    m.cx(-1.95, 1.95, -1.4, -1.35, 12.05, 12.2, ACENTO, 4, True)
    n = 6 if LEVE else 14
    for i in range(n):
        a0, a1 = math.pi*i/n, math.pi*(i+1)/n
        p = lambda a, r: (math.cos(a)*r, -1.42, 15.45+math.sin(a)*r)
        m.q(p(a0, 1.5), p(a1, 1.5), p(a1, 1.15), p(a0, 1.15), ACENTO, 4)
    if not LEVE:
        for i in range(9):                                 # grade levantada
            x = -1.7+i*.425
            m.viga((x, -.9, 11.2), (x, -.9, 12.0), .09, ACO)

PECAS = [(n, f) for n, f in (('c_pilar', pilar), ('c_parapeito', parapeito), ('c_vigia', torre_vigia), ('c_estandarte', estandarte), ('c_portao', portao),('c_gomos', t_gomos), ('c_terraco', t_terraco), ('c_torcida', t_torcida), ('c_vela', t_vela), ('c_dupla', t_dupla),
         ('c_acervo', acervo), ('c_radio', radio), ('c_ministro', ministro),
         ('c_banco', banco_branco), ('c_cafe', mesa_cafe), ('c_fonte', fonte), ('c_canteiro', canteiro), ('c_camera', camera), ('c_tela', tela))]

def grava():
    global LEVE
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    partes, resumo = [], []
    for idx, (nome, f) in enumerate(PECAS):
        LEVE = True; random.seed(900+idx); leve = Malha(); f(leve)
        LEVE = False; random.seed(900+idx); m = Malha(); f(m)
        partes.append('"%s":{%s}' % (nome, codifica(m)))
        partes.append('"%s_leve":{%s}' % (nome, codifica(leve)))
        resumo.append('%s %d/%d' % (nome, len(m.tri), len(leve.tri)))
        me = bpy.data.meshes.new(nome)
        me.from_pydata([tuple(p) for t in m.tri for p in t[:3]], [], [(i, i+1, i+2) for i in range(0, len(m.tri)*3, 3)])
        atr = me.color_attributes.new('c', 'BYTE_COLOR', 'CORNER')
        for i, t in enumerate(m.tri):
            co = (.9, .88, .84) if t[4] == 0 else t[3]
            for k in range(3): atr.data[i*3+k].color = (*co, 1)
        ob = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(ob)
        ob['grupo'] = 3 if idx < 5 else 0 if idx < 10 else 1 if idx < 13 else 2
    with open(SAIDA_JS, 'w', encoding='utf-8') as arq:
        arq.write('/* gerado por blender/cidade.py - nao editar a mao */\nObject.assign(window.BLOCOS,{' + ',\n'.join(partes) + '});\n')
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
    for g, (arq, passo, escala, alto) in enumerate((('torres', 6, 32, 7), ('lugares', 17, 56, 14), ('praca', 2.6, 17, .8), ('muro', 8, 42, 8))):
        k = 0
        for o in obs:
            o.hide_render = o['grupo'] != g
            if o['grupo'] == g: o.location = (k*passo, 0, 0); k += 1
        alvo = Vector(((k-1)*passo/2, 0, alto)); de = Vector((-.3, -1, .4)).normalized()*200
        cam.ortho_scale = escala; co.location = alvo+de; co.rotation_euler = (-de).to_track_quat('-Z', 'Y').to_euler()
        cena.render.filepath = pasta+'/'+arq+'.png'; bpy.ops.render.render(write_still=True)
