'use client'

import React, { useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { AnimationSpec } from '@/lib/types'

interface Spatial3DGimbalProps {
  spec: AnimationSpec
  editingTargetState: 'from' | 'to'
  onChangeTargetState: (state: 'from' | 'to') => void
  onUpdate: (patch: Partial<AnimationSpec>) => void
}

const CAMERA_PRESETS = [
  {
    label: 'Hero Tilt',
    patch: { enabled3D: true, rotateXFrom: 22, rotateYFrom: -14, rotateZFrom: 0, translateZFrom: -120, rotateXTo: 0, rotateYTo: 0, rotateZTo: 0, translateZTo: 0 },
  },
  {
    label: 'Isometric',
    patch: { enabled3D: true, rotateXFrom: 34, rotateYFrom: -28, rotateZFrom: 8, translateZFrom: -80, rotateXTo: 14, rotateYTo: -12, rotateZTo: 0, translateZTo: 20 },
  },
  {
    label: 'Card Flip Y',
    patch: { enabled3D: true, rotateXFrom: 0, rotateYFrom: -180, rotateZFrom: 0, translateZFrom: 0, rotateXTo: 0, rotateYTo: 0, rotateZTo: 0, translateZTo: 0 },
  },
  {
    label: 'Hinge Rise',
    patch: { enabled3D: true, rotateXFrom: -75, rotateYFrom: 0, rotateZFrom: 0, translateZFrom: -40, rotateXTo: 0, rotateYTo: 0, rotateZTo: 0, translateZTo: 0, transformOrigin: 'bottom center' },
  },
]

export function Spatial3DGimbal({
  spec,
  editingTargetState,
  onChangeTargetState,
  onUpdate,
}: Spatial3DGimbalProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [orbiting, setOrbiting] = useState(false)
  const lastPos = useRef({ x: 0, y: 0 })

  const activeRx = editingTargetState === 'from' ? spec.rotateXFrom : spec.rotateXTo
  const activeRy = editingTargetState === 'from' ? spec.rotateYFrom : spec.rotateYTo
  const activeRz = editingTargetState === 'from' ? spec.rotateZFrom : spec.rotateZTo
  const activeTz = editingTargetState === 'from' ? spec.translateZFrom : spec.translateZTo

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setOrbiting(true)
    lastPos.current = { x: e.clientX, y: e.clientY }
    if (!spec.enabled3D) {
      onUpdate({ enabled3D: true })
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!orbiting) return
    const dx = e.clientX - lastPos.current.x
    const dy = e.clientY - lastPos.current.y
    lastPos.current = { x: e.clientX, y: e.clientY }

    const nextRy = Math.max(-180, Math.min(180, Math.round(activeRy + dx * 0.85)))
    const nextRx = Math.max(-180, Math.min(180, Math.round(activeRx - dy * 0.85)))

    if (editingTargetState === 'from') {
      onUpdate({ enabled3D: true, rotateXFrom: nextRx, rotateYFrom: nextRy })
    } else {
      onUpdate({ enabled3D: true, rotateXTo: nextRx, rotateYTo: nextRy })
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setOrbiting(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* From / To Keyframe State Switcher */}
      <div className="flex items-center justify-between rounded-[12px] bg-track p-1">
        <button
          type="button"
          onClick={() => onChangeTargetState('from')}
          className={`flex-1 rounded-[9px] py-1.5 text-[12px] font-medium transition-all ${
            editingTargetState === 'from'
              ? 'bg-card text-foreground studio-shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Start Pose (0%)
        </button>
        <button
          type="button"
          onClick={() => onChangeTargetState('to')}
          className={`flex-1 rounded-[9px] py-1.5 text-[12px] font-medium transition-all ${
            editingTargetState === 'to'
              ? 'bg-card text-foreground studio-shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          End Pose (100%)
        </button>
      </div>

      {/* Interactive 3D Orbit Gimbal Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="studio-dot-grid relative flex h-44 w-full select-none flex-col items-center justify-center overflow-hidden rounded-2xl border border-border cursor-grab active:cursor-grabbing"
      >
        {/* Top status & reset */}
        <div className="pointer-events-none absolute top-2.5 right-2.5 left-3 flex items-center justify-between">
          <span className="rounded-full bg-card/90 px-2 py-0.5 font-mono text-[10.5px] font-medium text-muted-foreground border border-border">
            Drag to Orbit 3D
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (editingTargetState === 'from') {
                onUpdate({ rotateXFrom: 0, rotateYFrom: 0, rotateZFrom: 0, translateZFrom: 0 })
              } else {
                onUpdate({ rotateXTo: 0, rotateYTo: 0, rotateZTo: 0, translateZTo: 0 })
              }
            }}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground border border-border"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        {/* 3D Perspective Preview Plane */}
        <div
          style={{
            perspective: `${Math.max(250, spec.perspective || 950)}px`,
          }}
          className="flex h-28 w-40 items-center justify-center"
        >
          {/* Ghost silhouette of opposite keyframe pose */}
          <div
            aria-hidden="true"
            style={{
              transform: `translateZ(${
                ((editingTargetState === 'from' ? spec.translateZTo : spec.translateZFrom) || 0) * 0.2
              }px) rotateX(${
                editingTargetState === 'from' ? spec.rotateXTo : spec.rotateXFrom
              }deg) rotateY(${
                editingTargetState === 'from' ? spec.rotateYTo : spec.rotateYFrom
              }deg) rotateZ(${
                editingTargetState === 'from' ? spec.rotateZTo : spec.rotateZFrom
              }deg)`,
            }}
            className="pointer-events-none absolute h-20 w-28 rounded-xl border border-dashed border-foreground/20 bg-foreground/[0.03]"
          />

          {/* Active Interactive 3D Layer Card */}
          <div
            style={{
              transformOrigin: spec.transformOrigin || 'center center',
              transform: `translateZ(${Math.max(
                -60,
                Math.min(60, activeTz * 0.25)
              )}px) rotateX(${activeRx}deg) rotateY(${activeRy}deg) rotateZ(${activeRz}deg)`,
            }}
            className="relative flex h-20 w-28 flex-col justify-between rounded-xl border-2 border-studio-accent bg-card p-2.5 shadow-md transition-transform duration-75"
          >
            <div className="flex items-center justify-between">
              <span className="h-2 w-2 rounded-full bg-studio-accent" />
              <span className="font-mono text-[9.5px] font-semibold text-muted-foreground">
                Z {activeTz}px
              </span>
            </div>
            <div className="font-mono text-[10.5px] font-semibold text-foreground">
              {activeRx}° · {activeRy}°
            </div>
          </div>
        </div>

        {/* Bottom Axis Readout */}
        <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
          <span>X: {activeRx}°</span>
          <span>Y: {activeRy}°</span>
          <span>Z: {activeRz}°</span>
          <span>Persp: {spec.perspective}px</span>
        </div>
      </div>

      {/* Quick 3D Camera Presets */}
      <div className="grid grid-cols-4 gap-1.5">
        {CAMERA_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onUpdate(preset.patch)}
            className="rounded-lg border border-border bg-card px-1.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-studio-accent/40 hover:text-foreground"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  )
}
