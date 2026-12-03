import { describe, expect, it } from 'vitest'
import { NICKNAME_MAX_LENGTH } from '../lib/nickname'
import { maskProfanity } from './profanity'
import {
  CHAT_MAX_LENGTH,
  cleanText,
  DEFAULT_POSITION,
  MESSAGE_MAX_BYTES,
  parseClientMessage,
  parseServerMessage,
} from './protocol'
import { CHAT_RATE, fullBucket, takeToken } from './rate-limit'

const send = (message: unknown) => parseClientMessage(JSON.stringify(message))

describe('parseClientMessage', () => {
  it('ignores anything that is not a JSON object with a known type', () => {
    for (const raw of [null, 42, '', 'not json', '[]', '"hi"', '{}', '{"t":"teleport"}']) expect(parseClientMessage(raw)).toBeNull()
  })

  it('ignores oversized messages before parsing them', () => {
    expect(parseClientMessage(JSON.stringify({ t: 'chat', text: 'a'.repeat(MESSAGE_MAX_BYTES) }))).toBeNull()
  })

  describe('hello', () => {
    it('tidies the nickname and keeps a known scarf and hat', () => {
      expect(send({ t: 'hello', nickname: '  별   지기\n', scarf: 'blue', hat: 'witch', p: [4, 3, -60], r: 1.5 })).toEqual({
        t: 'hello',
        nickname: '별 지기',
        scarf: 'blue',
        hat: 'witch',
        p: [4, 3, -60],
        r: 1.5,
      })
    })

    it('falls back to the default scarf, the crown and the starting point when they are missing or wrong', () => {
      expect(send({ t: 'hello', nickname: '별지기', scarf: 'rainbow', hat: { id: 'witch' }, p: 'here' })).toEqual({
        t: 'hello',
        nickname: '별지기',
        scarf: 'yellow',
        hat: 'crown',
        p: DEFAULT_POSITION,
        r: 0,
      })
    })

    it('keeps a well-formed key and drops anything else', () => {
      const hello = { t: 'hello', nickname: '별지기', scarf: 'blue', hat: 'crown', p: [0, 3, 0], r: 0 }
      expect(send({ ...hello, key: '0b9c6e0e-5a51-4c7e-9a3f-2d1f3b6a7c88' })).toMatchObject({ key: '0b9c6e0e-5a51-4c7e-9a3f-2d1f3b6a7c88' })
      expect(send({ ...hello, key: 'short' })).not.toHaveProperty('key')
      expect(send({ ...hello, key: 'x'.repeat(65) })).not.toHaveProperty('key')
      expect(send({ ...hello, key: 1234567890 })).not.toHaveProperty('key')
    })

    it('rejects empty and overlong nicknames', () => {
      expect(send({ t: 'hello', nickname: '   ', scarf: 'blue' })).toBeNull()
      expect(send({ t: 'hello', nickname: '가'.repeat(NICKNAME_MAX_LENGTH + 1), scarf: 'blue' })).toBeNull()
      expect(send({ t: 'hello', nickname: 7, scarf: 'blue' })).toBeNull()
    })
  })

  describe('move', () => {
    it('accepts a position, heading and pace', () => {
      expect(send({ t: 'move', p: [1, 2, -3], r: 0.5, m: 1 })).toEqual({ t: 'move', p: [1, 2, -3], r: 0.5, m: 1 })
    })

    it('rounds positions to centimetres', () => {
      expect(send({ t: 'move', p: [1.23456, -0.004, 7.999], r: 0, m: 0 })).toMatchObject({ p: [1.23, -0, 8] })
    })

    it('pulls positions back inside the world and headings inside one turn', () => {
      const message = send({ t: 'move', p: [99999, -99999, 5], r: Math.PI * 5, m: 2 })
      expect(message).toMatchObject({ t: 'move', p: [800, -200, 5], m: 2 })
      expect(Math.abs((message as { r: number }).r)).toBeLessThanOrEqual(Math.PI + 0.001)
    })

    it('rejects values that are not finite numbers, and unknown paces', () => {
      expect(parseClientMessage('{"t":"move","p":[1,2,null],"r":0,"m":0}')).toBeNull()
      expect(parseClientMessage('{"t":"move","p":[1,2],"r":0,"m":0}')).toBeNull()
      expect(parseClientMessage('{"t":"move","p":[1,2,3],"r":"north","m":0}')).toBeNull()
      expect(send({ t: 'move', p: [1, 2, 3], r: 0, m: 9 })).toBeNull()
      expect(parseClientMessage('{"t":"move","p":[1e999,2,3],"r":0,"m":0}')).toBeNull()
    })
  })

  describe('chat', () => {
    it('tidies the text', () => {
      expect(send({ t: 'chat', text: '  안녕\t\t하세요 \u0007 ' })).toEqual({ t: 'chat', text: '안녕 하세요' })
    })

    it('rejects empty and overlong lines', () => {
      expect(send({ t: 'chat', text: ' \n ' })).toBeNull()
      expect(send({ t: 'chat', text: '가'.repeat(CHAT_MAX_LENGTH + 1) })).toBeNull()
      expect(send({ t: 'chat', text: '가'.repeat(CHAT_MAX_LENGTH) })).not.toBeNull()
    })
  })
})

describe('parseServerMessage', () => {
  it('reads typed objects and nothing else', () => {
    expect(parseServerMessage('{"t":"leave","id":"abc"}')).toEqual({ t: 'leave', id: 'abc' })
    expect(parseServerMessage('pong')).toBeNull()
    expect(parseServerMessage('{"id":"abc"}')).toBeNull()
  })
})

describe('cleanText', () => {
  it('removes control characters and collapses whitespace', () => {
    expect(cleanText('a\u0000b\r\n  c')).toBe('a b c')
  })
})

describe('maskProfanity', () => {
  it('stars out blocked words and leaves the rest alone', () => {
    expect(maskProfanity('와 시발 예쁘다')).toBe('와 ** 예쁘다')
    expect(maskProfanity('What the FUCK')).toBe('What the ****')
    expect(maskProfanity('별이 참 많네요')).toBe('별이 참 많네요')
  })
})

describe('takeToken', () => {
  it('allows a burst, then refuses until time has passed', () => {
    const bucket = fullBucket(CHAT_RATE, 0)
    for (let i = 0; i < CHAT_RATE.burst; i++) expect(takeToken(bucket, CHAT_RATE, 0)).toBe(true)
    expect(takeToken(bucket, CHAT_RATE, 0)).toBe(false)
    expect(takeToken(bucket, CHAT_RATE, 1000)).toBe(false)
    expect(takeToken(bucket, CHAT_RATE, 2100)).toBe(true)
  })

  it('never saves up more than the burst', () => {
    const bucket = fullBucket(CHAT_RATE, 0)
    let allowed = 0
    for (let i = 0; i < 20; i++) if (takeToken(bucket, CHAT_RATE, 3_600_000)) allowed++
    expect(allowed).toBe(CHAT_RATE.burst)
  })

  it('is not fooled by a clock that goes backwards', () => {
    const bucket = fullBucket(CHAT_RATE, 10_000)
    for (let i = 0; i < CHAT_RATE.burst; i++) takeToken(bucket, CHAT_RATE, 10_000)
    expect(takeToken(bucket, CHAT_RATE, 5_000)).toBe(false)
  })
})
