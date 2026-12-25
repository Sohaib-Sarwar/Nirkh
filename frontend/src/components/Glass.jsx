import { useRef } from 'react'
import { useLiquid } from '../lib/liquid'

/**
 * A Liquid Glass surface. Navigation and controls only, never content: that is
 * the rule that keeps the material legible and the page underneath calm.
 */
export default function Glass({ as: Tag = 'div', className = '', children, ...rest }) {
  const ref = useRef(null)
  const { map, id, strength, style } = useLiquid(ref)
  return (
    <Tag ref={ref} className={`glass ${className}`} style={style} {...rest}>
      {map && (
        <svg className="lens" width="0" height="0" aria-hidden="true">
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage href={map.url} x="0" y="0" width={map.w} height={map.h} result="map" preserveAspectRatio="none" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </Tag>
  )
}
