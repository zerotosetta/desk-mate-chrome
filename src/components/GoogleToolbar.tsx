import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, CircleAlert, LoaderCircle, Plus, RefreshCw, Search, UserRound, UsersRound, X } from 'lucide-react'
import { useGoogleAccount } from '../hooks/useGoogleAccount'
import { GOOGLE_APPS, GOOGLE_LINKS } from '../lib/googleApps'
import type { GoogleAccount } from '../lib/googleIdentity'
import './GoogleToolbar.css'

function AccountAvatar({ account }: { account: GoogleAccount | null }) {
  const [failedPicture, setFailedPicture] = useState<string | null>(null)
  const picture = account?.picture
  return <span className="google-avatar" aria-hidden="true">
    {picture && picture !== failedPicture ? <img src={picture} alt="" referrerPolicy="no-referrer" onError={() => setFailedPicture(picture)} /> : account?.email ? <span>{Array.from(account.name || account.email)[0]?.toLocaleUpperCase()}</span> : <UserRound size={21} strokeWidth={1.7} />}
  </span>
}

export function GoogleToolbar() {
  const account = useGoogleAccount()
  const [open, setOpen] = useState<'apps' | 'account' | null>(null)
  const [query, setQuery] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const appsButton = useRef<HTMLButtonElement>(null)
  const accountButton = useRef<HTMLButtonElement>(null)
  const id = useId()
  const visibleApps = GOOGLE_APPS.filter(app => `${app.name} ${app.keywords}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))

  useLayoutEffect(() => {
    if (!open) return
    const input = panel.current?.querySelector('input')
    if (input) input.focus()
    else panel.current?.focus()
  }, [open])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(null) }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(null)
      ;(open === 'apps' ? appsButton : accountButton).current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape, true)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape, true) }
  }, [open])

  function close() {
    setOpen(null)
    ;(open === 'apps' ? appsButton : accountButton).current?.focus()
  }

  return <div ref={root} className="google-toolbar" onBlur={event => {
    if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpen(null)
  }}>
    <nav className="google-quick-links" aria-label="Google 바로가기">
      <a href={GOOGLE_LINKS.gmail} target="_blank" rel="noopener noreferrer">Gmail</a>
      <a href={GOOGLE_LINKS.images} target="_blank" rel="noopener noreferrer">이미지</a>
    </nav>
    <button ref={appsButton} className={`google-icon-button ${open === 'apps' ? 'active' : ''}`} aria-label="Google 앱" title="Google 앱" aria-haspopup="dialog" aria-expanded={open === 'apps'} aria-controls={open === 'apps' ? `${id}-apps` : undefined} onClick={() => { setOpen(value => value === 'apps' ? null : 'apps'); setQuery('') }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{[5, 12, 19].flatMap(y => [5, 12, 19].map(x => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" />))}</svg>
    </button>
    <button ref={accountButton} className={`google-account-button ${open === 'account' ? 'active' : ''}`} aria-label="Google 계정" title={account.account?.email ? `Google 계정: ${account.account.email}` : 'Google 계정'} aria-haspopup="dialog" aria-expanded={open === 'account'} aria-controls={open === 'account' ? `${id}-account` : undefined} onClick={() => setOpen(value => value === 'account' ? null : 'account')}>
      <AccountAvatar account={account.account} />
    </button>

    {open === 'apps' && <section ref={panel} id={`${id}-apps`} className="google-popover google-apps-panel" role="dialog" aria-label="Google 앱 목록" tabIndex={-1}>
      <div className="google-panel-header"><h2>Google 앱</h2><button className="icon-button" onClick={close} aria-label="Google 앱 닫기"><X size={17} /></button></div>
      <label className="google-app-search"><Search size={15} aria-hidden="true" /><input type="search" aria-label="Google 앱 찾기" placeholder="앱 찾기" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <div className="google-app-grid">{visibleApps.map(app => <a key={app.name} className="google-app-link" href={app.url} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(null)}>{app.icon ? <img src={app.icon} alt="" width="36" height="36" /> : <AccountAvatar account={account.account} />}<span>{app.name}</span></a>)}{visibleApps.length === 0 && <p className="google-app-empty" role="status">일치하는 앱이 없어요.</p>}</div>
      <a className="google-all-products" href={GOOGLE_LINKS.products} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(null)}>Google의 모든 제품 보기<ArrowUpRight size={14} /></a>
    </section>}

    {open === 'account' && <section ref={panel} id={`${id}-account`} className="google-popover google-account-panel" role="dialog" aria-label="Google 계정 메뉴" tabIndex={-1}>
      <div className="google-panel-header"><h2>Google 계정</h2><button className="icon-button" onClick={close} aria-label="Google 계정 닫기"><X size={17} /></button></div>
      <div className="google-profile-summary">
        <AccountAvatar account={account.account} />
        <h3>{!account.ready ? '계정을 확인하고 있어요' : account.account?.name || (account.account ? account.account.source === 'google' ? 'Google에 연결된 계정' : 'Chrome에 연결된 계정' : account.available ? 'Chrome 계정으로 시작하세요' : 'Chrome에서 계정을 확인하세요')}</h3>
        {account.account ? <><p className="google-profile-email">{account.account.email}</p><p className="google-profile-description">{account.account.source === 'google' ? 'Google에서 연결한 프로필입니다.' : '이 Chrome 프로필에 로그인된 계정입니다.'}</p></> : <p className="google-profile-description">{account.ready && (account.available ? 'Chrome 오른쪽 위 프로필에서 로그인하면 계정 이메일이 여기에 표시됩니다.' : '확장 프로그램을 설치한 Chrome에서 로그인 계정을 볼 수 있어요.')}</p>}
        <a className="google-manage-account" href={GOOGLE_LINKS.account} target="_blank" rel="noopener noreferrer">Google 계정 관리<ArrowUpRight size={14} /></a>
      </div>
      {account.configured && <div className="google-profile-connect">
        {account.account?.source !== 'google' && <><p>허용하면 이름과 프로필 사진을 이 새 탭에 표시합니다.</p><button className="primary-button" disabled={account.busy} onClick={() => void account.connectProfile()}>{account.busy && <LoaderCircle size={14} className="spin" />}Google 프로필 연결</button></>}
        {account.profileEnabled && <button className="text-button" disabled={account.busy} onClick={() => void account.hideProfile()}>이름·사진 표시 끄기</button>}
      </div>}
      {account.error && <div className="google-account-error" role="status"><CircleAlert size={15} /><span>{account.error}</span><button className="icon-button" aria-label="계정 다시 확인" onClick={() => void account.refresh()} disabled={account.busy}><RefreshCw size={14} /></button></div>}
      <div className="google-account-actions">
        <a href={GOOGLE_LINKS.chooseAccount} target="_blank" rel="noopener noreferrer"><UsersRound size={17} /><span>Google 계정 선택</span><ArrowUpRight size={14} /></a>
        <a href={GOOGLE_LINKS.addAccount} target="_blank" rel="noopener noreferrer"><Plus size={17} /><span>다른 Google 계정 추가</span><ArrowUpRight size={14} /></a>
        {account.available && <button onClick={() => void account.openChromeSettings()}><UserRound size={17} /><span>Chrome 프로필 설정</span><ArrowUpRight size={14} /></button>}
      </div>
      <p className="google-account-footnote">Google 서비스에서 사용할 계정은 해당 서비스에서 선택할 수 있어요.</p>
    </section>}
  </div>
}
