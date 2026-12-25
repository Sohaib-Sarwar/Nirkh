import { useEffect, useId, useState } from 'react'

/**
 * Liquid Glass, the part CSS cannot do on its own.
 *
 * A real lens bends what is behind it near its rim. Chromium accepts an SVG
 * filter inside `backdrop-filter`, so a displacement map the exact size of the
 * element does that bending. Safari and Firefox do not render it, so they keep
 * the frosted version from the stylesheet and lose only the refraction.
 */
const canRefract = () =>
  typeof navigator !== 'undefined' &&
  /Chrom(e|ium)\//.test(navigator.userAgent) &&
  !window.matchMedia('(prefers-contrast: more)').matches

function lensMap(w, h, radius, rim) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(w, h)
  const hw = w / 2
  const hh = h / 2
  const r = Math.min(radius, hw, hh)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hw
      const py = y + 0.5 - hh
      const qx = Math.abs(px) - (hw - r)
      const qy = Math.abs(py) - (hh - r)
      const ox = Math.max(qx, 0)
      const oy = Math.max(qy, 0)
      const len = Math.hypot(ox, oy)
      const depth = r - len - Math.min(Math.max(qx, qy), 0)
      // Outward normal of the nearest edge.
      let nx = 0
      let ny = 0
      if (len > 0) {
        nx = (ox / len) * Math.sign(px)
        ny = (oy / len) * Math.sign(py)
      } else if (qx > qy) nx = Math.sign(px)
      else ny = Math.sign(py)
      const t = Math.min(Math.max(1 - depth / rim, 0), 1)
      const bend = t * t
      const i = (y * w + x) * 4
      image.data[i] = 128 - nx * bend * 127
      image.data[i + 1] = 128 - ny * bend * 127
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

/** Returns `{ style, lens }`: spread the style, render the lens once inside. */
export function useLiquid(ref, { rim = 18, strength = 46 } = {}) {
  const id = `lens${useId().replace(/[^\w]/g, '')}`
  const [map, setMap] = useState(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !canRefract()) return undefined
    let last = ''
    const measure = () => {
      const w = Math.round(el.offsetWidth)
      const h = Math.round(el.offsetHeight)
      if (!w || !h || last === `${w}x${h}`) return
      last = `${w}x${h}`
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
      setMap({ w, h, url: lensMap(w, h, radius, rim) })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return () => observer.disconnect()
  }, [ref, rim])

  return {
    map,
    id,
    strength,
    style: map ? { '--lens': `url(#${id})` } : undefined,
  }
}
