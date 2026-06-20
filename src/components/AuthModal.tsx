import React, { useState } from "react";
import { useAuth, UserRole } from "../context/AuthContext";
import { KeyRound, Mail, User, Lock, X, ShieldCheck, Layers, Eye, EyeOff, UserCheck, RefreshCw } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "signup" | "forgot";
  onTriggerLog?: (log: any) => void;
}

export default function AuthModal({ isOpen, onClose, initialMode = "login", onTriggerLog }: AuthModalProps) {
  const { login, signUp, sendPasswordReset } = useAuth();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(initialMode);
  const [role, setRole] = useState<UserRole>("client");
  
  // State variables for form inputs
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSwitchMode = (newMode: "login" | "signup" | "forgot") => {
    setMode(newMode);
    setError(null);
    setSuccess(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      if (mode === "login") {
        const session = await login(email, password);
        setSuccess(`Welcome back, ${session.name}! Session established safely.`);
        if (onTriggerLog) {
          onTriggerLog({
            id: `auth_login_success_${Date.now()}`,
            type: "system",
            status: "success",
            message: `🔑 Auth Sync: Lead contact ${session.name} successfully clocked in with role [${session.role.toUpperCase()}]`,
            timestamp: new Date().toLocaleTimeString()
          });
        }
        setTimeout(() => {
          onClose();
        }, 1200);
      } else if (mode === "signup") {
        if (!name) throw new Error("Please enter your display name.");
        if (password.length < 6) throw new Error("Password must be at least 6 characters long.");
        
        const session = await signUp(name, email, password, role);
        setSuccess(`Account registered successfully under credentials: ${session.email}!`);
        if (onTriggerLog) {
          onTriggerLog({
            id: `auth_signup_success_${Date.now()}`,
            type: "system",
            status: "success",
            message: `🆕 Member Joined: Unified account profile created for "${name}" - role: ${role.toUpperCase()}`,
            timestamp: new Date().toLocaleTimeString()
          });
        }
        setTimeout(() => {
          onClose();
        }, 1200);
      } else if (mode === "forgot") {
        await sendPasswordReset(email);
        setSuccess("A password reset validation link has been transmitted successfully via Hyvor Relay! Please inspect your standard SMTP inbox folder.");
        if (onTriggerLog) {
          onTriggerLog({
            id: `auth_reset_dispatched_${Date.now()}`,
            type: "system",
            status: "warning",
            message: `📧 OTP Dispatch: Reset link and secure seed credentials spooled to: ${email}`,
            timestamp: new Date().toLocaleTimeString()
          });
        }
      }
    } catch (err: any) {
      setError(err.message || "An unexpected validation crash occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl relative animate-fade-in text-white">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header banner decorative */}
        <div className="bg-gradient-to-r from-purple-800 via-indigo-900 to-slate-900 px-6 py-6 border-b border-slate-800 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/35 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-white">
                {mode === "login" ? "Secure Login Access" : mode === "signup" ? "Create Team Account" : "Recover Credentials"}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {mode === "login" 
                  ? "AastaClean Credentialed Access Network" 
                  : mode === "signup"
                  ? "Register for national workspace permissions"
                  : "Automatic dispatch seed delivery"}
              </p>
            </div>
          </div>
        </div>

        {/* Body content */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-2xl text-xs font-sans leading-relaxed">
              ⚠️ <strong>Validation Error:</strong> {error}
            </div>
          )}

          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-405 p-3 rounded-2xl text-xs font-sans leading-relaxed text-emerald-450">
              ✔️ {success}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <label className="text-[11px] text-indigo-400 font-bold uppercase tracking-wider block">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none text-slate-200 transition-colors"
                    placeholder="Enter your name..."
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] text-indigo-400 font-bold uppercase tracking-wider block font-sans">Business Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none text-slate-200 transition-colors"
                  placeholder="name@company.com.au"
                />
              </div>
              {mode === "login" && (
                <p className="text-[9px] text-slate-500 font-mono italic">
                  Seed credentials: <strong className="text-slate-450 select-all">admin@aastaclean.com.au</strong> with password <strong className="text-slate-450 select-all">adminpassword</strong>
                </p>
              )}
            </div>

            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] text-indigo-400 font-bold uppercase tracking-wider block">Secure Password</label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("forgot")}
                      className="text-[10px] text-slate-400 hover:text-indigo-400 font-semibold"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-10 pr-10 py-2.5 text-xs outline-none text-slate-200 transition-colors"
                    placeholder="••••••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-550 hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === "signup" && (
              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] text-indigo-400 font-bold uppercase tracking-wider block">Select Workspace Identity</label>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole("client")}
                    className={`p-2.5 border rounded-xl flex flex-col items-center justify-center gap-1 transition-all text-center ${
                      role === "client" 
                        ? "bg-indigo-600/10 border-indigo-500 text-indigo-400" 
                        : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400"
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span className="text-[9px] font-bold uppercase">Client Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("cleaner")}
                    className={`p-2.5 border rounded-xl flex flex-col items-center justify-center gap-1 transition-all text-center ${
                      role === "cleaner" 
                        ? "bg-indigo-600/10 border-indigo-500 text-indigo-400" 
                        : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400"
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span className="text-[9px] font-bold uppercase">Field Crew</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("admin")}
                    className={`p-2.5 border rounded-xl flex flex-col items-center justify-center gap-1 transition-all text-center ${
                      role === "admin" 
                        ? "bg-indigo-600/10 border-indigo-500 text-indigo-400" 
                        : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span className="text-[9px] font-bold uppercase">Director API</span>
                  </button>
                </div>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 via-purple-700 to-indigo-700 hover:brightness-110 active:scale-[0.98] transition-all text-white font-bold py-3 text-xs uppercase tracking-widest rounded-xl hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer border border-indigo-500/30"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Transmitting...</span>
                </>
              ) : (
                <span>
                  {mode === "login" ? "Sign In Securely" : mode === "signup" ? "Confirm Registration" : "Transmit Recovery Verification"}
                </span>
              )}
            </button>
          </form>

          {/* Auxiliary links */}
          <div className="border-t border-slate-800/80 pt-4 text-center">
            {mode === "login" ? (
              <p className="text-xs text-slate-400">
                Are you a newly contracted regional operator?{" "}
                <button
                  onClick={() => handleSwitchMode("signup")}
                  className="text-indigo-400 font-extrabold hover:underline"
                >
                  Create account.
                </button>
              </p>
            ) : mode === "signup" ? (
              <p className="text-xs text-slate-400">
                Already hold national credentials?{" "}
                <button
                  onClick={() => handleSwitchMode("login")}
                  className="text-indigo-400 font-extrabold hover:underline"
                >
                  Login here.
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Suddenly remembered password?{" "}
                <button
                  onClick={() => handleSwitchMode("login")}
                  className="text-indigo-400 font-extrabold hover:underline"
                >
                  Return to sign in.
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Footer statement compliance */}
        <div className="bg-slate-950 px-6 py-4 border-t border-slate-800 text-[9px] font-mono text-slate-550 flex justify-between items-center select-none">
          <span>ISO 27001 Cryptology Active</span>
          <span className="text-indigo-500/70">WA-SRA-9021-CL</span>
        </div>

      </div>
    </div>
  );
}
