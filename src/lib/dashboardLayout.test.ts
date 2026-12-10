import { describe, expect, it } from 'vitest'
import { DEFAULT_LAYOUT, parseLayout } from './personalization'
import { panelGrid, placePanel } from './panelGrid'
import { fixedPanelHeight, movePanelToPoint, projectPanels } from './dashboardLayout'
import type { GridPanel } from './panelGrid'

const stack = (): GridPanel[] => panelGrid(DEFAULT_LAYOUT.map((item, index) => ({ ...item, visible: ['notes', 'tasks', 'hanja'].includes(item.id), width: 12, heightMode: 'auto', placement: { column: 0, row: item.id === 'notes' ? 0 : item.id === 'tasks' ? 6 : item.id === 'hanja' ? 9 : index * 15, height: item.id === 'notes' ? 6 : 3 } })))

describe('main screen flexible panel layout', () => {
  it('preserves existing fixed placements and defaults legacy content panels to auto', () => {
    expect(panelGrid(DEFAULT_LAYOUT).every(item => item.heightMode === 'auto')).toBe(true)
    const saved = parseLayout([{ id: 'notes', width: 4, heightMode: 'fixed', placement: { column: 8, row: 4, height: 6 } }, { id: 'tasks', width: 4, heightMode: 'invalid', placement: { column: 4, row: 1, height: 3 } }])
    expect(saved.find(item => item.id === 'tasks')?.heightMode).toBeUndefined()
    expect(panelGrid(saved).find(item => item.id === 'tasks')?.heightMode).toBe('fixed')
    const auto = placePanel(saved, 'notes', { heightMode: 'auto' })
    expect(parseLayout(auto).find(item => item.id === 'notes')?.heightMode).toBe('auto')
    expect(placePanel(auto, 'notes', { column: 0 }).find(item => item.id === 'notes')?.heightMode).toBe('auto')
  })
  it('grows and shrinks chains of auto panels without leaving the old height behind', () => {
    const grid = stack()
    const large = projectPanels(grid, { notes: 1200, tasks: 500, hanja: 180 })
    expect(large.map(item => [item.id, item.top, item.pixels])).toEqual([['notes', 0, 1200], ['tasks', 1220, 500], ['hanja', 1740, 180]])
    const small = projectPanels(grid, { notes: 200, tasks: 100, hanja: 180 })
    expect(small.map(item => item.top)).toEqual([0, 220, 340])
    expect(grid.find(item => item.id === 'tasks')?.placement.row).toBe(6)
  })
  it('retains deliberate blank rows and fixed sizes while avoiding overlap across columns', () => {
    let grid = stack()
    grid = placePanel(grid, 'notes', { width: 6, heightMode: 'fixed' })
    grid = placePanel(grid, 'tasks', { column: 6, row: 0, width: 6 })
    grid = placePanel(grid, 'hanja', { row: 8 })
    const projected = projectPanels(grid, { notes: 3000, tasks: 900 })
    expect(projected.find(item => item.id === 'notes')?.pixels).toBe(fixedPanelHeight(6))
    const hanja = projected.find(item => item.id === 'hanja')!, tasks = projected.find(item => item.id === 'tasks')!
    expect(hanja.top - tasks.top - tasks.pixels).toBe(5 * 98 + 20)
    expect(hanja.top).toBeGreaterThan(900)
  })
  it('maps pointer positions through auto heights and pushes collisions below the target', () => {
    const grid = stack(), measurements = { notes: 1200, tasks: 200, hanja: 150 }
    const moved = movePanelToPoint(grid, 'hanja', 0, 1220, measurements)
    const projected = projectPanels(moved, measurements)
    expect(projected.find(item => item.id === 'hanja')?.top).toBe(1220)
    const tasks = projected.find(item => item.id === 'tasks')!, hanja = projected.find(item => item.id === 'hanja')!
    expect(tasks.top).toBeGreaterThanOrEqual(hanja.top + hanja.pixels + 20)
    expect(grid.find(item => item.id === 'hanja')?.placement.row).toBe(9)
  })
  it('aligns panels on the same row even when the preceding columns have different content heights', () => {
    const projected = projectPanels(panelGrid(DEFAULT_LAYOUT), { search: 100, shortcuts: 300, tasks: 180, news: 1200, dday: 190, hanja: 350, notes: 500 })
    expect(projected.find(item => item.id === 'news')?.top).toBe(projected.find(item => item.id === 'dday')?.top)
    const dday = projected.find(item => item.id === 'dday')!, hanja = projected.find(item => item.id === 'hanja')!
    expect(hanja.top).toBe(dday.top + dday.pixels + 20)
  })
})
