import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import { LanguageProvider } from './LanguageContext';
import Home from './pages/Home';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import BackgroundAnimation from './components/BackgroundAnimation';
import { OfflineIndicator } from './components/OfflineIndicator';

const WinterSnowfall = lazy(() => import('./components/WinterSnowfall'));
const NewYearCelebration = lazy(() => import('./components/NewYearCelebration'));
const OnboardingTour = lazy(() => import('./components/OnboardingTour'));

const Admin = lazy(() => import('./pages/Admin'));
const Profile = lazy(() => import('./pages/Profile'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Statistics = lazy(() => import('./pages/Statistics'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const Login = lazy(() => import('./pages/Login'));
const IslamicHub = lazy(() => import('./pages/IslamicHub'));
const FamilyGames = lazy(() => import('./pages/FamilyGames'));
const InvitationStudioPage = lazy(() => import('./modules/invitation-studio/pages/InvitationStudioPage'));
const PublicInvitationPage = lazy(() => import('./modules/invitation-studio/pages/PublicInvitationPage'));

function PageLoader() {
  return (
    <div className="flex justify-center items-center min-h-[45vh]">
      <div className="w-10 h-10 rounded-full border-4 border-[#0E7C86]/20 border-t-[#0F223A] animate-spin" />
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const isStandaloneInvite = location.pathname.startsWith('/invite/');

  // Render published digital invitation links truly full-screen with zero site chrome
  if (isStandaloneInvite) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/invite/:slug" element={<PublicInvitationPage />} />
          </Routes>
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-[#1F2A28] font-sans relative flex flex-col">
      <BackgroundAnimation />
      <Suspense fallback={null}>
        <WinterSnowfall />
      </Suspense>
      <Suspense fallback={null}>
        <NewYearCelebration />
      </Suspense>
      <Navbar />
      <main className="flex-grow p-3 sm:p-4 md:p-8 relative z-10">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/member/:id" element={<Profile />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/statistics" element={<Statistics />} />
            <Route path="/about" element={<AboutUs />} />
            <Route path="/islamic" element={<IslamicHub />} />
            <Route path="/islamic/*" element={<IslamicHub />} />
            <Route path="/games" element={<FamilyGames />} />
            <Route path="/invitations" element={<InvitationStudioPage />} />
            <Route path="/invitations/*" element={<InvitationStudioPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <OfflineIndicator />
      <Suspense fallback={null}>
        <OnboardingTour />
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Router>
          <AppShell />
        </Router>
      </AuthProvider>
    </LanguageProvider>
  );
}
