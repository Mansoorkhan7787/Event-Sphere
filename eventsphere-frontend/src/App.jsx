import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useThemeEffect } from './hooks/useThemeEffect'
import { MotionProvider } from './components/motion/MotionSystem'
import { RouteScrollManager } from './components/RouteScrollManager'
import { env } from './config/env'
import { AuthLayout } from './layouts/AuthLayout'
import { DashboardLayout } from './layouts/DashboardLayout'
import { PublicLayout } from './layouts/PublicLayout'
import { connectSocket } from './sockets/socketClient'
import { useAppStore } from './stores/useAppStore'
import './index.css'
import './styles/public-details.css'
import './styles/dashboard.css'
import './styles/communication.css'
import './styles/responsive.css'
import './styles/utilities.css'
import './styles/release-polish.css'
import './styles/motion-system.css'
import './styles/expo-editor.css'
import './styles/account-settings.css'
import './styles/dashboard-polish.css'
import './styles/screen-polish.css'

const page = (importer, name) =>
  lazy(() => importer().then((module) => ({ default: module[name] })))

const HomePage = page(() => import('./pages/public/HomePage'), 'HomePage')
const EventsPage = page(() => import('./pages/public/EventsPage'), 'EventsPage')
const EventDetailPage = page(() => import('./pages/public/EventDetailPage'), 'EventDetailPage')
const ExhibitorsPage = page(() => import('./pages/public/ExhibitorsPage'), 'ExhibitorsPage')
const ExhibitorProfilePage = page(
  () => import('./pages/public/ExhibitorProfilePage'),
  'ExhibitorProfilePage',
)
const AboutPage = page(() => import('./pages/public/InfoPages'), 'AboutPage')
const ContactPage = page(() => import('./pages/public/InfoPages'), 'ContactPage')
const FaqPage = page(() => import('./pages/public/InfoPages'), 'FaqPage')
const PrivacyPage = page(() => import('./pages/public/InfoPages'), 'PrivacyPage')
const TermsPage = page(() => import('./pages/public/InfoPages'), 'TermsPage')
const authPages = () =>
  env.useMocks ? import('./pages/auth/AuthPages') : import('./pages/auth/LiveAuthPages')
const LoginPage = page(authPages, 'LoginPage')
const RegisterPage = page(authPages, 'RegisterPage')
const ForgotPasswordPage = page(authPages, 'ForgotPasswordPage')
const ResetPasswordPage = page(authPages, 'ResetPasswordPage')
const dashboardPages = () =>
  env.useMocks
    ? import('./pages/dashboard/DashboardHome')
    : import('./pages/dashboard/LiveDashboardHome')
const DashboardHome = page(dashboardPages, 'DashboardHome')
const managementPages = () =>
  env.useMocks
    ? import('./pages/dashboard/ManagementPages')
    : import('./pages/dashboard/LiveManagementPages')
const analyticsPages = () =>
  env.useMocks
    ? import('./pages/dashboard/AnalyticsPage')
    : import('./pages/dashboard/LiveAnalyticsPage')
const AnalyticsPage = page(analyticsPages, 'AnalyticsPage')
const resourcePages = () =>
  env.useMocks
    ? import('./pages/dashboard/ResourcePage')
    : import('./pages/dashboard/LiveResourcePage')
const ResourcePage = page(resourcePages, 'ResourcePage')
const communicationPages = () =>
  env.useMocks
    ? import('./pages/dashboard/CommunicationPages')
    : import('./pages/dashboard/LiveCommunicationPages')
const MessagesPage = page(communicationPages, 'MessagesPage')
const NotificationsPage = page(communicationPages, 'NotificationsPage')
const EventHistoryPage = page(
  () => import('./pages/dashboard/EventHistoryPage'),
  'EventHistoryPage',
)
const utilityPages = () =>
  env.useMocks
    ? import('./pages/dashboard/CommunicationPages')
    : import('./pages/dashboard/LiveUtilityPages')
const SettingsPage = page(utilityPages, 'SettingsPage')
const SupportPage = page(utilityPages, 'SupportPage')
const ApplicationDetailPage = page(managementPages, 'ApplicationDetailPage')
const BookmarksPage = page(managementPages, 'BookmarksPage')
const EventRegistrationPage = page(managementPages, 'EventRegistrationPage')
const ExhibitorApplicationForm = page(managementPages, 'ExhibitorApplicationForm')
const ExpoFormPage = page(managementPages, 'ExpoFormPage')
const ExpoManagementDetailPage = page(managementPages, 'ExpoManagementDetailPage')
const FloorPlanPage = page(managementPages, 'FloorPlanPage')
const SchedulePage = page(managementPages, 'SchedulePage')
const SessionDetailPage = page(managementPages, 'SessionDetailPage')
const ErrorPage = page(() => import('./pages/errors/ErrorPages'), 'ErrorPage')

