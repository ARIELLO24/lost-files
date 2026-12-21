/**
 * Textos da interface. A chave é o próprio texto em português; outro idioma entra como
 * um dicionário { texto original: tradução } em `dictionaries`. O conteúdo do caso é traduzido
 * em um manifesto próprio.
 */
type Locale = 'pt-BR'
const dictionaries: Record<Locale, Record<string, string>> = { 'pt-BR': {} }
let locale: Locale = 'pt-BR'

export function setLocale(next: Locale): void {
  locale = next
  document.documentElement.lang = next
}

export function tr(text: string, vars: Record<string, string | number> = {}): string {
  const base = dictionaries[locale][text] ?? text
  return base.replace(/\{(\w+)\}/g, (all, k: string) => String(vars[k] ?? all))
}
