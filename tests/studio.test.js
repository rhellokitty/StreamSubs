import { describe, expect, it } from 'vitest'
import {
  ANIMATION_OPTIONS,
  COLOR_THEMES,
  createDefaultStudioSettings,
  decodeOverlayPayload,
  encodeOverlayPayload,
  FONT_OPTIONS,
  QUICK_PRESETS,
  STYLE_OPTIONS,
} from '../src/utils/studioConfig.js'
import { useSessionRecorder } from '../src/composables/useSessionRecorder.js'
import { BACKGROUND_MODES } from '../src/utils/dictionary.js'

describe('studioConfig and sessionRecorder', () => {
  it('provides 12 fonts, 12 animations, and 10 styles as specified', () => {
    expect(FONT_OPTIONS).toHaveLength(12)
    expect(ANIMATION_OPTIONS).toHaveLength(12)
    expect(STYLE_OPTIONS).toHaveLength(10)
    expect(QUICK_PRESETS.length).toBeGreaterThanOrEqual(4)
    expect(COLOR_THEMES.length).toBeGreaterThanOrEqual(5)
  })

  it('encodes and decodes overlay config URLs cleanly with Unicode dictionary rules', () => {
    const settings = {
      ...createDefaultStudioSettings(),
      fontFamily: 'Anton',
      uppercase: true,
      maxWords: 10,
    }
    const dict = [{ from: 'larapel', to: 'Laravel 🚀' }]

    const encoded = encodeOverlayPayload(settings, BACKGROUND_MODES.CHROMA, dict)
    const decoded = decodeOverlayPayload(encoded)

    expect(decoded.backgroundMode).toBe(BACKGROUND_MODES.CHROMA)
    expect(decoded.settings.fontFamily).toBe('Anton')
    expect(decoded.settings.uppercase).toBe(true)
    expect(decoded.settings.maxWords).toBe(10)
    expect(decoded.dictionary).toEqual(dict)
  })

  it('records phrases and formats valid SRT and TXT transcripts', () => {
    const recorder = useSessionRecorder()
    recorder.startRecording()
    recorder.recordPhrase('Halo semuanya')
    recorder.recordPhrase('Selamat datang')
    recorder.stopRecording()

    expect(recorder.segmentCount.value).toBe(2)
    const srt = recorder.buildSrtContent()
    expect(srt).toContain('1\n00:00:')
    expect(srt).toContain('-->')
    expect(srt).toContain('Halo semuanya')
    expect(srt).toContain('Selamat datang')

    expect(recorder.buildTxtContent()).toBe('Halo semuanya\nSelamat datang')
  })
})
