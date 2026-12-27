import { DEFAULT_LAYOUT } from './personalization'
import type { WidgetConfig, WidgetId, WidgetWidth } from '../types'

export const PANEL_DESCRIPTIONS: Record<WidgetId, { description: string; category: string }> = {
  search: { description: '새 탭에서 바로 시작하는 Google 검색', category: '도구' },
  shortcuts: { description: '자주 가는 사이트와 폴더를 가까이에', category: '도구' },
  tasks: { description: '오늘 할 일을 적고 하나씩 완료하기', category: '업무' },
  goals: { description: '한 번의 도전부터 꾸준한 실천까지 기록하기', category: '업무' },
  timetable: { description: '하루 일정을 원으로 보고 목표와 연결하기', category: '업무' },
  news: { description: '관심 있는 소식을 10개씩 모아보기', category: '정보' },
  dday: { description: '다가오는 일정과 남은 날짜 확인하기', category: '업무' },
  hanja: { description: '매일 한 글자와 다양한 예시 단어', category: '정보' },
  notes: { description: '아이디어와 기억할 내용을 자유롭게', category: '업무' },
}

export type LayoutPresetId = 'current' | 'balanced' | 'work' | 'reading' | 'simple' | 'blank'
export const LAYOUT_PRESETS: { id: LayoutPresetId; name: string; description: string }[] = [
  { id: 'current', name: '지금 배치 이어가기', description: '사용하던 배치에서 조금씩 바꾸기' },
  { id: 'balanced', name: '골고루 담기', description: '일상에 필요한 모든 패널을 한곳에' },
  { id: 'work', name: '업무에 집중', description: '할 일과 일정, 메모를 중심으로' },
  { id: 'reading', name: '소식과 배움', description: '뉴스를 넓게, 한자와 메모는 곁에' },
  { id: 'simple', name: '가볍게 시작', description: '검색과 바로가기, 메모만 간결하게' },
  { id: 'blank', name: '빈 화면에서 시작', description: '원하는 패널을 하나씩 직접 고르기' },
]

const PRESET_PANELS: Record<Exclude<LayoutPresetId, 'current' | 'balanced'>, [WidgetId, WidgetWidth][]> = {
  work: [['search', 12], ['shortcuts', 8], ['tasks', 4], ['notes', 8], ['dday', 4]],
  reading: [['search', 12], ['news', 8], ['hanja', 4], ['notes', 4]],
  simple: [['search', 12], ['shortcuts', 6], ['notes', 6]],
  blank: [],
}

export function presetLayout(id: LayoutPresetId, current: WidgetConfig[]): WidgetConfig[] {
  if (id === 'current' || id === 'balanced') return (id === 'current' ? current : DEFAULT_LAYOUT).map(item => ({ ...item }))
  const panels = PRESET_PANELS[id]
  return [
    ...panels.map(([id, width]) => ({ id, width, visible: true })),
    ...DEFAULT_LAYOUT.filter(item => !panels.some(([id]) => id === item.id)).map(item => ({ ...item, visible: false })),
  ]
}
