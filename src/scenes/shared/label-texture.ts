import { CanvasTexture, SRGBColorSpace } from 'three'

export interface LabelLine {
  text: string
  /** Font size in canvas pixels. */
  size: number
  weight?: number
  color?: string
}

export interface LabelOptions {
  /** Canvas size in pixels; keep the ratio of the plane it goes on. */
  width: number
  height: number
  lines: readonly LabelLine[]
  background?: string
  color?: string
  align?: 'left' | 'center'
  padding?: number
}

const FONT = "'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif"

/**
 * Text drawn on a 2D canvas and used as a texture: signs and captions inside the 3D scenes.
 * It needs no font files of its own and handles Korean, unlike the SDF fonts the 2022 scenes
 * fetched from another site.
 */
export function makeLabelTexture({ width, height, lines, background, color = '#111827', align = 'center', padding = 24 }: LabelOptions): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context) {
    if (background) {
      context.fillStyle = background
      context.fillRect(0, 0, width, height)
    }
    const lineHeight = 1.3
    const total = lines.reduce((sum, line) => sum + line.size * lineHeight, 0)
    let y = (height - total) / 2
    context.textBaseline = 'top'
    context.textAlign = align
    for (const line of lines) {
      context.font = `${line.weight ?? 500} ${line.size}px ${FONT}`
      context.fillStyle = line.color ?? color
      context.fillText(line.text, align === 'center' ? width / 2 : padding, y + (line.size * (lineHeight - 1)) / 2, width - padding * 2)
      y += line.size * lineHeight
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export interface TagTexture {
  texture: CanvasTexture
  /** Canvas size in pixels; the tag is exactly as wide as its text needs. */
  width: number
  height: number
}

/** A short piece of text on a dark pill, sized to fit: the name floating over another visitor's head. */
export function makeTagTexture(text: string, { size = 44, color = '#ffffff', background = 'rgba(11, 16, 38, 0.78)' } = {}): TagTexture {
  const canvas = document.createElement('canvas')
  const font = `600 ${size}px ${FONT}`
  const measure = canvas.getContext('2d')
  if (measure) measure.font = font
  const height = Math.round(size * 1.7)
  const width = Math.ceil((measure?.measureText(text).width ?? size * text.length) + size * 1.3)
  // Resizing a canvas resets its context, so the font is set again below.
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (context) {
    context.fillStyle = background
    context.beginPath()
    context.roundRect(0, 0, width, height, height / 2)
    context.fill()
    context.font = font
    context.fillStyle = color
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, width / 2, height / 2 + size * 0.04)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return { texture, width, height }
}
