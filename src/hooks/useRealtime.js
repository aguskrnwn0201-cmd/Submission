import { useEffect, useMemo, useRef } from 'react'
import Echo from 'laravel-echo'
import Pusher from 'pusher-js'

let echo = null

function getEcho() {
  if (echo) return echo

  const key = import.meta.env.VITE_PUSHER_APP_KEY || import.meta.env.VITE_REVERB_APP_KEY
  if (!key) return null

  try {
    window.Pusher = Pusher
    echo = new Echo({
      broadcaster: 'pusher',
      key,
      wsHost: import.meta.env.VITE_PUSHER_HOST || import.meta.env.VITE_REVERB_HOST,
      wsPort: Number(import.meta.env.VITE_PUSHER_PORT || import.meta.env.VITE_REVERB_PORT || 80),
      wssPort: Number(import.meta.env.VITE_PUSHER_PORT || import.meta.env.VITE_REVERB_PORT || 443),
      cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || 'mt1',
      forceTLS: String(import.meta.env.VITE_PUSHER_SCHEME || import.meta.env.VITE_REVERB_SCHEME || 'https') === 'https',
      enabledTransports: ['ws', 'wss'],
    })
  } catch (error) {
    console.error('Error initializing Echo:', error)
  }

  return echo
}

export function useRealtime({ channels = [], events = [], enabled = true, onEvent, onReconnect }) {
  const callbackRef = useRef(onEvent)
  const reconnectRef = useRef(onReconnect)

  useEffect(() => { callbackRef.current = onEvent }, [onEvent])
  useEffect(() => { reconnectRef.current = onReconnect }, [onReconnect])

  const channelKey = channels.join('|')
  const eventKey = events.join('|')
  const channelNames = useMemo(() => channelKey ? channelKey.split('|') : [], [channelKey])
  const eventNames = useMemo(() => eventKey ? eventKey.split('|') : [], [eventKey])

  useEffect(() => {
    if (!enabled) return undefined

    const subscriptions = []
    const client = getEcho()

    if (client) {
      channelNames.forEach((channelName) => {
        const channel = client.channel(channelName)
        subscriptions.push({ channelName, channel })
        eventNames.forEach((eventName) => {
          channel.listen(`.${eventName}`, (payload) => callbackRef.current?.(eventName, payload))
        })
      })
    }

    function handleVisibility() {
      if (document.visibilityState === 'visible') reconnectRef.current?.()
    }

    function handleFocus() {
      reconnectRef.current?.()
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', handleFocus)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', handleFocus)
      subscriptions.forEach(({ channelName, channel }) => {
        eventNames.forEach((eventName) => channel.stopListening(`.${eventName}`))
        client?.leave(channelName)
      })
    }
  }, [channelNames, eventNames, enabled])
}
