// Only the backdrop is refracted; calendar text and controls remain sharp.
export function CalendarGlassFilter({ id = 'calendar-glass-refraction', blur }: { id?: string; blur: number }) {
  // The SVG lives inside its glass surface so percentage filter lengths have a real viewport.
  return <svg className="calendar-glass-filter" aria-hidden="true" focusable="false" width="100%" height="100%">
    <defs>
      <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href="art/calendar-lens.svg" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="lens" />
        <feColorMatrix in="lens" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 1 0 0" result="rim" />
        <feGaussianBlur in="SourceGraphic" stdDeviation={blur} edgeMode="duplicate" result="softBackdrop" />
        <feComposite in="softBackdrop" in2="rim" operator="out" result="softCenter" />
        <feComposite in="SourceGraphic" in2="rim" operator="in" result="clearRim" />
        <feComposite in="softCenter" in2="clearRim" operator="arithmetic" k2="1" k3="1" result="glass" />
        <feDisplacementMap in="glass" in2="lens" scale="16" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
}
