interface Body {
  code_name: string
  planet_chinese: string
  planet_english?: string
  longitude: number
  house_id: number
}

interface Cusp {
  house_id: number
  longitude: number
}

const AXES: Record<string, number> = {
  ASC: 1, ASCENDANT: 1, 上升: 1, 上升点: 1,
  DSC: 7, DESC: 7, DESCENDANT: 7, 下降: 7, 下降点: 7,
  MC: 10, MIDHEAVEN: 10, MEDIUMCOELI: 10, 中天: 10, 天顶: 10,
  IC: 4, IMUMCOELI: 4, NADIR: 4, 天底: 4,
}
const EPS = 1e-6
const normalize = (angle: number) => ((angle % 360) + 360) % 360

function axisHouse(body: Body): number | undefined {
  for (const key of [body.code_name, body.planet_english, body.planet_chinese]) {
    const id = AXES[String(key ?? '').toUpperCase().replace(/[\s_-]/g, '')]
    if (id) return id
  }
  return undefined
}

// Match the App's sector layout. Reserve cusp labels before placing movable bodies.
export function resolvePlanetAngles(planets: Body[], houses: Cusp[]): Record<string, number> {
  const angles: Record<string, number> = {}
  if (!planets.length) return angles
  const cusps = new Map(houses.map(h => [h.house_id, normalize(h.longitude)]))
  const ranges = new Map<number, { start: number, width: number }>()
  cusps.forEach((start, id) => {
    const end = cusps.get(id % 12 + 1)
    if (end !== undefined && end !== start) ranges.set(id, { start, width: normalize(end - start) })
  })
  const movable: Body[] = []
  for (const body of planets) {
    const id = axisHouse(body)
    if (id) angles[body.code_name] = cusps.get(id) ?? normalize(body.longitude)
    else movable.push(body)
  }
  if (!movable.length) return angles
  const anchors = [...new Set(Object.values(angles))].sort((a, b) => a - b)
  const gaps = anchors.map((a, i) => (anchors[i + 1] ?? anchors[0] + 360) - a)
  movable.sort((a, b) => normalize(a.longitude) - normalize(b.longitude)
    || String(a.code_name).localeCompare(String(b.code_name)))

  let spacing = Math.min(9.45, 360 / planets.length)
  const capacity = (gap: number, step: number) => Math.max(0, Math.floor((gap + EPS) / step) - 1)
  if (anchors.length) {
    const fits = (step: number) => gaps.reduce((sum, gap) => sum + capacity(gap, step), 0) >= movable.length
    if (!fits(spacing)) {
      let low = 0
      let high = spacing
      for (let i = 0; i < 48; i++) {
        const mid = (low + high) / 2
        if (fits(mid)) low = mid
        else high = mid
      }
      spacing = low
    }
  }

  const origin = normalize(movable[0].longitude - (anchors.length ? spacing : 0))
  const unwrap = (angle: number) => origin + normalize(angle - origin)
  const slots: number[] = []
  if (anchors.length) {
    anchors.forEach((a, i) => {
      const count = capacity(gaps[i], spacing)
      for (let j = 1; j <= count; j++) slots.push(unwrap(a + j * spacing))
    })
    slots.sort((a, b) => a - b)
  } else {
    const count = Math.floor(360 / spacing + EPS)
    for (let i = 0; i < count; i++) slots.push(origin + i * spacing)
  }

  // Ordered assignment: one slot per label, minimizing house changes before displacement.
  const slotHouses = slots.map(angle => {
    for (const [id, range] of ranges) {
      if (normalize(angle - range.start) < range.width) return id
    }
    return undefined
  })
  const penalty = 360 * movable.length + 1
  const take = movable.map(() => Array<boolean>(slots.length).fill(false))
  let costs = Array<number>(slots.length + 1).fill(0)
  movable.forEach((body, i) => {
    const next = [Infinity]
    const target = unwrap(body.longitude)
    slots.forEach((slot, j) => {
      const cost = costs[j] + Math.abs(target - slot) + (slotHouses[j] === body.house_id ? 0 : penalty)
      take[i][j] = cost < next[j]
      next.push(Math.min(cost, next[j]))
    })
    costs = next
  })
  let j = slots.length - 1
  for (let i = movable.length - 1; i >= 0; i--) {
    while (j >= 0 && !take[i][j]) j--
    angles[movable[i].code_name] = normalize(slots[j--])
  }

  // Move back toward true longitudes within the space left by both neighbours.
  if (planets.length === 1) return angles
  for (let pass = 0; pass < 24; pass++) {
    movable.sort((a, b) => angles[a.code_name] - angles[b.code_name])
    if (pass % 2) movable.reverse()
    let changed = false
    for (const body of movable) {
      const current = angles[body.code_name]
      let low = -360
      let high = 360
      for (const [code, other] of Object.entries(angles)) {
        if (code === String(body.code_name)) continue
        const delta = normalize(other - current)
        low = Math.max(low, delta - 360 + spacing)
        high = Math.min(high, delta - spacing)
      }
      if (low > high) continue
      const range = ranges.get(body.house_id)
      if (range && normalize(body.longitude - range.start) <= range.width + EPS) {
        const start = -normalize(current - range.start)
        if (start <= high && start + range.width >= low) {
          low = Math.max(low, start)
          high = Math.min(high, start + range.width)
        }
      }
      const preferred = normalize(body.longitude - current + 180) - 180
      const shift = Math.max(low, Math.min(high, preferred))
      if (Math.abs(shift) <= EPS) continue
      angles[body.code_name] = normalize(current + shift)
      changed = true
    }
    if (!changed) break
  }
  return angles
}
