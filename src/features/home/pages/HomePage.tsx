import React, { useState, useMemo, useCallback } from 'react'
import { Sparkles, SlidersHorizontal, Tv, Laptop, Smartphone, ExternalLink } from 'lucide-react'
import type { Profile } from '../../profiles/types'
import type { ContentMetadata, EpisodeMetadata, SponsorInfo } from '../../../types'
import { HeroBanner } from '../components/HeroBanner'
import { HorizontalCarousel } from '../../../components/common/HorizontalCarousel'
import { ContentCard } from '../../../components/cards/ContentCard'
import { Button } from '../../../components/common/Button'
import { useWatchlist } from '../../../hooks/useWatchlist'
import { useViewingHistory } from '../../../hooks/useViewingHistory'
import { useUserPreferences } from '../../../hooks/useUserPreferences'
import { generateRecommendations } from '../../recommendations/recommendationEngine'
import { SectionReveal } from '../../cinematic/components/SectionReveal'
import { SAMPLE_SPONSORS } from '../../../data/sampleAds'

// Lazy load modals to eliminate startup weight
const GenrePreferencesModal = React.lazy(() => import('../../profiles/components/GenrePreferencesModal').then((m) => ({ default: m.GenrePreferencesModal })))
const SimulatedPlayerModal = React.lazy(() => import('../../../components/player/SimulatedPlayerModal').then((m) => ({ default: m.SimulatedPlayerModal })))
const SponsorInfoModal = React.lazy(() => import('../../../components/sponsorship/SponsorInfoModal').then((m) => ({ default: m.SponsorInfoModal })))
import {
  ALL_DISCOVERY_TITLES,
  SAMPLE_FEATURED_CARDS,
  SAMPLE_SERIES_CARDS,
  SAMPLE_MOVIE_CARDS,
} from '../../../data/sampleContent'

export interface HomePageProps {
  profile: Profile
  onExploreSeries?: () => void
  onExploreMovies?: () => void
  onSelectContent?: (content: ContentMetadata) => void
  onNavigateToMembership?: () => void
}

