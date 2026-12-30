"use client";

import emailjs from '@emailjs/browser';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { ArrowRight, Sparkles } from "lucide-react";
import { getMultiFactorResolver, PhoneAuthProvider, PhoneMultiFactorGenerator, RecaptchaVerifier } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const { login, register, loginWithGoogle } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  
  const [mfaResolver, setMfaResolver] = useState<import("firebase/auth").MultiFactorResolver | null>(null);
  const [mfaVid, setMfaVid] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaStep, setMfaStep] = useState<"none" | "send" | "verify">("none");

  // Email OTP States
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [expectedOtp, setExpectedOtp] = useState("");
  const [enteredOtp, setEnteredOtp] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister && !isOtpStep) {
        // Generate random 6 digit OTP
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        setExpectedOtp(code);
        
        try {
          // Calculate expiration time (15 mins from now)
          const expirationTime = new Date(Date.now() + 15 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          
          await emailjs.send(
            "service_z1inhfl", 
            "template_6j9ytoa", 
            {
              email: email,
              to_email: email, // Provide just in case
              passcode: code,
              time: expirationTime
            }, 
            "xTvzV_WuClttlDErd"
          );
          
          setIsOtpStep(true);
        } catch (emailError) {
          console.error("EmailJS Error:", emailError);
          setError("Failed to send verification email. Please check your email address or try again.");
        }
        
        setLoading(false);
        return;
      }

      if (isRegister && isOtpStep) {
        if (enteredOtp !== expectedOtp) {
          setError("Invalid verification code. Please try again.");
          setLoading(false);
          return;
        }
        await register(email, password, displayName);
      } else {
        await login(email, password);
      }
      router.push("/");
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      if (error.code === "auth/multi-factor-auth-required") {
        const resolver = getMultiFactorResolver(auth, error as unknown as import("firebase/auth").MultiFactorError);
        setMfaResolver(resolver);
        setMfaStep("send");
      } else {
        setError(error.message || "Authentication failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendMfa = async () => {
    if (!mfaResolver) return;
    setLoading(true);
    setError("");
    try {
      const recaptchaVerifier = new RecaptchaVerifier(auth, "login-recaptcha", { size: "invisible" });
      const phoneInfoOptions = {
        multiFactorHint: mfaResolver.hints[0],
        session: mfaResolver.session,
      };
      const phoneAuthProvider = new PhoneAuthProvider(auth);
      const vid = await phoneAuthProvider.verifyPhoneNumber(phoneInfoOptions, recaptchaVerifier);
      setMfaVid(vid);
      setMfaStep("verify");
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError("Failed to send 2FA code. " + (error.message || ""));
      setMfaStep("none");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMfa = async () => {
    if (!mfaVid || !mfaCode || !mfaResolver) return;
    setLoading(true);
    setError("");
    try {
      const cred = PhoneAuthProvider.credential(mfaVid, mfaCode);
      const multiFactorAssertion = PhoneMultiFactorGenerator.assertion(cred);
      await mfaResolver.resolveSignIn(multiFactorAssertion);
      router.push("/");
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError("Invalid 2FA code. " + (error.message || ""));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setLoading(true);
    try {
      await loginWithGoogle();
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Illustration side */}
      <div className="hidden flex-1 flex-col justify-center bg-gradient-to-br from-blue-600 to-emerald-500 p-12 text-white lg:flex relative overflow-hidden">
        {/* Abstract decorative elements */}
        <div className="absolute -left-20 top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-emerald-300/20 blur-3xl" />
        
        <div className="relative z-10 max-w-lg space-y-8">
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm inline-flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-300" />
            <span className="text-sm font-medium tracking-wide text-emerald-100 uppercase">Community Driven</span>
          </div>
          
          <h2 className="text-5xl font-bold leading-tight tracking-tight">
            Know the real price before you buy.
          </h2>
          <p className="text-lg text-blue-50/90 leading-relaxed">
            Join thousands of Bangladeshis sharing market prices, building reputation,
            and making every taka count through transparent negotiation data.
          </p>
          
          <div className="space-y-4 pt-8 border-t border-white/20">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/30 text-emerald-100">✓</div>
              <p className="text-blue-50">Report prices from local markets</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/30 text-emerald-100">✓</div>
              <p className="text-blue-50">Earn reputation as a verified contributor</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/30 text-emerald-100">✓</div>
              <p className="text-blue-50">Compare asking vs negotiated prices</p>
            </div>
          </div>
        </div>
      </div>

      {/* Form side */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 bg-white dark:bg-gray-900">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <Logo className="justify-center mb-6" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {isRegister ? "Join the Community" : "Welcome back"}
            </h1>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              {isRegister
                ? "Start contributing to market transparency"
                : "Sign in to share and verify prices"}
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isOtpStep ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  We&apos;ve sent a 6-digit verification code to <span className="font-bold">{email}</span>. Please check your inbox (and spam folder) and enter it below to create your account.
                </p>
                <Input
                  id="otp"
                  label="Verification Code"
                  type="text"
                  placeholder="123456"
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value)}
                  maxLength={6}
                  required
                  autoFocus
                />
              </div>
            ) : (
              <>
                {isRegister && (
                  <Input
                    id="displayName"
                    label="Display Name"
                    placeholder="Your name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    required
                  />
                )}
                <Input
                  id="email"
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Input
                  id="password"
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </>
            )}
            
            <div id="login-recaptcha"></div>
            <Button type="submit" className="w-full group" disabled={loading}>
              {loading ? "Please wait..." : isOtpStep ? "Verify & Create Account" : isRegister ? "Create Account" : "Sign In"}
              {!loading && <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />}
            </Button>
            
            {isOtpStep && (
              <Button type="button" variant="secondary" className="w-full mt-2" onClick={() => setIsOtpStep(false)} disabled={loading}>
                Back
              </Button>
            )}
          </form>

          {!isOtpStep && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200 dark:border-border-dark" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-2 text-gray-500 dark:bg-gray-900">or continue with</span>
                </div>
              </div>

              <Button variant="secondary" className="w-full bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700" onClick={handleGoogle} disabled={loading}>
                Google
              </Button>

              <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
                <button
                  onClick={() => { setIsRegister(!isRegister); setError(""); }}
                  className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  {isRegister ? "Sign in" : "Register"}
                </button>
              </p>
            </>
          )}

        </div>
      </div>

      {/* MFA Flow Modal */}
      {mfaStep !== "none" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl overflow-hidden p-6 space-y-4">
            <h3 className="text-xl font-bold">Two-Factor Authentication</h3>
            
            {mfaStep === "send" ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">
                  Your account is protected by 2FA. We will send a code to the phone number ending in {((mfaResolver?.hints[0] as unknown) as { phoneNumber?: string })?.phoneNumber?.slice(-4) || "****"}.
                </p>
                <div className="flex gap-2 justify-end">
                  <Button variant="secondary" onClick={() => setMfaStep("none")}>Cancel</Button>
                  <Button onClick={handleSendMfa} disabled={loading}>
                    {loading ? "Sending..." : "Send Code"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-500">Enter the 6-digit verification code sent to your phone.</p>
                <Input 
                  label="Verification Code" 
                  placeholder="123456" 
                  value={mfaCode} 
                  onChange={(e) => setMfaCode(e.target.value)} 
                />
                <div className="flex gap-2 justify-end">
                  <Button variant="secondary" onClick={() => setMfaStep("none")}>Cancel</Button>
                  <Button onClick={handleVerifyMfa} disabled={loading || mfaCode.length < 6}>
                    {loading ? "Verifying..." : "Verify & Sign In"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
