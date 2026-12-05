import { useId, useState } from 'react'
import { appConfig } from '@/api/config'
import { Button } from '@/components/ui'
import { WhatsAppIcon } from '@/components/icons'

/** Bottom-right “Chat with us” → WhatsApp ASAP. No Meta secrets in the browser. */
export function WhatsAppLauncher() {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className={`wa-launcher ${open ? 'open' : ''}`}>
      {open ? (
        <section id={panelId} className="wa-panel" aria-label="Chat with us on WhatsApp">
          <header className="wa-panel-header">
            <div>
              <h2 className="display-font">Chat with us</h2>
              <p className="subtext tiny">WhatsApp · opens outside this app</p>
            </div>
            <Button
              variant="ghost"
              type="button"
              aria-label="Minimize chat panel"
              onClick={() => setOpen(false)}
            >
              Close
            </Button>
          </header>
          <p className="subtext">
            Continue with <strong>{appConfig.whatsappDisplayName}</strong> on WhatsApp.
            You will leave the web experience for a secure handoff link.
          </p>
          <a
            className="btn btn-primary wa-link btn-glow"
            href={appConfig.whatsappHandoffUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon className="wa-icon" />
            Open WhatsApp
          </a>
        </section>
      ) : null}

      <button
        type="button"
        className="wa-fab"
        aria-expanded={open}
        aria-controls={panelId}
        data-tour-target="whatsapp"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? (
          'Close'
        ) : (
          <>
            <WhatsAppIcon className="wa-icon" />
            <span>Chat with us</span>
          </>
        )}
      </button>
    </div>
  )
}
