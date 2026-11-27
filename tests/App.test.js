import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import App from '../src/App.vue'
import { BACKGROUND_MODES, STORAGE_KEYS } from '../src/utils/dictionary.js'
import { encodeOverlayPayload, createDefaultStudioSettings, STUDIO_STORAGE_KEY } from '../src/utils/studioConfig.js'

function setupMockSpeechRecognition() {
  const instances = []

  class MockSpeechRecognition {
    constructor() {
      this.lang = ''
      this.continuous = false
      this.interimResults = false
      this.onstart = null
      this.onresult = null
      this.onerror = null
      this.onend = null
      instances.push(this)
    }
    start() {
      this.onstart?.()
    }
    stop() {
      this.onend?.()
    }
    abort() {
      this.onend?.()
    }
  }

  window.webkitSpeechRecognition = MockSpeechRecognition
  return instances
}

describe('App Studio & Overlay integration', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  afterEach(() => {
    vi.useRealTimers()
    delete window.webkitSpeechRecognition
    localStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  it('renders Studio Dashboard by default and persists dictionary & studio settings via watch', async () => {
    const wrapper = mount(App)
    await nextTick()

    expect(wrapper.find('[data-testid="studio-dashboard"]').exists()).toBe(true)
    const initialRoom = wrapper.get('[data-testid="room-id-label"]').text()
    expect(initialRoom).toMatch(/^ss-/)
    expect(wrapper.get('[data-testid="open-overlay-link"]').attributes('href')).toContain(
      `room=${initialRoom}`,
    )

    // Switch Quick Preset to Hormozi Punch and verify persisted
    await wrapper.get('[data-testid="quick-preset-select"]').setValue('hormozi-punch')
    await nextTick()
    const savedStudio = JSON.parse(localStorage.getItem(STUDIO_STORAGE_KEY))
    expect(savedStudio.fontFamily).toBe('Anton')
    expect(savedStudio.uppercase).toBe(true)

    const initialCount = JSON.parse(localStorage.getItem(STORAGE_KEYS.DICTIONARY) || '[]').length

    // Open Dictionary modal and add rule
    await wrapper.get('[data-testid="dictionary-toggle-btn"]').trigger('click')
    await wrapper.get('[data-testid="dict-from-input"]').setValue('contoh kata baru')
    await wrapper.get('[data-testid="dict-to-input"]').setValue('Contoh Kata Baru')
    await wrapper.get('[data-testid="dictionary-panel"] form').trigger('submit')
    await nextTick()

    const savedDict = JSON.parse(localStorage.getItem(STORAGE_KEYS.DICTIONARY))
    expect(savedDict).toHaveLength(initialCount + 1)
    expect(savedDict[savedDict.length - 1]).toMatchObject({
      from: 'contoh kata baru',
      to: 'Contoh Kata Baru',
    })

    wrapper.unmount()
  })

  it('supports manual test text, dictionary replacement, auto-clear timer, and word cap', async () => {
    const wrapper = mount(App)
    await nextTick()

    await wrapper.get('[data-testid="max-words-select"]').setValue('15')
    await wrapper.get('[data-testid="manual-test-input"]').setValue('Chrome pakai larapel lebih responsif')
    await wrapper.get('[data-testid="manual-test-form"]').trigger('submit')
    await nextTick()

    const pills = wrapper.findAll('.word-pill')
    expect(pills.map((p) => p.text())).toEqual(['Chrome', 'pakai', 'Laravel', 'lebih', 'responsif'])
    expect(pills[3].classes()).toContain('word-base-pill')
    expect(pills[4].classes()).toContain('word-active-glow')
    expect(wrapper.get('[aria-label="Realtime subtitle"]').classes()).toContain('overflow-visible')

    // At 1320ms (250ms before 1500ms clear), exit animation phase is active
    vi.advanceTimersByTime(1320)
    await nextTick()
    expect(wrapper.findAll('.word-pill')[0].classes()).toContain('word-exiting')

    // Auto-clear default 1.5s finishes clearing at 1500ms
    vi.advanceTimersByTime(250)
    await nextTick()
    expect(wrapper.findAll('.word-pill')).toHaveLength(0)

    wrapper.unmount()
  })

  it('applies typography toggles (Hollow Outline, CAPS, Align) and Chroma background in preview', async () => {
    const wrapper = mount(App)
    await nextTick()

    await wrapper.get('[data-testid="preview-chroma-btn"]').trigger('click')
    await nextTick()
    expect(localStorage.getItem(STORAGE_KEYS.BACKGROUND_MODE)).toBe(BACKGROUND_MODES.CHROMA)
    expect(wrapper.get('[data-testid="studio-preview-stage"]').classes()).toContain('bg-[#00FF00]')

    await wrapper.get('[data-testid="toggle-caps-btn"]').trigger('click')
    await wrapper.get('[data-testid="hollow-text-toggle"]').trigger('click')
    await wrapper.get('[data-testid="align-left-btn"]').trigger('click')
    await wrapper.get('[data-testid="manual-test-input"]').setValue('Halo dunia')
    await wrapper.get('[data-testid="manual-test-form"]').trigger('submit')
    await nextTick()

    const pills = wrapper.findAll('.word-pill')
    expect(pills).toHaveLength(2)
    expect(pills[0].classes()).toContain('uppercase')
    expect(pills[0].attributes('style')).toContain('color: transparent')

    wrapper.unmount()
  })

  it('launches Overlay Mode from ?overlay=1&cfg=... and auto-hides hover dock on idle', async () => {
    const instances = setupMockSpeechRecognition()
    const cfg = encodeOverlayPayload(
      { ...createDefaultStudioSettings(), maxWords: 20 },
      BACKGROUND_MODES.CHROMA,
      [{ from: 'larapel', to: 'Laravel' }],
    )
    window.history.replaceState({}, '', `/?overlay=1&cfg=${cfg}`)

    const wrapper = mount(App)
    await nextTick()

    const stage = wrapper.get('[data-testid="stream-stage"]')
    expect(stage.attributes('style')).toContain('#00FF00')

    await wrapper.get('[data-testid="mic-toggle-btn"]').trigger('click')
    expect(instances).toHaveLength(1)

    const longSpeech = Array.from({ length: 20 }, (_, idx) =>
      idx === 18 ? 'larapel' : `kata${idx + 1}`,
    ).join(' ')
    instances[0].onresult({
      results: [{ isFinal: true, 0: { transcript: longSpeech } }],
    })
    await nextTick()

    let pills = wrapper.findAll('.word-pill')
    expect(pills).toHaveLength(20)
    expect(pills[18].text()).toBe('Laravel')
    expect(pills[19].classes()).toContain('word-active-glow')

    // Speaking a new word after finished utterance resets from zero (1/20)
    instances[0].onresult({
      results: [
        { isFinal: true, 0: { transcript: longSpeech } },
        { isFinal: false, 0: { transcript: 'cek' } },
      ],
    })
    await nextTick()

    pills = wrapper.findAll('.word-pill')
    expect(pills).toHaveLength(1)
    expect(pills[0].text()).toBe('cek')
    expect(pills[0].classes()).toContain('word-active-glow')

    const dock = wrapper.get('[data-testid="overlay-hover-dock"]')
    expect(dock.classes()).toContain('opacity-100')

    vi.advanceTimersByTime(3000)
    await nextTick()
    expect(dock.classes()).toContain('opacity-0')
    expect(dock.classes()).toContain('pointer-events-none')

    wrapper.unmount()
  })
})
