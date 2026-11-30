import type { SubscriptionPlanId } from '../types'

export type ConstellationStarMagnitude = 'supergiant' | 'major' | 'standard' | 'minor'

export interface ConstellationStarNode {
  id: string
  x: number
  y: number
  magnitude: ConstellationStarMagnitude
  order: number // Sequence index controlling staggered emergence (0 = heart/anchor first)
  label?: string
  tint?: string
  nebula?: boolean
}

export interface ConstellationEdge {
  id: string
  from: string
  to: string
  order: number // Sequence wave in which filament lines join stars
}

export interface ConstellationDefinition {
  planId: SubscriptionPlanId
  name: string
  archetype: string
  powerLabel: string
  primaryColor: string
  secondaryColor: string
  glowColor: string
  stars: ConstellationStarNode[]
  edges: ConstellationEdge[]
  heartCenter: { x: number; y: number }
  hasNebula: boolean
  ambientSparkCount: number
  unlockHeadline: string
  unlockSubtitle: string
}

export const PLAN_TIER_RANK: Record<SubscriptionPlanId, number> = {
  free: 0,
  standard: 1,
  premium: 2,
}

export function getTierRank(planId: SubscriptionPlanId): number {
  return PLAN_TIER_RANK[planId] ?? 0
}

export function isPlanUpgrade(
  fromPlanId: SubscriptionPlanId,
  toPlanId: SubscriptionPlanId
): boolean {
  return getTierRank(toPlanId) > getTierRank(fromPlanId)
}

export const CONSTELLATION_UPGRADE_EVENT = 'junction_plan_constellation_upgrade'
export const CONSTELLATION_UPGRADE_END_EVENT = 'junction_plan_constellation_ended'

export interface ConstellationUpgradeDetail {
  profileId: string
  fromPlanId: SubscriptionPlanId
  toPlanId: SubscriptionPlanId
  billingFrequency: 'monthly' | 'annual'
  isPreview?: boolean
}

export function emitConstellationUpgrade(detail: ConstellationUpgradeDetail): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent<ConstellationUpgradeDetail>(CONSTELLATION_UPGRADE_EVENT, {
      detail,
    })
  )
}

export function emitConstellationUpgradeEnd(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CONSTELLATION_UPGRADE_END_EVENT))
}

/**
 * Astronomical Constellation Geometries on a normalized 640x480 celestial sky canvas.
 * Escalates clearly in scale, luminous complexity, and cosmic stature from Lyra -> Aquila -> Orion.
 */
