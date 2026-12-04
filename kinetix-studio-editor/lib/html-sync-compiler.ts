import type {
  AnimationEngine,
  AnimationSpec,
  ClipRevealMode,
  ElementModification,
  SandboxAnalysis,
} from './types'

export function createDefaultSpec(overrides?: Partial<AnimationSpec>): AnimationSpec {
  return {
    name: 'Element Motion',
    engine: 'css-keyframes',
    trigger: 'load',
    duration: 850,
    delay: 0,
    stagger: 80,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    easingLabel: 'Expo Out (Awwwards)',
    iterations: 1,
    direction: 'normal',
    playbackRate: 1,
    scrollStart: 88,
    scrollEnd: 22,
    scrollScrub: false,
    magneticPull: 0,
    clickMode: 'replay',
    translateXFrom: 0,
    translateXTo: 0,
    translateYFrom: 32,
    translateYTo: 0,
    scaleFrom: 1,
    scaleTo: 1,
    rotateFrom: 0,
    rotateTo: 0,
    skewXFrom: 0,
    skewXTo: 0,
    opacityFrom: 0,
    opacityTo: 1,
    blurFrom: 0,
    blurTo: 0,
    clipReveal: 'none',
    enabled3D: false,
    perspective: 950,
    rotateXFrom: 0,
    rotateXTo: 0,
    rotateYFrom: 0,
    rotateYTo: 0,
    rotateZFrom: 0,
    rotateZTo: 0,
    translateZFrom: 0,
    translateZTo: 0,
    transformOrigin: 'center center',
    preserve3D: true,
    backfaceHidden: false,
    interactiveTilt3D: false,
    glareIntensity: 0,
    canvasOffsetX: 0,
    canvasOffsetY: 0,
    ...overrides,
  }
}

