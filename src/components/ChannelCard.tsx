import React from "react";
import { Channel } from "../types";
import { Play, Heart, Flame, Radio } from "lucide-react";

interface ChannelCardProps {
  channel: Channel;
  isActive: boolean;
  isFavorite: boolean;
  isRecent: boolean;
  onSelect: (channel: Channel) => void;
  onToggleFavorite: (channelId: string, e: React.MouseEvent) => void;
  key?: React.Key;
}

export default function ChannelCard({
  channel,
  isActive,
  isFavorite,
  isRecent,
  onSelect,
  onToggleFavorite,
}: ChannelCardProps) {
  return (
    <div
      onClick={() => onSelect(channel)}
      className={`relative group rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 pointer-events-auto cursor-pointer border select-none ${
        isActive
          ? "bg-blue-950/15 border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)] ring-1 ring-blue-500/20"
          : "bg-[#0c0c0e] hover:bg-[#121214] border-white/5 hover:border-slate-700/55 hover:translate-y-[-2px] shadow-sm"
      }`}
    >
      {/* Header Info */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 overflow-hidden">
          {/* Logo container */}
          <div className="w-12 h-12 rounded-xl bg-black border border-white/5 p-1.5 flex items-center justify-center shrink-0 overflow-hidden relative shadow-inner">
            {channel.logoUrl ? (
              <img
                src={channel.logoUrl}
                alt={channel.name}
                className="max-w-full max-h-full object-contain filter drop-shadow opacity-90 group-hover:opacity-100 transition-opacity"
                onError={(e) => {
                  (e.target as any).style.display = "none";
                }}
              />
            ) : (
              <Radio className="w-5 h-5 text-blue-500" />
            )}
            {/* Active Indicator on Logo */}
            {isActive && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-blue-500 border border-black rounded-full animate-ping"></span>
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <span className="font-semibold text-xs text-white truncate tracking-wide pr-3">
              {channel.name}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-blue-500/90 mt-0.5">
              {channel.category}
            </span>
          </div>
        </div>

        {/* Favorite & State Badges */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isRecent && (
            <span className="text-[9px] font-mono text-slate-400 bg-[#161618] border border-white/5 px-1.5 py-0.5 rounded-lg leading-none flex items-center gap-1">
              <Flame className="w-2.5 h-2.5 text-orange-400" />
              Rec
            </span>
          )}
          <button
            onClick={(e) => onToggleFavorite(channel.id, e)}
            className={`p-1.5 rounded-xl border transition-all cursor-pointer hover:scale-105 active:scale-95 ${
              isFavorite
                ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                : "bg-black border-white/5 hover:border-slate-700 text-slate-500 hover:text-slate-300"
            }`}
            title={isFavorite ? "Remove from Favorites" : "Add to Favorites"}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? "fill-blue-500 text-blue-500" : ""}`} />
          </button>
        </div>
      </div>

      {/* EPG Scheduler Section */}
      <div className="mt-4 border-t border-white/5 pt-3 flex flex-col gap-0.5 min-w-0">
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
          <span>NOW PLAYING</span>
          <span className="text-[9px] text-blue-400/95 font-semibold uppercase animate-pulse">Live Feed</span>
        </div>
        <span className="text-xs font-medium text-slate-200 truncate mt-1 leading-normal tracking-wide">
          {channel.epgTitle}
        </span>
        <p className="text-[11px] text-slate-400 leading-normal line-clamp-2 mt-0.5 font-light">
          {channel.epgDescription}
        </p>
      </div>

      {/* Play Action Trigger Deck on hover */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 rounded-2xl transition-all duration-300 flex items-center justify-center pointer-events-none">
        <div className="w-10 h-10 rounded-full bg-blue-600 border border-blue-500 text-white flex items-center justify-center transform scale-75 group-hover:scale-100 transition-transform shadow-lg shadow-blue-600/20">
          <Play className="w-4 h-4 fill-white translate-x-0.5" />
        </div>
      </div>
    </div>
  );
}
