import { computed, ref } from 'vue'

function formatSrtTimestamp(ms) {
  const clamped = Math.max(0, Math.floor(ms))
  const hours = String(Math.floor(clamped / 3600000)).padStart(2, '0')
  const minutes = String(Math.floor((clamped % 3600000) / 60000)).padStart(2, '0')
  const seconds = String(Math.floor((clamped % 60000) / 1000)).padStart(2, '0')
  const millis = String(clamped % 1000).padStart(3, '0')
  return `${hours}:${minutes}:${seconds},${millis}`
}

/**
 * Records spoken subtitle phrases with timestamps and exports `.srt` or `.txt` transcripts.
 */
export function useSessionRecorder() {
  const isRecording = ref(false)
  const segments = ref([])
  let sessionStartMs = 0

  const segmentCount = computed(() => segments.value.length)

  function startRecording() {
    sessionStartMs = Date.now()
    segments.value = []
    isRecording.value = true
  }

  function stopRecording() {
    if (segments.value.length > 0) {
      const last = segments.value[segments.value.length - 1]
      if (!last.endMs) {
        last.endMs = Math.max(last.startMs + 1500, Date.now() - sessionStartMs)
      }
    }
    isRecording.value = false
  }

  function toggleRecording() {
    if (isRecording.value) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  function recordPhrase(text) {
    const clean = text?.trim()
    if (!isRecording.value || !clean) return

    const nowOffset = Date.now() - sessionStartMs
    const prev = segments.value[segments.value.length - 1]

    // Avoid duplicating identical consecutive phrase
    if (prev && prev.text === clean) return

    if (prev && !prev.endMs) {
      prev.endMs = Math.max(prev.startMs + 800, nowOffset)
    }

    segments.value = [
      ...segments.value,
      {
        id: segments.value.length + 1,
        startMs: nowOffset,
        endMs: null,
        text: clean,
      },
    ]
  }

  function clearRecording() {
    segments.value = []
    sessionStartMs = Date.now()
  }

  function buildSrtContent() {
    return segments.value
      .map((seg, idx) => {
        const end = seg.endMs ?? seg.startMs + 2000
        return `${idx + 1}\n${formatSrtTimestamp(seg.startMs)} --> ${formatSrtTimestamp(end)}\n${seg.text}\n`
      })
      .join('\n')
  }

  function buildTxtContent() {
    return segments.value.map((seg) => seg.text).join('\n')
  }

  function downloadFile(content, filename, mimeType) {
    if (typeof document === 'undefined' || !content) return
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
  }

  function exportSrt() {
    const content = buildSrtContent()
    if (!content) return
    downloadFile(content, `streamsubs-${Date.now()}.srt`, 'text/plain;charset=utf-8')
  }

  function exportTxt() {
    const content = buildTxtContent()
    if (!content) return
    downloadFile(content, `streamsubs-${Date.now()}.txt`, 'text/plain;charset=utf-8')
  }

  return {
    isRecording,
    segments,
    segmentCount,
    startRecording,
    stopRecording,
    toggleRecording,
    recordPhrase,
    clearRecording,
    buildSrtContent,
    buildTxtContent,
    exportSrt,
    exportTxt,
  }
}
