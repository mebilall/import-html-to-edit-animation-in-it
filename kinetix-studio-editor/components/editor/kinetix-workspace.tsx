'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import useSWR from 'swr'
import {
  CheckCircle2,
  Code2,
  Download,
  FileCode,
  Hand,
  Monitor,
  MousePointer,
  Move,
  Pause,
  Play,
  Plus,
  RotateCw,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react'
import { ELEMENT_CATEGORY_META, SAMPLE_FILES } from '@/lib/element-detector'
import type {
  AnimationSpec,
  ElementCategory,
  ElementModification,
  GalleryPreset,
  SandboxAnalysis,
  SelectedElementInfo,
} from '@/lib/types'
import { ExportModal, ImportHtmlModal } from './export-modal'
import { GalleryPanel } from './gallery-panel'
import { InspectorPanel } from './inspector-panel'
import {
  ScrubPill,
  SectionHeader,
  StudioTabs,
  TriggerRingBadge,
} from './studio-controls'

export interface SandboxPayload {
  filename: string
  rawHtml: string
  sandboxHtml: string
  analysis: SandboxAnalysis
}

interface CustomFileEntry extends SandboxPayload {
  id: string
  label: string
}

interface SceneOutlineItem {
  selector: string
  tagName: string
  category: ElementCategory
  categoryLabel: string
  label: string
  hasMotion: boolean
}

const fetcher = async (url: string): Promise<SandboxPayload> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to load sandbox document')
  return res.json()
}

