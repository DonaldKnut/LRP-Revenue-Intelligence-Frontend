import clsx from 'clsx'
import type { ToastItem } from './types'

const ICONS: Record<ToastItem['tone'], string> = {
  info: 'ⓘ',
  success: '✓',
  warning: '!',
  danger: '✕',
}

const TONES: Record<ToastItem['tone'], { border: string; icon: string }> = {
  info: {
    border: 'border-sky-300/60 dark:border-sky-500/30',
    icon: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  },
  success: {
    border: 'border-emerald-300/60 dark:border-emerald-500/30',
    icon: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  warning: {
    border: 'border-amber-300/60 dark:border-amber-500/30',
    icon: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  danger: {
    border: 'border-rose-300/60 dark:border-rose-500/30',
    icon: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  },
}

export function ToastViewport({
  items,
  onDismiss,
}: {
  items: ToastItem[]
  onDismiss: (id: string) => void
}) {
  if (items.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[120] flex flex-col-reverse gap-2.5 sm:left-auto sm:right-4 sm:w-[min(380px,calc(100vw-2rem))]"
      aria-live="polite"
      aria-relevant="additions"
    >
      {items.map((toast) => {
        const tone = TONES[toast.tone]
        return (
          <div
            key={toast.id}
            role={toast.tone === 'danger' ? 'alert' : 'status'}
            className={clsx(
              'pointer-events-auto grid grid-cols-[auto_1fr_auto] items-start gap-3 rounded-2xl border bg-white/95 p-3.5 shadow-xl backdrop-blur dark:bg-night-850/95',
              tone.border,
            )}
          >
            <span
              aria-hidden
              className={clsx(
                'grid h-7 w-7 place-items-center rounded-full text-xs font-bold',
                tone.icon,
              )}
            >
              {ICONS[toast.tone]}
            </span>
            <div className="min-w-0 space-y-0.5">
              {toast.title ? (
                <strong className="block text-xs font-semibold text-stone-900 dark:text-night-100">
                  {toast.title}
                </strong>
              ) : null}
              <p className="m-0 text-sm leading-snug text-stone-600 dark:text-night-300">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(toast.id)}
              className="h-7 w-7 rounded-lg text-lg leading-none text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 dark:text-night-300 dark:hover:bg-night-800 dark:hover:text-night-100"
            >
              ×
            </button>
          </div>
        )
      })}
    </div>
  )
}
