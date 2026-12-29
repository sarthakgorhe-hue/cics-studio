import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import {
  Check,
  ChevronDown,
  Hash,
  Keyboard,
  LockKeyhole,
  MessageSquareText,
  Minus,
  RectangleHorizontal,
  TextCursorInput,
  Type,
  X,
} from 'lucide-react'
import { type Kind } from './model'

export const icons = {
  label: Type,
  input: TextCursorInput,
  output: RectangleHorizontal,
  numeric: Hash,
  password: LockKeyhole,
  line: Minus,
  key: Keyboard,
  message: MessageSquareText,
}
export function KindIcon({ kind }: { kind: Kind }) {
  const Icon = icons[kind]
  return (
    <span className={'kind-icon ' + kind}>
      <Icon size={17} />
    </span>
  )
}
export function IconButton({
  title,
  children,
  className = '',
  ...props
}: ComponentProps<'button'> & { title: string }) {
  return (
    <button
      type="button"
      className={'icon-btn ' + className}
      aria-label={title}
      title={title}
      {...props}
    >
      {children}
    </button>
  )
}
export function NumberBox({
  value,
  label,
  min,
  max,
  onEdit,
  disabled = false,
}: {
  value: number
  label: string
  min: number
  max: number
  onEdit: (v: number) => void
  disabled?: boolean
}) {
  const [s, set] = useState('' + value)
  useEffect(() => set('' + value), [value])
  return (
    <label className="control">
      {label}
      <input
        type="number"
        value={s}
        disabled={disabled}
        min={min}
        max={max}
        onChange={(e) => {
          set(e.target.value)
          if (e.target.validity.valid && e.target.value) onEdit(+e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        onBlur={() => set(String(value))}
      />
    </label>
  )
}
export function Select<T extends string>({
  label,
  value,
  values,
  onEdit,
  before,
}: {
  label: string
  value: T
  values: Record<T, string>
  onEdit: (v: T) => void
  before?: ReactNode
}) {
  return (
    <label className="control">
      {label}
      <div className={'select ' + (before ? 'with-icon' : '')}>
        {before}
        <select aria-label={label} value={value} onChange={(e) => onEdit(e.target.value as T)}>
          {Object.entries(values).map(([k, v]) => (
            <option key={k} value={k}>
              {String(v)}
            </option>
          ))}
        </select>
        <ChevronDown size={15} />
      </div>
    </label>
  )
}
export function Toggle({
  label,
  hint,
  value,
  onEdit,
}: {
  label: string
  hint: string
  value: boolean
  onEdit: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      className="toggle"
      onClick={() => onEdit(!value)}
    >
      <span>
        {label} <small>{hint}</small>
      </span>
      <i />
    </button>
  )
}
export function CheckBox({ value }: { value: boolean }) {
  return (
    <span className={'checkbox ' + (value ? 'selected' : '')}>
      {value && <Check size={14} strokeWidth={3} />}
    </span>
  )
}
export function Modal({
  children,
  title,
  close,
  styleName = '',
}: {
  children: ReactNode
  title: string
  close: () => void
  styleName?: string
}) {
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={title} className={'modal ' + styleName}>
        <header>
          <h2>{title}</h2>
          <IconButton title="Close" onClick={close}>
            <X />
          </IconButton>
        </header>
        {children}
      </section>
    </div>
  )
}
