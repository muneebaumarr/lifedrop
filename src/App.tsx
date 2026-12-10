import { Navigate, Route, Routes } from 'react-router'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { ButtonLink, LoadingState } from './components/ui/Controls'
import { AuthPage } from './pages/AuthPage'
import { localDemo } from './services/demoMode'
import { DonorDashboard, RequesterDashboard } from './pages/Dashboards'
import { LandingPage } from './pages/LandingPage'
import { ProfilePage } from './pages/ProfilePage'
import { RequestBoard } from './pages/RequestBoard'
import { RequestForm } from './pages/RequestForm'
import { ResponsesPage } from './pages/ResponsesPage'
import { accountHome, AuthProvider, useAuth } from './services/AuthContext'
import { AuthUnavailable, RequireAuth } from './components/layout/RequireAuth'
import { WorkspaceProvider } from './services/WorkspaceContext'

export default function App() {
  return <AuthProvider>
    <WorkspaceProvider>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={localDemo ? <Navigate to="/" replace /> : <AuthPage key="login" />} />
          <Route path="continue" element={<ContinueGuest />} />
        <Route path="register" element={localDemo ? <Navigate to="/" replace /> : <AuthPage key="register" register />} />
        <Route path="*" element={<section className="page-shell section-space"><h1>Page not found</h1><ButtonLink className="mt-5" to="/">Back to home</ButtonLink></section>} />
      </Route>
      <Route element={<RequireAuth role="donor" />}>
        <Route element={<DashboardLayout />}>
          <Route path="onboarding" element={<ProfilePage key="onboarding" onboarding />} />
          <Route path="donor/dashboard" element={<DonorDashboard />} />
          <Route path="donor/responses" element={<ResponsesPage />} />
        </Route>
      </Route>
      <Route element={<RequireAuth role="requester" />}>
        <Route element={<DashboardLayout />}>
          <Route path="requester/dashboard" element={<RequesterDashboard />} />
          <Route path="requests/new" element={<RequestForm />} />
        </Route>
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<DashboardLayout />}>
          <Route path="requests" element={<RequestBoard />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>
    </Routes>
    </WorkspaceProvider>
  </AuthProvider>
}

function ContinueGuest() {
  const { state } = useAuth()
  if (state.status === 'signed-in') return <Navigate to={accountHome(state.session)} replace />
  if (state.status === 'error') return <AuthUnavailable message={state.message} />
  if (state.status === 'signed-out') return <Navigate to="/" replace />
  return <LoadingState>Checking your guest profile...</LoadingState>
}
