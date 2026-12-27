import { describe, expect, it } from 'vitest'
import { DEFAULT_LAYOUT, parseLayout } from './personalization'
import { addGridPanel, gridReadingOrder, panelGrid, panelsOverlap, placePanel } from './panelGrid'
import type { GridPanel } from './panelGrid'
import { LAYOUT_PRESETS, presetLayout } from './layoutWizard'

function valid(layout: GridPanel[]) {
  const visible = layout.filter(item => item.visible)
  expect(new Set(layout.map(item => item.id)).size).toBe(DEFAULT_LAYOUT.length)
  for (const item of visible) {
    expect(item.placement.column % 2).toBe(0)
    expect(item.placement.column).toBeGreaterThanOrEqual(0)
    expect(item.placement.column + item.width).toBeLessThanOrEqual(12)
    expect(item.placement.row).toBeGreaterThanOrEqual(0)
    expect(item.placement.row).toBeLessThanOrEqual(200)
    expect(item.placement.height).toBeGreaterThanOrEqual(1)
    expect(item.placement.height).toBeLessThanOrEqual(14)
    for (const other of visible) if (other.id !== item.id) expect(panelsOverlap(item, other)).toBe(false)
  }
}

describe('panel grid placement', () => {
  it('converts the old layout while preserving the news/sidebar relationship and hidden panels', () => {
    const grid = panelGrid(DEFAULT_LAYOUT)
    const news = grid.find(item => item.id === 'news')!, dday = grid.find(item => item.id === 'dday')!
    expect(news.placement.column).toBe(0)
    expect(dday.placement.column).toBe(8)
    expect(dday.placement.row).toBe(news.placement.row)
    expect(grid.find(item => item.id === 'hanja')!.placement.row).toBe(dday.placement.row + dday.placement.height)
    valid(grid)
    expect(panelGrid(grid)).toEqual(grid)
    expect(DEFAULT_LAYOUT.every(item => !item.placement)).toBe(true)
  })
  it('keeps a moved panel at the drop target and pushes neighbors without overlapping or dropping data', () => {
    let grid = panelGrid(presetLayout('blank', DEFAULT_LAYOUT))
    grid = addGridPanel(addGridPanel(grid, 'notes'), 'tasks')
    const moved = placePanel(grid, 'notes', { column: 4, row: 0 })
    expect(moved.find(item => item.id === 'notes')!.placement).toEqual({ column: 4, row: 0, height: 6 })
    expect(moved.find(item => item.id === 'tasks')!.placement.row).toBe(6)
    expect(grid.find(item => item.id === 'notes')!.placement.column).toBe(0)
    valid(moved)
    const resized = placePanel(moved, 'notes', { width: 8, height: 7 })
    expect(resized.find(item => item.id === 'tasks')!.placement.row).toBe(7)
    valid(resized)
  })
  it('bounds repeated moves and resizes, repairs collisions, and restores every selectable preset', () => {
    for (const preset of LAYOUT_PRESETS) {
      let grid = panelGrid(presetLayout(preset.id, DEFAULT_LAYOUT))
      for (const panel of DEFAULT_LAYOUT) grid = addGridPanel(grid, panel.id)
      for (let i = 0; i < 40; i++) {
        grid = placePanel(grid, DEFAULT_LAYOUT[i % DEFAULT_LAYOUT.length]!.id, { column: (i * 7) % 20 - 4, row: i % 6 - 2, height: i % 20 - 3, width: [4, 6, 8, 12][i % 4] as 4 | 6 | 8 | 12 })
        valid(grid)
      }
      expect(panelGrid(parseLayout(grid))).toEqual(grid)
    }
  })
  it('validates stored coordinates without losing the existing width, visibility or order', () => {
    const layout = parseLayout([{ id: 'notes', width: 6, visible: false, placement: { column: 6, row: 8, height: 4 } }, { id: 'news', width: 8, placement: { column: 10, row: -1, height: 99 } }])
    expect(layout.find(item => item.id === 'notes')).toEqual({ id: 'notes', width: 6, visible: false, placement: { column: 6, row: 8, height: 4 } })
    expect(layout.find(item => item.id === 'news')?.placement).toBeUndefined()
    expect(layout.find(item => item.id === 'news')?.width).toBe(8)
    expect(parseLayout(layout)).toEqual(layout)
    const grid = placePanel(panelGrid(DEFAULT_LAYOUT), 'notes', { column: 0, row: 0 })
    expect(gridReadingOrder(grid)[0]?.id).toBe('notes')
    expect(gridReadingOrder(grid).map(item => item.id)).toHaveLength(DEFAULT_LAYOUT.length)
    const overlapping = panelGrid(DEFAULT_LAYOUT.map(item => ({ ...item, width: 12, placement: { column: 0, row: 200, height: 14 } })))
    valid(overlapping)
    expect(panelGrid(parseLayout(overlapping))).toEqual(overlapping)
  })
})
