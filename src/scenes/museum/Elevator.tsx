import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { ClickTarget } from '@/scenes/shared/ClickTarget'
import type { Placement } from '@/scenes/shared/placement'
import { usePlacedModel } from '@/scenes/shared/usePlacedModel'
import { useMuseumStore } from '@/store/museum'

/** The lift between the two floors: a solid box you click, or walk up to, to change floors. */
export function Elevator({ placement }: { placement: Placement }) {
  const { object, center, size } = usePlacedModel(placement)
  const activate = useMuseumStore((state) => state.activate)

  return (
    <>
      <primitive object={object} />
      <RigidBody type="fixed" colliders={false} position={[center.x, center.y, center.z]}>
        <CuboidCollider args={[size.x / 2, size.y / 2, size.z / 2]} />
      </RigidBody>
      <ClickTarget position={[center.x, center.y, center.z]} onActivate={() => activate('elevator')}>
        <boxGeometry args={[size.x + 0.4, size.y, size.z + 0.4]} />
      </ClickTarget>
    </>
  )
}
