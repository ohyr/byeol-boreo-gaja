import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EXHIBITS, GALAXY_URL, GALLERY_ELEVATORS, GALLERY_SPAWN, HANGINGS, MUSEUM_MODEL_URLS, SPACE_SHIP_URL } from '@/scenes/museum/layout'
import { PICTURE_BY_ID, PICTURES } from './gallery'
import { TELESCOPE_BY_ID, TELESCOPES } from './telescopes'

const publicDir = resolve(import.meta.dirname, '../../public')
const built = (url: string) => existsSync(resolve(publicDir, `.${url}`))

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
