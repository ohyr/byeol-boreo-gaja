// Who counts as one visitor for the server's limits.
//
// There are no accounts, so the best the server can do is the address a request came from. An IPv4
// address counts as it is. An IPv6 address counts by its /64 network: a home or a phone is usually
// given a whole /64, so counting single addresses would let one machine be thousands of visitors.
//
// Where the address comes from is the server's business: on Cloudflare it is the CF-Connecting-IP
// header, which Cloudflare sets itself; elsewhere it is the socket's own address, or whatever the
// proxy in front vouches for.

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

/** The canonical form of an IPv4 address, or null if it is not one. */
function ipv4(text: string): string | null {
  const match = IPV4.exec(text)
  if (!match) return null
  const parts = match.slice(1).map(Number)
  return parts.every((part) => part <= 255) ? parts.join('.') : null
}

/** The eight groups of an IPv6 address, without leading zeros, or null if it is not one. */
function ipv6Groups(input: string): string[] | null {
  let text = input.toLowerCase()
  const zone = text.indexOf('%')
  if (zone >= 0) text = text.slice(0, zone)

  // A dotted IPv4 tail (as in ::ffff:192.0.2.1) stands for the last two groups.
  const tail = /:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(text)
  if (tail?.[1]) {
    const dotted = ipv4(tail[1])
    if (!dotted) return null
    const [a = 0, b = 0, c = 0, d = 0] = dotted.split('.').map(Number)
    text = `${text.slice(0, -tail[1].length)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`
  }

  const halves = text.split('::')
  if (halves.length > 2) return null
  const head = halves[0] ? halves[0].split(':') : []
  const rest = halves.length === 2 ? (halves[1] ? halves[1].split(':') : []) : null
  let groups: string[]
  if (rest === null) {
    groups = head
  } else {
    // "::" stands for at least one group of zeros.
    if (head.length + rest.length > 7) return null
    groups = [...head, ...Array<string>(8 - head.length - rest.length).fill('0'), ...rest]
  }
  if (groups.length !== 8 || !groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null
  return groups.map((group) => parseInt(group, 16).toString(16))
}

/** Everyone whose address is missing or makes no sense: together they count as one visitor. */
export const UNKNOWN = 'unknown'

/**
 * The part of a client's address that stands for one visitor: an IPv4 address whole, an IPv6
 * address by its /64 network.
 */
export function addressKey(ip: string | null | undefined): string {
  const text = ip?.trim() ?? ''
  if (text === '') return UNKNOWN
  if (!text.includes(':')) return ipv4(text) ?? UNKNOWN
  const groups = ipv6Groups(text)
  if (!groups) return UNKNOWN
  // An IPv4 address written the IPv6 way (::ffff:a.b.c.d) is still that IPv4 address.
  if (groups.slice(0, 5).every((group) => group === '0') && groups[5] === 'ffff') {
    const high = parseInt(groups[6] ?? '0', 16)
    const low = parseInt(groups[7] ?? '0', 16)
    return [high >> 8, high & 255, low >> 8, low & 255].join('.')
  }
  return `${groups.slice(0, 4).join(':')}::/64`
}
