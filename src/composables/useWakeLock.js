import { onMounted, onUnmounted, ref, unref, watch } from 'vue'

/**
 * Manages the Screen Wake Lock API so the display/tab stays awake during live streams.
 * Falls back gracefully on browsers that do not support `navigator.wakeLock`.
 *
 * @param {import('vue').Ref<boolean> | boolean} [enabled=true]
 */
export function useWakeLock(enabled = true) {
  const isSupported = ref(
    typeof navigator !== 'undefined' && 'wakeLock' in navigator,
  )
  const isActive = ref(false)
  let sentinel = null

  async function acquire() {
    if (!isSupported.value || !unref(enabled)) return false
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return false
    }
    try {
      if (sentinel && !sentinel.released) {
        isActive.value = true
        return true
      }
      sentinel = await navigator.wakeLock.request('screen')
      isActive.value = true
      sentinel.addEventListener('release', () => {
        isActive.value = false
      })
      return true
    } catch {
      isActive.value = false
      return false
    }
  }

  async function release() {
    if (sentinel) {
      try {
        await sentinel.release()
      } catch {
        // Ignore release errors
      }
      sentinel = null
    }
    isActive.value = false
  }

  function handleVisibilityChange() {
    if (document.visibilityState === 'visible' && unref(enabled)) {
      acquire()
    }
  }

  watch(
    () => unref(enabled),
    (next) => {
      if (next) {
        acquire()
      } else {
        release()
      }
    },
  )

  onMounted(() => {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }
    if (unref(enabled)) {
      acquire()
    }
  })

  onUnmounted(() => {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
    release()
  })

  return {
    isSupported,
    isActive,
    acquire,
    release,
  }
}
