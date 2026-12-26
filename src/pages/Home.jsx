// import { useState, useEffect, useMemo, useCallback } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { useAuth } from "../context/AuthContext.jsx";
// import { useTranslation } from "react-i18next";
// import {
//   RefreshCw,
//   Target,
//   Dumbbell,
//   Zap,
//   Flame,
//   CalendarDays,
//   Users,
// } from "lucide-react";

// import {
//   getPosts,
//   updatePost,
//   deletePost,
//   respectPost,
//   toggleRepost,
// } from "../api/posts";

// import { getUserStats, updateUserGoal } from "../api/stats";
// import api from "../api/axios";
// //import { getUserProfile, getUserSplit } from "../api/users";
// import WorkoutSplitModal from "../components/WorkoutSplitModal";
// import FeedPostCard from "../components/FeedPostCard";
// import { useSocket } from "../context/SocketContext.jsx";
// import WorkoutCard from "../components/WorkoutCard";

// // Internal keys used for data/indexing — NOT translated directly.
// // Display labels are looked up via t(`home:days.${DAYS[i].toLowerCase()}`).
// const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// // ─── Skeleton primitive (shared shape/feel across the app) ───
// const Skel = ({ className = "" }) => (
//   <div className={`bg-white/[0.06] rounded-lg animate-pulse ${className}`} />
// );

// // ─── Energy card stats skeleton (mirrors the 3-tile grid) ───
// const EnergyStatsSkeleton = () => (
//   <div className="grid grid-cols-3 gap-3">
//     {Array.from({ length: 3 }).map((_, i) => (
//       <div
//         key={i}
//         className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col items-center gap-1.5"
//       >
//         <Skel className="w-7 h-7 rounded-full" />
//         <Skel className="h-5 w-8" />
//         <Skel className="h-2 w-14" />
//       </div>
//     ))}
//   </div>
// );

// // ─── Single feed post skeleton (mirrors FeedPostCard's rough shape) ───
// const FeedPostSkeleton = () => (
//   <div className="bg-[#13131f] rounded-2xl border border-white/5 p-4">
//     <div className="flex items-center gap-3 mb-3">
//       <Skel className="w-10 h-10 rounded-full shrink-0" />
//       <div className="flex-1 space-y-1.5">
//         <Skel className="h-3.5 w-1/3" />
//         <Skel className="h-2.5 w-1/4" />
//       </div>
//     </div>
//     <Skel className="w-full h-40 rounded-xl mb-3" />
//     <div className="flex gap-2">
//       <Skel className="flex-1 h-10 rounded-xl" />
//       <Skel className="flex-1 h-10 rounded-xl" />
//       <Skel className="flex-1 h-10 rounded-xl" />
//     </div>
//   </div>
// );

// const FeedSkeleton = () => (
//   <div className="space-y-4">
//     {Array.from({ length: 3 }).map((_, i) => (
//       <FeedPostSkeleton key={i} />
//     ))}
//   </div>
// );

// // ─── Full-page skeleton shown while auth is initializing ───
// const HomeSkeleton = () => (
//   <div className="min-h-screen bg-[#0a0a0a] text-white pt-4 pb-28 px-4 max-w-lg mx-auto">
//     {/* Header */}
//     <div className="flex items-center justify-between mb-6">
//       <div className="space-y-2">
//         <Skel className="h-2.5 w-10" />
//         <Skel className="h-4 w-40" />
//       </div>
//       <Skel className="w-9 h-9 rounded-full" />
//     </div>

//     {/* Energy card */}
//     <div className="bg-[#13131f] rounded-2xl p-4 mb-4 border border-white/5">
//       <div className="flex items-center justify-between mb-3">
//         <Skel className="h-4 w-28" />
//         <Skel className="h-5 w-20 rounded-full" />
//       </div>
//       <Skel className="h-1.5 w-full rounded-full mb-4" />
//       <EnergyStatsSkeleton />
//       <div className="mt-3 pt-3 border-t border-white/5">
//         <Skel className="h-2.5 w-24 mb-2" />
//         <div className="flex gap-1">
//           {DAYS.map((d) => (
//             <Skel key={d} className="flex-1 h-9 rounded-lg" />
//           ))}
//         </div>
//       </div>
//     </div>

//     {/* Quick actions */}
//     <div className="grid grid-cols-2 gap-3 mb-6">
//       <Skel className="h-16 rounded-2xl" />
//       <Skel className="h-16 rounded-2xl" />
//     </div>

//     {/* Feed tabs */}
//     <div className="flex items-center justify-between mb-4">
//       <Skel className="h-8 w-40 rounded-xl" />
//       <Skel className="h-3 w-12" />
//     </div>

//     {/* Feed */}
//     <FeedSkeleton />
//   </div>
// );

// export default function Home() {
//   const { user, authReady, resetKey } = useAuth();
//   const { t } = useTranslation(["home", "common"]);
//   const navigate = useNavigate();
//   const [posts, setPosts] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [stats, setStats] = useState(null);
//   const [statsLoading, setStatsLoading] = useState(true);
//   const [showGoalModal, setShowGoalModal] = useState(false);
//   const [newGoalInput, setNewGoalInput] = useState("");

//   const [showSplitModal, setShowSplitModal] = useState(false);
//   const [showPlanPreview, setShowPlanPreview] = useState(false);

//   const [userSplit, setUserSplit] = useState(Array(7).fill("Rest"));
//   const [splitLoading, setSplitLoading] = useState(false);
//   const { isUserOnline } = useSocket();

//   // ── Feed tab state: "community" (global/public) or "following" ──
//   const [feedType, setFeedType] = useState("community");

//   // ── NEW: Fetch full user profile to get avatar ──
//   const [fullUser, setFullUser] = useState(null);

//   // ── WorkoutCard state & helpers ──
//   const [todayWorkout] = useState({
//     completed: false,
//     completedAt: null,
//     duration: null,
//   });

//   const getSplitType = (label) => {
//     const map = {
//       push: "push",
//       pull: "pull",
//       legs: "legs",
//       leg: "legs",
//       upper: "push",
//       lower: "legs",
//       "full body": "fullbody",
//       fullbody: "fullbody",
//       chest: "chest",
//       back: "back",
//       shoulders: "shoulders",
//       shoulder: "shoulders",
//       arms: "arms",
//       arm: "arms",
//       cardio: "cardio",
//     };
//     return map[label?.toLowerCase()] || "fullbody";
//   };

//   const getDefaultExercises = (label) => {
//     const type = getSplitType(label);
//     const exercises = {
//       push: [
//         "Bench Press",
//         "Overhead Press",
//         "Incline DB Press",
//         "Lateral Raises",
//         "Tricep Pushdowns",
//         "Skull Crushers",
//       ],
//       pull: [
//         "Deadlifts",
//         "Pull-ups",
//         "Barbell Rows",
//         "Face Pulls",
//         "Barbell Curls",
//         "Hammer Curls",
//       ],
//       legs: [
//         "Squats",
//         "Romanian Deadlifts",
//         "Leg Press",
//         "Leg Curls",
//         "Calf Raises",
//         "Leg Extensions",
//       ],
//       fullbody: [
//         "Squats",
//         "Bench Press",
//         "Barbell Rows",
//         "Overhead Press",
//         "Lat Pulldowns",
//         "Leg Curls",
//         "Bicep Curls",
//         "Tricep Extensions",
//       ],
//       chest: [
//         "Bench Press",
//         "Incline DB Press",
//         "Cable Flyes",
//         "Dips",
//         "Tricep Pushdowns",
//         "Overhead Extensions",
//       ],
//       back: [
//         "Deadlifts",
//         "Barbell Rows",
//         "Lat Pulldowns",
//         "Seated Cable Rows",
//         "Barbell Curls",
//         "Preacher Curls",
//       ],
//       shoulders: [
//         "Overhead Press",
//         "Lateral Raises",
//         "Rear Delt Flyes",
//         "Shrugs",
//         "Hanging Leg Raises",
//         "Planks",
//       ],
//       arms: [
//         "Close-Grip Bench",
//         "Skull Crushers",
//         "Tricep Dips",
//         "Barbell Curls",
//         "Incline Curls",
//         "Concentration Curls",
//       ],
//       cardio: [
//         "Running",
//         "Cycling",
//         "Rowing",
//         "Jump Rope",
//         "Stair Master",
//         "Swimming",
//       ],
//     };
//     return (exercises[type] || []).map((name) => ({ name }));
//   };

//   const handleLogTodayWorkout = async () => {
//     navigate("/log");
//   };

