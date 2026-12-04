// The background music, as notes: one short piece for each kind of place, written as rules that
// produce the next bar whenever it is needed. Nothing here touches Web Audio (see ambient.ts), so
// what plays can be tested.
//
// The 2022 version played a different recording in each place. Those files had no traceable
// licence, so none is used; each piece here only follows the kind of track that played there,
// measured from the old files (key, tempo, what carried the tune, how much beat and bass):
//
//   town         C major, about 100 BPM, piano chords, bass and a light beat
//   observatory  G major, quick and bright, a running arpeggio over a steady beat
//   stargazing   A minor, darker and slower, a spacey arpeggio over a deep bass (the views)
//   library      D major, slow, quiet piano, no beat
//   museum       D major, a bright plucked pattern over a light beat
//   gallery      one quiet instrument, no bass or beat
//   horoscope    A minor, a harp-like sweep
//   moon         a slow, swung lo-fi groove with a deep bass

/** What a piece is made of. Each part has its own sound (instruments.ts). */
export type Part = 'keys' | 'bass' | 'pad' | 'arp' | 'melody' | 'kick' | 'snare' | 'hat'

/** How a part sounds. */
export type Voice = 'ep' | 'bell' | 'musicbox' | 'pluck' | 'marimba' | 'synth' | 'bass' | 'pad' | 'kick' | 'snare' | 'hat'

export interface NoteEvent {
  part: Part
  /** Start, in beats from the start of the bar. */
  at: number
  /** Length, in beats. */
  beats: number
  /** MIDI note number (60 is middle C); ignored by the drums. */
  midi: number
  /** 0 to 1. */
  velocity: number
}

const QUALITIES = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  add9: [0, 4, 7, 14],
  m9: [0, 3, 7, 10, 14],
  sus4: [0, 5, 7],
} as const

export type Quality = keyof typeof QUALITIES

export interface Chord {
  /** Pitch class of the root: 0 is C, 2 is D, 9 is A. */
  root: number
  quality: Quality
}

const PITCH_CLASSES = { C: 0, D: 2, E: 4, F: 5, 'F#': 6, G: 7, A: 9, B: 11 } as const

