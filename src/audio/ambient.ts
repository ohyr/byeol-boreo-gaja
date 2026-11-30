// Background sound, synthesized in the browser.
//
// The 2022 version shipped music files whose licences cannot be traced, so nothing from them is
// reused. This is a stand-in: a slow, quiet pad that drifts through four chords.

import { exposeDebug } from '@/lib/debug'

const CHORDS: readonly (readonly number[])[] = [
  [146.83, 220.0, 369.99, 554.37], // D maj7
  [123.47, 185.0, 293.66, 440.0], // B m7
  [98.0, 146.83, 246.94, 369.99], // G maj7
  [110.0, 164.81, 277.18, 369.99], // A 6
]
const CHORD_SECONDS = 14
/** Ceiling for the master gain: the pad should sit under everything else. */
const MAX_GAIN = 0.5

interface Ambient {
  context: AudioContext
  master: GainNode
  oscillators: OscillatorNode[][]
  timer: number
  chord: number
  removeUnlock: () => void
}

let ambient: Ambient | null = null
let level = 0

function build(): Ambient {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)

  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 900
  filter.Q.value = 0.4
  filter.connect(master)

  // A feedback delay stands in for reverb.
  const delay = context.createDelay(1)
  delay.delayTime.value = 0.47
  const feedback = context.createGain()
  feedback.gain.value = 0.38
  const wet = context.createGain()
  wet.gain.value = 0.35
  filter.connect(delay)
  delay.connect(feedback)
  feedback.connect(delay)
  delay.connect(wet)
  wet.connect(master)

  const first = CHORDS[0] ?? []
  const oscillators = first.map((frequency, voice) => {
    const gain = context.createGain()
    gain.gain.value = 0.09
    gain.connect(filter)

    // Each voice breathes at its own slow rate so the chord never sits still.
    const lfo = context.createOscillator()
    lfo.frequency.value = 0.05 + voice * 0.017
    const depth = context.createGain()
    depth.gain.value = 0.05
    lfo.connect(depth)
    depth.connect(gain.gain)
    lfo.start()

    return [-6, 6].map((cents, index) => {
      const oscillator = context.createOscillator()
      oscillator.type = index === 0 ? 'sine' : 'triangle'
      oscillator.frequency.value = frequency
      oscillator.detune.value = cents
      oscillator.connect(gain)
      oscillator.start()
      return oscillator
    })
  })

  const state: Ambient = { context, master, oscillators, chord: 0, timer: 0, removeUnlock: () => {} }

  state.timer = window.setInterval(() => {
    state.chord = (state.chord + 1) % CHORDS.length
    const next = CHORDS[state.chord] ?? []
    state.oscillators.forEach((voice, index) => {
      const frequency = next[index]
      if (frequency === undefined) return
      for (const oscillator of voice) oscillator.frequency.setTargetAtTime(frequency, context.currentTime, 2.5)
    })
  }, CHORD_SECONDS * 1000)

  // Browsers keep audio suspended until the visitor interacts with the page.
  const unlock = () => {
    if (context.state === 'suspended') void context.resume()
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
  state.removeUnlock = () => {
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
  unlock()

  return state
}

function applyLevel(seconds: number) {
  if (!ambient) return
  ambient.master.gain.setTargetAtTime(level * MAX_GAIN, ambient.context.currentTime, seconds)
}

/** Starts the pad if it is not already playing. Safe to call more than once. */
export function startAmbient(): void {
  if (ambient || typeof AudioContext === 'undefined') return
  ambient = build()
  applyLevel(1.5)
}

/** `volume` is 0 to 1; muting keeps the setting but silences the output. */
export function setAmbientLevel(volume: number, muted: boolean): void {
  level = muted ? 0 : Math.min(1, Math.max(0, volume))
  applyLevel(0.15)
}

export function stopAmbient(): void {
  if (!ambient) return
  const stopping = ambient
  ambient = null
  window.clearInterval(stopping.timer)
  stopping.removeUnlock()
  void stopping.context.close()
}

/** For development and tests: what the audio graph is doing right now. */
export function ambientStatus(): { state: AudioContextState | 'off'; target: number } {
  return { state: ambient ? ambient.context.state : 'off', target: level * MAX_GAIN }
}

exposeDebug('audio', ambientStatus)
