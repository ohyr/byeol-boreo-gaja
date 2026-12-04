// The sounds the background music is played with, built from oscillators and noise at the moment
// each note starts: no recordings, so nothing to license or download.

import type { Voice } from './music'

export interface Stage {
  context: BaseAudioContext
  /** Where a note's sound goes. */
  output: AudioNode
  /** A second of white noise, shared by the drums. */
  noise: AudioBuffer
  /** A slow wobble to add to each oscillator's pitch, in cents, or null for none. */
  wobble: AudioNode | null
}

export function createNoise(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/** A room for the notes to ring in: stereo noise that dies away over `seconds`. */
export function createReverb(context: BaseAudioContext, seconds = 2.8): ConvolverNode {
  const length = Math.round(seconds * context.sampleRate)
  const impulse = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
  }
  const reverb = context.createConvolver()
  reverb.buffer = impulse
  return reverb
}

function oscillator(stage: Stage, type: OscillatorType, hz: number, start: number, stop: number, cents = 0): OscillatorNode {
  const node = stage.context.createOscillator()
  node.type = type
  node.frequency.value = hz
  node.detune.value = cents
  stage.wobble?.connect(node.detune)
  node.start(start)
  node.stop(stop)
  return node
}

function gain(stage: Stage, value = 0): GainNode {
  const node = stage.context.createGain()
  node.gain.value = value
  return node
}

/** A struck note: up to `peak` almost at once, then dying away with time constant `decay`. */
function strike(param: AudioParam, when: number, peak: number, decay: number, attack = 0.004): void {
  param.setValueAtTime(0, when)
  param.linearRampToValueAtTime(peak, when + attack)
  param.setTargetAtTime(0, when + attack, decay)
}

/** A held note: rises over `attack`, holds (sagging toward `sag` of the peak), lets go at `end`. */
function hold(param: AudioParam, when: number, end: number, peak: number, attack: number, release: number, sag = 1): void {
  param.setValueAtTime(0, when)
  param.linearRampToValueAtTime(peak, when + attack)
  if (sag < 1) param.setTargetAtTime(peak * sag, when + attack, Math.max(0.05, (end - when) / 2))
  param.setTargetAtTime(0, Math.max(end, when + attack), release)
}

/** A soft electric piano: one sine bending another, the bend fading as the note rings. */
function ep(stage: Stage, when: number, seconds: number, hz: number, velocity: number): void {
  const end = when + seconds
  const stop = end + 2
  const carrier = oscillator(stage, 'sine', hz, when, stop)
  const modulator = oscillator(stage, 'sine', hz, when, stop)
  const depth = gain(stage)
  depth.gain.setValueAtTime(hz * 2.4 * velocity, when)
  depth.gain.setTargetAtTime(hz * 0.35, when, 0.35)
  modulator.connect(depth).connect(carrier.frequency)
  const amp = gain(stage)
  amp.gain.setValueAtTime(0, when)
  amp.gain.linearRampToValueAtTime(0.28 * velocity, when + 0.005)
  amp.gain.setTargetAtTime(0.1 * velocity, when + 0.005, 0.5)
  amp.gain.setTargetAtTime(0, end, 0.3)
  carrier.connect(amp).connect(stage.output)
}

/** A glassy bell: a sine bent by another at a ratio that is not a whole number. */
function bell(stage: Stage, when: number, _seconds: number, hz: number, velocity: number): void {
  const stop = when + 4
  const carrier = oscillator(stage, 'sine', hz, when, stop)
  const modulator = oscillator(stage, 'sine', hz * 3.5, when, stop)
  const depth = gain(stage)
  depth.gain.setValueAtTime(hz * 1.1 * velocity, when)
  depth.gain.setTargetAtTime(0, when, 0.5)
  modulator.connect(depth).connect(carrier.frequency)
  const amp = gain(stage)
  strike(amp.gain, when, 0.16 * velocity, 0.8, 0.002)
  carrier.connect(amp).connect(stage.output)
}

/** A music box: a clear tone with a faint overtone two octaves up, and a short ring. */
function musicbox(stage: Stage, when: number, _seconds: number, hz: number, velocity: number): void {
  const stop = when + 2.5
  const amp = gain(stage)
  strike(amp.gain, when, 0.2 * velocity, 0.45, 0.002)
  oscillator(stage, 'sine', hz, when, stop).connect(amp)
  const overtone = gain(stage)
  strike(overtone.gain, when, 0.18, 0.12, 0.002)
  oscillator(stage, 'sine', hz * 4, when, stop).connect(overtone).connect(amp)
  amp.connect(stage.output)
}

/** A harp-like pluck: bright at first, mellowing quickly. */
function pluck(stage: Stage, when: number, _seconds: number, hz: number, velocity: number): void {
  const stop = when + 3
  const filter = stage.context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = 0.7
  filter.frequency.setValueAtTime(Math.min(hz * 8, 9000), when)
  filter.frequency.setTargetAtTime(hz * 2, when, 0.15)
  const amp = gain(stage)
  strike(amp.gain, when, 0.24 * velocity, 0.6, 0.003)
  oscillator(stage, 'triangle', hz, when, stop).connect(filter)
  oscillator(stage, 'sawtooth', hz, when, stop, 4).connect(gain(stage, 0.25)).connect(filter)
  filter.connect(amp).connect(stage.output)
}

