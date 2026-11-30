import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EXHIBITS, HANGINGS, MUSEUM_MODEL_URLS } from '@/scenes/museum/layout'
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

describe('gallery', () => {
  it('hangs every picture exactly once', () => {
    expect(HANGINGS.map((hanging) => hanging.id).sort()).toEqual(PICTURES.map((picture) => picture.id).sort())
    expect(PICTURE_BY_ID.size).toBe(10)
  })

  it.each(PICTURES.map((picture) => picture.src))('%s has been built into public/', (src) => {
    expect(built(src)).toBe(true)
  })
})
