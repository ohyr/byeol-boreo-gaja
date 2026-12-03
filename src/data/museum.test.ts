import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { HALF_LENGTH, HALF_WIDTH, PANEL, PANELS, SUN_PATCHES, type Box } from '@/scenes/museum/gallery-room'
import {
  EXHIBITS,
  GALAXY_URL,
  GALLERY_ELEVATORS,
  GALLERY_PORTAL_SPAWN,
  GALLERY_SPAWN,
  HANGINGS,
  MUSEUM_MODEL_URLS,
  SPACE_SHIP_URL,
} from '@/scenes/museum/layout'
import { PICTURE_BY_ID, PICTURES } from './gallery'
import { TELESCOPE_BY_ID, TELESCOPES } from './telescopes'

const publicDir = resolve(import.meta.dirname, '../../public')
const built = (url: string) => existsSync(resolve(publicDir, `.${url}`))

/** Whether a point on the floor is under a box, with `margin` to spare around it. */
function under(box: Box, x: number, z: number, margin = 0): boolean {
  return Math.abs(x - box.position[0]) < box.size[0] / 2 + margin && Math.abs(z - box.position[2]) < box.size[2] / 2 + margin
}

describe('telescope hall', () => {
  it('shows every telescope that has a description, and only those', () => {
    expect(EXHIBITS.map((exhibit) => exhibit.id).sort()).toEqual(TELESCOPES.map((telescope) => telescope.id).sort())
    for (const exhibit of EXHIBITS) expect(TELESCOPE_BY_ID[exhibit.id].body.length).toBeGreaterThan(0)
  })

  it.each(MUSEUM_MODEL_URLS)('%s has been built into public/ (run `pnpm assets` if not)', (url) => {
    expect(built(url)).toBe(true)
  })
})

describe('the scene behind the picture', () => {
  it('has its models built, and exactly one picture leads there', () => {
    expect(built(GALAXY_URL)).toBe(true)
    expect(built(SPACE_SHIP_URL)).toBe(true)
    expect(PICTURES.filter((picture) => picture.portal).map((picture) => picture.id)).toEqual(['rubin-galaxy'])
  })
})

describe('gallery', () => {
  it('hangs every picture exactly once', () => {
    expect(HANGINGS.map((hanging) => hanging.id).sort()).toEqual(PICTURES.map((picture) => picture.id).sort())
    expect(PICTURE_BY_ID.size).toBe(10)
  })

  it.each(PICTURES.map((picture) => picture.src))('%s has been built into public/', (src) => {
    expect(built(src)).toBe(true)
  })

  it('lets people out of a lift, with another one at the far end', () => {
    const ends = GALLERY_ELEVATORS.map((lift) => lift.position[2]).sort((a, b) => a - b)
    expect(ends.length).toBe(2)
    expect(ends[0]).toBeLessThan(Math.min(...HANGINGS.map((hanging) => hanging.position[2])))
    expect(ends[1]).toBeGreaterThan(Math.max(...HANGINGS.map((hanging) => hanging.position[2])))
    // The visitor stands between the near lift and the first pictures.
    expect(GALLERY_SPAWN[2]).toBeLessThan(ends[1] ?? 0)
    expect(GALLERY_SPAWN[2]).toBeGreaterThan(Math.max(...HANGINGS.map((hanging) => hanging.position[2])))
  })

  it('credits every picture', () => {
    expect(PICTURES.filter((picture) => !picture.credit).map((picture) => picture.id)).toEqual([])
  })
})

describe('gallery room', () => {
  it('stands a panel right behind every picture, clear of the walls', () => {
    expect(PANELS.length).toBe(HANGINGS.length)
    HANGINGS.forEach((hanging, index) => {
      const panel = PANELS[index]
      if (!panel) throw new Error('no panel')
      const front = panel.position[2] + panel.size[2] / 2
      expect(panel.position[0]).toBe(hanging.position[0])
      expect(hanging.position[2] - front).toBeGreaterThan(0)
      expect(hanging.position[2] - front).toBeLessThan(0.05)
      expect(Math.abs(panel.position[0]) + panel.size[0] / 2).toBeLessThan(HALF_WIDTH - 2)
      // the caption under the picture is on the panel too
      expect(hanging.captionY - 0.75).toBeGreaterThan(0.35)
    })
  })

  it.each(HANGINGS)('$id fits on its panel', async (hanging) => {
    const picture = PICTURE_BY_ID.get(hanging.id)
    if (!picture) throw new Error('no picture')
    const { width = 1, height = 1 } = await sharp(resolve(publicDir, `.${picture.src}`)).metadata()
    // the same fitting as the scene does: as large as the box allows, in the picture's own proportions
    const aspect = width / height
    const [boxWidth, boxHeight] = hanging.box
    const hung = aspect > boxWidth / boxHeight ? [boxWidth, boxWidth / aspect] : [boxHeight * aspect, boxHeight]
    expect((hung[0] ?? 0) + 0.3).toBeLessThan(PANEL.width - 0.5)
    expect(hanging.position[1] + (hung[1] ?? 0) / 2 + 0.15).toBeLessThan(PANEL.height - 0.3)
  })

  it('has the lifts against its end walls and everyone arriving on open floor', () => {
    for (const lift of GALLERY_ELEVATORS) {
      expect(Math.abs(lift.position[2])).toBeLessThan(HALF_LENGTH)
      // its back, half its depth behind it, is at the wall
      expect(HALF_LENGTH - Math.abs(lift.position[2])).toBeCloseTo(3.15 / 2, 1)
    }
    for (const [x, , z] of [GALLERY_SPAWN, GALLERY_PORTAL_SPAWN]) {
      expect(Math.abs(x)).toBeLessThan(HALF_WIDTH - 2)
      expect(Math.abs(z)).toBeLessThan(HALF_LENGTH - 2)
      expect(PANELS.some((panel) => under(panel, x, z, 2))).toBe(false)
    }
  })

  it('keeps the sunlight on the floor inside the hall and off the panels', () => {
    expect(SUN_PATCHES.length).toBeGreaterThan(0)
    for (const patch of SUN_PATCHES) {
      for (const [x, z] of patch) {
        expect(Math.abs(x)).toBeLessThan(HALF_WIDTH)
        expect(Math.abs(z)).toBeLessThan(HALF_LENGTH)
        expect(PANELS.some((panel) => under(panel, x, z))).toBe(false)
      }
    }
  })
})