export const CONSTELLATIONS: Record<SubscriptionPlanId, ConstellationDefinition> = {
  free: {
    planId: 'free',
    name: 'Lyra',
    archetype: 'The Celestial Harp',
    powerLabel: 'Tier I • Spark Formation',
    primaryColor: '#94A3B8',
    secondaryColor: '#E2E8F0',
    glowColor: 'rgba(148, 163, 184, 0.45)',
    heartCenter: { x: 332, y: 215 },
    hasNebula: false,
    ambientSparkCount: 16,
    unlockHeadline: 'Constellation Aligned: Lyra',
    unlockSubtitle: 'The Celestial Harp • Essential Live TV & Ad-Supported Tier',
    stars: [
      { id: 'vega', x: 374, y: 148, magnitude: 'supergiant', order: 0, label: 'Vega' },
      { id: 'eps', x: 400, y: 126, magnitude: 'minor', order: 1 },
      { id: 'zeta', x: 342, y: 186, magnitude: 'major', order: 1 },
      { id: 'delta', x: 292, y: 202, magnitude: 'standard', order: 2 },
      { id: 'beta', x: 326, y: 302, magnitude: 'major', order: 3 },
      { id: 'gamma', x: 274, y: 316, magnitude: 'major', order: 3 },
    ],
    edges: [
      { id: 'ly-1', from: 'vega', to: 'eps', order: 0 },
      { id: 'ly-2', from: 'vega', to: 'zeta', order: 0 },
      { id: 'ly-3', from: 'zeta', to: 'delta', order: 1 },
      { id: 'ly-4', from: 'zeta', to: 'beta', order: 1 },
      { id: 'ly-5', from: 'delta', to: 'gamma', order: 2 },
      { id: 'ly-6', from: 'gamma', to: 'beta', order: 2 },
    ],
  },

  standard: {
    planId: 'standard',
    name: 'Aquila',
    archetype: 'The Soaring Eagle',
    powerLabel: 'Tier II • Ascending Wing Formation',
    primaryColor: '#38BDF8',
    secondaryColor: '#BAE6FD',
    glowColor: 'rgba(56, 189, 248, 0.55)',
    heartCenter: { x: 312, y: 206 },
    hasNebula: false,
    ambientSparkCount: 28,
    unlockHeadline: 'Constellation Ignited: Aquila',
    unlockSubtitle: 'Full HD 1080p • 100% Ad-Free Playback • 2 Simultaneous Screens',
    stars: [
      { id: 'altair', x: 312, y: 206, magnitude: 'supergiant', order: 0, label: 'Altair' },
      { id: 'tarazed', x: 290, y: 180, magnitude: 'major', order: 1 },
      { id: 'alshain', x: 334, y: 232, magnitude: 'standard', order: 1 },
      { id: 'beak', x: 256, y: 142, magnitude: 'standard', order: 2 },
      { id: 'wingN1', x: 210, y: 214, magnitude: 'major', order: 2 },
      { id: 'wingN2', x: 138, y: 196, magnitude: 'standard', order: 3 },
      { id: 'wingS1', x: 390, y: 150, magnitude: 'major', order: 2 },
      { id: 'wingS2', x: 476, y: 116, magnitude: 'standard', order: 3 },
      { id: 'tail', x: 424, y: 326, magnitude: 'major', order: 3 },
    ],
    edges: [
      { id: 'aq-1', from: 'altair', to: 'tarazed', order: 0 },
      { id: 'aq-2', from: 'altair', to: 'alshain', order: 0 },
      { id: 'aq-3', from: 'tarazed', to: 'beak', order: 1 },
      { id: 'aq-4', from: 'tarazed', to: 'wingN1', order: 1 },
      { id: 'aq-5', from: 'altair', to: 'wingS1', order: 1 },
      { id: 'aq-6', from: 'wingN1', to: 'wingN2', order: 2 },
      { id: 'aq-7', from: 'wingS1', to: 'wingS2', order: 2 },
      { id: 'aq-8', from: 'alshain', to: 'tail', order: 2 },
    ],
  },

  premium: {
    planId: 'premium',
    name: 'Orion',
    archetype: 'The Sovereign Hunter',
    powerLabel: 'Tier III • Apex Titan Constellation',
    primaryColor: '#F59E0B',
    secondaryColor: '#FEF3C7',
    glowColor: 'rgba(245, 158, 11, 0.65)',
    heartCenter: { x: 320, y: 266 },
    hasNebula: true,
    ambientSparkCount: 46,
    unlockHeadline: 'Apex Constellation Formed: Orion',
    unlockSubtitle: '4K HDR Master • Dolby Atmos • Interactive TV • 4 Simultaneous Screens',
    stars: [
      { id: 'alnilam', x: 320, y: 266, magnitude: 'supergiant', order: 0, label: 'Alnilam' },
      { id: 'alnitak', x: 292, y: 276, magnitude: 'major', order: 1 },
      { id: 'mintaka', x: 348, y: 256, magnitude: 'major', order: 1 },
      { id: 'betelgeuse', x: 240, y: 168, magnitude: 'supergiant', order: 2, label: 'Betelgeuse', tint: '#FB923C' },
      { id: 'bellatrix', x: 386, y: 178, magnitude: 'supergiant', order: 2, label: 'Bellatrix', tint: '#BAE6FD' },
      { id: 'meissa', x: 312, y: 132, magnitude: 'major', order: 3 },
      { id: 'saiph', x: 254, y: 376, magnitude: 'major', order: 3 },
      { id: 'rigel', x: 396, y: 366, magnitude: 'supergiant', order: 3, label: 'Rigel', tint: '#93C5FD' },
      { id: 'sword', x: 318, y: 312, magnitude: 'major', order: 4, nebula: true },
      { id: 'swordTip', x: 320, y: 336, magnitude: 'minor', order: 4 },
      { id: 'club1', x: 214, y: 118, magnitude: 'minor', order: 4 },
      { id: 'club2', x: 186, y: 78, magnitude: 'standard', order: 5 },
      { id: 'shield1', x: 452, y: 160, magnitude: 'minor', order: 5 },
      { id: 'shield2', x: 474, y: 206, magnitude: 'standard', order: 4 },
      { id: 'shield3', x: 472, y: 252, magnitude: 'standard', order: 4 },
      { id: 'shield4', x: 448, y: 294, magnitude: 'minor', order: 5 },
    ],
    edges: [
      // Orion's Belt locks in first from central Alnilam
      { id: 'or-1', from: 'alnilam', to: 'alnitak', order: 0 },
      { id: 'or-2', from: 'alnilam', to: 'mintaka', order: 0 },
      // Torso rises to shoulders
      { id: 'or-3', from: 'alnitak', to: 'betelgeuse', order: 1 },
      { id: 'or-4', from: 'mintaka', to: 'bellatrix', order: 1 },
      { id: 'or-5', from: 'betelgeuse', to: 'bellatrix', order: 1 },
      // Crown & Stance legs
      { id: 'or-6', from: 'betelgeuse', to: 'meissa', order: 2 },
      { id: 'or-7', from: 'bellatrix', to: 'meissa', order: 2 },
      { id: 'or-8', from: 'alnitak', to: 'saiph', order: 2 },
      { id: 'or-9', from: 'mintaka', to: 'rigel', order: 2 },
      { id: 'or-10', from: 'saiph', to: 'rigel', order: 2 },
      // Sword, Club & Shield Bow
      { id: 'or-11', from: 'alnilam', to: 'sword', order: 3 },
      { id: 'or-12', from: 'sword', to: 'swordTip', order: 3 },
      { id: 'or-13', from: 'betelgeuse', to: 'club1', order: 3 },
      { id: 'or-14', from: 'club1', to: 'club2', order: 4 },
      { id: 'or-15', from: 'bellatrix', to: 'shield2', order: 3 },
      { id: 'or-16', from: 'shield1', to: 'shield2', order: 4 },
      { id: 'or-17', from: 'shield2', to: 'shield3', order: 4 },
      { id: 'or-18', from: 'shield3', to: 'shield4', order: 4 },
    ],
  },
}