/** "Fmaj7", "Am7", "Dadd9", "Gsus4", "C", "Am": the chord names used by the pieces below. */
export function chord(name: string): Chord {
  const match = /^([A-G]#?)(maj7|m7|m9|add9|sus4|m)?$/.exec(name)
  const root = match?.[1] as keyof typeof PITCH_CLASSES | undefined
  if (!match || root === undefined || !(root in PITCH_CLASSES)) throw new Error(`Unknown chord ${name}`)
  const suffix = match[2]
  const quality: Quality = suffix === undefined ? 'maj' : suffix === 'm' ? 'min' : (suffix as Quality)
  return { root: PITCH_CLASSES[root], quality }
}

/** The chord's notes as pitch classes, the root first. */
export function chordTones(value: Chord): number[] {
  return QUALITIES[value.quality].map((interval) => (value.root + interval) % 12)
}

/** The chord's notes close together around `center`, lowest first. */
export function voicing(value: Chord, center: number): number[] {
  return QUALITIES[value.quality]
    .map((interval) => {
      const pitch = value.root + interval
      // The nearest octave of this note to the centre, the centre's own octave winning ties downward.
      return pitch + 12 * Math.round((center - pitch - 0.5) / 12)
    })
    .sort((a, b) => a - b)
}

/** The chord's root in the bass register, from C2 (MIDI 36) up to B2. */
export const bassNote = (value: Chord) => 36 + value.root

export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export type ThemeId = 'town' | 'observatory' | 'stargazing' | 'library' | 'museum' | 'gallery' | 'horoscope' | 'moon'

type KeysStyle = 'stabs' | 'broken' | 'held'
type BassStyle = 'pop' | 'pulse' | 'long' | 'lofi'
type ArpStyle = 'sixteenths' | 'eighths' | 'sweep'
type DrumStyle = 'pop' | 'pulse' | 'light' | 'lofi'

export interface Theme {
  id: ThemeId
  bpm: number
  /** How late the off-beat eighths land, as a fraction of a beat: 0 is straight. */
  swing: number
  /** One chord per bar, looping. */
  progression: readonly Chord[]
  /** Pitch classes the tune is drawn from: the key's major pentatonic, which suits every chord here. */
  scale: readonly number[]
  keys?: { style: KeysStyle; center: number; voice: Voice }
  bass?: BassStyle
  pad?: { center: number }
  arp?: { style: ArpStyle; center: number; voice: Voice }
  melody?: { low: number; high: number; voice: Voice; /** Share of four-bar phrases that have a tune. */ density: number }
  drums?: DrumStyle
  /** Loudness of the whole piece, so they sit at about the same level. */
  level: number
  /** Cut-off of the piece's tone filter in Hz: low for the dark and lo-fi pieces. */
  tone: number
  /** How much of the piece goes to the reverb, 0 to 1. */
  reverb: number
  /** Slow pitch wobble in cents, like a worn tape; 0 for none. */
  wobble: number
}

const C_PENTATONIC = [0, 2, 4, 7, 9] as const
const D_PENTATONIC = [2, 4, 6, 9, 11] as const
const G_PENTATONIC = [7, 9, 11, 2, 4] as const
const progression = (...names: string[]) => names.map(chord)

export const THEMES: Record<ThemeId, Theme> = {
  town: {
    id: 'town',
    bpm: 100,
    swing: 0,
    progression: progression('Fmaj7', 'Cadd9', 'G', 'Am7', 'Fmaj7', 'Cadd9', 'Gsus4', 'C'),
    scale: C_PENTATONIC,
    keys: { style: 'stabs', center: 64, voice: 'ep' },
    bass: 'pop',
    melody: { low: 72, high: 88, voice: 'bell', density: 0.75 },
    drums: 'pop',
    level: 1,
    tone: 6000,
    reverb: 0.2,
    wobble: 0,
  },
  observatory: {
    id: 'observatory',
    bpm: 120,
    swing: 0,
    progression: progression('G', 'Em7', 'Cmaj7', 'D', 'G', 'Em7', 'Cmaj7', 'Dsus4'),
    scale: G_PENTATONIC,
    bass: 'pulse',
    arp: { style: 'sixteenths', center: 67, voice: 'synth' },
    melody: { low: 74, high: 88, voice: 'bell', density: 0.75 },
    drums: 'pulse',
    level: 1.15,
    tone: 7000,
    reverb: 0.3,
    wobble: 0,
  },
  stargazing: {
    id: 'stargazing',
    bpm: 96,
    swing: 0,
    progression: progression('Am7', 'Fmaj7', 'C', 'G', 'Am7', 'Fmaj7', 'Dm7', 'Gsus4'),
    scale: C_PENTATONIC,
    bass: 'long',
    pad: { center: 60 },
    arp: { style: 'sixteenths', center: 64, voice: 'synth' },
    melody: { low: 76, high: 91, voice: 'bell', density: 0.5 },
    level: 1.15,
    tone: 3000,
    reverb: 0.45,
    wobble: 0,
  },
  library: {
    id: 'library',
    bpm: 66,
    swing: 0,
    progression: progression('Dadd9', 'Em7', 'F#m7', 'Gmaj7', 'Dadd9', 'Bm7', 'Gmaj7', 'Asus4'),
    scale: D_PENTATONIC,
    keys: { style: 'broken', center: 62, voice: 'ep' },
    bass: 'long',
    melody: { low: 69, high: 83, voice: 'ep', density: 0.5 },
    level: 1.1,
    tone: 3200,
    reverb: 0.35,
    wobble: 0,
  },
  museum: {
    id: 'museum',
    bpm: 88,
    swing: 0,
    progression: progression('D', 'G', 'A', 'Bm7', 'G', 'D', 'Asus4', 'D'),
    scale: D_PENTATONIC,
    bass: 'pop',
    arp: { style: 'eighths', center: 69, voice: 'marimba' },
    melody: { low: 74, high: 90, voice: 'bell', density: 0.75 },
    drums: 'light',
    level: 1,
    tone: 7000,
    reverb: 0.2,
    wobble: 0,
  },
  gallery: {
    id: 'gallery',
    bpm: 72,
    swing: 0,
    progression: progression('Am', 'F', 'C', 'G', 'Dm7', 'Am', 'Fmaj7', 'Gsus4'),
    scale: C_PENTATONIC,
    arp: { style: 'eighths', center: 72, voice: 'musicbox' },
    melody: { low: 79, high: 93, voice: 'musicbox', density: 0.5 },
    level: 0.85,
    tone: 5000,
    reverb: 0.45,
    wobble: 0,
  },
  horoscope: {
    id: 'horoscope',
    bpm: 84,
    swing: 0,
    progression: progression('Am', 'F', 'G', 'Em', 'Am', 'F', 'Dm7', 'Em'),
    scale: C_PENTATONIC,
    bass: 'long',
    pad: { center: 62 },
    arp: { style: 'sweep', center: 64, voice: 'pluck' },
    melody: { low: 76, high: 91, voice: 'bell', density: 0.75 },
    level: 1.15,
    tone: 5500,
    reverb: 0.45,
    wobble: 0,
  },
  moon: {
    id: 'moon',
    bpm: 78,
    swing: 0.16,
    progression: progression('Fmaj7', 'Em7', 'Dm9', 'Cmaj7'),
    scale: C_PENTATONIC,
    keys: { style: 'held', center: 62, voice: 'ep' },
    bass: 'lofi',
    melody: { low: 67, high: 81, voice: 'ep', density: 0.5 },
    drums: 'lofi',
    level: 1,
    tone: 2600,
    reverb: 0.25,
    wobble: 9,
  },
}

/** Small, fast, seedable random numbers: the same seed always gives the same tune. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(text: string): number {
  let h = 2166136261
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619)
  return h >>> 0
}

const note = (part: Part, at: number, beats: number, midi: number, velocity: number): NoteEvent => ({ part, at, beats, midi, velocity })

function keysPart(theme: Theme, current: Chord, random: () => number): NoteEvent[] {
  const keys = theme.keys
  if (!keys) return []
  const tones = voicing(current, keys.center)
  switch (keys.style) {
    case 'stabs':
      // A light pop comp: on the beat, a push before the middle, and the back half.
      return [
        ...tones.map((midi) => note('keys', 0, 1.4, midi, 0.62)),
        ...tones.map((midi) => note('keys', 1.5, 0.45, midi, 0.42)),
        ...tones.map((midi) => note('keys', 2.5, 1.4, midi, 0.52)),
      ]
    case 'broken': {
      // Low note, then the chord's notes one by one, up and back down, each left to ring.
      const order = [tones[0], tones[2], tones[1], tones[3] ?? tones[2], tones[2], tones[1], tones[3] ?? tones[1], tones[2]]
      return order.flatMap((midi, index) => (midi === undefined ? [] : [note('keys', index * 0.5, 1.6, midi, index === 0 ? 0.55 : 0.36)]))
    }
    case 'held':
      // Long chords, sometimes struck again late in the bar.
      return [
        ...tones.map((midi) => note('keys', 0, 3.8, midi, 0.5)),
        ...(random() < 0.5 ? tones.slice(1).map((midi) => note('keys', 2.5, 1.4, midi, 0.32)) : []),
      ]
  }
}

function bassPart(theme: Theme, current: Chord): NoteEvent[] {
  const root = bassNote(current)
  const fifth = root + 7
  switch (theme.bass) {
    case 'pop':
      return [note('bass', 0, 1.4, root, 0.8), note('bass', 1.5, 0.45, root, 0.55), note('bass', 2.5, 0.9, root, 0.7), note('bass', 3.5, 0.45, fifth, 0.5)]
    case 'pulse':
      return [0, 1, 2, 3, 4, 5, 6, 7].map((eighth) => note('bass', eighth * 0.5, 0.4, root, eighth % 2 === 0 ? 0.55 : 0.4))
    case 'long':
      return [note('bass', 0, 3.9, root, 0.4)]
    case 'lofi':
      return [note('bass', 0, 1.6, root, 1), note('bass', 2.5, 1.2, root, 0.85)]
    case undefined:
      return []
  }
}

function arpPart(theme: Theme, current: Chord): NoteEvent[] {
  const arp = theme.arp
  if (!arp) return []
  const tones = voicing(current, arp.center)
  const ladder = [...tones, ...tones.map((midi) => midi + 12)]
  switch (arp.style) {
    case 'sixteenths': {
      // Up and down the ladder, sixteen notes a bar, accents on the beats.
      const path = [...ladder, ...ladder.slice(1, -1).reverse()]
      return Array.from({ length: 16 }, (_, step) => note('arp', step * 0.25, 0.22, path[step % path.length] ?? tones[0] ?? 69, step % 4 === 0 ? 0.6 : 0.38))
    }
    case 'eighths': {
      const path = [ladder[0], ladder[1], ladder[2], ladder[3], ladder[2], ladder[1], ladder[4] ?? ladder[3], ladder[2]]
      return path.flatMap((midi, step) => (midi === undefined ? [] : [note('arp', step * 0.5, 0.45, midi, step % 2 === 0 ? 0.55 : 0.4)]))
    }
    case 'sweep':
      // A harp's glissando up the chord in the first half, then a few notes falling back.
      return [
        ...ladder.map((midi, step) => note('arp', step * (1 / 3), 1.5, midi, 0.42 + step * 0.03)),
        note('arp', 2.5, 1, ladder[ladder.length - 2] ?? 72, 0.38),
        note('arp', 3, 1, ladder[ladder.length - 3] ?? 69, 0.34),
      ]
  }
}

function padPart(theme: Theme, current: Chord): NoteEvent[] {
  if (!theme.pad) return []
  return voicing(current, theme.pad.center).map((midi) => note('pad', 0, 4, midi, 0.5))
}

function drumPart(theme: Theme, bar: number): NoteEvent[] {
  const hats = (velocity: number) => [0, 1, 2, 3, 4, 5, 6, 7].map((eighth) => note('hat', eighth * 0.5, 0.1, 0, eighth % 2 === 0 ? velocity : velocity * 0.7))
  switch (theme.drums) {
    case 'pop':
      return [note('kick', 0, 0.5, 0, 0.8), note('kick', 2.5, 0.5, 0, 0.6), note('snare', 1, 0.5, 0, 0.45), note('snare', 3, 0.5, 0, 0.5), ...hats(0.35)]
    case 'pulse':
      return [note('kick', 0, 0.5, 0, 0.55), note('kick', 2, 0.5, 0, 0.45), ...[0.5, 1.5, 2.5, 3.5].map((at) => note('hat', at, 0.1, 0, 0.4))]
    case 'light':
      return [note('kick', 0, 0.5, 0, 0.6), note('kick', 2, 0.5, 0, 0.5), ...hats(0.28)]
    case 'lofi':
      return [
        note('kick', 0, 0.5, 0, 0.8),
        note('kick', 1.75, 0.5, 0, 0.45),
        note('kick', 2.5, 0.5, 0, 0.65),
        note('snare', 1, 0.5, 0, 0.5),
        note('snare', 3, 0.5, 0, 0.55),
        ...hats(0.3),
        // Every fourth bar a ghost note before the turnaround.
        ...(bar % 4 === 3 ? [note('snare', 3.75, 0.25, 0, 0.2)] : []),
      ]
    case undefined:
      return []
  }
}

/** Rhythms of one bar of tune: [start, length] in beats. */
const RHYTHMS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 1], [1, 0.5], [1.5, 0.5], [2, 2]],
  [[0, 1.5], [1.5, 0.5], [2, 1], [3, 1]],
  [[0.5, 0.5], [1, 1], [2, 0.5], [2.5, 1.5]],
  [[0, 2], [2, 1], [3, 1]],
  [[0, 0.5], [0.5, 0.5], [1, 1.5], [3, 1]],
  [[0, 1], [1, 1], [2, 2]],
]
const ENDINGS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 3]],
  [[0, 1], [1, 3]],
  [[0, 0.5], [0.5, 3.5]],
]

