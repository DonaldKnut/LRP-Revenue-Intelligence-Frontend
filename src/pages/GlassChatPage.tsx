import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { appConfig } from '@/api/config'
import { lrpApi } from '@/api/lrpApi'
import type { AnalyticsQueryResponse } from '@/api/types'
import { useAuth } from '@/auth/AuthContext'
import { LOGO_URL } from '@/lib/brand'
import { loadSidebarState, saveSidebarState } from '@/lib/chatLayout'
import {
  getGuestQuestionsRemaining,
  GUEST_QUESTION_LIMIT,
  incrementGuestQuestionCount,
  THINKING_STAGES,
} from '@/lib/guestChat'
import { formatDateTime, formatMoney, roleLabel } from '@/lib/phone'
import { chatQuestionSchema } from '@/lib/validation'
import { errorMessage } from '@/toast/errorMessage'
import { useToast } from '@/toast/ToastContext'
import {
  BuildingIcon,
  BookOpenIcon,
  ChartIcon,
  DashboardIcon,
  LogInIcon,
  MapPinIcon,
  MoonIcon,
  PaletteIcon,
  PanelLeftIcon,
  PencilIcon,
  QueryIcon,
  ShieldIcon,
  SettingsIcon,
  SendIcon,
  SparkIcon,
  SunIcon,
  UserCircleIcon,
} from '@/components/icons'
import { LinkChips, renderSmartText } from '@/lib/richText'
import { useTheme } from '@/theme/ThemeContext'

const TOUR_STEPS = [
  {
    target: 'header',
    title: 'Your revenue workspace',
    description: 'A focused space for asking questions and exploring your agency’s revenue data.',
  },
  {
    target: 'workspace',
    title: 'Move around your workspace',
    description: 'Open your dashboard, explore geographic results, and review forecasts from here.',
  },
  {
    target: 'composer',
    title: 'Ask in your own words',
    description: 'Type a question about revenue or collections. Sign in to run a query.',
  },
  {
    target: 'examples',
    title: 'Start with an example',
    description: 'Choose a suggested question to see the kinds of analysis available.',
  },
  {
    target: 'tax-guide',
    title: 'Get practical tax guidance',
    description: 'Learn how public revenue is used, choose a guide for your situation, and follow official payment steps.',
  },
  {
    target: 'guide',
    title: 'Read results with confidence',
    description: 'Answers include the metric, reporting period, source, and data freshness.',
  },
  {
    target: 'whatsapp',
    title: 'Need a hand?',
    description: 'Open a secure WhatsApp handoff to contact the LRP team.',
  },
]

type ChatItem = {
  id: string
  role: 'user' | 'assistant'
  text: string
  payload?: AnalyticsQueryResponse
  at: string
}

const NAV_GROUPS = [
  {
    label: 'Workspace',
    links: [
      { to: '/chat', end: true, label: 'Assistant', icon: SparkIcon },
      { to: '/app', end: true, label: 'Dashboard', icon: DashboardIcon },
    ],
  },
  {
    label: 'Explore',
    links: [
      { to: '/app/geography', end: false, label: 'Geography', icon: MapPinIcon },
      { to: '/app/assistant', end: false, label: 'NL queries', icon: QueryIcon },
      { to: '/app/insights', end: false, label: 'Forecasts', icon: ChartIcon },
    ],
  },
]

const CARDS = [
  {
    eyebrow: 'REVENUE',
    title: 'Revenue snapshot',
    sub: 'See total revenue for a recent period',
    prompt: 'Summarize total revenue for the last 30 days',
  },
  {
    eyebrow: 'GEOGRAPHY',
    title: 'Compare locations',
    sub: 'Explore revenue by local government area',
    prompt: 'Show revenue by LGA for the last 30 days',
  },
  {
    eyebrow: 'COLLECTIONS',
    title: 'Review collection activity',
    sub: 'Count collections recorded this year',
    prompt: 'How many collections this year?',
  },
]

const TAX_PATHS = {
  individual:
    'Start with the obligation and assessment shown for you in the official LIRS portal. If the tax type or amount is unclear, confirm it with LIRS before paying.',
  employee:
    'Review any tax deductions with your employer and ask for an official breakdown or remittance evidence. Confirm any personal filing or payment step with LIRS.',
  business:
    'Use the business details and official assessment shown in LIRS eTax. Confirm the legal entity, tax type, period, amount, and named payee before payment.',
}

const PAYMENT_STEPS = [
  {
    title: 'Start at LIRS eTax',
    detail: 'Use the official portal and follow its sign-in or registration prompts.',
  },
  {
    title: 'Review your assessment',
    detail: 'Confirm the tax type and period shown for your situation.',
  },
  {
    title: 'Verify the payee',
    detail: 'Match the taxpayer, amount, and authority named on the assessment.',
  },
  {
    title: 'Pay and keep proof',
    detail: 'Use a portal-listed option, save the receipt, and check its status.',
  },
]

