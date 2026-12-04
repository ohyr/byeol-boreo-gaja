import { describe, expect, it } from 'vitest'
import { chord, chordTones, composeBar, scaleNotes, swung, THEMES, themeForPath, voiceFor, voicing, type ThemeId } from './music'

describe('chord', () => {
  it('reads the chord names the pieces use', () => {
    expect(chord('C')).toEqual({ root: 0, quality: 'maj' })
    expect(chord('Am')).toEqual({ root: 9, quality: 'min' })
    expect(chord('F#m7')).toEqual({ root: 6, quality: 'm7' })
    expect(chord('Gsus4')).toEqual({ root: 7, quality: 'sus4' })
    expect(() => chord('H7')).toThrow()
  })

  it('lists its notes and voices them close to the centre', () => {
    expect(chordTones(chord('Am7'))).toEqual([9, 0, 4, 7])
    const notes = voicing(chord('Fmaj7'), 64)
    expect(notes.map((midi) => midi % 12).sort()).toEqual([0, 4, 5, 9])
    expect(Math.max(...notes) - Math.min(...notes)).toBeLessThan(12)
    for (const midi of notes) expect(Math.abs(midi - 64)).toBeLessThanOrEqual(6)
  })
})

describe('composeBar', () => {
  const ids = Object.keys(THEMES) as ThemeId[]

  it('keeps every note inside its bar and in a playable range', () => {
    for (const id of ids) {
      for (let bar = 0; bar < 32; bar++) {
        for (const event of composeBar(THEMES[id], bar)) {
          expect(event.at).toBeGreaterThanOrEqual(0)
          expect(event.at).toBeLessThan(4)
          expect(event.beats).toBeGreaterThan(0)
          expect(event.velocity).toBeGreaterThan(0)
          expect(event.velocity).toBeLessThanOrEqual(1)
          if (!['kick', 'snare', 'hat'].includes(event.part)) {
            expect(event.midi).toBeGreaterThanOrEqual(36)
            expect(event.midi).toBeLessThanOrEqual(96)
          }
        }
      }
    }
  })

  it('plays the same bar the same way every time', () => {
    for (const id of ids) expect(composeBar(THEMES[id], 5)).toEqual(composeBar(THEMES[id], 5))
  })

  it('repeats the tune of an A phrase, so it can be recognised', () => {
    const tune = (phrase: number) => [0, 1, 2, 3].flatMap((step) => composeBar(THEMES.museum, phrase * 4 + step).filter((event) => event.part === 'melody'))
    const rhythm = (phrase: number) => tune(phrase).map(({ at, beats }) => [at, beats])
    // Phrases 0, 1 and 3 are A; 2 is B. Over the same chords an A is note for note the same, and
    // over others it keeps its rhythm.
    expect(tune(1).length).toBeGreaterThan(0)
    expect(tune(3)).toEqual(tune(1))
    expect(rhythm(0)).toEqual(rhythm(1))
  })

  it('starts every piece with its tune', () => {
    for (const id of ids) {
      if (!THEMES[id].melody) continue
      expect(composeBar(THEMES[id], 0).some((event) => event.part === 'melody')).toBe(true)
    }
  })

  it('lands the tune on a note of the chord at the start of each bar', () => {
    for (const id of ids) {
      const theme = THEMES[id]
      for (let bar = 0; bar < 32; bar++) {
        const current = theme.progression[bar % theme.progression.length]
        const first = composeBar(theme, bar).find((event) => event.part === 'melody' && event.at === 0)
        if (!current || !first) continue
        expect(chordTones(current)).toContain(first.midi % 12)
      }
    }
  })

  it('draws the tune from the piece’s scale', () => {
    for (const id of ids) {
      const theme = THEMES[id]
      for (let bar = 0; bar < 32; bar++) {
        for (const event of composeBar(theme, bar).filter((e) => e.part === 'melody')) expect(theme.scale).toContain(event.midi % 12)
      }
    }
  })

  it('leaves the drums out of the quiet places', () => {
    for (const id of ['library', 'gallery', 'stargazing'] as const) {
      const parts = new Set(Array.from({ length: 8 }, (_, bar) => composeBar(THEMES[id], bar)).flat().map((event) => event.part))
      expect(parts.has('kick')).toBe(false)
    }
  })
})

describe('helpers', () => {
  it('lists the scale between two notes', () => {
    expect(scaleNotes([0, 2, 4, 7, 9], 60, 72)).toEqual([60, 62, 64, 67, 69, 72])
  })

  it('delays only the off-beat eighths when swung', () => {
    expect(swung(1, 0.2)).toBe(1)
    expect(swung(1.5, 0.2)).toBeCloseTo(1.6)
    expect(swung(1.25, 0.2)).toBe(1.25)
    expect(swung(1.5, 0)).toBe(1.5)
  })

  it('picks a sound for every part', () => {
    expect(voiceFor(THEMES.town, 'keys')).toBe('ep')
    expect(voiceFor(THEMES.museum, 'arp')).toBe('marimba')
    expect(voiceFor(THEMES.town, 'kick')).toBe('kick')
  })
})

describe('themeForPath', () => {
  it('matches each place with its piece', () => {
    expect(themeForPath('/world')).toBe('town')
    expect(themeForPath('/worldmap')).toBe('town')
    expect(themeForPath('/observatory')).toBe('observatory')
    expect(themeForPath('/observatory/panorama')).toBe('stargazing')
    expect(themeForPath('/observatory/stellarium')).toBe('stargazing')
    expect(themeForPath('/library')).toBe('library')
    expect(themeForPath('/museum')).toBe('museum')
    expect(themeForPath('/museum/space')).toBe('museum')
    expect(themeForPath('/museum/gallery')).toBe('gallery')
    expect(themeForPath('/horoscope')).toBe('horoscope')
    expect(themeForPath('/spaceship')).toBe('moon')
    expect(themeForPath('/moon')).toBe('moon')
  })
})
