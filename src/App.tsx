import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { CircleAlert, Leaf, Maximize2, Minimize2, PanelsTopLeft, Plus, SlidersHorizontal } from 'lucide-react'
import { useWorkspace } from './hooks/useWorkspace'
import { useWeather } from './hooks/useWeather'
import { WeatherEffects } from './components/WeatherEffects'
import { WeatherButton, WeatherDialog } from './components/WeatherControl'
import type { WeatherEffect } from './lib/weather'
import { Hero } from './components/Hero'
import { WisdomBookmarksDialog } from './components/WisdomBookmarksDialog'
import { GoogleSearch } from './components/GoogleSearch'
import { GoogleToolbar } from './components/GoogleToolbar'
import { NewsPanel } from './components/NewsPanel'
import { NotesPanel } from './components/NotesPanel'
import { CustomizeDialog } from './components/CustomizeDialog'
import { FeedsDialog } from './components/FeedsDialog'
import { ShortcutsPanel } from './components/ShortcutsPanel'
import { TodosPanel } from './components/TodosPanel'
import { LayoutDialog } from './components/LayoutDialog'
import { ThemeDialog } from './components/ThemeDialog'
import { HanjaPanel } from './components/HanjaPanel'
import { DDayPanel } from './components/DDayPanel'
import { CalendarOverlay } from './components/CalendarOverlay'
import { groupSidebarWidgets } from './lib/personalization'
import { gridReadingOrder, panelGrid } from './lib/panelGrid'
import type { WidgetConfig } from './types'
import { themeBackdropStyle, themeStyle } from './lib/themes'
import '@fontsource/gowun-batang/400.css'
import '@fontsource/gowun-batang/700.css'
import '@fontsource/gowun-dodum/400.css'
import '@fontsource/cinzel/400.css'
import './App.css'
import './Personalization.css'
import './Themes.css'
import './Hero.css'
import './components/CalendarOverlay.css'
import './components/Weather.css'
import './components/WisdomBookmarks.css'
import './PanelReadability.css'

