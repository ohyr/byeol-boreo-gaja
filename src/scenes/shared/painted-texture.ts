import { CanvasTexture, SRGBColorSpace } from 'three'

/**
 * A texture painted in code instead of loaded from a file. When a browser's graphics process dies and comes back,
 * three.js sends every texture up again, but by then the canvases are empty, and the town would stay black until a
 * reload. So the picture is painted each time it is sent up, and `paint` has to draw the same one each time.
 */
export function paintedTexture(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const context = canvas.getContext('2d')
  if (!context) return texture

  // three.js asks for the picture only to send it up, but then a few times in a row: painting it once is enough.
  let painted = false
  Object.defineProperty(texture.source, 'data', {
    get: () => {
      if (!painted) {
        painted = true
        queueMicrotask(() => (painted = false))
        // Setting the size wipes the canvas clean. Without it Safari goes on painting an emptied canvas in wrong colours.
        canvas.width = width
        canvas.height = height
        paint(context)
      }
      return canvas
    },
  })
  // In a tab in the background Chrome gives the canvas back only after the scene, so the picture has to go up once more.
  canvas.addEventListener('contextrestored', () => {
    texture.needsUpdate = true
  })
  return texture
}
