import { useState } from 'react'
import type { QualitySetting } from '@mapplsworld/immersive'
export function useSceneQuality() {
  const [quality, set] = useState<QualitySetting>(() => {
    const saved = localStorage.getItem('slotpilot.quality')
    return saved === 'high' || saved === 'medium' || saved === 'low' || saved === 'ultra'
      ? saved
      : 'auto'
  })
  function select(next: QualitySetting) {
    set(next)
    localStorage.setItem('slotpilot.quality', next)
  }
  return [quality, select] as const
}
