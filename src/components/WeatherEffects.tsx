import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import type { WeatherEffect } from '../lib/weather'

const particles = Array.from({ length: 72 }, (_, index) => ({
  left: `${(index * 61.8034) % 130 - 5}%`,
  '--drift': `${18 + index % 7 * 9}px`,
  '--size': `${2 + index % 4}px`,
  '--rain-duration': `${.65 + index % 9 * .09}s`,
  '--snow-duration': `${9 + index % 11}s`,
  '--delay': `${-index * 1.37}s`,
  '--particle-opacity': .35 + index % 6 * .12,
} as CSSProperties))

export function WeatherEffects({ effect, intensity }: { effect: WeatherEffect; intensity: number }) {
  const [paused, setPaused] = useState(document.hidden)
  useEffect(() => {
    const update = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  if (effect === 'none' || intensity <= 0) return null
  const count = Math.round((effect === 'snow' ? 26 : 36) + intensity * .36)
  return <div className={`weather-effects weather-${effect} ${paused ? 'weather-paused' : ''}`} data-weather={effect} aria-hidden="true" style={{ '--weather-opacity': .16 + intensity * .005 } as CSSProperties}>
    {effect === 'fog' ? <><i className="weather-mist" /><i className="weather-mist weather-mist-back" /></> : particles.slice(0, count).map((style, index) => <i key={index} className="weather-particle" style={style} />)}
  </div>
}
