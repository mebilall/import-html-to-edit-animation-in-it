import type { ElementCategory, SampleFileMeta } from './types'

export const ELEMENT_CATEGORY_META: Record<
  ElementCategory,
  { label: string; shortLabel: string; description: string }
> = {
  heading: {
    label: 'Heading & Typography',
    shortLabel: 'Typography',
    description: 'Headlines, display titles, split words, editorial quotes',
  },
  card: {
    label: 'Card & Surface',
    shortLabel: 'Card',
    description: 'Interactive cards, bento tiles, feature containers',
  },
  image: {
    label: 'Image & Media',
    shortLabel: 'Media',
    description: 'Photos, video frames, SVG masks, parallax visuals',
  },
  button: {
    label: 'Button & CTA',
    shortLabel: 'Button',
    description: 'Buttons, links, magnetic pills, interactive controls',
  },
  badge: {
    label: 'Badge & Crest',
    shortLabel: 'Badge',
    description: 'Tags, counters, icons, status pills, crests',
  },
  'stage-3d': {
    label: '3D Stage & Canvas',
    shortLabel: '3D Stage',
    description: 'WebGL canvases, 3D perspective stages, spatial objects',
  },
  section: {
    label: 'Section & Hero',
    shortLabel: 'Section',
    description: 'Full-bleed sections, sticky viewports, scroll tracks',
  },
  'list-item': {
    label: 'List Row & Ticker',
    shortLabel: 'List / Row',
    description: 'Table rows, marquee strips, staggered list items',
  },
}

export function detectElementCategory(input: {
  tagName: string
  classNames: string[]
  id?: string
  role?: string
  width?: number
  height?: number
  hasCanvasOrVideo?: string
}): { category: ElementCategory; label: string } {
  const tag = (input.tagName || 'div').toLowerCase()
  const cls = (input.classNames || []).join(' ').toLowerCase()
  const id = (input.id || '').toLowerCase()
  const combined = `${tag} ${cls} ${id} ${input.role || ''}`

  if (
    tag === 'canvas' ||
    combined.includes('totem') ||
    combined.includes('webgl') ||
    combined.includes('three') ||
    combined.includes('3d') ||
    combined.includes('stage')
  ) {
    return {
      category: 'stage-3d',
      label: ELEMENT_CATEGORY_META['stage-3d'].label,
    }
  }

  if (
    tag === 'img' ||
    tag === 'video' ||
    tag === 'picture' ||
    tag === 'svg' ||
    tag === 'mux-video' ||
    combined.includes('image') ||
    combined.includes('video') ||
    combined.includes('media') ||
    combined.includes('visual') ||
    combined.includes('photo')
  ) {
    return {
      category: 'image',
      label: ELEMENT_CATEGORY_META.image.label,
    }
  }

  if (
    tag === 'button' ||
    (tag === 'a' &&
      (combined.includes('btn') ||
        combined.includes('cta') ||
        combined.includes('pill') ||
        combined.includes('button'))) ||
    input.role === 'button' ||
    combined.includes('button') ||
    combined.includes('cta')
  ) {
    return {
      category: 'button',
      label: ELEMENT_CATEGORY_META.button.label,
    }
  }

  if (
    ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'blockquote'].includes(tag) ||
    combined.includes('head') ||
    combined.includes('title') ||
    combined.includes('word') ||
    combined.includes('quote') ||
    combined.includes('text') ||
    combined.includes('char')
  ) {
    return {
      category: 'heading',
      label: ELEMENT_CATEGORY_META.heading.label,
    }
  }

  if (
    combined.includes('badge') ||
    combined.includes('tag') ||
    combined.includes('chip') ||
    combined.includes('crest') ||
    combined.includes('pill') ||
    combined.includes('icon') ||
    combined.includes('digit') ||
    combined.includes('num') ||
    ((input.width ?? 200) < 96 && (input.height ?? 200) < 96)
  ) {
    return {
      category: 'badge',
      label: ELEMENT_CATEGORY_META.badge.label,
    }
  }

  if (
    tag === 'li' ||
    tag === 'tr' ||
    combined.includes('row') ||
    combined.includes('marquee') ||
    combined.includes('ticker') ||
    combined.includes('item')
  ) {
    if (combined.includes('card') || combined.includes('collage')) {
      return {
        category: 'card',
        label: ELEMENT_CATEGORY_META.card.label,
      }
    }
    return {
      category: 'list-item',
      label: ELEMENT_CATEGORY_META['list-item'].label,
    }
  }

  if (
    combined.includes('card') ||
    combined.includes('tile') ||
    combined.includes('panel') ||
    combined.includes('box') ||
    combined.includes('collage')
  ) {
    return {
      category: 'card',
      label: ELEMENT_CATEGORY_META.card.label,
    }
  }

  if (
    ['section', 'header', 'main', 'article', 'footer'].includes(tag) ||
    (input.width && input.width > 760)
  ) {
    return {
      category: 'section',
      label: ELEMENT_CATEGORY_META.section.label,
    }
  }

  return {
    category: 'card',
    label: ELEMENT_CATEGORY_META.card.label,
  }
}

