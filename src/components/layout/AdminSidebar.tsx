"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  Store,
  MessageSquare,
  Settings,
  Heart,
  Wallet,
  Home,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "User Management", icon: Users },
  { href: "/admin/moderation", label: "Item & Price Moderation", icon: Package },
  { href: "/admin/settings", label: "Admin Settings", icon: Settings },
  { href: "/admin/wallet", label: "Wallet", icon: Wallet },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-200 bg-gray-950 text-gray-300 lg:flex">
      <div className="border-b border-gray-800 px-4 py-5">
        <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">
          Admin Command Center
        </p>
      </div>
      <nav className="flex flex-col gap-0.5 p-3">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-blue-600 text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-gray-800 p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-400 transition hover:bg-gray-800 hover:text-white"
        >
          <Home className="h-4 w-4" />
          Return to Main Site
        </Link>
      </div>
    </aside>
  );
}
