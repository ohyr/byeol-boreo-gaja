import type { ThreeElements } from '@react-three/fiber'
import type { Material } from 'three'
import { LINE_MATERIAL, type Outlined } from './parts'

type PartProps = Omit<ThreeElements['group'], 'children'> & {
  shape: Outlined
  material: Material
}

/** One piece of the mascot with its ink outline. Move it by the group: `position`, `rotation`, `ref`. */
export function Part({ shape, material, ...group }: PartProps) {
  return (
    <group {...group}>
      <mesh geometry={shape.fill} material={material} castShadow />
      <mesh geometry={shape.hull} material={LINE_MATERIAL} />
    </group>
  )
}
