import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import { Sparkles, Crown, ShieldCheck } from 'lucide-react'
import {
  CONSTELLATIONS,
  CONSTELLATION_UPGRADE_EVENT,
  emitConstellationUpgradeEnd,
  type ConstellationUpgradeDetail,
  type ConstellationDefinition,
} from '../../../data/constellations'
import { getPlanById } from '../../../data/subscriptionPlans'
import { useReducedMotionPreference } from '../../../hooks/useReducedMotionPreference'

interface ActiveCeremony {
  id: number
  detail: ConstellationUpgradeDetail
  constellation: ConstellationDefinition
  isExiting: boolean
}

function generateAmbientSparks(seedBase: number, count: number) {
  let s = seedBase
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
  const sparks: Array<{
    id: string
    x: number
    y: number
    r: number
    delayMs: number
    tint: 'white' | 'accent'
  }> = []
  for (let i = 0; i < count; i++) {
    sparks.push({
      id: `cs-dust-${i}`,
      x: Math.round((30 + next() * 1140) * 10) / 10,
      y: Math.round((25 + next() * 670) * 10) / 10,
      r: Math.round((0.95 + next() * 1.45) * 100) / 100,
      delayMs: Math.round(next() * 750),
      tint: next() > 0.68 ? 'accent' : 'white',
    })
  }
  return sparks
}

/**
 * Full-screen GPU-composited Constellation Upgrade Ceremony.
 * Dormant (`null`) until `CONSTELLATION_UPGRADE_EVENT` fires, guaranteeing 0 idle overhead.
 * Keeps underlying website & background starfield translucent while stars flare across the sky
 * and join into the upgraded Constellation.
 */
