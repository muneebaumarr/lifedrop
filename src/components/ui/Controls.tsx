import { AlertCircle, Inbox, LoaderCircle, X } from 'lucide-react'
import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'

export function Button({ className = '', tone = 'primary', type = 'button', ...props }: ComponentProps<'button'> & { tone?: 'primary' | 'secondary' | 'danger' }) {
  return <button type={type} className={`button button-${tone} ${className}`} {...props} />
}

export function ButtonLink({ className = '', tone = 'primary', ...props }: ComponentProps<typeof Link> & { tone?: 'primary' | 'secondary' }) {
  return <Link className={`button button-${tone} ${className}`} {...props} />
}

export function Input({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return <label className="field">{label}<input className="control" {...props} /></label>
}

export function Select({ label, children, ...props }: ComponentProps<'select'> & { label: string }) {
  return <label className="field">{label}<select className="control" {...props}>{children}</select></label>
}

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`surface ${className}`} {...props} />
}

export function Modal({ title, close, children }: { title: string; close(): void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog ref={dialog} aria-labelledby={id} className="modal" onCancel={(event) => { event.preventDefault(); close() }}>
      <div className="flex items-start justify-between gap-4">
        <h2 id={id}>{title}</h2>
        <button type="button" className="icon-button" onClick={close} aria-label="Close dialog"><X size={20} /></button>
      </div>
      {children}
    </dialog>
  )
}

export function ConfirmationDialog({ title, message, action, close, confirm, danger }: {
  title: string; message: string; action: string; close(): void; confirm(): void; danger?: boolean
}) {
  return <Modal title={title} close={close}>
    <p className="mt-3">{message}</p>
    <div className="mt-6 flex flex-wrap justify-end gap-3">
      <Button tone="secondary" onClick={close}>Go back</Button>
      <Button tone={danger ? 'danger' : 'primary'} onClick={confirm}>{action}</Button>
    </div>
  </Modal>
}

export function AvailabilityToggle({ value, onChange }: { value: boolean; onChange(value: boolean): void }) {
  return <label className="switch-label">
    <input type="checkbox" role="switch" checked={value} onChange={(event) => onChange(event.target.checked)} />
    <span className="switch-track" aria-hidden="true" />
    Available to donate
  </label>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="state"><Inbox aria-hidden="true" /><h3>{title}</h3>{children && <p>{children}</p>}</div>
}

export function LoadingState({ children = 'Loading…' }: { children?: ReactNode }) {
  return <div role="status" className="state"><LoaderCircle className="animate-spin" aria-hidden="true" />{children}</div>
}

export function ErrorState({ children }: { children: ReactNode }) {
  return <div className="error-state" role="alert"><AlertCircle size={18} aria-hidden="true" /> <span>{children}</span></div>
}
