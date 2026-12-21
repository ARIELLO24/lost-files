# Foto "posto_antigo_2022.jpg": abrigo de tábuas no alto do morro, painel solar no telhado,
# mastro com anemômetro ao lado e a porta fechada.
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

GRAMA = float(os.environ.get('PELO', '1'))
random.seed(7)
s = limpar()
s.view_settings.exposure = -0.7

# Céu calculado e o sol da tarde.
w = s.world
w.use_nodes = True
ceu = w.node_tree.nodes.new('ShaderNodeTexSky')
tipos = [i.identifier for i in ceu.bl_rna.properties['sky_type'].enum_items]
ceu.sky_type = next(t for t in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if t in tipos)
ceu.sun_elevation = math.radians(24)
ceu.sun_rotation = math.radians(205)
for nome, valor in (('air_density', 1.4), ('dust_density', 3.0), ('ozone_density', 1.0), ('sun_disc', False)):
    if hasattr(ceu, nome):
        setattr(ceu, nome, valor)
bg = no(w, 'BACKGROUND')
w.node_tree.links.new(ceu.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.12
sol = luz('SUN', (0, 0, 10), 4.5, (1.0, 0.86, 0.7), tamanho=1.2, nome='sol')
sol.location = (8, -6, 7)
olhar(sol, (0, 0, 2))


def morro(x, y):
    h = 2.2 * math.exp(-(x * x + y * y * 1.3) / 160.0)
    h += 0.25 * math.sin(x * 0.35 + 1.0) * math.cos(y * 0.28)
    h += 0.06 * math.sin(x * 1.7) * math.sin(y * 1.3 + 0.4)
    return h - 0.012 * max(0, -y) ** 1.6 * 0.4


def grade(nome, x0, x1, y0, y1, n, altura, m):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=n, y_subdivisions=n, size=1)
    o = bpy.context.object
    o.name = nome
    for v in o.data.vertices:
        x = x0 + (v.co.x + 0.5) * (x1 - x0)
        y = y0 + (v.co.y + 0.5) * (y1 - y0)
        v.co = (x, y, altura(x, y))
    for p in o.data.polygons:
        p.use_smooth = True
    dar(o, m)
    return o


def chao(nome, cor, longe, escala=1.5):
    m = material(nome, cor, 0.95)
    t = m.node_tree
    b = no(m, 'BSDF_PRINCIPLED')
    ruido = relevo(m, escala=escala, forca=0.3, distancia=0.05, variar_cor=0.5)
    # Neblina de distância: quanto mais longe, mais perto da cor do ar.
    cam = t.nodes.new('ShaderNodeCameraData')
    faixa = t.nodes.new('ShaderNodeMapRange')
    faixa.inputs['From Min'].default_value = 25
    faixa.inputs['From Max'].default_value = longe
    t.links.new(cam.outputs['View Distance'], faixa.inputs['Value'])
    mix = t.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    t.links.new(faixa.outputs['Result'], mix.inputs[0])
    t.links.new(b.inputs['Base Color'].links[0].from_socket, mix.inputs[6])
    mix.inputs[7].default_value = (0.42, 0.48, 0.56, 1)
    faixa.inputs['To Max'].default_value = 0.5
    t.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m


relva = chao('relva', (0.12, 0.17, 0.05), 900)
grade('morro', -60, 60, -60, 60, 220, morro, relva)
# Serras ao longe, cada vez mais azuladas.
for i, (dist, alt, fase) in enumerate(((140, 28, 0.3), (260, 60, 1.7), (420, 110, 2.9))):
    serra = chao(f'serra{i}', (0.16, 0.22, 0.10), 380 + i * 60, escala=0.012)
    grade(f'serra{i}', -900, 900, dist, dist + 260, 260,
          lambda x, y, a=alt, f=fase, d=dist: a * (0.5 + 0.3 * math.sin(x * 0.006 + f) + 0.2 * math.sin(x * 0.017 + f * 2)) * min(1, (y - d) / 60) - 6,
          serra)

# Capim perto da câmera.
capim = material('capim', (0.20, 0.25, 0.07), 0.6)
relevo(capim, escala=40, forca=0.0, variar_cor=0.45)
perto = grade('perto', -9, 9, -12, 4, 160, lambda x, y: morro(x, y) + 0.01, relva)
pelo(perto, capim, 2600 * GRAMA, 0.16, ergue=1.0, giro=0.0, direcao=(0.15, 0.1, 0.4), raio=0.0016)

