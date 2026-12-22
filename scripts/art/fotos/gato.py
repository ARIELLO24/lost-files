# Foto "barometro.jpg" (Barômetro é o nome do gato): ele dorme enrolado em cima do receptor, com o sinal na tela ao lado.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

PELO = float(os.environ.get('PELO', '1'))  # 0.2 nos testes rápidos
limpar().view_settings.exposure = -0.6
fundo((0.55, 0.6, 0.68), 0.05)

# Mesa e parede.
madeira = material('madeira', (0.30, 0.19, 0.11), 0.55)
t = madeira.node_tree
onda = t.nodes.new('ShaderNodeTexWave')
onda.inputs['Scale'].default_value = 3.0
onda.inputs['Distortion'].default_value = 6.0
onda.inputs['Detail'].default_value = 4.0
rampa = t.nodes.new('ShaderNodeValToRGB')
rampa.color_ramp.elements[0].color = (0.17, 0.10, 0.055, 1)
rampa.color_ramp.elements[1].color = (0.36, 0.23, 0.13, 1)
t.links.new(onda.outputs['Fac'], rampa.inputs['Fac'])
t.links.new(rampa.outputs['Color'], no(madeira, 'BSDF_PRINCIPLED').inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0.6, 0))
dar(bpy.context.object, madeira)
parede = material('parede', (0.62, 0.64, 0.6), 0.9)
relevo(parede, escala=200, forca=0.06, distancia=0.004, variar_cor=0.05)
bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0.55, 1), rotation=(math.radians(90), 0, 0))
dar(bpy.context.object, parede)

# Caneca esquecida na mesa.
louca = material('louca', (0.55, 0.12, 0.08), 0.18)
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.042, depth=0.095, location=(-0.36, -0.2, 0.0475), end_fill_type='NOTHING')
caneca = bpy.context.object
caneca.modifiers.new('parede', 'SOLIDIFY').thickness = 0.004
dar(suave(caneca, 0.0015), louca)
cilindro('fundo_caneca', (-0.36, -0.2, 0.003), 0.042, 0.006, louca, 0.001)
cilindro('cafe', (-0.36, -0.2, 0.07), 0.039, 0.002, material('cafe', (0.03, 0.015, 0.008), 0.05))
bpy.ops.mesh.primitive_torus_add(major_radius=0.025, minor_radius=0.006, location=(-0.405, -0.2, 0.05), rotation=(math.radians(90), 0, 0))
dar(suave(bpy.context.object), louca)

# O receptor.
chapa = material('chapa', (0.06, 0.065, 0.07), 0.42)
relevo(chapa, escala=600, forca=0.05, distancia=0.001)
caixa('receptor', (0, 0, 0.078), (0.46, 0.34, 0.15), chapa, 0.004)
for x in (-0.2, 0.2):
    for y in (-0.14, 0.14):
        cilindro('pe', (x, y, 0.0015), 0.012, 0.003, material('borracha', (0.02, 0.02, 0.02), 0.8), 0.001, lados=24)
painel = material('painel', (0.50, 0.51, 0.52), 0.38, metal=0.85)
relevo(painel, escala=8, forca=0.03, distancia=0.0005, rug=(0.3, 0.42))
caixa('painel', (0, -0.172, 0.079), (0.468, 0.006, 0.156), painel, 0.0015)
F = -0.1755
for i in range(9):
    caixa('fenda', (0.231, -0.06 + i * 0.016, 0.1), (0.002, 0.006, 0.06), material('fenda', (0.0, 0.0, 0.0), 0.9), 0.0008)

# Tela com o sinal: fundo verde-escuro, grade fraca e o traço.
caixa('moldura', (-0.115, F - 0.001, 0.092), (0.17, 0.003, 0.1), material('moldura', (0.015, 0.015, 0.017), 0.5), 0.002)


