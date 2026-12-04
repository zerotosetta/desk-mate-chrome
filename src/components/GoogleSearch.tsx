import { ArrowRight, Search } from 'lucide-react'

export function GoogleSearch({ hidden = false }: { hidden?: boolean }) {
  return <form
    className="google-search"
    role="search"
    aria-label="Google 검색"
    action="https://www.google.com/search"
    method="get"
    hidden={hidden}
    onSubmit={event => {
      const input = event.currentTarget.elements.namedItem('q')
      if (!(input instanceof HTMLInputElement)) return
      input.value = input.value.trim()
      if (!input.value) {
        event.preventDefault()
        input.focus()
      }
    }}
  >
    <Search size={19} className="google-search-icon" aria-hidden="true" />
    <input type="search" name="q" aria-label="Google 검색어" placeholder="Google에서 검색" autoComplete="off" required />
    <button type="submit" aria-label="Google 검색" title="Google 검색"><ArrowRight size={18} aria-hidden="true" /></button>
  </form>
}
