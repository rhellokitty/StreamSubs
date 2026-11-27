import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import { useSpeechRecognition } from '../src/composables/useSpeechRecognition.js'

function createMockSpeechRecognitionClass() {
  const instances = []

  class MockSpeechRecognition {
    constructor() {
      this.lang = ''
      this.continuous = false
      this.interimResults = false
      this.maxAlternatives = 1
      this.onstart = null
      this.onresult = null
      this.onerror = null
      this.onend = null
      this.started = false
      this.stopped = false
      this.aborted = false
      instances.push(this)
    }

    start() {
      this.started = true
      this.onstart?.()
    }

    stop() {
      this.stopped = true
      this.onend?.()
    }

    abort() {
      this.aborted = true
      this.onend?.()
    }
  }

  return { MockSpeechRecognition, instances }
}

function mountComposable(options = {}) {
  let exposed
  const Host = defineComponent({
    setup() {
      exposed = useSpeechRecognition(options)
      return () => null
    },
  })
  const wrapper = mount(Host)
  return { wrapper, api: exposed }
}

describe('useSpeechRecognition composable', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    delete window.SpeechRecognition
    delete window.webkitSpeechRecognition
  })

  afterEach(() => {
    vi.useRealTimers()
    delete window.SpeechRecognition
    delete window.webkitSpeechRecognition
  })

  it('reports unsupported cleanly when SpeechRecognition API is absent', () => {
    const { api, wrapper } = mountComposable()
    expect(api.isSupported.value).toBe(false)
    expect(api.status.value).toBe('unsupported')
    expect(api.start()).toBe(false)
    wrapper.unmount()
  })

  it('configures webkitSpeechRecognition with id-ID, continuous, and interimResults', () => {
    const { MockSpeechRecognition, instances } = createMockSpeechRecognitionClass()
    window.webkitSpeechRecognition = MockSpeechRecognition

    const { api, wrapper } = mountComposable()
    expect(api.isSupported.value).toBe(true)
    expect(api.start()).toBe(true)
    expect(instances).toHaveLength(1)
    expect(instances[0].lang).toBe('id-ID')
    expect(instances[0].continuous).toBe(true)
    expect(instances[0].interimResults).toBe(true)
    expect(api.isListening.value).toBe(true)
    expect(api.status.value).toBe('listening')

    wrapper.unmount()
  })

  it('auto-restarts seamlessly after no-speech error and onend silence', () => {
    const { MockSpeechRecognition, instances } = createMockSpeechRecognitionClass()
    window.webkitSpeechRecognition = MockSpeechRecognition

    const { api, wrapper } = mountComposable()
    api.start()
    expect(instances).toHaveLength(1)

    instances[0].onerror({ error: 'no-speech' })
    instances[0].onend()

    expect(api.isListening.value).toBe(true)
    expect(api.status.value).toBe('listening')

    vi.advanceTimersByTime(160)

    expect(instances).toHaveLength(2)
    expect(instances[1].started).toBe(true)
    expect(api.restartCount.value).toBe(1)

    wrapper.unmount()
  })

  it('handles network error with reconnecting status and exponential backoff restart', () => {
    const { MockSpeechRecognition, instances } = createMockSpeechRecognitionClass()
    window.webkitSpeechRecognition = MockSpeechRecognition

    const { api, wrapper } = mountComposable()
    api.start()

    instances[0].onerror({ error: 'network' })
    expect(api.status.value).toBe('reconnecting')
    instances[0].onend()

    vi.advanceTimersByTime(499)
    expect(instances).toHaveLength(1)

    vi.advanceTimersByTime(5)
    expect(instances).toHaveLength(2)
    expect(api.status.value).toBe('listening')

    wrapper.unmount()
  })

  it('stops permanently on not-allowed permission error', () => {
    const { MockSpeechRecognition, instances } = createMockSpeechRecognitionClass()
    window.webkitSpeechRecognition = MockSpeechRecognition

    const { api, wrapper } = mountComposable()
    api.start()

    instances[0].onerror({ error: 'not-allowed' })
    instances[0].onend()
    vi.advanceTimersByTime(5000)

    expect(api.isListening.value).toBe(false)
    expect(api.status.value).toBe('error')
    expect(instances).toHaveLength(1)

    wrapper.unmount()
  })

  it('updates extending interim immediately and debounces flickering interim rewrites', () => {
    const { MockSpeechRecognition, instances } = createMockSpeechRecognitionClass()
    window.webkitSpeechRecognition = MockSpeechRecognition

    const { api, wrapper } = mountComposable({ interimDebounceMs: 80 })
    api.start()

    // Initial interim updates immediately
    instances[0].onresult({
      results: [{ isFinal: false, 0: { transcript: 'halo' } }],
    })
    expect(api.transcript.value).toBe('halo')

    // Extending interim updates immediately
    instances[0].onresult({
      results: [{ isFinal: false, 0: { transcript: 'halo guys' } }],
    })
    expect(api.transcript.value).toBe('halo guys')

    // Flickering rewrite is debounced
    instances[0].onresult({
      results: [{ isFinal: false, 0: { transcript: 'kalo' } }],
    })
    expect(api.transcript.value).toBe('halo guys')

    vi.advanceTimersByTime(85)
    expect(api.transcript.value).toBe('kalo')

    // Final result commits cleanly and clears interim
    instances[0].onresult({
      results: [{ isFinal: true, 0: { transcript: 'halo guys' } }],
    })
    expect(api.committedText.value).toBe('halo guys')
    expect(api.interimText.value).toBe('')
    expect(api.transcript.value).toBe('halo guys')

    wrapper.unmount()
  })

  it('promotes unfinalized interim across silence restart and stops cleanly on stop()', () => {
    const { MockSpeechRecognition, instances } = createMockSpeechRecognitionClass()
    window.webkitSpeechRecognition = MockSpeechRecognition

    const { api, wrapper } = mountComposable()
    api.start()

    instances[0].onresult({
      results: [{ isFinal: false, 0: { transcript: 'selamat malam' } }],
    })
    instances[0].onend()
    vi.advanceTimersByTime(200)

    expect(api.committedText.value).toBe('selamat malam')
    expect(api.transcript.value).toBe('selamat malam')

    api.stop()
    vi.advanceTimersByTime(1000)
    expect(api.isListening.value).toBe(false)
    expect(instances).toHaveLength(2)

    wrapper.unmount()
  })

  it('starts fresh from zero after silence/clear without resurrecting old session results', () => {
    const { MockSpeechRecognition, instances } = createMockSpeechRecognitionClass()
    window.webkitSpeechRecognition = MockSpeechRecognition

    const { api, wrapper } = mountComposable()
    api.start()

    // User speaks first phrase
    instances[0].onresult({
      results: [{ isFinal: false, 0: { transcript: 'teman-teman cek bentar' } }],
    })
    expect(api.transcript.value).toBe('teman-teman cek bentar')

    // Auto-clear fires during silence
    api.clearTranscript()
    expect(api.transcript.value).toBe('')

    // User speaks "cek" in the same recognition session where Chrome appends to results[0]
    instances[0].onresult({
      results: [{ isFinal: false, 0: { transcript: 'teman-teman cek bentar cek' } }],
    })
    expect(api.transcript.value).toBe('cek')

    // Or if Chrome finalized results[0] and created results[1] after a pause
    instances[0].onresult({
      results: [
        { isFinal: true, 0: { transcript: 'teman-teman cek bentar cek' } },
      ],
    })
    instances[0].onresult({
      results: [
        { isFinal: true, 0: { transcript: 'teman-teman cek bentar cek' } },
        { isFinal: false, 0: { transcript: 'halo' } },
      ],
    })
    expect(api.transcript.value).toBe('halo')

    wrapper.unmount()
  })
})
