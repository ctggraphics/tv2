import React, { useEffect, useState, useMemo } from "react";
import TitleBar from "./components/TitleBar";
import HlsPlayer from "./components/HlsPlayer";
import ChannelCard from "./components/ChannelCard";
import LoginForm from "./components/LoginForm";
import DeveloperConsole from "./components/DeveloperConsole";
import { Channel, AppSettings, User } from "./types";
import { 
  Heart, Flame, Search, Layers, RefreshCw, AlertTriangle, 
  Settings, LogOut, ChevronRight, HelpCircle, Shield, Wifi, 
  HelpCircle as QuestionIcon, Plus, Video
} from "lucide-react";

export default function App() {
  // 1. Core authentication & system settings state
  const [token, setToken] = useState<string | undefined>(() => {
    return localStorage.getItem("jwt_live_tv_token") || undefined;
  });
  
  const [currentUser, setCurrentUser] = useState<User | undefined>(() => {
    const savedUser = localStorage.getItem("jwt_live_tv_user");
    return savedUser ? JSON.parse(savedUser) : undefined;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    // Check local storage or generate safe defaults
    const localSettings = localStorage.getItem("live_tv_app_settings");
    if (localSettings) {
      const parsed = JSON.parse(localSettings);
      if (!parsed.apiBaseUrl || parsed.apiBaseUrl.includes("amrtv.beeonlinebd.com")) {
        parsed.useMockApi = false;
        parsed.apiBaseUrl = "https://digital.amrnetbd.com/api/v1/";
      }
      return parsed;
    }
    
    // Generate simulated HWID bound specifically matching standard Windows configuration values
    const generatedHwid = `WIN-HWID-X86-CLIENT-${Math.floor(200000 + Math.random() * 799999)}-SYS`;
    return {
      useMockApi: false,
      apiBaseUrl: "https://digital.amrnetbd.com/api/v1/",
      deviceId: generatedHwid,
      rememberMe: true,
    };
  });

  // Verify and fetch HWID asynchronously if running in a real Electron wrapper
  useEffect(() => {
    if ((window as any).electronAPI) {
      (window as any).electronAPI.getHardwareId().then((hwid: string) => {
        setSettings(prev => ({ ...prev, deviceId: hwid }));
      }).catch((err: any) => {
        console.warn("Unable to fetch hardware bound HWID from electron bridge:", err);
      });
    }
  }, []);

  // Save settings whenever they change
  useEffect(() => {
    localStorage.setItem("live_tv_app_settings", JSON.stringify(settings));
  }, [settings]);

  // 2. Main television channels and interactive UI state
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [channelsError, setChannelsError] = useState("");

  // Favorites stored as List of IDs
  const [favorites, setFavorites] = useState<string[]>(() => {
    const savedFavs = localStorage.getItem("live_tv_favorites");
    return savedFavs ? JSON.parse(savedFavs) : [];
  });

  // Recently played channels stored as Stack of IDs
  const [recentChannels, setRecentChannels] = useState<string[]>(() => {
    const savedRecents = localStorage.getItem("live_tv_recents");
    return savedRecents ? JSON.parse(savedRecents) : [];
  });

  // Persistent browser stores
  useEffect(() => {
    localStorage.setItem("live_tv_favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("live_tv_recents", JSON.stringify(recentChannels));
  }, [recentChannels]);

  // Handle Token Authentications and validate Windows device seat allocation
  useEffect(() => {
    if (!token) return;

    const validateSeatAndLoad = async () => {
      setChannelsLoading(true);
      setChannelsError("");

      try {
        const headers = {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "x-use-mock-api": settings.useMockApi ? "true" : "false",
          "x-api-base-url": settings.apiBaseUrl,
          "x-auth-token": token || "",
        };

        // Validate Device Handshake route through local server with proxy headers
        const deviceResponse = await fetch("/api/auth/validate-device", {
          method: "POST",
          headers,
          body: JSON.stringify({
            deviceId: settings.deviceId,
            token,
          }),
        });

        if (!deviceResponse.ok) {
          throw new Error("Device Hardware seating validation failed on remote licensing server.");
        }

        // Fetch Channels List through local server with proxy headers
        const channelResponse = await fetch("/api/channels", {
          headers
        });

        if (!channelResponse.ok) {
          throw new Error("Unable to fetch channels. Unrecognized token session.");
        }

        const channelData = await channelResponse.json();
        setChannels(channelData.channels || []);

        // Retrieve last played channel to satisfy "Remember last channel" requirement
        if (channelData.channels && channelData.channels.length > 0) {
          const lastId = settings.lastChannelId;
          const foundChannel = channelData.channels.find((c: Channel) => c.id === lastId);
          if (foundChannel) {
            setActiveChannel(foundChannel);
          } else {
            // Default select the first channel in the listing
            setActiveChannel(channelData.channels[0]);
          }
        }
      } catch (err: any) {
        console.error(err);
        setChannelsError(err.message || "Failed connecting to authorized servers.");
      } finally {
        setChannelsLoading(false);
      }
    };

    validateSeatAndLoad();
  }, [token, settings.useMockApi, settings.apiBaseUrl, settings.deviceId]);

  // Auth Success callbacks
  const handleLoginSuccess = (newToken: string, user: User, boundDeviceId: string) => {
    setToken(newToken);
    setCurrentUser(user);
    setSettings(prev => ({ ...prev, deviceId: boundDeviceId }));

    if (settings.rememberMe) {
      localStorage.setItem("jwt_live_tv_token", newToken);
      localStorage.setItem("jwt_live_tv_user", JSON.stringify(user));
    }
  };

  const handleSignOut = () => {
    setToken(undefined);
    setCurrentUser(undefined);
    setActiveChannel(null);
    localStorage.removeItem("jwt_live_tv_token");
    localStorage.removeItem("jwt_live_tv_user");
  };

  // Channel Action Triggers
  const handleSelectChannel = (channel: Channel) => {
    setActiveChannel(channel);

    // Save playing preference
    setSettings(prev => ({
      ...prev,
      lastChannelId: channel.id
    }));

    // Handle stack operations for Recent Plays
    setRecentChannels(prev => {
      // De-duplicate: filter out previous position
      const filtered = prev.filter(id => id !== channel.id);
      // Place new channel on top of array, slice max 5
      return [channel.id, ...filtered].slice(0, 5);
    });
  };

  const handleToggleFavorite = (channelId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid choosing the channel card
    setFavorites(prev => {
      if (prev.includes(channelId)) {
        return prev.filter(id => id !== channelId);
      } else {
        return [...prev, channelId];
      }
    });
  };

  // Compute live Category options dynamically
  const categoriesList = useMemo(() => {
    const rawCategories = channels.map(c => c.category);
    // Unique list
    const uniques = Array.from(new Set(rawCategories));
    return ["All", "Favorites", "Recents", ...uniques];
  }, [channels]);

  // Filter channels based on categories + search constraints
  const filteredChannels = useMemo(() => {
    return channels.filter(channel => {
      // 1. Category check
      if (activeCategory === "Favorites") {
        if (!favorites.includes(channel.id)) return false;
      } else if (activeCategory === "Recents") {
        if (!recentChannels.includes(channel.id)) return false;
      } else if (activeCategory !== "All") {
        if (channel.category !== activeCategory) return false;
      }

      // 2. Query check
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesName = channel.name.toLowerCase().includes(query);
        const matchesCategory = channel.category.toLowerCase().includes(query);
        const matchesEpg = channel.epgTitle.toLowerCase().includes(query);
        return matchesName || matchesCategory || matchesEpg;
      }

      return true;
    });
  }, [channels, activeCategory, favorites, recentChannels, searchQuery]);

  return (
    <div className="flex flex-col h-screen bg-[#0c0c0e] text-slate-100 overflow-hidden font-sans">
      {/* 1. Global Frameless Windows TitleBar */}
      <TitleBar 
        currentUser={currentUser} 
        onSignOut={handleSignOut} 
        deviceId={settings.deviceId} 
        isMockApi={settings.useMockApi} 
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* If Not Logged In, present Authenticator Screen */}
        {!token ? (
          <div className="flex-1 flex flex-col relative justify-center bg-[#0c0c0e]">
            {/* Ambient Blue Glow background of Bento design */}
            <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-blue-600/5 rounded-full blur-[120px] pointer-events-none"></div>
            
            <LoginForm 
              onLoginSuccess={handleLoginSuccess} 
              deviceId={settings.deviceId} 
              isMockApi={settings.useMockApi} 
              apiBaseUrl={settings.apiBaseUrl}
              onSelectPreset={(isMock, baseUrl) => {
                setSettings(prev => ({
                  ...prev,
                  useMockApi: isMock,
                  apiBaseUrl: baseUrl || prev.apiBaseUrl,
                }));
              }}
            />

            {/* Quick guide card */}
            <div className="max-w-md mx-auto mb-16 text-center text-slate-400 text-[11px] font-light leading-relaxed bg-[#161618] py-4 px-6 rounded-2xl border border-white/5 shadow-lg">
              <span className="font-semibold text-white uppercase tracking-wider block mb-1">Interactive TV Shell</span>
              To play streams and test custom integrations instantly, use the <strong className="text-blue-400">Express Auto-Fill</strong> button. Tweak network credentials at any time by toggling the Engine Panel on the right!
            </div>
            
            <button 
              onClick={() => setIsConsoleOpen(true)}
              className="absolute bottom-6 right-6 flex items-center gap-1.5 bg-[#161618] hover:bg-[#1a1a1c] p-2.5 rounded-xl border border-white/5 text-xs text-slate-400 hover:text-white transition-all cursor-pointer shadow-lg active:scale-95"
            >
              <Settings className="w-4 h-4 text-blue-500 animate-spin" />
              <span>Debug Console</span>
            </button>
          </div>
        ) : (
          /* Active Player Dashboard with Bento Theme */
          <div className="flex-1 overflow-y-auto bg-[#0c0c0e] p-6">
            <div className="max-w-[1400px] mx-auto flex flex-col gap-6">
              
              {/* Header block */}
              <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-5 shrink-0">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-white font-display">
                    Live Stream <span className="text-blue-500">Dashboard</span>
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">Windows Live TV Network &middot; Real-time HLS Node</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider font-mono">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    License Verified
                  </div>
                </div>
              </header>

              {/* Bento Grid Layout */}
              <div className="grid grid-cols-12 gap-6 pb-12">
                
                {/* 1. Large Player Card (Bento Large / Col-span-12 on Mobile, 8 on Desktop) */}
                <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
                  {activeChannel ? (
                    <div className="flex flex-col gap-6">
                      <div className="bg-black rounded-3xl overflow-hidden border border-white/5 shadow-2xl relative">
                        <HlsPlayer
                          channelName={activeChannel.name}
                          streamUrl={activeChannel.streamUrl}
                          backupStreamUrl={activeChannel.backupStreamUrl}
                          logoUrl={activeChannel.logoUrl}
                        />
                      </div>

                      {/* Active Program Details (Bento Card style) */}
                      <div className="bg-[#161618] border border-white/5 rounded-3xl p-6 relative overflow-hidden shadow-xl">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500"></div>
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                          <div className="flex flex-col gap-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="bg-blue-600 text-white font-mono text-[9px] px-2 py-0.5 rounded-md uppercase font-bold animate-pulse tracking-wider">
                                ON BROADCAST
                              </span>
                              <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                                {activeChannel.category}
                              </span>
                            </div>
                            <h2 className="text-xl font-bold text-white tracking-tight mt-2 font-display">
                              {activeChannel.epgTitle}
                            </h2>
                            <p className="text-sm text-slate-300 font-light leading-relaxed max-w-2xl mt-1">
                              {activeChannel.epgDescription}
                            </p>
                          </div>
                          
                          <div className="flex flex-col items-start md:items-end gap-1 font-mono text-xs text-slate-500 shrink-0 self-stretch justify-center md:border-l md:border-white/5 md:pl-6 min-w-32">
                            <span className="text-slate-400">FPS: <strong className="text-white">60.0</strong></span>
                            <span>BITRATE: <strong className="text-white">AUTO HD</strong></span>
                            <span className="text-blue-400 font-semibold uppercase tracking-wider mt-2 flex items-center gap-1.5 text-[10px]">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping"></span>
                              Active Seat
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#161618] rounded-3xl border border-white/5 p-12 text-center flex flex-col items-center justify-center min-h-[400px]">
                      <Video className="w-12 h-12 text-slate-700 animate-pulse mb-3" />
                      <p className="text-sm font-semibold text-slate-300 uppercase tracking-widest font-display">Awaiting Broadcast Link</p>
                      <p className="text-xs text-slate-500 mt-1">Select a network stream from the directory to start low-latency rendering.</p>
                    </div>
                  )}
                </div>

                {/* 2. Channel list (Bento Tall / Col-span-12 on Mobile, 4 on Desktop) */}
                <div className="col-span-12 lg:col-span-4 bg-[#161618] rounded-3xl border border-white/5 p-5 flex flex-col h-[600px] shadow-xl">
                  {/* Selector Title */}
                  <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
                    <h3 className="font-bold uppercase tracking-widest text-[11px] text-slate-400 font-display">Channel Directory</h3>
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded font-mono font-bold uppercase">{filteredChannels.length} Streams</span>
                  </div>

                  {/* Channel Search box */}
                  <div className="relative mb-3.5 col-span-12">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter directory..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#0c0c0e]/80 border border-white/5 focus:border-blue-500 text-xs text-slate-200 placeholder-slate-600 rounded-xl py-2 pl-9 pr-4 transition-all focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                    />
                  </div>

                  {/* Categories Horiz tab scrolling set */}
                  <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3 scrollbar-thin scrollbar-thumb-zinc-850 scrollbar-track-transparent shrink-0">
                    {categoriesList.map(cat => {
                      const isSelected = activeCategory === cat;
                      let displayIcon = null;
                      if (cat === "Favorites") displayIcon = <Heart className="w-3 h-3 text-blue-400 fill-blue-400 animate-pulse" />;
                      if (cat === "Recents") displayIcon = <Flame className="w-3 h-3 text-amber-500 fill-amber-500 animate-pulse" />;

                      return (
                        <button
                          key={cat}
                          onClick={() => setActiveCategory(cat)}
                          className={`text-[10px] tracking-wider uppercase font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shrink-0 transition-all cursor-pointer border ${
                            isSelected
                              ? "bg-blue-600/15 border-blue-500/30 text-blue-400 font-semibold"
                              : "bg-[#0c0c0e] hover:bg-[#18181b] text-slate-500 hover:text-slate-300 border-transparent"
                          }`}
                        >
                          {displayIcon}
                          <span>{cat}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Scrolling listings context */}
                  <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1 scrollbar-thin">
                    {channelsLoading ? (
                      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center p-4">
                        <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />
                        <span className="text-slate-500 text-xs font-mono">Loading data feeds...</span>
                      </div>
                    ) : channelsError ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                        <AlertTriangle className="w-8 h-8 text-amber-500 mb-2" />
                        <span className="text-slate-300 text-xs font-semibold">Decrypting Handshake Error</span>
                        <p className="text-[10px] text-zinc-500 font-mono mt-1 pr-2">{channelsError}</p>
                      </div>
                    ) : filteredChannels.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-slate-500">
                        <Video className="w-8 h-8 text-slate-800 mb-2" />
                        <span className="text-xs font-medium">Clear directory filters</span>
                      </div>
                    ) : (
                      filteredChannels.map(chan => (
                        <ChannelCard
                          key={chan.id}
                          channel={chan}
                          isActive={activeChannel?.id === chan.id}
                          isFavorite={favorites.includes(chan.id)}
                          isRecent={recentChannels.includes(chan.id)}
                          onSelect={handleSelectChannel}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      ))
                    )}
                  </div>
                </div>

                {/* 3. Recently Watched Grid Section (Bento Medium / Col-span-6 on Desktop) */}
                <div className="col-span-12 md:col-span-6 bg-[#161618] rounded-3xl border border-white/5 p-6 flex flex-col justify-between shadow-xl min-h-[220px]">
                  <div>
                    <div className="flex items-center justify-between mb-3.5 border-b border-white/5 pb-2">
                      <h3 className="font-bold uppercase tracking-widest text-[11px] text-slate-400 font-display">Recently Watched Nodes</h3>
                      <span className="text-[10px] text-slate-500 font-mono">Memory buffer stack &middot; up to 5</span>
                    </div>
                    {recentChannels.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {recentChannels.map(id => {
                          const chan = channels.find(c => c.id === id);
                          if (!chan) return null;
                          return (
                            <div
                              key={chan.id}
                              onClick={() => handleSelectChannel(chan)}
                              className={`p-3 rounded-2xl bg-[#0c0c0e] border border-white/5 hover:border-blue-500/30 hover:bg-[#121214] transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden group select-none ${
                                activeChannel?.id === chan.id ? "ring-1 ring-blue-500/40 bg-blue-950/10 border-blue-500/20" : ""
                              }`}
                            >
                              <div className="flex items-center gap-2 overflow-hidden">
                                <div className="w-7 h-7 bg-black rounded p-0.5 shrink-0 flex items-center justify-center">
                                  {chan.logoUrl ? (
                                    <img src={chan.logoUrl} alt="" className="max-w-full max-h-full object-contain" onError={e => (e.target as any).style.display = 'none'} />
                                  ) : (
                                    <Video className="w-3.5 h-3.5 text-blue-500" />
                                  )}
                                </div>
                                <span className="text-[11px] font-semibold text-white truncate shrink">{chan.name}</span>
                              </div>
                              <span className="text-[8px] uppercase tracking-wider font-bold text-blue-400 mt-2 block">{chan.category}</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic mt-2 font-light">No recently played visual feeds loaded yet.</p>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center text-[11px] text-slate-400 font-mono">
                    <span className="flex items-center gap-1.5"><Wifi className="w-3.5 h-3.5 text-blue-400" /> Hot streams binding active</span>
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse"></div>
                  </div>
                </div>

                {/* 4. Stats / User Device Signature Card (Bento Small / Col-span-6 on Desktop) */}
                <div className="col-span-12 md:col-span-6 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-3xl p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden text-white group min-h-[220px]">
                  {/* Glowing orbital design detailing in background */}
                  <div className="absolute -right-12 -bottom-12 w-44 h-44 bg-white/5 rounded-full blur-2xl group-hover:scale-110 transition-transform"></div>
                  
                  <div>
                    <p className="text-blue-100 text-[10px] font-bold uppercase tracking-widest font-mono">Licence Binding State</p>
                    <h3 className="text-xl font-bold tracking-tight text-white mt-1 border-b border-white/10 pb-3 font-display">
                      {settings.deviceId.substring(0, 24)}
                    </h3>
                    <p className="text-blue-100/70 text-[11px] leading-relaxed mt-2.5 font-light">
                      Machine bounds cryptographically verified. Continuous socket active. Single Seat license token.
                    </p>
                  </div>

                  <div className="flex items-end justify-between mt-6 border-t border-white/10 pt-4">
                    <div>
                      <p className="text-[9px] text-blue-200 uppercase tracking-wider font-bold font-mono">Authenticated Holder</p>
                      <p className="text-sm font-semibold text-white truncate">{currentUser?.username || "VIP Client Member"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] text-blue-200 uppercase tracking-wider font-bold font-mono">Active Streams rate</p>
                      <p className="text-sm font-mono font-bold text-white">84.2 MB/s (Low Latency)</p>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* 3. Sliding Config Dashboard Sidebar */}
        {isConsoleOpen && (
          <div className="absolute inset-0 bg-black/60 z-40 backdrop-blur-sm transition-opacity">
            <DeveloperConsole
              settings={settings}
              onChangeSettings={setSettings}
              token={token}
              onClose={() => setIsConsoleOpen(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
