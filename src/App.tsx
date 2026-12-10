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
import { WorkspaceProvider } from './services/WorkspaceContext'

export default function App() {
  return <WorkspaceProvider>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<AuthPage key="login" />} />
        <Route path="register" element={<AuthPage key="register" register />} />
        <Route path="*" element={<section className="page-shell section-space"><h1>Page not found</h1><ButtonLink className="mt-5" to="/">Back to home</ButtonLink></section>} />
      </Route>
      <Route element={<DashboardLayout role="donor" />}>
        <Route path="onboarding" element={<ProfilePage key="onboarding" onboarding />} />
        <Route path="donor/dashboard" element={<DonorDashboard />} />
        <Route path="donor/responses" element={<ResponsesPage />} />
      </Route>
      <Route element={<DashboardLayout role="requester" />}>
        <Route path="requester/dashboard" element={<RequesterDashboard />} />
        <Route path="requests/new" element={<RequestForm />} />
      </Route>
      <Route element={<DashboardLayout />}>
        <Route path="requests" element={<RequestBoard />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
    </Routes>
  </WorkspaceProvider>
}