const pick = <T>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)] ?? (list[0] as T)

/** Every note of the scale between low and high, lowest first. */
export function scaleNotes(scale: readonly number[], low: number, high: number): number[] {
  const notes: number[] = []
  for (let midi = low; midi <= high; midi++) if (scale.includes(midi % 12)) notes.push(midi)
  return notes
}

/** The index in `notes` of the chord note nearest to notes[index], or index itself if there is none. */
function nearestChordNote(notes: readonly number[], index: number, tones: readonly number[]): number {
  for (let distance = 0; distance < notes.length; distance++) {
    for (const candidate of [index - distance, index + distance]) {
      const midi = notes[candidate]
      if (midi !== undefined && tones.includes(midi % 12)) return candidate
    }
  }
  return index
}

/**
 * The tune over four bars. Phrases come in the pattern A A B A, and an A has the same rhythm and
 * shape each time (bent only to fit the chords under it), so the tune is something to recognise
 * rather than a stream of random notes. Strong beats land on a note of the chord; the last bar
 * settles on one and rests.
 */
function melodyPart(theme: Theme, bar: number): NoteEvent[] {
  const melody = theme.melody
  if (!melody) return []
  const phrase = Math.floor(bar / 4)
  const inPhrase = bar % 4
  const shape = (['A', 'A', 'B', 'A'] as const)[phrase % 4]
  // Some phrases are left to the accompaniment, the same ones every time round; never the first,
  // so a place's tune is heard soon after arriving.
  if (phrase % 8 !== 0 && seededRandom(hash(`${theme.id}:rest:${phrase % 8}`))() > melody.density) return []

  const random = seededRandom(hash(`${theme.id}:${shape}`))
  const notes = scaleNotes(theme.scale, melody.low, melody.high)
  let index = Math.floor(notes.length / 2)
  const events: NoteEvent[] = []
  for (let step = 0; step < 4; step++) {
    const current = theme.progression[(phrase * 4 + step) % theme.progression.length] ?? theme.progression[0]
    const tones = current ? chordTones(current) : []
    const rhythm = step === 3 ? pick(ENDINGS, random) : pick(RHYTHMS, random)
    rhythm.forEach(([at, beats], position) => {
      if (position > 0 || step > 0) {
        // Mostly steps to a neighbour, now and then a skip.
        const move = pick([-2, -1, -1, 1, 1, 2, 0], random)
        index = Math.min(notes.length - 1, Math.max(0, index + move))
      }
      if (at === 0 || position === rhythm.length - 1) index = nearestChordNote(notes, index, tones)
      const midi = notes[index]
      if (step === inPhrase && midi !== undefined) events.push(note('melody', at, beats, midi, at === 0 ? 0.62 : 0.5))
    })
  }
  return events
}

