import { Bed, BookOpen, BriefcaseBusiness, Coffee, Dumbbell, Flag, Guitar, Laptop, Moon, Music, NotebookPen, Plane, Sofa, Trophy, Utensils, Footprints } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { CalendarEvent } from '../types'

const icons: [RegExp, LucideIcon][] = [
  [/수면|잠자|취침|낮잠/, Bed], [/아침|커피|차 한/, Coffee], [/식사|점심|저녁(?!.*휴식)|요리/, Utensils],
  [/기타|악기/, Guitar], [/음악|피아노|노래/, Music], [/여행|여권|비행/, Plane], [/공부|독서|(?<!산)책|읽기/, BookOpen],
  [/업무|일하기|코딩|개발/, Laptop], [/체육|운동|헬스|근력/, Dumbbell], [/산책|걷기|달리|러닝/, Footprints],
  [/휴식|쉬기/, Sofa], [/회의|출근/, BriefcaseBusiness], [/일기|쓰기|글/, NotebookPen], [/밤/, Moon],
]
export const plannerIcon = (name: string, done = false) => done ? Trophy : icons.find(([pattern]) => pattern.test(name))?.[1] ?? Flag
export function eventTone(event: CalendarEvent) {
  if (event.color === 'rose') return '#efadaf'
  if (event.color === 'sage') return '#b6cba0'
  const i = icons.findIndex(([pattern]) => pattern.test(event.title))
  return ['#cbc5eb', '#f3b9b6', '#ffcf90', '#b6cba0', '#b2cfcd', '#c5d4e3', '#b6cba0', '#bed3ec', '#f7c3b7', '#dfcbde', '#f5dda4'][i] ?? '#bdd1ea'
}
