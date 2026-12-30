"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { ShieldAlert, Database, Server, Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      router.push("/admin");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Admin authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-950">
      {/* Illustration side */}
      <div className="hidden flex-1 flex-col justify-center bg-gray-900 p-12 text-gray-300 lg:flex relative overflow-hidden border-r border-gray-800">
        
        {/* Technical abstract background */}
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500 via-gray-900 to-black" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full bg-emerald-500/5 blur-[100px]" />
        
        <div className="relative z-10 max-w-lg space-y-8">
          <div className="flex gap-4 mb-12 opacity-80">
            <Server className="h-8 w-8 text-blue-500" />
            <Database className="h-8 w-8 text-emerald-500" />
            <Lock className="h-8 w-8 text-purple-500" />
          </div>

          <h2 className="text-4xl font-mono font-bold leading-tight text-gray-100">
            Secure Command Center
          </h2>
          <p className="text-lg text-gray-400 font-mono">
            Backend infrastructure and platform management.
            All administrative actions are logged, monitored, and audited.
          </p>
          
          <div className="space-y-4 pt-8 border-t border-gray-800 font-mono text-sm">
            <div className="flex items-center gap-3 text-emerald-500">
              <span>[OK]</span>
              <p className="text-gray-400">Database connection established</p>
            </div>
            <div className="flex items-center gap-3 text-emerald-500">
              <span>[OK]</span>
              <p className="text-gray-400">Moderation services active</p>
            </div>
            <div className="flex items-center gap-3 text-emerald-500">
              <span>[OK]</span>
              <p className="text-gray-400">Payment gateways secured</p>
            </div>
          </div>
        </div>
      </div>

      {/* Form side */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 bg-gray-950">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center flex flex-col items-center">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-900 border border-gray-800 text-gray-400">
               <ShieldAlert className="h-8 w-8 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-wide uppercase">
              Admin Portal
            </h1>
            <p className="mt-2 text-sm text-red-500 font-medium">
              ⚠️ Authorized Personnel Only
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-900/20 p-3 text-sm text-red-500 border border-red-900/50">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 dark">
            <Input
              id="email"
              label="Admin ID (Email)"
              type="email"
              placeholder="admin@negotiator.bd"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bg-gray-900 border-gray-800 text-white !text-white placeholder:text-gray-500 focus:border-emerald-500"
            />
            <Input
              id="password"
              label="Security Key"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="bg-gray-900 border-gray-800 text-white !text-white placeholder:text-gray-500 focus:border-emerald-500"
            />
            <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500/50 transition-colors" disabled={loading}>
              {loading ? "Authenticating..." : "Establish Connection"}
            </Button>
          </form>
          
          <div className="mt-12 flex justify-center opacity-50 grayscale">
            <Logo size="sm" />
          </div>
        </div>
      </div>
    </div>
  );
}
