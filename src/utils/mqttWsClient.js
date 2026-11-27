const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

export const DEFAULT_MQTT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
]

/**
 * Encodes an MQTT 3.1.1 variable-length Remaining Length field (1 to 4 bytes).
 * @param {number} length
 * @returns {number[]}
 */
export function encodeRemainingLength(length) {
  const bytes = []
  let x = length
  do {
    let encoded = x % 128
    x = Math.floor(x / 128)
    if (x > 0) {
      encoded |= 0x80
    }
    bytes.push(encoded)
  } while (x > 0)
  return bytes
}

function encodeString(str) {
  const utf8 = textEncoder.encode(str)
  const out = new Uint8Array(2 + utf8.length)
  out[0] = (utf8.length >> 8) & 0xff
  out[1] = utf8.length & 0xff
  out.set(utf8, 2)
  return out
}

export function buildConnectPacket(clientId, keepAliveSec = 25) {
  const protocolName = encodeString('MQTT')
  const clientIdBytes = encodeString(clientId)
  // Protocol level 4 (MQTT 3.1.1), Connect Flags 0x02 (Clean Session)
  const variableHeader = new Uint8Array([
    ...protocolName,
    0x04,
    0x02,
    (keepAliveSec >> 8) & 0xff,
    keepAliveSec & 0xff,
  ])
  const remLen = encodeRemainingLength(variableHeader.length + clientIdBytes.length)
  const packet = new Uint8Array(1 + remLen.length + variableHeader.length + clientIdBytes.length)
  let offset = 0
  packet[offset++] = 0x10
  packet.set(remLen, offset)
  offset += remLen.length
  packet.set(variableHeader, offset)
  offset += variableHeader.length
  packet.set(clientIdBytes, offset)
  return packet
}

export function buildSubscribePacket(packetId, topic) {
  const topicBytes = encodeString(topic)
  const bodyLen = 2 + topicBytes.length + 1
  const remLen = encodeRemainingLength(bodyLen)
  const packet = new Uint8Array(1 + remLen.length + bodyLen)
  let offset = 0
  packet[offset++] = 0x82
  packet.set(remLen, offset)
  offset += remLen.length
  packet[offset++] = (packetId >> 8) & 0xff
  packet[offset++] = packetId & 0xff
  packet.set(topicBytes, offset)
  offset += topicBytes.length
  packet[offset] = 0x00 // QoS 0
  return packet
}

export function buildPublishPacket(topic, payloadText) {
  const topicBytes = encodeString(topic)
  const payloadBytes = textEncoder.encode(payloadText)
  const bodyLen = topicBytes.length + payloadBytes.length
  const remLen = encodeRemainingLength(bodyLen)
  const packet = new Uint8Array(1 + remLen.length + bodyLen)
  let offset = 0
  packet[offset++] = 0x30 // PUBLISH QoS 0
  packet.set(remLen, offset)
  offset += remLen.length
  packet.set(topicBytes, offset)
  offset += topicBytes.length
  packet.set(payloadBytes, offset)
  return packet
}

/**
 * Parses as many complete MQTT packets as available from `buffer`.
 * Returns parsed packets and any trailing incomplete bytes.
 *
 * @param {Uint8Array} buffer
 */
export function parseMqttPackets(buffer) {
  const packets = []
  let cursor = 0

  while (cursor + 2 <= buffer.length) {
    const firstByte = buffer[cursor]
    const packetType = (firstByte >> 4) & 0x0f
    const flags = firstByte & 0x0f

    let multiplier = 1
    let remainingLength = 0
    let lenBytes = 0
    let completeHeader = false

    for (let i = 1; i <= 4; i += 1) {
      if (cursor + i >= buffer.length) break
      const encodedByte = buffer[cursor + i]
      remainingLength += (encodedByte & 0x7f) * multiplier
      lenBytes += 1
      if ((encodedByte & 0x80) === 0) {
        completeHeader = true
        break
      }
      multiplier *= 128
    }

    if (!completeHeader) break

    const headerLen = 1 + lenBytes
    const totalLen = headerLen + remainingLength
    if (cursor + totalLen > buffer.length) break

    const payload = buffer.subarray(cursor + headerLen, cursor + totalLen)
    cursor += totalLen

    if (packetType === 2 && payload.length >= 2) {
      packets.push({ type: 'CONNACK', returnCode: payload[1] })
    } else if (packetType === 3 && payload.length >= 2) {
      const qos = (flags >> 1) & 0x03
      const topicLen = (payload[0] << 8) | payload[1]
      const topicEnd = 2 + topicLen
      if (topicEnd <= payload.length) {
        const topic = textDecoder.decode(payload.subarray(2, topicEnd))
        const msgStart = qos > 0 ? topicEnd + 2 : topicEnd
        const message = textDecoder.decode(payload.subarray(Math.min(msgStart, payload.length)))
        packets.push({ type: 'PUBLISH', topic, message })
      }
    } else if (packetType === 9) {
      packets.push({ type: 'SUBACK' })
    } else if (packetType === 13) {
      packets.push({ type: 'PINGRESP' })
    }
  }

  return {
    packets,
    remaining: cursor > 0 ? buffer.slice(cursor) : buffer,
  }
}

