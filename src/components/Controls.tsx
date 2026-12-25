import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
export function Choice({
  label,
  value,
  choices,
  set,
  icon,
}: {
  label: string
  value: string
  choices: string[]
  set: (s: string) => void
  icon?: ReactNode
}) {
  return (
    <label>
      {label}
      <span className="field">
        {icon}
        <select aria-label={label} value={value} onChange={(e) => set(e.target.value)}>
          {choices.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </span>
    </label>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="stack">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
