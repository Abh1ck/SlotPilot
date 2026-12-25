import { usePitch, setPitch } from '../services/journey'
export function Perspective({
  mode,
  choose,
  preview = false,
}: {
  mode?: string
  preview?: boolean
  choose?: (mode: '2d' | '3d' | 'immersive') => void
}) {
  const pitch = usePitch()
  return (
    <div className="perspective" role="group" aria-label="Map perspective">
      <button
        aria-pressed={mode ? mode === '2d' : !pitch}
        onClick={() => (choose ? choose('2d') : setPitch(false))}
      >
        2D{choose && <small>{preview ? 'Preview' : 'GPS'}</small>}
      </button>
      <button
        aria-pressed={mode ? mode === '3d' : pitch}
        title="Pitched map with buildings where available"
        onClick={() => (choose ? choose('3d') : setPitch(true))}
      >
        3D{choose && <small>{preview ? 'Preview' : 'GPS'}</small>}
      </button>
      {choose && (
        <button aria-pressed={mode === 'immersive'} onClick={() => choose('immersive')}>
          Immersive<small>Demo</small>
        </button>
      )}
      {!choose && pitch && <small>Pitch</small>}
    </div>
  )
}
