import { useEffect, useState } from 'react'
import { dailyArt, eligibleArts } from '../lib/personalization'
import { storage } from '../lib/storage'
import type { ArtId, Settings } from '../types'

export function useArtwork(settings: Settings, hasCustom: boolean, ready: boolean, now: Date): ArtId {
  const favoritesKey = eligibleArts(settings.favoriteArts, hasCustom).join(',')
  const [tabArt, setTabArt] = useState<{ key: string; art: ArtId } | null>(null)
  const mode = settings.artRotation
  useEffect(() => {
    if (!ready || mode !== 'tab' || !favoritesKey) return
    let cancelled = false
    const choose = async () => {
      if (cancelled) return
      const arts = favoritesKey.split(',') as ArtId[]
      const previous = await storage.get<ArtId>('lastTabArt')
      if (cancelled) return
      const next = arts[(arts.indexOf(previous!) + 1) % arts.length]!
      await storage.set('lastTabArt', next)
      if (!cancelled) setTabArt({ key: favoritesKey, art: next })
    }
    const timer = window.setTimeout(() => {
      // A lock keeps simultaneous new tabs from choosing the same next picture.
      void (navigator.locks ? navigator.locks.request('teum-art-cycle', choose) : choose()).catch(() => {
        if (!cancelled) setTabArt({ key: favoritesKey, art: favoritesKey.split(',')[0] as ArtId })
      })
    }, 0)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [ready, mode, favoritesKey])
  if (mode === 'daily') return dailyArt(eligibleArts(settings.favoriteArts, hasCustom), settings.art, now)
  if (mode === 'tab' && tabArt?.key === favoritesKey) return tabArt.art
  return settings.art
}
