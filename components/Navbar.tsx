"use client";

import { User, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Navbar({ user }: { user: string }) {
  const router = useRouter();

  const handleLogout = () => {
    router.push("/login"); // 👈 simple redirect
  };

  return (
    <header className="sticky top-0 z-50 bg-[rgb(245,155,5)] shadow-md">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">

        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center 
                          text-[rgb(245,155,5)] font-bold text-lg">
            A
          </div>
          <span className="text-lg font-bold text-white tracking-wide">
            Archbridge Capital
          </span>
        </div>

        {/* User + Logout */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full 
                          bg-white/20 text-white">
            <User size={16} />
            <span className="text-sm font-medium">{user}</span>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md
                       bg-white text-[rgb(245,155,5)] text-sm font-semibold
                       hover:bg-white/90 transition"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>

      </div>
    </header>
  );
}