//   useEffect(() => {
//     if (!authReady || !user?._id) return;

//     const fetchFullUser = async () => {
//       try {
//         const { data } = await api.get(`/users/id/${user._id}`);
//         setFullUser(data.user);
//       } catch (err) {
//         console.error("Failed to fetch full user:", err);
//       }
//     };

//     fetchFullUser();
//   }, [authReady, user?._id, resetKey]);

//   // Use full user data if available, fallback to auth context user
//   const currentUser = fullUser || user;

//   const refreshStats = useCallback(async () => {
//     if (!user?._id) return;
//     setStatsLoading(true);
//     try {
//       const { data } = await getUserStats();
//       setStats(data);
//     } catch (err) {
//       console.error("Failed to refresh stats:", err);
//     } finally {
//       setStatsLoading(false);
//     }
//   }, [user?._id]);

//   const userId = user?._id;

//   const fetchUserSplit = useCallback(async () => {
//     if (!userId) {
//       setUserSplit(Array(7).fill("Rest"));
//       setSplitLoading(false);
//       return;
//     }

//     setSplitLoading(true);

//     try {
//       const response = await api.get(`/users/${userId}/split`);

//       console.log("User split API response:", response.data);

//       const split = response.data?.data?.split ?? response.data?.split;

//       setUserSplit(
//         Array.isArray(split)
//           ? Array.from({ length: 7 }, (_, index) => split[index] || "Rest")
//           : Array(7).fill("Rest"),
//       );
//     } catch (err) {
//       console.error(
//         "Failed to fetch user split:",
//         err.response?.data || err.message,
//       );

//       setUserSplit(Array(7).fill("Rest"));
//     } finally {
//       setSplitLoading(false);
//     }
//   }, [userId]);

//   // Fetch posts for whichever feed tab is active
//   const fetchPosts = useCallback(async (type, signalCancelled) => {
//     setLoading(true);
//     setError(null);
//     try {
//       const { data } = await getPosts({ type, limit: 50 });
//       if (signalCancelled?.()) return;
//       setPosts(data.data?.posts ?? []);
//     } catch (err) {
//       if (signalCancelled?.()) return;
//       console.error(err.response?.data?.message || err.message);
//       setError(err.response?.data?.message || "Failed to load data");
//     } finally {
//       if (!signalCancelled?.()) setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     if (!authReady) return;
//     setStats(null);
//     setPosts([]);
//     setError(null);
//     setLoading(true);
//     setStatsLoading(true);
//     setUserSplit(Array(7).fill("Rest"));
//   }, [authReady, resetKey]);

//   // Stats load once per auth/reset cycle — not tied to feed tab
//   useEffect(() => {
//     if (!authReady) return;
//     let cancelled = false;

//     async function loadStats() {
//       try {
//         const { data } = await getUserStats();
//         if (cancelled) return;
//         setStats(data);
//       } catch (err) {
//         if (cancelled) return;
//         console.error(err.response?.data?.message || err.message);
//       } finally {
//         if (!cancelled) setStatsLoading(false);
//       }
//     }

//     loadStats();
//     return () => {
//       cancelled = true;
//     };
//   }, [authReady, resetKey]);

//   // Posts reload whenever auth/reset cycles OR the feed tab changes
//   useEffect(() => {
//     if (!authReady) return;
//     let cancelled = false;
//     fetchPosts(feedType, () => cancelled);
//     return () => {
//       cancelled = true;
//     };
//   }, [authReady, resetKey, feedType, fetchPosts]);

//   useEffect(() => {
//     if (stats) {
//       console.log("Raw stats:", stats);
//       console.log("Consistency:", stats.consistency);
//       console.log("Workouts:", stats.workouts);
//       console.log("Goals completed:", stats.goalsCompleted);
//       console.log("Total goals:", stats.totalGoals);
//     }
//   }, [stats]);

//   useEffect(() => {
//     if (!authReady || !user?._id) return;
//     fetchUserSplit();
//   }, [authReady, user?._id, fetchUserSplit]);

//   useEffect(() => {
//     if (!authReady || !user?._id) return;
//     const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
//     const interval = setInterval(() => {
//       console.log("⏰ 24hr tick — refreshing stats");
//       refreshStats();
//     }, TWENTY_FOUR_HOURS);
//     return () => clearInterval(interval);
//   }, [authReady, user?._id, refreshStats]);

//   const goalsCompleted = stats?.goalsCompleted;
//   const totalGoals = stats?.totalGoals;

//   useEffect(() => {
//     const allGoalsAchieved = totalGoals > 0 && goalsCompleted >= totalGoals;
//     if (!allGoalsAchieved) return;

//     const now = new Date();
//     const midnight = new Date(
//       now.getFullYear(),
//       now.getMonth(),
//       now.getDate() + 1,
//       0,
//       0,
//       0,
//       0,
//     );
//     const msUntilMidnight = midnight.getTime() - now.getTime();

//     console.log(
//       `🎯 All goals achieved! Stats reset scheduled in ${Math.round(msUntilMidnight / 1000 / 60)} min`,
//     );

//     const timer = setTimeout(() => {
//       console.log("🌅 Midnight — resetting stats for new day");
//       setStats(null);
//       refreshStats();
//     }, msUntilMidnight);

//     return () => clearTimeout(timer);
//   }, [goalsCompleted, totalGoals, refreshStats]);

//   const handleUpdatePost = async (postId, updates) => {
//     try {
//       const { data } = await updatePost(postId, updates);
//       setPosts((prev) => prev.map((p) => (p._id === postId ? data.data : p)));
//       return data.data;
//     } catch (err) {
//       console.error("Failed to update post:", err);
//       throw err;
//     }
//   };

//   const handleDeletePost = async (postId) => {
//     if (!confirm("Delete this post? This can't be undone.")) return;
//     try {
//       await deletePost(postId);
//       setPosts((prev) => prev.filter((p) => p._id !== postId));
//     } catch {
//       alert("Failed to delete post");
//     }
//   };

//   const handleRespect = async (postId) => {
//     try {
//       const res = await respectPost(postId);

//       const responseData = res.data?.data ?? res.data;

//       const respected = responseData?.respected ?? responseData?.didRespect;

//       const respectCount = responseData?.respectCount;

//       if (typeof respected !== "boolean" || typeof respectCount !== "number") {
//         console.error("Unexpected respect API response:", res.data);
//         throw new Error("Unexpected respect response.");
//       }

//       setPosts((prev) =>
//         prev.map((post) => {
//           // Normal post
//           if (post._id?.toString() === postId.toString()) {
//             return {
//               ...post,
//               didRespect: respected,
//               respectCount,
//             };
//           }

//           // Repost containing the original post
//           if (post.originalPost?._id?.toString() === postId.toString()) {
//             return {
//               ...post,
//               didRespect: respected,
//               respectCount,
//               originalPost: {
//                 ...post.originalPost,
//                 didRespect: respected,
//                 respectCount,
//               },
//             };
//           }

//           return post;
//         }),
//       );
//     } catch (err) {
//       console.error("Respect failed:", err);

//       // showToast(
//       //   err.response?.data?.message || "Failed to update respect.",
//       //   "error",
//       // );
//       console.error(err.response?.data?.message || "Failed to update respect.");
//       throw err;
//     }
//   };

//   const handleRepost = async (postId) => {
//     const response = await toggleRepost(postId);

//     console.log("REPOST RESPONSE:", response.data);

//     const reposted = response.data?.data?.reposted;

//     if (typeof reposted !== "boolean") {
//       throw new Error("Unexpected repost response");
//     }

//     const feedResponse = await getPosts({
//       type: feedType,
//       limit: 50,
//     });

//     const updatedPosts = feedResponse.data?.data?.posts ?? [];

//     console.log("ALL POSTS:", updatedPosts);

//     console.log(
//       "REPOSTED POSTS:",
//       updatedPosts.filter((post) => post.isRepost === true),
//     );

//     setPosts(updatedPosts);

//     return reposted;
//   };

//   const handleSetGoal = async () => {
//     const val = parseInt(newGoalInput);
//     if (!val || val < 1) return;
//     try {
//       await updateUserGoal(val);
//       refreshStats();
//       setShowGoalModal(false);
//       setNewGoalInput("");
//     } catch (err) {
//       console.error("Failed to set goal:", err);
//     }
//   };

//   const userInitial = currentUser?.name?.charAt(0).toUpperCase() || "Y";