export const SAMPLE_FILES: SampleFileMeta[] = [
  {
    id: 'index.html',
    filename: 'index.html',
    label: 'Grail Quests',
    subtitle: 'CSS Keyframes + Scroll Reveal + Crest Cycler',
    engines: ['css-keyframes', 'css-transition', 'scroll-scrub'],
    linesHint: '685 lines',
    badge: 'CSS + Scroll',
  },
  {
    id: 'index2.html',
    filename: 'index2.html',
    label: 'Grail Totems 3D',
    subtitle: 'Three.js 3D Stage + Sticky Scroll Archetypes',
    engines: ['3d-spatial', 'css-keyframes', 'scroll-scrub'],
    linesHint: '1,240 lines',
    badge: '3D + Keyframes',
  },
  {
    id: 'index3.html',
    filename: 'index3.html',
    label: 'Extrafazant Collage',
    subtitle: 'GSAP Spring Physics + Hover Video Tilt',
    engines: ['gsap', 'css-transition'],
    linesHint: '890 lines',
    badge: 'GSAP + Hover',
  },
  {
    id: 'index4.html',
    filename: 'index4.html',
    label: 'ViV Gallery',
    subtitle: 'Scroll-Scrubbed Column Keyframe Curves',
    engines: ['scroll-scrub', '3d-spatial'],
    linesHint: '740 lines',
    badge: 'Scroll Scrub',
  },
  {
    id: 'index5.html',
    filename: 'index5.html',
    label: 'Firma Editorial',
    subtitle: 'WAAPI Stagger Blur + GSAP ScrollTrigger',
    engines: ['framer-waapi', 'gsap', 'scroll-scrub'],
    linesHint: '2,180 lines',
    badge: 'WAAPI + GSAP',
  },
  {
    id: 'index6.html',
    filename: 'index6.html',
    label: 'Firma Horizontal',
    subtitle: 'Horizontal Parallax + Magnetic Cursor',
    engines: ['gsap', 'framer-waapi', 'scroll-scrub'],
    linesHint: '2,210 lines',
    badge: 'Parallax',
  },
]

export const EASING_PRESETS: { label: string; value: string; desc: string }[] = [
  {
    label: 'Expo Out (Awwwards)',
    value: 'cubic-bezier(0.22, 1, 0.36, 1)',
    desc: 'Crisp fast launch, silky deceleration',
  },
  {
    label: 'Quintic Editorial',
    value: 'cubic-bezier(0.16, 1, 0.3, 1)',
    desc: 'Luxury editorial headline glide',
  },
  {
    label: 'Apple Spring',
    value: 'cubic-bezier(0.32, 0.72, 0, 1)',
    desc: 'iOS sheet & fluid surface curve',
  },
  {
    label: 'Elastic Overshoot',
    value: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    desc: 'Tactile spring bounce settle',
  },
  {
    label: 'Dramatic In-Out',
    value: 'cubic-bezier(0.76, 0, 0.24, 1)',
    desc: 'Curtain wipe & mask transition',
  },
  {
    label: 'Snappy Micro',
    value: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    desc: 'Hover & click micro-interaction',
  },
  {
    label: 'Linear Scrub',
    value: 'linear',
    desc: 'Direct 1:1 scroll or loop motion',
  },
]
