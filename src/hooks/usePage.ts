import { useSyncExternalStore } from 'react'
function subscribe(update: () => void) {
  window.addEventListener('hashchange', update)
  return () => window.removeEventListener('hashchange', update)
}
export function usePage() {
  return useSyncExternalStore(subscribe, () => location.hash.slice(1) || 'explore')
}