//   // ── Greeting now pulls from home.json instead of hardcoded English ──
//   const greeting = () => {
//     const hour = new Date().getHours();
//     if (hour < 12) return t("home:greeting.morning");
//     if (hour < 17) return t("home:greeting.afternoon");
//     return t("home:greeting.evening");
//   };

//   const todayStats = useMemo(
//     () =>
//       stats ?? {
//         goalsCompleted: 0,
//         totalGoals: 0,
//         workouts: 0,
//         consistency: 0,
//         calories: 0,
//       },
//     [stats],
//   );

//   // ── CHANGED: Zero-state detection for novice users ──
//   // When the user has no logged data yet, don't show demotivating "0"/"0%"
//   // values. Instead, show encouraging placeholder text/values.
//   const hasWorkoutData = useMemo(
//     () =>
//       todayStats.workouts > 0 ||
//       todayStats.calories > 0 ||
//       todayStats.consistency > 0,
//     [todayStats.workouts, todayStats.calories, todayStats.consistency],
//   );

//   const hasSplitConfigured = useMemo(
//     () => userSplit.some((day) => day && day !== "Rest"),
//     [userSplit],
//   );

//   const goalProgress = useMemo(() => {
//     if (!todayStats.totalGoals) return 0;
//     return Math.min(
//       (todayStats.goalsCompleted / todayStats.totalGoals) * 100,
//       100,
//     );
//   }, [todayStats.goalsCompleted, todayStats.totalGoals]);

//   const todayIndex = useMemo(() => {
//     const day = new Date().getDay();
//     return day === 0 ? 6 : day - 1;
//   }, []);

//   const todayLabel = userSplit[todayIndex];

//   if (!authReady) {
//     return <HomeSkeleton />;
//   }

//   return (
//     <div className="min-h-screen bg-[#0a0a0a] text-white pt-4 pb-28 px-4 max-w-lg mx-auto">
//       {/* ── Header ── */}
//       <div className="flex items-center justify-between mb-6">
//         <div>
//           <p className="text-xs text-gray-500 font-extrabold uppercase tracking-widest mb-0.5">
//             {t("common:appName")}
//           </p>
//           <h1 className="text-lg text-gray-300 leading-tight">
//             {greeting()},{" "}
//             {currentUser?.name?.split(" ")[0] || t("home:athleteFallback")} 👋
//           </h1>
//         </div>
//         <div className="relative">
//           <Link
//             to="/profile"
//             className="w-9 h-9 rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#a78bfa] flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-purple-400 transition-all"
//           >
//             {currentUser?.avatar ? (
//               <img
//                 src={currentUser.avatar}
//                 alt={t("home:athleteFallback")}
//                 className="w-full h-full object-cover"
//               />
//             ) : (
//               <span className="text-sm font-bold">{userInitial}</span>
//             )}
//           </Link>
//           {isUserOnline(currentUser?._id) && (
//             <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0a0a0a]" />
//           )}
//         </div>
//       </div>

//       {/* ── Today's Energy Card ── */}
//       <div className="bg-[#13131f] rounded-2xl p-4 mb-4 border border-white/5 relative overflow-hidden">
//         <div className="absolute -top-6 -right-6 w-32 h-32 bg-purple-600/10 rounded-full blur-2xl pointer-events-none" />

//         <div className="flex items-center justify-between mb-1">
//           <h2 className="text-sm font-semibold text-gray-300">
//             {t("home:energy.title")}
//           </h2>
//           <div className="flex items-center gap-2">
//             <button
//               onClick={refreshStats}
//               disabled={statsLoading}
//               className="text-gray-600 hover:text-gray-400 transition-colors disabled:opacity-30"
//               title={t("home:energy.refreshTitle")}
//             >
//               <RefreshCw
//                 size={12}
//                 className={statsLoading ? "animate-spin" : ""}
//               />
//             </button>

//             <button
//               onClick={() => !todayStats.totalGoals && setShowGoalModal(true)}
//               className={`text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 transition-all ${
//                 todayStats.totalGoals
//                   ? "text-gray-400 bg-[#2a2a3e] border border-white/5"
//                   : "text-gray-500 bg-white/5 hover:bg-white/10 hover:text-gray-300 border border-white/5"
//               }`}
//               title={
//                 todayStats.totalGoals
//                   ? t("home:energy.goalProgressTitle")
//                   : t("home:energy.setGoalTitle")
//               }
//             >
//               <Target
//                 size={12}
//                 className={
//                   todayStats.totalGoals ? "text-gray-500" : "text-gray-600"
//                 }
//               />
//               {todayStats.totalGoals
//                 ? todayLabel === "Rest"
//                   ? t("home:energy.restDayGoal")
//                   : t("home:energy.goalSet", { count: todayStats.totalGoals })
//                 : t("home:energy.setGoalCta")}
//             </button>
//           </div>
//         </div>

//         <div className="w-full h-1.5 bg-white/10 rounded-full mb-4 overflow-hidden">
//           <div
//             className="h-full bg-gradient-to-r from-[#8b5cf6] to-[#a78bfa] rounded-full transition-all duration-700"
//             style={{ width: `${goalProgress}%` }}
//           />
//         </div>

//         {statsLoading ? (
//           <EnergyStatsSkeleton />
//         ) : (
//           <div className="grid grid-cols-3 gap-3">
//             <Link
//               to="/workouts"
//               className="bg-[#8b5cf6]/10 border border-[#8b5cf6]/20 rounded-xl p-3 flex flex-col items-center gap-1 hover:bg-[#8b5cf6]/20 transition-colors"
//             >
//               <div className="w-7 h-7 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center">
//                 <Target size={14} className="text-purple-400" />
//               </div>
//               <span
//                 className={`text-lg font-bold ${hasWorkoutData ? "" : "text-gray-600"}`}
//               >
//                 {hasWorkoutData ? todayStats.workouts : "—"}
//               </span>
//               <span className="text-[10px] text-gray-500">
//                 {t("home:energy.thisWeek")}
//               </span>
//             </Link>

//             <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 flex flex-col items-center gap-1">
//               <div className="w-7 h-7 rounded-full bg-yellow-500/20 flex items-center justify-center">
//                 <Zap size={14} className="text-yellow-400" />
//               </div>
//               <span
//                 className={`text-lg font-bold ${hasWorkoutData ? "" : "text-gray-600"}`}
//               >
//                 {hasWorkoutData ? todayStats.calories : "—"}
//               </span>
//               <span className="text-[10px] text-gray-500">
//                 {t("home:energy.totalCalories")}
//               </span>
//             </div>

//             <button
//               onClick={() => setShowSplitModal(true)}
//               className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 flex flex-col items-center gap-1 hover:bg-blue-500/20 transition-colors relative group"
//             >
//               <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center">
//                 <Flame size={14} className="text-blue-400" />
//               </div>
//               <span
//                 className={`text-lg font-bold ${hasWorkoutData && hasSplitConfigured ? "" : "text-gray-600"}`}
//               >
//                 {hasWorkoutData && hasSplitConfigured
//                   ? `${todayStats.consistency ?? 0}%`
//                   : "—"}
//               </span>
//               <span className="text-[10px] text-gray-500 leading-tight text-center">
//                 {hasSplitConfigured
//                   ? t("home:energy.splitCompliance")
//                   : t("home:energy.noSplitYet")}
//               </span>
//               <div className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity">
//                 <CalendarDays size={10} className="text-blue-400" />
//               </div>
//             </button>
//           </div>
//         )}

//         {!statsLoading && !hasWorkoutData && (
//           <p className="text-[11px] text-gray-500 mt-3 text-center">
//             {t("home:energy.noDataMessage")}
//           </p>
//         )}

