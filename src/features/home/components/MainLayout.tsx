import React, { useState, useCallback, Suspense, lazy } from 'react'
import { motion } from 'motion/react'
import { BarChart3 } from 'lucide-react'
import type { Profile, AvatarConfig } from '../../profiles/types'
import type { ContentMetadata } from '../../../types'
import { TopNavigation, type NavigationPage } from './TopNavigation'
import { MobileBottomNav } from './MobileBottomNav'
import { HomePage } from '../pages/HomePage'
import { SoundControl } from '../../audio/SoundControl'
import { AmbientAtmosphere } from '../../cinematic/components/AmbientAtmosphere'
import { useReducedMotionPreference } from '../../../hooks/useReducedMotionPreference'
import { ConstellationUpgradeOverlay } from '../../subscription/components/ConstellationUpgradeOverlay'

import { EditProfileModal } from '../../profiles/components/ManageProfiles'

// Code-split non-initial routes & heavy modals for rapid initial startup & low memory footprint
const SeriesPage = lazy(() => import('../pages/SeriesPage').then((m) => ({ default: m.SeriesPage })))
const MoviesPage = lazy(() => import('../pages/MoviesPage').then((m) => ({ default: m.MoviesPage })))
const DiscoverPage = lazy(() => import('../pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })))
const LiveTVPage = lazy(() => import('../pages/LiveTVPage').then((m) => ({ default: m.LiveTVPage })))
const MyListPage = lazy(() => import('../pages/MyListPage').then((m) => ({ default: m.MyListPage })))
const SearchPage = lazy(() => import('../pages/SearchPage').then((m) => ({ default: m.SearchPage })))
const MembershipPage = lazy(() => import('../../subscription/pages/MembershipPage').then((m) => ({ default: m.MembershipPage })))
const AdInsightsPage = lazy(() => import('../../advertising/pages/AdInsightsPage').then((m) => ({ default: m.AdInsightsPage })))
const DeviceExperiencePage = lazy(() => import('../../devices/pages/DeviceExperiencePage').then((m) => ({ default: m.DeviceExperiencePage })))
const ContentDetailsModal = lazy(() => import('../../details/ContentDetailsModal').then((m) => ({ default: m.ContentDetailsModal })))

export interface MainLayoutProps {
  profile: Profile
  profiles: Profile[]
  onSwitchProfile: () => void
  onUpdateProfile: (id: string, updates: Partial<Pick<Profile, 'name' | 'isKidsProfile'>>) => void
  onUpdateAvatar: (id: string, avatarConfig: AvatarConfig) => void
  onDeleteProfile?: (id: string) => boolean
  onReplayIntro?: () => void
  onOpenDevShell?: () => void
  initialPage?: NavigationPage
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  profile,
  profiles,
  onSwitchProfile,
  onUpdateProfile,
  onUpdateAvatar,
  onDeleteProfile,
  onReplayIntro,
  onOpenDevShell,
  initialPage = 'home',
}) => {
  const [activePage, setActivePage] = useState<NavigationPage>(initialPage)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedDetailContent, setSelectedDetailContent] = useState<ContentMetadata | null>(null)
  const [liveTunedChannelId, setLiveTunedChannelId] = useState<string | undefined>(undefined)
  const reducedMotion = useReducedMotionPreference()

  const handleNavigate = useCallback((page: NavigationPage) => {
    setActivePage(page)
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
  }, [reducedMotion])

  const handleSelectContent = useCallback((c: ContentMetadata) => {
    setSelectedDetailContent(c)
  }, [])

  const handleExploreSeries = useCallback(() => handleNavigate('series'), [handleNavigate])
  const handleExploreMovies = useCallback(() => handleNavigate('movies'), [handleNavigate])
  const handleExploreDiscover = useCallback(() => handleNavigate('discover'), [handleNavigate])
  const handleNavigateMembership = useCallback(() => handleNavigate('membership'), [handleNavigate])
  const handleNavigateHome = useCallback(() => handleNavigate('home'), [handleNavigate])

  // Active page renderer
  const renderCurrentPage = () => {
    switch (activePage) {
      case 'home':
        return (
          <HomePage
            profile={profile}
            onExploreSeries={handleExploreSeries}
            onExploreMovies={handleExploreMovies}
            onSelectContent={handleSelectContent}
            onNavigateToMembership={handleNavigateMembership}
          />
        )
      case 'series':
        return (
          <SeriesPage
            profile={profile}
            onSelectContent={handleSelectContent}
            onExploreDiscover={handleExploreDiscover}
          />
        )
      case 'movies':
        return (
          <MoviesPage
            profile={profile}
            onSelectContent={handleSelectContent}
            onExploreDiscover={handleExploreDiscover}
          />
        )
      case 'discover':
        return (
          <DiscoverPage
            profile={profile}
            onSelectContent={handleSelectContent}
          />
        )
      case 'livetv':
        return (
          <LiveTVPage
            profile={profile}
            initialChannelId={liveTunedChannelId}
            onSelectContent={handleSelectContent}
            onNavigateToMembership={handleNavigateMembership}
          />
        )
      case 'mylist':
        return (
          <MyListPage
            profile={profile}
            onExploreHome={handleNavigateHome}
            onExploreDiscover={handleExploreDiscover}
            onSelectContent={handleSelectContent}
          />
        )
      case 'search':
        return (
          <SearchPage
            profile={profile}
            onSelectContent={handleSelectContent}
          />
        )
      case 'membership':
        return (
          <MembershipPage
            profile={profile}
            onNavigateHome={handleNavigateHome}
          />
        )
      case 'ad-insights':
        return (
          <AdInsightsPage
            profile={profile}
            onNavigateHome={handleNavigateHome}
          />
        )
      case 'devices':
        return (
          <DeviceExperiencePage
            profile={profile}
            onNavigateToMembership={handleNavigateMembership}
            onSelectContent={handleSelectContent}
            onPlayContent={handleSelectContent}
          />
        )
      default:
        return (
          <HomePage
            profile={profile}
            onExploreSeries={handleExploreSeries}
            onExploreMovies={handleExploreMovies}
            onSelectContent={handleSelectContent}
          />
        )
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-transparent text-[var(--text-primary)] flex flex-col justify-between antialiased selection:bg-[var(--accent-primary)] selection:text-[var(--accent-contrast)]">
      {/* ─── Intelligent Page-Aware Ambient Atmosphere ─── */}
      <AmbientAtmosphere
        activePage={activePage}
        selectedDetailContent={selectedDetailContent}
      />

      {/* ─── Persistent Top Navigation ─── */}
      <TopNavigation
        activePage={activePage}
        onNavigate={handleNavigate}
        profile={profile}
        onSwitchProfile={onSwitchProfile}
        onManageProfile={() => setIsEditModalOpen(true)}
        onReplayIntro={onReplayIntro}
        onOpenDevShell={onOpenDevShell}
      />

      {/* ─── Main Content Container with Crisp Non-Blocking Transitions ─── */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 md:pb-12 pb-24">
        <motion.div
          key={activePage}
          initial={reducedMotion ? false : { opacity: 0.72, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.14, ease: 'easeOut' }}
        >
          <Suspense
            fallback={
              <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-[var(--accent-primary)]/30 border-t-[var(--accent-primary)] animate-spin" />
                <span className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
                  Loading Section...
                </span>
              </div>
            }
          >
            {renderCurrentPage()}
          </Suspense>
        </motion.div>
      </main>

      {/* ─── Mobile Bottom Navigation (Visible on md:hidden) ─── */}
      <MobileBottomNav activePage={activePage} onNavigate={handleNavigate} />

      {/* ─── Global Streaming Footer ─── */}
      <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-nav)] backdrop-blur-md py-6 pb-24 md:pb-6" data-testid="global-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[var(--text-muted)]">
          <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
            <span className="font-pixel font-bold text-[var(--text-primary)] text-sm tracking-wider flex items-center">
              PIXEL<span className="text-[var(--accent-primary)]">+</span>
            </span>
            <span>•</span>
            <span className="text-[var(--accent-secondary)]">ONE STORY. EVERY SCREEN.</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">Linear &amp; On-Demand Streaming</span>
          </div>

          <div className="flex items-center gap-4 flex-wrap justify-center">
            <button
              type="button"
              data-testid="footer-ad-insights-btn"
              onClick={() => handleNavigate('ad-insights')}
              className="hover:text-[var(--text-primary)] hover:underline flex items-center gap-1.5 cursor-pointer transition-colors text-amber-300 hover:text-amber-200"
              title="Open Advertising &amp; Sponsorship Insights"
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
              <span>Ad Insights</span>
            </button>
            <span>•</span>
            <span>
              Profile: <strong className="text-[var(--text-primary)]">{profile.name}</strong>
            </span>
            <SoundControl variant="inline" />
          </div>
        </div>
      </footer>

      {/* ─── Dedicated Content Details Experience ─── */}
      {selectedDetailContent && (
        <Suspense fallback={null}>
          <ContentDetailsModal
            isOpen={Boolean(selectedDetailContent)}
            content={selectedDetailContent}
            onClose={() => setSelectedDetailContent(null)}
            profile={profile}
            onSelectRelated={(c) => setSelectedDetailContent(c)}
            onWatchLive={(channelId) => {
              setSelectedDetailContent(null)
              setLiveTunedChannelId(channelId)
              handleNavigate('livetv')
            }}
            onWatchCatchUp={(_programId, channelId) => {
              setSelectedDetailContent(null)
              setLiveTunedChannelId(channelId)
              handleNavigate('livetv')
            }}
            onNavigateToMembership={() => {
              setSelectedDetailContent(null)
              handleNavigate('membership')
            }}
          />
        </Suspense>
      )}

      {/* ─── Edit Active Profile Modal ─── */}
      <EditProfileModal
        profile={profile}
        isOpen={isEditModalOpen}
        canDelete={profiles.length > 1}
        onClose={() => setIsEditModalOpen(false)}
        onUpdate={onUpdateProfile}
        onUpdateAvatar={onUpdateAvatar}
        onDelete={(id) => {
          if (onDeleteProfile) {
            const ok = onDeleteProfile(id)
            if (ok) {
              setIsEditModalOpen(false)
              onSwitchProfile()
            }
          }
        }}
      />

      {/* ─── Constellation Plan Upgrade Celebration Overlay ─── */}
      <ConstellationUpgradeOverlay />
    </div>
  )
}
