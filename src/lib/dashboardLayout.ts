import { gridReadingOrder, placePanel } from './panelGrid'
import type { GridPanel } from './panelGrid'
import type { WidgetId } from '../types'

export const PANEL_GAP = 20
export const PANEL_ROW = 78
export const PANEL_STEP = PANEL_ROW + PANEL_GAP
export type PanelMeasurements = Partial<Record<WidgetId, number>>
export type DisplayPanel = GridPanel & { top: number; pixels: number }
export const fixedPanelHeight = (height: number) => height * PANEL_STEP - PANEL_GAP
export const heightInRows = (pixels: number) => Math.max(1, Math.min(14, Math.round((pixels + PANEL_GAP) / PANEL_STEP)))

// Coordinates describe the user's grid, while auto panels use their actual content height.
// Only the closest predecessor in each column constrains a panel, so a shrinking panel
// pulls its successors back up as well. Deliberate empty rows remain empty.
export function projectPanels(layout: GridPanel[], measurements: PanelMeasurements): DisplayPanel[] {
  const columns = new Array<DisplayPanel | undefined>(12).fill(undefined)
  const ordered = gridReadingOrder(layout).filter(panel => panel.visible), result: DisplayPanel[] = []
  for (const row of new Set(ordered.map(panel => panel.placement.row))) {
    const group = ordered.filter(panel => panel.placement.row === row)
    // Panels placed on the same grid row share a start line, including the legacy sidebar.
    const top = Math.max(...group.map(panel => {
      const predecessors = new Set(columns.slice(panel.placement.column, panel.placement.column + panel.width).filter((item): item is DisplayPanel => !!item))
      const baseTop = panel.placement.row * PANEL_STEP
      return predecessors.size ? Math.max(...[...predecessors].map(previous => {
        const gap = baseTop - previous.placement.row * PANEL_STEP - fixedPanelHeight(previous.placement.height)
        return previous.top + previous.pixels + Math.max(PANEL_GAP, gap)
      })) : baseTop
    }))
    for (const panel of group) {
      const pixels = panel.heightMode === 'auto' ? Math.max(PANEL_ROW, Math.ceil(measurements[panel.id] ?? fixedPanelHeight(panel.placement.height))) : fixedPanelHeight(panel.placement.height)
      const projected = { ...panel, top: Math.round(top), pixels }
      for (let column = panel.placement.column; column < panel.placement.column + panel.width; column++) columns[column] = projected
      result.push(projected)
    }
  }
  return result
}

// Map a pointer's pixel target back to persisted grid coordinates, even after auto growth.
export function movePanelToPoint(layout: GridPanel[], id: WidgetId, column: number, top: number, measurements: PanelMeasurements): GridPanel[] {
  let closest = layout, distance = Infinity
  for (let row = 0; row <= 80; row++) {
    const candidate = placePanel(layout, id, { column, row })
    const panel = projectPanels(candidate, measurements).find(item => item.id === id)
    if (!panel) return layout
    const delta = Math.abs(panel.top - top)
    if (delta < distance) { distance = delta; closest = candidate }
  }
  return closest
}
