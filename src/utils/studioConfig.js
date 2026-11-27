import { BACKGROUND_MODES } from './dictionary.js'

export const STUDIO_STORAGE_KEY = 'streamsubs:studioSettings'
export const ROOM_ID_STORAGE_KEY = 'streamsubs:roomId'

export const FONT_OPTIONS = [
  { id: 'Rubik', label: 'Rubik — Geometric', stack: "'Rubik', system-ui, sans-serif" },
  { id: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans — Clean', stack: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { id: 'Montserrat', label: 'Montserrat — Streamer Bold', stack: "'Montserrat', system-ui, sans-serif" },
  { id: 'Poppins', label: 'Poppins — Rounded Modern', stack: "'Poppins', system-ui, sans-serif" },
  { id: 'Space Grotesk', label: 'Space Grotesk — Kinetic Tech', stack: "'Space Grotesk', system-ui, sans-serif" },
  { id: 'Inter', label: 'Inter — Crisp UI', stack: "'Inter', system-ui, sans-serif" },
  { id: 'Oswald', label: 'Oswald — Tall Condensed', stack: "'Oswald', system-ui, sans-serif" },
  { id: 'Anton', label: 'Anton — Heavy Impact', stack: "'Anton', system-ui, sans-serif" },
  { id: 'Bebas Neue', label: 'Bebas Neue — Poster Caps', stack: "'Bebas Neue', system-ui, sans-serif" },
  { id: 'Bangers', label: 'Bangers — Comic Pop', stack: "'Bangers', system-ui, sans-serif" },
  { id: 'Roboto Condensed', label: 'Roboto Condensed — Broadcast', stack: "'Roboto Condensed', system-ui, sans-serif" },
  { id: 'JetBrains Mono', label: 'JetBrains Mono — Dev Mono', stack: "'JetBrains Mono', monospace" },
]

export const ANIMATION_OPTIONS = [
  { id: 'pop', label: 'Pop & Bounce (Spring)' },
  { id: 'slide-up', label: 'Slide Up Crisp' },
  { id: 'slide-down', label: 'Slide Down Drop' },
  { id: 'zoom-impact', label: 'Zoom Impact Slam' },
  { id: 'elastic', label: 'Elastic Jelly' },
  { id: 'flip-x', label: '3D Flip Reveal' },
  { id: 'tilt-pop', label: 'Tilt & Pop Sticker' },
  { id: 'fade-blur', label: 'Smooth Blur In' },
  { id: 'glitch-snap', label: 'Cyber Glitch Snap' },
  { id: 'wave-rise', label: 'Wave Float Up' },
  { id: 'stomp', label: 'Heavy Stomp' },
  { id: 'none', label: 'Instant (No Animation)' },
]

export const STYLE_OPTIONS = [
  { id: 'sticker-tilt', label: 'Sticker Box Miring' },
  { id: 'dark-pill', label: 'Dark Pill (Classic)' },
  { id: 'neon-box', label: 'Neon Cyber Box' },
  { id: 'glass-pill', label: 'Frosted Glass Pill' },
  { id: 'clean-text', label: 'Clean Text + Shadow' },
  { id: 'stroke-heavy', label: 'Comic Outline Stroke' },
  { id: 'brutalist', label: 'Brutalist Hard Shadow' },
  { id: 'underline-bar', label: 'Active Bottom Bar' },
  { id: 'gradient-chip', label: 'Gradient Dark Chip' },
  { id: 'minimal-badge', label: 'Compact Square Tag' },
]

export const WORD_FLOW_OPTIONS = [
  { value: 4, label: 'Frasa Pendek (4 Kata)' },
  { value: 7, label: 'Frasa Sedang (7 Kata)' },
  { value: 10, label: 'Kalimat Ringkas (10 Kata)' },
  { value: 15, label: 'Standar Stream (15 Kata)' },
  { value: 20, label: 'Maksimal (20 Kata)' },
]

export const LANGUAGE_OPTIONS = [
  { code: 'id-ID', label: 'id-ID' },
  { code: 'en-US', label: 'en-US' },
  { code: 'ms-MY', label: 'ms-MY' },
  { code: 'jv-ID', label: 'jv-ID' },
]

export const COLOR_THEMES = [
  {
    id: 'cyber-lime',
    label: 'Cyber Lime',
    textColor: '#FFFFFF',
    highlightColor: '#C8FF00',
    highlightTextColor: '#0A0D04',
    boxColor: '#161920',
  },
  {
    id: 'neon-green',
    label: 'Neon Green (OBS)',
    textColor: '#FFFFFF',
    highlightColor: '#39FF14',
    highlightTextColor: '#050A05',
    boxColor: '#0A0A0E',
  },
  {
    id: 'tiktok-fire',
    label: 'TikTok Amber',
    textColor: '#FFFFFF',
    highlightColor: '#FF7A1A',
    highlightTextColor: '#FFFFFF',
    boxColor: '#18181D',
  },
  {
    id: 'cyber-cyan',
    label: 'Cyber Cyan',
    textColor: '#FFFFFF',
    highlightColor: '#00F0FF',
    highlightTextColor: '#041216',
    boxColor: '#0F172A',
  },
  {
    id: 'hyper-pink',
    label: 'Hyper Pink',
    textColor: '#FFFFFF',
    highlightColor: '#FF2E93',
    highlightTextColor: '#FFFFFF',
    boxColor: '#1B1022',
  },
  {
    id: 'solar-gold',
    label: 'Solar Gold',
    textColor: '#FFFFFF',
    highlightColor: '#FFD60A',
    highlightTextColor: '#111111',
    boxColor: '#141417',
  },
  {
    id: 'monochrome',
    label: 'Pure Monochrome',
    textColor: '#FFFFFF',
    highlightColor: '#FFFFFF',
    highlightTextColor: '#09090B',
    boxColor: '#18181B',
  },
  {
    id: 'synthwave-violet',
    label: 'Synthwave Violet',
    textColor: '#FFFFFF',
    highlightColor: '#B76CFF',
    highlightTextColor: '#FFFFFF',
    boxColor: '#17132B',
  },
  {
    id: 'luxury-cream',
    label: 'Luxury Cream',
    textColor: '#FFFFFF',
    highlightColor: '#FDE68A',
    highlightTextColor: '#1C1917',
    boxColor: '#1C1917',
  },
  {
    id: 'gradient-cyber',
    label: 'Pro Gradient: Cyan → Purple',
    textColor: '#FFFFFF',
    highlightColor: '#00F0FF',
    highlightGradient: 'linear-gradient(135deg, #00F0FF 0%, #A855F7 100%)',
    highlightTextColor: '#FFFFFF',
    boxColor: '#111625',
  },
  {
    id: 'gradient-sunset',
    label: 'Pro Gradient: Pink → Orange',
    textColor: '#FFFFFF',
    highlightColor: '#FF2E93',
    highlightGradient: 'linear-gradient(135deg, #FF2E93 0%, #FF8A00 100%)',
    highlightTextColor: '#FFFFFF',
    boxColor: '#1B111E',
  },
  {
    id: 'gradient-emerald',
    label: 'Pro Gradient: Mint → Lime',
    textColor: '#FFFFFF',
    highlightColor: '#34D399',
    highlightGradient: 'linear-gradient(135deg, #10B981 0%, #C8FF00 100%)',
    highlightTextColor: '#04140A',
    boxColor: '#0F1A15',
  },
]

export const QUICK_PRESETS = [
  {
    id: 'tiktok-kinetic',
    label: 'TikTok Kinetic — Cyber Lime',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'cyber-lime',
      textColor: '#FFFFFF',
      highlightColor: '#C8FF00',
      highlightTextColor: '#0A0D04',
      boxColor: '#161920',
    },
  },
  {
    id: 'kinetic-cyan',
    label: 'TikTok Kinetic — Electric Cyan',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'cyber-cyan',
      textColor: '#FFFFFF',
      highlightColor: '#00F0FF',
      highlightTextColor: '#041216',
      boxColor: '#0F172A',
    },
  },
  {
    id: 'kinetic-magenta',
    label: 'TikTok Kinetic — Hyper Pink',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'hyper-pink',
      textColor: '#FFFFFF',
      highlightColor: '#FF2E93',
      highlightTextColor: '#FFFFFF',
      boxColor: '#1B1022',
    },
  },
  {
    id: 'kinetic-gold',
    label: 'TikTok Kinetic — Solar Gold',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'solar-gold',
      textColor: '#FFFFFF',
      highlightColor: '#FFD60A',
      highlightTextColor: '#111111',
      boxColor: '#141417',
    },
  },
  {
    id: 'kinetic-fire',
    label: 'TikTok Kinetic — Fire Coral',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'tiktok-fire',
      textColor: '#FFFFFF',
      highlightColor: '#FF7A1A',
      highlightTextColor: '#FFFFFF',
      boxColor: '#18181D',
    },
  },
  {
    id: 'kinetic-violet',
    label: 'TikTok Kinetic — Synthwave Violet',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'synthwave-violet',
      textColor: '#FFFFFF',
      highlightColor: '#B76CFF',
      highlightTextColor: '#FFFFFF',
      boxColor: '#17132B',
    },
  },
  {
    id: 'kinetic-luxury',
    label: 'TikTok Kinetic — Luxury Cream',
    patch: {
      fontFamily: 'Plus Jakarta Sans',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 42,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'luxury-cream',
      textColor: '#FFFFFF',
      highlightColor: '#FDE68A',
      highlightTextColor: '#1C1917',
      boxColor: '#1C1917',
    },
  },
  {
    id: 'gradient-cyber-sticker',
    label: 'Pro Gradient — Cyber Neon (Cyan → Purple)',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'gradient-cyber',
      textColor: '#FFFFFF',
      highlightColor: '#00F0FF',
      highlightTextColor: '#FFFFFF',
      boxColor: '#111625',
    },
  },
  {
    id: 'gradient-sunset-sticker',
    label: 'Pro Gradient — Sunset Pop (Pink → Orange)',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'gradient-sunset',
      textColor: '#FFFFFF',
      highlightColor: '#FF2E93',
      highlightTextColor: '#FFFFFF',
      boxColor: '#1B111E',
    },
  },
  {
    id: 'gradient-emerald-sticker',
    label: 'Pro Gradient — Matrix Emerald (Mint → Lime)',
    patch: {
      fontFamily: 'Rubik',
      animationId: 'pop',
      styleId: 'sticker-tilt',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 44,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'gradient-emerald',
      textColor: '#FFFFFF',
      highlightColor: '#34D399',
      highlightTextColor: '#04140A',
      boxColor: '#0F1A15',
    },
  },
  {
    id: 'apple-glass-podcast',
    label: 'Pro Glass — Apple Frosted Podcast',
    patch: {
      fontFamily: 'Plus Jakarta Sans',
      animationId: 'fade-blur',
      styleId: 'glass-pill',
      align: 'center',
      maxWords: 10,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 38,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'cyber-cyan',
      textColor: '#FFFFFF',
      highlightColor: '#00F0FF',
      highlightTextColor: '#041216',
      boxColor: '#0F172A',
    },
  },
  {
    id: 'comic-brutalist',
    label: 'Pro Comic — Brutalist Manga Pop',
    patch: {
      fontFamily: 'Bangers',
      animationId: 'elastic',
      styleId: 'brutalist',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 48,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: true,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'solar-gold',
      textColor: '#FFFFFF',
      highlightColor: '#FFD60A',
      highlightTextColor: '#111111',
      boxColor: '#18181D',
    },
  },
  {
    id: 'submagic-punch',
    label: 'Pro Viral — Submagic Clean Punch',
    patch: {
      fontFamily: 'Montserrat',
      animationId: 'zoom-impact',
      styleId: 'clean-text',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 46,
      fontWeight: 900,
      highlightEnabled: true,
      uppercase: true,
      strokeEnabled: true,
      hollowText: false,
      colorTheme: 'cyber-lime',
      textColor: '#FFFFFF',
      highlightColor: '#C8FF00',
      highlightTextColor: '#0A0D04',
      boxColor: '#161920',
    },
  },
  {
    id: 'classic-dark-pill',
    label: 'Classic Dark Pill + Neon Green',
    patch: {
      fontFamily: 'Plus Jakarta Sans',
      animationId: 'pop',
      styleId: 'dark-pill',
      align: 'center',
      maxWords: 15,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 36,
      fontWeight: 800,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'neon-green',
      textColor: '#FFFFFF',
      highlightColor: '#39FF14',
      highlightTextColor: '#050A05',
      boxColor: '#0A0A0E',
    },
  },
  {
    id: 'hormozi-punch',
    label: 'Hormozi Punch (CAPS Gold)',
    patch: {
      fontFamily: 'Anton',
      animationId: 'zoom-impact',
      styleId: 'stroke-heavy',
      align: 'center',
      maxWords: 4,
      maxLines: 1,
      lineMode: 'single',
      fontSize: 52,
      fontWeight: 900,
      highlightEnabled: true,
      uppercase: true,
      strokeEnabled: true,
      hollowText: false,
      colorTheme: 'solar-gold',
      textColor: '#FFFFFF',
      highlightColor: '#FFD60A',
      highlightTextColor: '#111111',
      boxColor: '#141417',
    },
  },
  {
    id: 'cyber-glitch',
    label: 'Cyber Glitch Stream',
    patch: {
      fontFamily: 'Space Grotesk',
      animationId: 'glitch-snap',
      styleId: 'neon-box',
      align: 'center',
      maxWords: 7,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 40,
      fontWeight: 700,
      highlightEnabled: true,
      uppercase: false,
      strokeEnabled: false,
      hollowText: false,
      colorTheme: 'cyber-cyan',
      textColor: '#FFFFFF',
      highlightColor: '#00F0FF',
      highlightTextColor: '#041216',
      boxColor: '#0F172A',
    },
  },
  {
    id: 'hollow-minimal',
    label: 'Hollow Outline Minimal',
    patch: {
      fontFamily: 'Montserrat',
      animationId: 'slide-up',
      styleId: 'clean-text',
      align: 'center',
      maxWords: 10,
      maxLines: 2,
      lineMode: 'multi',
      fontSize: 46,
      fontWeight: 900,
      highlightEnabled: true,
      uppercase: true,
      strokeEnabled: true,
      hollowText: true,
      colorTheme: 'tiktok-fire',
      textColor: '#FFFFFF',
      highlightColor: '#FF7A1A',
      highlightTextColor: '#FFFFFF',
      boxColor: '#18181D',
    },
  },
]