//         {!splitLoading && (
//           <div className="mt-3 pt-3 border-t border-white/5">
//             <div className="flex items-center justify-between mb-1.5">
//               <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
//                 {t("home:split.title")}
//               </span>
//               <button
//                 onClick={() => setShowSplitModal(true)}
//                 className="text-[10px] text-blue-400 hover:text-blue-300 transition-colors"
//               >
//                 {t("common:edit")}
//               </button>
//             </div>
//             <div className="flex gap-1">
//               {DAYS.map((day, i) => {
//                 const isToday = i === todayIndex;
//                 const isRest = userSplit[i] === "Rest";
//                 // DAYS entries (Mon/Tue/...) are internal keys — look up the
//                 // localized label, then take its first character for the
//                 // compact single-letter/kanji chip.
//                 const dayLabel = t(`home:days.${day.toLowerCase()}`);
//                 return (
//                   <div
//                     key={day}
//                     className={`flex-1 rounded-lg py-1.5 px-0.5 text-center transition-all ${
//                       isToday
//                         ? "bg-blue-500/20 border border-blue-500/30"
//                         : isRest
//                           ? "bg-white/5"
//                           : "bg-purple-500/15 border border-purple-500/20"
//                     }`}
//                   >
//                     <p
//                       className={`text-[9px] font-bold ${isToday ? "text-blue-400" : "text-gray-500"}`}
//                     >
//                       {dayLabel.charAt(0)}
//                     </p>
//                     <p
//                       className={`text-[8px] truncate ${isRest ? "text-gray-600" : isToday ? "text-blue-300" : "text-purple-300"}`}
//                     >
//                       {/* "Rest" is a data value from the API/default state —
//                           translate it for display; any other value is a
//                           user-defined split name and stays as-is. */}
//                       {userSplit[i] === "Rest" ? "—" : userSplit[i]}
//                     </p>
//                   </div>
//                 );
//               })}
//             </div>
//             <p className="text-[10px] text-gray-500 mt-1.5 text-center">
//               {t("home:split.today")}{" "}
//               <span
//                 className={
//                   todayLabel === "Rest"
//                     ? "text-gray-500"
//                     : "text-blue-400 font-semibold"
//                 }
//               >
//                 {todayLabel === "Rest" ? t("home:split.rest") : todayLabel}
//               </span>
//             </p>
//           </div>
//         )}
//       </div>

//       {/* ── Today's Plan Card ── */}
//       <div className="mb-6">
//         {!hasSplitConfigured ? (
//           /* ── Empty state: no split configured — invite to set up ── */
//           <div className="bg-[#13131f] rounded-2xl p-4 border border-white/5">
//             <div className="flex items-center gap-3">
//               <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0">
//                 <Dumbbell size={18} className="text-purple-400" />
//               </div>
//               <div className="flex-1">
//                 <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-0.5">
//                   {t("home:todayPlan.eyebrow")}
//                 </p>
//                 <p className="text-sm font-semibold text-white">
//                   {t("home:todayPlan.noPlan")}
//                 </p>
//                 <p className="text-[11px] text-gray-500 mt-0.5">
//                   {t("home:todayPlan.setUpSplit")}
//                 </p>
//               </div>
//               <button
//                 onClick={() => setShowSplitModal(true)}
//                 className="text-xs px-3 py-2 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 font-semibold hover:bg-purple-500/25 transition-colors shrink-0"
//               >
//                 {t("home:todayPlan.setUpCta")}
//               </button>
//             </div>
//           </div>
//         ) : todayLabel === "Rest" ? (
//           /* ── Rest day: simplified card ── */
//           <div
//             role="button"
//             tabIndex={0}
//             onClick={() => setShowPlanPreview(true)}
//             onKeyDown={(e) => {
//               if (e.key === "Enter" || e.key === " ") {
//                 e.preventDefault();
//                 setShowPlanPreview(true);
//               }
//             }}
//             className="bg-[#13131f] rounded-2xl p-4 border border-white/5 hover:border-white/10 active:scale-[0.99] transition-all cursor-pointer"
//           >
//             <div className="flex items-start justify-between mb-2">
//               <div>
//                 <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-0.5">
//                   {t("home:todayPlan.eyebrow")}
//                 </p>
//                 <h3 className="text-base font-bold text-white">
//                   {t("home:todayPlan.restDay")}
//                 </h3>
//               </div>
//               <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
//                 <Dumbbell size={16} className="text-gray-400" />
//               </div>
//             </div>
//             <p className="text-xs text-gray-500 leading-relaxed">
//               {t("home:todayPlan.restDayMessage")}
//             </p>
//             <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
//               <div className="flex items-center gap-1.5">
//                 <Flame size={14} className="text-orange-400" />
//                 <span className="text-xs text-gray-400">
//                   {t("home:todayPlan.streak", {
//                     count: currentUser?.streakCount || 0,
//                   })}
//                 </span>
//               </div>
//               <span className="text-[11px] text-gray-500">
//                 {t("home:todayPlan.tapHint")}
//               </span>
//             </div>
//           </div>
//         ) : (
//           /* ── Active day: WorkoutCard ── */
//           <WorkoutCard
//             workout={{
//               id: "today-workout",
//               name: todayLabel,
//               splitType: getSplitType(todayLabel),
//               completed: todayWorkout.completed,
//               completedAt: todayWorkout.completedAt,
//               duration: todayWorkout.duration,
//               exercises: getDefaultExercises(todayLabel),
//             }}
//             streak={currentUser?.streakCount || 0}
//             onLogWorkout={handleLogTodayWorkout}
//           />
//         )}
//       </div>

//       {/* ── Feed Header with Following/Community tabs ── */}
//       <div className="flex items-center justify-between mb-4">
//         <div className="flex items-center gap-1 bg-[#13131f] border border-white/5 rounded-xl p-1">
//           <button
//             onClick={() => setFeedType("following")}
//             className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
//               feedType === "following"
//                 ? "bg-purple-600 text-white"
//                 : "text-gray-500 hover:text-gray-300"
//             }`}
//           >
//             {t("home:feed.following")}
//           </button>
//           <button
//             onClick={() => setFeedType("community")}
//             className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
//               feedType === "community"
//                 ? "bg-purple-600 text-white"
//                 : "text-gray-500 hover:text-gray-300"
//             }`}
//           >
//             {t("home:feed.community")}
//           </button>
//         </div>
//         <button className="text-xs text-purple-400 hover:text-purple-300 transition-colors">
//           {t("common:seeAll")}
//         </button>
//       </div>

//       {/* ── Feed Posts ── */}
//       {loading ? (
//         <FeedSkeleton />
//       ) : error ? (
//         <div className="text-center py-10 text-red-400 text-sm">{error}</div>
//       ) : posts.length === 0 ? (
//         feedType === "following" ? (
//           <div className="bg-[#13131f] border border-white/5 rounded-2xl px-6 py-10 text-center">
//             <div className="w-14 h-14 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4">
//               <Users size={26} className="text-purple-400" />
//             </div>
//             <h3 className="text-sm font-semibold text-gray-300 mb-1.5">
//               {t("home:feed.findYourPartners")}
//             </h3>
//             <p className="text-xs text-gray-500 leading-relaxed mb-5 max-w-[240px] mx-auto">
//               {t("home:feed.findPartnersDesc")}
//             </p>
//             <Link
//               to="/discover"
//               className="inline-block px-5 py-2.5 rounded-full border border-purple-500/30 text-purple-300 text-xs font-semibold hover:bg-purple-500/10 transition-colors"
//             >
//               {t("home:feed.discoverPeople")}
//             </Link>
//           </div>
//         ) : (
//           <div className="text-center py-10 text-gray-500 text-sm">
//             {t("home:feed.noPosts")}
//           </div>
//         )
//       ) : (
//         <div className="space-y-4">
//           {posts.map((post) => (
//             <FeedPostCard
//               key={post._id}
//               post={post}
//               currentUserId={user?._id}
//               onUpdate={handleUpdatePost}
//               onDelete={handleDeletePost}
//               onRespect={handleRespect}
//               onRepost={handleRepost}
//             />
//           ))}
//         </div>
//       )}

//       {!loading && posts.length > 0 && (
//         <button className="w-full py-5 text-xs text-gray-600 hover:text-gray-400 transition-all flex items-center justify-center gap-2 mt-2">
//           {t("home:feed.loadMore")}
//         </button>
//       )}

