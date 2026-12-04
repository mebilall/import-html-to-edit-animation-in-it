'use client'

import React, { useCallback, useRef, useState } from 'react'
import {
  ChevronsUpDown,
  MousePointerClick,
  MoveVertical,
  Repeat,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { TriggerType } from '@/lib/types'

interface ScrubPillProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (next: number) => void
  accentHighlight?: boolean
}

export function ScrubPill({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  accentHighlight = false,
}: ScrubPillProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const [dragging, setDragging] = useState(false)

  const clampAndStep = useCallback(
    (raw: number) => {
      const clamped = Math.max(min, Math.min(max, raw))
      const stepped = Math.round(clamped / step) * step
      return Number(stepped.toFixed(step < 0.1 ? 2 : step < 1 ? 2 : 0))
    },
    [min, max, step]
  )

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) return
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const next = clampAndStep(min + ratio * (max - min))
      onChange(next)
    },
    [clampAndStep, min, max, onChange]
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditing) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
    updateFromClientX(e.clientX)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    updateFromClientX(e.clientX)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    setDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isEditing) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault()
      onChange(clampAndStep(value + step * (e.shiftKey ? 10 : 1)))
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault()
      onChange(clampAndStep(value - step * (e.shiftKey ? 10 : 1)))
    } else if (e.key === 'Enter') {
      setDraft(String(value))
      setIsEditing(true)
    }
  }

  const commitDraft = () => {
    setIsEditing(false)
    const parsed = parseFloat(draft)
    if (!Number.isNaN(parsed)) {
      onChange(clampAndStep(parsed))
    }
  }

  const percent = Math.max(
    0,
    Math.min(100, ((value - min) / Math.max(0.0001, max - min)) * 100)
  )
  // Keep capsule at least 32% wide so the grip bar always sits cleanly to the right of the label (matching PATH Width slider)
  const visualFillPercent = 32 + percent * 0.67

  const displayVal =
    step < 1 ? Number(value).toFixed(step < 0.05 ? 2 : 2).replace(/\.00$/, '') : String(Math.round(value))

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      onDoubleClick={() => {
        setDraft(String(value))
        setIsEditing(true)
      }}
      className={cn(
        'group relative flex h-10 w-full select-none items-center justify-between overflow-hidden rounded-[12px] bg-track px-3.5 transition-shadow cursor-ew-resize',
        dragging && 'ring-2 ring-studio-accent/35',
        'focus-visible:ring-2 focus-visible:ring-studio-accent/40 focus-visible:outline-none'
      )}
    >
      {/* Subtle evenly spaced tick dots across unfilled right zone (inspired by PATH Width slider) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-14 left-[36%] inset-y-0 flex items-center justify-between px-2"
      >
        <span className="h-[3px] w-[3px] rounded-full bg-foreground/15" />
        <span className="h-[3px] w-[3px] rounded-full bg-foreground/15" />
        <span className="h-[3px] w-[3px] rounded-full bg-foreground/15" />
        <span className="h-[3px] w-[3px] rounded-full bg-foreground/15" />
        <span className="h-[3px] w-[3px] rounded-full bg-foreground/15" />
      </div>

      {/* Filled Scrub Capsule */}
      <div
        aria-hidden="true"
        style={{ width: `calc(${visualFillPercent.toFixed(2)}% - 4px)` }}
        className={cn(
          'pointer-events-none absolute inset-y-[2px] left-[2px] flex items-center justify-end rounded-[10px] pr-2 transition-[background-color]',
          accentHighlight
            ? 'bg-studio-accent-soft'
            : 'bg-track-fill group-hover:bg-secondary'
        )}
      >
        <span
          className={cn(
            'h-3.5 w-[2.5px] rounded-full transition-colors',
            accentHighlight || dragging
              ? 'bg-studio-accent'
              : 'bg-track-handle group-hover:bg-foreground/45'
          )}
        />
      </div>

      {/* Label & Value */}
      <span className="relative z-10 truncate pr-2 text-[12.5px] font-medium whitespace-nowrap text-muted-foreground">
        {label}
      </span>

      {isEditing ? (
        <input
          type="text"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return
            if (e.key === 'Enter') {
              e.stopPropagation()
              commitDraft()
            } else if (e.key === 'Escape') {
              setIsEditing(false)
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className="relative z-20 w-16 rounded-md bg-card px-1.5 py-0.5 text-right font-mono text-[12.5px] font-semibold text-foreground outline-none ring-1 ring-studio-accent"
        />
      ) : (
        <span className="relative z-10 font-mono text-[12.5px] font-medium tabular-nums text-foreground">
          {displayVal}
          {unit && (
            <span className="ml-0.5 text-[11px] text-muted-foreground">{unit}</span>
          )}
        </span>
      )}
    </div>
  )
}

