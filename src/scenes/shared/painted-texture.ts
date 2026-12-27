import { CanvasTexture, SRGBColorSpace } from 'three'

/** True in a browser that says nothing when it empties a 2D canvas: Safari, and with it every browser on an iPhone. */
const SILENT = typeof window !== 'undefined' && !('oncontextrestored' in HTMLElement.prototype)

/** How often the canvases may have been emptied there. It does tell a 3D scene that it has come back. */
let losses = 0
if (SILENT) window.addEventListener('webglcontextrestored', () => losses++, true)

/**
 * For a 3D scene to call as it opens. On a page without one nothing is told, so whatever an earlier scene
 * painted may be gone: it is painted again before it is next sent up.
 */
export function distrustOldPaint(): void {
  if (SILENT) losses++
}

/**
 * A texture painted in code instead of loaded from a file. When a browser's graphics process dies and
 * comes back, three.js sends every texture up again, but by then a canvas is empty: it is painted once
 * more, or the town would stay black until a reload. So `paint` has to draw the same picture each time.
 */
export function paintedTexture(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  const context = canvas.getContext('2d')
  if (!context) return texture

  let paintedAt = 0
  const repaint = () => {
    paintedAt = losses
    // Setting the size wipes the canvas clean. Without it Safari goes on painting an emptied canvas in wrong colours.
    canvas.width = width
    canvas.height = height
    paint(context)
  }
  repaint()

  // Chrome tells the canvas itself. In a tab in the background that is after the scene is back, so send it up again.
  canvas.addEventListener('contextrestored', () => {
    repaint()
    texture.needsUpdate = true
  })
  // Safari does not, so there it is painted again when three.js next asks for the picture to send it up.
  Object.defineProperty(texture.source, 'data', {
    get: () => {
      if (paintedAt !== losses) repaint()
      return canvas
    },
  })
  return texture
}
