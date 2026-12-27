import { describe, expect, it } from 'vitest'
import { keyboardFit } from './keyboard-fit'

describe('keyboard fit', () => {
  it('leaves the page alone without a keyboard', () => {
    expect(keyboardFit(714, { height: 714, offsetTop: 0, scale: 1 })).toBeNull()
    // The address bar coming and going is not a keyboard.
    expect(keyboardFit(714, { height: 660, offsetTop: 0, scale: 1 })).toBeNull()
  })

  it('fits the app over the visible part while a keyboard is up', () => {
    // What an iPhone 17 reports with the keyboard up: the page slid 330px up under it.
    expect(keyboardFit(714, { height: 384, offsetTop: 330, scale: 1 })).toEqual({ top: 330, height: 384 })
    expect(keyboardFit(714, { height: 384, offsetTop: 0, scale: 1 })).toEqual({ top: 0, height: 384 })
  })

  it('never places the app above the page', () => {
    expect(keyboardFit(714, { height: 384, offsetTop: -12, scale: 1 })).toEqual({ top: 0, height: 384 })
  })

  it('always leaves room for the line being typed', () => {
    // An iPhone SE on its side: the keyboard opened there, and the phone turned with the keyboard already up.
    expect(keyboardFit(311, { height: 41, offsetTop: 0, scale: 1 })).toEqual({ top: 0, height: 41 })
    expect(keyboardFit(311, { height: 9, offsetTop: 0, scale: 1 })).toEqual({ top: 0, height: 40 })
  })

  it('leaves a pinch-zoomed page alone', () => {
    expect(keyboardFit(714, { height: 357, offsetTop: 100, scale: 2 })).toBeNull()
  })
})