interface SelectPillProps {
  label: string
  value: string
  options: { label: string; value: string }[]
  onChange: (next: string) => void
}

export function SelectPill({ label, value, options, onChange }: SelectPillProps) {
  return (
    <label className="relative flex h-10 w-full cursor-pointer items-center justify-between rounded-[12px] bg-track px-3.5 transition-colors hover:bg-secondary/60">
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1.5">
        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="cursor-pointer appearance-none bg-transparent pr-4 text-right text-[13px] font-medium text-foreground outline-none"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronsUpDown className="pointer-events-none -ml-3.5 h-3.5 w-3.5 text-muted-foreground" />
      </div>
    </label>
  )
}

interface TogglePillProps {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
}

export function TogglePill({ label, checked, onChange }: TogglePillProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex h-10 w-full items-center justify-between rounded-[12px] bg-track px-3.5 transition-colors hover:bg-secondary/60"
    >
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      <span
        className={cn(
          'relative inline-flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200',
          checked ? 'bg-studio-accent' : 'bg-secondary'
        )}
      >
        <span
          className={cn(
            'h-5 w-5 rounded-full bg-card shadow-sm transition-transform duration-200',
            checked ? 'translate-x-4' : 'translate-x-0'
          )}
        />
      </span>
    </button>
  )
}

interface StudioTabsProps<T extends string> {
  tabs: { id: T; label: string; count?: number }[]
  activeTab: T
  onChange: (id: T) => void
  size?: 'sm' | 'md'
}

export function StudioTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  size = 'md',
}: StudioTabsProps<T>) {
  return (
    <div
      role="tablist"
      className="relative flex items-center gap-5 border-b border-border px-1"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative pb-2.5 font-medium transition-colors',
              size === 'sm' ? 'text-[12.5px]' : 'text-[13.5px]',
              isActive
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground/80'
            )}
          >
            <span className="flex items-center gap-1.5">
              {tab.label}
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.2 font-mono text-[10.5px]',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
            {/* Signature rounded dark pill dash indicator inspired by Image 2 */}
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute -bottom-[1.5px] left-1/2 h-[3.5px] w-4 -translate-x-1/2 rounded-full bg-foreground"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

export function TriggerRingBadge({
  trigger,
  size = 'md',
}: {
  trigger: TriggerType
  size?: 'sm' | 'md'
}) {
  const isScroll = trigger === 'scroll'
  const isHover = trigger === 'hover'
  const isClick = trigger === 'click'
  const isLoop = trigger === 'loop'

  const toneClass = isScroll
    ? 'bg-badge-scroll text-badge-scroll-fg border-badge-scroll-fg/20'
    : isHover
      ? 'bg-badge-hover text-badge-hover-fg border-badge-hover-fg/20'
      : 'bg-badge-motion text-badge-motion-fg border-badge-motion-fg/20'

  const Icon = isScroll
    ? MoveVertical
    : isHover
      ? Wand2
      : isClick
        ? MousePointerClick
        : isLoop
          ? Repeat
          : Sparkles

  return (
    <span
      className={cn(
        'studio-ring-badge inline-flex shrink-0 items-center justify-center rounded-full border',
        size === 'sm' ? 'h-7 w-7' : 'h-8 w-8',
        toneClass
      )}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
    </span>
  )
}

export function SectionHeader({
  title,
  action,
}: {
  title: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between pt-1">
      <span className="font-mono text-[10.5px] font-semibold tracking-[0.09em] text-muted-foreground uppercase">
        {title}
      </span>
      {action}
    </div>
  )
}