export const HomePage: React.FC<HomePageProps> = React.memo(({
  profile,
  onExploreSeries,
  onExploreMovies,
  onSelectContent,
  onNavigateToMembership,
}) => {
  // 1. Data hooks per profile (profile-isolated)
  const { toggleWatchlist, watchlistIds } = useWatchlist(
    profile.id,
    profile.isKidsProfile
  )
  const {
    history,
    continueWatchingList,
    recentlyWatchedList,
    updateProgress,
    markCompleted,
    removeFromHistory,
  } = useViewingHistory(profile.id)
  const {
    preferredGenres,
    updatePreferredGenres,
    resetPreferences,
  } = useUserPreferences(profile.id, profile.isKidsProfile)

  // 2. Modals state
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false)
  const [activePlayback, setActivePlayback] = useState<{
    content: ContentMetadata
    episode?: EpisodeMetadata
    progress: number
  } | null>(null)

  // 3. Deterministic recommendation engine calculations
  const recommendations = useMemo(() => {
    return generateRecommendations(
      ALL_DISCOVERY_TITLES,
      profile,
      history,
      preferredGenres,
      watchlistIds
    )
  }, [profile, history, preferredGenres, watchlistIds])

  const heroContent = SAMPLE_FEATURED_CARDS[0]

  const [selectedSponsor, setSelectedSponsor] = useState<SponsorInfo | null>(null)

  const hybridTitles = useMemo(() => {
    return ALL_DISCOVERY_TITLES.filter(
      (c) => Boolean(c.hybridBroadcast || c.broadcastSchedule)
    )
  }, [])

  const sponsoredTitles = useMemo(() => {
    const list = ALL_DISCOVERY_TITLES.filter((c) => Boolean(c.sponsor))
    return list.length > 0 ? list : [SAMPLE_FEATURED_CARDS[0], SAMPLE_MOVIE_CARDS[0]]
  }, [])

  const watchlistSet = useMemo(() => new Set(watchlistIds), [watchlistIds])

  const handleOpenDetails = useCallback((item: ContentMetadata) => {
    onSelectContent?.(item)
  }, [onSelectContent])

  const handlePlayContent = useCallback((item: ContentMetadata, savedProgress: number = 0) => {
    setActivePlayback({
      content: item,
      progress: savedProgress,
    })
  }, [])

  const handlePlaySimple = useCallback((item: ContentMetadata) => {
    handlePlayContent(item, 0)
  }, [handlePlayContent])

  const handleToggleWatchlist = useCallback((item: ContentMetadata) => {
    toggleWatchlist(item.id)
  }, [toggleWatchlist])

  const handleRemoveHistory = useCallback((item: ContentMetadata) => {
    removeFromHistory(item.id)
  }, [removeFromHistory])

  return (
    <div className="space-y-8 sm:space-y-10 pb-12 select-none">
      {/* ─── Hero Cinematic Showcase Banner ─── */}
      <SectionReveal data-testid="reveal-hero" className="relative z-0">
        <HeroBanner
          content={heroContent}
          onPlay={handlePlaySimple}
          onInfo={handleOpenDetails}
          onAddToList={handleToggleWatchlist}
          isSaved={watchlistSet.has(heroContent.id)}
        />
      </SectionReveal>

      {/* ─── Section 1: Continue Watching (Landscape) ─── */}
      {continueWatchingList.length > 0 && (
        <SectionReveal data-testid="reveal-continue-watching" className="relative z-10">
          <HorizontalCarousel
            title="Continue Watching"
            eyebrow="RESUME PLAYBACK"
            subtitle={`Jump back in where you left off, ${profile.name}`}
          >
            {continueWatchingList.map(({ content, history: h, remainingTime }) => (
              <ContentCard
                key={`cw-${content.id}`}
                content={content}
                variant="landscape"
                remainingTime={remainingTime}
                isSaved={watchlistSet.has(content.id)}
                onPlay={() => handlePlayContent(content, h.progress)}
                onInfo={handleOpenDetails}
                onAddToList={handleToggleWatchlist}
                onRemove={handleRemoveHistory}
              />
            ))}
          </HorizontalCarousel>
        </SectionReveal>
      )}

      {/* ─── Phase 5D: Airing on Live TV & Catch-up Hybrid Shelf ─── */}
      {hybridTitles.length > 0 && (
        <SectionReveal data-testid="reveal-hybrid">
          <div data-testid="hybrid-discovery-shelf">
            <HorizontalCarousel
              title="Airing on Live TV & Catch-up"
              eyebrow="HYBRID BROADCAST"
              subtitle="Titles currently broadcasting or available on Catch-up television"
            >
              {hybridTitles.map((item) => (
                <ContentCard
                  key={`hybrid-${item.id}`}
                  content={item}
                  variant="landscape"
                  isSaved={watchlistSet.has(item.id)}
                  onPlay={handlePlaySimple}
                  onInfo={handleOpenDetails}
                  onAddToList={handleToggleWatchlist}
                />
              ))}
            </HorizontalCarousel>
          </div>
        </SectionReveal>
      )}

      {/* ─── Phase 6C: Sponsored Showcase Shelf ─── */}
      {sponsoredTitles.length > 0 && (
        <SectionReveal data-testid="reveal-sponsored">
          <div data-testid="sponsored-shelf" className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>SPONSORED SHOWCASE • PRESENTED BY APEX QUANTUM DYNAMICS</span>
              </span>
              <button
                type="button"
                data-testid="sponsored-shelf-cta"
                onClick={() => setSelectedSponsor(SAMPLE_SPONSORS.apex)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <span>Partner Info</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            <HorizontalCarousel
              title="Featured Spotlight • Presented by Apex Quantum"
              eyebrow="SPONSORED SHOWCASE"
              subtitle="Groundbreaking cinematic storytelling presented in partnership with Apex Quantum Dynamics"
            >
              {sponsoredTitles.map((item) => (
                <ContentCard
                  key={`sponsored-${item.id}`}
                  content={item}
                  variant="portrait"
                  isSaved={watchlistSet.has(item.id)}
                  onPlay={handlePlaySimple}
                  onInfo={handleOpenDetails}
                  onAddToList={handleToggleWatchlist}
                />
              ))}
            </HorizontalCarousel>
          </div>
        </SectionReveal>
      )}

      {/* ─── Section 2: Top Picks for [Profile Name] ─── */}
      <SectionReveal data-testid="reveal-top-picks">
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[var(--accent-secondary)] font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>PERSONALISED FOR YOU</span>
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                Top Picks for {profile.name}
              </h2>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsPreferencesModalOpen(true)}
              leftIcon={<SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
            >
              <span>Interests: {preferredGenres.slice(0, 2).join(', ')}</span>
            </Button>
          </div>

          <HorizontalCarousel
            title=""
            eyebrow=""
            subtitle=""
          >
            {recommendations.topPicks.map((item) => (
              <ContentCard
                key={`top-${item.id}`}
                content={item}
                variant="portrait"
                isSaved={watchlistSet.has(item.id)}
                onPlay={handlePlaySimple}
                onInfo={handleOpenDetails}
                onAddToList={handleToggleWatchlist}
              />
            ))}
          </HorizontalCarousel>
        </div>
      </SectionReveal>

      {/* ─── Section 3: Because You Watched... (Dynamic Similarity) ─── */}
      {recommendations.becauseYouWatched && (
        <SectionReveal data-testid="reveal-because-you-watched">
          <HorizontalCarousel
            title={`Because You Watched ${recommendations.becauseYouWatched.sourceTitle.title}`}
            eyebrow="MORE LIKE THIS"
            subtitle={`Similar storytelling, worldbuilding, and themes tailored to your taste`}
          >
            {recommendations.becauseYouWatched.recommendations.map((item) => (
              <ContentCard
                key={`byw-${item.id}`}
                content={item}
                variant="portrait"
                isSaved={watchlistSet.has(item.id)}
                onPlay={handlePlaySimple}
                onInfo={handleOpenDetails}
                onAddToList={handleToggleWatchlist}
              />
            ))}
          </HorizontalCarousel>
        </SectionReveal>
      )}

      {/* ─── Section 4: Trending in Your Interests ─── */}
      {recommendations.trendingInInterests && (
        <SectionReveal data-testid="reveal-trending">
          <HorizontalCarousel
            title={`Trending in ${recommendations.trendingInInterests.genreName}`}
            eyebrow="HOT IN YOUR TASTE PROFILE"
            subtitle={`The most watched titles in your top preferred category this week`}
          >
            {recommendations.trendingInInterests.titles.map((item) => (
              <ContentCard
                key={`trend-${item.id}`}
                content={item}
                variant="portrait"
                isSaved={watchlistSet.has(item.id)}
                onPlay={handlePlaySimple}
                onInfo={handleOpenDetails}
                onAddToList={handleToggleWatchlist}
              />
            ))}
          </HorizontalCarousel>
        </SectionReveal>
      )}

      {/* ─── Section 5: Favourite Genre Shelves ─── */}
      {recommendations.favouriteGenreShelves.map((shelf) => (
        <SectionReveal key={`fav-${shelf.genre}`} data-testid="reveal-genre-shelf">
          <HorizontalCarousel
            title={shelf.title}
            eyebrow={shelf.eyebrow}
            subtitle={`Curated selections from our ${shelf.genre} library`}
          >
            {shelf.titles.map((item) => (
              <ContentCard
                key={`fav-${shelf.genre}-${item.id}`}
                content={item}
                variant="portrait"
                isSaved={watchlistSet.has(item.id)}
                onPlay={handlePlaySimple}
                onInfo={handleOpenDetails}
                onAddToList={handleToggleWatchlist}
              />
            ))}
          </HorizontalCarousel>
        </SectionReveal>
      ))}

      {/* ─── Section 6: Recommended for You (Diverse Discovery) ─── */}
      <SectionReveal data-testid="reveal-recommended">
        <HorizontalCarousel
          title="Recommended for You"
          eyebrow="EXPAND YOUR HORIZONS"
          subtitle="Unexplored stories matched to your viewing history and watchlist"
        >
          {recommendations.recommendedForYou.map((item) => (
            <ContentCard
              key={`rec-${item.id}`}
              content={item}
              variant="portrait"
              isSaved={watchlistSet.has(item.id)}
              onPlay={handlePlaySimple}
              onInfo={handleOpenDetails}
              onAddToList={handleToggleWatchlist}
            />
          ))}
        </HorizontalCarousel>
      </SectionReveal>

      {/* ─── Section 7: Recently Watched & Finished ─── */}
      {recentlyWatchedList.length > 0 && (
        <SectionReveal data-testid="reveal-recently-watched">
          <HorizontalCarousel
            title="Recently Watched"
            eyebrow="YOUR VIEWING LOG"
            subtitle="Titles you've streamed across your sessions on PIXEL+"
          >
            {recentlyWatchedList.map(({ content, history: h }) => (
              <ContentCard
                key={`rw-${content.id}`}
                content={content}
                variant="landscape"
                isSaved={watchlistSet.has(content.id)}
                onPlay={() => handlePlayContent(content, h.progress)}
                onInfo={handleOpenDetails}
                onAddToList={handleToggleWatchlist}
              />
            ))}
          </HorizontalCarousel>
        </SectionReveal>
      )}

      {/* ─── Section 8: Platform Staples (Premieres & Cinema) ─── */}
      <SectionReveal data-testid="reveal-premieres">
        <HorizontalCarousel
          title="PIXEL+ Premieres"
          eyebrow="EXCLUSIVE ORIGINAL CINEMA"
          subtitle="Mastered in 4K HDR with multi-channel Dolby Atmos audio"
        >
          {SAMPLE_FEATURED_CARDS.slice(1).map((item) => (
            <ContentCard
              key={`prem-${item.id}`}
              content={item}
              variant="featured"
              isSaved={watchlistSet.has(item.id)}
              onPlay={handlePlaySimple}
              onInfo={handleOpenDetails}
              onAddToList={handleToggleWatchlist}
            />
          ))}
        </HorizontalCarousel>
      </SectionReveal>

      <SectionReveal data-testid="reveal-series">
        <HorizontalCarousel
          title="Trending Series & Episodes"
          eyebrow="POPULAR TELEVISION"
          subtitle="The most-streamed original seasons across the platform"
        >
          {SAMPLE_SERIES_CARDS.map((item) => (
            <ContentCard
              key={`ser-${item.id}`}
              content={item}
              variant="portrait"
              isSaved={watchlistSet.has(item.id)}
              onPlay={handlePlaySimple}
              onInfo={handleOpenDetails}
              onAddToList={handleToggleWatchlist}
            />
          ))}
        </HorizontalCarousel>
      </SectionReveal>

      <SectionReveal data-testid="reveal-blockbusters">
        <HorizontalCarousel
          title="Blockbuster Feature Films"
          eyebrow="CINEMA ARCHIVE"
          subtitle="Theatrical releases, festival favorites, and restored classics"
        >
          {SAMPLE_MOVIE_CARDS.map((item) => (
            <ContentCard
              key={`mov-${item.id}`}
              content={item}
              variant="portrait"
              isSaved={watchlistSet.has(item.id)}
              onPlay={handlePlaySimple}
              onInfo={handleOpenDetails}
              onAddToList={handleToggleWatchlist}
            />
          ))}
        </HorizontalCarousel>
      </SectionReveal>

      {/* ─── Phase 5D: Seamless Cross-Platform Device Continuity ─── */}
      <SectionReveal data-testid="reveal-device-continuity">
        <section
          data-testid="device-continuity-section"
          className="p-6 sm:p-8 rounded-3xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-6 shadow-md"
        >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-secondary)] font-semibold">
                CROSS-PLATFORM CONTINUITY
              </span>
            </div>
            <h3 className="font-display font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
              Start on Smart TV • Continue on Desktop • Resume on Mobile
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-2xl">
              Profile synchronization tracks exact playback timestamps, audio streams, and bonus material seamlessly across your authorized devices.
            </p>
          </div>

          <div className="px-3 py-1.5 rounded-full bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30 text-xs font-mono text-[var(--accent-secondary)] font-semibold shrink-0 self-start sm:self-auto">
            Syncing Profile: {profile.name}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Smart TV */}
          <div
            data-testid="device-card-smart-tv"
            className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3 hover:border-[var(--accent-primary)]/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-secondary)]">
                <Tv className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="font-bold">Living Room 4K Apple TV</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                ACTIVE
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-display font-bold text-[var(--text-primary)] truncate">
                {continueWatchingList[0]?.content.title || 'KALEIDOSCOPE'}
              </p>
              <p className="text-xs font-mono text-[var(--text-muted)]">
                Stopped at {continueWatchingList[0]?.history.progress || 65}% • 4K HDR Atmos
              </p>
            </div>
            <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[var(--accent-primary)] h-full rounded-full transition-all duration-500"
                style={{ width: `${continueWatchingList[0]?.history.progress || 65}%` }}
              />
            </div>
          </div>

          {/* Desktop */}
          <div
            data-testid="device-card-desktop"
            className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3 hover:border-[var(--accent-primary)]/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-secondary)]">
                <Laptop className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="font-bold">MacBook Pro 16&quot;</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                STANDBY
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-display font-bold text-[var(--text-primary)] truncate">
                {continueWatchingList[0]?.content.title || 'KALEIDOSCOPE'}
              </p>
              <p className="text-xs font-mono text-[var(--text-muted)]">
                Ready to stream from saved position
              </p>
            </div>
            <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[var(--accent-primary)] h-full rounded-full transition-all duration-500"
                style={{ width: `${continueWatchingList[0]?.history.progress || 65}%` }}
              />
            </div>
          </div>

          {/* Mobile */}
          <div
            data-testid="device-card-mobile"
            className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3 hover:border-[var(--accent-primary)]/50 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-secondary)]">
                <Smartphone className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="font-bold">Pixel 9 Pro Mobile</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
                SYNCED
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-display font-bold text-[var(--text-primary)] truncate">
                {continueWatchingList[0]?.content.title || 'KALEIDOSCOPE'}
              </p>
              <p className="text-xs font-mono text-[var(--text-muted)]">
                Offline downloads available
              </p>
            </div>
            <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[var(--accent-primary)] h-full rounded-full transition-all duration-500"
                style={{ width: `${continueWatchingList[0]?.history.progress || 65}%` }}
              />
            </div>
          </div>
        </div>
      </section>
      </SectionReveal>

      {/* ─── Navigation Shortcut Footer Banners ─── */}
      <SectionReveal data-testid="reveal-nav-shortcuts">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
        {onExploreSeries && (
          <div
            onClick={onExploreSeries}
            className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/50 transition-all cursor-pointer group flex items-center justify-between"
          >
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase text-[var(--accent-secondary)]">EPISODIC VAULT</span>
              <h3 className="font-display font-bold text-lg text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                Explore All Series &rarr;
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Browse our complete multi-genre television collection.
              </p>
            </div>
          </div>
        )}

        {onExploreMovies && (
          <div
            onClick={onExploreMovies}
            className="p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/50 transition-all cursor-pointer group flex items-center justify-between"
          >
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase text-[var(--accent-secondary)]">THEATRICAL</span>
              <h3 className="font-display font-bold text-lg text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                Explore All Feature Cinema &rarr;
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Dive into 4K HDR theatrical releases and documentaries.
              </p>
            </div>
          </div>
        )}
      </div>
      </SectionReveal>

      {/* ─── Genre Preferences Customizer Modal ─── */}
      {isPreferencesModalOpen && (
        <React.Suspense fallback={null}>
          <GenrePreferencesModal
            isOpen={isPreferencesModalOpen}
            onClose={() => setIsPreferencesModalOpen(false)}
            profile={profile}
            currentGenres={preferredGenres}
            onSave={updatePreferredGenres}
            onReset={resetPreferences}
          />
        </React.Suspense>
      )}

      {/* ─── Interactive Simulated Playback Engine Modal ─── */}
      {Boolean(activePlayback) && (
        <React.Suspense fallback={null}>
          <SimulatedPlayerModal
            isOpen={Boolean(activePlayback)}
            content={activePlayback?.content || null}
            profileId={profile.id}
            episode={activePlayback?.episode}
            initialProgress={activePlayback?.progress || 0}
            onClose={() => setActivePlayback(null)}
            onNavigateToMembership={() => {
              setActivePlayback(null)
              onNavigateToMembership?.()
            }}
            onNextEpisode={(nextEp) => {
              if (activePlayback) {
                setActivePlayback({
                  ...activePlayback,
                  episode: nextEp,
                  progress: 0,
                })
              }
            }}
            onProgressUpdate={updateProgress}
            onMarkCompleted={markCompleted}
          />
        </React.Suspense>
      )}

      {/* Phase 6C: Sponsor Info Modal */}
      {selectedSponsor && (
        <React.Suspense fallback={null}>
          <SponsorInfoModal
            isOpen={Boolean(selectedSponsor)}
            onClose={() => setSelectedSponsor(null)}
            sponsor={selectedSponsor}
          />
        </React.Suspense>
      )}
    </div>
  )
})

HomePage.displayName = 'HomePage'