export function GlassChatPage() {
  const { user, isAuthenticated, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const threadEndRef = useRef<HTMLDivElement>(null)
  const [dock, setDock] = useState(() => loadSidebarState())
  const tourStartDock = useRef(dock)
  const leftCollapsed = dock.leftCollapsed
  const rightCollapsed = dock.rightCollapsed
  const [question, setQuestion] = useState('')
  const [items, setItems] = useState<ChatItem[]>([])
  const [busy, setBusy] = useState(false)
  const [sidebarPanel, setSidebarPanel] = useState<'profile' | 'settings' | null>(
    null,
  )
  const [guestRemaining, setGuestRemaining] = useState(() =>
    getGuestQuestionsRemaining(),
  )
  const [thinkingLabel, setThinkingLabel] = useState<string | null>(null)
  const [authGateOpen, setAuthGateOpen] = useState(false)
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [taxAudience, setTaxAudience] = useState<
    keyof typeof TAX_PATHS
  >('individual')
  const [tourStep, setTourStep] = useState<number | null>(() =>
    localStorage.getItem('lrp-chat-tour-complete') ? null : 0,
  )
  const [tourTarget, setTourTarget] = useState<{
    top: number
    left: number
    width: number
    height: number
  } | null>(null)

  const empty = items.length === 0
  const displayName = user ? `${user.firstName} ${user.lastName}` : 'Guest'

  const activity = useMemo(
    () => ({
      messages: items.filter((i) => i.role === 'user').length,
      responses: items.filter((i) => i.role === 'assistant').length,
    }),
    [items],
  )

  function setLeftCollapsed(next: boolean | ((v: boolean) => boolean)) {
    setDock((prev) => {
      const leftCollapsed =
        typeof next === 'function' ? next(prev.leftCollapsed) : next
      const state = { ...prev, leftCollapsed }
      saveSidebarState(state)
      return state
    })
  }

  function setRightCollapsed(next: boolean | ((v: boolean) => boolean)) {
    setDock((prev) => {
      const rightCollapsed =
        typeof next === 'function' ? next(prev.rightCollapsed) : next
      const state = { ...prev, rightCollapsed }
      saveSidebarState(state)
      return state
    })
  }

  useEffect(() => {
    if (!empty) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [items, busy, empty])

  useEffect(() => {
    if (isAuthenticated) {
      setGuestRemaining(GUEST_QUESTION_LIMIT)
    } else {
      setGuestRemaining(getGuestQuestionsRemaining())
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!sidebarPanel && !authGateOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [sidebarPanel, authGateOpen])

  useEffect(() => {
    if (tourStep === null) return
    const targetName = TOUR_STEPS[tourStep]?.target
    let revealTarget = targetName === 'tax-guide'

    let frame = 0
    function updateTarget() {
      const target = document.querySelector<HTMLElement>(
        `[data-tour-target="${targetName}"]`,
      )
      if (!target) {
        setTourTarget(null)
        return
      }
      if (revealTarget) {
        revealTarget = false
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
      const rect = target.getBoundingClientRect()
      setTourTarget({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      })
    }
    function scheduleUpdate() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(updateTarget)
    }
    scheduleUpdate()
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('scroll', scheduleUpdate, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('scroll', scheduleUpdate, true)
    }
  }, [tourStep, leftCollapsed, rightCollapsed])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      if (typing) return

      if (e.key === '[' || (e.key.toLowerCase() === 'b' && (e.metaKey || e.ctrlKey))) {
        e.preventDefault()
        setLeftCollapsed((v) => !v)
      }
      if (e.key === ']') {
        e.preventDefault()
        setRightCollapsed((v) => !v)
      }
      if (e.key === 'Escape') {
        setSidebarPanel(null)
        setAuthGateOpen(false)
        setEditingMessageId(null)
        setQuestion('')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function ask(
    raw: string,
    options: { replaceMessageId?: string } = {},
  ) {
    const parsed = chatQuestionSchema.safeParse({ question: raw })
    if (!parsed.success) {
      toast.warning(parsed.error.issues[0]?.message ?? 'Invalid question')
      return
    }

    const isEdit = Boolean(options.replaceMessageId)

    if (!isAuthenticated && !isEdit) {
      const remaining = getGuestQuestionsRemaining()
      if (remaining <= 0) {
        setAuthGateOpen(true)
        toast.info(
          `You’ve used your ${GUEST_QUESTION_LIMIT} free questions. Sign in to continue.`,
          'Continue with an account',
        )
        return
      }
    }

    setQuestion('')
    setEditingMessageId(null)
    const q = parsed.data.question
    const userMessageId = options.replaceMessageId ?? crypto.randomUUID()

    setItems((prev) => {
      if (options.replaceMessageId) {
        const idx = prev.findIndex((item) => item.id === options.replaceMessageId)
        if (idx >= 0) {
          return [
            ...prev.slice(0, idx),
            {
              id: userMessageId,
              role: 'user' as const,
              text: q,
              at: new Date().toISOString(),
            },
          ]
        }
      }
      return [
        ...prev,
        {
          id: userMessageId,
          role: 'user' as const,
          text: q,
          at: new Date().toISOString(),
        },
      ]
    })
    setBusy(true)
    setThinkingLabel(THINKING_STAGES[0])
    let stageTimer: number | undefined
    let stageIndex = 0
    stageTimer = window.setInterval(() => {
      stageIndex = Math.min(stageIndex + 1, THINKING_STAGES.length - 1)
      setThinkingLabel(THINKING_STAGES[stageIndex])
    }, 700)

    try {
      const payload = isAuthenticated
        ? await lrpApi.analyticsQuery({ question: q })
        : await lrpApi.guestAnalyticsQuery({ question: q })

      if (!isAuthenticated && !isEdit) {
        const used = incrementGuestQuestionCount()
        const left = Math.max(0, GUEST_QUESTION_LIMIT - used)
        setGuestRemaining(left)
        if (left <= 0) {
          setAuthGateOpen(true)
          toast.warning(
            'That was your last free question. Sign in to continue.',
            'Sign in',
          )
        } else {
          toast.info(
            `${left} free question${left === 1 ? '' : 's'} left.`,
            'Guest',
          )
        }
      }

      setItems((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: assistantText(payload),
          payload,
          at: new Date().toISOString(),
        },
      ])
      if (payload.requiresAuth && !isAuthenticated) {
        setAuthGateOpen(true)
        toast.info(
          'Personal records need a signed-in workspace.',
          'Sign in to continue',
        )
      } else if (payload.kind === 'unsupported') {
        toast.info(
          payload.message ?? 'That one is outside what I can measure here — happy to try another angle.',
          'Let’s try another way',
        )
      }
    } catch (err) {
      toast.error(errorMessage(err, 'Request failed'), 'Assistant')
    } finally {
      if (stageTimer) window.clearInterval(stageTimer)
      setThinkingLabel(null)
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void ask(question, {
      replaceMessageId: editingMessageId ?? undefined,
    })
  }

  function startEdit(item: ChatItem) {
    if (busy || item.role !== 'user') return
    setEditingMessageId(item.id)
    setQuestion(item.text)
    toast.info('Edit your question, then send again.', 'Edit')
  }

  function newChat() {
    setItems([])
    setQuestion('')
    setEditingMessageId(null)
    toast.info('Started a new conversation.', 'New chat')
  }

  function finishTour() {
    localStorage.setItem('lrp-chat-tour-complete', 'true')
    setTourStep(null)
    setTourTarget(null)
    setLeftCollapsed(tourStartDock.current.leftCollapsed)
    setRightCollapsed(tourStartDock.current.rightCollapsed)
  }

  function moveTour(next: number) {
    if (next >= TOUR_STEPS.length) {
      finishTour()
      return
    }
    if (TOUR_STEPS[next]?.target === 'workspace') setLeftCollapsed(false)
    if (TOUR_STEPS[next]?.target === 'guide') setRightCollapsed(false)
    setTourTarget(null)
    setTourStep(next)
  }

  function toggleSidebarPanel(panel: 'profile' | 'settings') {
    if (leftCollapsed) setLeftCollapsed(false)
    setSidebarPanel((current) => (current === panel ? null : panel))
  }

  function startTour() {
    tourStartDock.current = dock
    setTourTarget(null)
    setTourStep(0)
  }

  return (
    <div
      className={`glass-app ${leftCollapsed ? 'left-collapsed' : ''} ${rightCollapsed ? 'right-collapsed' : ''} ${empty ? 'is-empty' : 'has-thread'}`}
    >
      <div className="glass-bg" aria-hidden />

      <button
        type="button"
        className="glass-scrim"
        aria-label="Close panels"
        onClick={() => {
          setLeftCollapsed(true)
          setRightCollapsed(true)
        }}
      />

      <aside className="glass-left" aria-label="Primary">
        <div className="glass-left-inner">
          <div className={`glass-brand-row ${leftCollapsed ? 'is-collapsed' : ''}`}>
            <img src={LOGO_URL} alt="" className="glass-logo" />
            {!leftCollapsed ? (
              <span className="glass-brand-text">{appConfig.appName}</span>
            ) : null}
            <button
              type="button"
              className="glass-sidebar-collapse"
              aria-label={leftCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={leftCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setLeftCollapsed((v) => !v)}
            >
              <PanelLeftIcon className={`glass-action-icon ${leftCollapsed ? 'is-collapsed' : ''}`} />
            </button>
          </div>

          {!leftCollapsed ? (
            <section className="glass-agency-card" aria-label="Agency workspace">
              <div className="glass-agency-card-top">
                <img src={LOGO_URL} alt="" className="glass-agency-mark" />
                <span className="glass-agency-kicker">AGENCY WORKSPACE</span>
              </div>
              <strong>{user?.agency.name ?? user?.agency.code ?? 'Guest access'}</strong>
              <span>
                {user
                  ? `${user.geographicPermissions.length} geographic permissions`
                  : 'Sign in to view your agency data'}
              </span>
            </section>
          ) : null}

          <nav
            className="glass-nav"
            aria-label="Workspace"
            data-tour-target="workspace"
          >
            {NAV_GROUPS.map((group) => (
              <div className="glass-nav-group" key={group.label}>
                {!leftCollapsed ? (
                  <p className="glass-section-label">{group.label}</p>
                ) : null}
                {group.links.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `glass-nav-item ${isActive ? 'active' : ''}`
                    }
                    title={item.label}
                  >
                    <item.icon className="glass-nav-icon" />
                    {!leftCollapsed ? <span>{item.label}</span> : null}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          <div className={`glass-sidebar-footer ${leftCollapsed ? 'is-collapsed' : ''}`}>
            {!leftCollapsed ? <span className="glass-sidebar-footer-label">YOUR ACCOUNT</span> : null}
            {isAuthenticated ? (
              <button
                type="button"
                className={`glass-account-button ${sidebarPanel === 'profile' ? 'active' : ''}`}
                title={displayName}
                aria-label="Open profile"
                aria-expanded={sidebarPanel === 'profile'}
                aria-controls="glass-account-modal"
                onClick={() => toggleSidebarPanel('profile')}
              >
                <span className="glass-account-mark" aria-hidden>
                  <img src={LOGO_URL} alt="" />
                </span>
                {!leftCollapsed ? (
                  <span className="glass-account-copy">
                    <strong>{displayName}</strong>
                    <span>{user?.agency.name ?? user?.agency.code}</span>
                  </span>
                ) : null}
                {!leftCollapsed ? <span className="glass-account-chevron">⌄</span> : null}
              </button>
            ) : (
              <Link
                to="/login"
                state={{ from: '/chat' }}
                className="glass-signin-card"
                title="Sign in to your workspace"
              >
                <span className="glass-signin-mark" aria-hidden>
                  <img src={LOGO_URL} alt="" />
                </span>
                {!leftCollapsed ? (
                  <span className="glass-signin-copy">
                    <strong>Sign in</strong>
                    <span>Open your agency workspace</span>
                  </span>
                ) : null}
                {!leftCollapsed ? (
                  <span className="glass-signin-action" aria-hidden>
                    <LogInIcon className="glass-action-icon" />
                  </span>
                ) : null}
              </Link>
            )}
            <div className="glass-sidebar-tools" role="group" aria-label="Account and preferences">
              <button
                type="button"
                className={`glass-tool-button ${sidebarPanel === 'profile' ? 'active' : ''}`}
                title="Profile"
                aria-label="Profile"
                aria-expanded={sidebarPanel === 'profile'}
                aria-controls="glass-account-modal"
                onClick={() => toggleSidebarPanel('profile')}
              >
                <span className="glass-tool-tile profile" aria-hidden>
                  <UserCircleIcon className="glass-action-icon" />
                </span>
                {!leftCollapsed ? (
                  <span className="glass-tool-copy">
                    <strong>Profile</strong>
                    <span>Account & agency</span>
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                className={`glass-tool-button ${sidebarPanel === 'settings' ? 'active' : ''}`}
                title="Settings"
                aria-label="Settings"
                aria-expanded={sidebarPanel === 'settings'}
                aria-controls="glass-account-modal"
                onClick={() => toggleSidebarPanel('settings')}
              >
                <span className="glass-tool-tile settings" aria-hidden>
                  <PaletteIcon className="glass-action-icon" />
                </span>
                {!leftCollapsed ? (
                  <span className="glass-tool-copy">
                    <strong>Settings</strong>
                    <span>Theme & preferences</span>
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="glass-center">
        <header
          className={`glass-center-top ${leftCollapsed ? 'is-left-docked' : ''} ${rightCollapsed ? 'is-right-docked' : ''}`}
        >
          <div className="glass-center-top-start">
            <button
              type="button"
              className={`glass-chip-btn desktop-dock ${leftCollapsed ? 'is-collapsed' : ''}`}
              title={leftCollapsed ? 'Expand workspace ([)' : 'Collapse workspace ([)'}
              aria-label={leftCollapsed ? 'Expand workspace menu' : 'Collapse workspace menu'}
              onClick={() => setLeftCollapsed((v) => !v)}
            >
              <PanelLeftIcon className={`glass-action-icon ${leftCollapsed ? 'is-collapsed' : ''}`} />
              {!leftCollapsed ? (
                <>
                  <span className="glass-dock-label">Workspace</span>
                  <kbd className="glass-kbd">[</kbd>
                </>
              ) : null}
            </button>
            <div className="glass-mobile-toggles">
              <button
                type="button"
                className="glass-chip-btn"
                aria-label="Toggle workspace menu"
                onClick={() => setLeftCollapsed((v) => !v)}
              >
                <PanelLeftIcon className="glass-action-icon" />
                <span className="glass-mobile-label">Menu</span>
              </button>
              <button
                type="button"
                className="glass-chip-btn"
                aria-label="Toggle answer guide"
                onClick={() => setRightCollapsed((v) => !v)}
              >
                <BookOpenIcon className="glass-action-icon" />
                <span className="glass-mobile-label">Guide</span>
              </button>
            </div>
          </div>
          <div className="glass-context" data-tour-target="header">
            <span className="glass-context-dot" aria-hidden />
            <span>Revenue intelligence</span>
            <span className="glass-context-divider" aria-hidden>/</span>
            <strong>Assistant</strong>
          </div>
          <div className="glass-center-top-end">
            <button
              type="button"
              className="glass-tour-trigger"
              aria-label="Take a tour"
              onClick={startTour}
            >
              <SparkIcon className="glass-action-icon" />
              <span>Take a tour</span>
            </button>
            <button
              type="button"
              className={`glass-chip-btn desktop-dock ${rightCollapsed ? 'is-collapsed' : ''}`}
              title={rightCollapsed ? 'Expand answer guide (])' : 'Collapse answer guide (])'}
              aria-label={rightCollapsed ? 'Expand answer guide' : 'Collapse answer guide'}
              onClick={() => setRightCollapsed((v) => !v)}
            >
              <BookOpenIcon className="glass-action-icon" />
              {!rightCollapsed ? (
                <>
                  <span className="glass-dock-label">Details</span>
                  <kbd className="glass-kbd">]</kbd>
                </>
              ) : null}
            </button>
          </div>
        </header>

        <div className="glass-center-scroll">
          {empty ? (
            <section className="glass-hero anim-fade-up">
              <div className="glass-hero-mark" aria-hidden>
                <SparkIcon />
              </div>
              <p className="glass-hero-eyebrow">Lagos Revenue Platform</p>
              <div className="glass-hero-illustration" aria-hidden>
                <svg viewBox="0 0 240 104" fill="none">
                  <path d="M22 81.5h196" stroke="#DCE8DE" strokeWidth="1.5" />
                  <path d="M38 81V57h18v24M73 81V43h18v38M108 81V54h18v27M143 81V30h18v51M178 81V18h18v63" fill="#DDF0E2" />
                  <path d="m31 63 40-17 35 10 36-25 43-12" stroke="#168150" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="185" cy="19" r="5" fill="#fff" stroke="#168150" strokeWidth="3" />
                  <path d="m178 22 7-7 7 3" stroke="#168150" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="glass-illustration-note">
                  <span className="glass-illustration-dot" />
                  Revenue trends
                  <strong>↗</strong>
                </span>
              </div>
              <h1>Make your next revenue decision.</h1>
              <p className="glass-hero-sub">
                Ask about your agency’s revenue metrics, or explore clear, practical tax guidance below.
              </p>
              {!isAuthenticated ? (
                <p className="glass-guest-quota" role="status">
                  {guestRemaining > 0
                    ? `${guestRemaining} free question${guestRemaining === 1 ? '' : 's'} left — then sign in for your agency.`
                    : 'Free questions used. Sign in to continue with your agency.'}
                </p>
              ) : null}

              <ComposerForm
                question={question}
                busy={busy}
                docked={false}
                editing={Boolean(editingMessageId)}
                dataTourTarget="composer"
                onChange={setQuestion}
                onSubmit={onSubmit}
              />

              <div
                className="glass-suggestions-heading"
                data-tour-target="examples"
              >
                <h2>Start with a question</h2>
                <span>
                  {isAuthenticated
                    ? 'Choose an example to explore'
                    : `${guestRemaining} of ${GUEST_QUESTION_LIMIT} free questions left`}
                </span>
              </div>
              <div className="glass-cards">
                {CARDS.map((c) => (
                  <button
                    key={c.title}
                    type="button"
                    className="glass-card"
                    onClick={() => void ask(c.prompt)}
                  >
                    <span className="glass-card-kicker">{c.eyebrow}</span>
                    <strong>{c.title}</strong>
                    <span>{c.sub}</span>
                    <span className="glass-card-arrow" aria-hidden>↗</span>
                  </button>
                ))}
              </div>
              <p className="glass-hero-footnote">
                {isAuthenticated
                  ? 'Revenue answers use approved agency data. Tax guidance is general—not a personal assessment.'
                  : `Up to ${GUEST_QUESTION_LIMIT} free questions on the demo catalog. Sign in for your agency.`}
              </p>

              <section className="glass-tax-companion" aria-labelledby="tax-guide-title" data-tour-target="tax-guide">
                <header className="glass-tax-heading">
                  <span className="glass-tax-eyebrow">LAGOS TAX & COMPLIANCE GUIDE</span>
                  <h2 id="tax-guide-title">Understand the why. Know your next step.</h2>
                  <p>
                    Learn how public revenue supports Lagos, find guidance for your situation,
                    and follow a safer route to official payment instructions.
                  </p>
                </header>

                <div className="glass-tax-grid">
                  <article className="glass-tax-card">
                    <span className="glass-tax-icon"><BuildingIcon /></span>
                    <h3>What does tax support?</h3>
                    <p>
                      Tax revenue contributes to shared public budgets for services such as
                      education, healthcare, roads and transport, sanitation, and public safety.
                      Current priorities and allocations are set in Lagos budget documents.
                    </p>
                    <span className="glass-tax-caption">A contribution to the city we share</span>
                  </article>

                  <article className="glass-tax-card">
                    <span className="glass-tax-icon"><BookOpenIcon /></span>
                    <h3>Find guidance for your situation</h3>
                    <div className="glass-tax-tabs" role="group" aria-label="Choose taxpayer situation">
                      <button
                        type="button"
                        aria-pressed={taxAudience === 'individual'}
                        className={taxAudience === 'individual' ? 'active' : ''}
                        onClick={() => setTaxAudience('individual')}
                      >
                        Individual
                      </button>
                      <button
                        type="button"
                        aria-pressed={taxAudience === 'employee'}
                        className={taxAudience === 'employee' ? 'active' : ''}
                        onClick={() => setTaxAudience('employee')}
                      >
                        Employee
                      </button>
                      <button
                        type="button"
                        aria-pressed={taxAudience === 'business'}
                        className={taxAudience === 'business' ? 'active' : ''}
                        onClick={() => setTaxAudience('business')}
                      >
                        Business
                      </button>
                    </div>
                    <p className="glass-tax-path-copy">{TAX_PATHS[taxAudience]}</p>
                    <a
                      className="glass-tax-link"
                      href="https://etax.lirs.net/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit official LIRS eTax <span aria-hidden>↗</span>
                    </a>
                  </article>

                  <article className="glass-tax-card glass-payment-card">
                    <div className="glass-tax-card-heading">
                      <span className="glass-tax-icon"><ShieldIcon /></span>
                      <div>
                        <h3>Pay with confidence</h3>
                        <p>Use the authority and payment route shown on your official assessment.</p>
                      </div>
                    </div>
                    <ol className="glass-payment-steps">
                      {PAYMENT_STEPS.map((step, index) => (
                        <li key={step.title}>
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          <div>
                            <strong>{step.title}</strong>
                            <p>{step.detail}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                    <div className="glass-tax-safety">
                      <ShieldIcon />
                      <p>
                        Never pay to a personal account or use an LRP Profile ID as a tax
                        number or payment reference. Verify unclear instructions with LIRS.
                      </p>
                    </div>
                  </article>
                </div>
              </section>
            </section>
          ) : (
            <section className="glass-thread anim-fade-up">
              {items.map((item) => (
                <article
                  key={item.id}
                  className={`glass-msg ${item.role} ${editingMessageId === item.id ? 'is-editing' : ''}`}
                >
                  {item.role === 'assistant' ? (
                    <img src={LOGO_URL} alt="" className="glass-avatar" />
                  ) : (
                    <div className="glass-avatar user">{displayName[0]}</div>
                  )}
                  <div className="glass-bubble">
                    <p>
                      {item.role === 'assistant'
                        ? renderSmartText(item.text)
                        : item.text}
                    </p>
                    {item.payload?.kind === 'result' ? (
                      <ResultMeta payload={item.payload} />
                    ) : null}
                    {item.role === 'assistant' && item.payload?.links?.length ? (
                      <LinkChips links={item.payload.links} />
                    ) : null}
                    {item.role === 'assistant' &&
                    item.payload?.suggestions?.length &&
                    !busy ? (
                      <div className="glass-suggest-chips" aria-label="Suggested next asks">
                        {item.payload.suggestions.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            className="glass-suggest-chip"
                            onClick={() => void ask(s.prompt)}
                          >
                            <SparkIcon className="glass-suggest-chip-icon" />
                            {s.label}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    {item.role === 'user' && !busy ? (
                      <button
                        type="button"
                        className="glass-msg-edit"
                        onClick={() => startEdit(item)}
                      >
                        <PencilIcon className="glass-msg-edit-icon" />
                        Edit & resend
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
              {busy ? (
                <div className="glass-thinking-panel" role="status" aria-live="polite">
                  <span className="glass-thinking-orb" aria-hidden />
                  <div>
                    <strong>Working through the analytics pipeline</strong>
                    <p className="glass-thinking">{thinkingLabel ?? 'Preparing your answer…'}</p>
                  </div>
                </div>
              ) : null}
              <div ref={threadEndRef} />
            </section>
          )}

        </div>

        {!empty ? (
          <>
            {!isAuthenticated ? (
              <p className="glass-guest-quota docked-quota" role="status">
                {guestRemaining > 0
                  ? `${guestRemaining} free question${guestRemaining === 1 ? '' : 's'} left`
                  : 'Sign in to continue'}
              </p>
            ) : null}
            <ComposerForm
              question={question}
              busy={busy}
              docked
              editing={Boolean(editingMessageId)}
              onChange={setQuestion}
              onSubmit={onSubmit}
            />
          </>
        ) : null}
      </main>

      <aside className="glass-right" aria-label="Insights">
        <div className="glass-right-inner">
          <div className="glass-right-top">
            <button type="button" className="glass-new" onClick={newChat}>
              <span aria-hidden>＋</span> New chat
            </button>
            <button
              type="button"
              className="glass-icon-btn"
              aria-label={rightCollapsed ? 'Open answer guide' : 'Collapse answer guide'}
              onClick={() => setRightCollapsed((v) => !v)}
            >
              {rightCollapsed ? '«' : '×'}
            </button>
          </div>

          {!rightCollapsed ? (
            <>
              <div
                className="glass-widget anim-fade-up"
                data-tour-target="guide"
              >
                <div className="glass-widget-head">
                  <span className="glass-badge">LAGOS TAX & COMPLIANCE</span>
                  <h2>Clear steps, official routes</h2>
                </div>
                <p className="glass-widget-copy">
                  Understand the public purpose of tax and know where to verify your next step.
                </p>
                <ul className="glass-detail-list">
                  <li><span><BuildingIcon /></span><div><strong>Public value</strong><small>How tax supports shared services</small></div></li>
                  <li><span><BookOpenIcon /></span><div><strong>Your next step</strong><small>Guidance by taxpayer situation</small></div></li>
                  <li><span><ShieldIcon /></span><div><strong>Safer payments</strong><small>Verify assessment, payee, and receipt</small></div></li>
                </ul>
                <a
                  className="glass-official-link"
                  href="https://etax.lirs.net/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open official LIRS eTax <span aria-hidden>↗</span>
                </a>
                <p className="glass-guide-note">
                  Your LRP PAYE Profile ID is for this platform only—not an official tax ID.
                </p>
              </div>

              <div className="glass-widget">
                <h3>Revenue answers</h3>
                <p className="glass-widget-copy">
                  Approved analytics responses include their metric, reporting period,
                  data source, and freshness.
                </p>
              </div>

              <div className="glass-widget">
                <h3>This conversation</h3>
                <div className="glass-stats">
                  <div>
                    <strong>{activity.messages}</strong>
                    <span>Questions</span>
                  </div>
                  <div>
                    <strong>{activity.responses}</strong>
                    <span>Answers</span>
                  </div>
                </div>
              </div>

              <Link
                to="/app"
                className="glass-upgrade"
                onClick={(e) => {
                  if (!isAuthenticated) {
                    e.preventDefault()
                    navigate('/login', { state: { from: '/app' } })
                  }
                }}
              >
                <span aria-hidden>↗</span>
                <div>
                  <strong>Explore your workspace</strong>
                  <p>Dashboards and geographic insights</p>
                </div>
              </Link>
            </>
          ) : null}
        </div>
      </aside>

      {authGateOpen ? (
        <div
          className="glass-account-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="glass-auth-gate-title"
        >
          <button
            type="button"
            className="glass-account-modal-scrim"
            aria-label="Close"
            onClick={() => setAuthGateOpen(false)}
          />
          <section className="glass-account-modal-card glass-auth-gate">
            <div className="glass-detail-heading">
              <div>
                <span>CONTINUE</span>
                <strong id="glass-auth-gate-title">Sign in to continue</strong>
              </div>
              <button
                type="button"
                className="glass-detail-close"
                aria-label="Close"
                onClick={() => setAuthGateOpen(false)}
              >
                ×
              </button>
            </div>
            <p className="glass-detail-copy">
              Personal records, profile IDs, and account details need a signed-in
              workspace. You can also sign in after using your{' '}
              {GUEST_QUESTION_LIMIT} free general questions.
            </p>
            <div className="glass-account-modal-actions">
              <Link
                to="/login"
                state={{ from: '/chat' }}
                className="glass-panel-primary"
                onClick={() => setAuthGateOpen(false)}
              >
                Sign in
              </Link>
              <Link
                to="/register"
                state={{ from: '/chat' }}
                className="glass-panel-secondary"
                onClick={() => setAuthGateOpen(false)}
              >
                Create account
              </Link>
            </div>
          </section>
        </div>
      ) : null}

      {sidebarPanel ? (
        <div
          className="glass-account-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="glass-account-modal-title"
          id="glass-account-modal"
        >
          <button
            type="button"
            className="glass-account-modal-scrim"
            aria-label="Close"
            onClick={() => setSidebarPanel(null)}
          />
          <section className="glass-account-modal-card">
            <div className="glass-detail-heading">
              <div>
                <span>{sidebarPanel === 'profile' ? 'YOUR ACCOUNT' : 'PREFERENCES'}</span>
                <strong id="glass-account-modal-title">
                  {sidebarPanel === 'profile' ? 'Profile' : 'Platform settings'}
                </strong>
              </div>
              <button
                type="button"
                className="glass-detail-close"
                aria-label="Close"
                onClick={() => setSidebarPanel(null)}
              >
                ×
              </button>
            </div>

            {sidebarPanel === 'profile' ? (
              isAuthenticated ? (
                <>
                  <div className="glass-profile-summary">
                    <span className="glass-account-mark large" aria-hidden>
                      <img src={LOGO_URL} alt="" />
                    </span>
                    <div>
                      <strong>{displayName}</strong>
                      <span>{user?.email ?? user?.phoneE164}</span>
                    </div>
                  </div>
                  <dl className="glass-profile-details">
                    <div>
                      <dt>Agency</dt>
                      <dd>{user?.agency.name ?? user?.agency.code}</dd>
                    </div>
                    <div>
                      <dt>Access</dt>
                      <dd>{roleLabel(user?.role ?? '')}</dd>
                    </div>
                  </dl>
                  <div className="glass-account-modal-actions">
                    <Link
                      to="/app"
                      className="glass-panel-primary"
                      onClick={() => setSidebarPanel(null)}
                    >
                      Open workspace
                    </Link>
                    <button
                      type="button"
                      className="glass-panel-secondary"
                      onClick={() => {
                        setSidebarPanel(null)
                        void logout().then(() => {
                          toast.info('You have been signed out.', 'Account')
                        })
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="glass-account-modal-hero" aria-hidden>
                    <span className="glass-signin-mark large">
                      <img src={LOGO_URL} alt="" />
                    </span>
                    <div className="glass-account-modal-pulse" />
                  </div>
                  <p className="glass-detail-copy">
                    Sign in to view your account and agency workspace.
                  </p>
                  <div className="glass-account-modal-actions">
                    <Link
                      to="/login"
                      state={{ from: '/chat' }}
                      className="glass-panel-primary"
                      onClick={() => setSidebarPanel(null)}
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      className="glass-panel-secondary"
                      onClick={() => setSidebarPanel(null)}
                    >
                      Create account
                    </Link>
                  </div>
                </>
              )
            ) : (
              <>
                <div className="glass-settings-hero" aria-hidden>
                  <span className="glass-tool-tile settings large">
                    <SettingsIcon className="glass-action-icon" />
                  </span>
                  <span className="glass-tool-tile profile large">
                    <PaletteIcon className="glass-action-icon" />
                  </span>
                </div>
                <p className="glass-detail-copy">
                  Choose the appearance that works best for you.
                </p>
                <div className="glass-theme-options" role="group" aria-label="Color theme">
                  <button
                    type="button"
                    className={theme === 'light' ? 'active' : ''}
                    aria-pressed={theme === 'light'}
                    onClick={() => {
                      setTheme('light')
                      toast.success('Light theme applied.', 'Appearance')
                    }}
                  >
                    <span className="glass-tool-tile profile" aria-hidden>
                      <SunIcon className="glass-action-icon" />
                    </span>
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    className={theme === 'dark' ? 'active' : ''}
                    aria-pressed={theme === 'dark'}
                    onClick={() => {
                      setTheme('dark')
                      toast.success('Dark theme applied.', 'Appearance')
                    }}
                  >
                    <span className="glass-tool-tile settings" aria-hidden>
                      <MoonIcon className="glass-action-icon" />
                    </span>
                    <span>Dark</span>
                  </button>
                </div>
                <p className="glass-setting-note">Saved on this device</p>
              </>
            )}
          </section>
        </div>
      ) : null}

      {tourStep !== null ? (
        <div className="chat-tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
          <button
            type="button"
            className="chat-tour-scrim"
            aria-label="Skip tour"
            onClick={finishTour}
          />
          {tourTarget ? (
            <div
              className="chat-tour-spotlight"
              style={{
                top: tourTarget.top - 6,
                left: tourTarget.left - 6,
                width: tourTarget.width + 12,
                height: tourTarget.height + 12,
              }}
            />
          ) : null}
          <section
            className="chat-tour-card"
            style={tourTarget ? tourCardPosition(tourTarget) : undefined}
          >
            <div className="chat-tour-progress">
              <span>YOUR QUICK TOUR</span>
              <span>{tourStep + 1} / {TOUR_STEPS.length}</span>
            </div>
            <div className="chat-tour-progress-track">
              <span style={{ width: `${((tourStep + 1) / TOUR_STEPS.length) * 100}%` }} />
            </div>
            <h2 id="tour-title">{TOUR_STEPS[tourStep].title}</h2>
            <p>{TOUR_STEPS[tourStep].description}</p>
            <div className="chat-tour-actions">
              <button type="button" className="chat-tour-skip" onClick={finishTour}>
                Skip tour
              </button>
              <div>
                {tourStep > 0 ? (
                  <button
                    type="button"
                    className="chat-tour-back"
                    onClick={() => moveTour(tourStep - 1)}
                  >
                    Back
                  </button>
                ) : null}
                <button
                  type="button"
                  className="chat-tour-next"
                  onClick={() => moveTour(tourStep + 1)}
                >
                  {tourStep === TOUR_STEPS.length - 1 ? 'Finish tour' : 'Next'}
                  {tourStep < TOUR_STEPS.length - 1 ? <span aria-hidden> →</span> : null}
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}

function ComposerForm({
  question,
  busy,
  docked,
  editing,
  dataTourTarget,
  onChange,
  onSubmit,
}: {
  question: string
  busy: boolean
  docked: boolean
  editing?: boolean
  dataTourTarget?: string
  onChange: (value: string) => void
  onSubmit: (e: FormEvent) => void
}) {
  return (
    <form
      className={`glass-composer ${docked ? 'docked' : 'in-hero'} ${editing ? 'is-editing' : ''}`}
      data-tour-target={dataTourTarget}
      onSubmit={onSubmit}
    >
      <div className="glass-composer-row">
        <input
          className="glass-input"
          value={question}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            editing
              ? 'Edit your question and resend…'
              : 'Ask a question about your revenue…'
          }
          aria-label={editing ? 'Edit revenue question' : 'Ask a revenue question'}
          disabled={busy}
        />
        <button
          type="submit"
          className="glass-send"
          disabled={busy || !question.trim()}
          aria-label={editing ? 'Resend edited question' : 'Send'}
          title={editing ? 'Resend' : 'Send'}
        >
          <SendIcon className="glass-send-icon" />
        </button>
      </div>
    </form>
  )
}

function tourCardPosition(target: { top: number; left: number; width: number; height: number }) {
  const width = Math.min(340, window.innerWidth - 32)
  const left = Math.max(16, Math.min(target.left, window.innerWidth - width - 16))
  const top = target.top + target.height + 18
  return {
    top: top + 208 < window.innerHeight ? top : Math.max(16, target.top - 208),
    left,
  }
}

function assistantText(payload: AnalyticsQueryResponse): string {
  if (payload.kind === 'clarification') {
    return (
      payload.clarificationQuestion ??
      payload.explanation ??
      'Happy to help — could you share a little more so I get this right?'
    )
  }
  if (payload.kind === 'unsupported') {
    return (
      payload.message ??
      'I appreciate the question — it isn’t something I can measure in the approved catalog. I’m here for revenue totals, geography, and collection counts whenever you’re ready.'
    )
  }
  return payload.explanation ?? 'Here’s what I found from the approved catalog.'
}

function ResultMeta({ payload }: { payload: AnalyticsQueryResponse }) {
  const row = payload.result?.rows[0]
  const revenue =
    row && typeof row.totalRevenue === 'number' ? row.totalRevenue : null
  const isGuestDemo =
    payload.dataSource?.label?.toLowerCase().includes('guest') ?? false
  const collectionCount =
    row && typeof row.collectionCount === 'number' ? row.collectionCount : null
  return (
    <div className="glass-result">
      <span className={`tag ${isGuestDemo ? 'tag-forecast' : 'tag-measured'}`}>
        {isGuestDemo ? 'Guest demo' : 'Measured'}
      </span>
      <ul>
        <li>Metric: {payload.metricId}</li>
        <li>
          Period: {payload.timeRange?.startDate} → {payload.timeRange?.endDate}
        </li>
        <li>
          Source: {payload.dataSource?.label}
          {payload.dataSource?.freshnessAsOf
            ? ` · ${formatDateTime(payload.dataSource.freshnessAsOf)}`
            : ''}
        </li>
        {revenue != null ? <li>Value: {formatMoney(revenue)}</li> : null}
        {collectionCount != null ? (
          <li>Collections: {collectionCount.toLocaleString()}</li>
        ) : null}
        {payload.caveats?.length ? (
          <li>{payload.caveats[0]}</li>
        ) : null}
      </ul>
    </div>
  )
}
