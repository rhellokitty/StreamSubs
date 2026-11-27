import { onUnmounted, ref, unref, watch } from 'vue'
import { createMqttWsClient } from '../utils/mqttWsClient.js'

const TOPIC_PREFIX = 'streamsubs/v1'

export function generateRoomId() {
  return `ss-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Synchronizes Studio state & live subtitles to Overlay windows across BOTH:
 * 1. Same-browser tabs via `BroadcastChannel` (<1ms)
 * 2. Cross-app browsers (e.g. Chrome -> TikTok LIVE Studio Tautan / OBS) via WSS MQTT relay
 */
export function useRoomSync({
  roomId,
  isOverlayMode,
  onRemoteState,
  onOverlayHello,
}) {
  const syncStatus = ref('connecting')
  const remoteOverlayConnected = ref(false)
  const senderId = `tab-${Math.random().toString(36).slice(2, 8)}`

  let seqCounter = 0
  let broadcastChannel = null
  let mqttClient = null
  let pendingPayload = null
  let coalesceTimer = null
  const seenSeqBySender = new Map()

  function getStateTopic(id) {
    return `${TOPIC_PREFIX}/${id}/state`
  }

  function getCtrlTopic(id) {
    return `${TOPIC_PREFIX}/${id}/ctrl`
  }

  function handleIncomingPacket(raw) {
    let data = raw
    if (typeof raw === 'string') {
      try {
        data = JSON.parse(raw)
      } catch {
        return
      }
    }

    if (!data || typeof data !== 'object') return
    if (data.senderId === senderId) return

    if (data.type === 'HELLO') {
      if (!unref(isOverlayMode)) {
        remoteOverlayConnected.value = true
        onOverlayHello?.()
      }
      return
    }

    if (data.type === 'SYNC_STATE' && unref(isOverlayMode)) {
      if (typeof data.seq === 'number' && data.senderId) {
        const lastSeq = seenSeqBySender.get(data.senderId) ?? -1
        if (data.seq <= lastSeq) return
        seenSeqBySender.set(data.senderId, data.seq)
      }
      onRemoteState?.(data)
    }
  }

  function flushPublish() {
    if (!pendingPayload || unref(isOverlayMode)) return
    const id = unref(roomId)
    if (!id) return

    seqCounter += 1
    const envelope = {
      ...pendingPayload,
      type: 'SYNC_STATE',
      roomId: id,
      senderId,
      seq: seqCounter,
    }
    pendingPayload = null

    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage(envelope)
      } catch {
        // Ignore BroadcastChannel serialization error
      }
    }

    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(getStateTopic(id), JSON.stringify(envelope))
    }
  }

  function publishState(payload) {
    if (unref(isOverlayMode)) return
    pendingPayload = payload
    if (coalesceTimer !== null) return
    coalesceTimer = setTimeout(() => {
      coalesceTimer = null
      flushPublish()
    }, 16)
  }

  function sendHello() {
    const id = unref(roomId)
    if (!id || !unref(isOverlayMode)) return
    const helloMsg = { type: 'HELLO', roomId: id, senderId }

    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage(helloMsg)
      } catch {
        // Ignore
      }
    }
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(getCtrlTopic(id), JSON.stringify(helloMsg))
    }
  }

  function setupTransports() {
    const id = unref(roomId)
    if (!id) return

    if (broadcastChannel) {
      broadcastChannel.close()
      broadcastChannel = null
    }
    if (typeof BroadcastChannel !== 'undefined') {
      broadcastChannel = new BroadcastChannel(`streamsubs-sync:${id}`)
      broadcastChannel.onmessage = (event) => handleIncomingPacket(event?.data)
    }

    if (mqttClient) {
      mqttClient.close()
      mqttClient = null
    }

    mqttClient = createMqttWsClient({
      onStatusChange: (status) => {
        syncStatus.value = status
      },
      onConnect: () => {
        const currentId = unref(roomId)
        if (!currentId) return
        if (unref(isOverlayMode)) {
          mqttClient.subscribe(getStateTopic(currentId))
          sendHello()
        } else {
          mqttClient.subscribe(getCtrlTopic(currentId))
          onOverlayHello?.()
        }
      },
      onMessage: (_topic, message) => {
        handleIncomingPacket(message)
      },
    })

    mqttClient.connect()
  }

  watch(
    [() => unref(roomId), () => unref(isOverlayMode)],
    ([nextRoom]) => {
      if (!nextRoom) return
      seenSeqBySender.clear()
      setupTransports()
    },
    { immediate: true },
  )

  onUnmounted(() => {
    if (coalesceTimer !== null) {
      clearTimeout(coalesceTimer)
      coalesceTimer = null
    }
    if (broadcastChannel) {
      broadcastChannel.close()
      broadcastChannel = null
    }
    if (mqttClient) {
      mqttClient.close()
      mqttClient = null
    }
  })

  return {
    syncStatus,
    remoteOverlayConnected,
    publishState,
    sendHello,
  }
}
