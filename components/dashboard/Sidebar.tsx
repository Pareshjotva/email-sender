"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard, Send, Users, FileText, Settings,
  LogOut, Mail, ChevronRight,
} from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/campaigns", label: "Campaigns", icon: Send },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/logs", label: "Logs", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <>
    <aside className="hidden lg:flex shrink-0 w-64 bg-gray-900 border-r border-gray-800 flex-col h-dvh overflow-y-auto sticky top-0">
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Mail className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-bold text-lg">EmailSaaS</span>
        </div>
        {session?.user && (
          <div className="mt-3">
            <p className="text-gray-300 text-sm font-medium truncate">{session.user.name}</p>
            <p className="text-gray-500 text-xs truncate">{session.user.tenantId}</p>
          </div>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href} href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white hover:bg-gray-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {active && <ChevronRight className="w-3 h-3 ml-auto" />}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-800">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-white hover:bg-gray-800 w-full transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
    <header className="lg:hidden flex items-center justify-between bg-gray-900 border-b border-gray-800 px-4 py-2">
      <Link href="/dashboard" className="flex items-center gap-2 font-bold">
        <Mail className="size-8 rounded-lg bg-indigo-600 p-1.5" /> EmailSaaS
      </Link>
      <button onClick={() => signOut({ callbackUrl: "/login" })} className="flex items-center gap-2 text-sm text-gray-300 px-2">
        <LogOut size={16} /> Sign out
      </button>
    </header>
    <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 bg-gray-900 border-t border-gray-800 pb-[env(safe-area-inset-bottom)]">
      {nav.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 py-2 text-[11px] text-gray-400 aria-[current=page]:text-indigo-300 aria-[current=page]:bg-indigo-500/10">
          <Icon size={21} />
          {label === "Dashboard" ? "Home" : label}
        </Link>
      ))}
    </nav>
    </>
  );
}
