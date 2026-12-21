import { useSyncExternalStore } from 'react'

const query = '(max-width: 760px)'

export function useIsMobile(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => { m.removeEventListener('change', cb) }
    },
    () => matchMedia(query).matches,
  )
}
