/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { useAuth } from "@/contexts/AuthContext";
import { updateUserProfile, deleteUserAccount } from "@/lib/firestore";
import { compressImage } from "@/lib/utils";
import { authenticator } from "otplib";
import { QRCodeSVG } from "qrcode.react";

const REGIONS = ["Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh"];

export default function SettingsPage() {
  const { profile, user, logout, refreshProfile, resetPassword } = useAuth();
  const { theme, setTheme } = useTheme();
  const fileRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    username: "",
    displayName: "",
    bio: "",
    primaryRegion: "Dhaka",
    avatarUrl: "",
    notifications: {
      productAlerts: true,
      marketUpdates: true,
      moderationNotices: true,
    },
  });

  const [imgError, setImgError] = useState(false);
  const [mfaModalOpen, setMfaModalOpen] = useState(false);
  const [mfaSecret, setMfaSecret] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaError, setMfaError] = useState("");
  const [mfaEnrolled, setMfaEnrolled] = useState(false);

  useEffect(() => {
    if (profile) {
      setMfaEnrolled(!!profile.isTwoFactorEnabled);
    }
  }, [profile]);

  useEffect(() => {
    if (profile) {
      setForm({
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
        primaryRegion: profile.primaryRegion,
        avatarUrl: profile.avatarUrl || "",
        notifications: profile.notifications,
      });
      setImgError(false); // Reset error state on profile load
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    setSaved(false);
    try {
      await updateUserProfile(user.uid, form);
      await refreshProfile();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setSaving(true);
      const base64 = await compressImage(file);
      setForm(prev => ({ ...prev, avatarUrl: base64 }));
      setImgError(false); // Reset error state on new image
    } catch {
      alert("Failed to process image.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user || !confirm("Are you sure? This action cannot be undone and will permanently delete all your data.")) return;
    try {
      await deleteUserAccount(user.uid); // Cascade delete all firestore data
      await user.delete(); // Delete the firebase auth user credential
      await logout(); // Clear local state
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes("auth/requires-recent-login")) {
        alert("Your profile and all associated data have been permanently deleted! However, for security reasons, Google requires a recent login to wipe your login credentials. You have been logged out. If you wish to completely wipe your credentials, log back in and click Delete Account again.");
        await logout();
      } else {
        alert("Failed to completely delete account. " + (err instanceof Error ? err.message : ""));
      }
    }
  };

  const handleChangePassword = async () => {
    if (!profile?.email) {
      alert("No email associated with this account.");
      return;
    }
    try {
      await resetPassword(profile.email);
      alert("A password reset link has been sent to your email.");
    } catch (err: unknown) {
      alert("Failed to send password reset email: " + (err instanceof Error ? err.message : "Unknown error"));
    }
  };

  const handleMfaToggle = async (v: boolean) => {
    if (!user || !profile) return;
    if (v) {
      const secret = authenticator.generateSecret();
      setMfaSecret(secret);
      setMfaModalOpen(true);
      setMfaCode("");
      setMfaError("");
    } else {
      try {
        if (!confirm("Are you sure you want to disable 2FA?")) return;
        await updateUserProfile(user.uid, { isTwoFactorEnabled: false, twoFactorSecret: "" });
        await refreshProfile();
        alert("2FA has been disabled.");
      } catch (err: unknown) {
        alert("Failed to disable 2FA.");
      }
    }
  };

  const handleVerifyMfaCode = async () => {
    if (!user || !mfaCode || !mfaSecret) return;
    setMfaError("");
    try {
      const isValid = authenticator.check(mfaCode, mfaSecret);
      if (isValid) {
        await updateUserProfile(user.uid, { isTwoFactorEnabled: true, twoFactorSecret: mfaSecret });
        await refreshProfile();
        setMfaModalOpen(false);
        alert("2FA has been successfully enabled!");
      } else {
        setMfaError("Invalid code. Please try again.");
      }
    } catch {
      setMfaError("Verification failed.");
    }
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Settings</h1>
            <p className="text-muted">Manage your account and platform preferences</p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card title="Public Profile">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-primary text-2xl font-bold text-white">
                    {form.avatarUrl && !imgError ? (
                      <img 
                        src={form.avatarUrl} 
                        alt="" 
                        className="h-full w-full object-cover" 
                        onError={() => setImgError(true)} 
                      />
                    ) : (
                      form.displayName.charAt(0) || "U"
                    )}
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} disabled={saving}>
                    {saving ? "Processing..." : "Change Avatar"}
                  </Button>
                  <input 
                    type="file" 
                    ref={fileRef} 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleAvatarChange} 
                  />
                </div>
                <Input
                  id="username"
                  label="Username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
                <Input
                  id="displayName"
                  label="Display Name"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                />
                <div className="space-y-1.5">
                  <label htmlFor="bio" className="block text-sm font-medium">Bio</label>
                  <textarea
                    id="bio"
                    rows={3}
                    className="input-field resize-none"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>

                <div className="flex items-center gap-4">
                  <Button onClick={handleSaveProfile} disabled={saving}>
                    {saving ? "Saving..." : "Save Profile"}
                  </Button>
                  {saved && <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">✅ Saved successfully!</span>}
                </div>
              </div>
            </Card>

            <Card title="Account & Security">
              <div className="space-y-4">
                <Input id="email" label="Email" type="email" value={profile?.email ?? ""} readOnly />
                <Toggle label="Multi-Factor Authentication" checked={mfaEnrolled} onChange={handleMfaToggle} />
                <Button variant="secondary" onClick={handleChangePassword}>Change Password</Button>
              </div>
            </Card>

            <Card title="Regional Preferences">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium">Primary Region</label>
                <select
                  value={form.primaryRegion}
                  onChange={(e) => setForm({ ...form, primaryRegion: e.target.value })}
                  className="input-field"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <p className="text-xs text-muted">Tailors local dashboard trends to your region</p>
              </div>
            </Card>

            <Card title="Notifications">
              <div className="space-y-4">
                <Toggle
                  label="Product Alerts"
                  checked={form.notifications.productAlerts}
                  onChange={(v) =>
                    setForm({ ...form, notifications: { ...form.notifications, productAlerts: v } })
                  }
                />
                <Toggle
                  label="Market Updates"
                  checked={form.notifications.marketUpdates}
                  onChange={(v) =>
                    setForm({ ...form, notifications: { ...form.notifications, marketUpdates: v } })
                  }
                />
                <Toggle
                  label="Moderation Notices"
                  checked={form.notifications.moderationNotices}
                  onChange={(v) =>
                    setForm({ ...form, notifications: { ...form.notifications, moderationNotices: v } })
                  }
                />
              </div>
            </Card>

            <Card title="Appearance & Account" className="md:col-span-2">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <Toggle
                  label="Dark Mode"
                  checked={theme === "dark"}
                  onChange={(v) => setTheme(v ? "dark" : "light")}
                />
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={logout}>Logout</Button>
                  <Button variant="danger" onClick={handleDeleteAccount}>Delete Account</Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* MFA Enrollment Modal */}
      {mfaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl overflow-hidden border border-gray-200 dark:border-gray-800 p-6 space-y-6">
            <h3 className="text-xl font-bold">Enable 2FA (Authenticator App)</h3>
            
            {mfaError && (
              <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100">
                {mfaError}
              </div>
            )}

            <div className="space-y-4 text-center">
              <p className="text-sm text-gray-500">Scan this QR code with Google Authenticator, Authy, or any standard TOTP app.</p>
              <div className="flex justify-center p-4 bg-white rounded-lg inline-block mx-auto border border-gray-200">
                <QRCodeSVG value={authenticator.keyuri(profile?.email || "user", "Negotiator BD", mfaSecret)} size={180} />
              </div>
              <p className="text-xs text-gray-400 font-mono tracking-wider break-all">{mfaSecret}</p>
            </div>

            <div className="space-y-4">
              <p className="text-sm font-medium">Enter the 6-digit code to verify setup:</p>
              <Input 
                label="" 
                placeholder="000000" 
                value={mfaCode} 
                onChange={(e) => setMfaCode(e.target.value)}
                className="text-center tracking-widest text-lg font-mono"
                maxLength={6}
              />
              <div className="flex gap-2 justify-end">
                <Button variant="secondary" onClick={() => setMfaModalOpen(false)}>Cancel</Button>
                <Button onClick={handleVerifyMfaCode} disabled={mfaCode.length < 6}>
                  Verify & Enable
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
}
