'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Check, Layers, Play, Sparkles, X } from 'lucide-react'
import { AWWWARDS_PRESETS, GALLERY_COLLECTIONS } from '@/lib/awwwards-presets'
import { ELEMENT_CATEGORY_META } from '@/lib/element-detector'
import type {
  AnimationSpec,
  ElementCategory,
  GalleryPreset,
} from '@/lib/types'
import { TriggerRingBadge } from './studio-controls'

interface GalleryPanelProps {
  clonedPresets: GalleryPreset[]
  selectedSelector: string | null
  selectedCategory: ElementCategory | null
  onApplyPreset: (preset: GalleryPreset) => void
  onDeleteCloned: (id: string) => void
  onRetagClonedCategory: (id: string, category: ElementCategory) => void
}

function LiveMiniStage({
  spec,
  category,
  playTrigger,
}: {
  spec: AnimationSpec
  category: ElementCategory
  playTrigger: number
}) {
  const targetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = targetRef.current
    if (!el || typeof el.animate !== 'function') return

    const tx0 = Math.max(-28, Math.min(28, spec.translateXFrom * 0.45))
    const ty0 = Math.max(-26, Math.min(26, spec.translateYFrom * 0.45))
    const tx1 = Math.max(-28, Math.min(28, spec.translateXTo * 0.45))
    const ty1 = Math.max(-26, Math.min(26, spec.translateYTo * 0.45))

    const buildTf = (isEnd: boolean) => {
      const tx = isEnd ? tx1 : tx0
      const ty = isEnd ? ty1 : ty0
      const sc = isEnd ? spec.scaleTo : spec.scaleFrom
      const rot = isEnd ? spec.rotateTo : spec.rotateFrom
      const skx = isEnd ? spec.skewXTo : spec.skewXFrom

      if (spec.enabled3D) {
        const rx = isEnd ? spec.rotateXTo || (spec.interactiveTilt3D ? -14 : 0) : spec.rotateXFrom
        const ry = isEnd ? spec.rotateYTo || (spec.interactiveTilt3D ? 18 : 0) : spec.rotateYFrom
        const rz = (isEnd ? spec.rotateZTo : spec.rotateZFrom) + rot
        const tz = Math.max(-45, Math.min(30, ((isEnd ? spec.translateZTo : spec.translateZFrom) || 0) * 0.22))
        return `perspective(320px) translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc}) skewX(${skx}deg)`
      }
      return `translate3d(${tx}px, ${ty}px, 0px) rotate(${rot}deg) scale(${sc}) skewX(${skx}deg)`
    }

    const kf0: Keyframe = {
      transform: buildTf(false),
      opacity: Math.max(0.12, spec.opacityFrom),
      filter: spec.blurFrom > 0 ? `blur(${Math.min(6, spec.blurFrom * 0.45)}px)` : 'blur(0px)',
    }
    const kf1: Keyframe = {
      transform: buildTf(true),
      opacity: spec.opacityTo,
      filter: spec.blurTo > 0 ? `blur(${Math.min(6, spec.blurTo * 0.45)}px)` : 'blur(0px)',
    }

    if (spec.clipReveal === 'inset-up') {
      kf0.clipPath = 'inset(100% 0% 0% 0%)'
      kf1.clipPath = 'inset(0% 0% 0% 0%)'
    } else if (spec.clipReveal === 'inset-right') {
      kf0.clipPath = 'inset(0% 100% 0% 0%)'
      kf1.clipPath = 'inset(0% 0% 0% 0%)'
    } else if (spec.clipReveal === 'circle') {
      kf0.clipPath = 'circle(12% at 50% 50%)'
      kf1.clipPath = 'circle(100% at 50% 50%)'
    }

    const anim = el.animate([kf0, kf1], {
      duration: Math.min(1800, Math.max(380, spec.duration)),
      easing: spec.easing === 'linear' ? 'cubic-bezier(0.22, 1, 0.36, 1)' : spec.easing,
      iterations: playTrigger > 0 ? 1 : Infinity,
      direction: playTrigger > 0 ? 'normal' : 'alternate',
      fill: 'both',
    })

    return () => {
      try {
        anim.cancel()
      } catch {}
    }
  }, [spec, playTrigger])

  return (
    <div className="studio-dot-grid relative flex h-24 w-full items-center justify-center overflow-hidden rounded-xl border border-border">
      <div ref={targetRef} className="will-change-transform">
        {category === 'heading' && (
          <div className="flex flex-col items-center">
            <span className="font-sans text-[19px] font-semibold tracking-tight text-foreground">
              Motion Aa
            </span>
            <span className="h-1 w-10 rounded-full bg-studio-accent/65" />
          </div>
        )}
        {category === 'button' && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-medium text-primary-foreground shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-studio-accent" />
            Explore
          </div>
        )}
        {category === 'image' && (
          <div className="flex h-14 w-22 flex-col justify-between overflow-hidden rounded-lg border border-border bg-secondary p-2 shadow-xs">
            <div className="h-2.5 w-2.5 rounded-full bg-studio-accent/80" />
            <div className="h-4 w-full rounded-sm bg-foreground/15" />
          </div>
        )}
        {category === 'stage-3d' && (
          <div className="flex h-14 w-20 flex-col justify-between rounded-xl border-2 border-studio-accent/70 bg-card p-2 shadow-sm">
            <span className="font-mono text-[9px] font-semibold text-studio-accent">
              3D STAGE
            </span>
            <div className="h-1.5 w-10 rounded-full bg-foreground/20" />
          </div>
        )}
        {category === 'badge' && (
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-studio-accent/35 bg-studio-accent-soft font-mono text-[11px] font-bold text-studio-accent">
            01
          </div>
        )}
        {(category === 'card' ||
          category === 'section' ||
          category === 'list-item') && (
          <div className="flex h-14 w-24 flex-col justify-between rounded-xl border border-border bg-card p-2.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="h-2 w-2 rounded-full bg-studio-accent" />
              <span className="h-1.5 w-8 rounded-full bg-muted" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="h-1.5 w-14 rounded-full bg-foreground/70" />
              <span className="h-1.5 w-10 rounded-full bg-muted-foreground/35" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function GalleryPanel({
  clonedPresets,
  selectedSelector,
  selectedCategory,
  onApplyPreset,
  onDeleteCloned,
  onRetagClonedCategory,
}: GalleryPanelProps) {
  const [activeCollection, setActiveCollection] = useState<string>('all')
  const [elementFilter, setElementFilter] = useState<ElementCategory | 'all'>('all')
  const [replayMap, setReplayMap] = useState<Record<string, number>>({})
  const [justAppliedId, setJustAppliedId] = useState<string | null>(null)

  const allPresets = [...clonedPresets, ...AWWWARDS_PRESETS]

  const filtered = allPresets.filter((item) => {
    if (activeCollection === 'cloned' && !item.isCloned) return false
    if (
      activeCollection !== 'all' &&
      activeCollection !== 'cloned' &&
      item.collection !== activeCollection
    ) {
      return false
    }
    if (elementFilter !== 'all' && item.targetCategory !== elementFilter) {
      return false
    }
    return true
  })

  const handleApply = (preset: GalleryPreset) => {
    onApplyPreset(preset)
    setJustAppliedId(preset.id)
    setTimeout(() => {
      setJustAppliedId((cur) => (cur === preset.id ? null : cur))
    }, 1400)
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Collection Filter Chips */}
      <div className="flex flex-col gap-2 border-b border-border px-3.5 py-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Motion Gallery
          </span>
          {selectedCategory && (
            <button
              type="button"
              onClick={() =>
                setElementFilter((prev) =>
                  prev === selectedCategory ? 'all' : selectedCategory
                )
              }
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                elementFilter === selectedCategory
                  ? 'bg-studio-accent text-studio-accent-foreground'
                  : 'bg-track text-muted-foreground hover:text-foreground'
              }`}
            >
              Match {ELEMENT_CATEGORY_META[selectedCategory].shortLabel}
            </button>
          )}
        </div>

        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {GALLERY_COLLECTIONS.map((col) => {
            const isActive = activeCollection === col.id
            const count =
              col.id === 'cloned' ? clonedPresets.length : undefined
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setActiveCollection(col.id)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-track text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                {col.label}
                {typeof count === 'number' && (
                  <span className="font-mono text-[10px] opacity-80">
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Gallery Cards Stream (Inspired by Image 1 Option 2 Cards) */}
      <div className="flex-1 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-track/50 px-4 py-10 text-center">
            <Sparkles className="mb-2 h-5 w-5 text-muted-foreground" />
            <p className="text-[13px] font-medium text-foreground">
              {activeCollection === 'cloned'
                ? 'No cloned element animations yet'
                : 'No animations match this filter'}
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
              {activeCollection === 'cloned'
                ? 'Click any animated element on the visual canvas and press "Clone to Gallery" to capture its motion with automatic element-type labeling.'
                : 'Reset the element type filter to browse all Awwwards categories.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            {filtered.map((preset) => {
              const applied = justAppliedId === preset.id
              return (
                <div
                  key={preset.id}
                  onMouseEnter={() =>
                    setReplayMap((m) => ({
                      ...m,
                      [preset.id]: (m[preset.id] || 0) + 1,
                    }))
                  }
                  className="group relative flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-3 transition-all hover:border-foreground/20 studio-shadow-sm"
                >
                  {/* Delete button for cloned items (exact circular × badge from Image 1) */}
                  {preset.isCloned && (
                    <button
                      type="button"
                      aria-label={`Remove ${preset.name}`}
                      onClick={() => onDeleteCloned(preset.id)}
                      className="absolute -top-1.5 -right-1.5 z-20 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs hover:bg-destructive hover:text-studio-accent-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}

                  {/* Live Animated Mini-Preview Stage */}
                  <div className="relative">
                    <LiveMiniStage
                      spec={preset.spec}
                      category={preset.targetCategory}
                      playTrigger={replayMap[preset.id] || 0}
                    />
                    <span className="absolute top-2 left-2 rounded-full border border-border bg-card/90 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-foreground backdrop-blur-xs">
                      {preset.awardBadge}
                    </span>
                    <button
                      type="button"
                      aria-label={`Replay ${preset.name} preview`}
                      onClick={() =>
                        setReplayMap((m) => ({
                          ...m,
                          [preset.id]: (m[preset.id] || 0) + 1,
                        }))
                      }
                      className="absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground hover:text-foreground"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                    </button>
                  </div>

                  {/* Title & Technical Metadata */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="truncate text-[13px] font-semibold text-foreground">
                        {preset.name}
                      </h4>
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        {preset.spec.duration}ms · {preset.spec.trigger}
                        {preset.spec.enabled3D ? ' · 3D' : ''}
                      </p>
                    </div>
                    <TriggerRingBadge trigger={preset.spec.trigger} size="sm" />
                  </div>

                  <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                    {preset.description}
                  </p>

                  {/* Bottom Element-Type Label Pill + 1-Click Apply Button */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    {preset.isCloned ? (
                      <label className="inline-flex items-center gap-1 rounded-lg bg-track px-2 py-1 text-[11px] font-medium text-foreground">
                        <Layers className="h-3 w-3 text-studio-accent" />
                        <select
                          aria-label="Target element type label"
                          value={preset.targetCategory}
                          onChange={(e) =>
                            onRetagClonedCategory(
                              preset.id,
                              e.target.value as ElementCategory
                            )
                          }
                          className="cursor-pointer bg-transparent text-[11px] font-medium text-foreground outline-none"
                        >
                          {Object.entries(ELEMENT_CATEGORY_META).map(
                            ([key, meta]) => (
                              <option key={key} value={key}>
                                {meta.shortLabel}
                              </option>
                            )
                          )}
                        </select>
                      </label>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-track px-2.5 py-1 text-[11px] font-medium text-foreground">
                        <Layers className="h-3 w-3 text-muted-foreground" />
                        For {preset.targetCategoryLabel}
                      </span>
                    )}

                    <button
                      type="button"
                      disabled={!selectedSelector}
                      onClick={() => handleApply(preset)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-all ${
                        applied
                          ? 'bg-badge-scroll text-badge-scroll-fg'
                          : selectedSelector
                            ? 'bg-primary text-primary-foreground hover:opacity-90'
                            : 'cursor-not-allowed bg-track text-muted-foreground'
                      }`}
                    >
                      {applied ? (
                        <>
                          <Check className="h-3 w-3" />
                          Applied
                        </>
                      ) : selectedSelector ? (
                        'Apply'
                      ) : (
                        'Select Element'
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
