import { Route, Routes } from 'react-router'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { PublicLayout } from './components/layout/PublicLayout'
import { ButtonLink } from './components/ui/Controls'
import { AuthPage } from './pages/AuthPage'
import { DonorDashboard, RequesterDashboard } from './pages/Dashboards'
import { LandingPage } from './pages/LandingPage'
import { ProfilePage } from './pages/ProfilePage'
import { RequestBoard } from './pages/RequestBoard'
import { RequestForm } from './pages/RequestForm'
import { ResponsesPage } from './pages/ResponsesPage'
import { AuthProvider } from './services/AuthContext'
import { RequireAuth } from './components/layout/RequireAuth'

export default function App() {
  return <AuthProvider>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<AuthPage key="login" />} />
        <Route path="register" element={<AuthPage key="register" register />} />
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
  </AuthProvider>
}