export function createDefaultStudioSettings() {
  return {
    quickPreset: 'tiktok-kinetic',
    animationId: 'pop',
    styleId: 'sticker-tilt',
    align: 'center',
    position: 'bottom',
    maxWords: 7,
    maxLines: 2,
    lineMode: 'multi',
    fontFamily: 'Rubik',
    customFont: '',
    fontSize: 44,
    fontWeight: 800,
    highlightEnabled: true,
    uppercase: false,
    strokeEnabled: false,
    hollowText: false,
    colorTheme: 'cyber-lime',
    textColor: '#FFFFFF',
    highlightColor: '#C8FF00',
    highlightTextColor: '#0A0D04',
    boxColor: '#161920',
    textOpacity: 100,
    boxOpacity: 88,
    lang: 'id-ID',
    autoTranslate: false,
    translateTarget: 'en',
    autoClearSeconds: 1.5,
    antiSleep: true,
  }
}

export function normalizeStudioSettings(raw) {
  const defaults = createDefaultStudioSettings()
  if (!raw || typeof raw !== 'object') return defaults

  const maxWordsNum = Number(raw.maxWords)
  const maxLinesNum = Number(raw.maxLines)
  const fontSizeNum = Number(raw.fontSize)
  const fontWeightNum = Number(raw.fontWeight)
  const textOpacityNum = Number(raw.textOpacity)
  const boxOpacityNum = Number(raw.boxOpacity)
  const autoClearNum = Number(raw.autoClearSeconds)

  return {
    ...defaults,
    ...raw,
    maxWords: Number.isFinite(maxWordsNum) ? Math.min(20, Math.max(2, maxWordsNum)) : defaults.maxWords,
    maxLines: Number.isFinite(maxLinesNum) ? Math.min(4, Math.max(1, maxLinesNum)) : defaults.maxLines,
    fontSize: Number.isFinite(fontSizeNum) ? Math.min(76, Math.max(18, fontSizeNum)) : defaults.fontSize,
    fontWeight: Number.isFinite(fontWeightNum) ? fontWeightNum : defaults.fontWeight,
    textOpacity: Number.isFinite(textOpacityNum) ? Math.min(100, Math.max(10, textOpacityNum)) : defaults.textOpacity,
    boxOpacity: Number.isFinite(boxOpacityNum) ? Math.min(100, Math.max(0, boxOpacityNum)) : defaults.boxOpacity,
    autoClearSeconds: Number.isFinite(autoClearNum) ? Math.min(10, Math.max(0, autoClearNum)) : defaults.autoClearSeconds,
    align: ['left', 'center', 'right'].includes(raw.align) ? raw.align : defaults.align,
    position: ['top', 'center', 'bottom'].includes(raw.position) ? raw.position : defaults.position,
    lineMode: ['single', 'multi'].includes(raw.lineMode) ? raw.lineMode : defaults.lineMode,
    customFont: typeof raw.customFont === 'string' ? raw.customFont : '',
  }
}

