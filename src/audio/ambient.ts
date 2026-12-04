// Background music, played in the browser from the pieces in music.ts with the sounds in
// instruments.ts.
//
// Notes go onto the audio clock a little ahead of time, so a slow frame does not make the music
// stumble. Moving to another place fades the old piece out under the new one. The music pauses
// while the tab is hidden or the sound is muted.

import { exposeDebug } from '@/lib/debug'
import { createNoise, createReverb, playNote, type Stage } from './instruments'
import { composeBar, frequency, swung, THEMES, voiceFor, type Part, type ThemeId } from './music'

/** Ceiling for the master gain, so the music sits under everything else. */
const MAX_GAIN = 0.5
/** How far ahead notes are put on the audio clock, in seconds. */
const LOOKAHEAD = 0.6
const TICK_MS = 150
/** How long the old piece takes to fade when the place changes (time constant, seconds). */
const CROSSFADE = 0.35

/** Balance of the parts within a piece. */
const MIX: Record<Part, number> = { keys: 1, bass: 0.4, pad: 0.9, arp: 0.9, melody: 1, kick: 0.45, snare: 0.8, hat: 0.7 }
/** Parts played by hand, a little loose in time; the drums keep tighter. */
const LOOSE: Record<Part, number> = { keys: 0.012, bass: 0.004, pad: 0, arp: 0.006, melody: 0.015, kick: 0.002, snare: 0.003, hat: 0.004 }

interface Graph {
  context: BaseAudioContext
  /** The visitor's volume. */
  master: GainNode
  /** Where the pieces go: evens out the loudness of the mix. */
  mix: DynamicsCompressorNode
  reverb: ConvolverNode
  noise: AudioBuffer
  lfo: OscillatorNode
}

interface Piece {
  theme: ThemeId
  stage: Stage
  bus: GainNode
  bar: number
  /** When the next bar starts, on the audio clock. */
  nextBar: number
}

function createGraph(context: BaseAudioContext): Graph {
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)
  const mix = context.createDynamicsCompressor()
  mix.threshold.value = -18
  mix.knee.value = 12
  mix.ratio.value = 3
  mix.connect(master)
  const reverb = createReverb(context)
  reverb.connect(mix)
  const lfo = context.createOscillator()
  lfo.frequency.value = 0.4
  lfo.start()
  return { context, master, mix, reverb, noise: createNoise(context), lfo }
}

function startPiece(graph: Graph, id: ThemeId, start: number): Piece {
  const theme = THEMES[id]
  const { context } = graph
  const bus = context.createGain()
  bus.gain.value = theme.level
  const tone = context.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = Math.min(theme.tone, context.sampleRate * 0.45)
  tone.Q.value = 0.5
  const send = context.createGain()
  send.gain.value = theme.reverb
  bus.connect(tone)
  tone.connect(graph.mix)
  tone.connect(send).connect(graph.reverb)

  let wobble: GainNode | null = null
  if (theme.wobble > 0) {
    wobble = context.createGain()
    wobble.gain.value = theme.wobble
    graph.lfo.connect(wobble)
  }
  return { theme: id, stage: { context, output: bus, noise: graph.noise, wobble }, bus, bar: 0, nextBar: start }
}

/** Puts every note that starts before `until` onto the audio clock. */
function schedule(piece: Piece, until: number): void {
  const theme = THEMES[piece.theme]
  const beat = 60 / theme.bpm
  while (piece.nextBar < until) {
    for (const event of composeBar(theme, piece.bar)) {
      const looseness = LOOSE[event.part]
      const when = piece.nextBar + swung(event.at, theme.swing) * beat + (Math.random() * 2 - 1) * looseness
      const velocity = event.velocity * MIX[event.part] * (0.92 + Math.random() * 0.16)
      playNote(piece.stage, voiceFor(theme, event.part), Math.max(0, when), event.beats * beat, frequency(event.midi), velocity)
    }
    piece.nextBar += 4 * beat
    piece.bar += 1
  }
}

function retire(piece: Piece, at: number): void {
  piece.bus.gain.setTargetAtTime(0, at, CROSSFADE)
  // Long enough for the fade and the reverb tails of notes already scheduled.
  window.setTimeout(() => {
    piece.bus.disconnect()
    piece.stage.wobble?.disconnect()
  }, 6000)
}

