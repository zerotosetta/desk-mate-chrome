import { groupSidebarWidgets } from './personalization'
import type { PanelHeightMode, PanelPlacement, WidgetConfig, WidgetId, WidgetWidth } from '../types'

export type GridPanel = WidgetConfig & { placement: PanelPlacement }
export const PANEL_HEIGHTS: Record<WidgetId, number> = { search: 1, shortcuts: 3, tasks: 3, goals: 5, timetable: 5, news: 9, dday: 3, hanja: 5, notes: 6 }
export const GRID_WIDTHS: WidgetWidth[] = [4, 6, 8, 12]
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function panelsOverlap(a: GridPanel, b: GridPanel): boolean {
  return a.placement.column < b.placement.column + b.width && a.placement.column + a.width > b.placement.column &&
    a.placement.row < b.placement.row + b.placement.height && a.placement.row + a.placement.height > b.placement.row
}

function vacant(panel: GridPanel, placed: GridPanel[]): GridPanel {
  let candidate = panel
  let collisions = placed.filter(other => panelsOverlap(candidate, other))
  while (collisions.length) {
    candidate = { ...candidate, placement: { ...candidate.placement, row: Math.max(...collisions.map(other => other.placement.row + other.placement.height)) } }
    collisions = placed.filter(other => panelsOverlap(candidate, other))
  }
  return candidate.placement.row > 200 ? firstSpace(candidate, placed) : candidate
}

function firstSpace(panel: GridPanel, placed: GridPanel[]): GridPanel {
  const lastRow = Math.max(0, ...placed.map(item => item.placement.row + item.placement.height))
  for (let row = 0; row <= lastRow; row++) for (let column = 0; column <= 12 - panel.width; column += 2) {
    const candidate = { ...panel, placement: { ...panel.placement, column, row } }
    if (!placed.some(other => panelsOverlap(candidate, other))) return candidate
  }
  return { ...panel, placement: { ...panel.placement, column: 0, row: lastRow } }
}

// Legacy layouts keep their adjacent sidebar stack when first opened in the grid.
export function panelGrid(layout: WidgetConfig[]): GridPanel[] {
  const result = layout.map(item => ({ ...item, heightMode: item.heightMode ?? (item.placement ? 'fixed' as const : 'auto' as const), placement: { column: 0, row: 0, height: PANEL_HEIGHTS[item.id], ...item.placement } }))
  const visible = result.filter(item => item.visible)
  const placed: GridPanel[] = []
  if (layout.some(item => item.visible && item.placement)) {
    for (const item of visible.filter(item => layout.find(original => original.id === item.id)?.placement).sort((a, b) => a.placement.row - b.placement.row || a.placement.column - b.placement.column)) placed.push(vacant(item, placed))
    for (const item of visible.filter(item => !placed.some(other => other.id === item.id))) placed.push(firstSpace(item, placed))
  } else {
    for (const group of groupSidebarWidgets(visible)) {
      const first = group[0]! as GridPanel
      const block = firstSpace({ ...first, placement: { ...first.placement, height: group.reduce((sum, item) => sum + (item as GridPanel).placement.height, 0) } }, placed)
      let row = block.placement.row
      for (const item of group as GridPanel[]) {
        placed.push({ ...item, placement: { ...item.placement, column: block.placement.column, row } })
        row += item.placement.height
      }
    }
  }
  return result.map(item => placed.find(other => other.id === item.id) ?? item)
}

// Keep the moved panel under the pointer and shift overlapping panels downward.
export function placePanel(layout: WidgetConfig[], id: WidgetId, patch: Partial<PanelPlacement> & { width?: WidgetWidth; heightMode?: PanelHeightMode }): GridPanel[] {
  const grid = panelGrid(layout)
  const current = grid.find(item => item.id === id && item.visible)
  if (!current) return grid
  const width = patch.width ?? current.width
  const desired = { ...current, width, heightMode: patch.heightMode ?? current.heightMode, placement: {
    column: clamp(Math.round((patch.column ?? current.placement.column) / 2) * 2, 0, 12 - width),
    row: clamp(Math.round(patch.row ?? current.placement.row), 0, 80),
    height: clamp(Math.round(patch.height ?? current.placement.height), 1, 14),
  } }
  const placed: GridPanel[] = [desired]
  for (const item of grid.filter(item => item.visible && item.id !== id).sort((a, b) => a.placement.row - b.placement.row || a.placement.column - b.placement.column)) placed.push(vacant(item, placed))
  return grid.map(item => placed.find(other => other.id === item.id) ?? item)
}

export function addGridPanel(layout: WidgetConfig[], id: WidgetId): GridPanel[] {
  const grid = panelGrid(layout)
  const panel = grid.find(item => item.id === id)
  if (!panel || panel.visible) return grid
  const added = firstSpace({ ...panel, visible: true }, grid.filter(item => item.visible))
  return grid.map(item => item.id === id ? added : item)
}

export function gridReadingOrder(layout: GridPanel[]): GridPanel[] {
  return [...layout].sort((a, b) => Number(b.visible) - Number(a.visible) || a.placement.row - b.placement.row || a.placement.column - b.placement.column)
}