//       {/* ── Goal Setting Modal ── */}
//       {showGoalModal && (
//         <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
//           <div className="bg-[#1a1a2e] rounded-2xl p-5 w-full max-w-xs border border-white/10 shadow-xl">
//             <h3 className="text-sm font-semibold mb-1">
//               {t("home:goalModal.title")}
//             </h3>
//             <p className="text-xs text-gray-500 mb-4">
//               {t("home:goalModal.subtitle")}
//             </p>
//             <input
//               type="number"
//               min="1"
//               max="10"
//               value={newGoalInput}
//               onChange={(e) => setNewGoalInput(e.target.value)}
//               onKeyDown={(e) => e.key === "Enter" && handleSetGoal()}
//               placeholder={t("home:goalModal.placeholder")}
//               autoFocus
//               className="w-full bg-[#0a0a0a] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 border border-white/10 placeholder-gray-600 mb-4"
//             />
//             <div className="flex gap-2">
//               <button
//                 onClick={() => {
//                   setShowGoalModal(false);
//                   setNewGoalInput("");
//                 }}
//                 className="flex-1 py-2.5 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
//               >
//                 {t("common:cancel")}
//               </button>
//               <button
//                 onClick={handleSetGoal}
//                 disabled={!newGoalInput || parseInt(newGoalInput) < 1}
//                 className="flex-1 py-2.5 text-xs bg-purple-600 hover:bg-purple-500 disabled:bg-purple-600/30 rounded-xl transition-colors"
//               >
//                 {t("home:goalModal.setGoal")}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* ── Today's Plan Preview (read-only) ── */}
//       {showPlanPreview && (
//         <div
//           className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4"
//           onClick={() => setShowPlanPreview(false)}
//         >
//           <div
//             className="bg-[#1a1a2e] rounded-2xl p-5 w-full max-w-sm border border-white/10 shadow-xl"
//             onClick={(e) => e.stopPropagation()}
//           >
//             <div className="flex items-start justify-between mb-4">
//               <div>
//                 <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-0.5">
//                   {t("home:todayPlan.eyebrow")}
//                 </p>
//                 <h3 className="text-lg font-bold text-white">
//                   {todayLabel === "Rest"
//                     ? t("home:todayPlan.restDay")
//                     : todayLabel}
//                 </h3>
//               </div>
//               <button
//                 onClick={() => setShowPlanPreview(false)}
//                 className="text-gray-400 hover:text-white transition-colors text-xl leading-none"
//                 aria-label="Close"
//               >
//                 ×
//               </button>
//             </div>

//             {todayLabel === "Rest" ? (
//               <p className="text-sm text-gray-400 leading-relaxed">
//                 {t("home:todayPlan.restDayMessage")}
//               </p>
//             ) : (
//               <div className="flex items-center justify-center gap-2 py-6 text-gray-500">
//                 <Dumbbell size={20} className="text-purple-400" />
//                 <span className="text-sm">
//                   {t("home:todayPlan.noExercises")}
//                 </span>
//               </div>
//             )}

//             <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
//               <div className="flex items-center gap-1.5">
//                 <Flame size={14} className="text-orange-400" />
//                 <span className="text-xs text-gray-400">
//                   {t("home:todayPlan.streak", {
//                     count: currentUser?.streakCount || 0,
//                   })}
//                 </span>
//               </div>
//               <span className="text-[11px] text-gray-500">
//                 {t("home:todayPlan.tapHint")}
//               </span>
//             </div>
//           </div>
//         </div>
//       )}

//       <WorkoutSplitModal
//         isOpen={showSplitModal}
//         onClose={() => setShowSplitModal(false)}
//         userId={user?._id}
//         onSave={(data) => {
//           setUserSplit(data.split);
//           console.log("Split saved:", data.split);
//         }}
//       />
//     </div>
//   );
// }

import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useTranslation } from "react-i18next";
import {
  RefreshCw,
  Target,
  Dumbbell,
  Zap,
  Flame,
  CalendarDays,
  Users,
} from "lucide-react";

import {
  getPosts,
  updatePost,
  deletePost,
  respectPost,
  toggleRepost,
} from "../api/posts";

import { getUserStats, updateUserGoal } from "../api/stats";
import api from "../api/axios";
import WorkoutSplitModal from "../components/WorkoutSplitModal";
import FeedPostCard from "../components/FeedPostCard";
import { useSocket } from "../context/SocketContext.jsx";
import WorkoutCard from "../components/WorkoutCard";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DEFAULT_SPLIT = ["Rest", "Rest", "Rest", "Rest", "Rest", "Rest", "Rest"];

const Skel = ({ className = "" }) => (
  <div className={`bg-white/[0.06] rounded-lg animate-pulse ${className}`} />
);

const EnergyStatsSkeleton = () => (
  <div className="grid grid-cols-3 gap-3">
    {Array.from({ length: 3 }).map((_, i) => (
      <div
        key={i}
        className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col items-center gap-1.5"
      >
        <Skel className="w-7 h-7 rounded-full" />
        <Skel className="h-5 w-8" />
        <Skel className="h-2 w-14" />
      </div>
    ))}
  </div>
);

const FeedPostSkeleton = () => (
  <div className="bg-[#13131f] rounded-2xl border border-white/5 p-4">
    <div className="flex items-center gap-3 mb-3">
      <Skel className="w-10 h-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Skel className="h-3.5 w-1/3" />
        <Skel className="h-2.5 w-1/4" />
      </div>
    </div>
    <Skel className="w-full h-40 rounded-xl mb-3" />
    <div className="flex gap-2">
      <Skel className="flex-1 h-10 rounded-xl" />
      <Skel className="flex-1 h-10 rounded-xl" />
      <Skel className="flex-1 h-10 rounded-xl" />
    </div>
  </div>
);

const FeedSkeleton = () => (
  <div className="space-y-4">
    {Array.from({ length: 3 }).map((_, i) => (
      <FeedPostSkeleton key={i} />
    ))}
  </div>
);

const HomeSkeleton = () => (
  <div className="min-h-screen bg-[#0a0a0a] text-white pt-4 pb-28 px-4 max-w-lg mx-auto">
    <div className="flex items-center justify-between mb-6">
      <div className="space-y-2">
        <Skel className="h-2.5 w-10" />
        <Skel className="h-4 w-40" />
      </div>
      <Skel className="w-9 h-9 rounded-full" />
    </div>

    <div className="bg-[#13131f] rounded-2xl p-4 mb-4 border border-white/5">
      <div className="flex items-center justify-between mb-3">
        <Skel className="h-4 w-28" />
        <Skel className="h-5 w-20 rounded-full" />
      </div>
      <Skel className="h-1.5 w-full rounded-full mb-4" />
      <EnergyStatsSkeleton />
      <div className="mt-3 pt-3 border-t border-white/5">
        <Skel className="h-2.5 w-24 mb-2" />
        <div className="flex gap-1">
          {DAYS.map((d) => (
            <Skel key={d} className="flex-1 h-9 rounded-lg" />
          ))}
        </div>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-3 mb-6">
      <Skel className="h-16 rounded-2xl" />
      <Skel className="h-16 rounded-2xl" />
    </div>

    <div className="flex items-center justify-between mb-4">
      <Skel className="h-8 w-40 rounded-xl" />
      <Skel className="h-3 w-12" />
    </div>

    <FeedSkeleton />
  </div>
);

