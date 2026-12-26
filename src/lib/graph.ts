export type Point = { x: number; y: number };

/** Evenly spaced on an ellipse, starting at the top. Stable for a given order of ids. */
export function circleLayout(ids: string[], width: number, height: number, margin = 60): Map<string, Point> {
  const center = { x: width / 2, y: height / 2 };
  if (ids.length === 1) return new Map([[ids[0], center]]);
  return new Map(ids.map((id, i) => {
    const angle = (i / ids.length) * Math.PI * 2 - Math.PI / 2;
    return [id, { x: center.x + Math.cos(angle) * (width / 2 - margin), y: center.y + Math.sin(angle) * (height / 2 - margin) }];
  }));
}

/** Bows parallel edges apart so several relationships between one pair stay readable. */
export function edgeCurve(a: Point, b: Point, index: number, count: number): { path: string; label: Point } {
  const offset = (index - (count - 1) / 2) * 44;
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  const control = { x: (a.x + b.x) / 2 + normal.x * offset, y: (a.y + b.y) / 2 + normal.y * offset };
  return {
    path: `M ${a.x} ${a.y} Q ${control.x} ${control.y} ${b.x} ${b.y}`,
    label: { x: (a.x + 2 * control.x + b.x) / 4, y: (a.y + 2 * control.y + b.y) / 4 },
  };
}
