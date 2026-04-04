/**
 * Calculate image dimensions such that both images have equal rendered area,
 * fitting within the available viewport space.
 *
 * Given:
 *   W = total available width (for both images + gap)
 *   H = max available height
 *   r1 = aspect ratio of image 1 (width / height)
 *   r2 = aspect ratio of image 2 (width / height)
 *   gap = horizontal gap between images
 *
 * For a target area A:
 *   w = sqrt(A * r), h = sqrt(A / r)
 *
 * Constraints:
 *   sqrt(A*r1) + sqrt(A*r2) + gap <= W  →  A <= ((W - gap) / (sqrt(r1) + sqrt(r2)))²
 *   sqrt(A/r1) <= H                     →  A <= H² * r1
 *   sqrt(A/r2) <= H                     →  A <= H² * r2
 *
 * A = min of the three constraints.
 */
export function calculateEqualArea(
  totalWidth: number,
  maxHeight: number,
  r1: number,
  r2: number,
  gap: number,
): { w1: number; h1: number; w2: number; h2: number } {
  const availableWidth = totalWidth - gap;
  if (availableWidth <= 0 || maxHeight <= 0) {
    return { w1: 0, h1: 0, w2: 0, h2: 0 };
  }

  const sqrtR1 = Math.sqrt(r1);
  const sqrtR2 = Math.sqrt(r2);

  const aFromWidth = (availableWidth / (sqrtR1 + sqrtR2)) ** 2;
  const aFromH1 = maxHeight ** 2 * r1;
  const aFromH2 = maxHeight ** 2 * r2;

  const area = Math.min(aFromWidth, aFromH1, aFromH2);

  return {
    w1: Math.sqrt(area * r1),
    h1: Math.sqrt(area / r1),
    w2: Math.sqrt(area * r2),
    h2: Math.sqrt(area / r2),
  };
}
