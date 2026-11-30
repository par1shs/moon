import React, { useMemo } from 'react'
import { CONSTELLATIONS } from '../../../data/constellations'
import type { SubscriptionPlanId } from '../../../types'

export interface ConstellationGlyphProps {
  planId: SubscriptionPlanId
  size?: number
  className?: string
  glow?: boolean
}

/**
 * Miniature vector emblem displaying each plan's astronomical constellation shape.
 * Zero React animations; ultra-lightweight GPU SVG lines + circles.
 */
export const ConstellationGlyph: React.FC<ConstellationGlyphProps> = React.memo(
  ({ planId, size = 48, className = '', glow = true }) => {
    const constellation = CONSTELLATIONS[planId] || CONSTELLATIONS.free

    const starMap = useMemo(() => {
      const m = new Map<string, (typeof constellation.stars)[number]>()
      constellation.stars.forEach((s) => m.set(s.id, s))
      return m
    }, [constellation])

    return (
      <svg
        width={size}
        height={size}
        viewBox="120 65 400 350"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        {/* Subtle Constellation Edges */}
        {constellation.edges.map((edge) => {
          const from = starMap.get(edge.from)
          const to = starMap.get(edge.to)
          if (!from || !to) return null
          return (
            <line
              key={edge.id}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={constellation.primaryColor}
              strokeOpacity={0.55}
              strokeWidth={planId === 'premium' ? 4.2 : 3.4}
              strokeLinecap="round"
            />
          )
        })}

        {/* Constellation Stars */}
        {constellation.stars.map((star) => {
          const r =
            star.magnitude === 'supergiant'
              ? 8.5
              : star.magnitude === 'major'
              ? 6.2
              : star.magnitude === 'standard'
              ? 4.8
              : 3.6
          const fill = star.tint || constellation.secondaryColor
          return (
            <React.Fragment key={star.id}>
              {glow && star.magnitude === 'supergiant' && (
                <circle
                  cx={star.x}
                  cy={star.y}
                  r={r * 2.1}
                  fill={constellation.primaryColor}
                  opacity={0.28}
                />
              )}
              <circle cx={star.x} cy={star.y} r={r} fill={fill} />
            </React.Fragment>
          )
        })}
      </svg>
    )
  }
)

ConstellationGlyph.displayName = 'ConstellationGlyph'
