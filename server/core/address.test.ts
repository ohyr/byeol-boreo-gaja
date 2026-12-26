import { describe, expect, it } from 'vitest'
import { addressKey } from './address.ts'

describe('addressKey', () => {
  it('keeps an IPv4 address whole, in its usual form', () => {
    expect(addressKey('203.0.113.9')).toBe('203.0.113.9')
    expect(addressKey(' 203.0.113.9 ')).toBe('203.0.113.9')
    expect(addressKey('203.000.113.009')).toBe('203.0.113.9')
  })

  it('counts an IPv6 address by its /64 network', () => {
    const one = addressKey('2001:db8:aaaa:bbbb:1:2:3:4')
    expect(one).toBe('2001:db8:aaaa:bbbb::/64')
    expect(addressKey('2001:0DB8:AAAA:BBBB:ffff:ffff:ffff:ffff')).toBe(one)
    expect(addressKey('2001:db8:aaaa:bbbb::1')).toBe(one)
    expect(addressKey('2001:db8:aaaa:bbbc::1')).not.toBe(one)
  })

  it('reads every way of shortening an IPv6 address', () => {
    expect(addressKey('::1')).toBe('0:0:0:0::/64')
    expect(addressKey('::')).toBe('0:0:0:0::/64')
    expect(addressKey('2001:db8::')).toBe('2001:db8:0:0::/64')
    expect(addressKey('fe80::1%en0')).toBe('fe80:0:0:0::/64')
    expect(addressKey('64:ff9b::192.0.2.33')).toBe('64:ff9b:0:0::/64')
  })

  it('treats an IPv4 address written the IPv6 way as that IPv4 address', () => {
    expect(addressKey('::ffff:192.0.2.1')).toBe('192.0.2.1')
    expect(addressKey('::ffff:c000:201')).toBe('192.0.2.1')
  })

  it('puts anything unreadable together as one unknown visitor', () => {
    for (const bad of [null, undefined, '', '   ', 'localhost', '256.1.1.1', '1.2.3', '1:2:3', '1::2::3', '1:2:3:4:5:6:7:8:9', '::12345', '1:2:3:4:5:6:7::8', 'g::1', '::ffff:999.0.0.1']) {
      expect(addressKey(bad)).toBe('unknown')
    }
  })
})
