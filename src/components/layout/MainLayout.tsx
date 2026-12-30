"use client";

import { TopNav } from "./TopNav";
import { UserSidebar } from "./UserSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { AlertCircle } from "lucide-react";
import { useState } from "react";

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { profile, resendVerificationEmail } = useAuth();
  const [sending, setSending] = useState(false);
  
  const handleResend = async () => {
    setSending(true);
    try {
      await resendVerificationEmail();
      alert("Verification email sent! Please check your inbox and spam folder.");
    } catch (e: unknown) {
      alert("Failed to send verification email. " + (e instanceof Error ? e.message : ""));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {profile && profile.isEmailVerified === false && (
        <div className="bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-500 px-4 py-2 text-sm flex flex-col sm:flex-row items-center justify-center gap-3 font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>Please verify your email address to unlock posting and commenting.</span>
          </div>
          <button 
            onClick={handleResend} 
            disabled={sending}
            className="underline hover:text-amber-700 dark:hover:text-amber-400 font-bold disabled:opacity-50"
          >
            {sending ? "Sending..." : "Resend Verification Email"}
          </button>
        </div>
      )}
      <TopNav />
      <div className="flex flex-1">
        <UserSidebar />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
