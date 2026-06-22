import React, { useState } from "react";
import { Lock, User, Monitor, Play, ShieldCheck, HelpCircle } from "lucide-react";

interface LoginFormProps {
  onLoginSuccess: (token: string, user: any, deviceId: string) => void;
  deviceId: string;
  isMockApi: boolean;
  apiBaseUrl: string;
  onSelectPreset?: (isMockApi: boolean, baseUrl: string) => void;
}

export default function LoginForm({ onLoginSuccess, deviceId, isMockApi, apiBaseUrl, onSelectPreset }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showHWIDHint, setShowHWIDHint] = useState(false);

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMessage("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      // Always post to local auth route to avoid CORS, passing custom proxy headers
      const endpoint = "/api/auth/login";

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "x-use-mock-api": isMockApi ? "true" : "false",
        "x-api-base-url": apiBaseUrl,
      };

      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          username,
          password,
          forceHardwareId: deviceId, // Bound to hardware
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Authentication failed.");
      }

      const data = await response.json();
      onLoginSuccess(data.token, data.user, data.deviceId || deviceId);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to reach live licensing servers.");
    } finally {
      setLoading(false);
    }
  };

  const autofillDemo = () => {
    if (onSelectPreset) {
      onSelectPreset(true, "");
    }
    setUsername("admin");
    setPassword("password123");
    setErrorMessage("");
  };

  const autofillAmrTv = () => {
    if (onSelectPreset) {
      onSelectPreset(false, "https://digital.amrnetbd.com/api/v1/");
    }
    setUsername("admin");
    setPassword("7806f8ccfb2d19f29c9c5b4287666894999216035e90366026d34c15c450f5b2");
    setErrorMessage("");
  };

  return (
    <div className="flex-grow flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#161618] border border-white/5 rounded-3xl p-8 relative overflow-hidden shadow-2xl flex flex-col gap-6">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-[40px] pointer-events-none"></div>

        {/* Brand */}
        <div className="text-center flex flex-col items-center gap-2">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/20 mb-2">
            <Play className="w-6 h-6 fill-white text-white translate-x-0.5" />
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight uppercase font-display">Live TV Hub Connection</h2>
          <p className="text-xs text-slate-400">Windows Live TV Network &middot; Stream Licensing Terminal</p>
        </div>

        {errorMessage && (
          <div className="bg-red-500/10 border border-red-500/20 p-3.5 rounded-xl text-xs text-red-400 font-mono tracking-wide leading-relaxed">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleFormLogin} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400">License Holder</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="License Username (e.g., admin)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-[#0c0c0e]/80 border border-white/5 focus:border-blue-500 text-slate-100 placeholder-slate-600 text-xs rounded-xl py-3 pl-10 pr-4 transition-all focus:outline-none focus:ring-1 focus:ring-blue-500/30"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Passcode Key</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
              <input
                type="password"
                placeholder="Authorization Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0c0c0e]/80 border border-white/5 focus:border-blue-500 text-slate-100 placeholder-slate-600 text-xs rounded-xl py-3 pl-10 pr-4 transition-all focus:outline-none focus:ring-1 focus:ring-blue-500/30"
              />
            </div>
          </div>

          {/* Device binding warning */}
          <div className="bg-[#0c0c0e]/50 border border-white/5 p-4 rounded-2xl flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-300">
                <Monitor className="w-4 h-4 text-blue-400" />
                <span className="text-[11px] font-semibold tracking-wide uppercase">Windows SEAT BINDING</span>
              </div>
              <button
                type="button"
                onClick={() => setShowHWIDHint(!showHWIDHint)}
                className="p-0.5 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="font-mono text-[10px] text-slate-400 break-all leading-normal">
              HWID: <strong className="text-slate-200">{deviceId}</strong>
            </div>

            {showHWIDHint && (
              <p className="text-[9px] text-slate-500 leading-normal font-sans border-t border-white/5 pt-2 mt-1">
                This license is hardware-locked to your active Windows machine signature. Multi-seat sharing violates our stream distribution terms.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full font-semibold uppercase tracking-wider text-xs bg-blue-600 hover:bg-blue-700 transition-colors text-white py-3.5 rounded-xl border border-blue-500 hover:border-blue-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2 shadow-lg hover:shadow-blue-500/10 active:scale-95"
          >
            {loading ? "Establishing Seat..." : "Secure Access Stream"}
          </button>
        </form>

        <div className="border-t border-white/5 pt-4 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-sans">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>SSL Secured Gateway</span>
            </div>
            <span className="text-[10px] uppercase font-mono tracking-wide text-zinc-500">Fast Auto-Configuration</span>
          </div>
          
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={autofillDemo}
              className="flex-1 text-center py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/5 hover:border-slate-700 font-bold uppercase tracking-wider text-[9px] text-slate-300 hover:text-white transition-all cursor-pointer active:scale-95"
            >
              Demo Preset
            </button>
            <button
              type="button"
              onClick={autofillAmrTv}
              className="flex-1 text-center py-2 px-3 rounded-xl bg-blue-950/20 hover:bg-blue-950/40 border border-blue-500/20 hover:border-blue-500/40 font-bold uppercase tracking-wider text-[9px] text-blue-400 hover:text-blue-300 transition-all cursor-pointer active:scale-95 shadow-md shadow-blue-500/5"
            >
              AMR TV (BD) Preset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
