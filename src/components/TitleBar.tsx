import React, { useEffect, useState } from "react";
import { Tv, Minus, Square, X, Shield, RefreshCw, Cpu } from "lucide-react";

interface TitleBarProps {
  currentUser?: { username: string; expiresAt?: string };
  onSignOut: () => void;
  deviceId: string;
  isMockApi: boolean;
}

export default function TitleBar({ currentUser, onSignOut, deviceId, isMockApi }: TitleBarProps) {
  const [isElectron, setIsElectron] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [currentTime, setCurrentTime] = useState("");

  useEffect(() => {
    // Check if running in a real Electron environment
    if ((window as any).electronAPI) {
      setIsElectron(true);
      const unsubscribe = (window as any).electronAPI.onMaximizedChanged((maximized: boolean) => {
        setIsMaximized(maximized);
      });
      return unsubscribe;
    }
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleMinimize = () => {
    if (isElectron) {
      (window as any).electronAPI.minimize();
    } else {
      alert("Minimize action simulated for Web Workspace.");
    }
  };

  const handleMaximize = () => {
    if (isElectron) {
      (window as any).electronAPI.maximize();
    } else {
      setIsMaximized(!isMaximized);
    }
  };

  const handleClose = () => {
    if (isElectron) {
      (window as any).electronAPI.close();
    } else {
      if (confirm("Close Electron app overlay?")) {
        window.close();
      }
    }
  };

  return (
    <div 
      className="h-11 bg-[#161618] border-b border-white/5 select-none flex items-center justify-between px-4 relative text-slate-300 font-sans tracking-wide shrink-0"
      style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
    >
      {/* Brand & Left Info */}
      <div className="flex items-center gap-2.5" style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
        <div className="bg-blue-600 p-1.5 rounded-lg flex items-center justify-center animate-pulse shadow-md shadow-blue-600/10">
          <Tv className="w-4 h-4 text-white" />
        </div>
        <span className="font-semibold text-xs text-white tracking-wider uppercase font-display">Live TV Player</span>
        <div className="hidden sm:flex items-center gap-1.5 bg-[#0c0c0e] border border-white/5 px-2.5 py-0.5 rounded-lg text-[10px] text-slate-400 font-mono">
          <Cpu className="w-3 h-3 text-blue-400" />
          <span>Device ID: {deviceId.substring(0, 12)}...</span>
        </div>
        {isMockApi ? (
          <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-500 leading-none">
            Simulated Endpoints
          </span>
        ) : (
          <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 leading-none">
            Secure Gateway Active
          </span>
        )}
      </div>

      {/* Floating Clock / Center Title */}
      <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none hidden md:block">
        <span className="font-mono text-xs text-white/90 font-medium tracking-widest">{currentTime}</span>
      </div>

      {/* Right Controls & Session Actions */}
      <div className="flex items-center gap-3" style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}>
        {currentUser && (
          <div className="flex items-center gap-2.5">
            <div className="flex flex-col items-end hidden lg:block leading-none">
              <span className="text-xs font-semibold text-white truncate max-w-32">{currentUser.username}</span>
              <span className="text-[9px] text-blue-400 font-mono tracking-wider mt-0.5 block uppercase">Licensed User</span>
            </div>
            <button 
              onClick={onSignOut}
              className="text-[11px] bg-[#0c0c0e] hover:bg-blue-600 transition-all text-slate-300 hover:text-white px-3 py-1.5 rounded-xl border border-white/5 hover:border-blue-500 shadow-md flex items-center gap-1 active:scale-95 cursor-pointer font-semibold uppercase tracking-wider"
            >
              Sign Out
            </button>
          </div>
        )}

        {/* Windows OS native chrome representation */}
        <div className="flex items-center border-l border-white/5 pl-3 h-5 gap-1">
          <button 
            onClick={handleMinimize}
            aria-label="Minimize Window"
            className="p-1 cursor-pointer rounded hover:bg-[#0c0c0e] hover:text-white text-slate-500 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button 
            onClick={handleMaximize}
            aria-label="Maximize Window"
            className="p-1 cursor-pointer rounded hover:bg-[#0c0c0e] hover:text-white text-slate-500 transition-colors"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <button 
            onClick={handleClose}
            aria-label="Close Window"
            className="p-1 cursor-pointer rounded hover:bg-red-600 hover:text-white text-slate-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