interface Engine {
  graph: Graph & { context: AudioContext }
  piece: Piece | null
  timer: number
  suspendTimer: number
  removeListeners: () => void
}

let engine: Engine | null = null
let level = 0
let theme: ThemeId = 'town'

const wantsSound = () => level > 0 && document.visibilityState !== 'hidden'

function tick(): void {
  if (!engine) return
  const { context } = engine.graph
  if (context.state !== 'running') return
  const now = context.currentTime
  if (!engine.piece || engine.piece.theme !== theme) {
    if (engine.piece) retire(engine.piece, now)
    engine.piece = startPiece(engine.graph, theme, now + (engine.piece ? CROSSFADE : 0.05))
  }
  // After a long stall (a frozen tab, a debugger), pick up from now instead of rushing to catch up.
  if (engine.piece.nextBar < now - 0.1) engine.piece.nextBar = now + 0.05
  schedule(engine.piece, now + LOOKAHEAD)
}

/** Suspends the audio clock while nobody would hear it, and resumes it when they would. */
function syncRunning(): void {
  if (!engine) return
  const { context } = engine.graph
  window.clearTimeout(engine.suspendTimer)
  if (wantsSound()) {
    if (context.state === 'suspended') void context.resume().then(tick)
    return
  }
  // Let the fade to silence finish first.
  engine.suspendTimer = window.setTimeout(() => {
    if (engine && !wantsSound() && context.state === 'running') void context.suspend()
  }, 500)
}

function applyLevel(seconds: number): void {
  if (!engine) return
  const { master, context } = engine.graph
  master.gain.setTargetAtTime(level * MAX_GAIN, context.currentTime, seconds)
}

/** Starts the music if it is not already playing. Safe to call more than once. */
export function startAmbient(): void {
  if (engine || typeof AudioContext === 'undefined') return
  const context = new AudioContext()
  const graph = { ...createGraph(context), context }
  engine = { graph, piece: null, timer: window.setInterval(tick, TICK_MS), suspendTimer: 0, removeListeners: () => {} }

  // Browsers keep audio suspended until the visitor interacts with the page.
  const unlock = () => {
    if (wantsSound() && context.state === 'suspended') void context.resume().then(tick)
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  document.addEventListener('visibilitychange', syncRunning)
  engine.removeListeners = () => {
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
    document.removeEventListener('visibilitychange', syncRunning)
  }
  applyLevel(1.5)
  syncRunning()
  tick()
}

/** `volume` is 0 to 1; muting keeps the setting but silences the output. */
export function setAmbientLevel(volume: number, muted: boolean): void {
  level = muted ? 0 : Math.min(1, Math.max(0, volume))
  applyLevel(0.15)
  syncRunning()
}

/** Which place's piece to play; the change is heard within a fraction of a second. */
export function setAmbientTheme(id: ThemeId): void {
  theme = id
  tick()
}

export function stopAmbient(): void {
  if (!engine) return
  const stopping = engine
  engine = null
  window.clearInterval(stopping.timer)
  window.clearTimeout(stopping.suspendTimer)
  stopping.removeListeners()
  void stopping.graph.context.close()
}

/** For development and tests: what the music is doing right now. */
export function ambientStatus(): { state: AudioContextState | 'off'; target: number; theme: ThemeId; bar: number } {
  return { state: engine ? engine.graph.context.state : 'off', target: level * MAX_GAIN, theme, bar: engine?.piece?.bar ?? 0 }
}

/**
 * For development: the first `seconds` of a piece, rendered offline at full volume, to listen to
 * or measure without waiting for it to play.
 */
export async function renderPiece(id: ThemeId, seconds: number, sampleRate = 22050): Promise<AudioBuffer> {
  const context = new OfflineAudioContext(2, Math.round(seconds * sampleRate), sampleRate)
  const graph = createGraph(context)
  graph.master.gain.value = MAX_GAIN
  schedule(startPiece(graph, id, 0.05), seconds)
  return context.startRendering()
}

exposeDebug('audio', ambientStatus)
