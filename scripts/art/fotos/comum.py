# Peças comuns às fotos do caso, renderizadas no Blender em segundo plano.
# Tudo é modelado aqui mesmo: nenhuma malha, textura ou céu de terceiros.
import math
import sys

import bpy

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else 'foto.png'
SAMPLES = int(ARGS[1]) if len(ARGS) > 1 else 128
W, H = (int(ARGS[2]), int(ARGS[3])) if len(ARGS) > 3 else (1200, 800)


def limpar(visual='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.cycles.use_adaptive_sampling = True
    s.render.resolution_x, s.render.resolution_y = W, H
    s.render.resolution_percentage = 100
    s.render.image_settings.file_format = 'PNG'
    s.render.film_transparent = False
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = visual
    s.world = bpy.data.worlds.new('mundo')
    return s


def no(mat, tipo):
    return next(n for n in mat.node_tree.nodes if n.type == tipo)


def material(nome, cor, rugosidade=0.5, metal=0.0, **extra):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = no(m, 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rugosidade
    b.inputs['Metallic'].default_value = metal
    for k, v in extra.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m


def relevo(m, escala=40.0, forca=0.15, detalhe=8.0, distancia=0.02, variar_cor=0.0, rug=None):
    """Ruído no relevo (e, se pedido, na cor e na rugosidade) para tirar o ar de plástico."""
    t = m.node_tree
    b = no(m, 'BSDF_PRINCIPLED')
    coord = t.nodes.new('ShaderNodeTexCoord')
    ruido = t.nodes.new('ShaderNodeTexNoise')
    ruido.inputs['Scale'].default_value = escala
    ruido.inputs['Detail'].default_value = detalhe
    t.links.new(coord.outputs['Object'], ruido.inputs['Vector'])
    bump = t.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = forca
    bump.inputs['Distance'].default_value = distancia
    t.links.new(ruido.outputs['Fac'], bump.inputs['Height'])
    t.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    if variar_cor:
        base = tuple(b.inputs['Base Color'].default_value)
        mix = t.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.inputs[6].default_value = tuple(max(0, c * (1 - variar_cor)) for c in base[:3]) + (1,)
        mix.inputs[7].default_value = tuple(min(1, c * (1 + variar_cor * 0.5)) for c in base[:3]) + (1,)
        t.links.new(ruido.outputs['Fac'], mix.inputs[0])
        t.links.new(mix.outputs[2], b.inputs['Base Color'])
    if rug:
        r = t.nodes.new('ShaderNodeMapRange')
        r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = rug
        t.links.new(ruido.outputs['Fac'], r.inputs['Value'])
        t.links.new(r.outputs['Result'], b.inputs['Roughness'])
    return ruido


def suave(obj, chanfro=0.0, segmentos=3):
    for p in obj.data.polygons:
        p.use_smooth = True
    obj.data.set_sharp_from_angle(angle=math.radians(35))
    if chanfro:
        mod = obj.modifiers.new('chanfro', 'BEVEL')
        mod.width = chanfro
        mod.segments = segmentos
        mod.limit_method = 'ANGLE'
        mod.harden_normals = True
    return obj


def dar(obj, m):
    obj.data.materials.clear()
    obj.data.materials.append(m)
    return obj


def caixa(nome, centro, dims, m=None, chanfro=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=centro, rotation=rot)
    o = bpy.context.object
    o.name = nome
    o.scale = dims
    bpy.ops.object.transform_apply(scale=True)
    suave(o, chanfro)
    if m:
        dar(o, m)
    return o


def cilindro(nome, centro, raio, altura, m=None, chanfro=0.0, rot=(0, 0, 0), lados=96):
    bpy.ops.mesh.primitive_cylinder_add(vertices=lados, radius=raio, depth=altura, location=centro, rotation=rot)
    o = bpy.context.object
    o.name = nome
    suave(o, chanfro)
    if m:
        dar(o, m)
    return o


def texto(nome, corpo, centro, tamanho, m, rot=(0, 0, 0), espessura=0.0, alinhar='CENTER'):
    c = bpy.data.curves.new(nome, 'FONT')
    c.body = corpo
    c.size = tamanho
    c.align_x = alinhar
    c.align_y = 'CENTER'
    c.extrude = espessura
    o = bpy.data.objects.new(nome, c)
    bpy.context.collection.objects.link(o)
    o.location = centro
    o.rotation_euler = rot
    c.materials.append(m)
    return o


def camera(pos, alvo, lente=50.0, foco=None, f=4.0):
    cam = bpy.data.cameras.new('camera')
    cam.lens = lente
    o = bpy.data.objects.new('camera', cam)
    bpy.context.collection.objects.link(o)
    o.location = pos
    olhar(o, alvo)
    if foco is not None:
        cam.dof.use_dof = True
        cam.dof.focus_distance = foco
        cam.dof.aperture_fstop = f
    bpy.context.scene.camera = o
    return o


def olhar(o, alvo):
    from mathutils import Vector
    d = Vector(alvo) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def luz(tipo, pos, energia, cor=(1, 1, 1), alvo=None, tamanho=1.0, nome='luz'):
    l = bpy.data.lights.new(nome, tipo)
    l.energy = energia
    l.color = cor
    if tipo == 'AREA':
        l.size = tamanho
    elif tipo in ('POINT', 'SPOT'):
        l.shadow_soft_size = tamanho
    elif tipo == 'SUN':
        l.angle = math.radians(tamanho)
    o = bpy.data.objects.new(nome, l)
    bpy.context.collection.objects.link(o)
    o.location = pos
    if alvo:
        olhar(o, alvo)
    return o


def fundo(cor, forca=1.0):
    w = bpy.context.scene.world
    w.use_nodes = True
    bg = no(w, 'BACKGROUND')
    bg.inputs['Color'].default_value = (*cor, 1)
    bg.inputs['Strength'].default_value = forca


def renderizar():
    s = bpy.context.scene
    s.render.filepath = OUT
    bpy.ops.render.render(write_still=True)
    print('salvo', OUT)


def pelo_material(nome, raiz, ponta, rugosidade=0.45, listras=None):
    """Pelo com a raiz mais escura que a ponta, como o pelo cinza de gato de verdade."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    t = m.node_tree
    for n in list(t.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            t.nodes.remove(n)
    saida = no(m, 'OUTPUT_MATERIAL')
    cabelo = t.nodes.new('ShaderNodeBsdfHairPrincipled')
    cabelo.parametrization = 'COLOR'
    cabelo.inputs['Roughness'].default_value = rugosidade
    cabelo.inputs['Radial Roughness'].default_value = 0.6
    info = t.nodes.new('ShaderNodeHairInfo')
    mix = t.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value = (*raiz, 1)
    mix.inputs[7].default_value = (*ponta, 1)
    curva = t.nodes.new('ShaderNodeMath')
    curva.operation = 'POWER'
    curva.inputs[1].default_value = 1.6
    t.links.new(info.outputs['Intercept'], curva.inputs[0])
    soma = t.nodes.new('ShaderNodeMath')
    soma.operation = 'MULTIPLY_ADD'
    soma.inputs[1].default_value = 0.35
    t.links.new(info.outputs['Random'], soma.inputs[0])
    t.links.new(curva.outputs[0], soma.inputs[2])
    t.links.new(soma.outputs[0], mix.inputs[0])
    cor = mix.outputs[2]
    if listras:
        # Listras de gato tigrado cinza: faixas pelo ângulo em volta do centro do gato, tortas pelo ruído.
        geo = t.nodes.new('ShaderNodeNewGeometry')
        rel = t.nodes.new('ShaderNodeVectorMath')
        rel.operation = 'SUBTRACT'
        rel.inputs[1].default_value = listras
        t.links.new(geo.outputs['Position'], rel.inputs[0])
        sep = t.nodes.new('ShaderNodeSeparateXYZ')
        t.links.new(rel.outputs[0], sep.inputs[0])
        ang = t.nodes.new('ShaderNodeMath')
        ang.operation = 'ARCTAN2'
        t.links.new(sep.outputs['Y'], ang.inputs[0])
        t.links.new(sep.outputs['X'], ang.inputs[1])
        ruido = t.nodes.new('ShaderNodeTexNoise')
        ruido.inputs['Scale'].default_value = 18.0
        t.links.new(geo.outputs['Position'], ruido.inputs['Vector'])
        torto = t.nodes.new('ShaderNodeMath')
        torto.operation = 'MULTIPLY_ADD'
        torto.inputs[1].default_value = 14.0
        t.links.new(ang.outputs[0], torto.inputs[0])
        t.links.new(ruido.outputs['Fac'], torto.inputs[2])
        seno = t.nodes.new('ShaderNodeMath')
        seno.operation = 'SINE'
        t.links.new(torto.outputs[0], seno.inputs[0])
        faixa = t.nodes.new('ShaderNodeMapRange')
        faixa.inputs['From Min'].default_value = 0.2
        faixa.inputs['From Max'].default_value = 0.9
        faixa.inputs['To Min'].default_value = 1.0
        faixa.inputs['To Max'].default_value = 0.55
        t.links.new(seno.outputs[0], faixa.inputs['Value'])
        escuro = t.nodes.new('ShaderNodeMix')
        escuro.data_type = 'RGBA'
        escuro.blend_type = 'MULTIPLY'
        escuro.inputs[0].default_value = 1.0
        t.links.new(cor, escuro.inputs[6])
        junta = t.nodes.new('ShaderNodeCombineXYZ')
        for k in 'XYZ':
            t.links.new(faixa.outputs['Result'], junta.inputs[k])
        t.links.new(junta.outputs[0], escuro.inputs[7])
        cor = escuro.outputs[2]
    t.links.new(cor, cabelo.inputs['Color'])
    t.links.new(cabelo.outputs[0], saida.inputs['Surface'])
    return m


def pelo(obj, m, densidade, comprimento, ergue=0.45, centro=(0, 0, 0), giro=1.0, direcao=(0, 0, 0), raio=0.00035):
    """Fios curtos plantados na malha: deitados ao longo do corpo (giro em volta de `centro`) e um pouco erguidos."""
    g = bpy.data.node_groups.new('pelo_' + obj.name, 'GeometryNodeTree')
    g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    N, L = g.nodes, g.links
    sai = N.new('NodeGroupOutput')
    # O Cycles só desenha fios num objeto de cabelo: a malha entra pelo Object Info.
    info = N.new('GeometryNodeObjectInfo')
    info.transform_space = 'RELATIVE'
    info.inputs['Object'].default_value = obj
    dist = N.new('GeometryNodeDistributePointsOnFaces')
    dist.inputs['Density'].default_value = densidade
    L.new(info.outputs['Geometry'], dist.inputs['Mesh'])
    linha = N.new('GeometryNodeCurvePrimitiveLine')
    linha.inputs['End'].default_value = (0, 0, 1)
    pos = N.new('GeometryNodeInputPosition')
    rel = N.new('ShaderNodeVectorMath')
    rel.operation = 'SUBTRACT'
    rel.inputs[1].default_value = centro
    L.new(pos.outputs[0], rel.inputs[0])
    vol = N.new('ShaderNodeVectorMath')
    vol.operation = 'CROSS_PRODUCT'
    vol.inputs[0].default_value = (0, 0, 1)
    L.new(rel.outputs[0], vol.inputs[1])
    unit = N.new('ShaderNodeVectorMath')
    unit.operation = 'NORMALIZE'
    L.new(vol.outputs[0], unit.inputs[0])
    esc = N.new('ShaderNodeVectorMath')
    esc.operation = 'SCALE'
    esc.inputs['Scale'].default_value = giro
    L.new(unit.outputs[0], esc.inputs[0])
    mais = N.new('ShaderNodeVectorMath')
    mais.operation = 'ADD'
    mais.inputs[1].default_value = direcao
    L.new(esc.outputs[0], mais.inputs[0])
    normal = N.new('ShaderNodeVectorMath')
    normal.operation = 'SCALE'
    normal.inputs['Scale'].default_value = ergue
    L.new(dist.outputs['Normal'], normal.inputs[0])
    junta = N.new('ShaderNodeVectorMath')
    junta.operation = 'ADD'
    L.new(mais.outputs[0], junta.inputs[0])
    L.new(normal.outputs[0], junta.inputs[1])
    # Um pouco de desordem em cada fio.
    acaso = N.new('FunctionNodeRandomValue')
    acaso.data_type = 'FLOAT_VECTOR'
    acaso.inputs['Min'].default_value = (-0.35, -0.35, -0.35)
    acaso.inputs['Max'].default_value = (0.35, 0.35, 0.35)
    bag = N.new('ShaderNodeVectorMath')
    bag.operation = 'ADD'
    L.new(junta.outputs[0], bag.inputs[0])
    L.new(acaso.outputs['Value'], bag.inputs[1])
    alinha = N.new('FunctionNodeAlignRotationToVector')
    alinha.axis = 'Z'
    L.new(bag.outputs[0], alinha.inputs['Vector'])
    tam = N.new('FunctionNodeRandomValue')
    tam.data_type = 'FLOAT'
    flt = [s for s in tam.inputs if s.type == 'VALUE' and s.name in ('Min', 'Max')]
    flt[0].default_value, flt[1].default_value = comprimento * 0.6, comprimento * 1.25
    inst = N.new('GeometryNodeInstanceOnPoints')
    L.new(dist.outputs['Points'], inst.inputs['Points'])
    L.new(linha.outputs[0], inst.inputs['Instance'])
    L.new(alinha.outputs['Rotation'], inst.inputs['Rotation'])
    L.new(next(s for s in tam.outputs if s.type == 'VALUE'), inst.inputs['Scale'])
    real = N.new('GeometryNodeRealizeInstances')
    L.new(inst.outputs[0], real.inputs[0])
    # Três pontos por fio, com a ponta caindo um pouco: fio reto parece pelúcia.
    amostra = N.new('GeometryNodeResampleCurve')
    amostra.inputs['Count'].default_value = 4
    L.new(real.outputs[0], amostra.inputs['Curve'])
    param = N.new('GeometryNodeSplineParameter')
    quad = N.new('ShaderNodeMath')
    quad.operation = 'MULTIPLY'
    L.new(param.outputs['Factor'], quad.inputs[0])
    L.new(param.outputs['Factor'], quad.inputs[1])
    cai = N.new('ShaderNodeVectorMath')
    cai.operation = 'SCALE'
    cai.inputs[0].default_value = (0, 0, -comprimento * 0.35)
    L.new(quad.outputs[0], cai.inputs['Scale'])
    desloca = N.new('GeometryNodeSetPosition')
    L.new(amostra.outputs[0], desloca.inputs['Geometry'])
    L.new(cai.outputs[0], desloca.inputs['Offset'])
    afina = N.new('ShaderNodeMapRange')
    afina.inputs['To Min'].default_value = raio
    afina.inputs['To Max'].default_value = raio * 0.15
    L.new(param.outputs['Factor'], afina.inputs['Value'])
    rad = N.new('GeometryNodeSetCurveRadius')
    L.new(desloca.outputs[0], rad.inputs['Curve'])
    L.new(afina.outputs['Result'], rad.inputs['Radius'])
    mat = N.new('GeometryNodeSetMaterial')
    mat.inputs['Material'].default_value = m
    L.new(rad.outputs[0], mat.inputs['Geometry'])
    L.new(mat.outputs[0], sai.inputs[0])
    fios = bpy.data.hair_curves.new('fios_' + obj.name)
    fios.materials.append(m)
    alvo = bpy.data.objects.new('fios_' + obj.name, fios)
    bpy.context.collection.objects.link(alvo)
    mod = alvo.modifiers.new('pelo', 'NODES')
    mod.node_group = g
    return mod


def metabola(nome, bolas, resolucao=0.004):
    """bolas: lista de (x, y, z, raio[, (sx, sy, sz)]). Vira malha no fim."""
    mb = bpy.data.metaballs.new(nome)
    mb.resolution = resolucao
    mb.render_resolution = resolucao
    mb.threshold = 0.6
    for b in bolas:
        e = mb.elements.new()
        e.co = b[:3]
        e.radius = b[3]
        if len(b) > 4:
            e.type = 'ELLIPSOID'
            e.size_x, e.size_y, e.size_z = b[4]
    o = bpy.data.objects.new(nome, mb)
    bpy.context.collection.objects.link(o)
    for x in bpy.context.view_layer.objects:
        x.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    for p in o.data.polygons:
        p.use_smooth = True
    return o