/** Every note of bar number `bar` (counting from 0) of a piece. */
export function composeBar(theme: Theme, bar: number): NoteEvent[] {
  const current = theme.progression[bar % theme.progression.length] ?? chord('C')
  const random = seededRandom(hash(`${theme.id}:bar:${bar % 16}`))
  return [...keysPart(theme, current, random), ...bassPart(theme, current), ...padPart(theme, current), ...arpPart(theme, current), ...melodyPart(theme, bar), ...drumPart(theme, bar)]
}

/** The sound a part of a piece is played with. */
export function voiceFor(theme: Theme, part: Part): Voice {
  switch (part) {
    case 'keys':
      return theme.keys?.voice ?? 'ep'
    case 'arp':
      return theme.arp?.voice ?? 'pluck'
    case 'melody':
      return theme.melody?.voice ?? 'bell'
    default:
      return part
  }
}

/** Where an event lands once the piece's swing is applied: off-beat eighths come a little late. */
export function swung(at: number, swing: number): number {
  const offBeat = Math.abs((at % 1) - 0.5) < 1e-6
  return offBeat ? at + swing * 0.5 : at
}

/** Which piece plays on a page. */
export function themeForPath(path: string): ThemeId {
  if (path.startsWith('/observatory/')) return 'stargazing'
  if (path.startsWith('/observatory')) return 'observatory'
  if (path.startsWith('/library')) return 'library'
  if (path.startsWith('/museum/gallery')) return 'gallery'
  if (path.startsWith('/museum')) return 'museum'
  if (path.startsWith('/horoscope')) return 'horoscope'
  if (path.startsWith('/moon') || path.startsWith('/spaceship')) return 'moon'
  return 'town'
}
