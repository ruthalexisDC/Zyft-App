// import { useState, useEffect, useCallback } from "react";
// import { Outlet, NavLink, useLocation } from "react-router-dom";
// import { Home, Compass, Plus, PersonStanding, User } from "lucide-react";
// import VerifyEmailBanner from "./VerifyEmailBanner";
// import { getUnreadNotificationCount } from "../api/notifications";

// export default function Layout() {
//   const location = useLocation();
//   const [unreadCount, setUnreadCount] = useState(0);

//   const refreshUnread = useCallback(async () => {
//     const token = localStorage.getItem("token");

//     if (!token) {
//       setUnreadCount(0);
//       return;
//     }

//     try {
//       const count = await getUnreadNotificationCount();
//       setUnreadCount(Number(count) || 0);
//     } catch (error) {
//       console.error("Failed to fetch unread notification count:", error);
//     }
//   }, []);

//   // Fetch when Layout first mounts and whenever the route changes.
//   useEffect(() => {
//     refreshUnread();
//   }, [refreshUnread, location.pathname]);

//   // Refresh when the user returns to the browser tab.
//   useEffect(() => {
//     const handleVisibilityChange = () => {
//       if (document.visibilityState === "visible") {
//         refreshUnread();
//       }
//     };

//     document.addEventListener("visibilitychange", handleVisibilityChange);

//     return () => {
//       document.removeEventListener("visibilitychange", handleVisibilityChange);
//     };
//   }, [refreshUnread]);

//   // Poll periodically so new notifications appear even without navigation.
//   useEffect(() => {
//     const intervalId = setInterval(refreshUnread, 30_000);

//     return () => clearInterval(intervalId);
//   }, [refreshUnread]);

//   const hideNav = ["/", "/login", "/register"].includes(location.pathname);

//   if (hideNav) return <Outlet />;

//   const navItems = [
//     { path: "/home", icon: Home, label: "Home" },
//     { path: "/discover", icon: Compass, label: "Discover" },
//     { path: "/log", icon: Plus, label: "Log", isCenter: true },
//     {
//       path: "/activity",
//       icon: PersonStanding,
//       label: "Activity",
//       badge: unreadCount,
//     },
//     { path: "/profile", icon: User, label: "Profile" },
//   ];

//   return (
//     <div className="min-h-screen bg-[#0a0a0a] text-white max-w-md mx-auto relative">
//       <VerifyEmailBanner />

//       <main className="pb-24 px-4">
//         <Outlet />
//       </main>

//       <nav className="fixed bottom-0 left-0 right-0 z-50">
//         <div className="max-w-md mx-auto bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/5">
//           <div className="flex items-center justify-around h-16 px-2">
//             {navItems.map((item) => {
//               const isActive = location.pathname === item.path;
//               const Icon = item.icon;

//               if (item.isCenter) {
//                 return (
//                   <NavLink
//                     key={item.path}
//                     to={item.path}
//                     className="relative -mt-6"
//                   >
//                     <div className="w-14 h-14 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#a78bfa] flex items-center justify-center shadow-lg shadow-purple-500/30 active:scale-90 transition-all">
//                       <Icon
//                         size={24}
//                         className="text-white"
//                         strokeWidth={2.5}
//                       />
//                     </div>
//                   </NavLink>
//                 );
//               }

//               return (
//                 <NavLink
//                   key={item.path}
//                   to={item.path}
//                   className={`flex flex-col items-center justify-center w-16 py-1 rounded-xl active:scale-90 transition-all ${
//                     isActive
//                       ? "text-[#8b5cf6]"
//                       : "text-gray-500 hover:text-gray-300"
//                   }`}
//                 >
//                   <div className="relative">
//                     <Icon size={22} />

//                     {item.badge > 0 && (
//                       <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-purple-500 text-white text-[9px] font-bold flex items-center justify-center leading-none shadow-sm shadow-black/40">
//                         {item.badge > 99 ? "99+" : item.badge}
//                       </span>
//                     )}
//                   </div>

//                   <span className="text-[10px] mt-0.5 font-medium">
//                     {item.label}
//                   </span>
//                 </NavLink>
//               );
//             })}
//           </div>

//           <div className="h-2" />
//         </div>
//       </nav>
//     </div>
//   );
// }

import { useState, useEffect, useCallback } from "react";
import { Outlet, NavLink, useLocation } from "react-router-dom";
import { Home, Compass, Plus, PersonStanding, User } from "lucide-react";
import VerifyEmailBanner from "./VerifyEmailBanner";
import { getUnreadNotificationCount } from "../api/notifications";

export default function Layout() {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      return Promise.resolve().then(() => {
        setUnreadCount(0);
      });
    }

    return getUnreadNotificationCount()
      .then((count) => {
        setUnreadCount(Number(count) || 0);
      })
      .catch((error) => {
        console.error("Failed to fetch unread notification count:", error);
      });
  }, []);

  // Fetch when Layout first mounts and whenever the route changes.
  useEffect(() => {
    refreshUnread();
  }, [refreshUnread, location.pathname]);

  // Refresh when the user returns to the browser tab.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshUnread();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refreshUnread]);

  // Poll periodically so new notifications appear even without navigation.
  useEffect(() => {
    const intervalId = setInterval(refreshUnread, 30_000);

    return () => clearInterval(intervalId);
  }, [refreshUnread]);

  const hideNav = ["/", "/login", "/register"].includes(location.pathname);

  if (hideNav) return <Outlet />;

  const navItems = [
    { path: "/home", icon: Home, label: "Home" },
    { path: "/discover", icon: Compass, label: "Discover" },
    { path: "/log", icon: Plus, label: "Log", isCenter: true },
    {
      path: "/activity",
      icon: PersonStanding,
      label: "Activity",
      badge: unreadCount,
    },
    { path: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white max-w-md mx-auto relative">
      <VerifyEmailBanner />

      <main className="pb-24 px-4">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50">
        <div className="max-w-md mx-auto bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/5">
          <div className="flex items-center justify-around h-16 px-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              if (item.isCenter) {
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className="relative -mt-6"
                  >
                    <div className="w-14 h-14 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#a78bfa] flex items-center justify-center shadow-lg shadow-purple-500/30 active:scale-90 transition-all">
                      <Icon
                        size={24}
                        className="text-white"
                        strokeWidth={2.5}
                      />
                    </div>
                  </NavLink>
                );
              }

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex flex-col items-center justify-center w-16 py-1 rounded-xl active:scale-90 transition-all ${
                    isActive
                      ? "text-[var(--purple)]"
                      : "text-gray-500 hover:text-gray-300"
                  }`}
                >
                  <div className="relative">
                    <Icon size={22} />

                    {item.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-purple-500 text-white text-[9px] font-bold flex items-center justify-center leading-none shadow-sm shadow-black/40">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] mt-0.5 font-medium">
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </div>

          <div className="h-2" />
        </div>
      </nav>
    </div>
  );
}
