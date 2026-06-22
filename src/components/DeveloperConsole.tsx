import React, { useState } from "react";
import { AppSettings } from "../types";
import { LayoutGrid, Settings, Key, Globe, Wifi, Monitor, CheckCircle, Database } from "lucide-react";

interface DeveloperConsoleProps {
  settings: AppSettings;
  onChangeSettings: (nextSettings: AppSettings) => void;
  token?: string;
  onClose: () => void;
}

export default function DeveloperConsole({ settings, onChangeSettings, token, onClose }: DeveloperConsoleProps) {
  const [baseUrlInput, setBaseUrlInput] = useState(settings.apiBaseUrl);

  const handleToggleMock = () => {
    onChangeSettings({
      ...settings,
      useMockApi: !settings.useMockApi,
    });
  };

  const handleSaveBaseUrl = () => {
    onChangeSettings({
      ...settings,
      apiBaseUrl: baseUrlInput,
    });
    alert(`Custom Live TV API Gateway bound: ${baseUrlInput}`);
  };

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-[#161618] border-l border-white/5 shadow-2xl z-50 p-6 flex flex-col justify-between font-sans text-slate-300">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-blue-500 animate-spin" />
            <span className="font-bold text-xs uppercase tracking-widest text-white font-display">Live TV Engine</span>
          </div>
          <button 
            onClick={onClose}
            className="text-[11px] text-slate-400 hover:text-white bg-[#0c0c0e] hover:bg-zinc-800 px-3 py-1.5 rounded-xl border border-white/5 cursor-pointer leading-none font-semibold transition-all"
          >
            Hide
          </button>
        </div>

        {/* Api Toggle Group */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Gateway Selector</label>
            <div className="bg-[#0c0c0e] p-1.5 rounded-2xl border border-white/5 flex items-center">
              <button
                onClick={handleToggleMock}
                className={`flex-1 text-center py-2 text-[11px] font-bold rounded-xl transition-all cursor-pointer uppercase tracking-wider ${
                  settings.useMockApi
                    ? "bg-blue-600 text-white shadow-md font-bold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Simulated Demo
              </button>
              <button
                onClick={handleToggleMock}
                className={`flex-1 text-center py-2 text-[11px] font-bold rounded-xl transition-all cursor-pointer uppercase tracking-wider ${
                  !settings.useMockApi
                    ? "bg-blue-600 text-white shadow-md font-bold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Production API
              </button>
            </div>
          </div>

          {/* If custom backend is active */}
          {!settings.useMockApi && (
            <div className="flex flex-col gap-3 p-4 bg-[#0c0c0e]/60 rounded-2xl border border-white/5 animate-slide-in">
              <div className="flex items-center gap-2 text-slate-200 font-semibold text-xs">
                <Globe className="w-4 h-4 text-blue-500" />
                <span>REST API Server Base</span>
              </div>
              <p className="text-[10px] text-slate-400 font-light leading-relaxed">
                Provide your custom TV server credentials base endpoint (Login, Channels lists, Streams, etc.).
              </p>
              <div className="flex gap-2">
                <input 
                  type="text"
                  value={baseUrlInput}
                  onChange={(e) => setBaseUrlInput(e.target.value)}
                  className="flex-1 bg-black border border-white/5 text-xs rounded-xl p-2.5 focus:border-blue-500 text-slate-200 focus:outline-none"
                  placeholder="https://api.yourprovider.com/api"
                />
                <button 
                  onClick={handleSaveBaseUrl}
                  className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 px-3.5 rounded-xl text-white cursor-pointer transition-all active:scale-95"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Diagnostic specs */}
        <div className="flex flex-col gap-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Device Hardware</label>
          <div className="bg-[#0c0c0e] rounded-2xl p-4 border border-white/5 flex flex-col gap-3.5 text-xs font-mono">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <span className="text-slate-500 text-[10px] uppercase">FINGERPRINT HWID</span>
              <span className="text-slate-300 font-bold">{settings.deviceId.substring(0, 15)}...</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <span className="text-slate-500 text-[10px] uppercase font-bold">STATE REFRESH</span>
              <span className="text-emerald-400 text-[10px] flex items-center gap-1">
                <Wifi className="w-3.5 h-3.5" /> SECURE BIND
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-slate-500 text-[10px] uppercase">JWT AUTH KEY</span>
              <p className="text-[10px] text-slate-400 break-all leading-normal bg-black border border-white/5 p-2.5 rounded-xl select-all selection:bg-blue-600/30">
                {token ? `${token.substring(0, 48)}...` : "UNAUTHORIZED_GUEST_MODE"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-white/5 pt-4">
        <span className="text-[10px] text-slate-500 text-center font-semibold font-mono">ELECTRON BUILD STAGE</span>
        <div className="bg-[#0c0c0e]/40 p-4 rounded-2xl border border-white/5 flex flex-col gap-1 text-[10px] text-slate-400 leading-normal">
          <p className="text-slate-300 font-semibold mb-1">Local Windows packaging:</p>
          <p>1. Export files from Settings menu</p>
          <code className="bg-black text-blue-400 p-1.5 rounded-lg font-mono mt-1 block text-center border border-white/5">npm i electron-builder -D</code>
          <code className="bg-black text-blue-300 p-1.5 rounded-lg font-mono mt-1.5 block text-center border border-white/5">npm run electron:build</code>
        </div>
      </div>
    </div>
  );
}
