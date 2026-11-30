import React, { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { Play, Info, Plus, Check } from 'lucide-react'
import type { ContentMetadata } from '../../../types'
import { Button } from '../../../components/common/Button'
import { IconButton } from '../../../components/common/IconButton'
import { Badge } from '../../../components/common/Badge'
import { useReducedMotionPreference } from '../../../hooks/useReducedMotionPreference'

import { scrollCoordinator } from '../../../utils/scrollCoordinator'

export interface HeroBannerProps {
  content: ContentMetadata
  onPlay?: (content: ContentMetadata) => void
  onInfo?: (content: ContentMetadata) => void
  onAddToList?: (content: ContentMetadata) => void
  isSaved?: boolean
  className?: string
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  content,
  onPlay,
  onInfo,
  onAddToList,
  isSaved = false,
  className = '',
}) => {
  const reducedMotion = useReducedMotionPreference()
  const bannerImage = content.backdropUrl || content.posterUrl
  const cardRef = useRef<HTMLElement>(null)

  // Hero Card Cinematic Scroll Experience:
  // Driven by unified scrollCoordinator for 60/120fps smooth performance
  useEffect(() => {
    if (reducedMotion) {
      if (cardRef.current) {
        cardRef.current.style.transform = 'translate3d(0, 0px, 0) scale(1)'
        cardRef.current.style.opacity = '1'
        cardRef.current.style.pointerEvents = 'auto'
      }
      return
    }

    let lastWasSettledHidden = false

    return scrollCoordinator.subscribe((scrollY) => {
      if (!cardRef.current) return

      // Over 0 to 360px of scroll:
      const maxScroll = 360
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll))

      if (progress >= 1) {
        if (lastWasSettledHidden) return
        lastWasSettledHidden = true
        cardRef.current.style.transform = `translate3d(0, ${(maxScroll * 0.62).toFixed(1)}px, 0) scale(0.780)`
        cardRef.current.style.opacity = '0'
        cardRef.current.style.pointerEvents = 'none'
        return
      }

      lastWasSettledHidden = false

      // Resists upward scroll so the hero card does NOT fly away rapidly
      const yOffset = (Math.min(scrollY, maxScroll) * 0.62).toFixed(1)

      // Gradually minimizes from 1.0 down to 0.78 (cinematic perspective shrink)
      const scale = (1 - progress * 0.22).toFixed(3)

      // Smooth gradual fade from 1.0 down to 0.0
      const opacity = Math.max(0, 1 - Math.pow(progress, 1.2)).toFixed(3)

      cardRef.current.style.transform = `translate3d(0, ${yOffset}px, 0) scale(${scale})`
      cardRef.current.style.opacity = opacity
      cardRef.current.style.pointerEvents = progress > 0.6 ? 'none' : 'auto'
    })
  }, [reducedMotion])

  return (
    <section
      ref={cardRef}
      aria-label={`Featured: ${content.title}`}
      className={`relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] min-h-[380px] sm:min-h-[440px] lg:min-h-[500px] flex flex-col justify-end p-5 sm:p-10 lg:p-14 select-none shadow-[var(--shadow-elevated)] ${
        reducedMotion ? '' : 'will-change-transform'
      } ${className}`}
      style={{
        transformOrigin: '50% 25%',
        transform: 'translate3d(0, 0px, 0) scale(1)',
        opacity: 1,
      }}
    >
      {/* Background Image: Clearly visible cinematic backdrop */}
      {bannerImage && (
        <div
          data-testid="hero-parallax-artwork"
          className="absolute inset-0 z-0 overflow-hidden"
        >
          <img
            src={bannerImage}
            alt={content.title}
            className="w-full h-full object-cover object-center"
            loading="eager"
          />
        </div>
      )}

      {/* Balanced Radial Gradient: Theme-aware protection without blacking out the image */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: 'var(--hero-overlay-radial)',
        }}
      />

      {/* Dynamic Accent Ambient Glow blob (Feathered radial stops, zero GPU blur filter) */}
      <div
        className="absolute top-0 right-0 w-[350px] sm:w-[550px] h-[350px] sm:h-[550px] rounded-full pointer-events-none opacity-35 z-10"
        style={{
          background: 'radial-gradient(circle, var(--accent-glow) 0%, rgba(0,0,0,0) 64%)',
        }}
      />

      {/* Cinematic Vignette Gradients: Theme-aware soft text legibility protection */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: 'var(--hero-vignette-bottom)',
        }}
      />
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background: 'var(--hero-vignette-left)',
        }}
      />

      {/* Top Right Badges */}
      <div className="absolute top-4 sm:top-6 right-4 sm:right-6 z-20 flex items-center gap-2">
        {content.badge && (
          <Badge variant="accent" size="sm">
            {content.badge}
          </Badge>
        )}
        {content.quality && (
          <Badge variant="subtle" size="sm">
            {content.quality}
          </Badge>
        )}
        {content.rating && (
          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[var(--bg-card)]/90 border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            {content.rating}
          </span>
        )}
      </div>

      {/* Hero Content Information Block */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-20 max-w-2xl sm:max-w-3xl space-y-3 sm:space-y-4"
      >
        {/* Eyebrow / Categories */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {content.eyebrow && (
            <span className="text-xs font-mono uppercase tracking-[0.22em] text-[var(--accent-secondary)] font-semibold">
              {content.eyebrow}
            </span>
          )}
          {content.year && (
            <span className="text-xs font-mono text-[var(--text-muted)]">
              • {content.year}
            </span>
          )}
          {content.duration && (
            <span className="text-xs font-mono text-[var(--text-muted)]">
              • {content.duration}
            </span>
          )}
          {content.genres && content.genres.length > 0 && (
            <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">
              • {content.genres.slice(0, 2).join(' / ')}
            </span>
          )}
        </div>

        {/* Title */}
        <h1 className="font-display font-extrabold text-2xl sm:text-4xl md:text-5xl lg:text-6xl text-[var(--text-primary)] tracking-tight leading-[1.08] drop-shadow-md">
          {content.title}
        </h1>

        {/* Subtitle / Description */}
        <p className="text-sm sm:text-base md:text-lg text-[var(--text-secondary)] max-w-2xl line-clamp-2 sm:line-clamp-3 leading-relaxed drop-shadow">
          {content.description || content.subtitle}
        </p>

        {/* Primary Call to Action Button Row */}
        <div className="pt-2 sm:pt-4 flex flex-wrap items-center gap-3 sm:gap-4">
          <Button
            variant="primary"
            size="lg"
            onClick={() => onPlay?.(content)}
            leftIcon={<Play className="w-5 h-5 fill-current" />}
            className="shadow-lg shadow-[var(--accent-primary)]/20"
          >
            Play Preview
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={() => onInfo?.(content)}
            leftIcon={<Info className="w-5 h-5" />}
          >
            More Info
          </Button>

          <IconButton
            icon={isSaved ? <Check className="w-5 h-5 text-[var(--accent-primary)]" /> : <Plus className="w-5 h-5" />}
            aria-label={isSaved ? 'Remove from My List' : 'Add to My List'}
            onClick={() => onAddToList?.(content)}
            variant={isSaved ? 'outline' : 'ghost'}
            className="rounded-full w-11 h-11 border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm"
          />
        </div>
      </motion.div>
    </section>
  )
}
