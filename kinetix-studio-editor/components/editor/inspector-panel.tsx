'use client'

import React, { useState } from 'react'
import {
  Check,
  CopyPlus,
  Crosshair,
  Play,
  RotateCcw,
} from 'lucide-react'
import type {
  AnimationSpec,
  ClipRevealMode,
  SelectedElementInfo,
  TriggerType,
} from '@/lib/types'
import { BezierCurvePreview } from './bezier-curve-preview'
import { Spatial3DGimbal } from './spatial-3d-gimbal'
import {
  ScrubPill,
  SectionHeader,
  SelectPill,
  StudioTabs,
  TogglePill,
  TriggerRingBadge,
} from './studio-controls'

interface InspectorPanelProps {
  selected: SelectedElementInfo | null
  activeSpec: AnimationSpec | null
  isModified: boolean
  onUpdateSpec: (patch: Partial<AnimationSpec>) => void
  onReplayElement: () => void
  onResetElement: () => void
  onCloneToGallery: () => void
}

type InspectorTab = 'motion' | '3d' | 'trigger'

export function InspectorPanel({
  selected,
  activeSpec,
  isModified,
  onUpdateSpec,
  onReplayElement,
  onResetElement,
  onCloneToGallery,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('motion')
  const [poseMode, setPoseMode] = useState<'from' | 'to'>('from')
  const [justCloned, setJustCloned] = useState(false)

  if (!selected || !activeSpec) {
    return (
      <aside className="flex h-full flex-col justify-between p-5">
        <div className="flex flex-1 flex-col items-center justify-center text-center px-3">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-track text-muted-foreground">
            <Crosshair className="h-5 w-5" />
          </div>
          <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
            Click Any Element on Canvas
          </h3>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground text-pretty">
            Select any headline, card, image, button, or 3D stage directly in the
            live HTML preview to inspect its animations, clone them to your
            gallery, or sculpt 2D &amp; 3D motion visually.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-track/70 p-3.5">
          <p className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Supported Runtimes
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[
              'CSS @keyframes',
              'GSAP + ScrollTrigger',
              'WAAPI / Motion',
              '3D Perspective',
              'Hover & Click',
            ].map((tag) => (
              <span
                key={tag}
                className="rounded-lg bg-card px-2 py-1 text-[11px] font-medium text-foreground border border-border"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </aside>
    )
  }

  const handleCloneClick = () => {
    onCloneToGallery()
    setJustCloned(true)
    setTimeout(() => setJustCloned(false), 1600)
  }

  const txVal =
    poseMode === 'from' ? activeSpec.translateXFrom : activeSpec.translateXTo
  const tyVal =
    poseMode === 'from' ? activeSpec.translateYFrom : activeSpec.translateYTo
  const scaleVal =
    poseMode === 'from' ? activeSpec.scaleFrom : activeSpec.scaleTo
  const rotVal =
    poseMode === 'from' ? activeSpec.rotateFrom : activeSpec.rotateTo
  const skewVal =
    poseMode === 'from' ? activeSpec.skewXFrom : activeSpec.skewXTo
  const opacityVal =
    poseMode === 'from' ? activeSpec.opacityFrom : activeSpec.opacityTo
  const blurVal =
    poseMode === 'from' ? activeSpec.blurFrom : activeSpec.blurTo

  return (
    <aside className="flex h-full flex-col overflow-hidden">
      {/* Selected Element Header + Auto-Detected Type + 1-Click Clone */}
      <div className="flex flex-col gap-3 border-b border-border px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-studio-accent-soft px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-studio-accent">
                {`<${selected.tagName}>`}
              </span>
              <span className="truncate rounded-md bg-track px-2 py-0.5 text-[11px] font-medium text-foreground">
                {selected.categoryLabel}
              </span>
            </div>
            <h2
              title={selected.selector}
              className="mt-1.5 truncate text-[14.5px] font-semibold tracking-tight text-foreground"
            >
              {selected.textPreview || selected.selector}
            </h2>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {selected.selector}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              title="Replay animation on canvas"
              onClick={onReplayElement}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-track text-foreground transition-colors hover:bg-secondary"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
            </button>
            {isModified && (
              <button
                type="button"
                title="Reset element to original HTML animation"
                onClick={onResetElement}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-track text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 1-Click Clone Element Animation Button */}
        <button
          type="button"
          onClick={handleCloneClick}
          className={`flex h-9 w-full items-center justify-center gap-2 rounded-[11px] border text-[12.5px] font-medium transition-all ${
            justCloned
              ? 'border-badge-scroll-fg/30 bg-badge-scroll text-badge-scroll-fg'
              : 'border-border bg-track text-foreground hover:border-foreground/20 hover:bg-secondary/70'
          }`}
        >
          {justCloned ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Cloned as {selected.categoryLabel}
            </>
          ) : (
            <>
              <CopyPlus className="h-3.5 w-3.5 text-studio-accent" />
              Clone Animation to Gallery
            </>
          )}
        </button>

        {/* Detected Runtime Animations Summary (Image 2 soft ring badge style) */}
        {selected.detectedAnimations.length > 0 && (
          <div className="flex flex-col rounded-xl border border-border bg-background/60 px-2.5 py-1.5">
            {selected.detectedAnimations.slice(0, 2).map((det, idx) => (
              <div
                key={det.id}
                className={`flex items-center gap-2.5 py-1.5 ${
                  idx > 0 ? 'border-t border-dashed border-border' : ''
                }`}
              >
                <TriggerRingBadge trigger={det.trigger} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-foreground">
                    {det.name}
                  </p>
                  <p className="truncate font-mono text-[10.5px] text-muted-foreground">
                    {det.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Studio Tabs with signature rounded dark pill indicator */}
        <StudioTabs<InspectorTab>
          tabs={[
            { id: 'motion', label: 'Motion' },
            { id: '3d', label: '3D Space' },
            { id: 'trigger', label: 'Trigger' },
          ]}
          activeTab={tab}
          onChange={setTab}
          size="sm"
        />
      </div>

      {/* Scrollable Tactile Pill Controls (Image 3 PATH aesthetic) */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5">
        {tab === 'motion' && (
          <div className="flex flex-col gap-4">
            {/* TIMING SECTION */}
            <div className="flex flex-col gap-2">
              <SectionHeader title="Timing & Curve" />
              <ScrubPill
                label="Duration"
                value={activeSpec.duration}
                min={80}
                max={4000}
                step={20}
                unit="ms"
                onChange={(duration) => onUpdateSpec({ duration })}
                accentHighlight
              />
              <ScrubPill
                label="Delay"
                value={activeSpec.delay}
                min={0}
                max={2000}
                step={20}
                unit="ms"
                onChange={(delay) => onUpdateSpec({ delay })}
              />
              <ScrubPill
                label="Stagger"
                value={activeSpec.stagger}
                min={0}
                max={400}
                step={10}
                unit="ms"
                onChange={(stagger) => onUpdateSpec({ stagger })}
              />
              <BezierCurvePreview
                easing={activeSpec.easing}
                easingLabel={activeSpec.easingLabel}
                onSelectEasing={(easing, easingLabel) =>
                  onUpdateSpec({ easing, easingLabel })
                }
              />
            </div>

            {/* KEYFRAME TRANSFORM SECTION */}
            <div className="flex flex-col gap-2">
              <SectionHeader title="Keyframe Transform" />
              <div className="flex items-center justify-between rounded-[12px] bg-track p-1">
                <button
                  type="button"
                  onClick={() => setPoseMode('from')}
                  className={`flex-1 rounded-[9px] py-1.5 text-[12px] font-medium transition-all ${
                    poseMode === 'from'
                      ? 'bg-card text-foreground studio-shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Start State (0%)
                </button>
                <button
                  type="button"
                  onClick={() => setPoseMode('to')}
                  className={`flex-1 rounded-[9px] py-1.5 text-[12px] font-medium transition-all ${
                    poseMode === 'to'
                      ? 'bg-card text-foreground studio-shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  End State (100%)
                </button>
              </div>

              <ScrubPill
                label="Move X"
                value={txVal}
                min={-320}
                max={320}
                step={2}
                unit="px"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from'
                      ? { translateXFrom: v }
                      : { translateXTo: v }
                  )
                }
              />
              <ScrubPill
                label="Move Y"
                value={tyVal}
                min={-320}
                max={320}
                step={2}
                unit="px"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from'
                      ? { translateYFrom: v }
                      : { translateYTo: v }
                  )
                }
              />
              <ScrubPill
                label="Scale"
                value={scaleVal}
                min={0.2}
                max={2.2}
                step={0.02}
                unit="x"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from' ? { scaleFrom: v } : { scaleTo: v }
                  )
                }
              />
              <ScrubPill
                label="Rotate 2D"
                value={rotVal}
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from' ? { rotateFrom: v } : { rotateTo: v }
                  )
                }
              />
              <ScrubPill
                label="Skew X"
                value={skewVal}
                min={-45}
                max={45}
                step={1}
                unit="°"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from' ? { skewXFrom: v } : { skewXTo: v }
                  )
                }
              />
              <ScrubPill
                label="Opacity"
                value={opacityVal}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from' ? { opacityFrom: v } : { opacityTo: v }
                  )
                }
              />
              <ScrubPill
                label="Optical Blur"
                value={blurVal}
                min={0}
                max={32}
                step={1}
                unit="px"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from' ? { blurFrom: v } : { blurTo: v }
                  )
                }
              />
              <SelectPill
                label="Clip Mask"
                value={activeSpec.clipReveal}
                options={[
                  { label: 'None', value: 'none' },
                  { label: 'Curtain Up', value: 'inset-up' },
                  { label: 'Curtain Down', value: 'inset-down' },
                  { label: 'Wipe Right', value: 'inset-right' },
                  { label: 'Wipe Left', value: 'inset-left' },
                  { label: 'Circle Iris', value: 'circle' },
                ]}
                onChange={(v) =>
                  onUpdateSpec({ clipReveal: v as ClipRevealMode })
                }
              />
            </div>

            {/* DIRECT CANVAS POSITION OFFSET */}
            <div className="flex flex-col gap-2">
              <SectionHeader title="Canvas Placement Offset" />
              <ScrubPill
                label="Canvas X"
                value={activeSpec.canvasOffsetX}
                min={-400}
                max={400}
                step={2}
                unit="px"
                onChange={(canvasOffsetX) => onUpdateSpec({ canvasOffsetX })}
              />
              <ScrubPill
                label="Canvas Y"
                value={activeSpec.canvasOffsetY}
                min={-400}
                max={400}
                step={2}
                unit="px"
                onChange={(canvasOffsetY) => onUpdateSpec({ canvasOffsetY })}
              />
            </div>
          </div>
        )}

        {tab === '3d' && (
          <div className="flex flex-col gap-3.5">
            <TogglePill
              label="3D Perspective Space"
              checked={activeSpec.enabled3D}
              onChange={(enabled3D) =>
                onUpdateSpec({
                  enabled3D,
                  engine: enabled3D ? '3d-spatial' : activeSpec.engine,
                })
              }
            />

            <Spatial3DGimbal
              spec={activeSpec}
              editingTargetState={poseMode}
              onChangeTargetState={setPoseMode}
              onUpdate={onUpdateSpec}
            />

            <div className="flex flex-col gap-2">
              <SectionHeader
                title={`3D Axes (${poseMode === 'from' ? '0% Start' : '100% End'})`}
              />
              <ScrubPill
                label="Perspective"
                value={activeSpec.perspective}
                min={250}
                max={2400}
                step={25}
                unit="px"
                onChange={(perspective) =>
                  onUpdateSpec({ enabled3D: true, perspective })
                }
                accentHighlight={activeSpec.enabled3D}
              />
              <ScrubPill
                label="Rotate X"
                value={
                  poseMode === 'from'
                    ? activeSpec.rotateXFrom
                    : activeSpec.rotateXTo
                }
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from'
                      ? { enabled3D: true, rotateXFrom: v }
                      : { enabled3D: true, rotateXTo: v }
                  )
                }
              />
              <ScrubPill
                label="Rotate Y"
                value={
                  poseMode === 'from'
                    ? activeSpec.rotateYFrom
                    : activeSpec.rotateYTo
                }
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from'
                      ? { enabled3D: true, rotateYFrom: v }
                      : { enabled3D: true, rotateYTo: v }
                  )
                }
              />
              <ScrubPill
                label="Rotate Z"
                value={
                  poseMode === 'from'
                    ? activeSpec.rotateZFrom
                    : activeSpec.rotateZTo
                }
                min={-180}
                max={180}
                step={1}
                unit="°"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from'
                      ? { enabled3D: true, rotateZFrom: v }
                      : { enabled3D: true, rotateZTo: v }
                  )
                }
              />
              <ScrubPill
                label="Depth Z"
                value={
                  poseMode === 'from'
                    ? activeSpec.translateZFrom
                    : activeSpec.translateZTo
                }
                min={-400}
                max={300}
                step={5}
                unit="px"
                onChange={(v) =>
                  onUpdateSpec(
                    poseMode === 'from'
                      ? { enabled3D: true, translateZFrom: v }
                      : { enabled3D: true, translateZTo: v }
                  )
                }
              />
              <SelectPill
                label="Origin Pivot"
                value={activeSpec.transformOrigin}
                options={[
                  { label: 'Center', value: 'center center' },
                  { label: 'Bottom Hinge', value: 'bottom center' },
                  { label: 'Top Hinge', value: 'top center' },
                  { label: 'Left Door', value: 'left center' },
                  { label: 'Right Door', value: 'right center' },
                ]}
                onChange={(transformOrigin) =>
                  onUpdateSpec({ enabled3D: true, transformOrigin })
                }
              />
              <TogglePill
                label="Cursor 3D Tilt (Hover)"
                checked={activeSpec.interactiveTilt3D}
                onChange={(interactiveTilt3D) =>
                  onUpdateSpec({
                    enabled3D: true,
                    interactiveTilt3D,
                    trigger: interactiveTilt3D ? 'hover' : activeSpec.trigger,
                  })
                }
              />
              <ScrubPill
                label="Specular Glare"
                value={activeSpec.glareIntensity}
                min={0}
                max={1}
                step={0.05}
                onChange={(glareIntensity) =>
                  onUpdateSpec({ enabled3D: true, glareIntensity })
                }
              />
              <TogglePill
                label="Preserve 3D Children"
                checked={activeSpec.preserve3D}
                onChange={(preserve3D) => onUpdateSpec({ preserve3D })}
              />
            </div>
          </div>
        )}

        {tab === 'trigger' && (
          <div className="flex flex-col gap-3.5">
            <SectionHeader title="Interaction Trigger" />
            <div className="flex flex-col rounded-2xl border border-border bg-card px-3 py-1">
              {(
                [
                  {
                    id: 'scroll',
                    title: 'On Scroll',
                    desc: 'Viewport entry reveal or 1:1 scroll scrub',
                  },
                  {
                    id: 'hover',
                    title: 'Mouse Hover',
                    desc: 'Pointer enter, magnetic pull & 3D tilt',
                  },
                  {
                    id: 'click',
                    title: 'Mouse Click',
                    desc: 'Interactive tap toggle or spring replay',
                  },
                  {
                    id: 'load',
                    title: 'Page Load',
                    desc: 'Immediate choreographed entrance',
                  },
                  {
                    id: 'loop',
                    title: 'Continuous Loop',
                    desc: 'Infinite oscillation or marquee cycle',
                  },
                ] as { id: TriggerType; title: string; desc: string }[]
              ).map((item, idx) => {
                const active = activeSpec.trigger === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onUpdateSpec({
                        trigger: item.id,
                        iterations: item.id === 'loop' ? 'infinite' : 1,
                      })
                    }
                    className={`flex items-center gap-3 py-2.5 text-left transition-opacity ${
                      idx > 0 ? 'border-t border-dashed border-border' : ''
                    } ${active ? 'opacity-100' : 'opacity-65 hover:opacity-100'}`}
                  >
                    <TriggerRingBadge trigger={item.id} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <span
                      className={`h-2.5 w-2.5 rounded-full transition-colors ${
                        active ? 'bg-studio-accent' : 'bg-secondary'
                      }`}
                    />
                  </button>
                )
              })}
            </div>

            {activeSpec.trigger === 'scroll' && (
              <div className="flex flex-col gap-2">
                <SectionHeader title="Scroll Window" />
                <TogglePill
                  label="Scrub With Scrollbar"
                  checked={activeSpec.scrollScrub}
                  onChange={(scrollScrub) => onUpdateSpec({ scrollScrub })}
                />
                <ScrubPill
                  label="Start Viewport"
                  value={activeSpec.scrollStart}
                  min={40}
                  max={100}
                  step={2}
                  unit="%"
                  onChange={(scrollStart) => onUpdateSpec({ scrollStart })}
                />
                {activeSpec.scrollScrub && (
                  <ScrubPill
                    label="Finish Viewport"
                    value={activeSpec.scrollEnd}
                    min={0}
                    max={70}
                    step={2}
                    unit="%"
                    onChange={(scrollEnd) => onUpdateSpec({ scrollEnd })}
                  />
                )}
              </div>
            )}

            {activeSpec.trigger === 'hover' && (
              <div className="flex flex-col gap-2">
                <SectionHeader title="Hover Physics" />
                <ScrubPill
                  label="Magnetic Pull"
                  value={activeSpec.magneticPull}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(magneticPull) => onUpdateSpec({ magneticPull })}
                />
                <TogglePill
                  label="3D Cursor Tilt"
                  checked={activeSpec.interactiveTilt3D}
                  onChange={(interactiveTilt3D) =>
                    onUpdateSpec({ enabled3D: true, interactiveTilt3D })
                  }
                />
                <ScrubPill
                  label="Light Sheen"
                  value={activeSpec.glareIntensity}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(glareIntensity) => onUpdateSpec({ glareIntensity })}
                />
              </div>
            )}

            {activeSpec.trigger === 'click' && (
              <div className="flex flex-col gap-2">
                <SectionHeader title="Click Action" />
                <SelectPill
                  label="Mode"
                  value={activeSpec.clickMode}
                  options={[
                    { label: 'Replay Motion', value: 'replay' },
                    { label: 'Toggle A / B', value: 'toggle' },
                  ]}
                  onChange={(v) =>
                    onUpdateSpec({ clickMode: v as 'toggle' | 'replay' })
                  }
                />
              </div>
            )}

            {(activeSpec.trigger === 'load' || activeSpec.trigger === 'loop') && (
              <div className="flex flex-col gap-2">
                <SectionHeader title="Playback" />
                <SelectPill
                  label="Direction"
                  value={activeSpec.direction}
                  options={[
                    { label: 'Normal', value: 'normal' },
                    { label: 'Alternate Ping-Pong', value: 'alternate' },
                    { label: 'Reverse', value: 'reverse' },
                  ]}
                  onChange={(v) =>
                    onUpdateSpec({
                      direction: v as 'normal' | 'alternate' | 'reverse',
                    })
                  }
                />
                <ScrubPill
                  label="Speed Rate"
                  value={activeSpec.playbackRate}
                  min={0.25}
                  max={3}
                  step={0.25}
                  unit="x"
                  onChange={(playbackRate) => onUpdateSpec({ playbackRate })}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
