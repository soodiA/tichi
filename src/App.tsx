import React from 'react';
import { Routes, Route, useLocation, Link, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import Splash from './pages/Splash';
import Onboarding from './pages/Onboarding';
import Login from './pages/Login';
import Home from './pages/Home';
import Lesson from './pages/Lesson';
import LessonComplete from './pages/LessonComplete';
import LessonFailed from './pages/LessonFailed';
import Profile from './pages/Profile';
import Friends from './pages/Friends';
import Leaderboard from './pages/Leaderboard';
import { useStore } from './store/useStore';
import { startBackgroundSync } from './lib/sync';
import { LEADERBOARD_ENABLED } from './lib/features';
import InstallSheet from './components/InstallSheet';

// Admin/editor/recorder pages are only for the owners; load them on demand so kids don't download them.
const PathEditor = React.lazy(() => import('./pages/PathEditor'));
const AudioRecorder = React.lazy(() => import('./pages/AudioRecorder'));
const QuestionEditor = React.lazy(() => import('./pages/QuestionEditor'));
const RecordCombos = React.lazy(() => import('./pages/RecordCombos'));
const RecordQuestionAudio = React.lazy(() => import('./pages/RecordQuestionAudio'));
const WordAudioRecorder = React.lazy(() => import('./pages/WordAudioRecorder'));
const IntroAudioRecorder = React.lazy(() => import('./pages/IntroAudioRecorder'));
const YeLessonRecorder = React.lazy(() => import('./pages/YeLessonRecorder'));
const Admin = React.lazy(() => import('./pages/Admin'));
// tichi.tichikids.ir opens the Persian-learning app directly; tichikids.ir opens the 3-button home page.
const IS_APP_HOST = typeof window !== 'undefined' && window.location.hostname.startsWith('tichi.');

const Landing = React.lazy(() => import('./pages/Landing'));

const NAV_ROUTES = ['/home', '/profile', '/friends', ...(LEADERBOARD_ENABLED ? ['/leaderboard'] : [])];

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  {
    path: '/home',
    label: 'خانه',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
      </svg>
    ),
  },
  {
    path: '/profile',
    label: 'پروفایل',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
      </svg>
    ),
  },
  {
    path: '/leaderboard',
    label: 'رقابت',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0011 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 003.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
      </svg>
    ),
  },
  {
    path: '/friends',
    label: 'دوستان',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.49 5.48c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm-3.6 13.9v-4.4h-.8v-2.8c0-.7.6-1.3 1.3-1.3h6.2c.7 0 1.3.6 1.3 1.3v2.8h-.8v4.4h-7.2z" />
        <path d="M6.5 13.5c.83 0 1.5-.67 1.5-1.5S7.33 10.5 6.5 10.5 5 11.17 5 12s.67 1.5 1.5 1.5zM6.5 14.5c-1.67 0-5 .84-5 2.5V18h10v-1c0-1.66-3.33-2.5-5-2.5z" />
      </svg>
    ),
  },
];

const BottomNav: React.FC = () => {
  const location = useLocation();

  if (!NAV_ROUTES.some((r) => location.pathname === r)) return null;

  return (
    <div
      dir="rtl"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-100 shadow-lg z-50
                 flex justify-around items-center py-2 px-2"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 8px)' }}
    >
      {navItems.filter((item) => LEADERBOARD_ENABLED || item.path !== '/leaderboard').map((item) => {
        const active = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-0.5 flex-1 py-1 rounded-xl transition-colors
              ${active ? 'text-violet-600' : 'text-gray-400'}`}
          >
            <motion.div
              animate={{ scale: active ? 1.15 : 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              {item.icon}
            </motion.div>
            <span className="text-xs font-bold">{item.label}</span>
            {active && (
              <motion.div
                layoutId="nav-indicator"
                className="w-1 h-1 rounded-full bg-violet-600"
              />
            )}
          </Link>
        );
      })}
    </div>
  );
};

const ADMIN_ROUTES = ['/admin', '/path-editor', '/audio-recorder', '/question-editor', '/record-combos', '/word-audio-recorder'];

const App: React.FC = () => {
  const location = useLocation();
  const isAdminRoute = ADMIN_ROUTES.some((r) => location.pathname === r) || (location.pathname === '/' && !IS_APP_HOST);

  React.useEffect(() => {
    // Sync the account that is actually signed in (not whichever profile happens to be first in the local DB,
    // which is the wrong one when two accounts were used on this device).
    // flushPendingSync pushes that profile plus any lesson results saved while offline, and retries on reconnect.
    return startBackgroundSync();
  }, []);

  return (
    <div className={`flex flex-col min-h-full relative ${isAdminRoute ? '' : 'max-w-md mx-auto'}`}>
      <AnimatePresence mode="wait">
        <React.Suspense fallback={null}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={IS_APP_HOST ? <Splash /> : <Landing />} />
          <Route path="/start" element={<Splash />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/login" element={<Login />} />
          <Route path="/home" element={<Home />} />
          <Route path="/lesson/:nodeId" element={<Lesson />} />
          <Route path="/lesson-complete" element={<LessonComplete />} />
          <Route path="/lesson-failed" element={<LessonFailed />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/leaderboard" element={LEADERBOARD_ENABLED ? <Leaderboard /> : <Navigate to="/home" replace />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/path-editor" element={<PathEditor />} />
          <Route path="/audio-recorder" element={<AudioRecorder />} />
          <Route path="/question-editor" element={<QuestionEditor />} />
          <Route path="/record-combos" element={<RecordCombos />} />
          <Route path="/record-audio" element={<RecordQuestionAudio />} />
          <Route path="/word-audio-recorder" element={<WordAudioRecorder />} />
          <Route path="/intro-audio-recorder" element={<IntroAudioRecorder />} />
          <Route path="/ye-lesson-recorder" element={<YeLessonRecorder />} />
        </Routes>
        </React.Suspense>
      </AnimatePresence>
      <BottomNav />
      {IS_APP_HOST && <InstallSheet />}
    </div>
  );
};

export default App;