export function KinetixWorkspace({
  initialPayload,
}: {
  initialPayload: SandboxPayload
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const [activeFileId, setActiveFileId] = useState<string>('index.html')
  const [customFiles, setCustomFiles] = useState<CustomFileEntry[]>([])

  // Fetch built-in sample via SWR (skip network if custom file is active)
  const isCustomActive = activeFileId.startsWith('custom:')
  const { data: swrSampleData, isValidating } = useSWR<SandboxPayload>(
    !isCustomActive
      ? `/api/sandbox?sample=${encodeURIComponent(activeFileId)}`
      : null,
    fetcher,
    {
      fallbackData: activeFileId === 'index.html' ? initialPayload : undefined,
      revalidateOnFocus: false,
    }
  )

  const activePayload: SandboxPayload = useMemo(() => {
    if (isCustomActive) {
      const found = customFiles.find((f) => f.id === activeFileId)
      if (found) return found
    }
    return swrSampleData || initialPayload
  }, [isCustomActive, customFiles, swrSampleData, initialPayload])

  // Per-file modifications map so switching files preserves your work
  const [modsByFile, setModsByFile] = useState<
    Record<string, Record<string, ElementModification>>
  >({})
  const [varsByFile, setVarsByFile] = useState<
    Record<string, Record<string, string>>
  >({})

  const currentMods = useMemo(
    () => modsByFile[activeFileId] || {},
    [modsByFile, activeFileId]
  )
  const currentVars = useMemo(
    () => varsByFile[activeFileId] || {},
    [varsByFile, activeFileId]
  )

  // Cloned element animations stored in Gallery with auto-detected element type labels
  const [clonedPresets, setClonedPresets] = useState<GalleryPreset[]>([])

  // Left sidebar & canvas states
  const [leftTab, setLeftTab] = useState<'gallery' | 'scene'>('gallery')
  const [canvasMode, setCanvasMode] = useState<'select' | 'move' | 'interact'>(
    'select'
  )
  const [viewportMode, setViewportMode] = useState<
    'desktop' | 'tablet' | 'mobile'
  >('desktop')
  const [globalPaused, setGlobalPaused] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [keyframeScrub, setKeyframeScrub] = useState(100)

  // Selected & hovered element telemetry from iframe bridge
  const [selectedElement, setSelectedElement] =
    useState<SelectedElementInfo | null>(null)
  const [hoveredChip, setHoveredChip] = useState<{
    selector: string
    categoryLabel: string
  } | null>(null)
  const [sceneOutline, setSceneOutline] = useState<SceneOutlineItem[]>([])
  const [sandboxReady, setSandboxReady] = useState(true)

  // Modals
  const [exportOpen, setExportOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)

  const postToCanvas = useCallback((message: Record<string, unknown>) => {
    const win = iframeRef.current?.contentWindow
    if (win) {
      win.postMessage(message, '*')
    }
  }, [])

  // Active spec for currently selected element (either modified override or inferred from element)
  const activeSpec: AnimationSpec | null = useMemo(() => {
    if (!selectedElement) return null
    const existingMod = currentMods[selectedElement.selector]
    return existingMod ? existingMod.spec : selectedElement.inferredSpec
  }, [selectedElement, currentMods])

  // Keep canvas mode synced with iframe
  useEffect(() => {
    postToCanvas({
      type: 'KINETIX_SET_INSPECT_MODE',
      enabled: canvasMode !== 'interact',
    })
    postToCanvas({
      type: 'KINETIX_SET_DRAG_MODE',
      enabled: canvasMode === 'move',
    })
  }, [canvasMode, postToCanvas])

  // Sync modifications into iframe whenever currentMods change
  useEffect(() => {
    postToCanvas({
      type: 'KINETIX_SYNC_MODS',
      modifications: currentMods,
    })
  }, [currentMods, postToCanvas])

  // Listen to messages from the sandboxed iframe bridge
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const msg = event.data
      if (!msg || typeof msg !== 'object') return

      if (msg.type === 'KINETIX_SANDBOX_READY') {
        setSandboxReady(true)
        postToCanvas({
          type: 'KINETIX_SET_INSPECT_MODE',
          enabled: canvasMode !== 'interact',
        })
        postToCanvas({
          type: 'KINETIX_SET_DRAG_MODE',
          enabled: canvasMode === 'move',
        })
        postToCanvas({
          type: 'KINETIX_SYNC_MODS',
          modifications: currentMods,
        })
      } else if (msg.type === 'KINETIX_ELEMENT_SELECTED') {
        const info = msg.payload as SelectedElementInfo
        setSelectedElement(info)
        setKeyframeScrub(100)
      } else if (msg.type === 'KINETIX_ELEMENT_HOVER') {
        setHoveredChip({
          selector: String(msg.selector || ''),
          categoryLabel: String(msg.categoryLabel || ''),
        })
      } else if (msg.type === 'KINETIX_SCENE_OUTLINE') {
        if (Array.isArray(msg.items)) {
          setSceneOutline(msg.items as SceneOutlineItem[])
        }
      } else if (msg.type === 'KINETIX_CANVAS_DRAG_DELTA') {
        if (!selectedElement) return
        const dx = Number(msg.dx) || 0
        const dy = Number(msg.dy) || 0
        setModsByFile((prev) => {
          const fileMods = prev[activeFileId] || {}
          const baseSpec =
            fileMods[selectedElement.selector]?.spec ||
            selectedElement.inferredSpec
          const nextSpec: AnimationSpec = {
            ...baseSpec,
            canvasOffsetX: (baseSpec.canvasOffsetX || 0) + dx,
            canvasOffsetY: (baseSpec.canvasOffsetY || 0) + dy,
          }
          return {
            ...prev,
            [activeFileId]: {
              ...fileMods,
              [selectedElement.selector]: {
                selector: selectedElement.selector,
                label: selectedElement.textPreview || selectedElement.selector,
                category: selectedElement.category,
                spec: nextSpec,
                updatedAt: Date.now(),
              },
            },
          }
        })
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [activeFileId, canvasMode, currentMods, postToCanvas, selectedElement])

  // Switch active file cleanly
  const handleSelectFile = (fileId: string) => {
    setActiveFileId(fileId)
    setSelectedElement(null)
    setHoveredChip(null)
    setScrollProgress(0)
    setGlobalPaused(false)
  }

  // Update spec of currently selected element & replay/sync live
  const handleUpdateSpec = useCallback(
    (patch: Partial<AnimationSpec>) => {
      if (!selectedElement) return
      const selector = selectedElement.selector
      setModsByFile((prev) => {
        const fileMods = prev[activeFileId] || {}
        const base = fileMods[selector]?.spec || selectedElement.inferredSpec
        const updatedSpec: AnimationSpec = { ...base, ...patch }

        // Immediately replay if timing/transform changed on load/click
        setTimeout(() => {
          postToCanvas({
            type: 'KINETIX_REPLAY_ELEMENT',
            selector,
            spec: updatedSpec,
          })
        }, 16)

        return {
          ...prev,
          [activeFileId]: {
            ...fileMods,
            [selector]: {
              selector,
              label: selectedElement.textPreview || selector,
              category: selectedElement.category,
              spec: updatedSpec,
              updatedAt: Date.now(),
            },
          },
        }
      })
    },
    [selectedElement, activeFileId, postToCanvas]
  )

  const handleResetSelectedElement = useCallback(() => {
    if (!selectedElement) return
    setModsByFile((prev) => {
      const fileMods = { ...(prev[activeFileId] || {}) }
      delete fileMods[selectedElement.selector]
      return { ...prev, [activeFileId]: fileMods }
    })
    // Reload sandbox document to restore untouched native state
    if (iframeRef.current) {
      iframeRef.current.srcdoc = activePayload.sandboxHtml
    }
  }, [selectedElement, activeFileId, activePayload.sandboxHtml])

  const handleReplaySelected = useCallback(() => {
    if (!selectedElement || !activeSpec) return
    postToCanvas({
      type: 'KINETIX_REPLAY_ELEMENT',
      selector: selectedElement.selector,
      spec: activeSpec,
    })
  }, [selectedElement, activeSpec, postToCanvas])

  // 1-Click Clone Element Animation -> Auto-detects element type & saves to Gallery!
  const handleCloneToGallery = useCallback(() => {
    if (!selectedElement || !activeSpec) return
    const shortCat =
      ELEMENT_CATEGORY_META[selectedElement.category]?.shortLabel || 'Element'
    const cloneId = `clone-${Date.now()}`
    const clonedPreset: GalleryPreset = {
      id: cloneId,
      name: `${
        selectedElement.textPreview.slice(0, 22) || selectedElement.tagName
      } Motion`,
      awardBadge: 'Cloned Motion',
      collection: 'cloned',
      targetCategory: selectedElement.category,
      targetCategoryLabel: shortCat,
      description: `Cloned from <${selectedElement.tagName}> (${selectedElement.selector}) in ${activePayload.filename}.`,
      spec: {
        ...activeSpec,
        name: `${shortCat} Cloned Motion`,
      },
      isCloned: true,
      clonedFromSelector: selectedElement.selector,
      clonedFromFile: activePayload.filename,
    }
    setClonedPresets((prev) => [clonedPreset, ...prev])
    setLeftTab('gallery')
  }, [selectedElement, activeSpec, activePayload.filename])

  // Apply any Gallery animation (Cloned OR Awwwards preset) to currently selected element
  const handleApplyGalleryPreset = useCallback(
    (preset: GalleryPreset) => {
      if (!selectedElement) return
      const mergedSpec: AnimationSpec = {
        ...preset.spec,
        canvasOffsetX: activeSpec?.canvasOffsetX || 0,
        canvasOffsetY: activeSpec?.canvasOffsetY || 0,
      }
      handleUpdateSpec(mergedSpec)
    },
    [selectedElement, activeSpec, handleUpdateSpec]
  )

  // Import custom single HTML file through backend /api/sandbox
  const handleImportCustomHtml = async (filename: string, rawHtml: string) => {
    const res = await fetch('/api/sandbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, html: rawHtml }),
    })
    if (!res.ok) return
    const compiled = (await res.json()) as SandboxPayload
    const id = `custom:${Date.now()}`
    const entry: CustomFileEntry = {
      ...compiled,
      id,
      label: filename.replace(/\.html?$/i, ''),
    }
    setCustomFiles((prev) => [...prev, entry])
    setActiveFileId(id)
    setSelectedElement(null)
  }

  const handleCssVarChange = (key: string, val: string) => {
    const nextVars = { ...currentVars, [key]: val }
    setVarsByFile((prev) => ({
      ...prev,
      [activeFileId]: nextVars,
    }))
    postToCanvas({
      type: 'KINETIX_UPDATE_CSS_VARS',
      vars: { [key]: val },
    })
  }

  const modCount =
    Object.keys(currentMods).length + Object.keys(currentVars).length

  const iframeMaxWidth =
    viewportMode === 'mobile'
      ? '390px'
      : viewportMode === 'tablet'
        ? '768px'
        : '100%'

  const numericCssVars = useMemo(() => {
    return Object.entries(activePayload.analysis.cssVariables || {}).slice(
      0,
      10
    )
  }, [activePayload.analysis.cssVariables])

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
      {/* TOP BAR: File Switcher Pills (Inspired by Image 1 Option 1) + Sandbox Status + Synced Export */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4">
        {/* Brand Identity */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Sparkles className="h-4 w-4 text-studio-accent" />
          </div>
          <div className="hidden sm:block">
            <span className="text-[14px] font-semibold tracking-tight text-foreground">
              Kinetix
            </span>
            <span className="ml-1.5 rounded-md bg-track px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
              HTML Motion Studio
            </span>
          </div>
        </div>

        {/* Horizontal File Pill Strip (Image 1 Option 1 Aesthetic) */}
        <nav
          aria-label="HTML Animation Files"
          className="flex flex-1 items-center gap-1.5 overflow-x-auto py-1 px-1"
        >
          {SAMPLE_FILES.map((sample) => {
            const active = activeFileId === sample.id
            const fileModCount = Object.keys(modsByFile[sample.id] || {}).length
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleSelectFile(sample.id)}
                className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-[12px] font-medium transition-all ${
                  active
                    ? 'border-foreground/15 bg-primary text-primary-foreground shadow-xs'
                    : 'border-border bg-track/70 text-muted-foreground hover:bg-track hover:text-foreground'
                }`}
              >
                <FileCode
                  className={`h-3.5 w-3.5 ${
                    active ? 'text-studio-accent' : 'text-muted-foreground'
                  }`}
                />
                <span>{sample.label}</span>
                {fileModCount > 0 && (
                  <span className="rounded-full bg-studio-accent px-1.5 font-mono text-[10px] text-studio-accent-foreground">
                    {fileModCount}
                  </span>
                )}
              </button>
            )
          })}

          {customFiles.map((cf) => {
            const active = activeFileId === cf.id
            return (
              <div
                key={cf.id}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border pl-3 pr-1.5 text-[12px] font-medium transition-all ${
                  active
                    ? 'border-foreground/15 bg-primary text-primary-foreground'
                    : 'border-border bg-track text-foreground'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectFile(cf.id)}
                  className="truncate max-w-28"
                >
                  {cf.label}
                </button>
                <button
                  type="button"
                  aria-label={`Close ${cf.label}`}
                  onClick={() => {
                    setCustomFiles((prev) => prev.filter((x) => x.id !== cf.id))
                    if (active) handleSelectFile('index.html')
                  }}
                  className="flex h-4.5 w-4.5 items-center justify-center rounded-full hover:bg-foreground/15"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )
          })}

          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border bg-card px-3 text-[12px] font-medium text-foreground transition-colors hover:border-studio-accent/50 hover:bg-track"
          >
            <Plus className="h-3.5 w-3.5 text-studio-accent" />
            Import HTML
          </button>
        </nav>

        {/* Sandbox Health + Synced Export Action */}
        <div className="flex shrink-0 items-center gap-2">
          <div
            title="Backend sandbox environment resolves GSAP, ScrollTrigger, Motion, Lenis & Three.js automatically"
            className="hidden lg:inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-track px-3 text-[11.5px] font-medium text-muted-foreground"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-badge-scroll-fg" />
            <span>
              {isValidating ? 'Syncing Sandbox...' : 'Sandbox Ready'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-studio-accent px-4 text-[12.5px] font-medium text-studio-accent-foreground shadow-xs transition-opacity hover:opacity-92"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export HTML</span>
            {modCount > 0 && (
              <span className="rounded-full bg-card/25 px-1.5 py-0.2 font-mono text-[10.5px] font-semibold">
                {modCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* MAIN 3-PANE STUDIO BODY */}
      <main className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT DOCK: Motion Gallery & Scene Elements */}
        <section
          aria-label="Animation Gallery and Scene Layers"
          className="flex w-64 shrink-0 flex-col border-r border-border bg-card xl:w-80"
        >
          <div className="px-4 pt-3">
            <StudioTabs<'gallery' | 'scene'>
              tabs={[
                {
                  id: 'gallery',
                  label: 'Gallery',
                  count: clonedPresets.length > 0 ? clonedPresets.length : undefined,
                },
                {
                  id: 'scene',
                  label: 'Scene Layers',
                  count: sceneOutline.length || undefined,
                },
              ]}
              activeTab={leftTab}
              onChange={setLeftTab}
            />
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            {leftTab === 'gallery' ? (
              <GalleryPanel
                clonedPresets={clonedPresets}
                selectedSelector={selectedElement?.selector || null}
                selectedCategory={selectedElement?.category || null}
                onApplyPreset={handleApplyGalleryPreset}
                onDeleteCloned={(id) =>
                  setClonedPresets((prev) => prev.filter((p) => p.id !== id))
                }
                onRetagClonedCategory={(id, category) =>
                  setClonedPresets((prev) =>
                    prev.map((p) =>
                      p.id === id
                        ? {
                            ...p,
                            targetCategory: category,
                            targetCategoryLabel:
                              ELEMENT_CATEGORY_META[category].shortLabel,
                          }
                        : p
                    )
                  )
                }
              />
            ) : (
              <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
                {/* Detected Scene Elements List (Inspired by Image 2 My Tasks rows) */}
                <div className="flex flex-col gap-2">
                  <SectionHeader title="Animated DOM Elements" />
                  <div className="flex flex-col rounded-2xl border border-border bg-card px-3 py-1">
                    {sceneOutline.length === 0 ? (
                      <p className="py-6 text-center text-[12px] text-muted-foreground">
                        Scanning canvas elements...
                      </p>
                    ) : (
                      sceneOutline.map((item, idx) => {
                        const isSel =
                          selectedElement?.selector === item.selector
                        const isEdited = Boolean(currentMods[item.selector])
                        return (
                          <button
                            key={item.selector}
                            type="button"
                            onClick={() =>
                              postToCanvas({
                                type: 'KINETIX_SELECT_BY_SELECTOR',
                                selector: item.selector,
                              })
                            }
                            className={`flex items-center gap-2.5 py-2.5 text-left transition-colors ${
                              idx > 0
                                ? 'border-t border-dashed border-border'
                                : ''
                            } ${
                              isSel
                                ? 'text-studio-accent'
                                : 'text-foreground hover:text-studio-accent'
                            }`}
                          >
                            <TriggerRingBadge
                              trigger={
                                currentMods[item.selector]?.spec.trigger ||
                                (item.hasMotion ? 'scroll' : 'load')
                              }
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12.5px] font-medium">
                                {item.label}
                              </p>
                              <p className="truncate font-mono text-[10.5px] text-muted-foreground">
                                {`<${item.tagName}> · ${item.categoryLabel}`}
                              </p>
                            </div>
                            {isEdited && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-studio-accent" />
                            )}
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* Live CSS Root Motion Variables if present in file */}
                {numericCssVars.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <SectionHeader title="Document CSS Motion Vars" />
                    {numericCssVars.map(([varName, rawVal]) => {
                      const activeValStr = currentVars[varName] ?? rawVal
                      const numMatch = activeValStr.match(
                        /^(-?\d+(?:\.\d+)?)(.*)$/
                      )
                      const num = numMatch ? parseFloat(numMatch[1]) : 0
                      const unit = numMatch ? numMatch[2] : ''
                      return (
                        <ScrubPill
                          key={varName}
                          label={varName.replace(/^--/, '')}
                          value={num}
                          min={num < 0 ? -10 : 0}
                          max={Math.max(2, Math.abs(num) * 4 || 4)}
                          step={Math.abs(num) <= 2 ? 0.05 : 1}
                          unit={unit}
                          onChange={(next) =>
                            handleCssVarChange(varName, `${next}${unit}`)
                          }
                        />
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* CENTER VISUAL CANVAS (Dot-Grid Studio Stage from Image 3) */}
        <section
          aria-label="Interactive Visual Animation Canvas"
          className="studio-dot-grid relative flex min-w-0 flex-1 flex-col items-center justify-between overflow-hidden p-3"
        >
          {/* Floating Top Canvas Control Pill Bar */}
          <div className="z-20 flex w-full items-center justify-between gap-1.5">
            {/* Interaction Mode Switcher */}
            <div className="studio-shadow-sm flex shrink-0 items-center gap-0.5 rounded-2xl border border-border bg-card p-1">
              <button
                type="button"
                onClick={() => setCanvasMode('select')}
                className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition-all xl:gap-1.5 xl:px-2.5 xl:py-1.5 xl:text-[11.5px] ${
                  canvasMode === 'select'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <MousePointer className="h-3 w-3 xl:h-3.5 xl:w-3.5" />
                Inspect
              </button>
              <button
                type="button"
                onClick={() => setCanvasMode('move')}
                className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition-all xl:gap-1.5 xl:px-2.5 xl:py-1.5 xl:text-[11.5px] ${
                  canvasMode === 'move'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Move className="h-3 w-3 xl:h-3.5 xl:w-3.5" />
                Move
              </button>
              <button
                type="button"
                onClick={() => setCanvasMode('interact')}
                className={`inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition-all xl:gap-1.5 xl:px-2.5 xl:py-1.5 xl:text-[11.5px] ${
                  canvasMode === 'interact'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Hand className="h-3 w-3 xl:h-3.5 xl:w-3.5" />
                Live
              </button>
            </div>

            {/* Hovered Element Breadcrumb Pill */}
            <div className="hidden xl:flex min-w-0 items-center gap-2 rounded-full border border-border bg-card/90 px-3 py-1.5 backdrop-blur-xs">
              <span className="h-2 w-2 shrink-0 rounded-full bg-studio-accent" />
              <span className="max-w-44 truncate font-mono text-[11px] text-foreground">
                {hoveredChip
                  ? `${hoveredChip.selector} · ${hoveredChip.categoryLabel}`
                  : selectedElement
                    ? selectedElement.selector
                    : 'Click element to inspect'}
              </span>
            </div>

            {/* Viewport + Global Transport Controls */}
            <div className="studio-shadow-sm flex shrink-0 items-center gap-0.5 rounded-2xl border border-border bg-card p-1">
              <button
                type="button"
                aria-label="Desktop viewport"
                onClick={() => setViewportMode('desktop')}
                className={`rounded-xl p-1.5 ${
                  viewportMode === 'desktop'
                    ? 'bg-track text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Tablet viewport"
                onClick={() => setViewportMode('tablet')}
                className={`rounded-xl p-1.5 ${
                  viewportMode === 'tablet'
                    ? 'bg-track text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Tablet className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Mobile viewport"
                onClick={() => setViewportMode('mobile')}
                className={`rounded-xl p-1.5 ${
                  viewportMode === 'mobile'
                    ? 'bg-track text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>

              <span className="mx-0.5 h-4 w-px bg-border" />

              <button
                type="button"
                aria-label={
                  globalPaused ? 'Resume all animations' : 'Pause all animations'
                }
                onClick={() => {
                  const next = !globalPaused
                  setGlobalPaused(next)
                  postToCanvas({
                    type: 'KINETIX_GLOBAL_PLAYBACK',
                    paused: next,
                  })
                }}
                className="rounded-xl p-1.5 text-foreground hover:bg-track"
              >
                {globalPaused ? (
                  <Play className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                aria-label="Reload sandbox canvas"
                onClick={() => {
                  if (iframeRef.current) {
                    setSandboxReady(false)
                    iframeRef.current.srcdoc = activePayload.sandboxHtml
                  }
                }}
                className="rounded-xl p-1.5 text-muted-foreground hover:bg-track hover:text-foreground"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                aria-label="View synced HTML code"
                onClick={() => setExportOpen(true)}
                className="rounded-xl p-1.5 text-muted-foreground hover:bg-track hover:text-foreground"
              >
                <Code2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Sandboxed Interactive HTML Stage */}
          <div className="my-2.5 flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
            <div
              style={{ maxWidth: iframeMaxWidth }}
              className="studio-shadow-panel relative h-full w-full overflow-hidden rounded-2xl border border-border bg-card transition-[max-width] duration-300"
            >
              <iframe
                ref={iframeRef}
                title={`Visual Animation Canvas — ${activePayload.filename}`}
                srcDoc={activePayload.sandboxHtml}
                sandbox="allow-scripts allow-same-origin"
                className="h-full w-full border-0 bg-card"
              />
              {!sandboxReady && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-card/50 backdrop-blur-xs">
                  <span className="rounded-full bg-card px-3 py-1.5 text-[12px] font-medium text-foreground shadow-sm">
                    Initializing Sandbox...
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Floating Bottom Timeline & Scroll Scrubbing Dock */}
          <div className="studio-shadow-sm z-20 grid w-full max-w-4xl grid-cols-2 gap-2 rounded-2xl border border-border bg-card p-2">
            <ScrubPill
              label="Scroll"
              value={scrollProgress}
              min={0}
              max={100}
              step={1}
              unit="%"
              onChange={(val) => {
                setScrollProgress(val)
                postToCanvas({
                  type: 'KINETIX_SCROLL_SIMULATE',
                  progress: val / 100,
                })
              }}
            />

            <ScrubPill
              label={selectedElement ? 'Pose' : 'Scrub'}
              value={keyframeScrub}
              min={0}
              max={100}
              step={1}
              unit="%"
              accentHighlight={Boolean(selectedElement)}
              onChange={(val) => {
                setKeyframeScrub(val)
                if (selectedElement && activeSpec) {
                  postToCanvas({
                    type: 'KINETIX_SCRUB_PROGRESS',
                    selector: selectedElement.selector,
                    spec: activeSpec,
                    progress: val / 100,
                  })
                }
              }}
            />
          </div>
        </section>

        {/* RIGHT DOCK: Selected Element Animation & 3D Inspector */}
        <section
          aria-label="Element Animation Inspector"
          className="flex w-68 shrink-0 flex-col border-l border-border bg-card xl:w-84"
        >
          <InspectorPanel
            selected={selectedElement}
            activeSpec={activeSpec}
            isModified={
              selectedElement
                ? Boolean(currentMods[selectedElement.selector])
                : false
            }
            onUpdateSpec={handleUpdateSpec}
            onReplayElement={handleReplaySelected}
            onResetElement={handleResetSelectedElement}
            onCloneToGallery={handleCloneToGallery}
          />
        </section>
      </main>

      {/* Modals */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        filename={activePayload.filename}
        rawHtml={activePayload.rawHtml}
        modifications={currentMods}
        cssVarOverrides={currentVars}
      />

      <ImportHtmlModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImportCustomHtml}
      />
    </div>
  )
}
