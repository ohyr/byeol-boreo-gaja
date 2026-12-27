import type { Texture } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { paintedTexture } from './painted-texture'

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

const paint = vi.fn((context: unknown) => {
  ;(context as FakeCanvas).picture += 'painted'
})

/** Asks for the picture as three.js does when it sends a texture up: a few times in a row. */
async function sendUp(texture: Texture): Promise<FakeCanvas> {
  const canvas: unknown = texture.image
  expect(texture.image).toBe(canvas)
  await Promise.resolve()
  return canvas as FakeCanvas
}

beforeEach(() => {
  paint.mockClear()
  vi.stubGlobal('document', { createElement: () => new FakeCanvas() })
})
afterEach(() => vi.unstubAllGlobals())

describe('paintedTexture', () => {
  it('is painted once when it is sent up, on a canvas of the size asked for', async () => {
    const canvas = await sendUp(paintedTexture(64, 32, paint))
    expect(canvas.size).toEqual({ width: 64, height: 32 })
    expect(canvas.picture).toBe('painted')
    expect(paint).toHaveBeenCalledOnce()
  })

  it('is painted again when it is sent up again: the browser may have emptied the canvas in between', async () => {
    const texture = paintedTexture(64, 32, paint)
    const canvas = await sendUp(texture)
    // Whatever is left in the canvas is wiped, not painted over.
    canvas.picture = 'remains'
    await sendUp(texture)
    expect(canvas.picture).toBe('painted')
  })

  it('is sent up again when the browser gives the canvas back', async () => {
    const texture = paintedTexture(64, 32, paint)
    const canvas = await sendUp(texture)
    const sent = texture.version
    canvas.dispatchEvent(new Event('contextrestored'))
    expect(texture.version).toBeGreaterThan(sent)
  })
})
