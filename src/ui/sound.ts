/** Sons sintetizados com Web Audio. Nada depende de ouvir: todo som acompanha um aviso visual. */
export type Sound = 'abrir' | 'pista' | 'relacao' | 'certo' | 'errado' | 'aviso'

let ctx: AudioContext | null = null
let effects = 0
let ambient = 0
let ambientGain: GainNode | null = null

const notes: Record<Sound, [freq: number, at: number][]> = {
  abrir: [[520, 0]],
  pista: [[440, 0], [660, 0.07]],
  relacao: [[392, 0], [494, 0.08], [587, 0.16]],
  certo: [[392, 0], [523, 0.1], [659, 0.2], [784, 0.3]],
  errado: [[247, 0], [208, 0.12]],
  aviso: [[587, 0], [587, 0.16]],
}

/** Deve ser chamado a partir de um clique: navegadores bloqueiam áudio antes disso. */
export function startAudio(): void {
  if (typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  void ctx.resume().catch(() => undefined)
  if (!ambientGain) startWind(ctx)
}

function startWind(c: AudioContext): void {
  const buffer = c.createBuffer(1, c.sampleRate * 6, c.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    // Janela suave nas pontas para o laço não estalar.
    data[i] = last * 3 * Math.sin((Math.PI * i) / data.length)
  }
  const src = new AudioBufferSourceNode(c, { buffer, loop: true })
  const filter = new BiquadFilterNode(c, { type: 'lowpass', frequency: 420 })
  ambientGain = new GainNode(c, { gain: ambient * 0.5 })
  src.connect(filter).connect(ambientGain).connect(c.destination)
  src.start()
}

export function setVolumes(nextEffects: number, nextAmbient: number): void {
  effects = nextEffects
  ambient = nextAmbient
  if (ctx && ambientGain) ambientGain.gain.setTargetAtTime(ambient * 0.5, ctx.currentTime, 0.2)
}

export function play(sound: Sound): void {
  if (!ctx || effects === 0) return
  for (const [frequency, at] of notes[sound]) {
    const t = ctx.currentTime + at
    const osc = new OscillatorNode(ctx, { type: 'triangle', frequency })
    const gain = new GainNode(ctx, { gain: 0 })
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(effects * 0.14, t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.18)
  }
}
