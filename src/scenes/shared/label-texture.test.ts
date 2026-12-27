import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeLabelTexture } from './label-texture'

const sign = { width: 64, height: 32, lines: [{ text: '천문대 →', size: 20 }] }

/** A page whose web font is still on its way, or all there. `arrive` brings in what was on its way. */
function page(status: FontFaceSetLoadStatus) {
  const canvas = Object.assign(new EventTarget(), { getContext: () => ({ fillText: vi.fn() }) })
  let arrive = () => {}
  const ready = new Promise<void>((resolve) => {
    arrive = resolve
  })
  vi.stubGlobal('document', { createElement: () => canvas, fonts: { status, ready } })
  return { arrive }
}

/** Sends the sign up as three.js does, then lets everything that was waiting have its turn. */
async function sendUp(texture: ReturnType<typeof makeLabelTexture>) {
  expect(texture.image).toBeDefined()
  await new Promise((resolve) => setTimeout(resolve))
}

afterEach(() => vi.unstubAllGlobals())

describe('a sign with writing on it', () => {
  it('is sent up again when letters that were still on their way have come', async () => {
    const { arrive } = page('loading')
    const texture = makeLabelTexture(sign)
    const sent = texture.version
    await sendUp(texture)
    expect(texture.version).toBe(sent)

    arrive()
    await new Promise((resolve) => setTimeout(resolve))
    expect(texture.version).toBeGreaterThan(sent)
  })

  it('goes up once when its letters were there', async () => {
    const { arrive } = page('loaded')
    arrive()
    const texture = makeLabelTexture(sign)
    const sent = texture.version
    await sendUp(texture)
    expect(texture.version).toBe(sent)
  })
})
