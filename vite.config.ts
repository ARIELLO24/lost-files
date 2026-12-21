import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'"

export default defineConfig({
  // Caminhos relativos: o build funciona em qualquer subpasta de hospedagem estática.
  base: './',
  plugins: [
    react(),
    {
      name: 'csp',
      apply: 'build',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' }],
    },
  ],
  test: { include: ['src/tests/**/*.test.ts'], environment: 'node' },
})
