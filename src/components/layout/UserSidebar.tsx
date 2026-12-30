"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  TrendingUp,
  Bookmark,
  Settings,
  ShieldAlert,
  FileText
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

export function UserSidebar() {
  const pathname = usePathname();
  const { profile, user } = useAuth();

  const links = [
    { href: "/", label: "Home", icon: Home },
    { href: "/popular", label: "Popular Markets", icon: TrendingUp },
  ];

  if (user) {
    links.push({ href: "/settings", label: "User Settings", icon: Settings });
  }

  if (profile?.role === "admin") {
    links.push({ href: "/admin/settings", label: "Admin Settings", icon: ShieldAlert });
  }

  const footerLinks = [
    { href: "/about", label: "About Us" },
    { href: "/contact", label: "Contact" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/support", label: "Support" },
    { href: "/team", label: "Our Team" },
  ];

  return (
    <aside className="hidden w-64 shrink-0 border-r border-gray-200 bg-white dark:border-border-dark dark:bg-gray-900 lg:block sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
      <div className="flex flex-col min-h-full">
        <nav className="flex flex-col gap-1 p-4">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}

          {user && (
            <>
              <div className="mt-4 mb-2 px-3 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Your Options
              </div>
              <Link
                href="/my-posts"
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                  pathname === "/my-posts"
                    ? "bg-primary/10 text-primary"
                    : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                )}
              >
                <FileText className="h-5 w-5" />
                My Posts
              </Link>
            </>
          )}
        </nav>

        <div className="mt-auto p-4 border-t border-gray-200 dark:border-border-dark">
          <nav className="flex flex-wrap gap-x-4 gap-y-2">
            {footerLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="text-xs text-muted transition hover:text-primary"
              >
                {label}
              </Link>
            ))}
          </nav>
          <p className="mt-4 text-[10px] text-muted">&copy; 2026 Negotiator BD</p>
        </div>
      </div>
    </aside>
  );
}