/** A marimba: a round tone with a quick knock about two octaves up. */
function marimba(stage: Stage, when: number, _seconds: number, hz: number, velocity: number): void {
  const stop = when + 1.4
  const amp = gain(stage)
  strike(amp.gain, when, 0.3 * velocity, 0.2, 0.002)
  oscillator(stage, 'sine', hz, when, stop).connect(amp)
  const knock = gain(stage)
  strike(knock.gain, when, 0.35, 0.03, 0.001)
  oscillator(stage, 'sine', hz * 3.93, when, stop).connect(knock).connect(amp)
  amp.connect(stage.output)
}

/** A soft synth for quick arpeggios: two buzzy waves through a filter that closes fast. */
function synth(stage: Stage, when: number, seconds: number, hz: number, velocity: number): void {
  const end = when + seconds
  const stop = end + 0.6
  const filter = stage.context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = 3
  filter.frequency.setValueAtTime(4200, when)
  filter.frequency.setTargetAtTime(1100, when, 0.1)
  const amp = gain(stage)
  hold(amp.gain, when, end, 0.075 * velocity, 0.004, 0.08, 0.5)
  oscillator(stage, 'sawtooth', hz, when, stop, -6).connect(filter)
  oscillator(stage, 'square', hz, when, stop, 6).connect(gain(stage, 0.5)).connect(filter)
  filter.connect(amp).connect(stage.output)
}

function bass(stage: Stage, when: number, seconds: number, hz: number, velocity: number): void {
  const end = when + seconds * 0.95
  const stop = end + 0.6
  const filter = stage.context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 520
  const amp = gain(stage)
  hold(amp.gain, when, end, 0.42 * velocity, 0.012, 0.07, 0.45)
  oscillator(stage, 'sine', hz, when, stop).connect(amp)
  oscillator(stage, 'triangle', hz, when, stop).connect(gain(stage, 0.4)).connect(filter).connect(amp)
  amp.connect(stage.output)
}

/** A slow, wide wash behind everything: two detuned saws, filtered dark. */
function pad(stage: Stage, when: number, seconds: number, hz: number, velocity: number): void {
  const end = when + seconds
  const stop = end + 4
  const filter = stage.context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 1000
  filter.Q.value = 0.5
  const amp = gain(stage)
  hold(amp.gain, when, end, 0.05 * velocity, Math.min(1, seconds / 3), 0.8)
  oscillator(stage, 'sawtooth', hz, when, stop, -9).connect(filter)
  oscillator(stage, 'sawtooth', hz, when, stop, 9).connect(filter)
  filter.connect(amp).connect(stage.output)
}

function kick(stage: Stage, when: number, _seconds: number, _hz: number, velocity: number): void {
  const body = stage.context.createOscillator()
  body.frequency.setValueAtTime(130, when)
  body.frequency.exponentialRampToValueAtTime(44, when + 0.11)
  body.start(when)
  body.stop(when + 0.7)
  const amp = gain(stage)
  strike(amp.gain, when, 0.85 * velocity, 0.11, 0.002)
  body.connect(amp).connect(stage.output)
}

function noiseBurst(stage: Stage, when: number, filterType: BiquadFilterType, hz: number, peak: number, decay: number): void {
  const source = stage.context.createBufferSource()
  source.buffer = stage.noise
  // A different stretch of the noise each time, so repeated hits do not sound copied.
  source.start(when, Math.random() * 0.5, decay * 8)
  const filter = stage.context.createBiquadFilter()
  filter.type = filterType
  filter.frequency.value = hz
  filter.Q.value = 0.8
  const amp = gain(stage)
  strike(amp.gain, when, peak, decay, 0.001)
  source.connect(filter).connect(amp).connect(stage.output)
}

function snare(stage: Stage, when: number, _seconds: number, _hz: number, velocity: number): void {
  noiseBurst(stage, when, 'bandpass', 1800, 0.45 * velocity, 0.07)
  const body = oscillator(stage, 'triangle', 185, when, when + 0.3)
  const amp = gain(stage)
  strike(amp.gain, when, 0.3 * velocity, 0.04, 0.001)
  body.connect(amp).connect(stage.output)
}

function hat(stage: Stage, when: number, _seconds: number, _hz: number, velocity: number): void {
  // Keep below the top of the range, so it still sounds at low sample rates.
  const hz = Math.min(7500, stage.context.sampleRate * 0.4)
  noiseBurst(stage, when, 'highpass', hz, 0.16 * velocity, 0.02)
}

const VOICES: Record<Voice, (stage: Stage, when: number, seconds: number, hz: number, velocity: number) => void> = {
  ep,
  bell,
  musicbox,
  pluck,
  marimba,
  synth,
  bass,
  pad,
  kick,
  snare,
  hat,
}

/** Plays one note: `when` and `seconds` in the context's time, `hz` the pitch, `velocity` 0 to 1. */
export function playNote(stage: Stage, voice: Voice, when: number, seconds: number, hz: number, velocity: number): void {
  VOICES[voice](stage, when, seconds, hz, velocity)
}