export default function App() {
  useThemeEffect()
  const currentUserId = useAppStore((state) => state.currentUser?.id)
  useEffect(() => {
    if (!env.useMocks && currentUserId) connectSocket()
  }, [currentUserId])
  return (
    <MotionProvider>
      <RouteScrollManager />
      <Suspense
        fallback={
          <div className="route-loader">
            <span />
            <p>Preparing your EventSphere view…</p>
          </div>
        }
      >
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="events/:eventId" element={<EventDetailPage />} />
            <Route path="exhibitors" element={<ExhibitorsPage />} />
            <Route path="exhibitors/:exhibitorId" element={<ExhibitorProfilePage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="privacy-policy" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
          </Route>
          <Route element={<AuthLayout />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
          </Route>
          <Route element={<DashboardLayout allowedRole="admin" />}>
            <Route path="admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="admin/dashboard" element={<DashboardHome role="admin" />} />
            <Route path="admin/events" element={<ResourcePage type="events" />} />
            <Route path="admin/events/create" element={<ExpoFormPage />} />
            <Route path="admin/events/:eventId" element={<ExpoManagementDetailPage />} />
            <Route path="admin/events/:eventId/edit" element={<ExpoFormPage edit />} />
            <Route path="admin/applications" element={<ResourcePage type="applications" />} />
            <Route path="admin/applications/:applicationId" element={<ApplicationDetailPage />} />
            <Route path="admin/exhibitors" element={<ResourcePage type="exhibitors" />} />
            <Route path="admin/events/:eventId/booths" element={<ResourcePage type="booths" />} />
            <Route path="admin/history" element={<EventHistoryPage admin />} />
            <Route
              path="admin/events/:eventId/floor-plan"
              element={<FloorPlanPage mode="admin" />}
            />
            <Route path="admin/events/:eventId/schedule" element={<SchedulePage admin />} />
            <Route path="admin/attendees" element={<ResourcePage type="attendees" />} />
            <Route path="admin/analytics" element={<AnalyticsPage />} />
            <Route path="admin/messages" element={<MessagesPage />} />
            <Route path="admin/notifications" element={<NotificationsPage />} />
            <Route path="admin/support" element={<SupportPage admin />} />
            <Route path="admin/settings" element={<SettingsPage />} />
          </Route>
          <Route element={<DashboardLayout allowedRole="exhibitor" />}>
            <Route path="exhibitor" element={<Navigate to="/exhibitor/dashboard" replace />} />
            <Route path="exhibitor/dashboard" element={<DashboardHome role="exhibitor" />} />
            <Route path="exhibitor/events" element={<EventsPage portal />} />
            <Route path="exhibitor/history" element={<EventHistoryPage exhibitor />} />
            <Route path="exhibitor/events/:eventId/apply" element={<ExhibitorApplicationForm />} />
            <Route path="exhibitor/events/:eventId/schedule" element={<SchedulePage exhibitor />} />
            <Route
              path="exhibitor/applications"
              element={<ResourcePage type="applicationsMine" role="exhibitor" />}
            />
            <Route
              path="exhibitor/applications/:applicationId"
              element={<ApplicationDetailPage exhibitorView />}
            />
            <Route
              path="exhibitor/events/:eventId/booths"
              element={<FloorPlanPage mode="exhibitor" />}
            />
            <Route
              path="exhibitor/booths"
              element={
                <ResourcePage type={env.useMocks ? 'booths' : 'myBooths'} role="exhibitor" />
              }
            />
            <Route
              path="exhibitor/products"
              element={<ResourcePage type="products" role="exhibitor" />}
            />
            <Route
              path="exhibitor/staff"
              element={<ResourcePage type="staff" role="exhibitor" />}
            />
            <Route path="exhibitor/company-profile" element={<SettingsPage company />} />
            <Route path="exhibitor/messages" element={<MessagesPage />} />
            <Route path="exhibitor/notifications" element={<NotificationsPage />} />
            <Route path="exhibitor/support" element={<SupportPage />} />
            <Route path="exhibitor/settings" element={<SettingsPage />} />
          </Route>
          <Route element={<DashboardLayout allowedRole="attendee" />}>
            <Route path="attendee" element={<Navigate to="/attendee/dashboard" replace />} />
            <Route path="attendee/dashboard" element={<DashboardHome role="attendee" />} />
            <Route path="attendee/events" element={<EventsPage portal />} />
            <Route path="attendee/events/:eventId/register" element={<EventRegistrationPage />} />
            <Route
              path="attendee/registrations"
              element={<ResourcePage type="registrations" role="attendee" />}
            />
            <Route path="attendee/history" element={<EventHistoryPage />} />
            <Route path="attendee/exhibitors" element={<ExhibitorsPage portal />} />
            <Route
              path="attendee/events/:eventId/floor-plan"
              element={<FloorPlanPage mode="attendee" />}
            />
            <Route path="attendee/events/:eventId/schedule" element={<SchedulePage />} />
            <Route path="attendee/sessions/:sessionId" element={<SessionDetailPage />} />
            <Route path="attendee/bookmarks" element={<BookmarksPage />} />
            <Route path="attendee/messages" element={<MessagesPage />} />
            <Route path="attendee/notifications" element={<NotificationsPage />} />
            <Route path="attendee/support" element={<SupportPage />} />
            <Route path="attendee/settings" element={<SettingsPage />} />
          </Route>
          <Route path="unauthorized" element={<ErrorPage type="403" />} />
          <Route path="server-error" element={<ErrorPage type="500" />} />
          <Route path="*" element={<ErrorPage />} />
        </Routes>
      </Suspense>
      <Toaster position="top-right" richColors closeButton />
    </MotionProvider>
  )
}
