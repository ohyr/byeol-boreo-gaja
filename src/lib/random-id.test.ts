import { describe, expect, it } from 'vitest'
import { parseClientMessage } from '@/realtime/protocol'
import { randomId } from './random-id'

describe('randomId', () => {
  it('is different every time, and good enough for the key a tab comes back with', () => {
    const key = randomId()
    expect(key).toMatch(/^[0-9a-f]{32}$/)
    expect(randomId()).not.toBe(key)
    expect(parseClientMessage(JSON.stringify({ t: 'hello', nickname: '별지기', key }))).toMatchObject({ key })
  })
})
