import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import RequireAuth from './components/RequireAuth'
import SiteShell from './components/SiteShell'
import ContactPage from './pages/ContactPage'
import DemoPage from './pages/DemoPage'
import DisclaimerPage from './pages/DisclaimerPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import PricingPage from './pages/PricingPage'
import PrivacyPage from './pages/PrivacyPage'
import ResourcesPage from './pages/ResourcesPage'
import TermsPage from './pages/TermsPage'
import CalendarPage from './pages/dashboard/CalendarPage'
import DashboardLayout from './pages/dashboard/DashboardLayout'
import DocumentsPage from './pages/dashboard/DocumentsPage'
import InboxPage from './pages/dashboard/InboxPage'
import RenewalEmailsPage from './pages/dashboard/RenewalEmailsPage'
import RequirementsPage from './pages/dashboard/RequirementsPage'
import RiskBoardPage from './pages/dashboard/RiskBoardPage'
import VendorsPage from './pages/dashboard/VendorsPage'

const ScrollManager = () => {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname])

  return null
}

function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<SiteShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/coi-checker" element={<DemoPage />} />
          <Route path="/triage-lab" element={<Navigate replace to="/coi-checker" />} />
          <Route path="/scanner" element={<Navigate replace to="/coi-checker" />} />
          <Route path="/demo" element={<Navigate replace to="/coi-checker" />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/app" element={<DashboardLayout />}>
              <Route index element={<Navigate to="vendors" replace />} />
              <Route path="vendors" element={<VendorsPage />} />
              <Route path="inbox" element={<InboxPage />} />
              <Route path="requirements" element={<RequirementsPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="risk-board" element={<RiskBoardPage />} />
              <Route path="renewals" element={<RenewalEmailsPage />} />
              <Route path="documents" element={<DocumentsPage />} />

              <Route path="incidents" element={<Navigate replace to="/app/vendors" />} />
              <Route path="runs" element={<Navigate replace to="/app/inbox" />} />
              <Route path="policies" element={<Navigate replace to="/app/requirements" />} />
              <Route path="review-queue" element={<Navigate replace to="/app/calendar" />} />
              <Route path="release-gates" element={<Navigate replace to="/app/risk-board" />} />
              <Route path="memory" element={<Navigate replace to="/app/renewals" />} />
              <Route path="audit" element={<Navigate replace to="/app/documents" />} />
              <Route path="renewal-emails" element={<Navigate replace to="/app/renewals" />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  )
}

export default App