export function analyzeHtmlSource(html: string): SandboxAnalysis {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const title = titleMatch
    ? titleMatch[1].replace(/&amp;/g, '&').replace(/&#\d+;/g, '').trim()
    : 'Untitled HTML Animation'

  const lineCount = html.split(/\r?\n/).length
  const byteSize = new TextEncoder().encode(html).length

  const keyframes = Array.from(
    new Set(
      Array.from(html.matchAll(/@keyframes\s+([\w-]+)/gi)).map((m) => m[1])
    )
  )

  const detectedEngines: AnimationEngine[] = []
  if (keyframes.length > 0 || /animation\s*:/i.test(html)) {
    detectedEngines.push('css-keyframes')
  }
  if (/transition\s*:/i.test(html)) {
    detectedEngines.push('css-transition')
  }
  if (/gsap\.|TweenMax|TimelineMax|ScrollTrigger/i.test(html)) {
    detectedEngines.push('gsap')
  }
  if (/\.animate\s*\(|framer-motion|Motion\.animate/i.test(html)) {
    detectedEngines.push('framer-waapi')
  }
  if (/perspective|rotateX|rotateY|translateZ|three(\.min)?\.js|THREE\./i.test(html)) {
    detectedEngines.push('3d-spatial')
  }
  if (/ScrollTrigger|lenis|addEventListener\(\s*['"]scroll['"]/i.test(html)) {
    detectedEngines.push('scroll-scrub')
  }

  // Extract numeric :root CSS custom properties for optional global tweaking
  const cssVariables: Record<string, string> = {}
  const rootMatch = html.match(/:root\s*\{([\s\S]*?)\}/i)
  if (rootMatch) {
    const varMatches = rootMatch[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)
    for (const vm of varMatches) {
      const key = vm[1].trim()
      const val = vm[2].trim()
      if (/^-?\d+(\.\d+)?(px|deg|rem|em|%|s|ms)?$/.test(val)) {
        cssVariables[key] = val
      }
    }
  }

  // Determine which dependencies need sandbox auto-resolution
  const autoResolvedDeps: string[] = []
  const hasGsapScript = /src=["'][^"']*gsap[^"']*["']/i.test(html)
  const usesGsap = /\bgsap\s*\./.test(html)
  if (usesGsap && !hasGsapScript) autoResolvedDeps.push('GSAP 3.12.5')

  const hasScrollTriggerScript = /src=["'][^"']*ScrollTrigger[^"']*["']/i.test(html)
  const usesScrollTrigger = /\bScrollTrigger\b/.test(html)
  if (usesScrollTrigger && !hasScrollTriggerScript)
    autoResolvedDeps.push('GSAP ScrollTrigger')

  const hasLenisScript = /src=["'][^"']*lenis[^"']*["']/i.test(html)
  const usesLenis = /\bnew\s+Lenis\b/.test(html)
  if (usesLenis && !hasLenisScript) autoResolvedDeps.push('Lenis Smooth Scroll')

  const hasThreeScript = /src=["'][^"']*three[^"']*["']/i.test(html)
  const usesThree = /\bTHREE\s*\./.test(html)
  if (usesThree && !hasThreeScript) autoResolvedDeps.push('Three.js r170')

  if (/import\s+.*from\s+['"](framer-motion|motion|gsap|three|lenis|animejs)['"]/.test(html)) {
    autoResolvedDeps.push('ESM ImportMap (Motion / GSAP / Three)')
  }

  const animatedSelectorsCount =
    keyframes.length +
    (html.match(/transition\s*:/gi) || []).length +
    (html.match(/gsap\.(to|from|fromTo)/gi) || []).length

  return {
    title,
    lineCount,
    byteSize,
    detectedEngines:
      detectedEngines.length > 0 ? detectedEngines : ['css-transition'],
    keyframes,
    cssVariables,
    autoResolvedDeps,
    animatedSelectorsCount,
  }
}

export function getClipPathPair(mode: ClipRevealMode): { from: string; to: string } | null {
  switch (mode) {
    case 'inset-up':
      return { from: 'inset(100% 0% 0% 0%)', to: 'inset(0% 0% 0% 0%)' }
    case 'inset-down':
      return { from: 'inset(0% 0% 100% 0%)', to: 'inset(0% 0% 0% 0%)' }
    case 'inset-left':
      return { from: 'inset(0% 100% 0% 0%)', to: 'inset(0% 0% 0% 0%)' }
    case 'inset-right':
      return { from: 'inset(0% 0% 0% 100%)', to: 'inset(0% 0% 0% 0%)' }
    case 'circle':
      return { from: 'circle(0% at 50% 50%)', to: 'circle(100% at 50% 50%)' }
    default:
      return null
  }
}

/**
 * Self-contained runtime engine shared by BOTH the live visual canvas sandbox
 * AND the exported standalone single-file HTML!
 * Zero external dependencies — supports Load, Loop, Scroll-Enter, Scroll-Scrub,
 * Hover + Magnetic Pull + 3D Cursor Tilt + Specular Glare, and Click state machines.
 */
export function buildStandaloneRuntimeScript(serializedModsJson: string): string {
  return `
(function() {
  var MODS = ${serializedModsJson};
  var cleanupFns = [];
  var activeAnimations = {};

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function clipPair(mode) {
    if (mode === 'inset-up') return ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)'];
    if (mode === 'inset-down') return ['inset(0% 0% 100% 0%)', 'inset(0% 0% 0% 0%)'];
    if (mode === 'inset-left') return ['inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)'];
    if (mode === 'inset-right') return ['inset(0% 0% 0% 100%)', 'inset(0% 0% 0% 0%)'];
    if (mode === 'circle') return ['circle(0% at 50% 50%)', 'circle(100% at 50% 50%)'];
    return null;
  }

  function buildTransformString(spec, progress, extraX, extraY, extraRotX, extraRotY) {
    var ox = (spec.canvasOffsetX || 0) + (extraX || 0);
    var oy = (spec.canvasOffsetY || 0) + (extraY || 0);
    var tx = lerp(spec.translateXFrom, spec.translateXTo, progress) + ox;
    var ty = lerp(spec.translateYFrom, spec.translateYTo, progress) + oy;
    var sc = lerp(spec.scaleFrom, spec.scaleTo, progress);
    var rot = lerp(spec.rotateFrom, spec.rotateTo, progress);
    var skx = lerp(spec.skewXFrom, spec.skewXTo, progress);

    var parts = [];
    if (spec.enabled3D) {
      parts.push('perspective(' + (spec.perspective || 950) + 'px)');
      var tz = lerp(spec.translateZFrom || 0, spec.translateZTo || 0, progress);
      parts.push('translate3d(' + tx.toFixed(2) + 'px, ' + ty.toFixed(2) + 'px, ' + tz.toFixed(2) + 'px)');
      var rx = lerp(spec.rotateXFrom || 0, spec.rotateXTo || 0, progress) + (extraRotX || 0);
      var ry = lerp(spec.rotateYFrom || 0, spec.rotateYTo || 0, progress) + (extraRotY || 0);
      var rz = lerp(spec.rotateZFrom || 0, spec.rotateZTo || 0, progress) + rot;
      if (Math.abs(rx) > 0.01) parts.push('rotateX(' + rx.toFixed(2) + 'deg)');
      if (Math.abs(ry) > 0.01) parts.push('rotateY(' + ry.toFixed(2) + 'deg)');
      if (Math.abs(rz) > 0.01) parts.push('rotateZ(' + rz.toFixed(2) + 'deg)');
    } else {
      parts.push('translate3d(' + tx.toFixed(2) + 'px, ' + ty.toFixed(2) + 'px, 0px)');
      if (Math.abs(rot) > 0.01) parts.push('rotate(' + rot.toFixed(2) + 'deg)');
    }
    if (Math.abs(sc - 1) > 0.001) parts.push('scale(' + sc.toFixed(3) + ')');
    if (Math.abs(skx) > 0.01) parts.push('skewX(' + skx.toFixed(2) + 'deg)');
    return parts.join(' ');
  }

  function buildKeyframePair(spec) {
    var cp = clipPair(spec.clipReveal);
    var kf0 = {
      transform: buildTransformString(spec, 0, 0, 0, 0, 0),
      opacity: spec.opacityFrom
    };
    var kf1 = {
      transform: buildTransformString(spec, 1, 0, 0, 0, 0),
      opacity: spec.opacityTo
    };
    if ((spec.blurFrom || 0) > 0 || (spec.blurTo || 0) > 0) {
      kf0.filter = 'blur(' + (spec.blurFrom || 0) + 'px)';
      kf1.filter = 'blur(' + (spec.blurTo || 0) + 'px)';
    }
    if (cp) {
      kf0.clipPath = cp[0];
      kf1.clipPath = cp[1];
    }
    return [kf0, kf1];
  }

  function applyStateAtProgress(el, spec, progress, extraX, extraY, extraRotX, extraRotY) {
    el.style.transformOrigin = spec.transformOrigin || 'center center';
    if (spec.enabled3D) {
      el.style.transformStyle = spec.preserve3D ? 'preserve-3d' : 'flat';
      el.style.backfaceVisibility = spec.backfaceHidden ? 'hidden' : 'visible';
    }
    el.style.transform = buildTransformString(spec, progress, extraX, extraY, extraRotX, extraRotY);
    el.style.opacity = String(lerp(spec.opacityFrom, spec.opacityTo, progress));
    if ((spec.blurFrom || 0) > 0 || (spec.blurTo || 0) > 0) {
      var b = lerp(spec.blurFrom || 0, spec.blurTo || 0, progress);
      el.style.filter = b > 0.05 ? 'blur(' + b.toFixed(2) + 'px)' : 'none';
    } else {
      el.style.filter = '';
    }
    var cp = clipPair(spec.clipReveal);
    if (cp) {
      if (spec.clipReveal === 'inset-up') {
        el.style.clipPath = 'inset(' + ((1 - progress) * 100).toFixed(1) + '% 0% 0% 0%)';
      } else if (spec.clipReveal === 'inset-down') {
        el.style.clipPath = 'inset(0% 0% ' + ((1 - progress) * 100).toFixed(1) + '% 0%)';
      } else if (spec.clipReveal === 'inset-left') {
        el.style.clipPath = 'inset(0% ' + ((1 - progress) * 100).toFixed(1) + '% 0% 0%)';
      } else if (spec.clipReveal === 'inset-right') {
        el.style.clipPath = 'inset(0% 0% 0% ' + ((1 - progress) * 100).toFixed(1) + '%)';
      } else if (spec.clipReveal === 'circle') {
        el.style.clipPath = 'circle(' + (progress * 100).toFixed(1) + '% at 50% 50%)';
      }
    } else {
      el.style.clipPath = '';
    }
  }

  function ensureGlareLayer(el, intensity) {
    var existing = el.querySelector('[data-kinetix-glare="true"]');
    if (!intensity || intensity <= 0.01) {
      if (existing) existing.remove();
      return null;
    }
    var computedPos = window.getComputedStyle(el).position;
    if (computedPos === 'static') el.style.position = 'relative';
    if (!existing) {
      existing = document.createElement('span');
      existing.setAttribute('data-kinetix-glare', 'true');
      existing.style.cssText = 'position:absolute;inset:0;pointer-events:none;border-radius:inherit;z-index:10;opacity:0;transition:opacity 0.25s ease;mix-blend-mode:overlay;';
      el.appendChild(existing);
    }
    return existing;
  }

  function mountSingleMod(mod) {
    var els;
    try {
      els = Array.from(document.querySelectorAll(mod.selector));
    } catch (e) {
      return;
    }
    if (!els.length) return;

    var spec = mod.spec;
    els.forEach(function(el, idx) {
      // Cancel native CSS animations on overridden element so there is zero conflict
      el.style.animation = 'none';
      el.style.transition = 'none';
      el.style.willChange = 'transform, opacity';

      if (window.gsap && typeof window.gsap.killTweensOf === 'function') {
        try { window.gsap.killTweensOf(el); } catch (e) {}
      }

      var itemDelay = (spec.delay || 0) + idx * (spec.stagger || 0);

      if (spec.trigger === 'load' || spec.trigger === 'loop') {
        var frames = buildKeyframePair(spec);
        el.style.transformOrigin = spec.transformOrigin || 'center center';
        if (spec.enabled3D) {
          el.style.transformStyle = spec.preserve3D ? 'preserve-3d' : 'flat';
          el.style.backfaceVisibility = spec.backfaceHidden ? 'hidden' : 'visible';
        }
        var anim = el.animate(frames, {
          duration: Math.max(50, spec.duration || 800),
          delay: Math.max(0, itemDelay),
          easing: spec.easing || 'cubic-bezier(0.22, 1, 0.36, 1)',
          iterations: spec.trigger === 'loop' || spec.iterations === 'infinite' ? Infinity : (Number(spec.iterations) || 1),
          direction: spec.direction || 'normal',
          fill: 'both'
        });
        if (spec.playbackRate && spec.playbackRate !== 1) {
          anim.playbackRate = spec.playbackRate;
        }
        activeAnimations[mod.selector] = anim;
        cleanupFns.push(function() {
          try { anim.cancel(); } catch (e) {}
        });
      } else if (spec.trigger === 'scroll') {
        if (spec.scrollScrub) {
          var updateScrub = function() {
            var rect = el.getBoundingClientRect();
            var vh = window.innerHeight || 800;
            var startPx = (spec.scrollStart / 100) * vh;
            var endPx = (spec.scrollEnd / 100) * vh;
            var denom = startPx - endPx;
            var p = Math.abs(denom) < 1 ? 1 : clamp((startPx - rect.top) / denom, 0, 1);
            applyStateAtProgress(el, spec, p, 0, 0, 0, 0);
          };
          updateScrub();
          window.addEventListener('scroll', updateScrub, { passive: true });
          window.addEventListener('resize', updateScrub);
          cleanupFns.push(function() {
            window.removeEventListener('scroll', updateScrub);
            window.removeEventListener('resize', updateScrub);
          });
        } else {
          applyStateAtProgress(el, spec, 0, 0, 0, 0, 0);
          var hasPlayed = false;
          var io = new IntersectionObserver(function(entries) {
            entries.forEach(function(entry) {
              if (entry.isIntersecting && !hasPlayed) {
                hasPlayed = true;
                var frames = buildKeyframePair(spec);
                var anim = el.animate(frames, {
                  duration: Math.max(50, spec.duration || 800),
                  delay: Math.max(0, itemDelay),
                  easing: spec.easing || 'cubic-bezier(0.22, 1, 0.36, 1)',
                  fill: 'both'
                });
                activeAnimations[mod.selector] = anim;
              } else if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
                hasPlayed = false;
                applyStateAtProgress(el, spec, 0, 0, 0, 0, 0);
              }
            });
          }, { threshold: clamp((100 - (spec.scrollStart || 85)) / 100, 0.05, 0.9) });
          io.observe(el);
          cleanupFns.push(function() { io.disconnect(); });
        }
      } else if (spec.trigger === 'hover') {
        // Resting state is progress = 0, hovered state is progress = 1
        applyStateAtProgress(el, spec, 0, 0, 0, 0, 0);
        var glare = ensureGlareLayer(el, spec.glareIntensity || 0);
        var durSec = ((spec.duration || 450) / 1000).toFixed(3) + 's';
        var ease = spec.easing || 'cubic-bezier(0.22, 1, 0.36, 1)';

        var onEnter = function() {
          el.style.transition = 'transform ' + durSec + ' ' + ease + ', opacity ' + durSec + ' ' + ease + ', filter ' + durSec + ' ' + ease + ', clip-path ' + durSec + ' ' + ease;
          applyStateAtProgress(el, spec, 1, 0, 0, 0, 0);
          if (glare) glare.style.opacity = String(spec.glareIntensity || 0.35);
        };
        var onMove = function(ev) {
          if (!spec.magneticPull && !(spec.enabled3D && spec.interactiveTilt3D) && !glare) return;
          var r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var nx = ((ev.clientX - r.left) / r.width) - 0.5; // -0.5 .. 0.5
          var ny = ((ev.clientY - r.top) / r.height) - 0.5;
          var magX = (spec.magneticPull || 0) * nx * 36;
          var magY = (spec.magneticPull || 0) * ny * 36;
          var tiltX = (spec.enabled3D && spec.interactiveTilt3D) ? (-ny * 24) : 0;
          var tiltY = (spec.enabled3D && spec.interactiveTilt3D) ? (nx * 24) : 0;
          el.style.transition = 'transform 0.12s cubic-bezier(0.2, 0.8, 0.2, 1)';
          applyStateAtProgress(el, spec, 1, magX, magY, tiltX, tiltY);
          if (glare) {
            var gx = ((nx + 0.5) * 100).toFixed(1);
            var gy = ((ny + 0.5) * 100).toFixed(1);
            glare.style.background = 'radial-gradient(circle at ' + gx + '% ' + gy + '%, rgba(255,255,255,0.65), transparent 65%)';
          }
        };
        var onLeave = function() {
          el.style.transition = 'transform ' + durSec + ' ' + ease + ', opacity ' + durSec + ' ' + ease + ', filter ' + durSec + ' ' + ease + ', clip-path ' + durSec + ' ' + ease;
          applyStateAtProgress(el, spec, 0, 0, 0, 0, 0);
          if (glare) glare.style.opacity = '0';
        };
        el.addEventListener('mouseenter', onEnter);
        el.addEventListener('mousemove', onMove);
        el.addEventListener('mouseleave', onLeave);
        cleanupFns.push(function() {
          el.removeEventListener('mouseenter', onEnter);
          el.removeEventListener('mousemove', onMove);
          el.removeEventListener('mouseleave', onLeave);
        });
      } else if (spec.trigger === 'click') {
        var toggled = false;
        applyStateAtProgress(el, spec, 0, 0, 0, 0, 0);
        el.style.cursor = 'pointer';
        var onClick = function() {
          if (spec.clickMode === 'toggle') {
            toggled = !toggled;
            var durSec = ((spec.duration || 500) / 1000).toFixed(3) + 's';
            var ease = spec.easing || 'cubic-bezier(0.34, 1.56, 0.64, 1)';
            el.style.transition = 'transform ' + durSec + ' ' + ease + ', opacity ' + durSec + ' ' + ease + ', filter ' + durSec + ' ' + ease;
            applyStateAtProgress(el, spec, toggled ? 1 : 0, 0, 0, 0, 0);
          } else {
            var frames = buildKeyframePair(spec);
            var anim = el.animate(frames, {
              duration: Math.max(50, spec.duration || 650),
              easing: spec.easing || 'cubic-bezier(0.34, 1.56, 0.64, 1)',
              fill: 'both'
            });
            activeAnimations[mod.selector] = anim;
          }
        };
        el.addEventListener('click', onClick);
        cleanupFns.push(function() {
          el.removeEventListener('click', onClick);
        });
      }
    });
  }

  function applyAll(nextMods) {
    cleanupFns.forEach(function(fn) { try { fn(); } catch (e) {} });
    cleanupFns = [];
    activeAnimations = {};
    MODS = nextMods || MODS;
    Object.keys(MODS).forEach(function(key) {
      mountSingleMod(MODS[key]);
    });
  }

  function previewAtProgress(selector, spec, progress) {
    try {
      var els = document.querySelectorAll(selector);
      els.forEach(function(el) {
        if (activeAnimations[selector]) {
          try { activeAnimations[selector].pause(); } catch (e) {}
        }
        el.style.animation = 'none';
        el.style.transition = 'none';
        applyStateAtProgress(el, spec, progress, 0, 0, 0, 0);
      });
    } catch (e) {}
  }

  function replaySingle(selector, spec) {
    try {
      var els = document.querySelectorAll(selector);
      els.forEach(function(el) {
        el.style.animation = 'none';
        el.style.transition = 'none';
        var frames = buildKeyframePair(spec);
        var anim = el.animate(frames, {
          duration: Math.max(50, spec.duration || 800),
          delay: Math.max(0, spec.delay || 0),
          easing: spec.easing || 'cubic-bezier(0.22, 1, 0.36, 1)',
          iterations: spec.trigger === 'loop' || spec.iterations === 'infinite' ? Infinity : (Number(spec.iterations) || 1),
          direction: spec.direction || 'normal',
          fill: 'both'
        });
        if (spec.playbackRate && spec.playbackRate !== 1) {
          anim.playbackRate = spec.playbackRate;
        }
        activeAnimations[selector] = anim;
      });
    } catch (e) {}
  }

  window.__KinetixRuntime = {
    applyAll: applyAll,
    previewAtProgress: previewAtProgress,
    replaySingle: replaySingle,
    getActiveAnimations: function() { return activeAnimations; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { applyAll(MODS); });
  } else {
    applyAll(MODS);
  }
})();
`
}

/**
 * Produces the 100% synced, clean, self-contained single HTML file for export.
 * All visual edits, cloned animations, 3D spatial transforms, CSS variable tweaks,
 * and trigger overrides are baked directly into this single .html file.
 */
export function compileSyncedHtml(
  rawHtml: string,
  modifications: Record<string, ElementModification>,
  cssVarOverrides: Record<string, string> = {}
): string {
  let output = rawHtml

  // Remove any previously compiled Kinetix blocks if re-exporting an already exported file
  output = output.replace(
    /<style id="kinetix-compiled-vars">[\s\S]*?<\/style>\s*/gi,
    ''
  )
  output = output.replace(
    /<script id="kinetix-compiled-runtime">[\s\S]*?<\/script>\s*/gi,
    ''
  )

  // 1. Apply CSS custom property overrides cleanly
  const varKeys = Object.keys(cssVarOverrides)
  if (varKeys.length > 0) {
    const varRules = varKeys
      .map((k) => `  ${k}: ${cssVarOverrides[k]} !important;`)
      .join('\n')
    const styleBlock = `<style id="kinetix-compiled-vars">\n:root {\n${varRules}\n}\n</style>\n`
    if (/<\/head>/i.test(output)) {
      output = output.replace(/<\/head>/i, `${styleBlock}</head>`)
    } else {
      output = styleBlock + output
    }
  }

  // 2. Embed modified element animations runtime if any modifications exist
  const modValues = Object.values(modifications)
  if (modValues.length > 0) {
    const serialized = JSON.stringify(modifications, null, 2)
    const runtimeScript = `<script id="kinetix-compiled-runtime">${buildStandaloneRuntimeScript(
      serialized
    )}</script>\n`
    if (/<\/body>/i.test(output)) {
      output = output.replace(/<\/body>/i, `${runtimeScript}</body>`)
    } else {
      output = output + runtimeScript
    }
  }

  return output
}

/**
 * Wraps raw HTML into a zero-error backend Sandbox document with:
 * - Auto-resolved importmap & missing animation CDN runtimes (GSAP, ScrollTrigger, Motion, Lenis, Three)
 * - Error shield so external CORS media/font errors never halt canvas animations
 * - Interactive Visual Canvas Bridge (click-to-inspect, drag-to-offset, live 3D & keyframe scrubbing)
 */
export function buildSandboxDocument(rawHtml: string): string {
  const analysis = analyzeHtmlSource(rawHtml)

  const importMap = `<script type="importmap">
{
  "imports": {
    "gsap": "https://esm.sh/gsap@3.12.5",
    "gsap/ScrollTrigger": "https://esm.sh/gsap@3.12.5/ScrollTrigger",
    "framer-motion": "https://esm.sh/framer-motion@11.15.0",
    "motion": "https://esm.sh/motion@11.15.0",
    "lenis": "https://esm.sh/lenis@1.1.18",
    "three": "https://esm.sh/three@0.170.0",
    "animejs": "https://esm.sh/animejs@3.2.2"
  }
}
</script>`

  const cdnTags: string[] = []
  if (analysis.autoResolvedDeps.includes('GSAP 3.12.5')) {
    cdnTags.push(
      '<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>'
    )
  }
  if (analysis.autoResolvedDeps.includes('GSAP ScrollTrigger')) {
    cdnTags.push(
      '<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js"></script>'
    )
  }
  if (analysis.autoResolvedDeps.includes('Lenis Smooth Scroll')) {
    cdnTags.push(
      '<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.min.js"></script>'
    )
  }
  if (analysis.autoResolvedDeps.includes('Three.js r170')) {
    cdnTags.push(
      '<script src="https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.min.js"></script>'
    )
  }

  const sandboxEnvHead = `
${importMap}
${cdnTags.join('\n')}
<script id="kinetix-sandbox-shield">
  window.process = window.process || { env: { NODE_ENV: 'production' } };
  window.require = window.require || function(mod) {
    if (mod === 'gsap') return window.gsap;
    if (mod === 'three') return window.THREE;
    return {};
  };
  window.addEventListener('error', function(e) {
    if (e && e.message && e.message.indexOf('ResizeObserver') === -1) {
      window.parent.postMessage({ type: 'KINETIX_SANDBOX_WARN', message: String(e.message) }, '*');
    }
  });
</script>
<style id="kinetix-editor-overlay-styles">
  [data-kinetix-hovered="true"] {
    outline: 1.5px dashed rgba(240, 100, 48, 0.78) !important;
    outline-offset: 3px !important;
  }
  [data-kinetix-selected="true"] {
    outline: 2px solid #F06430 !important;
    outline-offset: 4px !important;
  }
</style>
`

  const bridgeScript = `
<script id="kinetix-canvas-runtime">
${buildStandaloneRuntimeScript('{}')}
</script>
<script id="kinetix-canvas-bridge">
(function() {
  var selectedEl = null;
  var hoveredEl = null;
  var inspectEnabled = true;
  var dragMode = false;
  var isDragging = false;
  var dragStart = { x: 0, y: 0 };

  function cssEscapeIdent(str) {
    if (window.CSS && CSS.escape) return CSS.escape(str);
    return String(str).replace(/([^a-zA-Z0-9_-])/g, '\\\\$1');
  }

  function getStableSelector(el) {
    if (!el || el === document.body || el === document.documentElement) return 'body';
    if (el.getAttribute('data-em-id')) {
      return '[data-em-id="' + el.getAttribute('data-em-id') + '"]';
    }
    if (el.id) {
      return '#' + cssEscapeIdent(el.id);
    }
    // Build concise unique path
    var path = [];
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body && path.length < 4) {
      var seg = cur.tagName.toLowerCase();
      if (cur.getAttribute('data-em-id')) {
        path.unshift('[data-em-id="' + cur.getAttribute('data-em-id') + '"]');
        break;
      }
      if (cur.id) {
        path.unshift('#' + cssEscapeIdent(cur.id));
        break;
      }
      var parent = cur.parentElement;
      if (parent) {
        var sameTag = Array.from(parent.children).filter(function(c) { return c.tagName === cur.tagName; });
        if (sameTag.length > 1) {
          var idx = sameTag.indexOf(cur) + 1;
          seg += ':nth-of-type(' + idx + ')';
        } else if (cur.classList && cur.classList.length > 0) {
          var cleanCls = Array.from(cur.classList).find(function(c) { return c && c.indexOf('lenis') === -1; });
          if (cleanCls) seg += '.' + cssEscapeIdent(cleanCls);
        }
      }
      path.unshift(seg);
      cur = parent;
    }
    var candidate = path.join(' > ') || el.tagName.toLowerCase();
    try {
      if (document.querySelectorAll(candidate).length === 1) return candidate;
    } catch (e) {}
    return candidate;
  }

  function parseMs(val, fallback) {
    if (!val) return fallback;
    var s = String(val).split(',')[0].trim();
    if (s.endsWith('ms')) return parseFloat(s) || fallback;
    if (s.endsWith('s')) return (parseFloat(s) * 1000) || fallback;
    var n = parseFloat(s);
    return isNaN(n) ? fallback : n;
  }

  function parseTransformValues(transformStr) {
    var res = { tx: 0, ty: 0, tz: 0, scale: 1, rot: 0, rx: 0, ry: 0, rz: 0, has3D: false };
    if (!transformStr || transformStr === 'none') return res;
    if (transformStr.indexOf('matrix3d') === 0) {
      var nums = transformStr.slice(9, -1).split(',').map(parseFloat);
      if (nums.length === 16) {
        res.tx = Math.round(nums[12] || 0);
        res.ty = Math.round(nums[13] || 0);
        res.tz = Math.round(nums[14] || 0);
        res.scale = Number(Math.hypot(nums[0], nums[1], nums[2]).toFixed(2)) || 1;
        res.rx = Math.round(Math.atan2(nums[6], nums[10]) * (180 / Math.PI)) || 0;
        res.ry = Math.round(Math.atan2(-nums[2], Math.hypot(nums[6], nums[10])) * (180 / Math.PI)) || 0;
        res.rz = Math.round(Math.atan2(nums[1], nums[0]) * (180 / Math.PI)) || 0;
        res.has3D = Math.abs(res.tz) > 0 || Math.abs(res.rx) > 0 || Math.abs(res.ry) > 0;
      }
      return res;
    }
    if (transformStr.indexOf('matrix(') === 0) {
      var m = transformStr.slice(7, -1).split(',').map(parseFloat);
      if (m.length === 6) {
        res.tx = Math.round(m[4] || 0);
        res.ty = Math.round(m[5] || 0);
        res.scale = Number(Math.hypot(m[0], m[1]).toFixed(2)) || 1;
        res.rot = Math.round(Math.atan2(m[1], m[0]) * (180 / Math.PI)) || 0;
      }
      return res;
    }
    var tym = transformStr.match(/translateY\\(([-\\d.]+)(px|%|em|rem)?\\)/i);
    if (tym) {
      var v = parseFloat(tym[1]) || 0;
      res.ty = tym[2] === 'em' ? Math.round(v * 36) : Math.round(v);
    }
    var txm = transformStr.match(/translateX\\(([-\\d.]+)(px|%|em|rem)?\\)/i);
    if (txm) res.tx = Math.round(parseFloat(txm[1]) || 0);
    var scm = transformStr.match(/scale\\(([-\\d.]+)\\)/i);
    if (scm) res.scale = parseFloat(scm[1]) || 1;
    var rxm = transformStr.match(/rotateX\\(([-\\d.]+)deg\\)/i);
    if (rxm) { res.rx = parseFloat(rxm[1]) || 0; res.has3D = true; }
    var rym = transformStr.match(/rotateY\\(([-\\d.]+)deg\\)/i);
    if (rym) { res.ry = parseFloat(rym[1]) || 0; res.has3D = true; }
    return res;
  }

  function findKeyframeRule(animName) {
    if (!animName || animName === 'none') return null;
    try {
      for (var i = 0; i < document.styleSheets.length; i++) {
        var rules;
        try { rules = document.styleSheets[i].cssRules; } catch (e) { continue; }
        if (!rules) continue;
        for (var j = 0; j < rules.length; j++) {
          var r = rules[j];
          if ((r.type === CSSRule.KEYFRAMES_RULE || r.type === 7) && r.name === animName) {
            return r;
          }
        }
      }
    } catch (e) {}
    return null;
  }

  function detectCategory(el, rect) {
    var tag = el.tagName.toLowerCase();
    var cls = (typeof el.className === 'string' ? el.className : '').toLowerCase();
    var id = (el.id || '').toLowerCase();
    var comb = tag + ' ' + cls + ' ' + id;

    if (tag === 'canvas' || comb.indexOf('totem') !== -1 || comb.indexOf('3d') !== -1 || comb.indexOf('stage') !== -1) {
      return { category: 'stage-3d', label: '3D Stage & Canvas' };
    }
    if (tag === 'img' || tag === 'video' || tag === 'svg' || tag === 'picture' || comb.indexOf('video') !== -1 || comb.indexOf('image') !== -1 || comb.indexOf('visual') !== -1) {
      return { category: 'image', label: 'Image & Media' };
    }
    if (tag === 'button' || (tag === 'a' && (comb.indexOf('btn') !== -1 || comb.indexOf('cta') !== -1)) || comb.indexOf('button') !== -1) {
      return { category: 'button', label: 'Button & CTA' };
    }
    if (['h1','h2','h3','h4','h5','h6','p','blockquote'].indexOf(tag) !== -1 || comb.indexOf('head') !== -1 || comb.indexOf('word') !== -1 || comb.indexOf('title') !== -1 || comb.indexOf('quote') !== -1) {
      return { category: 'heading', label: 'Heading & Typography' };
    }
    if (comb.indexOf('crest') !== -1 || comb.indexOf('badge') !== -1 || comb.indexOf('pill') !== -1 || comb.indexOf('digit') !== -1 || (rect.width < 96 && rect.height < 96)) {
      return { category: 'badge', label: 'Badge & Crest' };
    }
    if (comb.indexOf('card') !== -1 || comb.indexOf('collage') !== -1 || comb.indexOf('tile') !== -1) {
      return { category: 'card', label: 'Card & Surface' };
    }
    if (tag === 'li' || comb.indexOf('row') !== -1 || comb.indexOf('marquee') !== -1) {
      return { category: 'list-item', label: 'List Row & Ticker' };
    }
    if (['section','header','main'].indexOf(tag) !== -1 || rect.width > 760) {
      return { category: 'section', label: 'Section & Hero' };
    }
    return { category: 'card', label: 'Card & Surface' };
  }

  function hasDirectMotionSignal(el) {
    if (!el || el.nodeType !== 1) return false;
    var cs = window.getComputedStyle(el);
    if (cs.animationName && cs.animationName !== 'none') return true;
    if (cs.transitionProperty && cs.transitionProperty !== 'all' && cs.transitionDuration !== '0s') return true;
    if (cs.transform && cs.transform !== 'none') return true;
    if (el.getAnimations && el.getAnimations().length > 0) return true;
    if (el.hasAttribute('data-interactive-collage-item') || el.hasAttribute('data-em-id')) return true;
    if (window.gsap && window.gsap.getTweensOf && window.gsap.getTweensOf(el).length > 0) return true;
    return false;
  }

  function resolveBestAnimatedTarget(rawEl) {
    var cur = rawEl;
    if (hasDirectMotionSignal(cur)) return cur;
    if (cur.parentElement && cur.parentElement !== document.body && hasDirectMotionSignal(cur.parentElement)) {
      return cur.parentElement;
    }
    return rawEl;
  }

  function inspectElement(el) {
    var rect = el.getBoundingClientRect();
    var cs = window.getComputedStyle(el);
    var cat = detectCategory(el, rect);
    var detected = [];

    // Default inferred spec
    var spec = {
      name: (el.tagName.toLowerCase()) + ' Motion',
      engine: 'css-transition',
      trigger: 'load',
      duration: 800,
      delay: 0,
      stagger: 60,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      easingLabel: 'Expo Out (Awwwards)',
      iterations: 1,
      direction: 'normal',
      playbackRate: 1,
      scrollStart: 86,
      scrollEnd: 22,
      scrollScrub: false,
      magneticPull: 0,
      clickMode: 'replay',
      translateXFrom: 0,
      translateXTo: 0,
      translateYFrom: 28,
      translateYTo: 0,
      scaleFrom: 1,
      scaleTo: 1,
      rotateFrom: 0,
      rotateTo: 0,
      skewXFrom: 0,
      skewXTo: 0,
      opacityFrom: 0,
      opacityTo: 1,
      blurFrom: 0,
      blurTo: 0,
      clipReveal: 'none',
      enabled3D: cat.category === 'stage-3d',
      perspective: parseFloat(cs.perspective) || 950,
      rotateXFrom: 0,
      rotateXTo: 0,
      rotateYFrom: 0,
      rotateYTo: 0,
      rotateZFrom: 0,
      rotateZTo: 0,
      translateZFrom: 0,
      translateZTo: 0,
      transformOrigin: 'center center',
      preserve3D: true,
      backfaceHidden: false,
      interactiveTilt3D: false,
      glareIntensity: 0,
      canvasOffsetX: 0,
      canvasOffsetY: 0
    };

    var curTf = parseTransformValues(cs.transform);
    if (curTf.has3D) {
      spec.enabled3D = true;
      spec.rotateXTo = curTf.rx;
      spec.rotateYTo = curTf.ry;
      spec.translateZTo = curTf.tz;
    }

    // 1. Check CSS @keyframes
    var animName = (cs.animationName || '').split(',')[0].trim();
    if (animName && animName !== 'none') {
      var dur = parseMs(cs.animationDuration, 850);
      var del = parseMs(cs.animationDelay, 0);
      var ease = (cs.animationTimingFunction || 'cubic-bezier(0.22, 1, 0.36, 1)').split('),')[0];
      if (ease.indexOf('cubic-bezier') !== -1 && ease.indexOf(')') === -1) ease += ')';

      spec.name = animName;
      spec.engine = 'css-keyframes';
      spec.duration = Math.round(dur);
      spec.delay = Math.round(del);
      spec.easing = ease;
      spec.originalKeyframeName = animName;
      if (cs.animationIterationCount === 'infinite') {
        spec.iterations = 'infinite';
        spec.trigger = 'loop';
      }

      var kfRule = findKeyframeRule(animName);
      if (kfRule && kfRule.cssRules && kfRule.cssRules.length >= 2) {
        var firstKf = kfRule.cssRules[0];
        var lastKf = kfRule.cssRules[kfRule.cssRules.length - 1];
        if (firstKf && firstKf.style) {
          var tf0 = parseTransformValues(firstKf.style.transform);
          spec.translateXFrom = tf0.tx;
          spec.translateYFrom = tf0.ty;
          spec.scaleFrom = tf0.scale;
          spec.rotateFrom = tf0.rot;
          if (firstKf.style.opacity !== '') spec.opacityFrom = parseFloat(firstKf.style.opacity);
        }
        if (lastKf && lastKf.style) {
          var tf1 = parseTransformValues(lastKf.style.transform);
          spec.translateXTo = tf1.tx;
          spec.translateYTo = tf1.ty;
          spec.scaleTo = tf1.scale;
          spec.rotateTo = tf1.rot;
          if (lastKf.style.opacity !== '') spec.opacityTo = parseFloat(lastKf.style.opacity);
        }
      }

      detected.push({
        id: 'kf-' + animName,
        name: '@keyframes ' + animName,
        engine: 'css-keyframes',
        trigger: spec.trigger,
        duration: spec.duration,
        delay: spec.delay,
        easing: spec.easing,
        summary: spec.duration + 'ms · ' + (spec.translateYFrom !== 0 ? 'Y ' + spec.translateYFrom + 'px → ' + spec.translateYTo + 'px' : 'Keyframe Motion')
      });
    }

    // 2. Check Web Animations API (getAnimations)
    if (el.getAnimations) {
      var waapis = el.getAnimations();
      waapis.forEach(function(anim, idx) {
        if (anim.animationName && anim.animationName === animName) return;
        var timing = anim.effect && anim.effect.getTiming ? anim.effect.getTiming() : {};
        var wDur = typeof timing.duration === 'number' ? Math.round(timing.duration) : 700;
        var wDel = typeof timing.delay === 'number' ? Math.round(timing.delay) : 0;
        var wEase = timing.easing || 'ease-out';
        if (detected.length === 0) {
          spec.engine = 'framer-waapi';
          spec.duration = wDur;
          spec.delay = wDel;
          spec.easing = wEase;
          spec.name = 'WAAPI Motion #' + (idx + 1);
        }
        detected.push({
          id: 'waapi-' + idx,
          name: anim.id || ('WAAPI Keyframe #' + (idx + 1)),
          engine: 'framer-waapi',
          trigger: timing.iterations === Infinity ? 'loop' : 'load',
          duration: wDur,
          delay: wDel,
          easing: wEase,
          summary: wDur + 'ms · Web Animations API'
        });
      });
    }

    // 3. Check GSAP Tweens if GSAP is active
    if (window.gsap && typeof window.gsap.getTweensOf === 'function') {
      try {
        var tweens = window.gsap.getTweensOf(el);
        tweens.forEach(function(tw, idx) {
          var gDur = Math.round((tw.duration ? tw.duration() : 0.8) * 1000);
          var gDel = Math.round((tw.delay ? tw.delay() : 0) * 1000);
          var hasST = !!(tw.vars && tw.vars.scrollTrigger);
          spec.engine = 'gsap';
          spec.duration = gDur || 800;
          spec.delay = gDel;
          spec.trigger = hasST ? 'scroll' : 'load';
          spec.scrollScrub = hasST && !!(tw.vars.scrollTrigger.scrub);
          spec.name = hasST ? 'GSAP ScrollTrigger' : 'GSAP Tween';
          detected.push({
            id: 'gsap-' + idx,
            name: spec.name,
            engine: 'gsap',
            trigger: spec.trigger,
            duration: spec.duration,
            delay: spec.delay,
            easing: (tw.vars && tw.vars.ease) ? String(tw.vars.ease) : 'power3.out',
            summary: spec.duration + 'ms · ' + (hasST ? 'ScrollTrigger Scrub' : 'GSAP Timeline')
          });
        });
      } catch (e) {}
    }

    // 4. Check CSS Transitions & Interactive Hover/Scroll Attributes
    var trDur = parseMs(cs.transitionDuration, 0);
    if (trDur > 0 && cs.transitionProperty !== 'none') {
      var isHoverish = el.matches('a, button, .services-card, [data-interactive-collage-item], [class*="card"], [class*="row"]');
      if (detected.length === 0) {
        spec.engine = 'css-transition';
        spec.duration = Math.round(trDur);
        spec.trigger = isHoverish ? 'hover' : 'scroll';
        if (isHoverish) {
          spec.translateYFrom = 0;
          spec.translateYTo = -8;
          spec.scaleFrom = 1;
          spec.scaleTo = 1.04;
          spec.opacityFrom = 1;
          spec.opacityTo = 1;
        }
      }
      detected.push({
        id: 'tr-0',
        name: 'CSS Transition (' + cs.transitionProperty.split(',')[0].trim() + ')',
        engine: 'css-transition',
        trigger: isHoverish ? 'hover' : 'scroll',
        duration: Math.round(trDur),
        delay: Math.round(parseMs(cs.transitionDelay, 0)),
        easing: cs.transitionTimingFunction.split('),')[0] + (cs.transitionTimingFunction.indexOf('cubic-bezier') !== -1 ? ')' : ''),
        summary: Math.round(trDur) + 'ms · ' + (isHoverish ? 'Interactive Hover' : 'State Transition')
      });
    }

    // 5. Check collage / spring / scroll containers
    if (el.closest('[data-interactive-collage-item]') || el.hasAttribute('data-interactive-collage-item')) {
      spec.engine = 'gsap';
      spec.trigger = 'hover';
      spec.enabled3D = true;
      spec.interactiveTilt3D = true;
      spec.scaleFrom = 1;
      spec.scaleTo = 1.06;
      spec.translateYFrom = 0;
      spec.translateYTo = -10;
      spec.opacityFrom = 1;
      spec.opacityTo = 1;
      spec.magneticPull = 0.35;
      if (!detected.some(function(d) { return d.engine === 'gsap'; })) {
        detected.push({
          id: 'spring-collage',
          name: 'GSAP Spring Proximity & Tilt',
          engine: 'gsap',
          trigger: 'hover',
          duration: 650,
          delay: 0,
          easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          summary: 'Spring Stiffness 60 · Hover Repulsion & Tilt'
        });
      }
    } else if (el.closest('.scroll-track, .em-scroll-stage, #main-content')) {
      if (detected.length === 0) {
        spec.trigger = 'scroll';
        spec.scrollScrub = true;
        spec.engine = 'scroll-scrub';
        spec.translateYFrom = 48;
        spec.translateYTo = 0;
        spec.opacityFrom = 0.15;
        spec.opacityTo = 1;
        detected.push({
          id: 'scroll-stage',
          name: 'Scroll-Scrubbed Motion Stage',
          engine: 'scroll-scrub',
          trigger: 'scroll',
          duration: 900,
          delay: 0,
          easing: 'linear',
          summary: 'Continuous Viewport Scroll Progress (0% → 100%)'
        });
      }
    }

    var textPreview = (el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 56);
    if (!textPreview) {
      textPreview = el.getAttribute('alt') || el.getAttribute('aria-label') || ('<' + el.tagName.toLowerCase() + '> element');
    }

    return {
      selector: getStableSelector(el),
      tagName: el.tagName.toLowerCase(),
      id: el.id || '',
      classNames: Array.from(el.classList || []).filter(function(c) { return c.indexOf('kinetix') === -1; }).slice(0, 5),
      textPreview: textPreview,
      category: cat.category,
      categoryLabel: cat.label,
      rect: {
        x: Math.round(rect.left),
        y: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      },
      detectedAnimations: detected,
      inferredSpec: spec,
      computedStyles: {
        transform: cs.transform || 'none',
        transition: cs.transition || 'none',
        animationName: animName || 'none',
        animationDuration: cs.animationDuration || '0s',
        animationTimingFunction: cs.animationTimingFunction || 'ease',
        animationDelay: cs.animationDelay || '0s',
        perspective: cs.perspective || 'none',
        opacity: cs.opacity || '1',
        color: cs.color || '',
        backgroundColor: cs.backgroundColor || ''
      }
    };
  }

  // Hover highlight
  document.addEventListener('mousemove', function(e) {
    if (!inspectEnabled) return;
    if (isDragging && selectedEl) {
      var dx = Math.round(e.clientX - dragStart.x);
      var dy = Math.round(e.clientY - dragStart.y);
      window.parent.postMessage({
        type: 'KINETIX_CANVAS_DRAG_DELTA',
        dx: dx,
        dy: dy
      }, '*');
      dragStart = { x: e.clientX, y: e.clientY };
      return;
    }
    var target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || target === document.body || target === document.documentElement) {
      if (hoveredEl) {
        hoveredEl.removeAttribute('data-kinetix-hovered');
        hoveredEl = null;
      }
      return;
    }
    var resolved = resolveBestAnimatedTarget(target);
    if (resolved !== hoveredEl) {
      if (hoveredEl) hoveredEl.removeAttribute('data-kinetix-hovered');
      hoveredEl = resolved;
      if (hoveredEl !== selectedEl) {
        hoveredEl.setAttribute('data-kinetix-hovered', 'true');
      }
      var r = hoveredEl.getBoundingClientRect();
      var cat = detectCategory(hoveredEl, r);
      window.parent.postMessage({
        type: 'KINETIX_ELEMENT_HOVER',
        tagName: hoveredEl.tagName.toLowerCase(),
        selector: getStableSelector(hoveredEl),
        categoryLabel: cat.label,
        rect: { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) }
      }, '*');
    }
  }, true);

  document.addEventListener('mousedown', function(e) {
    if (!inspectEnabled || !dragMode || !selectedEl) return;
    var target = document.elementFromPoint(e.clientX, e.clientY);
    if (target && (target === selectedEl || selectedEl.contains(target))) {
      isDragging = true;
      dragStart = { x: e.clientX, y: e.clientY };
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  window.addEventListener('mouseup', function() {
    isDragging = false;
  }, true);

  // Click to select element & send full animation telemetry
  document.addEventListener('click', function(e) {
    if (!inspectEnabled) return;
    e.preventDefault();
    e.stopPropagation();

    var rawTarget = e.target;
    if (!rawTarget || rawTarget === document.documentElement) return;
    var resolved = e.altKey ? rawTarget : resolveBestAnimatedTarget(rawTarget);

    if (selectedEl) selectedEl.removeAttribute('data-kinetix-selected');
    if (hoveredEl) hoveredEl.removeAttribute('data-kinetix-hovered');
    selectedEl = resolved;
    selectedEl.setAttribute('data-kinetix-selected', 'true');

    var info = inspectElement(selectedEl);
    window.parent.postMessage({
      type: 'KINETIX_ELEMENT_SELECTED',
      payload: info
    }, '*');
  }, true);

  // Scan top animated elements on initial load so user can also pick from Element Layers bar
  function broadcastAnimatedOutlineList() {
    var nodes = Array.from(document.querySelectorAll('[data-em-id], h1, h2, h3, .services-card, [data-interactive-collage-item], canvas, img, button, section'));
    var seen = {};
    var items = [];
    for (var i = 0; i < nodes.length && items.length < 18; i++) {
      var n = nodes[i];
      var r = n.getBoundingClientRect();
      if (r.width < 16 || r.height < 16) continue;
      var sel = getStableSelector(n);
      if (seen[sel]) continue;
      seen[sel] = true;
      var cat = detectCategory(n, r);
      var txt = (n.innerText || n.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 32);
      items.push({
        selector: sel,
        tagName: n.tagName.toLowerCase(),
        category: cat.category,
        categoryLabel: cat.label,
        label: txt || sel,
        hasMotion: hasDirectMotionSignal(n)
      });
    }
    window.parent.postMessage({
      type: 'KINETIX_SCENE_OUTLINE',
      items: items
    }, '*');
  }

  // Parent editor commands
  window.addEventListener('message', function(event) {
    var msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'KINETIX_SET_INSPECT_MODE') {
      inspectEnabled = !!msg.enabled;
      if (!inspectEnabled) {
        if (hoveredEl) hoveredEl.removeAttribute('data-kinetix-hovered');
        if (selectedEl) selectedEl.removeAttribute('data-kinetix-selected');
      } else if (selectedEl) {
        selectedEl.setAttribute('data-kinetix-selected', 'true');
      }
    } else if (msg.type === 'KINETIX_SET_DRAG_MODE') {
      dragMode = !!msg.enabled;
    } else if (msg.type === 'KINETIX_SELECT_BY_SELECTOR') {
      try {
        var el = document.querySelector(msg.selector);
        if (el) {
          if (selectedEl) selectedEl.removeAttribute('data-kinetix-selected');
          selectedEl = el;
          selectedEl.setAttribute('data-kinetix-selected', 'true');
          selectedEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(function() {
            window.parent.postMessage({
              type: 'KINETIX_ELEMENT_SELECTED',
              payload: inspectElement(selectedEl)
            }, '*');
          }, 260);
        }
      } catch (e) {}
    } else if (msg.type === 'KINETIX_SYNC_MODS') {
      if (window.__KinetixRuntime) {
        window.__KinetixRuntime.applyAll(msg.modifications || {});
      }
    } else if (msg.type === 'KINETIX_SCRUB_PROGRESS') {
      if (window.__KinetixRuntime && msg.selector && msg.spec) {
        window.__KinetixRuntime.previewAtProgress(msg.selector, msg.spec, msg.progress);
      }
    } else if (msg.type === 'KINETIX_REPLAY_ELEMENT') {
      if (window.__KinetixRuntime && msg.selector && msg.spec) {
        window.__KinetixRuntime.replaySingle(msg.selector, msg.spec);
      }
    } else if (msg.type === 'KINETIX_SCROLL_SIMULATE') {
      var p = Math.max(0, Math.min(1, Number(msg.progress) || 0));
      var scrollRoot = document.getElementById('main-content') || document.scrollingElement || document.documentElement;
      var maxScroll = Math.max(0, scrollRoot.scrollHeight - window.innerHeight);
      if (scrollRoot === document.documentElement || scrollRoot === document.body) {
        window.scrollTo({ top: maxScroll * p, behavior: 'auto' });
      } else {
        scrollRoot.scrollTop = (scrollRoot.scrollHeight - scrollRoot.clientHeight) * p;
      }
      window.dispatchEvent(new Event('scroll'));
    } else if (msg.type === 'KINETIX_GLOBAL_PLAYBACK') {
      var anims = document.getAnimations ? document.getAnimations() : [];
      anims.forEach(function(a) {
        try {
          if (msg.paused) a.pause();
          else a.play();
          if (msg.rate) a.playbackRate = msg.rate;
        } catch (e) {}
      });
      if (window.gsap && window.gsap.globalTimeline) {
        try {
          if (msg.paused) window.gsap.globalTimeline.pause();
          else window.gsap.globalTimeline.play();
          if (msg.rate) window.gsap.globalTimeline.timeScale(msg.rate);
        } catch (e) {}
      }
    } else if (msg.type === 'KINETIX_UPDATE_CSS_VARS') {
      var vars = msg.vars || {};
      Object.keys(vars).forEach(function(k) {
        document.documentElement.style.setProperty(k, vars[k]);
      });
    }
  });

  window.addEventListener('load', function() {
    setTimeout(broadcastAnimatedOutlineList, 350);
    window.parent.postMessage({ type: 'KINETIX_SANDBOX_READY' }, '*');
  });
  setTimeout(broadcastAnimatedOutlineList, 600);
})();
</script>
`

  let doc = rawHtml
  if (/<head[^>]*>/i.test(doc)) {
    doc = doc.replace(/<head([^>]*)>/i, `<head$1>\n${sandboxEnvHead}`)
  } else {
    doc = sandboxEnvHead + doc
  }

  if (/<\/body>/i.test(doc)) {
    doc = doc.replace(/<\/body>/i, `${bridgeScript}\n</body>`)
  } else {
    doc = doc + bridgeScript
  }

  return doc
}
