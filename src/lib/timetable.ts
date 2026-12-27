import type { CalendarEvent } from '../types'

export function minutes(time: string) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
}
export function clockTime(minute: number) {
  return [Math.floor(minute / 60), minute % 60].map(n => String(n).padStart(2, '0')).join(':')
}
export function minuteAt(x: number, y: number) {
  const angle = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI)
  return Math.round(angle * 48 / Math.PI) * 15 % 1440
}
export function point(minute: number, radius: number): [number, number] {
  const angle = minute * Math.PI / 720
  return [160 + radius * Math.sin(angle), 160 - radius * Math.cos(angle)]
}
export function sector(start: number, end: number, inner: number, outer: number) {
  const large = end - start > 720 ? 1 : 0
  return `M${point(start, outer)} A${outer} ${outer} 0 ${large} 1 ${point(end, outer)} L${point(end, inner)} A${inner} ${inner} 0 ${large} 0 ${point(start, inner)}Z`
}

// Overlapping events share the radial space only within their connected group.
export function timeSegments(events: CalendarEvent[]) {
  const intervals = events.flatMap(event => event.startTime && event.endTime
    ? [{ event, start: minutes(event.startTime), end: minutes(event.endTime), lane: 0, lanes: 1 }] : [])
    .sort((a, b) => a.start - b.start || b.end - a.end)
  let ends: number[] = [], first = 0
  for (let i = 0; i < intervals.length; i++) {
    const item = intervals[i]!
    if (ends.every(end => end <= item.start)) {
      first = i
      ends = []
    }
    const free = ends.findIndex(end => end <= item.start)
    item.lane = free < 0 ? ends.length : free
    ends[item.lane] = item.end
    if (free < 0) for (let j = first; j < i; j++) intervals[j]!.lanes = ends.length
    item.lanes = ends.length
  }
  return intervals
}