/**
 * Minimal resilient MQTT-over-WSS client with automatic failover across public brokers.
 */
export function createMqttWsClient({
  brokers = DEFAULT_MQTT_BROKERS,
  onConnect,
  onMessage,
  onStatusChange,
} = {}) {
  let ws = null
  let brokerIndex = 0
  let destroyed = false
  let isConnected = false
  let reconnectTimer = null
  let keepAliveTimer = null
  let retryCount = 0
  let packetIdCounter = 1
  let rxBuffer = new Uint8Array(0)
  const activeTopics = new Set()

  function emitStatus(status) {
    onStatusChange?.(status)
  }

  function clearTimers() {
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
    if (keepAliveTimer !== null) {
      clearInterval(keepAliveTimer)
      keepAliveTimer = null
    }
  }

  function sendRaw(bytes) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(bytes)
      return true
    }
    return false
  }

  function scheduleReconnect() {
    if (destroyed || reconnectTimer !== null) return
    emitStatus('reconnecting')
    brokerIndex = (brokerIndex + 1) % brokers.length
    const delayMs = Math.min(800 * Math.pow(1.6, retryCount), 5000)
    retryCount += 1

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null
      connect()
    }, delayMs)
  }

  function connect() {
    if (destroyed || typeof WebSocket === 'undefined') {
      emitStatus('offline')
      return
    }

    clearTimers()
    isConnected = false
    rxBuffer = new Uint8Array(0)
    emitStatus(retryCount > 0 ? 'reconnecting' : 'connecting')

    const brokerUrl = brokers[brokerIndex]
    let socket
    try {
      socket = new WebSocket(brokerUrl, 'mqtt')
      socket.binaryType = 'arraybuffer'
    } catch {
      scheduleReconnect()
      return
    }

    ws = socket

    socket.onopen = () => {
      if (destroyed || ws !== socket) return
      const clientId = `ss_${Math.random().toString(36).slice(2, 10)}`
      sendRaw(buildConnectPacket(clientId, 25))
    }

    socket.onmessage = (event) => {
      if (destroyed || ws !== socket) return
      const chunk =
        event.data instanceof ArrayBuffer
          ? new Uint8Array(event.data)
          : new Uint8Array(0)

      if (chunk.length === 0) return

      const merged = new Uint8Array(rxBuffer.length + chunk.length)
      merged.set(rxBuffer, 0)
      merged.set(chunk, rxBuffer.length)

      const { packets, remaining } = parseMqttPackets(merged)
      rxBuffer = remaining

      for (const pkt of packets) {
        if (pkt.type === 'CONNACK') {
          if (pkt.returnCode === 0) {
            isConnected = true
            retryCount = 0
            emitStatus('connected')

            for (const topic of activeTopics) {
              const pid = packetIdCounter++
              if (packetIdCounter > 65000) packetIdCounter = 1
              sendRaw(buildSubscribePacket(pid, topic))
            }

            keepAliveTimer = setInterval(() => {
              sendRaw(new Uint8Array([0xc0, 0x00]))
            }, 20000)

            onConnect?.()
          } else {
            socket.close()
          }
        } else if (pkt.type === 'PUBLISH') {
          onMessage?.(pkt.topic, pkt.message)
        }
      }
    }

    socket.onerror = () => {
      // onclose handles reconnect cleanly
    }

    socket.onclose = () => {
      if (ws === socket) {
        ws = null
      }
      isConnected = false
      if (keepAliveTimer !== null) {
        clearInterval(keepAliveTimer)
        keepAliveTimer = null
      }
      if (!destroyed) {
        scheduleReconnect()
      }
    }
  }

  function subscribe(topic) {
    if (!topic) return
    activeTopics.add(topic)
    if (isConnected) {
      const pid = packetIdCounter++
      if (packetIdCounter > 65000) packetIdCounter = 1
      sendRaw(buildSubscribePacket(pid, topic))
    }
  }

  function unsubscribeAll() {
    activeTopics.clear()
  }

  function publish(topic, payloadText) {
    if (!isConnected || !topic) return false
    return sendRaw(buildPublishPacket(topic, payloadText))
  }

  function close() {
    destroyed = true
    clearTimers()
    isConnected = false
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(new Uint8Array([0xe0, 0x00]))
        }
        ws.close()
      } catch {
        // Ignore close errors
      }
      ws = null
    }
    emitStatus('offline')
  }

  return {
    connect,
    subscribe,
    unsubscribeAll,
    publish,
    close,
    get connected() {
      return isConnected
    },
  }
}
