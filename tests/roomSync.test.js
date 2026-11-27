import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { mount } from '@vue/test-utils'
import {
  buildConnectPacket,
  buildPublishPacket,
  buildSubscribePacket,
  encodeRemainingLength,
  parseMqttPackets,
} from '../src/utils/mqttWsClient.js'
import { useRoomSync } from '../src/composables/useRoomSync.js'

describe('mqttWsClient packet framing', () => {
  it('encodes variable-length remaining lengths accurately for large payloads', () => {
    expect(encodeRemainingLength(0)).toEqual([0])
    expect(encodeRemainingLength(127)).toEqual([127])
    expect(encodeRemainingLength(128)).toEqual([128, 1])
    expect(encodeRemainingLength(16383)).toEqual([255, 127])
  })

  it('builds and parses PUBLISH packets larger than 128 bytes across split chunks', () => {
    const payloadObj = {
      words: ['Halo', 'semuanya', 'Laravel'],
      pad: 'x'.repeat(300),
    }
    const payloadStr = JSON.stringify(payloadObj)
    const packet = buildPublishPacket('streamsubs/v1/ss-abc123/state', payloadStr)

    // Split packet into two incomplete chunks to test streaming reassembly
    const splitAt = 25
    const part1 = parseMqttPackets(packet.subarray(0, splitAt))
    expect(part1.packets).toHaveLength(0)

    const merged = new Uint8Array(part1.remaining.length + (packet.length - splitAt))
    merged.set(part1.remaining, 0)
    merged.set(packet.subarray(splitAt), part1.remaining.length)

    const part2 = parseMqttPackets(merged)
    expect(part2.packets).toHaveLength(1)
    expect(part2.packets[0].type).toBe('PUBLISH')
    expect(part2.packets[0].topic).toBe('streamsubs/v1/ss-abc123/state')
    expect(JSON.parse(part2.packets[0].message)).toEqual(payloadObj)
    expect(part2.remaining).toHaveLength(0)
  })

  it('builds valid CONNECT and SUBSCRIBE packets and parses CONNACK', () => {
    const conn = buildConnectPacket('ss_client1')
    expect(conn[0]).toBe(0x10)
    const sub = buildSubscribePacket(7, 'streamsubs/v1/ss-1/state')
    expect(sub[0]).toBe(0x82)

    const connack = parseMqttPackets(new Uint8Array([0x20, 0x02, 0x00, 0x00]))
    expect(connack.packets).toEqual([{ type: 'CONNACK', returnCode: 0 }])
  })
})

describe('useRoomSync composable', () => {
  let OriginalWebSocket
  let sockets = []

  class MockWebSocket {
    static OPEN = 1
    constructor(url) {
      this.url = url
      this.readyState = 1
      this.sent = []
      this.onopen = null
      this.onmessage = null
      this.onclose = null
      this.onerror = null
      sockets.push(this)
    }
    send(data) {
      this.sent.push(new Uint8Array(data))
    }
    close() {
      this.readyState = 3
      this.onclose?.()
    }
    triggerOpenAndConnack() {
      this.onopen?.()
      this.onmessage?.({ data: new Uint8Array([0x20, 0x02, 0x00, 0x00]).buffer })
    }
    deliverPublish(topic, payloadText) {
      const pkt = buildPublishPacket(topic, payloadText)
      this.onmessage?.({ data: pkt.buffer })
    }
  }

  beforeEach(() => {
    vi.useFakeTimers()
    sockets = []
    OriginalWebSocket = globalThis.WebSocket
    globalThis.WebSocket = MockWebSocket
  })

  afterEach(() => {
    vi.useRealTimers()
    globalThis.WebSocket = OriginalWebSocket
  })

  it('syncs Studio state to Overlay over WSS MQTT and deduplicates identical seq packets', () => {
    const receivedStates = []
    let helloCount = 0

    let studioApi
    const StudioHost = defineComponent({
      setup() {
        studioApi = useRoomSync({
          roomId: ref('ss-test99'),
          isOverlayMode: ref(false),
          onOverlayHello: () => {
            helloCount += 1
          },
        })
        return () => null
      },
    })

    let overlayApi
    const OverlayHost = defineComponent({
      setup() {
        overlayApi = useRoomSync({
          roomId: ref('ss-test99'),
          isOverlayMode: ref(true),
          onRemoteState: (data) => {
            receivedStates.push(data)
          },
        })
        return () => null
      },
    })

    const wStudio = mount(StudioHost)
    const wOverlay = mount(OverlayHost)

    expect(sockets).toHaveLength(2)
    const studioSock = sockets[0]
    const overlaySock = sockets[1]

    studioSock.triggerOpenAndConnack()
    overlaySock.triggerOpenAndConnack()

    expect(studioApi.syncStatus.value).toBe('connected')
    expect(overlayApi.syncStatus.value).toBe('connected')

    // Studio publishes state
    studioApi.publishState({ words: ['halo', 'dunia'], isListening: true })
    vi.advanceTimersByTime(20)

    // Find the PUBLISH packet sent by studioSock
    const publishedFrames = studioSock.sent.filter((frame) => (frame[0] >> 4) === 3)
    expect(publishedFrames).toHaveLength(1)

    const parsed = parseMqttPackets(publishedFrames[0]).packets[0]
    expect(parsed.topic).toBe('streamsubs/v1/ss-test99/state')

    // Deliver twice to verify seq deduplication
    overlaySock.deliverPublish(parsed.topic, parsed.message)
    overlaySock.deliverPublish(parsed.topic, parsed.message)

    expect(receivedStates).toHaveLength(1)
    expect(receivedStates[0].words).toEqual(['halo', 'dunia'])
    expect(helloCount).toBeGreaterThanOrEqual(1)

    wStudio.unmount()
    wOverlay.unmount()
  })
})
