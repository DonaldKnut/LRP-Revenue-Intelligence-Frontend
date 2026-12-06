import { useId, useState } from 'react'
import { appConfig } from '@/api/config'
import { WhatsAppIcon } from '@/components/icons'

/** Bottom-right “Chat with us” → WhatsApp handoff. No Meta secrets in the browser. */
export function WhatsAppLauncher() {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-3">
      {open ? (
        <section
          id={panelId}
          aria-label="Chat with us on WhatsApp"
          className="w-[min(340px,calc(100vw-2.5rem))] rounded-2xl border border-stone-200 bg-white p-4 text-stone-900 shadow-xl dark:border-night-700 dark:bg-night-850 dark:text-night-100"
        >
          <header className="mb-2 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight">
                Chat with us
              </h2>
              <p className="text-xs text-stone-500 dark:text-night-300">
                WhatsApp · opens outside this app
              </p>
            </div>
            <button
              type="button"
              aria-label="Minimize chat panel"
              onClick={() => setOpen(false)}
              className="rounded-md px-2 py-1 text-sm text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 dark:text-night-300 dark:hover:bg-night-800 dark:hover:text-night-100"
            >
              Close
            </button>
          </header>
          <p className="mb-3 text-sm leading-relaxed text-stone-600 dark:text-night-300">
            Continue with{' '}
            <strong className="font-semibold text-stone-900 dark:text-night-100">
              {appConfig.whatsappDisplayName}
            </strong>{' '}
            on WhatsApp. You will leave the web experience for a secure handoff
            link.
          </p>
          <a
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-strong"
            href={appConfig.whatsappHandoffUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Open WhatsApp
          </a>
        </section>
      ) : null}

      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-brand-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        aria-expanded={open}
        aria-controls={panelId}
        data-tour-target="whatsapp"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          'Close'
        ) : (
          <>
            <WhatsAppIcon className="h-4 w-4" />
            <span>Chat with us</span>
          </>
        )}
      </button>
    </div>
  )
}
