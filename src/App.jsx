// import { BrowserRouter, Routes, Route } from "react-router-dom";
// import { useAuth } from "./context/AuthContext";
// import { ThemeProvider } from "./context/ThemeContext.jsx";
// import { SocketProvider } from "./context/SocketContext.jsx";
// import Layout from "./components/Layout";
// import PrivateRoute from "./components/PrivateRoute";
// import Landing from "./pages/Landing";
// import Login from "./pages/Login";
// import Register from "./pages/Register";
// import Home from "./pages/Home";
// import Discover from "./pages/Discover";
// import LogWorkout from "./pages/LogWorkout";
// import Activity from "./pages/Activity";
// import Profile from "./pages/Profile";
// import EditProfile from "./pages/EditProfile";
// import ForgotPassword from "./pages/ForgotPassword";
// import AccountSetting from "./pages/AccountSetting";
// import HelpCenter from "./pages/HelpCenter";
// import PrivacyPolicy from "./pages/PrivacyPolicy";
// import TermsOfService from "./pages/TermsOfService";
// import WorkoutPost from "./pages/WorkoutPost";
// import NotificationSettings from "./pages/NotificationSettings";
// import WorkoutDetailPage from "./pages/WorkoutDetailPage.jsx";
// import VerifyEmail from "./pages/VerifyEmail.jsx";
// import VerifyEmailConfirm from "./pages/verifyEmailConfirm.jsx";
// import OAuthCallback from "./pages/OAuthCallback";
// import { Toaster } from "react-hot-toast";

// function App() {
//   const { user } = useAuth();

//   return (
//     <ThemeProvider>
//       <BrowserRouter>
//         <SocketProvider>
//           <Toaster
//             position="top-center"
//             toastOptions={{
//               duration: 3000,
//               style: {
//                 background: "#1a1a1a",
//                 color: "#ffffff",
//                 border: "1px solid #8b5cf6",
//                 borderRadius: "12px",
//               },
//               success: {
//                 iconTheme: {
//                   primary: "#00C9A7",
//                   secondary: "#ffffff",
//                 },
//               },
//             }}
//           />
//           <Routes>
//             {/* Public routes (no bottom nav) */}
//             <Route path="/" element={<Landing />} />
//             <Route path="/login" element={<Login />} />
//             <Route path="/register" element={<Register />} />
//             <Route path="/forgot-password" element={<ForgotPassword />} />
//             <Route path="/privacy-policy" element={<PrivacyPolicy />} />
//             <Route path="/terms-of-service" element={<TermsOfService />} />
//             <Route path="/oauth/callback" element={<OAuthCallback />} />
//             <Route
//               path="/settings/notifications"
//               element={<NotificationSettings />}
//             />
//             <Route path="/verify-email" element={<VerifyEmail />} />
//             <Route
//               path="/verify-email/confirm"
//               element={<VerifyEmailConfirm />}
//             />

//             {/* Protected routes (with bottom nav) */}
//             <Route element={<Layout key={user?._id || "guest"} />}>
//               <Route
//                 path="/home"
//                 element={
//                   <PrivateRoute>
//                     <Home key={user?._id || "guest"} />
//                   </PrivateRoute>
//                 }
//               />
//               <Route
//                 path="/discover"
//                 element={
//                   <PrivateRoute>
//                     <Discover key={user?._id || "guest"} />
//                   </PrivateRoute>
//                 }
//               />
//               <Route
//                 path="/log"
//                 element={
//                   <PrivateRoute>
//                     <LogWorkout key={user?._id || "guest"} />
//                   </PrivateRoute>
//                 }
//               />
//               <Route
//                 path="/activity"
//                 element={
//                   <PrivateRoute>
//                     <Activity key={user?._id || "guest"} />
//                   </PrivateRoute>
//                 }
//               />
//               <Route
//                 path="/profile"
//                 element={
//                   <PrivateRoute>
//                     <Profile key={user?._id || "guest"} />
//                   </PrivateRoute>
//                 }
//               />
//               <Route
//                 path="/profile/:userId"
//                 element={
//                   <PrivateRoute>
//                     <Profile key={user?._id || "guest"} />
//                   </PrivateRoute>
//                 }
//               />

//               {/* SOCIAL POST — respects, comments, single image */}
//               <Route
//                 path="/workout/:postId"
//                 element={
//                   <PrivateRoute>
//                     <WorkoutPost key={user?._id || "guest"} />
//                   </PrivateRoute>
//                 }
//               />

//               {/* WORKOUT PLAN DETAIL — exercises, sets, "Start Workout" */}
//               <Route
//                 path="/workout-plan/:workoutId"
//                 element={
//                   <PrivateRoute>
//                     <WorkoutDetailPage />
//                   </PrivateRoute>
//                 }
//               />
//             </Route>

