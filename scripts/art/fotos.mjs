// Gera as "fotos" do caso: cada cena é modelada e renderizada pelo Blender (scripts/art/fotos/*.py)
// e depois ganha o acabamento de câmera (cor, vinheta e grão) aqui, no navegador do Playwright.
// Uso: node scripts/art/fotos.mjs [relogio gato posto perfil-helena …]   (BLENDER=caminho do blender.exe, AMOSTRAS=160)
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const blender = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
const amostras = process.env.AMOSTRAS ?? '160'
const out = 'src/assets/case'

// Cena, tamanho e acabamento de cada foto: o posto é de 2022 e já desbotou um pouco; as outras são de celular, em 2025.
// Os perfis são quadrados e pequenos (aparecem no máximo com 176 px), com menos vinheta porque viram círculo.
const celular = { quente: 0.04, saturacao: 0.95, desbota: 0.02, vinheta: 0.1, grao: 0.03 }
const fotos = {
  relogio: { cena: 'relogio', acabamento: { quente: 0.03, saturacao: 0.95, desbota: 0.015, vinheta: 0.22, grao: 0.035 } },
  gato: { cena: 'gato', acabamento: { quente: 0.05, saturacao: 0.95, desbota: 0.02, vinheta: 0.3, grao: 0.045 } },
  // O caderno usa a página desenhada (caderno-tinta.svg) como tinta sobre o papel modelado, para a letra continuar legível.
  caderno: { cena: 'caderno', tinta: 'scripts/art/fotos/caderno-tinta.svg', acabamento: { quente: 0.04, saturacao: 0.95, desbota: 0.02, vinheta: 0.26, grao: 0.04 } },
  // O mapa é a impressão de mapa-impresso.svg numa folha presa ao quadro de cortiça, de frente e com o norte para cima.
  mapa: { cena: 'mapa', tinta: 'scripts/art/fotos/mapa-impresso.svg', acabamento: { quente: 0.03, saturacao: 0.95, desbota: 0.02, vinheta: 0.22, grao: 0.035 } },
  // Fotos sem pista, só para a pasta Fotos parecer de alguém: a antena nova na neblina e a vista da janela.
  antena: { cena: 'antena', acabamento: { quente: 0.0, saturacao: 0.9, desbota: 0.03, vinheta: 0.2, grao: 0.04 } },
  janela: { cena: 'janela', acabamento: { quente: 0.05, saturacao: 0.95, desbota: 0.02, vinheta: 0.24, grao: 0.04 } },
  posto: { cena: 'posto', acabamento: { quente: 0.06, saturacao: 0.82, desbota: 0.05, vinheta: 0.28, grao: 0.05 } },
  'perfil-helena': { cena: 'gato', env: { PERTO: '1' }, tamanho: [400, 400], acabamento: celular },
  'perfil-marta': { cena: 'microfone', tamanho: [400, 400], acabamento: celular },
  'perfil-davi': { cena: 'capacete', tamanho: [400, 400], acabamento: celular },
  'perfil-otavio': { cena: 'anemometro', tamanho: [400, 400], acabamento: celular },
  'perfil-livia': { cena: 'mar', tamanho: [400, 400], acabamento: { ...celular, saturacao: 1.05 } },
}

const pedidas = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(fotos)
const temp = mkdtempSync(join(tmpdir(), 'lost-files-fotos-'))
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  for (const nome of pedidas) {
    const foto = fotos[nome]
    if (!foto) throw new Error(`Foto desconhecida: ${nome}`)
    const { cena, env = {}, tamanho = [1200, 800], acabamento, tinta } = foto
    const png = join(temp, `${nome}.png`)
    if (tinta) {
      // Textura de tinta em alta resolução e fundo transparente, desenhada num canvas pelo Chromium (fonte manuscrita do sistema).
      const svg = readFileSync(tinta, 'utf8')
      const b64 = await page.evaluate(async ({ svg, escala }) => {
        const img = new Image()
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.naturalWidth * escala
        c.height = img.naturalHeight * escala
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
        return c.toDataURL('image/png').split(',')[1]
      }, { svg, escala: 5 })
      env.TINTA = join(temp, `${nome}-tinta.png`)
      writeFileSync(env.TINTA, Buffer.from(b64, 'base64'))
    }
    console.log(`Renderizando ${nome}…`)
    execFileSync(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '--python', `scripts/art/fotos/${cena}.py`, '--', png, amostras, ...tamanho.map(String)], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env } })
    const src = `data:image/png;base64,${readFileSync(png).toString('base64')}`
    const data = await page.evaluate(async ({ src, a }) => {
      const img = new Image()
      img.src = src
      await img.decode()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const g = c.getContext('2d')
      g.drawImage(img, 0, 0)
      const d = g.getImageData(0, 0, c.width, c.height)
      const p = d.data
      let semente = 12345
      const acaso = () => { semente = (semente * 1103515245 + 12345) & 0x7fffffff; return semente / 0x7fffffff }
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          const i = (y * c.width + x) * 4
          let r = p[i] / 255, gg = p[i + 1] / 255, b = p[i + 2] / 255
          const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b
          r = l + (r - l) * a.saturacao; gg = l + (gg - l) * a.saturacao; b = l + (b - l) * a.saturacao
          r *= 1 + a.quente; b *= 1 - a.quente
          r = a.desbota + r * (1 - a.desbota * 1.5); gg = a.desbota + gg * (1 - a.desbota * 1.5); b = a.desbota * 1.2 + b * (1 - a.desbota * 1.5)
          const dx = x / c.width - 0.5, dy = y / c.height - 0.5
          const v = 1 - a.vinheta * Math.pow(dx * dx + dy * dy, 1.1) * 2.2
          // Grão de sensor: mais visível nos tons médios e escuros.
          const n = (acaso() + acaso() + acaso() - 1.5) * a.grao * (1.2 - l * 0.7)
          p[i] = Math.max(0, Math.min(255, (r * v + n) * 255))
          p[i + 1] = Math.max(0, Math.min(255, (gg * v + n) * 255))
          p[i + 2] = Math.max(0, Math.min(255, (b * v + n) * 255))
        }
      }
      g.putImageData(d, 0, 0)
      return c.toDataURL('image/webp', 0.8).split(',')[1]
    }, { src, a: acabamento })
    writeFileSync(`${out}/${nome}.webp`, Buffer.from(data, 'base64'))
    console.log(`  ${out}/${nome}.webp`)
  }
} finally {
  await browser.close()
  rmSync(temp, { recursive: true, force: true })
}