export const ConstellationUpgradeOverlay: React.FC = () => {
  const reducedMotion = useReducedMotionPreference()
  const [ceremony, setCeremony] = useState<ActiveCeremony | null>(null)
  const ceremonySeqRef = useRef(0)
  const exitTimerRef = useRef<number | null>(null)
  const closeTimerRef = useRef<number | null>(null)
  const wasActiveRef = useRef(false)

  const clearTimers = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current)
      exitTimerRef.current = null
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const dismissCeremony = useCallback(() => {
    clearTimers()
    setCeremony((prev) => (prev ? { ...prev, isExiting: true } : null))
    closeTimerRef.current = window.setTimeout(() => {
      setCeremony(null)
    }, reducedMotion ? 40 : 340)
  }, [clearTimers, reducedMotion])

  useEffect(() => {
    if (ceremony) {
      wasActiveRef.current = true
    } else if (wasActiveRef.current) {
      wasActiveRef.current = false
      emitConstellationUpgradeEnd()
    }
  }, [ceremony])

  useEffect(() => {
    return () => {
      if (wasActiveRef.current) {
        wasActiveRef.current = false
        emitConstellationUpgradeEnd()
      }
    }
  }, [])

  useEffect(() => {
    const handleUpgrade = (e: Event) => {
      const custom = e as CustomEvent<ConstellationUpgradeDetail>
      const detail = custom.detail
      if (!detail?.toPlanId) return

      const constellation = CONSTELLATIONS[detail.toPlanId] || CONSTELLATIONS.standard
      clearTimers()

      ceremonySeqRef.current += 1
      const id = ceremonySeqRef.current
      setCeremony({
        id,
        detail,
        constellation,
        isExiting: false,
      })

      const holdMs = reducedMotion
        ? 2100
        : detail.toPlanId === 'premium'
        ? 3950
        : 3400

      exitTimerRef.current = window.setTimeout(() => {
        setCeremony((prev) =>
          prev && prev.id === id ? { ...prev, isExiting: true } : prev
        )
      }, holdMs)

      closeTimerRef.current = window.setTimeout(() => {
        setCeremony((prev) => (prev && prev.id === id ? null : prev))
      }, holdMs + (reducedMotion ? 80 : 420))
    }

    window.addEventListener(CONSTELLATION_UPGRADE_EVENT, handleUpgrade)
    return () => {
      window.removeEventListener(CONSTELLATION_UPGRADE_EVENT, handleUpgrade)
      clearTimers()
    }
  }, [clearTimers, reducedMotion])

  useEffect(() => {
    if (!ceremony) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        dismissCeremony()
      }
    }
    window.addEventListener('keydown', handleKey, true)
    return () => window.removeEventListener('keydown', handleKey, true)
  }, [ceremony, dismissCeremony])

  const ambientSparks = useMemo(() => {
    if (!ceremony) return []
    return generateAmbientSparks(
      ceremony.detail.toPlanId === 'premium' ? 9991 : 4407,
      ceremony.constellation.ambientSparkCount + 18
    )
  }, [ceremony])

  const starLookup = useMemo(() => {
    const map = new Map<string, ConstellationDefinition['stars'][number]>()
    ceremony?.constellation.stars.forEach((s) => map.set(s.id, s))
    return map
  }, [ceremony])

  if (!ceremony) return null

  const { constellation, detail, isExiting, id } = ceremony
  const targetPlan = getPlanById(detail.toPlanId)
  const isApex = detail.toPlanId === 'premium'
  const lineBaseDelayMs = isApex ? 440 : 400
  const lineStepMs = isApex ? 210 : 220
  const maxEdgeOrder = constellation.edges.reduce((m, e) => Math.max(m, e.order), 0)
  const pulseDelayMs = lineBaseDelayMs + maxEdgeOrder * lineStepMs + 340
  const crestDelayMs = pulseDelayMs + 140

  return (
    <div
      key={id}
      data-testid="constellation-upgrade-overlay"
      data-constellation={detail.toPlanId}
      role="dialog"
      aria-modal="true"
      aria-label={constellation.unlockHeadline}
      onClick={dismissCeremony}
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-end pb-10 sm:pb-14 px-4 sm:px-8 select-none overflow-hidden cursor-pointer transform-gpu transition-opacity duration-350 ease-out ${
        isExiting ? 'opacity-0 pointer-events-none' : 'constellation-veil'
      }`}
      style={{
        background: 'var(--constellation-veil-bg)',
      }}
    >
      {/* Subtle Celestial Radial Focus Aura (Zero opaque backdrop so page & background stars shine through) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle 440px at 50% 41%, ${constellation.glowColor} 0%, transparent 72%)`,
          opacity: isApex ? 0.34 : 0.26,
        }}
      />

      {/* Full-Viewport Constellation Stage SVG — Stars emerge across the sky & join right over background stars */}
      <svg
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-[1]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`halo-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={constellation.secondaryColor} stopOpacity="0.95" />
            <stop offset="32%" stopColor={constellation.primaryColor} stopOpacity="0.52" />
            <stop offset="100%" stopColor={constellation.primaryColor} stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`nebula-${id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.62" />
            <stop offset="45%" stopColor="#A855F7" stopOpacity="0.26" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 1. Ambient Night Sky Sparks flaring up across the full starry background */}
        {ambientSparks.map((sp) => (
          <circle
            key={sp.id}
            cx={sp.x}
            cy={sp.y}
            r={sp.r}
            fill={sp.tint === 'accent' ? constellation.secondaryColor : '#F1F5F9'}
            className={reducedMotion ? '' : 'constellation-dust-star'}
            style={
              reducedMotion
                ? { opacity: 0.68 }
                : { animationDelay: `${sp.delayMs}ms` }
            }
          />
        ))}

        {/* Centered 640x480 Constellation Formation Coordinate Frame */}
        <g transform="translate(280, 65)">
          {/* 2. Orion Exclusive M42 Nebula Sword Glow */}
          {constellation.hasNebula && (
            <circle
              cx={319}
              cy={318}
              r={36}
              fill={`url(#nebula-${id})`}
              className={reducedMotion ? '' : 'constellation-star-node'}
              style={
                reducedMotion
                  ? { opacity: 0.78 }
                  : { animationDelay: `${pulseDelayMs - 220}ms` }
              }
            />
          )}

          {/* 3. Heart Star Shockwave Resonance Rings */}
          {!reducedMotion && (
            <>
              <circle
                cx={constellation.heartCenter.x}
                cy={constellation.heartCenter.y}
                r={58}
                fill="none"
                stroke={constellation.primaryColor}
                strokeWidth={2}
                className="constellation-pulse-ring"
                style={{ animationDelay: `${pulseDelayMs}ms` }}
              />
              {isApex && (
                <circle
                  cx={constellation.heartCenter.x}
                  cy={constellation.heartCenter.y}
                  r={76}
                  fill="none"
                  stroke={constellation.secondaryColor}
                  strokeWidth={1.3}
                  className="constellation-pulse-ring"
                  style={{ animationDelay: `${pulseDelayMs + 180}ms` }}
                />
              )}
            </>
          )}

          {/* 4. Luminous Constellation Edges Joining Stars (pathLength="100" GPU draw) */}
          {constellation.edges.map((edge) => {
            const from = starLookup.get(edge.from)
            const to = starLookup.get(edge.to)
            if (!from || !to) return null
            const edgeDelay = lineBaseDelayMs + edge.order * lineStepMs

            return (
              <React.Fragment key={edge.id}>
                {/* Deep midnight contrast rim for legibility over translucent dark & light pages */}
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  pathLength={100}
                  stroke="#080D1A"
                  strokeWidth={isApex ? 5.6 : 4.6}
                  strokeOpacity={0.42}
                  strokeLinecap="round"
                  className={reducedMotion ? '' : 'constellation-edge-line'}
                  style={
                    reducedMotion
                      ? { strokeDasharray: 'none', strokeDashoffset: 0, opacity: 0.42 }
                      : { animationDelay: `${edgeDelay}ms` }
                  }
                />
                {/* Luminous celestial sheath behind starlight filament */}
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  pathLength={100}
                  stroke={constellation.primaryColor}
                  strokeWidth={isApex ? 4.2 : 3.4}
                  strokeOpacity={0.34}
                  strokeLinecap="round"
                  className={reducedMotion ? '' : 'constellation-edge-line'}
                  style={
                    reducedMotion
                      ? { strokeDasharray: 'none', strokeDashoffset: 0, opacity: 0.34 }
                      : { animationDelay: `${edgeDelay}ms` }
                  }
                />
                {/* Crisp primary starlight filament */}
                <line
                  data-testid={`constellation-edge-${edge.id}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  pathLength={100}
                  stroke={constellation.secondaryColor}
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  className={reducedMotion ? '' : 'constellation-edge-line'}
                  style={
                    reducedMotion
                      ? { strokeDasharray: 'none', strokeDashoffset: 0, opacity: 0.95 }
                      : { animationDelay: `${edgeDelay}ms` }
                  }
                />
              </React.Fragment>
            )
          })}

          {/* 5. Constellation Anchor Stars + Diffraction Flares */}
          {constellation.stars.map((star) => {
            const starDelay = 160 + star.order * 130
            const coreR =
              star.magnitude === 'supergiant'
                ? 5.4
                : star.magnitude === 'major'
                ? 4.0
                : star.magnitude === 'standard'
                ? 3.1
                : 2.3
            const haloR =
              star.magnitude === 'supergiant'
                ? 26
                : star.magnitude === 'major'
                ? 16
                : 10
            const fill = star.tint || constellation.secondaryColor
            const crossSpan = star.magnitude === 'supergiant' ? 15 : 9

            return (
              <g
                key={star.id}
                data-testid={`constellation-star-${star.id}`}
                className={reducedMotion ? '' : 'constellation-star-node'}
                style={
                  reducedMotion
                    ? { opacity: 1 }
                    : { animationDelay: `${starDelay}ms` }
                }
              >
                <circle cx={star.x} cy={star.y} r={haloR} fill={`url(#halo-${id})`} />
                {(star.magnitude === 'supergiant' || star.magnitude === 'major') && (
                  <>
                    <line
                      x1={star.x - crossSpan}
                      y1={star.y}
                      x2={star.x + crossSpan}
                      y2={star.y}
                      stroke={fill}
                      strokeWidth={star.magnitude === 'supergiant' ? 1.25 : 0.85}
                      strokeOpacity={0.82}
                      strokeLinecap="round"
                    />
                    <line
                      x1={star.x}
                      y1={star.y - crossSpan}
                      x2={star.x}
                      y2={star.y + crossSpan}
                      stroke={fill}
                      strokeWidth={star.magnitude === 'supergiant' ? 1.25 : 0.85}
                      strokeOpacity={0.82}
                      strokeLinecap="round"
                    />
                  </>
                )}
                <circle cx={star.x} cy={star.y} r={coreR + 1.2} fill="#080D1A" fillOpacity={0.45} />
                <circle cx={star.x} cy={star.y} r={coreR} fill={fill} />
                <circle cx={star.x} cy={star.y} r={coreR * 0.48} fill="#FFFFFF" />
                {star.label && (
                  <text
                    x={star.x + coreR + 7}
                    y={star.y + 3}
                    fill="#FFFFFF"
                    stroke="#080D1A"
                    strokeWidth={2.5}
                    paintOrder="stroke"
                    fillOpacity={0.92}
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    letterSpacing="0.08em"
                  >
                    {star.label.toUpperCase()}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      </svg>

      {/* Constellation Plan Unlock Crest & Copy in compact translucent smoked-glass dock */}
      <div
        data-testid="constellation-unlock-crest"
        className={`relative z-10 text-center space-y-2 max-w-xl px-6 py-4 rounded-2xl bg-[#070B18]/74 backdrop-blur-sm border border-white/15 shadow-[0_16px_44px_rgba(0,0,0,0.48)] pointer-events-none ${
          reducedMotion ? '' : 'constellation-crest-block'
        }`}
        style={reducedMotion ? undefined : { animationDelay: `${crestDelayMs}ms` }}
      >
        <div
          className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-[0.2em] border"
          style={{
            backgroundColor: `${constellation.primaryColor}28`,
            borderColor: `${constellation.primaryColor}70`,
            color: constellation.secondaryColor,
          }}
        >
          {isApex ? (
            <Crown className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          )}
          <span>{constellation.powerLabel}</span>
        </div>

        <h2 className="font-display font-black text-2xl sm:text-4xl text-white tracking-tight">
          {detail.isPreview ? `${targetPlan.name} Constellation` : constellation.unlockHeadline}
        </h2>

        <p className="text-xs sm:text-sm font-mono text-slate-200 leading-relaxed">
          {constellation.unlockSubtitle}
        </p>

        <div className="pt-1 flex items-center justify-center gap-2 text-[11px] font-mono text-slate-300/90">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Active now on your profile • Click anywhere or press Esc to continue</span>
        </div>
      </div>
    </div>
  )
}
