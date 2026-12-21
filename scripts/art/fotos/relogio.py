# Foto "parede_nova.jpg": relógio de parede às 9h10, acima da plaqueta "acertado por rádio".
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

limpar()
fundo((0.78, 0.80, 0.84), 0.15)

parede = material('tinta', (0.80, 0.78, 0.72), 0.88)
relevo(parede, escala=260, forca=0.08, detalhe=6, distancia=0.004, variar_cor=0.04)
bpy.ops.mesh.primitive_plane_add(size=4, location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
dar(bpy.context.object, parede)

# Rodapé e tomada, fora de foco, só para dar escala ao cômodo.
rodape = material('rodape', (0.86, 0.85, 0.82), 0.4)
caixa('rodape', (0, -0.008, -0.86), (4, 0.016, 0.1), rodape, 0.002)
tomada = material('tomada', (0.9, 0.9, 0.88), 0.35)
caixa('tomada', (-0.55, -0.005, -0.55), (0.07, 0.01, 0.11), tomada, 0.004)

CZ = 0.2
aro = material('aro', (0.02, 0.021, 0.024), 0.22)
relevo(aro, escala=900, forca=0.04, distancia=0.001)
cilindro('corpo', (0, -0.017, CZ), 0.156, 0.034, aro, 0.006, rot=(math.radians(90), 0, 0))
bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.156, depth=0.018, location=(0, -0.042, CZ), rotation=(math.radians(90), 0, 0), end_fill_type='NOTHING')
tubo = bpy.context.object
tubo.modifiers.new('espessura', 'SOLIDIFY').thickness = 0.006
dar(suave(tubo), aro)
bpy.ops.mesh.primitive_torus_add(major_radius=0.147, minor_radius=0.009, location=(0, -0.05, CZ), rotation=(math.radians(90), 0, 0), major_segments=128, minor_segments=24)
dar(suave(bpy.context.object), aro)

mostrador = material('mostrador', (0.92, 0.91, 0.87), 0.55)
relevo(mostrador, escala=500, forca=0.02, distancia=0.001)
cilindro('mostrador', (0, -0.035, CZ), 0.151, 0.002, mostrador, rot=(math.radians(90), 0, 0))

tinta = material('impresso', (0.02, 0.02, 0.025), 0.6)
FACE = -0.0362
for n in range(1, 13):
    a = math.radians(n * 30)
    texto(f'n{n}', str(n), (0.101 * math.sin(a), FACE, CZ + 0.101 * math.cos(a) - 0.001), 0.026, tinta, rot=(math.radians(90), 0, 0), espessura=0.0002)
for i in range(60):
    a = math.radians(i * 6)
    grande = i % 5 == 0
    r = 0.129 if grande else 0.131
    caixa(f't{i}', (r * math.sin(a), FACE, CZ + r * math.cos(a)), (0.0026 if grande else 0.0011, 0.0004, 0.011 if grande else 0.006), tinta, rot=(0, a, 0))
texto('marca', 'QUARTZO', (0, FACE, CZ + 0.052), 0.0085, tinta, rot=(math.radians(90), 0, 0), espessura=0.0001)

ponteiro = material('ponteiro', (0.015, 0.015, 0.02), 0.35)


def mao(nome, graus, comprimento, largura, rabo, y, m):
    a = math.radians(graus)
    meio = (comprimento - rabo) / 2
    caixa(nome, (meio * math.sin(a), y, CZ + meio * math.cos(a)), (largura, 0.0012, comprimento + rabo), m, 0.0004, rot=(0, a, 0))


mao('horas', 9 * 30 + 10 * 0.5, 0.074, 0.0075, 0.016, -0.0385, ponteiro)
mao('minutos', 10 * 6, 0.112, 0.005, 0.02, -0.0402, ponteiro)
segundos = material('segundos', (0.55, 0.05, 0.03), 0.4)
mao('segundos', 33 * 6, 0.122, 0.0013, 0.032, -0.0418, segundos)
cilindro('eixo', (0, -0.042, CZ), 0.0055, 0.004, segundos, 0.001, rot=(math.radians(90), 0, 0), lados=32)

vidro = material('vidro', (1, 1, 1), 0.02, Transmission_Weight=1.0, IOR=1.5)
cilindro('vidro', (0, -0.0505, CZ), 0.145, 0.0015, vidro, rot=(math.radians(90), 0, 0))

# A plaqueta, parafusada na parede logo abaixo.
placa = material('placa', (0.72, 0.58, 0.32), 0.3, metal=1.0)
relevo(placa, escala=1200, forca=0.05, distancia=0.0005, rug=(0.22, 0.38))
PZ = CZ - 0.22
caixa('placa', (0, -0.002, PZ), (0.19, 0.004, 0.044), placa, 0.0012)
gravado = material('gravado', (0.012, 0.01, 0.008), 0.8)
texto('aviso', 'acertado por rádio', (0, -0.00415, PZ - 0.001), 0.0185, gravado, rot=(math.radians(90), 0, 0), espessura=0.00005)
for x in (-0.086, 0.086):
    cilindro('parafuso', (x, -0.0045, PZ), 0.0028, 0.0015, placa, 0.0006, rot=(math.radians(90), 0, 0), lados=24)

# Luz de janela à esquerda, um pouco quente, e o rebote da sala.
luz('AREA', (-1.9, -0.75, 0.75), 330, (1.0, 0.92, 0.82), alvo=(0, 0, 0.1), tamanho=0.9)
luz('AREA', (1.2, -1.6, -0.2), 25, (0.85, 0.9, 1.0), alvo=(0, 0, 0.1), tamanho=2.0, nome='rebote')

cam = camera((0.2, -1.32, 0.17), (0.0, 0, 0.105), lente=55, foco=1.33, f=2.8)
cam.rotation_euler.rotate_axis('Z', math.radians(-1.3))
renderizar()
