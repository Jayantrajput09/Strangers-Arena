import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { SocialProvider } from "./context/SocialContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { LocationProvider } from "./context/LocationContext";
import { ChatProvider } from "./context/ChatContext";
import { ChallengesProvider } from "./context/ChallengesContext";

import ErrorBoundary from "./components/ErrorBoundary";
import Loader from "./components/Loader";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicOnlyRoute from "./components/PublicOnlyRoute";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

const Explore = lazy(() => import("./pages/Explore"));
const Challenges = lazy(() => import("./pages/Challenges"));
const ChallengeDetails = lazy(() => import("./pages/ChallengeDetails"));
const CreateChallenge = lazy(() => import("./pages/CreateChallenge"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Profile = lazy(() => import("./pages/Profile"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Notifications = lazy(() => import("./pages/Notifications"));
const FindMatch = lazy(() => import("./pages/FindMatch"));
const Messages = lazy(() => import("./pages/Messages"));
const VibeMatch = lazy(() => import("./pages/VibeMatch"));
const Roulette = lazy(() => import("./pages/Roulette"));
const Settings = lazy(() => import("./pages/Settings"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <SocialProvider>
              <LocationProvider>
                <ChatProvider>
                  <ChallengesProvider>
                    <BrowserRouter>
                      <ScrollToTop />

                      <Suspense fallback={<Loader />}>
                        <Routes>
                          {/* ---------- Public ---------- */}
                          <Route path="/" element={<Landing />} />
                          <Route
                            path="/login"
                            element={
                              <PublicOnlyRoute>
                                <Login />
                              </PublicOnlyRoute>
                            }
                          />
                          <Route
                            path="/register"
                            element={
                              <PublicOnlyRoute>
                                <Register />
                              </PublicOnlyRoute>
                            }
                          />

                          {/* ---------- STANDALONE (no main navbar) ---------- */}
                          <Route path="/profile" element={<Profile />} />
                          <Route
                            path="/messages"
                            element={
                              <ProtectedRoute>
                                <Messages />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/challenge/:id"
                            element={
                              <ProtectedRoute>
                                <ChallengeDetails />
                              </ProtectedRoute>
                            }
                          />

                          {/* ---------- MAIN APP (with navbar) ---------- */}
                          <Route
                            element={
                              <ProtectedRoute>
                                <MainLayout />
                              </ProtectedRoute>
                            }
                          >
                            <Route path="/arena" element={<Home />} />
                            <Route path="/explore" element={<Explore />} />
                            <Route
                              path="/challenges"
                              element={<Challenges />}
                            />
                            <Route
                              path="/create"
                              element={<CreateChallenge />}
                            />
                            <Route
                              path="/find-match"
                              element={<FindMatch />}
                            />
                            <Route
                              path="/leaderboard"
                              element={<Leaderboard />}
                            />
                            <Route path="/dashboard" element={<Dashboard />} />
                            
                            <Route path="/settings" element={<Settings />} />
                            <Route
                              path="/vibe-match"
                              element={<VibeMatch />}
                            />
                            <Route path="/roulette" element={<Roulette />} />
                            <Route
                              path="/notifications"
                              element={<Notifications />}
                            />
                          </Route>

                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Suspense>
                    </BrowserRouter>
                  </ChallengesProvider>
                </ChatProvider>
              </LocationProvider>
            </SocialProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;