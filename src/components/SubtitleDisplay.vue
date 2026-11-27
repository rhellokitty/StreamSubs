<script setup>
import { computed, ref, watch } from 'vue'
import {
  COLOR_THEMES,
  createDefaultStudioSettings,
  hexToRgba,
  resolveFontFamilyStack,
} from '../utils/studioConfig.js'

const props = defineProps({
  wordsArray: {
    type: Array,
    required: true,
    default: () => [],
  },
  settings: {
    type: Object,
    default: () => createDefaultStudioSettings(),
  },
  scaleFactor: {
    type: Number,
    default: 1,
  },
  isExiting: {
    type: Boolean,
    default: false,
  },
})

const mergedSettings = computed(() => ({
  ...createDefaultStudioSettings(),
  ...(props.settings || {}),
}))

// Tracks word updates so the active word still plays its entry spring when shifting at maxWords cap
const activePulseTick = ref(0)

watch(
  () => props.wordsArray.join(' '),
  (nextStr, prevStr) => {
    if (nextStr && nextStr !== prevStr) {
      activePulseTick.value = (activePulseTick.value + 1) % 2
    }
  },
)

const containerClasses = computed(() => {
  const alignClass =
    mergedSettings.value.align === 'left'
      ? 'justify-start text-left'
      : mergedSettings.value.align === 'right'
        ? 'justify-end text-right'
        : 'justify-center text-center'

  const lineClass =
    mergedSettings.value.lineMode === 'single'
      ? 'flex-nowrap'
      : 'flex-wrap'

  return [alignClass, lineClass]
})

const containerStyle = computed(() => {
  const s = mergedSettings.value
  const effectiveSize = Math.round(s.fontSize * props.scaleFactor)

  return {
    fontFamily: resolveFontFamilyStack(s.fontFamily, s.customFont),
    fontSize: `${effectiveSize}px`,
    fontWeight: s.fontWeight,
  }
})

function isWordActive(index) {
  return (
    mergedSettings.value.highlightEnabled &&
    index === props.wordsArray.length - 1
  )
}

function getWordClasses(index) {
  const s = mergedSettings.value
  const active = isWordActive(index)
  const list = [
    'word-pill',
    `style-${s.styleId}`,
    active ? 'word-active-glow is-active' : 'word-base-pill',
  ]

  if (props.isExiting) {
    list.push('word-exiting')
  } else {
    list.push(`anim-${s.animationId}`)
    if (active && activePulseTick.value === 1) {
      list.push('anim-alt')
    }
  }

  if (s.uppercase) {
    list.push('uppercase')
  }
  if (s.styleId === 'sticker-tilt' && !active) {
    list.push(index % 2 === 0 ? 'sticker-even' : 'sticker-odd')
  }
  return list
}

function getWordStyle(index) {
  const s = mergedSettings.value
  const active = isWordActive(index)
  const boxBg = hexToRgba(s.boxColor, s.boxOpacity)
  const activeBg = hexToRgba(s.highlightColor, Math.max(s.boxOpacity, 94))
  const textAlpha = s.textOpacity / 100
  const baseTextColor = hexToRgba(s.textColor, s.textOpacity)
  const activeTextColor = hexToRgba(s.highlightTextColor, s.textOpacity)
  const glowStrong = hexToRgba(s.highlightColor, 88)
  const glowMid = hexToRgba(s.highlightColor, 52)
  const glowSoft = hexToRgba(s.highlightColor, 26)
  const matchedTheme = COLOR_THEMES.find((t) => t.id === s.colorTheme)

  const style = {
    '--word-idx': index,
    '--base-box-bg': boxBg,
    '--active-box-bg': activeBg,
    '--base-text-color': baseTextColor,
    '--active-text-color': activeTextColor,
    '--highlight-color': s.highlightColor,
    '--glow-strong': glowStrong,
    '--glow-mid': glowMid,
    '--glow-soft': glowSoft,
    '--text-alpha': textAlpha,
  }

  if (active && matchedTheme?.highlightGradient) {
    style.backgroundImage = matchedTheme.highlightGradient
  }

  if (s.hollowText) {
    style.color = 'transparent'
    const strokeClr = active ? activeTextColor : baseTextColor
    style.WebkitTextStroke = `${Math.max(1.5, Math.round(s.fontSize * 0.045))}px ${strokeClr}`
    style.paintOrder = 'stroke fill'
  } else if (s.strokeEnabled) {
    style.WebkitTextStroke = `${Math.max(2, Math.round(s.fontSize * 0.055))}px rgba(0, 0, 0, ${0.9 * textAlpha})`
    style.paintOrder = 'stroke fill'
  }

  return style
}
</script>

