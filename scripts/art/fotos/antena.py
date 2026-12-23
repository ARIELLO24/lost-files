# Foto "antena_nova.jpg": a antena direcional nova no mastro da estação, numa tarde de neblina,
# com as araucárias sumindo no branco ao fundo. Sem pista: é só a foto do dia da troca.
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

random.seed(11)
s = limpar()
s.view_settings.exposure = 0.2
s.cycles.volume_bounces = 1
fundo((0.8, 0.82, 0.85), 2.6)

# Neblina: um volume em volta de tudo. Quanto mais longe, mais branco.
neblina = bpy.data.materials.new('neblina')
neblina.use_nodes = True
t = neblina.node_tree
for n in list(t.nodes):
    if n.type != 'OUTPUT_MATERIAL':
        t.nodes.remove(n)
vol = t.nodes.new('ShaderNodeVolumePrincipled')
vol.inputs['Color'].default_value = (0.92, 0.93, 0.95, 1)
vol.inputs['Density'].default_value = float(os.environ.get('NEBLINA', '0.045'))
t.links.new(vol.outputs[0], no(neblina, 'OUTPUT_MATERIAL').inputs['Volume'])
caixa('ar', (0, 30, 6), (160, 160, 14), neblina)

luz('SUN', (0, 0, 20), 3.5, (1.0, 0.97, 0.92), alvo=(0, 0, 0), tamanho=12, nome='sol').location = (-6, -10, 20)

# Chão: capim baixo e molhado, subindo de leve para o fundo.
def relva_altura(x, y):
    return 0.02 * y + 0.25 * math.sin(x * 0.18) * math.cos(y * 0.12)


relva = material('relva', (0.09, 0.13, 0.05), 0.75)
relevo(relva, escala=2.0, forca=0.4, distancia=0.05, variar_cor=0.5, rug=(0.5, 0.9))
bpy.ops.mesh.primitive_grid_add(x_subdivisions=120, y_subdivisions=120, size=1)
chao = bpy.context.object
for v in chao.data.vertices:
    x, y = v.co.x * 160, (v.co.y + 0.5) * 140 - 10
    v.co = (x, y, relva_altura(x, y))
for p in chao.data.polygons:
    p.use_smooth = True
dar(chao, relva)

# Araucárias: tronco reto e a copa em andares que sobem nas pontas, como um candelabro.
casca = material('casca', (0.12, 0.09, 0.07), 0.9)
folha = material('folha', (0.04, 0.07, 0.035), 0.8)
relevo(folha, escala=6, forca=0.6, distancia=0.2, variar_cor=0.4)


def araucaria(x, y, alto, raio):
    z0 = relva_altura(x, y)
    cilindro('tronco', (x, y, z0 + alto / 2), alto * 0.012, alto, casca, lados=12)
    for k in range(5):
        h = z0 + alto * (0.72 + k * 0.065)
        r = raio * (1.0 - k * 0.17)
        for g in range(7):
            a = math.radians(g * 360 / 7 + random.uniform(-15, 15) + k * 25)
            bx, by = x + r * 0.5 * math.cos(a), y + r * 0.5 * math.sin(a)
            galho = caixa('galho', (bx, by, h), (r, alto * 0.006, alto * 0.006), casca, rot=(0, math.radians(-8), a))
            # Ponta do galho: um punhado de tufos irregulares, subindo um pouco, não um disco só.
            for _ in range(5):
                ox, oy = random.uniform(-0.22, 0.22) * r, random.uniform(-0.22, 0.22) * r
                px, py = x + r * 0.9 * math.cos(a) + ox, y + r * 0.9 * math.sin(a) + oy
                bpy.ops.mesh.primitive_ico_sphere_add(radius=1, subdivisions=2, location=(px, py, h + alto * random.uniform(0.02, 0.05)))
                tufo = bpy.context.object
                tufo.scale = (r * random.uniform(0.12, 0.2), r * random.uniform(0.12, 0.2), alto * random.uniform(0.012, 0.022))
                tufo.rotation_euler = (0, 0, random.uniform(0, 3.14))
                dar(suave(tufo), folha)


for x, y, alto, raio in ((-14, 20, 17, 4.5), (14, 30, 19, 5.0), (22, 38, 21, 5.5), (-30, 44, 20, 5.0), (3, 55, 22, 5.5), (-12, 30, 15, 4.0), (30, 24, 18, 4.6), (-24, 60, 23, 6.0)):
    araucaria(x, y, alto, raio)

