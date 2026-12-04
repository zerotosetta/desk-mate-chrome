import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, Leaf, Palette, Star } from 'lucide-react'
import { ARTWORKS } from '../lib/constants'
import type { Settings } from '../types'
import { useArtwork } from '../hooks/useArtwork'
import type { ThemeAsset, ThemeSet } from '../types'
import { themeImage } from '../lib/themes'
import { dailyWisdom } from '../lib/wisdom'

export function Hero({ settings, customImage, onCustomize, ready, theme, themeAssets, calendar, savedWisdomIds, onBookmarkWisdom, onOpenWisdomBookmarks }: { settings: Settings; customImage: string | null; onCustomize: () => void; ready: boolean; theme: ThemeSet | null; themeAssets: Record<string, ThemeAsset>; calendar: ReactNode; savedWisdomIds: ReadonlySet<string>; onBookmarkWisdom: (id: string) => void; onOpenWisdomBookmarks: () => void }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const update = () => setNow(new Date())
    const onVisible = () => { if (document.visibilityState === 'visible') update() }
    const timer = window.setInterval(update, 1000)
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  const selectedArt = useArtwork(settings, !!customImage, ready && !theme, now)
  const art = ARTWORKS.find(item => item.id === selectedArt) ?? ARTWORKS[0]
  const custom = selectedArt === 'custom' && !!customImage
  const hour = now.getHours()
  const greeting = hour < 6 ? '고요한 새벽이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '여유로운 오후 보내세요' : '오늘 하루도 수고했어요'
  const wisdom = dailyWisdom(now)
  const bookmarked = savedWisdomIds.has(wisdom.id)
  const bookmarkLabel = `오늘의 ${wisdom.kind === 'quote' ? '명언' : '속담'} 북마크 ${bookmarked ? '해제' : '저장'}`
  const clockText = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  const [clockHour, clockMinute] = clockText.split(':')
  return <section className={`hero ${theme ? 'hero-theme' : custom ? 'hero-custom' : ''} ${theme?.design.mainImage === 'themes/woori-wibee.png' ? 'hero-wibee' : ''}`} aria-label="나만의 아트">
    <img className="hero-art" src={theme ? themeImage(theme.design.mainImage, themeAssets) || 'art/grove.svg' : custom ? customImage : art.file} alt="" />
    {(theme || custom) && <div className="hero-shade" style={{ opacity: (theme ? theme.design.heroShade : settings.imageShade) / 100 }} />}
    <div className="hero-content">
      <div className="hero-eyebrow"><Leaf size={14} strokeWidth={1.6} /><span>A LITTLE SPACE FOR YOU</span></div>
      {settings.showClock && <time className="clock" dateTime={now.toISOString()} aria-label={clockText}>{clockHour}<span className={`clock-separator ${now.getSeconds() % 2 ? 'clock-separator-off' : ''}`} aria-hidden="true">:</span>{clockMinute}</time>}
      <figure className="daily-wisdom" key={wisdom.id} data-wisdom-id={wisdom.id} data-kind={wisdom.kind} aria-label="오늘의 한 문장">
        <div className="wisdom-quote-row"><blockquote cite={wisdom.sourceUrl}><h1>{wisdom.text}</h1></blockquote><button className="wisdom-bookmark" type="button" aria-label={bookmarkLabel} title={bookmarkLabel} aria-pressed={bookmarked} disabled={!ready} onClick={() => onBookmarkWisdom(wisdom.id)}><Star size={20} strokeWidth={1.6} aria-hidden="true" /></button></div>
        <figcaption className="wisdom-credit">
          <span>{wisdom.kind === 'quote' ? '오늘의 명언' : '오늘의 속담'}</span><span aria-hidden="true">·</span>
          {wisdom.sourceUrl ? <a href={wisdom.sourceUrl} target="_blank" rel="noopener noreferrer" title={`${wisdom.source} · 한국어 옮김`} aria-label={`${wisdom.author}, ${wisdom.source} 원문 보기`}>{wisdom.author}<ArrowUpRight size={12} aria-hidden="true" /></a> : <span>{wisdom.author}</span>}
          <button className="wisdom-collection-link" disabled={!ready} onClick={onOpenWisdomBookmarks} aria-label={`모아둔 문장 ${savedWisdomIds.size}개 보기`}>모아둔 문장<span>{savedWisdomIds.size}</span></button>
        </figcaption>
      </figure>
      <p className="hero-greeting">{settings.name && `${settings.name}님, `}{greeting}.</p>
    </div>
    {calendar}
    <div className="hero-bottom">
      <span className="art-caption"><span className="art-number">{theme ? 'THEME' : custom ? 'MY ART' : `ART ${art.number}`}</span>{theme ? theme.name : custom ? '내가 담은 풍경' : art.name}<span className="caption-dot">·</span><span className="art-english">{theme ? 'A world of your own' : custom ? 'My own little view' : art.caption}</span></span>
      <button className="art-change" onClick={onCustomize} disabled={!ready}><Palette size={14} />아트 바꾸기<ArrowUpRight size={14} /></button>
    </div>
  </section>
}
