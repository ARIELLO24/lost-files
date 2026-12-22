# Perfil de Lívia: pôr do sol no mar, foto de viagem.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

s = limpar('AgX - Punchy')
s.view_settings.exposure = -1.2
w = s.world
w.use_nodes = True
ceu = w.node_tree.nodes.new('ShaderNodeTexSky')
tipos = [i.identifier for i in ceu.bl_rna.properties['sky_type'].enum_items]
ceu.sky_type = next(t for t in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if t in tipos)
ceu.sun_elevation = math.radians(3.2)
ceu.sun_rotation = math.radians(0)
for nome, valor in (('air_density', 1.6), ('dust_density', 3.5), ('sun_size', math.radians(0.9)), ('sun_intensity', 0.25)):
    if hasattr(ceu, nome):
        setattr(ceu, nome, valor)
bg = no(w, 'BACKGROUND')
w.node_tree.links.new(ceu.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.3

bpy.ops.mesh.primitive_plane_add(size=1)
mar = bpy.context.object
oc = mar.modifiers.new('ondas', 'OCEAN')
oc.size = 2.0
oc.spatial_size = 120
oc.resolution = 14
oc.wave_scale = 1.6
oc.choppiness = 1.4
oc.wind_velocity = 9
oc.repeat_x = oc.repeat_y = 12
mar.location = (-700, -700, 0)
agua = material('agua', (0.01, 0.02, 0.03), 0.04, IOR=1.33)
dar(mar, agua)
for p in mar.data.polygons:
    p.use_smooth = True

# Sol na frente da câmera: a azimute do céu (0) aponta para +Y.
cam = camera((0, -40, 1.7), (0, 400, 6), lente=60)
direcao = (math.sin(ceu.sun_rotation), math.cos(ceu.sun_rotation))
olhar(cam, (400 * direcao[0], 400 * direcao[1], 14))
s.camera.data.clip_end = 20000
renderizar()
