/**
 * Calculate image dimensions such that both images have equal rendered area,
 * fitting within the available viewport space.
 *
 * For a target area A:
 *   w = sqrt(A * r), h = sqrt(A / r)
 */

interface Dimensions {
  w1: number;
  h1: number;
  w2: number;
  h2: number;
}

/** Side-by-side: both images share a row. */
export function calculateEqualAreaRow(
  totalWidth: number,
  maxHeight: number,
  r1: number,
  r2: number,
  gap: number,
): Dimensions {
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

/** Top-and-bottom: both images share a column. */
export function calculateEqualAreaColumn(
  maxWidth: number,
  totalHeight: number,
  r1: number,
  r2: number,
  gap: number,
): Dimensions {
  const availableHeight = totalHeight - gap;
  if (maxWidth <= 0 || availableHeight <= 0) {
    return { w1: 0, h1: 0, w2: 0, h2: 0 };
  }

  const invSqrtR1 = 1 / Math.sqrt(r1);
  const invSqrtR2 = 1 / Math.sqrt(r2);

  const aFromHeight = (availableHeight / (invSqrtR1 + invSqrtR2)) ** 2;
  const aFromW1 = maxWidth ** 2 / r1;
  const aFromW2 = maxWidth ** 2 / r2;

  const area = Math.min(aFromHeight, aFromW1, aFromW2);

  return {
    w1: Math.sqrt(area * r1),
    h1: Math.sqrt(area / r1),
    w2: Math.sqrt(area * r2),
    h2: Math.sqrt(area / r2),
  };
}