//             {/* Other protected routes without bottom nav */}
//             <Route
//               path="/edit-profile"
//               element={
//                 <PrivateRoute>
//                   <EditProfile key={user?._id || "guest"} />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/account-setting"
//               element={
//                 <PrivateRoute>
//                   <AccountSetting key={user?._id || "guest"} />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/help"
//               element={
//                 <PrivateRoute>
//                   <HelpCenter key={user?._id || "guest"} />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/privacy"
//               element={
//                 <PrivateRoute>
//                   <PrivacyPolicy key={user?._id || "guest"} />
//                 </PrivateRoute>
//               }
//             />
//             <Route
//               path="/terms"
//               element={
//                 <PrivateRoute>
//                   <TermsOfService key={user?._id || "guest"} />
//                 </PrivateRoute>
//               }
//             />
//           </Routes>
//         </SocketProvider>
//       </BrowserRouter>
//     </ThemeProvider>
//   );
// }

// export default App;

import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { SocketProvider } from "./context/SocketContext.jsx";
import PrivateRoute from "./components/PrivateRoute";
import { Toaster } from "react-hot-toast";

// Lazy-loaded components
const Layout = lazy(() => import("./components/Layout"));

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Home = lazy(() => import("./pages/Home"));
const Discover = lazy(() => import("./pages/Discover"));
const LogWorkout = lazy(() => import("./pages/LogWorkout"));
const Activity = lazy(() => import("./pages/Activity"));
const Profile = lazy(() => import("./pages/Profile"));
const EditProfile = lazy(() => import("./pages/EditProfile"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/resetPassword"));
const AccountSetting = lazy(() => import("./pages/AccountSetting"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const WorkoutPost = lazy(() => import("./pages/WorkoutPost"));
const NotificationSettings = lazy(() => import("./pages/NotificationSettings"));
const WorkoutDetailPage = lazy(() => import("./pages/WorkoutDetailPage.jsx"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail.jsx"));
const VerifyEmailConfirm = lazy(() => import("./pages/verifyEmailConfirm.jsx"));
const OAuthCallback = lazy(() => import("./pages/OAuthCallback"));

function App() {
  const { user } = useAuth();

  return (
    <ThemeProvider>
      <BrowserRouter>
        <SocketProvider>
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 3000,
              style: {
                background: "#1a1a1a",
                color: "#ffffff",
                border: "1px solid #8b5cf6",
                borderRadius: "12px",
              },
              success: {
                iconTheme: {
                  primary: "#00C9A7",
                  secondary: "#ffffff",
                },
              },
            }}
          />

          <Suspense
            fallback={
              <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] text-white">
                <p>Loading Zyft...</p>
              </div>
            }
          >
            <Routes>
              {/* Public routes (no bottom nav) */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-of-service" element={<TermsOfService />} />
              <Route path="/oauth/callback" element={<OAuthCallback />} />
              <Route
                path="/settings/notifications"
                element={<NotificationSettings />}
              />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route
                path="/verify-email/confirm"
                element={<VerifyEmailConfirm />}
              />

              {/* Protected routes (with bottom nav) */}
              <Route element={<Layout key={user?._id || "guest"} />}>
                <Route
                  path="/home"
                  element={
                    <PrivateRoute>
                      <Home key={user?._id || "guest"} />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/discover"
                  element={
                    <PrivateRoute>
                      <Discover key={user?._id || "guest"} />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/log"
                  element={
                    <PrivateRoute>
                      <LogWorkout key={user?._id || "guest"} />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/activity"
                  element={
                    <PrivateRoute>
                      <Activity key={user?._id || "guest"} />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <PrivateRoute>
                      <Profile key={user?._id || "guest"} />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/profile/:userId"
                  element={
                    <PrivateRoute>
                      <Profile key={user?._id || "guest"} />
                    </PrivateRoute>
                  }
                />

                {/* Social post */}
                <Route
                  path="/workout/:postId"
                  element={
                    <PrivateRoute>
                      <WorkoutPost key={user?._id || "guest"} />
                    </PrivateRoute>
                  }
                />

                {/* Workout plan detail */}
                <Route
                  path="/workout-plan/:workoutId"
                  element={
                    <PrivateRoute>
                      <WorkoutDetailPage />
                    </PrivateRoute>
                  }
                />
              </Route>

              {/* Other protected routes without bottom nav */}
              <Route
                path="/edit-profile"
                element={
                  <PrivateRoute>
                    <EditProfile key={user?._id || "guest"} />
                  </PrivateRoute>
                }
              />
              <Route
                path="/account-setting"
                element={
                  <PrivateRoute>
                    <AccountSetting key={user?._id || "guest"} />
                  </PrivateRoute>
                }
              />
              <Route
                path="/help"
                element={
                  <PrivateRoute>
                    <HelpCenter key={user?._id || "guest"} />
                  </PrivateRoute>
                }
              />
              <Route
                path="/privacy"
                element={
                  <PrivateRoute>
                    <PrivacyPolicy key={user?._id || "guest"} />
                  </PrivateRoute>
                }
              />
              <Route
                path="/terms"
                element={
                  <PrivateRoute>
                    <TermsOfService key={user?._id || "guest"} />
                  </PrivateRoute>
                }
              />
            </Routes>
          </Suspense>
        </SocketProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
