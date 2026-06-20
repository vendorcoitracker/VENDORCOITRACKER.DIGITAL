import { ArrowRight, Building2, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import logoHorizontal from '../assets/brand/vendorcoi-logo-horizontal.png'
import logoMark from '../assets/brand/vendorcoi-logo-mark.png'
import { companyLinkedIn } from '../data/mockData'
import { useAuthState } from '../hooks/useAuthState'
import { signOutLocalUser } from '../utils/auth'

interface PrimaryNavItem {
  label: string
  to: string
  description: string
  end?: boolean
}

const primaryNavItems: readonly PrimaryNavItem[] = [
  {
    label: 'Home',
    to: '/',
    end: true,
    description: 'Product overview, proof, and buyer-facing content.',
  },
  {
    label: 'COI Checker',
    to: '/coi-checker',
    description: 'Run a packet through the live compliance checker.',
  },
  {
    label: 'Pricing',
    to: '/pricing',
    description: 'Choose the rollout plan that matches your vendor program.',
  },
  {
    label: 'Resources',
    to: '/resources',
    description: 'Open requirement guides, checklists, and audit notes.',
  },
  {
    label: 'Contact',
    to: '/contact',
    description: 'Book a rollout review for your vendor compliance team.',
  },
] as const

const footerGroups = [
  {
    title: 'Product',
    links: [
      { label: 'Home', to: '/' },
      { label: 'COI Checker', to: '/coi-checker' },
      { label: 'Pricing', to: '/pricing' },
      { label: 'Workspace', to: '/app/vendors' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Resources', to: '/resources' },
      { label: 'Contact', to: '/contact' },
      { label: 'Log in', to: '/login?mode=signin' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms', to: '/terms' },
      { label: 'Privacy', to: '/privacy' },
      { label: 'Disclaimer', to: '/disclaimer' },
    ],
  },
] as const

const socialLinks = [
  {
    label: 'LinkedIn',
    href: companyLinkedIn,
    icon: Building2,
  },
] as const

const BrandLockup = () => (
  <>
    <img
      alt="VendorCOI Tracker"
      className="brand-logo-mark sm:hidden"
      src={logoMark}
    />
    <img
      alt="VendorCOI Tracker"
      className="brand-logo-lockup hidden sm:block"
      src={logoHorizontal}
    />
  </>
)

const SiteShell = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const session = useAuthState()
  const navigate = useNavigate()

  const closeMenu = () => {
    setMenuOpen(false)
  }

  const handleSignOut = () => {
    closeMenu()
    signOutLocalUser()
    navigate('/login?mode=signin')
  }

  return (
    <div className="min-h-screen">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-[var(--ink-strong)]"
        href="#main-content"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
        <div className="mx-auto w-full max-w-[1440px]">
          <div className="site-header-shell">
            <div className="flex min-h-[5rem] items-center gap-4 px-4 sm:px-6">
              <Link
                className="flex min-w-0 shrink-0 items-center gap-3"
                to="/"
                onClick={closeMenu}
              >
                <BrandLockup />
              </Link>

              <nav
                aria-label="Primary navigation"
                className="hidden min-w-0 flex-1 items-center justify-center lg:flex"
              >
                <div className="site-nav-pill">
                  {primaryNavItems.map((item) => (
                    <NavLink
                      className={({ isActive }) =>
                        `top-nav-link ${isActive ? 'top-nav-link-active' : ''}`
                      }
                      end={item.end}
                      key={item.to}
                      to={item.to}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              </nav>

              <div className="ml-auto flex items-center gap-2">
                {session ? (
                  <div className="hidden sm:flex">
                    <Link className="btn-secondary" to="/app/vendors">
                      Open workspace
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="hidden items-center gap-2 sm:flex">
                      <Link className="btn-ghost" to="/login?mode=signin">
                        Log in
                      </Link>
                      <Link className="btn-primary" to="/contact">
                        Book demo
                      </Link>
                    </div>
                    <div className="flex sm:hidden">
                      <Link className="btn-primary" to="/contact">
                        Demo
                      </Link>
                    </div>
                  </>
                )}

                <button
                  aria-expanded={menuOpen}
                  aria-label="Toggle menu"
                  className="menu-toggle lg:hidden"
                  type="button"
                  onClick={() => setMenuOpen((current) => !current)}
                >
                  {menuOpen ? <X size={18} /> : <Menu size={18} />}
                </button>
              </div>
            </div>

            {menuOpen ? (
              <div className="border-t border-[var(--line)] px-4 pb-4 pt-4 sm:px-6 lg:hidden">
                <div className="grid gap-4">
                  <nav aria-label="Expanded navigation" className="grid gap-2 sm:grid-cols-2">
                    {primaryNavItems.map((item) => (
                      <NavLink
                        className={({ isActive }) =>
                          `menu-card ${isActive ? 'menu-card-active' : ''}`
                        }
                        end={item.end}
                        key={item.to}
                        to={item.to}
                        onClick={closeMenu}
                      >
                        <span>{item.label}</span>
                        <span className="mt-3 block max-w-[18rem] text-sm font-medium leading-6 text-[var(--ink-soft)]">
                          {item.description}
                        </span>
                      </NavLink>
                    ))}
                  </nav>

                  <div className="mobile-launch-card">
                    <div>
                      <p className="eyebrow text-[var(--signal)]">Operator view</p>
                      <p className="mt-2 text-[2rem] leading-[1.02] text-[var(--ink-strong)]">
                        Know which vendors are clear before work starts.
                      </p>
                    </div>

                    <div className="grid gap-2">
                      {session ? (
                        <>
                          <Link className="btn-primary" to="/app/vendors" onClick={closeMenu}>
                            Open workspace
                            <ArrowRight size={16} />
                          </Link>
                          <button className="btn-ghost" type="button" onClick={handleSignOut}>
                            Log out
                          </button>
                        </>
                      ) : (
                        <>
                          <Link className="btn-primary" to="/contact" onClick={closeMenu}>
                            Book rollout review
                            <ArrowRight size={16} />
                          </Link>
                          <Link
                            className="btn-ghost"
                            to="/login?mode=signin"
                            onClick={closeMenu}
                          >
                            Log in
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="shell pb-20 pt-8 sm:pt-10" id="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="shell py-12 sm:py-14">
          <div className="grid gap-10 xl:grid-cols-[minmax(0,1.12fr)_repeat(3,minmax(0,0.6fr))]">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <img
                  alt=""
                  aria-hidden="true"
                  className="brand-logo-mark-footer"
                  src={logoMark}
                />
                <div>
                  <p className="text-2xl font-semibold text-white">VendorCOI Tracker</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[rgba(236,244,247,0.58)]">
                    Vendor insurance readiness
                  </p>
                  <p className="mt-2 font-['IBM_Plex_Mono'] text-[0.72rem] text-[rgba(236,244,247,0.64)]">
                    vendorcoitracker.digital
                  </p>
                </div>
              </div>

              <p className="max-w-lg text-sm leading-7 text-[rgba(236,244,247,0.74)]">
                VendorCOI Tracker helps businesses verify vendor insurance before work starts. It
                shows which vendors are covered, which certificates are expiring, what coverage is
                missing, and which vendors need attention first.
              </p>

              <div className="space-y-3">
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[rgba(236,244,247,0.56)]">
                  Connect
                </p>
                <div className="footer-socials">
                  {socialLinks.map((item) => {
                    const Icon = item.icon

                    return (
                      <a
                        className="footer-social-link"
                        href={item.href}
                        key={item.label}
                        rel={item.href.startsWith('mailto:') ? undefined : 'noreferrer'}
                        target={item.href.startsWith('mailto:') ? undefined : '_blank'}
                      >
                        <Icon size={16} />
                        <span>{item.label}</span>
                      </a>
                    )
                  })}
                </div>
              </div>
            </div>

            {footerGroups.map((group) => (
              <div key={group.title}>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[rgba(236,244,247,0.56)]">
                  {group.title}
                </p>
                <div className="mt-4 grid gap-3 text-sm text-[rgba(236,244,247,0.82)]">
                  {group.links.map((link) => (
                    <Link key={link.to} to={link.to}>
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}

export default SiteShell
