import { useState } from "react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowLeft, UserPlus } from "lucide-react";
import { api } from "../../../api";

interface RegisterPageProps {
  onNavigate: (page: string) => void;
  onRegisterSuccess?: (token: string, role: string, user: { id: string; name: string; email: string; role: string }) => void;
}

export default function RegisterPage({ onNavigate, onRegisterSuccess }: RegisterPageProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "customer",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
    setSuccess("");
  };

  const validate = (): string | null => {
    if (!formData.name.trim()) return "Full name is required";
    if (!formData.email.trim()) return "Email is required";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) return "Please enter a valid email address";
    if (!formData.phone.trim()) return "Phone number is required";
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(formData.phone)) return "Please enter a valid 10-digit phone number";
    if (!formData.password) return "Password is required";
    if (formData.password.length < 6) return "Password must be at least 6 characters";
    if (formData.password !== formData.confirmPassword) return "Passwords do not match";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const res = await api.register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        role: formData.role,
      });
      setSuccess(res.message || "Account created successfully!");
      setTimeout(() => {
        if (onRegisterSuccess && res.token) {
          onRegisterSuccess(res.token, res.user.role, res.user);
        } else {
          onNavigate("login");
        }
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#FFF8E7] flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Decorative golden shapes */}
      <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-[#D4A017]/10 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] rounded-full bg-gradient-to-tl from-[#F4C542]/8 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute top-[20%] right-[-3%] w-[300px] h-[300px] rounded-full bg-gradient-to-bl from-[#B8860B]/5 to-transparent blur-2xl pointer-events-none" />

      <div className="w-full max-w-[480px] relative">
        <div className="bg-white rounded-3xl shadow-2xl shadow-[#D4A017]/10 border border-[rgba(212,160,23,0.25)] overflow-hidden">
          {/* Header */}
          <div className="px-8 pt-10 pb-4 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D4A017] to-[#F4C542] mb-5 shadow-lg shadow-[#D4A017]/25">
              <UserPlus size={28} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-[#1F2937] tracking-tight">
              Create Account
            </h1>
            <p className="text-sm text-[#6B7280] mt-1.5 font-medium">
              Join WorkerBook today
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="px-8 pb-4 space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">Full Name</label>
              <div className="relative">
                <User size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                <Input
                  type="text"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className="h-11 pl-10 pr-4 rounded-xl border-[rgba(212,160,23,0.25)] bg-[#FFFCF5]/50 text-sm placeholder:text-[#6B7280] focus-visible:bg-white focus-visible:border-[#D4A017] focus-visible:ring-2 focus-visible:ring-[#D4A017]/20 transition-all"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">Email</label>
              <div className="relative">
                <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="h-11 pl-10 pr-4 rounded-xl border-[rgba(212,160,23,0.25)] bg-[#FFFCF5]/50 text-sm placeholder:text-[#6B7280] focus-visible:bg-white focus-visible:border-[#D4A017] focus-visible:ring-2 focus-visible:ring-[#D4A017]/20 transition-all"
                />
              </div>
            </div>

            {/* Phone Number */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">Phone Number</label>
              <div className="relative">
                <Phone size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                <Input
                  type="tel"
                  placeholder="Enter your 10-digit phone number"
                  value={formData.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className="h-11 pl-10 pr-4 rounded-xl border-[rgba(212,160,23,0.25)] bg-[#FFFCF5]/50 text-sm placeholder:text-[#6B7280] focus-visible:bg-white focus-visible:border-[#D4A017] focus-visible:ring-2 focus-visible:ring-[#D4A017]/20 transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">Password</label>
              <div className="relative">
                <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={(e) => updateField("password", e.target.value)}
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

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">Confirm Password</label>
              <div className="relative">
                <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280] pointer-events-none" />
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={(e) => updateField("confirmPassword", e.target.value)}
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

            {/* Role Selection */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-[#1F2937]">I want to</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateField("role", "customer")}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all border ${
                    formData.role === "customer"
                      ? "bg-gradient-to-r from-[#FFF3D6] to-[#FFE9B0] border-[#D4A017] text-[#2A2418] shadow-sm"
                      : "bg-[#FFFCF5]/50 border-[rgba(212,160,23,0.2)] text-[#6B7280] hover:bg-[#FFF9EB] hover:border-[rgba(212,160,23,0.3)]"
                  }`}
                >
                  <User size={16} />
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => updateField("role", "worker")}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all border ${
                    formData.role === "worker"
                      ? "bg-gradient-to-r from-[#FFF3D6] to-[#FFE9B0] border-[#D4A017] text-[#2A2418] shadow-sm"
                      : "bg-[#FFFCF5]/50 border-[rgba(212,160,23,0.2)] text-[#6B7280] hover:bg-[#FFF9EB] hover:border-[rgba(212,160,23,0.3)]"
                  }`}
                >
                  <UserPlus size={16} />
                  Worker
                </button>
              </div>
            </div>

            {/* Error / Success Messages */}
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                <p className="text-sm font-medium text-red-600">{error}</p>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                <p className="text-sm font-medium text-green-600">{success}</p>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-[#D4A017]/25 transition-all duration-200 bg-gradient-to-r from-[#D4A017] to-[#F4C542] text-white hover:from-[#C4960F] hover:to-[#E8B830] hover:shadow-xl hover:shadow-[#D4A017]/30 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-lg"
            >
              {loading ? (
                <span className="flex items-center gap-2.5">
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating Account...
                </span>
              ) : (
                "Create Account"
              )}
            </Button>
          </form>

          {/* Footer */}
          <div className="px-8 pb-8 text-center space-y-3">
            <p className="text-xs text-[#6B7280]">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => onNavigate("login")}
                className="text-sm font-medium text-[#D4A017] hover:text-[#C4960F] transition-colors"
              >
                Sign In
              </button>
            </p>
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D4A017] hover:text-[#C4960F] transition-colors"
            >
              <ArrowLeft size={14} />
              Back to Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
