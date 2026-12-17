# Ruinas e marcos da Terra Queimada, modelados no Blender.
# Rodar dentro do Blender: exec(open(r"C:\FRR\ecos\mapa\blender\ruinas.py").read())
# Gera ../ruinas.js (triangulos + tom de cada canto). Unidades do mapa: 1 = ~4 m; z para cima.
import bpy, bmesh, math, random, base64, struct
from mathutils import Vector, Matrix, noise

SAIDA_JS = r"C:\FRR\ecos\mapa\ruinas.js"

# versao leve (longe e celular): paredes de uma face so, sem ferro, pouco entulho
LEVE = False

class Malha:
    def __init__(self): self.tri = []  # (p0,p1,p2,tom)
    def t(self, a, b, c, tom): self.tri.append((Vector(a), Vector(b), Vector(c), tom))
    def q(self, a, b, c, d, tom): self.t(a, b, c, tom); self.t(a, c, d, tom)
    def bloco(self, centro, tam, rot, tom, torce=0.0):
        """caixa irregular (entulho, vigas)"""
        sx, sy, sz = tam
        M = Matrix.Translation(centro) @ rot.to_matrix().to_4x4()
        v = []
        for k in (-.5, .5):
            for j in (-.5, .5):
                for i in (-.5, .5):
                    p = Vector((i*sx*(1+random.uniform(-torce, torce)), j*sy*(1+random.uniform(-torce, torce)), k*sz*(1+random.uniform(-torce, torce))))
                    v.append(M @ p)
        for f in ((0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(1,3,7,5),(0,4,6,2)):
            self.q(v[f[0]], v[f[1]], v[f[2]], v[f[3]], tom)
    def vergalhao(self, ini, direcao, comp):
        """ferro torto saindo do concreto"""
        if LEVE: return
        p = Vector(ini); d = Vector(direcao).normalized()
        for passo in range(2):
            d = (d + Vector((random.uniform(-.6,.6), random.uniform(-.6,.6), random.uniform(-.8,.3)))*(.35+.5*passo)).normalized()
            q = p + d*comp*.5
            lado = d.orthogonal().normalized()*.022
            l2 = d.cross(lado).normalized()*.022
            a = (lado, -lado*.5+l2*.87, -lado*.5-l2*.87)
            for i in range(3):
                self.q(p+a[i], p+a[(i+1)%3], q+a[(i+1)%3], q+a[i], .14)
            p = q

    def chapa(self, us, vs, existe, ponto, normal, esp, tom, quebrado, ferro=0.0, rasgo=.13):
        """placa (parede ou laje) em grade, com buracos; bordas quebradas ficam tortas e com ferro a mostra"""
        nu, nv = len(us)-1, len(vs)-1
        tem = [[existe(i, j) for j in range(nv)] for i in range(nu)]
        def ha(i, j): return 0 <= i < nu and 0 <= j < nv and tem[i][j] is True
        def rompido(i, j): return 0 <= i < nu and 0 <= j < nv and tem[i][j] is False  # None = janela
        pos = {}
        for i in range(nu+1):
            for j in range(nv+1):
                du = dv = 0.0
                if any(rompido(a, b) for a in (i-1, i) for b in (j-1, j)) or quebrado(i, j):
                    du = random.uniform(-rasgo, rasgo); dv = random.uniform(-rasgo*1.4, rasgo*1.4)
                pos[i, j] = ponto(us[i]+du, vs[j]+dv)
        n = Vector(normal).normalized()*esp*.5
        for i in range(nu):
            for j in range(nv):
                if not ha(i, j): continue
                c = [pos[i, j], pos[i+1, j], pos[i+1, j+1], pos[i, j+1]]
                t = tom*random.uniform(.94, 1.05)
                if LEVE:
                    self.q(*c, t)
                    continue
                self.q(*(p+n for p in c), t)
                self.q(*(p-n for p in reversed(c)), t*.82)
                for (a, b, vi, vj) in ((0,1,0,-1), (1,2,1,0), (2,3,0,1), (3,0,-1,0)):
                    if not ha(i+vi, j+vj):
                        self.q(c[b]+n, c[a]+n, c[a]-n, c[b]-n, t*.7)
                        if ferro and rompido(i+vi, j+vj) and random.random() < ferro:
                            meio = c[a].lerp(c[b], random.random())
                            fora = (c[a]+c[b])*.5 - (c[0]+c[2])*.5
                            self.vergalhao(meio, fora, random.uniform(.25, .75))

def cortes(vaos, partes):
    out = [0.0]
    for k in range(vaos):
        base = out[-1]
        acc = 0
        for p in partes:
            acc += p; out.append(base+acc)
    return out

# um vao de fachada: pilar, meia janela, meia janela, pilar
VAO = (.44, .52, .44)                       # 1.4 de largura: pilar, janela, pilar
ANDAR = (.42, .72, .36)                     # 1.5 de altura: peitoril, janela, verga
LV, LA = sum(VAO), sum(ANDAR)

def parede(m, origem, eixo, vaos, andares, topo, buracos=(), tom=.62, semente=0):
    o = Vector(origem); e = Vector(eixo).normalized(); n = e.cross(Vector((0,0,1)))
    us, vs = cortes(vaos, VAO), cortes(andares, ANDAR)
    def existe(i, j):
        u, v = (us[i]+us[i+1])/2, (vs[j]+vs[j+1])/2
        alto = topo(u) + noise.noise(Vector((u*1.3, semente*7.3, 0)))*1.1 + noise.noise(Vector((u*4.1, semente, 3)))*.5
        if v > alto: return False
        for (bu, bv, br) in buracos:
            if math.hypot(u-bu, (v-bv)*.85) < br*(1+.45*noise.noise(Vector((u*2.2, v*2.2, semente)))): return False
        if i % 3 == 1 and j % 3 == 1: return None
        return True
    m.chapa(us, vs, existe, lambda u, v: o + e*u + Vector((0,0,max(0,v))), n, .2, tom, lambda i, j: False, ferro=.12)

def laje(m, x0, y0, x1, y1, z, fica, queda=lambda x, y: 0.0, tom=.7, cel=.95):
    nx, ny = max(2, round((x1-x0)/cel)), max(2, round((y1-y0)/cel))
    us = [x0+(x1-x0)*i/nx for i in range(nx+1)]
    vs = [y0+(y1-y0)*j/ny for j in range(ny+1)]
    def existe(i, j):
        x, y = (us[i]+us[i+1])/2, (vs[j]+vs[j+1])/2
        return bool(fica(x, y))
    m.chapa(us, vs, existe, lambda x, y: Vector((x, y, max(.04, z-queda(x, y)))), (0,0,1), .17, tom, lambda i, j: False, ferro=.16, rasgo=.26)

def entulho(m, cx, cy, rx, ry, alto, n, tom=.55):
    for i in range(int(n*(.12 if LEVE else .6))):
        a = random.uniform(0, 6.283); d = math.sqrt(random.random())
        x, y = cx+math.cos(a)*rx*d, cy+math.sin(a)*ry*d
        z = alto*(1-d)*random.uniform(.3, 1.0)
        s = random.uniform(.14, .62)*(1.25-d*.6)
        rot = __import__('mathutils').Euler((random.uniform(-.9,.9), random.uniform(-.9,.9), random.uniform(0,3.14)))
        if random.random() < .3:
            m.bloco(Vector((x, y, z+.05)), (s*2.6, s*1.5, .12), rot, tom*random.uniform(.8,1.2), .35)   # caco de laje
        else:
            m.bloco(Vector((x, y, z)), (s, s*random.uniform(.6,1.3), s*random.uniform(.45,.9)), rot, tom*random.uniform(.6,1.1), .45)
        if random.random() < .09: m.vergalhao((x, y, z+s*.4), (random.uniform(-1,1), random.uniform(-1,1), 1), random.uniform(.4,1.1))

def monte(m, cx, cy, r, alto, tom=.5):
    """a base de po e brita, irregular, que cobre o pe da ruina"""
    N, A = 4, 14
    pts = {}
    for i in range(N+1):
        for j in range(A):
            a = j/A*6.283; rr = r*i/N*(1+.28*noise.noise(Vector((j*.9, i, cx))))
            z = alto*(1-(i/N)**1.4)*(1+.5*noise.noise(Vector((j*1.7, i*2.1, cy)))) if i < N else -.08
            pts[i, j] = Vector((cx+math.cos(a)*rr, cy+math.sin(a)*rr, z))
    for i in range(N):
        for j in range(A):
            k = (j+1) % A
            if i == 0: m.t(pts[0, j], pts[1, j], pts[1, k], tom)
            else: m.q(pts[i, j], pts[i+1, j], pts[i+1, k], pts[i, k], tom*random.uniform(.85,1.1))

def predio(m, vx, vy, andares, topo_f, topo_b, topo_l, topo_r, buracos_f=(), fica=None, queda=lambda x,y,k:0.0, semente=1):
    """quatro paredes (cada uma com seu perfil de quebra) + lajes por dentro"""
    W, D = vx*LV, vy*LV
    parede(m, (-W/2, -D/2, 0), (1,0,0), vx, andares, topo_f, buracos_f, semente=semente)
    parede(m, (W/2, D/2, 0), (-1,0,0), vx, andares, topo_b, semente=semente+1)
    parede(m, (-W/2, D/2, 0), (0,-1,0), vy, andares, topo_l, semente=semente+2)
    parede(m, (W/2, -D/2, 0), (0,1,0), vy, andares, topo_r, semente=semente+3)
    def altura(x, y):
        """ate onde ha parede perto: a laje so existe se houver onde se apoiar"""
        return max(topo_f(x+W/2)*max(0, 1-(y+D/2)/D), topo_b(W/2-x)*max(0, 1-(D/2-y)/D),
                   topo_l(D/2-y)*max(0, 1-(x+W/2)/W), topo_r(y+D/2)*max(0, 1-(W/2-x)/W))*1.25
    for k in range(1, andares+1):
        z = k*LA
        laje(m, -W/2+.1, -D/2+.1, W/2-.1, D/2-.1, z,
             lambda x, y: (altura(x, y) > z - .3 + noise.noise(Vector((x*1.5, y*1.5, k)))*1.6) and (fica is None or fica(x, y, k)),
             lambda x, y: queda(x, y, k))
    return W, D

def reta(a, b, L): return lambda u: a+(b-a)*u/L

# ---------------- as seis ruinas comuns ----------------
def r_canto():
    m = Malha(); W, D = 4*LV, 3*LV
    predio(m, 4, 3, 6, lambda u: 8.8 if u < 1.6 else max(1.2, 8.8-(u-1.6)*2.3), reta(2.4, 1.0, W),
           lambda u: 9.0 if u > D-1.8 else max(1.4, 2.0+u*1.1), reta(1.6, 2.6, D), semente=2)
    entulho(m, 1.3, .2, 3.4, 2.8, 1.7, 110); monte(m, .8, 0, 3.6, 1.0)
    return m

def r_fachada():
    m = Malha(); W = 5*LV
    parede(m, (-W/2, 0, 0), (1,0,0), 5, 5, lambda u: 7.4-abs(u-2.2)*1.0, ((4.9, 3.1, 1.15),), semente=11)
    parede(m, (-W/2, 0, 0), (0,1,0), 2, 5, reta(5.2, 1.2, 2*LV), semente=12)
    parede(m, (W/2, 1.4, 0), (0,-1,0), 1, 3, reta(1.0, 3.0, LV), semente=13)
    for k in (1, 2, 3):
        laje(m, -W/2+.1, .1, -W/2+2.6, 1.9, k*LA, lambda x, y: noise.noise(Vector((x*2, y*2, k))) > -.25-(.9-y*.5), lambda x, y: max(0, x+W/2-1.1)*.45)
    entulho(m, .4, 1.3, 3.8, 2.0, 1.1, 90); monte(m, 0, 1.0, 3.2, .7)
    return m

def r_panqueca():
    """andares desabados uns sobre os outros"""
    m = Malha(); random.seed(31)
    z = .5
    for k in range(4):
        ang = random.uniform(-.25, .25); inx = random.uniform(-.2, .28); iny = random.uniform(-.22, .18)
        ox, oy = random.uniform(-.5, .5), random.uniform(-.4, .4)
        ini = len(m.tri)
        laje(m, -2.7, -2.0, 2.7, 2.0, 0, lambda x, y: noise.noise(Vector((x*.9, y*.9, k*3.1))) > -.34, tom=.68)
        M = Matrix.Translation((ox, oy, z)) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Rotation(inx, 4, 'Y') @ Matrix.Rotation(iny, 4, 'X')
        m.tri[ini:] = [(M@(a-Vector((0,0,.04))), M@(b-Vector((0,0,.04))), M@(c-Vector((0,0,.04))), t) for a, b, c, t in m.tri[ini:]]
        z += random.uniform(.5, .78)
    parede(m, (-2.7, -2.0, 0), (0,1,0), 2, 3, reta(3.6, .8, 2*LV), semente=33)
    for px, py, h in ((2.4, -1.7, 3.6), (2.3, 1.6, 2.2), (-.3, 1.8, 4.2)):
        rot = __import__('mathutils').Euler((random.uniform(-.14,.14), random.uniform(-.14,.14), 0))
        m.bloco(Vector((px, py, h/2)), (.3, .3, h), rot, .55, .2)
        for i in range(4): m.vergalhao((px, py, h), (random.uniform(-.3,.3), random.uniform(-.3,.3), 1), .6)
    entulho(m, 0, 0, 3.8, 3.0, 1.0, 130); monte(m, 0, 0, 3.4, .8)
    return m

def r_torre():
    """torre alta com um rombo no meio e o topo cortado na diagonal"""
    m = Malha(); W = 3*LV
    predio(m, 3, 3, 10, reta(15.2, 9.5, W), reta(8.0, 13.5, W), reta(13.0, 15.0, W), reta(9.5, 8.0, W),
           buracos_f=((3.1, 8.2, 2.0), (.9, 2.0, .8)), fica=lambda x, y, k: not (k in (5, 6) and y < -.2 and x > -.6), semente=41)
    entulho(m, .5, -1.8, 3.6, 3.0, 2.1, 150); monte(m, 0, -.6, 3.7, 1.3)
    return m

def r_casa():
    m = Malha(); W, D = 3*LV, 2*LV
    predio(m, 3, 2, 2, lambda u: 2.9-abs(u-.8)*.75, reta(2.6, 3.1, W), reta(3.0, 2.2, D), reta(.7, 1.5, D),
           fica=lambda x, y, k: k < 2 or x < -.4, semente=51)
    entulho(m, .9, -.5, 2.6, 2.0, .7, 60); monte(m, .5, 0, 2.5, .5)
    return m

def r_meia():
    """predio rasgado ao meio: os andares ficam a mostra, pendurados"""
    m = Malha(); W, D = 3*LV, 2*LV
    parede(m, (-W/2, D/2, 0), (0,-1,0), 2, 6, lambda u: 8.9, ((1.1, 4.6, .9),), semente=61)
    parede(m, (W/2, D/2, 0), (-1,0,0), 3, 6, reta(2.0, 9.0, W), semente=62)
    parede(m, (-W/2, -D/2, 0), (1,0,0), 1, 6, reta(8.2, 3.0, LV), semente=63)
    for k in range(1, 7):
        alc = -W/2 + 1.5 + noise.noise(Vector((k*1.9, 0, 0)))*1.4 + (1.2 if k < 3 else 0)
        laje(m, -W/2+.1, -D/2+.1, W/2-.6, D/2-.1, k*LA, lambda x, y: x < alc + noise.noise(Vector((y*2.3, k, 0)))*.8,
             lambda x, y: max(0, x-(-W/2+1.1))**2*.14)
    entulho(m, 1.0, -.4, 3.2, 2.4, 1.6, 120); monte(m, .7, 0, 3.0, 1.0)
    return m

# ---------------- os marcos ----------------
def viga(m, a, b, larg, alt, tom):
    a, b = Vector(a), Vector(b); d = b-a
    rot = d.to_track_quat('X', 'Z').to_euler()
    m.bloco((a+b)/2, (d.length, larg, alt), rot, tom, .02)

def m_ponte():
    """viaduto partido: o vao do meio caiu"""
    m = Malha(); random.seed(71)
    H = 7.0
    for x in (-26, -17, -8, 9, 18, 27):
        h = H if x not in (-8, 9) else H-.15
        for y in (-1.25, 1.25): m.bloco(Vector((x, y, h/2)), (1.1, .9, h), __import__('mathutils').Euler((0, random.uniform(-.02,.02), 0)), .5, .05)
        viga(m, (x, -2.1, h+.3), (x, 2.1, h+.3), 1.3, .6, .55)
    def tabuleiro(x0, x1, z0, z1, ky):
        ini = len(m.tri)
        laje(m, x0, -2.4, x1, 2.4, 0, lambda x, y: noise.noise(Vector((x*.55, y*.8, ky))) > -.42, tom=.56, cel=1.3)
        def mv(p): t = (p.x-x0)/(x1-x0); return Vector((p.x, p.y, p.z-.04+z0+(z1-z0)*t))
        m.tri[ini:] = [(mv(a), mv(b), mv(c), t) for a, b, c, t in m.tri[ini:]]
        for y in (-2.3, 2.3):
            n = int((x1-x0)/1.6)
            for i in range(n):
                if random.random() < .72:
                    t = (i+.5)/n
                    m.bloco(Vector((x0+(x1-x0)*t, y, z0+(z1-z0)*t+.35)), (1.4, .18, .55), __import__('mathutils').Euler((random.uniform(-.1,.1), 0, 0)), .6, .1)
        for y in (-1.3, 1.3): viga(m, (x0, y, z0-.4), (x1, y, z1-.4), .45, .55, .38)
    tabuleiro(-32, -17, 5.4, H+.75, 1.3); tabuleiro(-17, -8, H+.75, H+.75, 2.6); tabuleiro(-8, -1.2, H+.6, .5, 5.1)
    tabuleiro(2.6, 9, 2.6, H+.6, 7.7); tabuleiro(9, 18, H+.75, H+.75, 9.2); tabuleiro(18, 27, H+.75, H+.75, 11.0)
    for cx, n in ((0, 130), (1.5, 70), (-31, 30)): entulho(m, cx, 0, 4.5, 3.4, 2.0, n)
    monte(m, .5, 0, 4.6, 1.2)
    return m

def m_estadio():
    """estadio antigo afundado: arquibancada em aneis, um lado desabado"""
    m = Malha(); random.seed(83)
    SEG = 48
    def pt(a, r, z):
        return Vector((math.cos(a)*r*1.3, math.sin(a)*r, z))
    for i in range(SEG):
        a0, a1 = i/SEG*6.283, (i+1)/SEG*6.283
        am = (a0+a1)/2
        ruina = max(0, math.cos(am-.7))            # o lado que desabou
        degraus = 6 - int(ruina**2*6 + max(0, noise.noise(Vector((i*.45, 0, 0))))*3)
        for d in range(max(0, degraus)):
            r0, r1 = 9.0+d*1.15, 10.2+d*1.15; z = .6+d*.75
            tom = .6 if d % 2 else .52
            m.q(pt(a0,r0,z), pt(a0,r1,z), pt(a1,r1,z), pt(a1,r0,z), tom)
            m.q(pt(a0,r0,z-.75 if d else 0), pt(a0,r0,z), pt(a1,r0,z), pt(a1,r0,z-.75 if d else 0), tom*.75)
        if degraus > 0:
            r, z = 9.0+degraus*1.15+.05, .6+(degraus-1)*.75
            m.q(pt(a0,r,z), pt(a0,r,0), pt(a1,r,0), pt(a1,r,z), .42)
            for a in (a0, a1):
                m.q(pt(a,9,0), pt(a,9,.6), pt(a,r,z), pt(a,r,0), .36)
        if i % 3 == 0 and degraus > 3:
            h = 7.2 + noise.noise(Vector((i, 2, 0)))*2.4
            viga(m, pt(am, 16.9, 0), pt(am, 16.6, h), .55, .8, .48)
            if degraus > 4: viga(m, pt(am, 16.6, h), pt(am, 13.4, h+.5), .35, .35, .4)
        if ruina > .55 and random.random() < .7:
            p = pt(am, random.uniform(9, 16), 0)
            entulho(m, p.x, p.y, 2.2, 2.2, 1.6, 22)
    # torres de refletor
    for a, h, inc in ((2.4, 17, .05), (3.9, 15, -.3), (5.6, 8, .65)):
        base = pt(a, 19.0, 0)
        topo = base + Vector((math.sin(inc)*h*math.cos(a+1.2), math.sin(inc)*h*math.sin(a+1.2), math.cos(inc)*h))
        viga(m, base, topo, .55, .55, .3)
        m.bloco(topo, (3.0, .5, 1.6), __import__('mathutils').Euler((inc, 0, a+1.57)), .25, .1)
    monte(m, 6.5, 6.0, 6.0, 1.1)
    return m

def m_tombado():
    """um predio gigante caido, apoiado em outro"""
    m = Malha(); random.seed(97)
    apoio = Malha()
    predio(apoio, 4, 4, 9, reta(13.6, 10.0, 4*LV), reta(9.0, 12.0, 4*LV), reta(12.0, 13.8, 4*LV), reta(11.0, 8.0, 4*LV), semente=91)
    m.tri += apoio.tri
    caido = Malha()
    L = 4*LV
    predio(caido, 4, 3, 13, reta(22.5, 21.0, L), reta(21.5, 22.8, L), lambda u: 22.5, lambda u: 19.0 if u < 2 else 22.5,
           buracos_f=((2.0, 9.0, 1.6), (4.2, 16.5, 1.3)), semente=95)
    M = Matrix.Translation((-18.5, .4, -.6)) @ Matrix.Rotation(math.radians(58), 4, 'Y')
    m.tri += [(M@a, M@b, M@c, t) for a, b, c, t in caido.tri]
    entulho(m, -20, .4, 5.0, 4.5, 3.2, 170); entulho(m, 0, -3, 5.5, 4.0, 2.6, 130); entulho(m, -9, 0, 6, 3.0, 1.0, 60)
    monte(m, -20, .4, 5.4, 2.0); monte(m, 0, -1, 5.2, 1.6)
    return m

# ---------------- gera, mostra no Blender e grava ----------------
def grava():
    pecas = [('canto', r_canto), ('fachada', r_fachada), ('panqueca', r_panqueca), ('torre', r_torre), ('casa', r_casa), ('meia', r_meia),
             ('ponte', m_ponte), ('estadio', m_estadio), ('tombado', m_tombado)]
    col = bpy.data.collections.get('Ruinas')
    if col:
        for o in list(col.objects): bpy.data.objects.remove(o, do_unlink=True)
    else:
        col = bpy.data.collections.new('Ruinas'); bpy.context.scene.collection.children.link(col)
    global LEVE
    partes, resumo, x = [], [], 0
    for idx, (nome, f) in enumerate(pecas):
        random.seed(100+idx*17); LEVE = True
        leve = f(); LEVE = False
        random.seed(100+idx*17)
        m = f()
        def codifica(malha):
            pos = bytearray(); tom = bytearray()
            for a, b, c, t in malha.tri:
                for p in (a, b, c):
                    pos.extend(struct.pack('<3h', *(max(-32000, min(32000, int(round(v*500)))) for v in p)))
                    alto = .78 + .22*min(1, max(0, p.z/2.5))                       # fuligem perto do chao
                    mancha = 1 + .16*noise.noise(p*.9)
                    tom.append(max(0, min(255, int(t*alto*mancha*255))))
            return base64.b64encode(pos).decode(), base64.b64encode(tom).decode()
        partes.append('%s:{p:"%s",t:"%s"}' % ((nome,)+codifica(m)))
        partes.append('%s_leve:{p:"%s",t:"%s"}' % ((nome,)+codifica(leve)))
        resumo.append((nome, len(m.tri), len(leve.tri)))
        me = bpy.data.meshes.new(nome)
        vs = [tuple(p) for a, b, c, t in m.tri for p in (a, b, c)]
        me.from_pydata(vs, [], [(i, i+1, i+2) for i in range(0, len(vs), 3)])
        ob = bpy.data.objects.new(nome, me); col.objects.link(ob)
        if idx < 6: ob.location = (idx*10, 0, 0)
        else: ob.location = ((idx-6)*55, 45, 0)
    with open(SAIDA_JS, 'w', encoding='utf-8') as arq:
        arq.write('/* gerado por blender/ruinas.py - nao editar a mao */\nwindow.RUINAS={' + ',\n'.join(partes) + '};\n')
    print(resumo)

grava()

import sys
if '--foto' in sys.argv:
    cena = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.lens = 45; co = bpy.data.objects.new('c', cam); cena.collection.objects.link(co); cena.camera = co
    cena.render.engine = 'BLENDER_WORKBENCH'
    sh = cena.display.shading; sh.light = 'STUDIO'; sh.show_cavity = True; sh.show_shadows = True; sh.color_type = 'SINGLE'; sh.single_color = (.55, .5, .46)
    cena.render.resolution_x, cena.render.resolution_y = 1600, 800
    def foto(alvo, de, arq):
        co.location = Vector(alvo)+Vector(de); co.rotation_euler = (-Vector(de)).to_track_quat('-Z', 'Y').to_euler()
        cena.render.filepath = arq; bpy.ops.render.render(write_still=True)
    pasta = sys.argv[sys.argv.index('--foto')+1]
    col = bpy.data.collections['Ruinas']
    for i, o in enumerate(list(col.objects)):
        if i >= 6: o.hide_render = True
    foto((25, 0, 3), (-22, -62, 30), pasta+'/comuns.png')
    for i, o in enumerate(list(col.objects)): o.hide_render = i < 6
    foto((55, 45, 4), (-30, -150, 75), pasta+'/marcos.png')
