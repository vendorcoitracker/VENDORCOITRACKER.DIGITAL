import { LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import {
  activeVendorCountOptions,
  portfolioSizeOptions,
  pricingPlans,
  teamSizeOptions,
} from '../data/mockData'
import { useAuthState } from '../hooks/useAuthState'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  openGoogleAccounts,
  requestPasswordReset,
  signInLocalUser,
  signOutLocalUser,
  signUpLocalUser,
} from '../utils/auth'

type AuthMode = 'signin' | 'signup'

const GoogleMark = () => (
  <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 48 48">
    <path
      d="M44.5 20H24v8.5h11.8C34.6 33.8 29.8 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 6 1.1 8.2 3.1l6-6C34.4 4.7 29.5 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 20-8.7 20-21c0-1.4-.1-2.7-.5-4Z"
      fill="#FFC107"
    />
    <path
      d="M6.3 14.3 13.3 19C15.2 14.4 19.2 11 24 11c3.1 0 6 1.1 8.2 3.1l6-6C34.4 4.7 29.5 3 24 3 15.9 3 8.9 7.6 6.3 14.3Z"
      fill="#FF3D00"
    />
    <path
      d="M24 45c5.4 0 10.1-1.8 13.8-4.9l-6.4-5.2C29.3 36.3 26.8 37 24 37c-5.8 0-10.6-3.2-12.4-7.9l-7.1 5.5C7 40.8 14.9 45 24 45Z"
      fill="#4CAF50"
    />
    <path
      d="M44.5 20H24v8.5h11.8c-.6 2.9-2.3 5.2-4.4 6.4l6.4 5.2C41.5 36.7 45 31.2 45 24c0-1.4-.1-2.7-.5-4Z"
      fill="#1976D2"
    />
  </svg>
)