export function resolveFontFamilyStack(fontFamily, customFont) {
  const trimmedCustom = customFont?.trim()
  if (trimmedCustom) {
    const safeName = trimmedCustom.replace(/["']/g, '')
    return `'${safeName}', 'Rubik', system-ui, sans-serif`
  }
  const found = FONT_OPTIONS.find((item) => item.id === fontFamily)
  return found ? found.stack : FONT_OPTIONS[0].stack
}

export function hexToRgba(hex, opacityPercent = 100) {
  const clean = (hex || '#000000').replace('#', '').trim()
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6)

  const r = parseInt(full.slice(0, 2), 16) || 0
  const g = parseInt(full.slice(2, 4), 16) || 0
  const b = parseInt(full.slice(4, 6), 16) || 0
  const alpha = Math.min(1, Math.max(0, Number(opacityPercent) / 100))
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function encodeOverlayPayload(settings, backgroundMode, dictionary) {
  const payload = {
    s: settings,
    b: backgroundMode,
    d: dictionary.map((item) => ({ from: item.from, to: item.to })),
  }
  const json = JSON.stringify(payload)
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeOverlayPayload(encoded) {
  if (!encoded || typeof encoded !== 'string') return null
  try {
    let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    while (base64.length % 4 !== 0) {
      base64 += '='
    }
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    const json = new TextDecoder().decode(bytes)
    const parsed = JSON.parse(json)
    return {
      settings: parsed.s ? normalizeStudioSettings(parsed.s) : null,
      backgroundMode:
        parsed.b === BACKGROUND_MODES.CHROMA || parsed.b === BACKGROUND_MODES.TRANSPARENT
          ? parsed.b
          : null,
      dictionary: Array.isArray(parsed.d) ? parsed.d : null,
    }
  } catch {
    return null
  }
}
