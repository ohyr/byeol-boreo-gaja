import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/** Stands in for the canvas a browser would make. As in a browser, setting its size wipes the picture. */
class FakeCanvas extends EventTarget {
  picture = ''
  size: Record<string, number> = {}
  set width(pixels: number) {
    this.size.width = pixels
    this.picture = ''
  }
  set height(pixels: number) {
    this.size.height = pixels
    this.picture = ''
  }
  getContext = () => this
}

/** Loads the module afresh in a browser that does, or does not, tell a 2D canvas that it has been emptied. */
async function browser(tellsCanvases: boolean) {
  const canvas = new FakeCanvas()
  const window = new EventTarget()
  const listen = vi.spyOn(window, 'addEventListener')
  vi.stubGlobal('document', { createElement: () => canvas })
  vi.stubGlobal('window', window)
  vi.stubGlobal('HTMLElement', { prototype: tellsCanvases ? { oncontextrestored: null } : {} })
  const { distrustOldPaint, paintedTexture } = await import('./painted-texture')
  const paint = vi.fn(() => {
    canvas.picture += 'painted'
  })
  return { canvas, window, listen, distrustOldPaint, paint, texture: paintedTexture(64, 32, paint) }
}

beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllGlobals())

describe('paintedTexture', () => {
  it('paints once, on a canvas of the size asked for', async () => {
    const { canvas, paint, texture } = await browser(true)
    expect(texture.image).toBe(canvas)
    expect(canvas.size).toEqual({ width: 64, height: 32 })
    expect(canvas.picture).toBe('painted')
    expect(paint).toHaveBeenCalledOnce()
  })

  it('in Chrome, paints again and sends the picture up again when the canvas is given back', async () => {
    const { canvas, texture } = await browser(true)
    const sent = texture.version
    canvas.picture = ''
    canvas.dispatchEvent(new Event('contextrestored'))
    expect(canvas.picture).toBe('painted')
    expect(texture.version).toBeGreaterThan(sent)
  })

  it('in Safari, paints again once when three.js asks for the picture after the scene came back', async () => {
    const { canvas, window, listen, paint, texture } = await browser(false)
    // The event goes to the canvas of the scene and does not bubble: the window hears it only on the way down.
    expect(listen).toHaveBeenCalledExactlyOnceWith('webglcontextrestored', expect.any(Function), true)
    window.dispatchEvent(new Event('webglcontextrestored'))
    expect(paint).toHaveBeenCalledTimes(1)
    // What is left in the canvas is wiped, not painted over.
    canvas.picture = 'remains'
    expect(texture.image).toBe(canvas)
    expect(texture.image).toBe(canvas)
    expect(canvas.picture).toBe('painted')
    expect(paint).toHaveBeenCalledTimes(2)
  })

  it('in Safari, paints again what an earlier scene painted: it may have been emptied while no scene was open', async () => {
    const { canvas, distrustOldPaint, texture } = await browser(false)
    canvas.picture = ''
    distrustOldPaint()
    expect(texture.image).toBe(canvas)
    expect(canvas.picture).toBe('painted')
  })

  it('in Chrome, leaves the pictures of an earlier scene alone', async () => {
    const { canvas, distrustOldPaint, paint, texture } = await browser(true)
    distrustOldPaint()
    expect(texture.image).toBe(canvas)
    expect(paint).toHaveBeenCalledOnce()
  })
})
