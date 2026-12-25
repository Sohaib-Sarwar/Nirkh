/**
 * Squarified treemap: split a rectangle so each item's area matches its value
 * and tiles stay as close to square as they can (Bruls, Huizing, van Wijk).
 */
export function treemap(items, width, height) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  if (!total || width <= 0 || height <= 0) return []
  const queue = [...items]
    .sort((a, b) => b.value - a.value)
    .map((item) => ({ ...item, area: (item.value / total) * width * height }))

  const out = []
  let box = { x: 0, y: 0, w: width, h: height }
  const worst = (row, side) => {
    const sum = row.reduce((s, r) => s + r.area, 0)
    const max = Math.max(...row.map((r) => r.area))
    const min = Math.min(...row.map((r) => r.area))
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min))
  }
  const place = (row) => {
    const sum = row.reduce((s, r) => s + r.area, 0)
    if (box.w >= box.h) {
      const w = sum / box.h
      let y = box.y
      for (const r of row) {
        const h = r.area / w
        out.push({ ...r, x: box.x, y, w, h })
        y += h
      }
      box = { ...box, x: box.x + w, w: box.w - w }
    } else {
      const h = sum / box.w
      let x = box.x
      for (const r of row) {
        const w = r.area / h
        out.push({ ...r, x, y: box.y, w, h })
        x += w
      }
      box = { ...box, y: box.y + h, h: box.h - h }
    }
  }

  let row = []
  while (queue.length) {
    const side = Math.min(box.w, box.h)
    const next = [...row, queue[0]]
    if (!row.length || worst(next, side) <= worst(row, side)) {
      row = next
      queue.shift()
    } else {
      place(row)
      row = []
    }
  }
  if (row.length) place(row)
  return out
}