export default function Home() {
  const { user, authReady, resetKey } = useAuth();
  const { t } = useTranslation(["home", "common"]);
  const navigate = useNavigate();
  const { isUserOnline } = useSocket();

  const [feedType, setFeedType] = useState("community");

  const userId = user?._id;

  // Request keys identify which account/feed the results belong to.
  const statsRequestKey = `${userId ?? "guest"}:${resetKey ?? ""}`;
  const feedRequestKey = `${statsRequestKey}:${feedType}`;

  // Feed state
  const [posts, setPosts] = useState([]);
  const [postsLoadedKey, setPostsLoadedKey] = useState(null);
  const [postsErrorResult, setPostsErrorResult] = useState({
    key: null,
    error: null,
  });

  const postsAreCurrent = postsLoadedKey === feedRequestKey;
  const displayedPosts = postsAreCurrent ? posts : [];
  const loading = authReady && !postsAreCurrent;

  const error =
    postsErrorResult.key === feedRequestKey ? postsErrorResult.error : null;

  // Stats state
  const [statsResult, setStatsResult] = useState({
    key: null,
    data: null,
  });
  const [statsRefreshing, setStatsRefreshing] = useState(false);

  const statsAreCurrent = statsResult.key === statsRequestKey;
  const stats = statsAreCurrent ? statsResult.data : null;

  const statsLoading = (authReady && !statsAreCurrent) || statsRefreshing;

  // Workout split state
  const [splitResult, setSplitResult] = useState({
    key: null,
    split: DEFAULT_SPLIT,
  });

  const splitIsCurrent = splitResult.key === statsRequestKey;

  const userSplit = splitIsCurrent ? splitResult.split : DEFAULT_SPLIT;

  const splitLoading = authReady && Boolean(userId) && !splitIsCurrent;

  // Modal state
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [newGoalInput, setNewGoalInput] = useState("");
  const [showSplitModal, setShowSplitModal] = useState(false);
  const [showPlanPreview, setShowPlanPreview] = useState(false);

  // Full user profile
  const [fullUser, setFullUser] = useState(null);

  // WorkoutCard state
  const [todayWorkout] = useState({
    completed: false,
    completedAt: null,
    duration: null,
  });

  const getSplitType = (label) => {
    const map = {
      push: "push",
      pull: "pull",
      legs: "legs",
      leg: "legs",
      upper: "push",
      lower: "legs",
      "full body": "fullbody",
      fullbody: "fullbody",
      chest: "chest",
      back: "back",
      shoulders: "shoulders",
      shoulder: "shoulders",
      arms: "arms",
      arm: "arms",
      cardio: "cardio",
    };

    return map[label?.toLowerCase()] || "fullbody";
  };

  const getDefaultExercises = (label) => {
    const type = getSplitType(label);

    const exercises = {
      push: [
        "Bench Press",
        "Overhead Press",
        "Incline DB Press",
        "Lateral Raises",
        "Tricep Pushdowns",
        "Skull Crushers",
      ],
      pull: [
        "Deadlifts",
        "Pull-ups",
        "Barbell Rows",
        "Face Pulls",
        "Barbell Curls",
        "Hammer Curls",
      ],
      legs: [
        "Squats",
        "Romanian Deadlifts",
        "Leg Press",
        "Leg Curls",
        "Calf Raises",
        "Leg Extensions",
      ],
      fullbody: [
        "Squats",
        "Bench Press",
        "Barbell Rows",
        "Overhead Press",
        "Lat Pulldowns",
        "Leg Curls",
        "Bicep Curls",
        "Tricep Extensions",
      ],
      chest: [
        "Bench Press",
        "Incline DB Press",
        "Cable Flyes",
        "Dips",
        "Tricep Pushdowns",
        "Overhead Extensions",
      ],
      back: [
        "Deadlifts",
        "Barbell Rows",
        "Lat Pulldowns",
        "Seated Cable Rows",
        "Barbell Curls",
        "Preacher Curls",
      ],
      shoulders: [
        "Overhead Press",
        "Lateral Raises",
        "Rear Delt Flyes",
        "Shrugs",
        "Hanging Leg Raises",
        "Planks",
      ],
      arms: [
        "Close-Grip Bench",
        "Skull Crushers",
        "Tricep Dips",
        "Barbell Curls",
        "Incline Curls",
        "Concentration Curls",
      ],
      cardio: [
        "Running",
        "Cycling",
        "Rowing",
        "Jump Rope",
        "Stair Master",
        "Swimming",
      ],
    };

    return (exercises[type] || []).map((name) => ({ name }));
  };

  const handleLogTodayWorkout = async () => {
    navigate("/log");
  };

  // Fetch full user profile.
  useEffect(() => {
    if (!authReady || !userId) return;

    let cancelled = false;

    const fetchFullUser = async () => {
      try {
        const { data } = await api.get(`/users/id/${userId}`);

        if (cancelled) return;

        setFullUser(data.user);
      } catch (err) {
        if (cancelled) return;

        console.error("Failed to fetch full user:", err);
      }
    };

    fetchFullUser();

    return () => {
      cancelled = true;
    };
  }, [authReady, userId, resetKey]);

  const currentUser = fullUser || user;

  // Refresh stats manually or after a goal update.
  const refreshStats = useCallback(async () => {
    if (!userId) return;

    const requestKey = statsRequestKey;

    setStatsRefreshing(true);

    try {
      const { data } = await getUserStats();

      setStatsResult({
        key: requestKey,
        data,
      });
    } catch (err) {
      console.error(
        "Failed to refresh stats:",
        err.response?.data?.message || err.message,
      );
    } finally {
      setStatsRefreshing(false);
    }
  }, [userId, statsRequestKey]);

  // Load stats for the current authentication/reset cycle.
  useEffect(() => {
    if (!authReady) return;

    let cancelled = false;
    const requestKey = statsRequestKey;

    async function loadStats() {
      try {
        const { data } = await getUserStats();

        if (cancelled) return;

        setStatsResult({
          key: requestKey,
          data,
        });
      } catch (err) {
        if (cancelled) return;

        console.error(err.response?.data?.message || err.message);

        setStatsResult({
          key: requestKey,
          data: null,
        });
      }
    }

    loadStats();

    return () => {
      cancelled = true;
    };
  }, [authReady, statsRequestKey]);

  // Load posts for the active feed.
  useEffect(() => {
    if (!authReady) return;

    let cancelled = false;
    const requestKey = feedRequestKey;

    async function loadPosts() {
      try {
        const { data } = await getPosts({
          type: feedType,
          limit: 50,
        });

        if (cancelled) return;

        setPosts(data.data?.posts ?? []);

        setPostsErrorResult({
          key: requestKey,
          error: null,
        });

        setPostsLoadedKey(requestKey);
      } catch (err) {
        if (cancelled) return;

        const message = err.response?.data?.message || "Failed to load data";

        console.error(message);

        setPosts([]);

        setPostsErrorResult({
          key: requestKey,
          error: message,
        });

        setPostsLoadedKey(requestKey);
      }
    }

    loadPosts();

    return () => {
      cancelled = true;
    };
  }, [authReady, feedType, feedRequestKey]);

  // Load the current user's workout split.
  useEffect(() => {
    if (!authReady || !userId) return;

    let cancelled = false;
    const requestKey = statsRequestKey;

    async function loadUserSplit() {
      try {
        const response = await api.get(`/users/${userId}/split`);

        if (cancelled) return;

        console.log("User split API response:", response.data);

        const split = response.data?.data?.split ?? response.data?.split;

        const normalizedSplit = Array.isArray(split)
          ? Array.from({ length: 7 }, (_, index) => split[index] || "Rest")
          : [...DEFAULT_SPLIT];

        setSplitResult({
          key: requestKey,
          split: normalizedSplit,
        });
      } catch (err) {
        if (cancelled) return;

        console.error(
          "Failed to fetch user split:",
          err.response?.data || err.message,
        );

        setSplitResult({
          key: requestKey,
          split: [...DEFAULT_SPLIT],
        });
      }
    }

    loadUserSplit();

    return () => {
      cancelled = true;
    };
  }, [authReady, userId, statsRequestKey]);

  // Debug stats.
  useEffect(() => {
    if (!stats) return;

    console.log("Raw stats:", stats);
    console.log("Consistency:", stats.consistency);
    console.log("Workouts:", stats.workouts);
    console.log("Goals completed:", stats.goalsCompleted);
    console.log("Total goals:", stats.totalGoals);
  }, [stats]);

  // Refresh stats every 24 hours.
  useEffect(() => {
    if (!authReady || !userId) return;

    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

    const interval = setInterval(() => {
      console.log("⏰ 24hr tick — refreshing stats");
      refreshStats();
    }, TWENTY_FOUR_HOURS);

    return () => clearInterval(interval);
  }, [authReady, userId, refreshStats]);

  const goalsCompleted = stats?.goalsCompleted;
  const totalGoals = stats?.totalGoals;

  // Refresh stats at midnight if all goals were achieved.
  useEffect(() => {
    const allGoalsAchieved = totalGoals > 0 && goalsCompleted >= totalGoals;

    if (!allGoalsAchieved) return;

    const now = new Date();

    const midnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
      0,
    );

    const msUntilMidnight = midnight.getTime() - now.getTime();

    console.log(
      `🎯 All goals achieved! Stats reset scheduled in ${Math.round(
        msUntilMidnight / 1000 / 60,
      )} min`,
    );

    const timer = setTimeout(() => {
      console.log("🌅 Midnight — refreshing stats for new day");
      refreshStats();
    }, msUntilMidnight);

    return () => clearTimeout(timer);
  }, [goalsCompleted, totalGoals, refreshStats]);

  // Post actions.
  const handleUpdatePost = async (postId, updates) => {
    try {
      const { data } = await updatePost(postId, updates);

      setPosts((prev) =>
        prev.map((post) => (post._id === postId ? data.data : post)),
      );

      return data.data;
    } catch (err) {
      console.error("Failed to update post:", err);
      throw err;
    }
  };

  const handleDeletePost = async (postId) => {
    if (!confirm("Delete this post? This can't be undone.")) return;

    try {
      await deletePost(postId);

      setPosts((prev) => prev.filter((post) => post._id !== postId));
    } catch {
      alert("Failed to delete post");
    }
  };

  const handleRespect = async (postId) => {
    try {
      const res = await respectPost(postId);
      const responseData = res.data?.data ?? res.data;

      const respected = responseData?.respected ?? responseData?.didRespect;

      const respectCount = responseData?.respectCount;

      if (typeof respected !== "boolean" || typeof respectCount !== "number") {
        console.error("Unexpected respect API response:", res.data);
        throw new Error("Unexpected respect response.");
      }

      setPosts((prev) =>
        prev.map((post) => {
          if (post._id?.toString() === postId.toString()) {
            return {
              ...post,
              didRespect: respected,
              respectCount,
            };
          }

          if (post.originalPost?._id?.toString() === postId.toString()) {
            return {
              ...post,
              didRespect: respected,
              respectCount,
              originalPost: {
                ...post.originalPost,
                didRespect: respected,
                respectCount,
              },
            };
          }

          return post;
        }),
      );
    } catch (err) {
      console.error("Respect failed:", err);

      console.error(err.response?.data?.message || "Failed to update respect.");

      throw err;
    }
  };

  const handleRepost = async (postId) => {
    const response = await toggleRepost(postId);

    console.log("REPOST RESPONSE:", response.data);

    const reposted = response.data?.data?.reposted;

    if (typeof reposted !== "boolean") {
      throw new Error("Unexpected repost response");
    }

    const feedResponse = await getPosts({
      type: feedType,
      limit: 50,
    });

    const updatedPosts = feedResponse.data?.data?.posts ?? [];

    console.log("ALL POSTS:", updatedPosts);

    console.log(
      "REPOSTED POSTS:",
      updatedPosts.filter((post) => post.isRepost === true),
    );

    setPosts(updatedPosts);

    return reposted;
  };

  const handleSetGoal = async () => {
    const val = parseInt(newGoalInput);

    if (!val || val < 1) return;

    try {
      await updateUserGoal(val);
      refreshStats();
      setShowGoalModal(false);
      setNewGoalInput("");
    } catch (err) {
      console.error("Failed to set goal:", err);
    }
  };

  const userInitial = currentUser?.name?.charAt(0).toUpperCase() || "Y";

  const greeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return t("home:greeting.morning");
    if (hour < 17) return t("home:greeting.afternoon");

    return t("home:greeting.evening");
  };

  const todayStats = useMemo(
    () =>
      stats ?? {
        goalsCompleted: 0,
        totalGoals: 0,
        workouts: 0,
        consistency: 0,
        calories: 0,
      },
    [stats],
  );

  const hasWorkoutData = useMemo(
    () =>
      todayStats.workouts > 0 ||
      todayStats.calories > 0 ||
      todayStats.consistency > 0,
    [todayStats.workouts, todayStats.calories, todayStats.consistency],
  );

  const hasSplitConfigured = useMemo(
    () => userSplit.some((day) => day && day !== "Rest"),
    [userSplit],
  );

  const goalProgress = useMemo(() => {
    if (!todayStats.totalGoals) return 0;

    return Math.min(
      (todayStats.goalsCompleted / todayStats.totalGoals) * 100,
      100,
    );
  }, [todayStats.goalsCompleted, todayStats.totalGoals]);

  const todayIndex = useMemo(() => {
    const day = new Date().getDay();

    return day === 0 ? 6 : day - 1;
  }, []);

  const todayLabel = userSplit[todayIndex];

  if (!authReady) {
    return <HomeSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white pt-4 pb-28 px-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs text-gray-500 font-extrabold uppercase tracking-widest mb-0.5">
            {t("common:appName")}
          </p>

          <h1 className="text-lg text-gray-300 leading-tight">
            {greeting()},{" "}
            {currentUser?.name?.split(" ")[0] || t("home:athleteFallback")} 👋
          </h1>
        </div>

        <div className="relative">
          <Link
            to="/profile"
            className="w-9 h-9 rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#a78bfa] flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-purple-400 transition-all"
          >
            {currentUser?.avatar ? (
              <img
                src={currentUser.avatar}
                alt={t("home:athleteFallback")}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold">{userInitial}</span>
            )}
          </Link>

          {isUserOnline(currentUser?._id) && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0a0a0a]" />
          )}
        </div>
      </div>

      {/* Today's Energy Card */}
      <div className="bg-[#13131f] rounded-2xl p-4 mb-4 border border-white/5 relative overflow-hidden">
        <div className="absolute -top-6 -right-6 w-32 h-32 bg-purple-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-semibold text-gray-300">
            {t("home:energy.title")}
          </h2>

          <div className="flex items-center gap-2">
            <button
              onClick={refreshStats}
              disabled={statsLoading}
              className="text-gray-600 hover:text-gray-400 transition-colors disabled:opacity-30"
              title={t("home:energy.refreshTitle")}
            >
              <RefreshCw
                size={12}
                className={statsLoading ? "animate-spin" : ""}
              />
            </button>

            <button
              onClick={() => !todayStats.totalGoals && setShowGoalModal(true)}
              className={`text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 transition-all ${
                todayStats.totalGoals
                  ? "text-gray-400 bg-[#2a2a3e] border border-white/5"
                  : "text-gray-500 bg-white/5 hover:bg-white/10 hover:text-gray-300 border border-white/5"
              }`}
              title={
                todayStats.totalGoals
                  ? t("home:energy.goalProgressTitle")
                  : t("home:energy.setGoalTitle")
              }
            >
              <Target
                size={12}
                className={
                  todayStats.totalGoals ? "text-gray-500" : "text-gray-600"
                }
              />

              {todayStats.totalGoals
                ? todayLabel === "Rest"
                  ? t("home:energy.restDayGoal")
                  : t("home:energy.goalSet", {
                      count: todayStats.totalGoals,
                    })
                : t("home:energy.setGoalCta")}
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 bg-white/10 rounded-full mb-4 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#8b5cf6] to-[#a78bfa] rounded-full transition-all duration-700"
            style={{ width: `${goalProgress}%` }}
          />
        </div>

        {statsLoading ? (
          <EnergyStatsSkeleton />
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <Link
              to="/workouts"
              className="bg-[#8b5cf6]/10 border border-[#8b5cf6]/20 rounded-xl p-3 flex flex-col items-center gap-1 hover:bg-[#8b5cf6]/20 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-[#8b5cf6]/20 flex items-center justify-center">
                <Target size={14} className="text-purple-400" />
              </div>

              <span
                className={`text-lg font-bold ${
                  hasWorkoutData ? "" : "text-gray-600"
                }`}
              >
                {hasWorkoutData ? todayStats.workouts : "—"}
              </span>

              <span className="text-[10px] text-gray-500">
                {t("home:energy.thisWeek")}
              </span>
            </Link>

            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 flex flex-col items-center gap-1">
              <div className="w-7 h-7 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <Zap size={14} className="text-yellow-400" />
              </div>

              <span
                className={`text-lg font-bold ${
                  hasWorkoutData ? "" : "text-gray-600"
                }`}
              >
                {hasWorkoutData ? todayStats.calories : "—"}
              </span>

              <span className="text-[10px] text-gray-500">
                {t("home:energy.totalCalories")}
              </span>
            </div>

            <button
              onClick={() => setShowSplitModal(true)}
              className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 flex flex-col items-center gap-1 hover:bg-blue-500/20 transition-colors relative group"
            >
              <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center">
                <Flame size={14} className="text-blue-400" />
              </div>

              <span
                className={`text-lg font-bold ${
                  hasWorkoutData && hasSplitConfigured ? "" : "text-gray-600"
                }`}
              >
                {hasWorkoutData && hasSplitConfigured
                  ? `${todayStats.consistency ?? 0}%`
                  : "—"}
              </span>

              <span className="text-[10px] text-gray-500 leading-tight text-center">
                {hasSplitConfigured
                  ? t("home:energy.splitCompliance")
                  : t("home:energy.noSplitYet")}
              </span>

              <div className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <CalendarDays size={10} className="text-blue-400" />
              </div>
            </button>
          </div>
        )}

        {!statsLoading && !hasWorkoutData && (
          <p className="text-[11px] text-gray-500 mt-3 text-center">
            {t("home:energy.noDataMessage")}
          </p>
        )}

        {!splitLoading && (
          <div className="mt-3 pt-3 border-t border-white/5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
                {t("home:split.title")}
              </span>

              <button
                onClick={() => setShowSplitModal(true)}
                className="text-[10px] text-blue-400 hover:text-blue-300 transition-colors"
              >
                {t("common:edit")}
              </button>
            </div>

            <div className="flex gap-1">
              {DAYS.map((day, i) => {
                const isToday = i === todayIndex;
                const isRest = userSplit[i] === "Rest";
                const dayLabel = t(`home:days.${day.toLowerCase()}`);

                return (
                  <div
                    key={day}
                    className={`flex-1 rounded-lg py-1.5 px-0.5 text-center transition-all ${
                      isToday
                        ? "bg-blue-500/20 border border-blue-500/30"
                        : isRest
                          ? "bg-white/5"
                          : "bg-purple-500/15 border border-purple-500/20"
                    }`}
                  >
                    <p
                      className={`text-[9px] font-bold ${
                        isToday ? "text-blue-400" : "text-gray-500"
                      }`}
                    >
                      {dayLabel.charAt(0)}
                    </p>

                    <p
                      className={`text-[8px] truncate ${
                        isRest
                          ? "text-gray-600"
                          : isToday
                            ? "text-blue-300"
                            : "text-purple-300"
                      }`}
                    >
                      {userSplit[i] === "Rest" ? "—" : userSplit[i]}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="text-[10px] text-gray-500 mt-1.5 text-center">
              {t("home:split.today")}{" "}
              <span
                className={
                  todayLabel === "Rest"
                    ? "text-gray-500"
                    : "text-blue-400 font-semibold"
                }
              >
                {todayLabel === "Rest" ? t("home:split.rest") : todayLabel}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Today's Plan Card */}
      <div className="mb-6">
        {!hasSplitConfigured ? (
          <div className="bg-[#13131f] rounded-2xl p-4 border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0">
                <Dumbbell size={18} className="text-purple-400" />
              </div>

              <div className="flex-1">
                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-0.5">
                  {t("home:todayPlan.eyebrow")}
                </p>

                <p className="text-sm font-semibold text-white">
                  {t("home:todayPlan.noPlan")}
                </p>

                <p className="text-[11px] text-gray-500 mt-0.5">
                  {t("home:todayPlan.setUpSplit")}
                </p>
              </div>

              <button
                onClick={() => setShowSplitModal(true)}
                className="text-xs px-3 py-2 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 font-semibold hover:bg-purple-500/25 transition-colors shrink-0"
              >
                {t("home:todayPlan.setUpCta")}
              </button>
            </div>
          </div>
        ) : todayLabel === "Rest" ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => setShowPlanPreview(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setShowPlanPreview(true);
              }
            }}
            className="bg-[#13131f] rounded-2xl p-4 border border-white/5 hover:border-white/10 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-0.5">
                  {t("home:todayPlan.eyebrow")}
                </p>

                <h3 className="text-base font-bold text-white">
                  {t("home:todayPlan.restDay")}
                </h3>
              </div>

              <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                <Dumbbell size={16} className="text-gray-400" />
              </div>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed">
              {t("home:todayPlan.restDayMessage")}
            </p>

            <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Flame size={14} className="text-orange-400" />

                <span className="text-xs text-gray-400">
                  {t("home:todayPlan.streak", {
                    count: currentUser?.streakCount || 0,
                  })}
                </span>
              </div>

              <span className="text-[11px] text-gray-500">
                {t("home:todayPlan.tapHint")}
              </span>
            </div>
          </div>
        ) : (
          <WorkoutCard
            workout={{
              id: "today-workout",
              name: todayLabel,
              splitType: getSplitType(todayLabel),
              completed: todayWorkout.completed,
              completedAt: todayWorkout.completedAt,
              duration: todayWorkout.duration,
              exercises: getDefaultExercises(todayLabel),
            }}
            streak={currentUser?.streakCount || 0}
            onLogWorkout={handleLogTodayWorkout}
          />
        )}
      </div>

      {/* Feed Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-1 bg-[#13131f] border border-white/5 rounded-xl p-1">
          <button
            onClick={() => setFeedType("following")}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
              feedType === "following"
                ? "bg-purple-600 text-white"
                : "text-gray-500 hover:text-gray-300"
            }`}
          >
            {t("home:feed.following")}
          </button>

          <button
            onClick={() => setFeedType("community")}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all ${
              feedType === "community"
                ? "bg-purple-600 text-white"
                : "text-gray-500 hover:text-gray-300"
            }`}
          >
            {t("home:feed.community")}
          </button>
        </div>

        <button className="text-xs text-purple-400 hover:text-purple-300 transition-colors">
          {t("common:seeAll")}
        </button>
      </div>

      {/* Feed Posts */}
      {loading ? (
        <FeedSkeleton />
      ) : error ? (
        <div className="text-center py-10 text-red-400 text-sm">{error}</div>
      ) : displayedPosts.length === 0 ? (
        feedType === "following" ? (
          <div className="bg-[#13131f] border border-white/5 rounded-2xl px-6 py-10 text-center">
            <div className="w-14 h-14 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4">
              <Users size={26} className="text-purple-400" />
            </div>

            <h3 className="text-sm font-semibold text-gray-300 mb-1.5">
              {t("home:feed.findYourPartners")}
            </h3>

            <p className="text-xs text-gray-500 leading-relaxed mb-5 max-w-[240px] mx-auto">
              {t("home:feed.findPartnersDesc")}
            </p>

            <Link
              to="/discover"
              className="inline-block px-5 py-2.5 rounded-full border border-purple-500/30 text-purple-300 text-xs font-semibold hover:bg-purple-500/10 transition-colors"
            >
              {t("home:feed.discoverPeople")}
            </Link>
          </div>
        ) : (
          <div className="text-center py-10 text-gray-500 text-sm">
            {t("home:feed.noPosts")}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {displayedPosts.map((post) => (
            <FeedPostCard
              key={post._id}
              post={post}
              currentUserId={userId}
              onUpdate={handleUpdatePost}
              onDelete={handleDeletePost}
              onRespect={handleRespect}
              onRepost={handleRepost}
            />
          ))}
        </div>
      )}

      {!loading && displayedPosts.length > 0 && (
        <button className="w-full py-5 text-xs text-gray-600 hover:text-gray-400 transition-all flex items-center justify-center gap-2 mt-2">
          {t("home:feed.loadMore")}
        </button>
      )}

      {/* Goal Setting Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-[#1a1a2e] rounded-2xl p-5 w-full max-w-xs border border-white/10 shadow-xl">
            <h3 className="text-sm font-semibold mb-1">
              {t("home:goalModal.title")}
            </h3>

            <p className="text-xs text-gray-500 mb-4">
              {t("home:goalModal.subtitle")}
            </p>

            <input
              type="number"
              min="1"
              max="10"
              value={newGoalInput}
              onChange={(e) => setNewGoalInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSetGoal()}
              placeholder={t("home:goalModal.placeholder")}
              autoFocus
              className="w-full bg-[#0a0a0a] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 border border-white/10 placeholder-gray-600 mb-4"
            />

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowGoalModal(false);
                  setNewGoalInput("");
                }}
                className="flex-1 py-2.5 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
              >
                {t("common:cancel")}
              </button>

              <button
                onClick={handleSetGoal}
                disabled={!newGoalInput || parseInt(newGoalInput) < 1}
                className="flex-1 py-2.5 text-xs bg-purple-600 hover:bg-purple-500 disabled:bg-purple-600/30 rounded-xl transition-colors"
              >
                {t("home:goalModal.setGoal")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Today's Plan Preview */}
      {showPlanPreview && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4"
          onClick={() => setShowPlanPreview(false)}
        >
          <div
            className="bg-[#1a1a2e] rounded-2xl p-5 w-full max-w-sm border border-white/10 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold mb-0.5">
                  {t("home:todayPlan.eyebrow")}
                </p>

                <h3 className="text-lg font-bold text-white">
                  {todayLabel === "Rest"
                    ? t("home:todayPlan.restDay")
                    : todayLabel}
                </h3>
              </div>

              <button
                onClick={() => setShowPlanPreview(false)}
                className="text-gray-400 hover:text-white transition-colors text-xl leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            {todayLabel === "Rest" ? (
              <p className="text-sm text-gray-400 leading-relaxed">
                {t("home:todayPlan.restDayMessage")}
              </p>
            ) : (
              <div className="flex items-center justify-center gap-2 py-6 text-gray-500">
                <Dumbbell size={20} className="text-purple-400" />

                <span className="text-sm">
                  {t("home:todayPlan.noExercises")}
                </span>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Flame size={14} className="text-orange-400" />

                <span className="text-xs text-gray-400">
                  {t("home:todayPlan.streak", {
                    count: currentUser?.streakCount || 0,
                  })}
                </span>
              </div>

              <span className="text-[11px] text-gray-500">
                {t("home:todayPlan.tapHint")}
              </span>
            </div>
          </div>
        </div>
      )}

      <WorkoutSplitModal
        isOpen={showSplitModal}
        onClose={() => setShowSplitModal(false)}
        userId={userId}
        onSave={(data) => {
          setSplitResult({
            key: statsRequestKey,
            split: data.split,
          });

          console.log("Split saved:", data.split);
        }}
      />
    </div>
  );
}
