'use client'

import React, { useMemo } from 'react'
import { EASING_PRESETS } from '@/lib/element-detector'

interface BezierCurvePreviewProps {
  easing: string
  easingLabel: string
  onSelectEasing: (easing: string, label: string) => void
}

function parseCubicBezier(str: string): [number, number, number, number] {
  const m = str.match(
    /cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/i
  )
  if (!m) {
    if (str === 'linear') return [0, 0, 1, 1]
    return [0.22, 1, 0.36, 1]
  }
  return [
    parseFloat(m[1]),
    parseFloat(m[2]),
    parseFloat(m[3]),
    parseFloat(m[4]),
  ]
}

export function BezierCurvePreview({
  easing,
  easingLabel,
  onSelectEasing,
}: BezierCurvePreviewProps) {
  const [x1, y1, x2, y2] = useMemo(() => parseCubicBezier(easing), [easing])

  // Map normalized [0..1] bezier coords into SVG [14..186] x [22..78]
  const sx = (v: number) => 16 + v * 168
  const sy = (v: number) => 78 - v * 54

  const pathD = `M ${sx(0)} ${sy(0)} C ${sx(x1)} ${sy(y1)}, ${sx(x2)} ${sy(y2)}, ${sx(1)} ${sy(1)}`

  return (
    <div className="flex flex-col gap-2">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-track p-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[11.5px] font-medium text-foreground">
            {easingLabel || 'Custom Curve'}
          </span>
          <span className="font-mono text-[10.5px] text-muted-foreground">
            {easing.startsWith('cubic-bezier')
              ? `${x1.toFixed(2)}, ${y1.toFixed(2)}, ${x2.toFixed(2)}, ${y2.toFixed(2)}`
              : easing}
          </span>
        </div>

        <svg
          viewBox="0 0 200 94"
          className="h-20 w-full overflow-visible"
          aria-label="Animation easing curve preview"
        >
          {/* Baseline & Top Guide */}
          <line
            x1={16}
            y1={78}
            x2={184}
            y2={78}
            stroke="currentColor"
            className="text-foreground/10"
            strokeDasharray="3 3"
          />
          <line
            x1={16}
            y1={24}
            x2={184}
            y2={24}
            stroke="currentColor"
            className="text-foreground/10"
            strokeDasharray="3 3"
          />
          {/* Control Tangent Handles */}
          <line
            x1={sx(0)}
            y1={sy(0)}
            x2={sx(x1)}
            y2={sy(y1)}
            stroke="#F06430"
            strokeOpacity="0.45"
            strokeWidth="1.25"
          />
          <line
            x1={sx(1)}
            y1={sy(1)}
            x2={sx(x2)}
            y2={sy(y2)}
            stroke="#F06430"
            strokeOpacity="0.45"
            strokeWidth="1.25"
          />
          {/* Bezier Curve */}
          <path
            d={pathD}
            fill="none"
            stroke="#16161A"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
          {/* Control Points */}
          <circle cx={sx(x1)} cy={sy(y1)} r="3.5" fill="#F06430" />
          <circle cx={sx(x2)} cy={sy(y2)} r="3.5" fill="#F06430" />
        </svg>
      </div>

      {/* Tactile Preset Pills */}
      <div className="flex flex-wrap gap-1.5">
        {EASING_PRESETS.map((preset) => {
          const active = easing === preset.value
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => onSelectEasing(preset.value, preset.label)}
              className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-all ${
                active
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-track text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {preset.label.replace(' (Awwwards)', '')}
            </button>
          )
        })}
      </div>
    </div>
  )
}
