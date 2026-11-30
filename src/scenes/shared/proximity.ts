/** Something the player can walk up to: a spot on the floor and how close counts as "there". */
export interface ProximityPoint {
  id: string
  x: number
  z: number
  radius: number
}

/** The point the position (x, z) is inside of, or null. When several overlap, the nearest wins. */
export function nearestPoint(points: readonly ProximityPoint[], x: number, z: number): string | null {
  let nearest: string | null = null
  let best = Infinity
  for (const point of points) {
    const dx = point.x - x
    const dz = point.z - z
    const distance = dx * dx + dz * dz
    if (distance <= point.radius * point.radius && distance < best) {
      best = distance
      nearest = point.id
    }
  }
  return nearest
}
