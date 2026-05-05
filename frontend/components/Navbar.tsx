"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { ShieldCheck, LayoutDashboard, Settings, LogOut } from "lucide-react";
import Image from "next/image";

export function Navbar() {
  const { data: session, status } = useSession();
  const isAuthed = status === "authenticated";

  return (
    <nav className="border-b border-gray-800 bg-gray-950 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link
          href={isAuthed ? "/dashboard" : "/"}
          className="flex items-center gap-2 font-bold text-lg"
        >
          <ShieldCheck className="h-6 w-6 text-violet-500" />
          <span>
            <span className="text-violet-500">Vibe</span>Guard
          </span>
        </Link>

        {/* Nav links + user menu */}
        {isAuthed && (
          <div className="flex items-center gap-1">
            <NavLink href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />}>
              Dashboard
            </NavLink>
            <NavLink href="/settings" icon={<Settings className="h-4 w-4" />}>
              Settings
            </NavLink>

            {/* User menu */}
            <div className="ml-3 flex items-center gap-2 pl-3 border-l border-gray-800">
              {session.user?.image && (
                <Image
                  src={session.user.image}
                  alt={session.user.name ?? "User"}
                  width={28}
                  height={28}
                  className="rounded-full"
                />
              )}
              <span className="text-sm text-gray-400 hidden sm:block max-w-[120px] truncate">
                {session.user?.name ?? session.user?.email}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                title="Sign out"
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-200 hover:bg-gray-800 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}

function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-gray-400 hover:text-gray-100 hover:bg-gray-800 transition-colors"
    >
      {icon}
      <span className="hidden sm:block">{children}</span>
    </Link>
  );
}
