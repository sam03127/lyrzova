export interface WordBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface ConstellationPoint {
  x: number;
  y: number;
}

export interface ConstellationConnection {
  from: number;
  to: number;
  path: string;
  start: ConstellationPoint;
  end: ConstellationPoint;
}

function center(bounds: WordBounds): ConstellationPoint {
  return {
    x: (bounds.left + bounds.right) / 2,
    y: (bounds.top + bounds.bottom) / 2,
  };
}

function anchor(bounds: WordBounds, toward: ConstellationPoint, gap: number): ConstellationPoint {
  const origin = center(bounds);
  const dx = toward.x - origin.x;
  const dy = toward.y - origin.y;
  if (Math.abs(dx) + Math.abs(dy) < 0.001) return origin;
  const halfWidth = Math.max(1, (bounds.right - bounds.left) / 2 + gap);
  const halfHeight = Math.max(1, (bounds.bottom - bounds.top) / 2 + gap);
  const scale = Math.min(
    Math.abs(dx) < 0.001 ? Number.POSITIVE_INFINITY : halfWidth / Math.abs(dx),
    Math.abs(dy) < 0.001 ? Number.POSITIVE_INFINITY : halfHeight / Math.abs(dy),
  );
  return { x: origin.x + dx * scale, y: origin.y + dy * scale };
}

function inside(point: ConstellationPoint, bounds: WordBounds, padding: number): boolean {
  return point.x > bounds.left - padding
    && point.x < bounds.right + padding
    && point.y > bounds.top - padding
    && point.y < bounds.bottom + padding;
}

function makeRoute(
  bounds: WordBounds[],
  from: number,
  to: number,
  bendSign: number,
): ConstellationConnection | null {
  const fromCenter = center(bounds[from]);
  const toCenter = center(bounds[to]);
  const dx = toCenter.x - fromCenter.x;
  const dy = toCenter.y - fromCenter.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return null;

  const start = anchor(bounds[from], toCenter, 7);
  const end = anchor(bounds[to], fromCenter, 7);
  const perpendicularX = -dy / distance;
  const perpendicularY = dx / distance;
  const obstacles = bounds.filter((_, index) => index !== from && index !== to);
  const firstBend = 0.12 + ((from * 3 + to * 5) % 3) * 0.06;

  for (const bend of [firstBend, 0.3, 0.42, 0.18, 0.56, 0]) {
    const offset = bend * distance * bendSign;
    const control = {
      x: (start.x + end.x) / 2 + perpendicularX * offset,
      y: (start.y + end.y) / 2 + perpendicularY * offset,
    };
    let blocked = false;
    for (let step = 1; step < 32 && !blocked; step += 1) {
      const t = step / 32;
      const inverse = 1 - t;
      const point = {
        x: inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x,
        y: inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y,
      };
      blocked = obstacles.some((obstacle) => inside(point, obstacle, 5));
    }
    if (!blocked) {
      const number = (value: number) => Number(value.toFixed(1));
      return {
        from,
        to,
        start,
        end,
        path: `M ${number(start.x)} ${number(start.y)} Q ${number(control.x)} ${number(control.y)} ${number(end.x)} ${number(end.y)}`,
      };
    }
  }
  return null;
}

/** Connect measured word boxes with short, curved paths that stay clear of other words. */
export function createConstellationConnections(bounds: WordBounds[], seed: number): ConstellationConnection[] {
  if (bounds.length < 2) return [];
  const connected = new Set([0]);
  const connections: ConstellationConnection[] = [];

  while (connected.size < bounds.length) {
    const candidates: Array<{ from: number; to: number; distance: number }> = [];
    for (const from of connected) {
      for (let to = 0; to < bounds.length; to += 1) {
        if (connected.has(to)) continue;
        const a = center(bounds[from]);
        const b = center(bounds[to]);
        candidates.push({ from, to, distance: Math.hypot(a.x - b.x, a.y - b.y) });
      }
    }
    candidates.sort((a, b) => a.distance - b.distance);

    let selected: ConstellationConnection | null = null;
    for (const candidate of candidates) {
      const bendSign = (seed + candidate.from + candidate.to) % 2 === 0 ? 1 : -1;
      selected = makeRoute(bounds, candidate.from, candidate.to, bendSign)
        ?? makeRoute(bounds, candidate.from, candidate.to, -bendSign);
      if (selected) break;
    }
    if (!selected) break;
    connections.push(selected);
    connected.add(selected.to);
  }

  return connections;
}
