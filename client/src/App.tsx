import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout, ScrollToTop } from './components/layout/Layout';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { FullPageLoader } from './components/ui';

const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const SearchResults = lazy(() => import('./pages/SearchResults'));
const TrainDetails = lazy(() => import('./pages/TrainDetails'));
const SeatAvailability = lazy(() => import('./pages/SeatAvailability'));
const PassengerDetails = lazy(() => import('./pages/PassengerDetails'));
const Review = lazy(() => import('./pages/Review'));
const Payment = lazy(() => import('./pages/Payment'));
const Confirmation = lazy(() => import('./pages/Confirmation'));
const PnrStatus = lazy(() => import('./pages/PnrStatus'));
const LiveStatus = lazy(() => import('./pages/LiveStatus'));
const TrainSchedule = lazy(() => import('./pages/TrainSchedule'));
const MyBookings = lazy(() => import('./pages/MyBookings'));
const Profile = lazy(() => import('./pages/Profile'));
const Help = lazy(() => import('./pages/Help'));
const Contact = lazy(() => import('./pages/Contact'));
const Legal = lazy(() => import('./pages/Legal'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <Layout>
        <Suspense fallback={<FullPageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />

            {/* Auth */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Search & booking */}
            <Route path="/trains" element={<SearchResults />} />
            <Route path="/trains/:id" element={<TrainDetails />} />
            <Route path="/trains/:id/availability" element={<SeatAvailability />} />
            <Route path="/trains/:id/schedule" element={<TrainSchedule />} />

            {/* Booking workflow (auth required) */}
            <Route
              path="/booking/passengers"
              element={<ProtectedRoute><PassengerDetails /></ProtectedRoute>}
            />
            <Route path="/booking/review" element={<ProtectedRoute><Review /></ProtectedRoute>} />
            <Route path="/booking/payment" element={<ProtectedRoute><Payment /></ProtectedRoute>} />
            <Route path="/booking/confirmation/:id" element={<ProtectedRoute><Confirmation /></ProtectedRoute>} />

            {/* Information pages */}
            <Route path="/pnr" element={<PnrStatus />} />
            <Route path="/live" element={<LiveStatus />} />
            <Route path="/schedule" element={<TrainSchedule />} />
            <Route path="/bookings" element={<ProtectedRoute><MyBookings /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/help" element={<Help />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/legal/:doc" element={<Legal />} />

            {/* Admin */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </ErrorBoundary>
  );
}
