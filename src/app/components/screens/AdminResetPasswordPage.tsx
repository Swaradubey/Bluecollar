import { useState, useEffect } from "react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Lock, Shield, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { api } from "../../../api";

interface AdminResetPasswordPageProps {
  onNavigate: (page: string) => void;
}

export default function AdminResetPasswordPage({ onNavigate }: AdminResetPasswordPageProps) {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [tokenError, setTokenError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("token");
    if (!tokenParam) {
      setTokenError("Invalid or missing reset token. Please request a new password reset link.");
    } else {
      setToken(tokenParam);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Please enter a new password");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await api.adminResetPassword({ token, password });
      setMessage(res.message);
      setTimeout(() => {
        onNavigate("admin-login");
      }, 2500);
    } catch (err: any) {
      setError(err.message || "Failed to reset password. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  if (tokenError) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFCF5] flex items-center justify-center px-4 py-8 relative overflow-hidden">
        <div className="w-full max-w-[420px] relative">
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-[#D4A017]/10 border border-[rgba(212,160,23,0.25)] overflow-hidden px-8 py-10 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-100 mb-5">
              <Shield size={28} className="text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-[#1F2937] tracking-tight mb-2">Invalid Link</h1>
            <p className="text-sm text-[#6B7280] mb-6">{tokenError}</p>
            <button
              type="button"
              onClick={() => onNavigate("admin-login")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D4A017] hover:text-[#C4960F] transition-colors"
            >
              <ArrowLeft size={14} />
              Back to Admin Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFFCF5] flex items-center justify-center px-4 py-8 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-[#D4A017]/10 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-gradient-to-tl from-[#F4C542]/8 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute top-[20%] right-[-3%] w-[300px] h-[300px] rounded-full bg-gradient-to-bl from-[#B8860B]/5 to-transparent blur-2xl pointer-events-none" />

      <div className="w-full max-w-[420px] relative">
        <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl shadow-[#D4A017]/10 border border-[rgba(212,160,23,0.25)] overflow-hidden">
          <div className="px-8 pt-10 pb-6 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D4A017] to-[#F4C542] mb-5 shadow-lg shadow-[#D4A017]/25">
              <Lock size={28} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-[#1F2937] tracking-tight">
              Admin Reset Password
            </h1>
            <p className="text-sm text-[#6B7280] mt-1.5 font-medium">
              Enter your new admin password
            </p>
          </div>

          <form onSubmit={handleSubmit} className="px-8 pb-6 space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">New Password</label>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none"
                />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  className="h-11 pl-10 pr-11 rounded-xl border-[rgba(212,160,23,0.25)] bg-[#FFFCF5]/50 text-sm placeholder:text-[#6B7280] focus-visible:bg-white focus-visible:border-[#D4A017] focus-visible:ring-2 focus-visible:ring-[#D4A017]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937] transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">Confirm Password</label>
              <div className="relative">
                <Lock
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none"
                />
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  className="h-11 pl-10 pr-11 rounded-xl border-[rgba(212,160,23,0.25)] bg-[#FFFCF5]/50 text-sm placeholder:text-[#6B7280] focus-visible:bg-white focus-visible:border-[#D4A017] focus-visible:ring-2 focus-visible:ring-[#D4A017]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#1F2937] transition-colors focus:outline-none"
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                <p className="text-sm font-medium text-red-600">{error}</p>
              </div>
            )}

            {message && (
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                <p className="text-sm font-medium text-green-700">{message}</p>
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-[#D4A017]/25 transition-all duration-200 bg-gradient-to-r from-[#D4A017] to-[#F4C542] text-white hover:from-[#C4960F] hover:to-[#E8B830] hover:shadow-xl hover:shadow-[#D4A017]/30 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-lg"
            >
              {loading ? (
                <span className="flex items-center gap-2.5">
                  <svg
                    className="animate-spin h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Resetting...
                </span>
              ) : (
                "Reset Password"
              )}
            </Button>
          </form>

          <div className="px-8 pb-8 text-center">
            <button
              type="button"
              onClick={() => onNavigate("admin-login")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D4A017] hover:text-[#C4960F] transition-colors"
            >
              <ArrowLeft size={14} />
              Back to Admin Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
