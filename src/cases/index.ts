import type { CaseManifest } from '../engine/schema'
import { parseCase } from '../engine/validate'
import raw from './ultima-conexao/case.json'

/** Valida o caso ao iniciar; conteúdo inválido nunca chega à interface. */
export const loadCase = (): CaseManifest => parseCase(raw)