# Cerca de mourões ao longe, sumindo na neblina.
mourao = material('mourao', (0.2, 0.16, 0.12), 0.9)
for i in range(9):
    x = -18 + i * 3.2
    y = 9 + i * 0.6
    cilindro('mourao', (x, y, relva_altura(x, y) + 0.6), 0.06, 1.2, mourao, lados=10)
    if i:
        px, py = x - 3.2, y - 0.6
        for z in (0.5, 1.0):
            d = math.hypot(3.2, 0.6)
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.006, depth=d, location=((x + px) / 2, (y + py) / 2, relva_altura(x, y) + z), rotation=(0, math.radians(90), math.atan2(0.6, 3.2)))
            dar(bpy.context.object, material('arame', (0.3, 0.3, 0.3), 0.5, metal=0.8))

# O mastro e a antena direcional: gancheira, um tubo com os elementos atravessados e o cabo descendo.
galv = material('galvanizado', (0.45, 0.46, 0.46), 0.42, metal=1.0)
relevo(galv, escala=60, forca=0.05, distancia=0.002, variar_cor=0.2)
MX, MY = 0.0, 2.0
Z = relva_altura(MX, MY)
ALTO = 4.2
cilindro('mastro', (MX, MY, Z + ALTO / 2), 0.03, ALTO, galv, lados=32)
caixa('abracadeira', (MX, MY, Z + ALTO - 0.25), (0.09, 0.09, 0.07), galv, 0.006)
GIRO = math.radians(28)
BOOM = 2.2
ux, uy = math.cos(GIRO), math.sin(GIRO)
bx, by, bz = MX + ux * 0.25, MY + uy * 0.25, Z + ALTO - 0.25
caixa('boom', (bx, by, bz), (BOOM, 0.022, 0.022), galv, 0.002, rot=(0, 0, GIRO))
for k in range(9):
    d = -BOOM / 2 + 0.08 + k * (BOOM - 0.16) / 8
    comp = 0.62 if k == 0 else (0.52 if k == 1 else 0.46 - k * 0.008)
    ex, ey = bx + ux * d, by + uy * d
    cilindro('elemento', (ex, ey, bz + 0.012), 0.005, comp, galv, lados=12, rot=(math.radians(90), 0, GIRO))
    caixa('isolador', (ex, ey, bz + 0.012), (0.035, 0.03, 0.02), material('isolador', (0.08, 0.08, 0.08), 0.5), 0.004, rot=(0, 0, GIRO))
caixa('caixa_dipolo', (bx - ux * 0.62, by - uy * 0.62, bz - 0.04), (0.08, 0.05, 0.06), material('caixa', (0.1, 0.1, 0.1), 0.4), 0.005, rot=(0, 0, GIRO))
# Cabo coaxial: preto, descendo em curva do dipolo até o mastro e preso com braçadeiras.
cabo = material('coaxial', (0.02, 0.02, 0.02), 0.35)
curva = bpy.data.curves.new('cabo', 'CURVE')
curva.dimensions = '3D'
curva.bevel_depth = 0.008
sp = curva.splines.new('BEZIER')
pts = [(bx - ux * 0.62, by - uy * 0.62, bz - 0.07), (MX + 0.06, MY - 0.03, bz - 0.4), (MX + 0.03, MY - 0.035, Z + 2.0), (MX + 0.03, MY - 0.035, Z + 0.1)]
sp.bezier_points.add(len(pts) - 1)
for p, c in zip(sp.bezier_points, pts):
    p.co = c
    p.handle_left_type = p.handle_right_type = 'AUTO'
o = bpy.data.objects.new('cabo', curva)
bpy.context.collection.objects.link(o)
curva.materials.append(cabo)
for z in (1.2, 2.4, 3.4):
    cilindro('fita', (MX, MY, Z + z), 0.04, 0.025, cabo, lados=24)
# Gotas: um brilho úmido no metal, de leve.
no(galv, 'BSDF_PRINCIPLED').inputs['Coat Weight'].default_value = 0.4

camera((-1.3, -1.2, 1.7), (0.45, 2.3, 3.75), lente=30, foco=3.6, f=5.6)
renderizar()
