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
