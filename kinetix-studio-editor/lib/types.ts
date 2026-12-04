export type AnimationEngine =
  | 'css-keyframes'
  | 'css-transition'
  | 'gsap'
  | 'framer-waapi'
  | '3d-spatial'
  | 'scroll-scrub'

export type TriggerType = 'scroll' | 'hover' | 'click' | 'load' | 'loop'

export type ElementCategory =
  | 'heading'
  | 'card'
  | 'image'
  | 'button'
  | 'badge'
  | 'stage-3d'
  | 'section'
  | 'list-item'

export type ClipRevealMode =
  | 'none'
  | 'inset-up'
  | 'inset-down'
  | 'inset-left'
  | 'inset-right'
  | 'circle'

export interface AnimationSpec {
  name: string
  engine: AnimationEngine
  trigger: TriggerType

  // Timing & Easing
  duration: number // ms
  delay: number // ms
  stagger: number // ms
  easing: string // cubic-bezier(...) or standard CSS timing
  easingLabel: string
  iterations: number | 'infinite'
  direction: 'normal' | 'alternate' | 'reverse'
  playbackRate: number

  // Trigger Parameters
  scrollStart: number // % of viewport (e.g. 85 means starts when top hits 85% vh)
  scrollEnd: number // % of viewport (e.g. 20 means finishes at 20% vh)
  scrollScrub: boolean
  magneticPull: number // 0 to 1 cursor magnetic pull on hover
  clickMode: 'toggle' | 'replay'

  // 2D Keyframe States (From -> To)
  translateXFrom: number // px
  translateXTo: number // px
  translateYFrom: number // px
  translateYTo: number // px
  scaleFrom: number
  scaleTo: number
  rotateFrom: number // deg
  rotateTo: number // deg
  skewXFrom: number // deg
  skewXTo: number // deg
  opacityFrom: number // 0..1
  opacityTo: number // 0..1
  blurFrom: number // px
  blurTo: number // px
  clipReveal: ClipRevealMode

  // 3D Spatial Parameters
  enabled3D: boolean
  perspective: number // px
  rotateXFrom: number // deg
  rotateXTo: number // deg
  rotateYFrom: number // deg
  rotateYTo: number // deg
  rotateZFrom: number // deg
  rotateZTo: number // deg
  translateZFrom: number // px
  translateZTo: number // px
  transformOrigin: string
  preserve3D: boolean
  backfaceHidden: boolean
  interactiveTilt3D: boolean // cursor-driven 3D tilt on hover
  glareIntensity: number // 0..1

  // Direct Canvas Offset
  canvasOffsetX: number
  canvasOffsetY: number

  // Optional Accent / Glow Tint
  accentColor?: string
  originalKeyframeName?: string
}

export interface DetectedAnimationItem {
  id: string
  name: string
  engine: AnimationEngine
  trigger: TriggerType
  duration: number
  delay: number
  easing: string
  summary: string
}

export interface SelectedElementInfo {
  selector: string
  tagName: string
  id: string
  classNames: string[]
  textPreview: string
  category: ElementCategory
  categoryLabel: string
  rect: {
    x: number
    y: number
    width: number
    height: number
  }
  detectedAnimations: DetectedAnimationItem[]
  inferredSpec: AnimationSpec
  computedStyles: {
    transform: string
    transition: string
    animationName: string
    animationDuration: string
    animationTimingFunction: string
    animationDelay: string
    perspective: string
    opacity: string
    color: string
    backgroundColor: string
  }
}

export interface ElementModification {
  selector: string
  label: string
  category: ElementCategory
  spec: AnimationSpec
  updatedAt: number
}

export interface GalleryPreset {
  id: string
  name: string
  awardBadge: string
  collection:
    | 'typography'
    | 'scroll'
    | '3d-spatial'
    | 'micro-hover'
    | 'media-reveal'
    | 'cloned'
  targetCategory: ElementCategory
  targetCategoryLabel: string
  description: string
  spec: AnimationSpec
  isCloned?: boolean
  clonedFromSelector?: string
  clonedFromFile?: string
}

export interface SampleFileMeta {
  id: string
  filename: string
  label: string
  subtitle: string
  engines: AnimationEngine[]
  linesHint: string
  badge: string
}

export interface SandboxAnalysis {
  title: string
  lineCount: number
  byteSize: number
  detectedEngines: AnimationEngine[]
  keyframes: string[]
  cssVariables: Record<string, string>
  autoResolvedDeps: string[]
  animatedSelectorsCount: number
}