const LoginPage = () => {
  usePageMeta(
    'Log in',
    'Sign in or create a VendorCOI Tracker workspace. Choose a plan, set the portfolio size, and land directly in the vendor compliance dashboard.',
  )

  const session = useAuthState()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const mode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin'
  const nextPath = searchParams.get('next') || '/app/vendors'
  const planParam = searchParams.get('plan')
  const selectedPlan =
    pricingPlans.find((plan) => plan.id === planParam) ??
    pricingPlans.find((plan) => plan.name.toLowerCase() === planParam?.toLowerCase()) ??
    null

  const [signInValues, setSignInValues] = useState({
    email: '',
    password: '',
  })
  const [signUpValues, setSignUpValues] = useState({
    name: '',
    company: '',
    workspaceName: '',
    email: '',
    password: '',
    planId: selectedPlan?.id ?? 'starter',
    portfolioSize: portfolioSizeOptions[2],
    activeVendorCount: activeVendorCountOptions[1],
    teamSize: teamSizeOptions[1],
  })
  const [feedback, setFeedback] = useState<{
    tone: 'ready' | 'blocked' | 'amber'
    message: string
  } | null>(null)

  const updateMode = (nextMode: AuthMode) => {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('mode', nextMode)
    if (nextPath) {
      nextParams.set('next', nextPath)
    }
    if (selectedPlan?.id) {
      nextParams.set('plan', selectedPlan.id)
    }
    setSearchParams(nextParams)
    setFeedback(null)
  }

  const handleGoogleOpen = () => {
    const opened = openGoogleAccounts()
    setFeedback({
      tone: opened ? 'amber' : 'blocked',
      message: opened
        ? 'Google Accounts opened in a new tab. Finish sign-in there, then return to VendorCOI Tracker.'
        : 'Your browser blocked the Google sign-in window.',
    })
  }

  const handlePasswordReset = () => {
    if (!signInValues.email) {
      setFeedback({
        tone: 'blocked',
        message: 'Enter the work email first so the workspace account can be checked.',
      })
      return
    }

    const result = requestPasswordReset(signInValues.email)
    setFeedback({
      tone: result.ok ? 'amber' : 'blocked',
      message: result.message,
    })
  }

  const handleSignIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!signInValues.email || !signInValues.password) {
      setFeedback({
        tone: 'blocked',
        message: 'Enter the work email and password for this workspace.',
      })
      return
    }

    const result = signInLocalUser(signInValues.email, signInValues.password)

    if (!result.ok) {
      setFeedback({
        tone: 'blocked',
        message: result.message,
      })
      return
    }

    setFeedback({
      tone: 'ready',
      message: result.message,
    })
    navigate(nextPath)
  }

  const handleSignUp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (
      !signUpValues.name ||
      !signUpValues.company ||
      !signUpValues.workspaceName ||
      !signUpValues.email ||
      !signUpValues.password
    ) {
      setFeedback({
        tone: 'blocked',
        message:
          'Add your name, company, workspace name, work email, and password to continue.',
      })
      return
    }

    const result = signUpLocalUser(signUpValues)

    if (!result.ok) {
      setFeedback({
        tone: 'blocked',
        message: result.message,
      })
      return
    }

    setFeedback({
      tone: 'ready',
      message: result.message,
    })
    navigate(nextPath)
  }

  return (
    <div className="space-y-6 pb-8">
      {selectedPlan ? (
        <section className="paper-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-soft)]">
                Selected plan
              </p>
              <h2 className="mt-2 text-3xl text-[var(--ink-strong)]">{selectedPlan.name}</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{selectedPlan.limit}</p>
            </div>
            <div className="rounded-[1.1rem] border border-[var(--line)] bg-white px-4 py-3 text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-soft)]">
                Monthly from
              </p>
              <p className="mt-1 text-2xl font-semibold text-[var(--ink-strong)]">
                {selectedPlan.monthlyPrice ? `$${selectedPlan.monthlyPrice}` : 'Custom'}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="panel p-6 sm:p-8">
          <Badge tone="amber">Workspace access</Badge>
          <h1 className="mt-4 text-[3.4rem] leading-[1.02] text-[var(--ink-strong)] sm:text-[4.6rem]">
            {mode === 'signin' ? 'Sign in to continue' : 'Create your vendor compliance workspace'}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-[var(--ink-soft)]">
            {mode === 'signin'
              ? 'Open your saved vendor board, document queue, renewal drafts, and audit history from the same workspace your team already uses.'
              : 'Choose a plan, name the workspace, and land directly in the vendor compliance dashboard.'}
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="subartifact-card">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[rgba(15,124,130,0.22)] bg-[rgba(15,124,130,0.08)] text-[var(--signal)]">
                <ShieldCheck size={22} />
              </div>
              <h2 className="mt-4 text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                Vendor-first workspace
              </h2>
              <p className="mt-3 leading-7 text-[var(--ink-soft)]">
                The initial product flow assumes one workspace, one live requirement library, and one vendor board your team can trust quickly.
              </p>
            </div>
            <div className="subartifact-card">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[rgba(200,91,73,0.22)] bg-[rgba(200,91,73,0.08)] text-[var(--alert)]">
                <LockKeyhole size={22} />
              </div>
              <h2 className="mt-4 text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                Browser-stored demo access
              </h2>
              <p className="mt-3 leading-7 text-[var(--ink-soft)]">
                This launch build stores access locally in the browser. Production rollout can layer in hosted auth, billing, and invite email later.
              </p>
            </div>
          </div>

          {session ? (
            <div className="mt-6 rounded-[1.4rem] border border-[rgba(15,124,130,0.18)] bg-[rgba(15,124,130,0.08)] p-5">
              <p className="text-sm font-semibold uppercase tracking-[0.08em] text-[var(--signal)]">
                Current session
              </p>
              <p className="mt-3 text-2xl font-semibold text-[var(--ink-strong)]">{session.name}</p>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                {session.email} · {session.workspaceName} · {session.planId}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button className="btn-secondary" type="button" onClick={() => navigate('/app/vendors')}>
                  Open workspace
                </button>
                <button
                  className="btn-ghost"
                  type="button"
                  onClick={() => {
                    signOutLocalUser()
                    setFeedback({
                      tone: 'amber',
                      message: 'Signed out of the current workspace.',
                    })
                  }}
                >
                  Log out
                </button>
              </div>
            </div>
          ) : null}
        </section>

        <section className="paper-panel p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-2">
            <button
              className={`btn-ghost ${mode === 'signin' ? 'border-[rgba(15,124,130,0.24)] bg-[rgba(15,124,130,0.1)]' : ''}`}
              type="button"
              onClick={() => updateMode('signin')}
            >
              Sign in
            </button>
            <button
              className={`btn-ghost ${mode === 'signup' ? 'border-[rgba(15,124,130,0.24)] bg-[rgba(15,124,130,0.1)]' : ''}`}
              type="button"
              onClick={() => updateMode('signup')}
            >
              Create workspace
            </button>
          </div>

          {mode === 'signin' ? (
            <form className="space-y-4" onSubmit={handleSignIn}>
              <div className="field-shell">
                <label className="field-label" htmlFor="signin-email">
                  Work email
                </label>
                <input
                  className="field-input"
                  id="signin-email"
                  placeholder="rina@company.com"
                  type="email"
                  value={signInValues.email}
                  onChange={(event) =>
                    setSignInValues((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </div>
              <div className="field-shell">
                <label className="field-label" htmlFor="signin-password">
                  Password
                </label>
                <input
                  className="field-input"
                  id="signin-password"
                  placeholder="Enter your password"
                  type="password"
                  value={signInValues.password}
                  onChange={(event) =>
                    setSignInValues((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                />
              </div>

              <button className="btn-primary w-full" type="submit">
                Sign in
              </button>

              <div className="flex flex-wrap gap-3">
                <button className="btn-secondary" type="button" onClick={handlePasswordReset}>
                  <Mail size={16} />
                  Reset password
                </button>
                <button className="btn-ghost" type="button" onClick={handleGoogleOpen}>
                  <GoogleMark />
                  Continue with Google
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={handleSignUp}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-name">
                    Name
                  </label>
                  <input
                    className="field-input"
                    id="signup-name"
                    placeholder="Rina Patel"
                    type="text"
                    value={signUpValues.name}
                    onChange={(event) =>
                      setSignUpValues((current) => ({ ...current, name: event.target.value }))
                    }
                  />
                </div>
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-email">
                    Work email
                  </label>
                  <input
                    className="field-input"
                    id="signup-email"
                    placeholder="rina@company.com"
                    type="email"
                    value={signUpValues.email}
                    onChange={(event) =>
                      setSignUpValues((current) => ({ ...current, email: event.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-company">
                    Company
                  </label>
                  <input
                    className="field-input"
                    id="signup-company"
                    placeholder="Northline Operations Group"
                    type="text"
                    value={signUpValues.company}
                    onChange={(event) =>
                      setSignUpValues((current) => ({
                        ...current,
                        company: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-workspace">
                    Workspace name
                  </label>
                  <input
                    className="field-input"
                    id="signup-workspace"
                    placeholder="Northline vendor compliance"
                    type="text"
                    value={signUpValues.workspaceName}
                    onChange={(event) =>
                      setSignUpValues((current) => ({
                        ...current,
                        workspaceName: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-plan">
                    Plan
                  </label>
                  <select
                    className="field-input"
                    id="signup-plan"
                    value={signUpValues.planId}
                    onChange={(event) =>
                      setSignUpValues((current) => ({
                        ...current,
                        planId: event.target.value as typeof current.planId,
                      }))
                    }
                  >
                    {pricingPlans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-password">
                    Password
                  </label>
                  <input
                    className="field-input"
                    id="signup-password"
                    placeholder="Create a password"
                    type="password"
                    value={signUpValues.password}
                    onChange={(event) =>
                      setSignUpValues((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-portfolio">
                    Portfolio size
                  </label>
                  <select
                    className="field-input"
                    id="signup-portfolio"
                    value={signUpValues.portfolioSize}
                    onChange={(event) =>
                      setSignUpValues((current) => ({
                        ...current,
                        portfolioSize: event.target.value,
                      }))
                    }
                  >
                    {portfolioSizeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-vendors">
                    Vendor count
                  </label>
                  <select
                    className="field-input"
                    id="signup-vendors"
                    value={signUpValues.activeVendorCount}
                    onChange={(event) =>
                      setSignUpValues((current) => ({
                        ...current,
                        activeVendorCount: event.target.value,
                      }))
                    }
                  >
                    {activeVendorCountOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-shell">
                  <label className="field-label" htmlFor="signup-team">
                    Team size
                  </label>
                  <select
                    className="field-input"
                    id="signup-team"
                    value={signUpValues.teamSize}
                    onChange={(event) =>
                      setSignUpValues((current) => ({
                        ...current,
                        teamSize: event.target.value,
                      }))
                    }
                  >
                    {teamSizeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button className="btn-primary w-full" type="submit">
                Create workspace
              </button>

              <div className="flex flex-wrap gap-3">
                <button className="btn-ghost" type="button" onClick={handleGoogleOpen}>
                  <GoogleMark />
                  Continue with Google
                </button>
                <Link className="btn-secondary" to="/pricing">
                  Compare plans
                </Link>
              </div>
            </form>
          )}

          {feedback ? (
            <div className="mt-5">
              <Badge tone={feedback.tone === 'amber' ? 'amber' : feedback.tone}>
                {feedback.message}
              </Badge>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}

export default LoginPage
