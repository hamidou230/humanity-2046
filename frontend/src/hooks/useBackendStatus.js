import { useEffect, useState } from 'react'
import { api } from '../services/api'

/** 'checking' | 'online' | 'offline' — checked once when the component mounts. */
export function useBackendStatus() {
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    const controller = new AbortController()
    api
      .health({ signal: controller.signal })
      .then((data) => setStatus(data?.status === 'ok' ? 'online' : 'offline'))
      .catch(() => {
        if (!controller.signal.aborted) setStatus('offline')
      })
    return () => controller.abort()
  }, [])

  return status
}
