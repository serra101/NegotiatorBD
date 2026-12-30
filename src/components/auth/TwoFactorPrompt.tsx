"use client";

import { useState } from "react";
import { authenticator } from "otplib";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function TwoFactorPrompt({ secret, onSuccess, onCancel }: { secret: string, onSuccess: () => void, onCancel: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;
    try {
      const isValid = authenticator.check(code, secret);
      if (isValid) {
        onSuccess();
      } else {
        setError("Invalid code. Please try again.");
      }
    } catch {
      setError("Error verifying code.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-200 dark:border-gray-700">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
            <span className="text-3xl">🔐</span>
          </div>
          <h2 className="text-2xl font-bold mb-2">Two-Factor Authentication</h2>
          <p className="text-gray-500 dark:text-gray-400">Enter the 6-digit code from your authenticator app to continue.</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input 
            id="code"
            label="Authentication Code"
            type="text"
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="text-center tracking-[0.5em] text-2xl font-mono"
            maxLength={6}
            autoComplete="one-time-code"
          />
          <div className="flex gap-3">
            <Button type="button" variant="secondary" className="flex-1" onClick={onCancel}>
              Sign Out
            </Button>
            <Button type="submit" className="flex-1" disabled={code.length < 6}>
              Verify
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
