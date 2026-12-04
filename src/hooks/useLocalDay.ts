import { useEffect, useState } from 'react'

export function useLocalDay() {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    let timer: number
    const update = () => {
      const now = new Date()
      setToday(now)
      window.clearTimeout(timer)
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      // The bounded retry also handles a clock/time-zone change in an open tab.
      timer = window.setTimeout(update, Math.min(midnight.getTime() - now.getTime(), 60_000))
    }
    const onVisible = () => { if (document.visibilityState === 'visible') update() }
    update()
    window.addEventListener('focus', update)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', update)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return today
}