def brilho(nome, cor, forca):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = no(m, 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Emission Color'].default_value = (*cor, 1)
    b.inputs['Emission Strength'].default_value = forca
    b.inputs['Roughness'].default_value = 0.15
    return m


SY = F - 0.0028
caixa('tela', (-0.115, SY + 0.0002, 0.092), (0.15, 0.001, 0.082), brilho('tela', (0.02, 0.09, 0.05), 1.0))
grade = brilho('grade', (0.08, 0.35, 0.18), 1.0)
for i in range(1, 6):
    caixa('gx', (-0.19 + i * 0.025, SY - 0.0002, 0.092), (0.0004, 0.0004, 0.08), grade)
for j in range(1, 4):
    caixa('gz', (-0.115, SY - 0.0002, 0.051 + j * 0.0205), (0.148, 0.0004, 0.0004), grade)
traco = bpy.data.curves.new('traco', 'CURVE')
traco.dimensions = '3D'
traco.bevel_depth = 0.0007
sp = traco.splines.new('POLY')
pts = []
for i in range(220):
    u = i / 219
    x = -0.187 + u * 0.144
    z = 0.075 + 0.0015 * math.sin(i * 1.7) + 0.0012 * math.sin(i * 0.53)
    for c, alt in ((0.2, 0.034), (0.43, 0.022), (0.62, 0.03), (0.83, 0.016)):  # quatro blocos
        if abs(u - c) < 0.05:
            z += alt * math.cos((u - c) / 0.05 * math.pi / 2) * (0.75 + 0.25 * math.sin(i * 2.3))
    pts.append((x, SY - 0.0006, z))
sp.points.add(len(pts) - 1)
for p, c in zip(sp.points, pts):
    p.co = (*c, 1)
o = bpy.data.objects.new('traco', traco)
bpy.context.collection.objects.link(o)
traco.materials.append(brilho('traco', (0.35, 1.0, 0.5), 6.0))

# Botões e etiquetas.
plastico = material('botao', (0.02, 0.02, 0.022), 0.35)
relevo(plastico, escala=900, forca=0.04, distancia=0.0005)
cilindro('sintonia', (0.13, F - 0.014, 0.08), 0.034, 0.028, plastico, 0.003, rot=(math.radians(90), 0, 0), lados=64)
cilindro('saia', (0.13, F - 0.002, 0.08), 0.04, 0.004, painel, 0.001, rot=(math.radians(90), 0, 0), lados=64)
for x, z in ((0.035, 0.125), (0.035, 0.045), (0.205, 0.135)):
    cilindro('botao', (x, F - 0.009, z), 0.014, 0.018, plastico, 0.002, rot=(math.radians(90), 0, 0), lados=48)
for i in range(4):
    caixa('tecla', (-0.17 + i * 0.03, F - 0.004, 0.024), (0.02, 0.008, 0.011), plastico, 0.0015)
led = brilho('led', (1.0, 0.25, 0.05), 8.0)
cilindro('led', (0.205, F - 0.002, 0.03), 0.003, 0.003, led, rot=(math.radians(90), 0, 0), lados=16)
serigrafia = material('serigrafia', (0.92, 0.92, 0.9), 0.5)
R = (math.radians(90), 0, 0)
for corpo, x, z in (('SINTONIA', 0.13, 0.133), ('GANHO', 0.035, 0.148), ('FILTRO', 0.035, 0.068), ('SINAL', -0.115, 0.148), ('RX-2', 0.205, 0.108)):
    texto('rotulo', corpo, (x, F - 0.0003, z), 0.0085, serigrafia, rot=R)

# O gato: corpo enrolado, cabeça e rabo em malhas separadas (assim cada um mantém o contorno).
C = (0.03, 0.03, 0.156)
corpo = []
for k in range(15):
    u = k / 14
    th = math.radians(300 + u * 290)
    r = 0.040 + 0.016 * math.sin(math.pi * u) ** 0.6 + 0.012 * max(0, u - 0.6) / 0.4
    corpo.append((C[0] + 0.078 * math.cos(th), C[1] + 0.078 * math.sin(th), C[2] + r * 0.7, r * 1.3, (1.0, 1.0, 0.8)))
gato = metabola('gato', corpo, 0.004)
h = math.radians(284)
RH = (math.cos(h), math.sin(h), 0)
T = (-math.sin(h), math.cos(h), 0)
cab = (C[0] + 0.082 * RH[0] - 0.012 * T[0], C[1] + 0.082 * RH[1] - 0.012 * T[1], C[2] + 0.066)
fo = (cab[0] - 0.042 * T[0] + 0.01 * RH[0], cab[1] - 0.042 * T[1] + 0.01 * RH[1], cab[2] - 0.022)
cabeca = metabola('cabeca', [(*cab, 0.07, (1.0, 1.0, 0.9)), (*fo, 0.036, (1.0, 0.95, 0.85))], 0.003)
rabo = []
for k in range(12):
    u = k / 11
    th = math.radians(232 + u * 105)
    rr = 0.138 + 0.008 * math.sin(math.pi * u)
    rabo.append((C[0] + rr * math.cos(th), C[1] + rr * math.sin(th), C[2] + 0.02 - 0.004 * u, 0.034 - 0.009 * u))
cauda = metabola('rabo', rabo, 0.003)
pele = material('pele', (0.05, 0.05, 0.055), 0.8)
for o in (gato, cabeca, cauda):
    dar(o, pele)
    lisa = o.modifiers.new('liso', 'SMOOTH')
    lisa.factor, lisa.iterations = 1.0, 20

def concha(nome, largura, altura, fundo, local, rot, m, espessura=0.0022):
    """Orelha de gato: triângulo de lados quase retos, ponta arredondada e côncavo para a frente (-Y local)."""
    nu, nv = 16, 12
    vs, fs = [], []
    for i in range(nu + 1):
        u = i / nu
        w = largura * (1 - u) ** 0.8 * (1 + 0.12 * math.sin(math.pi * u))
        for j in range(nv + 1):
            v = -1 + 2 * j / nv
            x = v * w
            z = altura * u * (1 - 0.1 * v * v * u)
            y = fundo * (1 - v * v) * (1 - 0.55 * u) + 0.25 * altura * u * u * 0.3
            vs.append((x, y, z))
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            fs.append((a, a + 1, a + nv + 2, a + nv + 1))
    me = bpy.data.meshes.new(nome)
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    o.location = local
    o.rotation_euler = rot
    for p in me.polygons:
        p.use_smooth = True
    o.modifiers.new('espessura', 'SOLIDIFY').thickness = espessura
    o.modifiers.new('liso', 'SUBSURF').levels = 1
    return dar(o, m)


orelha = material('orelha', (0.14, 0.14, 0.15), 0.7)
dentro = material('dentro_orelha', (0.42, 0.28, 0.26), 0.6, Subsurface_Weight=0.3)
pelo_orelha = pelo_material('pelo_orelha', (0.04, 0.04, 0.045), (0.27, 0.27, 0.28))
tufos = pelo_material('tufos', (0.25, 0.24, 0.23), (0.55, 0.53, 0.5))
for lado in (-1, 1):
    base = (cab[0] + RH[0] * 0.03 * lado + T[0] * 0.01, cab[1] + RH[1] * 0.03 * lado + T[1] * 0.01, cab[2] + 0.022)
    giro = (math.radians(-16), math.radians(22 * lado), h)
    fora = concha(f'orelha{lado}', 0.027, 0.037, 0.009, base, giro, orelha)
    pelo(fora, pelo_orelha, 3500000 * PELO, 0.006, ergue=0.4, direcao=(0, 0, 1.2), giro=0.0, raio=0.0002)
    # A parte de dentro, rosada, um pouco à frente, com tufos claros.
    from mathutils import Euler, Vector
    frente = Euler(giro).to_matrix() @ Vector((0, -0.0022, 0.004))
    miolo = concha(f'miolo{lado}', 0.018, 0.028, 0.007, tuple(Vector(base) + frente), giro, dentro, espessura=0.0008)
    pelo(miolo, tufos, 900000 * PELO, 0.01, ergue=0.9, direcao=(0, 0, 1.0), giro=0.0, raio=0.00015)

pelagem = pelo_material('pelo', (0.035, 0.035, 0.04), (0.24, 0.24, 0.25), listras=C)
pelo(gato, pelagem, 1100000 * PELO, 0.012, ergue=0.5, centro=C, giro=1.0, direcao=(0, 0, -0.15))
pelo(cauda, pelagem, 1100000 * PELO, 0.012, ergue=0.6, centro=C, giro=1.0, direcao=(0, 0, 0.1))
# Na cabeça o pelo corre do focinho para a nuca.
pelo(cabeca, pelagem, 1600000 * PELO, 0.007, ergue=0.45, centro=C, giro=0.0, direcao=(T[0], T[1], 0.5))

luz('AREA', (0.95, -0.55, 0.85), 60, (1.0, 0.93, 0.84), alvo=(0, 0, 0.15), tamanho=0.9)
luz('AREA', (-0.9, -0.9, 0.6), 8, (0.8, 0.88, 1.0), alvo=(0, 0, 0.15), tamanho=1.5, nome='rebote')

cam = camera((-0.3, -0.82, 0.46), (0.005, 0.0, 0.13), lente=42, foco=0.88, f=2.8)
cam.rotation_euler.rotate_axis('Z', math.radians(0.8))
if os.environ.get('PERTO'):
    # Perfil de Helena: o mesmo gato, de perto.
    cam = camera((-0.13, -0.42, 0.42), (0.035, 0.01, 0.185), lente=50, foco=0.46, f=2.4)
    bpy.context.scene.view_settings.exposure = -0.9
renderizar()