# O abrigo.
Z0 = morro(0, 0) - 0.05
madeira = material('tabua', (0.30, 0.235, 0.165), 0.8)
relevo(madeira, escala=14, forca=0.35, detalhe=10, distancia=0.01, variar_cor=0.3)
# Veio da madeira: o ruído esticado ao longo da tábua.
veio = next(n for n in madeira.node_tree.nodes if n.type == 'TEX_NOISE')
esticar = madeira.node_tree.nodes.new('ShaderNodeMapping')
esticar.inputs['Scale'].default_value = (1.0, 1.0, 0.06)
coord_tabua = next(n for n in madeira.node_tree.nodes if n.type == 'TEX_COORD')
madeira.node_tree.links.new(coord_tabua.outputs['Object'], esticar.inputs['Vector'])
madeira.node_tree.links.new(esticar.outputs['Vector'], veio.inputs['Vector'])
veio.inputs['Scale'].default_value = 22
LARG, FUND, FRENTE = 2.8, 2.2, 2.1
FUNDO = FRENTE + FUND * math.tan(math.radians(25))
caixa('base', (0, 0, Z0 - 0.1), (LARG + 0.25, FUND + 0.25, 0.4), material('concreto', (0.45, 0.44, 0.41), 0.9), 0.02)


def tabuas(nome, x0, x1, y, alturas, horizontal=False):
    n = int((x1 - x0) / 0.15)
    for i in range(n):
        x = x0 + (i + 0.5) * (x1 - x0) / n
        u = (x - x0) / (x1 - x0)
        alto = alturas[0] + (alturas[1] - alturas[0]) * u
        tom = 0.82 + random.random() * 0.36
        m = madeira.copy()
        b = no(m, 'BSDF_PRINCIPLED')
        mix = b.inputs['Base Color'].links[0].from_node
        for k in (6, 7):
            mix.inputs[k].default_value = tuple(c * tom for c in mix.inputs[k].default_value[:3]) + (1,)
        yield x, alto, m, (x1 - x0) / n - 0.008


for x, alto, m, w_ in tabuas('frente', -LARG / 2, LARG / 2, -FUND / 2, (FRENTE, FRENTE)):
    caixa('tabua', (x, -FUND / 2, Z0 + 0.1 + alto / 2), (w_, 0.03, alto), m, 0.004)
for y, alto, m, w_ in tabuas('lado', -FUND / 2, FUND / 2, 0, (FRENTE, FUNDO)):
    for lado in (-1, 1):
        caixa('tabua', (lado * LARG / 2, y, Z0 + 0.1 + alto / 2), (0.03, w_, alto), m, 0.004)
caixa('fundo', (0, FUND / 2, Z0 + 0.1 + FUNDO / 2), (LARG, 0.03, FUNDO), madeira)

# Porta fechada, com travessa em Z, maçaneta e cadeado.
porta = madeira.copy()
caixa('porta', (-0.35, -FUND / 2 - 0.03, Z0 + 0.1 + 0.95), (0.82, 0.03, 1.85), porta, 0.006)
for z in (0.35, 1.55):
    caixa('travessa', (-0.35, -FUND / 2 - 0.055, Z0 + 0.1 + z), (0.76, 0.025, 0.12), porta, 0.004)
caixa('diagonal', (-0.35, -FUND / 2 - 0.055, Z0 + 1.05), (0.1, 0.022, 1.3), porta, 0.004, rot=(0, math.radians(-29), 0))
ferro = material('ferro', (0.12, 0.11, 0.1), 0.55, metal=0.9)
relevo(ferro, escala=60, forca=0.3, distancia=0.002, variar_cor=0.4)
caixa('trinco', (0.0, -FUND / 2 - 0.07, Z0 + 1.1), (0.16, 0.012, 0.04), ferro, 0.003)
caixa('cadeado', (0.05, -FUND / 2 - 0.085, Z0 + 1.03), (0.05, 0.02, 0.06), material('latao', (0.65, 0.5, 0.25), 0.4, metal=1.0), 0.006)
for z in (0.3, 1.6):
    caixa('dobradica', (-0.72, -FUND / 2 - 0.05, Z0 + 0.1 + z), (0.2, 0.01, 0.035), ferro, 0.003)

# Telhado de uma água, caindo para a frente, de chapa ondulada.
chapa = material('zinco', (0.55, 0.56, 0.56), 0.4, metal=0.9)
t = chapa.node_tree
onda = t.nodes.new('ShaderNodeTexWave')
onda.inputs['Scale'].default_value = 1.4
onda.wave_profile = 'SIN'
coord = t.nodes.new('ShaderNodeTexCoord')
t.links.new(coord.outputs['Object'], onda.inputs['Vector'])
bump = t.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.6
t.links.new(onda.outputs['Fac'], bump.inputs['Height'])
t.links.new(bump.outputs['Normal'], no(chapa, 'BSDF_PRINCIPLED').inputs['Normal'])
relevo_ferrugem = t.nodes.new('ShaderNodeTexNoise')
relevo_ferrugem.inputs['Scale'].default_value = 3.0
rampa = t.nodes.new('ShaderNodeValToRGB')
rampa.color_ramp.elements[0].position = 0.55
rampa.color_ramp.elements[0].color = (0.5, 0.5, 0.5, 1)
rampa.color_ramp.elements[1].color = (0.32, 0.2, 0.12, 1)
t.links.new(relevo_ferrugem.outputs['Fac'], rampa.inputs['Fac'])
t.links.new(rampa.outputs['Color'], no(chapa, 'BSDF_PRINCIPLED').inputs['Base Color'])
incl = math.atan((FUNDO - FRENTE) / FUND)
telhado = caixa('telhado', (0, 0, Z0 + 0.1 + (FRENTE + FUNDO) / 2 + 0.04), (LARG + 0.35, FUND / math.cos(incl) + 0.4, 0.02), chapa, rot=(incl, 0, 0))

