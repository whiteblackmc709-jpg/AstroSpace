/**
 * Clamp a third-person camera boom before it enters terrain. All mutable math
 * objects and the intersection array are supplied by the caller for reuse.
 */
export function resolveCameraClip(
  raycaster,
  collider,
  origin,
  desired,
  out,
  directionScratch,
  intersections = [],
  clearance = 0.42,
  minimumDistance = 0.72
) {
  if (out?.copy && desired) out.copy(desired);
  if (!raycaster?.set || !collider || !origin || !desired ||
      !Number.isFinite(desired.x) || !Number.isFinite(desired.y) || !Number.isFinite(desired.z) ||
      !out?.copy || !directionScratch?.copy) return false;

  directionScratch.copy(desired).sub(origin);
  const distance = directionScratch.length();
  if (!Number.isFinite(distance) || distance <= Math.max(0, minimumDistance)) return false;

  directionScratch.multiplyScalar(1 / distance);
  raycaster.near = Math.min(0.3, distance);
  raycaster.far = distance;
  raycaster.set(origin, directionScratch);

  intersections.length = 0;
  raycaster.intersectObject(collider, true, intersections);
  const hit = intersections[0];
  if (!hit || !Number.isFinite(hit.distance) || hit.distance >= distance) return false;

  const safeDistance = Math.max(
    Math.max(0.2, minimumDistance),
    Math.min(distance, hit.distance - Math.max(0, clearance))
  );
  out.copy(origin).addScaledVector(directionScratch, safeDistance);
  return true;
}