export default function App() {
  const workspace = useWorkspace()
  const [dialog, setDialog] = useState<'customize' | 'feeds' | 'layout' | 'themes' | 'weather' | 'wisdom' | null>(null)
  const [layoutStep, setLayoutStep] = useState(0)
  const placedLayout = workspace.layout.some(item => item.placement)
  const visiblePanels = workspace.layout.filter(item => item.visible)
  const openLayout = (step: number) => { setLayoutStep(step); setDialog('layout') }
  const weather = useWeather(workspace.weatherPreferences, workspace.ready)
  const [weatherPreview, setWeatherPreview] = useState<WeatherEffect | null>(null)
  const [focused, setFocused] = useState(false)
  const [today, setToday] = useState(() => new Date())
  const panelText = workspace.settings.clearPanels ? workspace.settings.panelTextAdjustments : { title: 0, body: 0, caption: 0 }
  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 30000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !dialog) setFocused(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog])
  const renderWidget = (widget: WidgetConfig) => <div key={widget.id} className={`widget widget-${widget.id}`} data-widget={widget.id} hidden={!widget.visible} style={placedLayout && widget.placement ? { gridColumn: `${widget.placement.column + 1} / span ${widget.width}`, gridRow: `${widget.placement.row + 1} / span ${widget.placement.height}` } : { gridColumn: `span ${widget.width}` }}>
    {widget.id === 'search' && <GoogleSearch hidden={false} />}
    {widget.id === 'shortcuts' && <ShortcutsPanel workspace={workspace} />}
    {widget.id === 'tasks' && <TodosPanel workspace={workspace} />}
    {widget.id === 'news' && <NewsPanel workspace={workspace} onManage={() => setDialog('feeds')} />}
    {widget.id === 'notes' && <NotesPanel workspace={workspace} />}
    {widget.id === 'hanja' && <HanjaPanel />}
    {widget.id === 'dday' && <DDayPanel workspace={workspace} />}
  </div>
  return <div className={`app theme-${workspace.settings.accent} ${workspace.activeTheme ? 'theme-set' : ''} ${focused ? 'focus-mode' : ''} ${workspace.settings.clearPanels ? 'clear-panels' : ''}`} style={workspace.activeTheme ? themeStyle(workspace.activeTheme.design) : undefined} data-theme-id={workspace.activeTheme?.id}>
    {workspace.activeTheme && <div className="theme-page-backdrop" aria-hidden="true" style={themeBackdropStyle(workspace.activeTheme.design, workspace.themeAssets)} />}
    <WeatherEffects effect={dialog === 'weather' && weatherPreview ? weatherPreview : weather.effect} intensity={workspace.weatherPreferences.intensity} />
    <a className="skip-link" href="#main">본문으로 건너뛰기</a>
    <div className="page-shell">
      <header className="topbar google-topbar">
        <div className="brand" aria-label="틈, 나만의 새 탭"><img src="favicon.svg" alt="" width="31" height="31" /><span className="brand-word">teum<span>.</span></span><span className="brand-divider" /><span className="brand-caption">일상에 작은 틈</span></div>
        <GoogleToolbar />
      </header>
      <div className="workspace-toolbar">
        <div className="workspace-date-weather"><time className="header-date" dateTime={today.toLocaleDateString('en-CA')}>{today.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</time><WeatherButton workspace={workspace} weather={weather} onClick={() => { setWeatherPreview(null); setDialog('weather') }} /></div>
        <div className="header-actions"><button className={`icon-button focus-button ${focused ? 'active' : ''}`} aria-label={focused ? '집중 모드 종료' : '집중 모드'} aria-pressed={focused} title={focused ? '집중 모드 종료 (Esc)' : '집중 모드'} onClick={() => setFocused(value => !value)}>{focused ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button><button className="customize-button panel-add-button" aria-label="패널 추가" title="패널 추가" disabled={!workspace.ready} onClick={() => openLayout(1)}><Plus size={15} /><span>패널 추가</span></button><button className="customize-button layout-button" aria-label="화면 편집" title="패널 배치 마법사" disabled={!workspace.ready} onClick={() => openLayout(0)}><PanelsTopLeft size={15} /><span>화면 편집</span></button><button className="customize-button" disabled={!workspace.ready} onClick={() => setDialog('customize')}><SlidersHorizontal size={15} />내 공간 꾸미기</button></div>
      </div>
      {(workspace.saveError || workspace.loadError) && <div className="storage-error" role="alert"><CircleAlert size={17} /><span>{workspace.loadError ? '저장된 데이터를 불러오지 못했어요. 페이지를 다시 열어 주세요.' : '변경 내용을 저장하지 못했어요. 저장 공간을 확인한 뒤 다시 시도해 주세요.'}</span><button onClick={workspace.loadError ? () => window.location.reload() : workspace.retry}>다시 시도</button></div>}
      <main id="main">
        <Hero settings={workspace.settings} customImage={workspace.customImage} ready={workspace.ready} theme={workspace.activeTheme} themeAssets={workspace.themeAssets} onCustomize={() => setDialog(workspace.activeTheme ? 'themes' : 'customize')} calendar={<CalendarOverlay workspace={workspace} />} savedWisdomIds={new Set(workspace.wisdomBookmarks.map(({ wisdom }) => wisdom.id))} onBookmarkWisdom={id => void workspace.toggleWisdomBookmark(id)} onOpenWisdomBookmarks={() => setDialog('wisdom')} />
        <div className={`dashboard widget-grid ${placedLayout ? 'placed-grid' : ''}`} hidden={focused} style={{ '--panel-title-step': `${panelText.title}px`, '--panel-body-step': `${panelText.body}px`, '--panel-caption-step': `${panelText.caption}px` } as CSSProperties}>
          {placedLayout ? gridReadingOrder(panelGrid(workspace.layout)).filter(item => item.visible).map(renderWidget) : groupSidebarWidgets(visiblePanels).map(group => group.length === 1 ? renderWidget(group[0]!) :
            <div className="widget-stack" key={group.map(widget => widget.id).join('-')} hidden={group.every(widget => !widget.visible)}>{group.map(renderWidget)}</div>)}
          {!visiblePanels.length && <div className="dashboard-empty"><p>필요한 패널을 더해 나만의 새 탭을 만들어보세요.</p><button className="secondary-button" disabled={!workspace.ready} onClick={() => openLayout(1)}><Plus size={15} />첫 패널 추가</button></div>}
        </div>
      </main>
      <footer className="page-footer"><span><Leaf size={13} strokeWidth={1.5} />잠깐의 여백이, 새로운 시작이 되도록.</span><a href="privacy.html" target="_blank" rel="noopener noreferrer">개인정보처리방침</a><span>YOUR SPACE. YOUR PACE.</span></footer>
    </div>
    {dialog === 'customize' && <CustomizeDialog workspace={workspace} onClose={() => setDialog(null)} onThemes={() => setDialog('themes')} />}
    {dialog === 'feeds' && <FeedsDialog workspace={workspace} onClose={() => setDialog(null)} />}
    {dialog === 'layout' && <LayoutDialog workspace={workspace} initialStep={layoutStep} onClose={() => setDialog(null)} />}
    {dialog === 'themes' && <ThemeDialog workspace={workspace} onClose={() => setDialog(null)} />}
    {dialog === 'weather' && <WeatherDialog workspace={workspace} weather={weather} preview={weatherPreview} onPreview={setWeatherPreview} onClose={() => { setWeatherPreview(null); setDialog(null) }} />}
    {dialog === 'wisdom' && <WisdomBookmarksDialog workspace={workspace} onClose={() => setDialog(null)} />}
  </div>
}