# Painel solar sobre o telhado.
painel = bpy.data.materials.new('celulas')
painel.use_nodes = True
pt = painel.node_tree
pb = no(painel, 'BSDF_PRINCIPLED')
pb.inputs['Roughness'].default_value = 0.12
tijolo = pt.nodes.new('ShaderNodeTexBrick')
tijolo.offset = 0.0
tijolo.inputs['Color1'].default_value = (0.02, 0.035, 0.09, 1)
tijolo.inputs['Color2'].default_value = (0.03, 0.05, 0.12, 1)
tijolo.inputs['Mortar'].default_value = (0.6, 0.62, 0.65, 1)
tijolo.inputs['Scale'].default_value = 1.0
tijolo.inputs['Mortar Size'].default_value = 0.004
tijolo.inputs['Brick Width'].default_value = 0.155
tijolo.inputs['Row Height'].default_value = 0.155
tc = pt.nodes.new('ShaderNodeTexCoord')
pt.links.new(tc.outputs['Object'], tijolo.inputs['Vector'])
pt.links.new(tijolo.outputs['Color'], pb.inputs['Base Color'])
aluminio = material('aluminio', (0.7, 0.71, 0.72), 0.3, metal=1.0)
ctr = (0.35, -0.1, Z0 + 0.1 + (FRENTE + FUNDO) / 2 - 0.1 * math.tan(incl) + 0.1)
caixa('moldura_painel', ctr, (1.02, 1.6, 0.035), aluminio, 0.004, rot=(incl, 0, 0))
caixa('celulas', (ctr[0], ctr[1] - 0.004 * math.sin(incl), ctr[2] + 0.004 * math.cos(incl)), (0.98, 1.56, 0.035), painel, rot=(incl, 0, 0))

# O mastro com anemômetro de conchas e cata-vento.
MX, MY = 2.4, 0.5
MZ = morro(MX, MY)
ALTO = 5.2
galv = material('galvanizado', (0.6, 0.6, 0.58), 0.35, metal=1.0)
relevo(galv, escala=30, forca=0.05, distancia=0.002, variar_cor=0.15)
cilindro('mastro', (MX, MY, MZ + ALTO / 2), 0.035, ALTO, galv, lados=32)
topo = MZ + ALTO
cilindro('cubo', (MX, MY, topo + 0.06), 0.03, 0.08, galv, 0.004, lados=32)
plastico = material('conchas', (0.85, 0.85, 0.82), 0.4)
for k in range(3):
    a = math.radians(30 + k * 120)
    bx, by = MX + 0.16 * math.cos(a), MY + 0.16 * math.sin(a)
    caixa('braco', ((MX + bx) / 2, (MY + by) / 2, topo + 0.08), (0.32, 0.008, 0.008), galv, rot=(0, 0, a))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.05, location=(bx, by, topo + 0.08), segments=24, ring_count=12)
    conc = bpy.context.object
    conc.scale = (1, 0.55, 1)
    conc.rotation_euler = (0, 0, a + math.radians(90))
    dar(suave(conc), plastico)
caixa('travessa_mastro', (MX, MY, topo - 0.35), (0.9, 0.025, 0.025), galv)
cilindro('cata_eixo', (MX + 0.42, MY, topo - 0.22), 0.012, 0.25, galv, lados=16)
caixa('cata_vento', (MX + 0.42, MY + 0.12, topo - 0.12), (0.008, 0.28, 0.12), galv)
caixa('caixa_sensor', (MX, MY - 0.05, MZ + 1.3), (0.22, 0.12, 0.3), material('caixa', (0.78, 0.78, 0.74), 0.5), 0.01)
# Estais do mastro.
cabo = material('cabo', (0.25, 0.25, 0.25), 0.4, metal=0.8)
for k in range(3):
    a = math.radians(70 + k * 120)
    ax, ay = MX + 2.6 * math.cos(a), MY + 2.6 * math.sin(a)
    az = morro(ax, ay)
    ini, fim = (ax, ay, az), (MX, MY, topo - 0.6)
    d = [fim[i] - ini[i] for i in range(3)]
    L = math.sqrt(sum(c * c for c in d))
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.004, depth=L, location=[(ini[i] + fim[i]) / 2 for i in range(3)])
    o = bpy.context.object
    from mathutils import Vector
    o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
    dar(o, cabo)

cam = camera((-2.8, -9.6, morro(-2.8, -9.6) + 1.6), (0.3, 0, Z0 + 1.7), lente=35, foco=10.0, f=5.6)
cam.rotation_euler.rotate_axis('Z', math.radians(0.7))
s.camera.data.clip_end = 3000
renderizar()