<template>
  <div
    class="pointer-events-none select-none w-full max-w-5xl mx-auto px-6 sm:px-10 py-5 sm:py-7 flex items-center gap-x-2.5 gap-y-3 sm:gap-x-3.5 sm:gap-y-3.5 overflow-visible"
    :class="containerClasses"
    :style="containerStyle"
    aria-live="polite"
    aria-label="Realtime subtitle"
  >
    <span
      v-for="(word, index) in wordsArray"
      :key="index"
      :class="getWordClasses(index)"
      :style="getWordStyle(index)"
    >
      {{ word }}
    </span>
  </div>
</template>

<style scoped>
.word-pill {
  --target-scale: 1;
  --target-rotate: 0deg;
  --target-y: 0px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1.08;
  letter-spacing: -0.02em;
  padding: 0.24em 0.56em;
  white-space: nowrap;
  transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  transform-origin: center center;
  transition:
    transform 340ms cubic-bezier(0.22, 1.35, 0.36, 1),
    background-color 210ms cubic-bezier(0.22, 1, 0.36, 1),
    color 170ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 210ms cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 250ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 220ms ease;
  will-change: transform, opacity, box-shadow;
}

.word-base-pill {
  --target-scale: 1;
  --target-rotate: 0deg;
  --target-y: 0px;
  color: var(--base-text-color, #ffffff);
  background-color: var(--base-box-bg, rgba(20, 23, 30, 0.92));
  border: 2px solid rgba(255, 255, 255, 0.36);
  box-shadow:
    0 4px 0 rgba(0, 0, 0, 0.55),
    0 8px 18px rgba(0, 0, 0, 0.42),
    inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.word-active-glow {
  --target-scale: 1.06;
  --target-rotate: 0deg;
  --target-y: -2px;
  position: relative;
  z-index: 10;
  color: var(--active-text-color, #050a05);
  background-color: var(--active-box-bg, #c8ff00);
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.26) 0%,
    rgba(255, 255, 255, 0) 58%
  );
  border: 2px solid rgba(255, 255, 255, 0.92);
  box-shadow:
    0 5px 0 rgba(12, 22, 0, 0.92),
    0 0 16px var(--glow-strong, rgba(200, 255, 0, 0.88)),
    0 0 34px var(--glow-mid, rgba(200, 255, 0, 0.52)),
    0 0 58px var(--glow-soft, rgba(200, 255, 0, 0.26)),
    0 10px 22px rgba(0, 0, 0, 0.45);
}

/* Smooth staggered phrase exit */
.word-exiting {
  animation: wordExitOut 250ms cubic-bezier(0.36, 0, 0.2, 1) forwards !important;
  animation-delay: calc(var(--word-idx, 0) * 14ms) !important;
}

@keyframes wordExitOut {
  0% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
    filter: blur(0);
  }
  100% {
    opacity: 0;
    transform: translate3d(0, 10px, 0) scale(0.82) rotate(var(--target-rotate));
    filter: blur(3px);
  }
}

/* 10 Visual Styles */
.style-sticker-tilt {
  border-radius: 11px;
}
.style-sticker-tilt.sticker-even {
  --target-rotate: -0.75deg;
}
.style-sticker-tilt.sticker-odd {
  --target-rotate: 0.75deg;
}
.style-sticker-tilt.word-active-glow {
  border-radius: 11px;
  --target-scale: 1.07;
  --target-rotate: -1.8deg;
  --target-y: -3px;
}

.style-dark-pill {
  border-radius: 9999px;
}

.style-neon-box {
  border-radius: 9px;
}
.style-neon-box.word-base-pill {
  border: 1.5px solid var(--glow-soft, rgba(57, 255, 20, 0.35));
}
.style-neon-box.word-active-glow {
  border: 2px solid #ffffff;
}

.style-glass-pill {
  border-radius: 9999px;
  backdrop-filter: blur(12px);
}
.style-glass-pill.word-base-pill {
  background-color: rgba(255, 255, 255, 0.14);
  border: 1.5px solid rgba(255, 255, 255, 0.35);
}

.style-clean-text.word-base-pill {
  background-color: transparent;
  background-image: none;
  border-color: transparent;
  box-shadow: none;
  padding-inline: 0.18em;
  text-shadow: 0 4px 16px rgba(0, 0, 0, 0.88);
}
.style-clean-text.word-active-glow {
  background-color: transparent;
  background-image: none;
  border-color: transparent;
  box-shadow: none;
  padding-inline: 0.18em;
  color: var(--highlight-color, #39ff14);
  text-shadow:
    0 0 14px var(--glow-strong, rgba(57, 255, 20, 0.85)),
    0 4px 16px rgba(0, 0, 0, 0.88);
}

.style-stroke-heavy.word-base-pill,
.style-stroke-heavy.word-active-glow {
  background-color: transparent;
  background-image: none;
  border-color: transparent;
  box-shadow: none;
  padding-inline: 0.2em;
  -webkit-text-stroke: 3px rgba(0, 0, 0, 0.95);
  paint-order: stroke fill;
  text-shadow: 0 5px 0 rgba(0, 0, 0, 0.85);
}
.style-stroke-heavy.word-active-glow {
  color: var(--highlight-color, #39ff14);
  --target-scale: 1.1;
}

.style-brutalist {
  border-radius: 5px;
  border: 2px solid #000000 !important;
  box-shadow: 4px 4px 0 #000000 !important;
}
.style-brutalist.word-active-glow {
  box-shadow:
    5px 5px 0 #000000,
    0 0 24px var(--glow-mid, rgba(57, 255, 20, 0.55)) !important;
}

.style-underline-bar {
  border-radius: 8px;
}
.style-underline-bar.word-base-pill {
  border: none;
  border-bottom: 3px solid rgba(255, 255, 255, 0.2);
}
.style-underline-bar.word-active-glow {
  background-color: var(--base-box-bg, rgba(10, 10, 14, 0.9));
  background-image: none;
  color: var(--highlight-color, #39ff14);
  border: none;
  border-bottom: 4px solid var(--highlight-color, #39ff14);
  box-shadow: 0 8px 22px -4px var(--glow-mid, rgba(57, 255, 20, 0.65));
}

.style-gradient-chip {
  border-radius: 14px;
}
.style-gradient-chip.word-base-pill {
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.14), rgba(0, 0, 0, 0.35));
}

.style-minimal-badge {
  border-radius: 7px;
  padding: 0.16em 0.42em;
}

/* 12 Kinetic Animations (unified with --target-scale / --target-rotate / --target-y for zero end-snap) */
.anim-pop {
  animation: animPopA 320ms cubic-bezier(0.22, 1.32, 0.36, 1) backwards;
}
.anim-pop.anim-alt {
  animation-name: animPopB;
}

.anim-slide-up {
  animation: animSlideUpA 280ms cubic-bezier(0.16, 1, 0.3, 1) backwards;
}
.anim-slide-up.anim-alt {
  animation-name: animSlideUpB;
}

.anim-slide-down {
  animation: animSlideDownA 280ms cubic-bezier(0.16, 1, 0.3, 1) backwards;
}
.anim-slide-down.anim-alt {
  animation-name: animSlideDownB;
}

.anim-zoom-impact {
  animation: animZoomImpactA 300ms cubic-bezier(0.2, 0.9, 0.3, 1.25) backwards;
}
.anim-zoom-impact.anim-alt {
  animation-name: animZoomImpactB;
}

.anim-elastic {
  animation: animElasticA 380ms cubic-bezier(0.34, 1.56, 0.64, 1) backwards;
}
.anim-elastic.anim-alt {
  animation-name: animElasticB;
}

.anim-flip-x {
  animation: animFlipXA 320ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
.anim-flip-x.anim-alt {
  animation-name: animFlipXB;
}

.anim-tilt-pop {
  animation: animTiltPopA 320ms cubic-bezier(0.22, 1.3, 0.36, 1) backwards;
}
.anim-tilt-pop.anim-alt {
  animation-name: animTiltPopB;
}

.anim-fade-blur {
  animation: animFadeBlurA 260ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
.anim-fade-blur.anim-alt {
  animation-name: animFadeBlurB;
}

.anim-glitch-snap {
  animation: animGlitchSnapA 220ms steps(3, end) backwards;
}
.anim-glitch-snap.anim-alt {
  animation-name: animGlitchSnapB;
}

.anim-wave-rise {
  animation: animWaveRiseA 320ms cubic-bezier(0.22, 1.25, 0.36, 1) backwards;
}
.anim-wave-rise.anim-alt {
  animation-name: animWaveRiseB;
}

.anim-stomp {
  animation: animStompA 290ms cubic-bezier(0.18, 0.89, 0.32, 1.28) backwards;
}
.anim-stomp.anim-alt {
  animation-name: animStompB;
}

.anim-none {
  animation: none;
}

@keyframes animPopA {
  0% {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.64) rotate(calc(var(--target-rotate) * 1.8));
  }
  58% {
    opacity: 1;
    transform: translate3d(0, calc(var(--target-y) - 3px), 0) scale(calc(var(--target-scale) * 1.06)) rotate(calc(var(--target-rotate) * 1.1));
  }
  82% {
    opacity: 1;
    transform: translate3d(0, calc(var(--target-y) + 1px), 0) scale(calc(var(--target-scale) * 0.98)) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animPopB {
  0% {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.64) rotate(calc(var(--target-rotate) * 1.8));
  }
  58% {
    opacity: 1;
    transform: translate3d(0, calc(var(--target-y) - 3px), 0) scale(calc(var(--target-scale) * 1.06)) rotate(calc(var(--target-rotate) * 1.1));
  }
  82% {
    opacity: 1;
    transform: translate3d(0, calc(var(--target-y) + 1px), 0) scale(calc(var(--target-scale) * 0.98)) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animSlideUpA {
  0% {
    opacity: 0;
    transform: translate3d(0, 20px, 0) scale(0.92) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animSlideUpB {
  0% {
    opacity: 0;
    transform: translate3d(0, 20px, 0) scale(0.92) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animSlideDownA {
  0% {
    opacity: 0;
    transform: translate3d(0, -20px, 0) scale(0.92) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animSlideDownB {
  0% {
    opacity: 0;
    transform: translate3d(0, -20px, 0) scale(0.92) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animZoomImpactA {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) scale(1.42) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animZoomImpactB {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) scale(1.42) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animElasticA {
  0% {
    opacity: 0;
    transform: translate3d(0, 8px, 0) scale(0.55, 1.25) rotate(var(--target-rotate));
  }
  55% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(calc(var(--target-scale) * 1.1), calc(var(--target-scale) * 0.92)) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animElasticB {
  0% {
    opacity: 0;
    transform: translate3d(0, 8px, 0) scale(0.55, 1.25) rotate(var(--target-rotate));
  }
  55% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(calc(var(--target-scale) * 1.1), calc(var(--target-scale) * 0.92)) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animFlipXA {
  0% {
    opacity: 0;
    transform: perspective(400px) rotateX(-75deg) scale(0.9);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animFlipXB {
  0% {
    opacity: 0;
    transform: perspective(400px) rotateX(-75deg) scale(0.9);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animTiltPopA {
  0% {
    opacity: 0;
    transform: translate3d(0, 10px, 0) scale(0.68) rotate(-9deg);
  }
  65% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(calc(var(--target-scale) * 1.05)) rotate(calc(var(--target-rotate) - 1deg));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animTiltPopB {
  0% {
    opacity: 0;
    transform: translate3d(0, 10px, 0) scale(0.68) rotate(-9deg);
  }
  65% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(calc(var(--target-scale) * 1.05)) rotate(calc(var(--target-rotate) - 1deg));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animFadeBlurA {
  0% {
    opacity: 0;
    filter: blur(8px);
    transform: translate3d(0, 6px, 0) scale(0.94) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    filter: blur(0);
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animFadeBlurB {
  0% {
    opacity: 0;
    filter: blur(8px);
    transform: translate3d(0, 6px, 0) scale(0.94) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    filter: blur(0);
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animGlitchSnapA {
  0% {
    opacity: 0;
    transform: translate3d(-6px, 0, 0) skewX(12deg) scale(var(--target-scale));
  }
  50% {
    opacity: 1;
    transform: translate3d(4px, var(--target-y), 0) skewX(-8deg) scale(var(--target-scale));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animGlitchSnapB {
  0% {
    opacity: 0;
    transform: translate3d(-6px, 0, 0) skewX(12deg) scale(var(--target-scale));
  }
  50% {
    opacity: 1;
    transform: translate3d(4px, var(--target-y), 0) skewX(-8deg) scale(var(--target-scale));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animWaveRiseA {
  0% {
    opacity: 0;
    transform: translate3d(0, 16px, 0) scale(0.88) rotate(4deg);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animWaveRiseB {
  0% {
    opacity: 0;
    transform: translate3d(0, 16px, 0) scale(0.88) rotate(4deg);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}

@keyframes animStompA {
  0% {
    opacity: 0;
    transform: translate3d(0, -22px, 0) scale(1.25) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
@keyframes animStompB {
  0% {
    opacity: 0;
    transform: translate3d(0, -22px, 0) scale(1.25) rotate(var(--target-rotate));
  }
  100% {
    opacity: 1;
    transform: translate3d(0, var(--target-y), 0) scale(var(--target-scale)) rotate(var(--target-rotate));
  }
}
</style>
