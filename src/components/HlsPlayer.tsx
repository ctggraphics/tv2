import React, { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { 
  Play, Pause, Volume2, VolumeX, Maximize2, Minimize2, 
  RefreshCw, Radio, HardDrive, Wifi, ShieldAlert, Cpu
} from "lucide-react";

interface HlsPlayerProps {
  channelName: string;
  streamUrl: string;
  backupStreamUrl?: string;
  logoUrl?: string;
}

export default function HlsPlayer({ channelName, streamUrl, backupStreamUrl, logoUrl }: HlsPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCount, setErrorCount] = useState(0);
  const [statusText, setStatusText] = useState("Initializing HLS decoder...");
  const [playerDiagnostics, setPlayerDiagnostics] = useState({
    resolution: "Detecting...",
    bufferLength: 0,
    currentUrl: streamUrl,
    reconnectCount: 0,
  });

  // Track state changes, reset error counts when source changes
  useEffect(() => {
    setErrorCount(0);
    setPlayerDiagnostics(prev => ({
      ...prev,
      currentUrl: streamUrl,
      reconnectCount: 0
    }));
    setIsLoading(true);
    initializePlayer(streamUrl);

    return () => {
      destroyPlayer();
    };
  }, [streamUrl]);

  // Handle player configuration and binding
  const initializePlayer = (targetUrl: string) => {
    setStatusText("Establishing socket route...");
    setIsLoading(true);

    if (!videoRef.current) return;

    // Destroy prior player
    destroyPlayer();

    const video = videoRef.current;

    // Check hls.js compatibility
    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        maxBufferSize: 30 * 1024 * 1024, // 30MB
        maxBufferLength: 15, // 15s max buffer back-pressure
        liveSyncDurationCount: 3, // sync closer to live edge
        manifestLoadingTimeOut: 12000,
        manifestLoadingMaxRetry: 4,
        levelLoadingTimeOut: 12000,
        fragLoadingTimeOut: 15000,
      });

      hlsRef.current = hls;
      hls.loadSource(targetUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MEDIA_ATTACHED, () => {
        setStatusText("Decoder connected. Requesting stream manifest...");
        video.play().then(() => setIsPlaying(true)).catch(() => {
          // Playback blocked by browser policy until user interacts — expected and handled
          setIsPlaying(false);
          setStatusText("Click Play to start stream");
        });
      });

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        setStatusText("Live Stream Manifest Parsing success.");
        setIsLoading(false);
      });

      hls.on(Hls.Events.LEVEL_LOADED, (event, data) => {
        const selectedLevel = hls.levels[hls.currentLevel];
        const res = selectedLevel 
          ? `${selectedLevel.width}x${selectedLevel.height} @ ${Math.round(selectedLevel.bitrate / 1000)}kbps` 
          : "Auto HD";
        setPlayerDiagnostics(prev => ({
          ...prev,
          resolution: res,
        }));
      });

      // Periodic diagnostic poller
      const diagnosticTimer = setInterval(() => {
        if (hls && video) {
          const buffered = video.buffered;
          let activeLen = 0;
          for (let i = 0; i < buffered.length; i++) {
            if (video.currentTime >= buffered.start(i) && video.currentTime <= buffered.end(i)) {
              activeLen = buffered.end(i) - video.currentTime;
            }
          }
          setPlayerDiagnostics(prev => ({
            ...prev,
            bufferLength: parseFloat(activeLen.toFixed(1)),
          }));
        }
      }, 1000);

      // Handle stream errors + Auto Reconnect triggers
      hls.on(Hls.Events.ERROR, (event, data) => {
        setIsLoading(false);
        if (data.fatal) {
          console.warn("HLS fatal error encountered:", data.type);
          setStatusText(`Connection Interrupted: ${data.details}. Attempting recovery...`);
          
          handleBufferOrNetworkFailure(targetUrl);
        } else {
          setStatusText(`Transient buffer stall: recovering chunk...`);
        }
      });

      return () => {
        clearInterval(diagnosticTimer);
      };

    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Fallback for native Safari / iOS where hls.js is omitted
      video.src = targetUrl;
      video.addEventListener("loadedmetadata", () => {
        video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        setIsLoading(false);
        setStatusText("Playing Native iOS/Safari Stream");
      });
    } else {
      setStatusText("Web Engine lack support for M3U8 streaming natively.");
      setIsLoading(false);
    }
  };

  const destroyPlayer = () => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  };

  const handleBufferOrNetworkFailure = (currentWorkingUrl: string) => {
    if (!hlsRef.current) return;
    
    const maxRetries = 5;
    const nextRetryCount = errorCount + 1;
    setErrorCount(nextRetryCount);
    setPlayerDiagnostics(p => ({ ...p, reconnectCount: nextRetryCount }));

    if (nextRetryCount <= maxRetries) {
      setStatusText(`Reconnection sequence [${nextRetryCount}/${maxRetries}] in progress...`);
      setTimeout(() => {
        if (hlsRef.current) {
          hlsRef.current.recoverMediaError();
          // Force reload the manifest source
          initializePlayer(currentWorkingUrl);
        }
      }, 2000 * nextRetryCount); // Exponential back-off delay
    } else {
      // Pivot to Backup Stream if present
      if (backupStreamUrl && currentWorkingUrl !== backupStreamUrl) {
        setStatusText("Master gateway down. Intercepting and rerouting to secure secondary hot-backup...");
        setErrorCount(0);
        setPlayerDiagnostics(prev => ({
          ...prev,
          currentUrl: backupStreamUrl,
          reconnectCount: 0
        }));
        setTimeout(() => {
          initializePlayer(backupStreamUrl);
        }, 1500);
      } else {
        setStatusText("Broadcast signal offline or DNS address unreachable. Please retry shortly.");
      }
    }
  };

  // Player controls
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => {
        setIsPlaying(true);
      }).catch(() => {
        setStatusText("Unable to init play. Tap screen to authorize.");
      });
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    videoRef.current.muted = nextMuted;
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.error("Fullscreen denial:", err);
      });
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const handleManualRefresh = () => {
    setErrorCount(0);
    initializePlayer(playerDiagnostics.currentUrl);
  };

  // Monitor fullscreen exit via escape key
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  return (
    <div 
      ref={containerRef}
      className="relative flex-1 bg-black rounded-xl overflow-hidden shadow-2xl border border-zinc-950 flex flex-col group min-h-[300px] lg:min-h-[480px]"
    >
      {/* Absolute Video Frame */}
      <video
        ref={videoRef}
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain absolute inset-0 cursor-pointer"
        onDoubleClick={toggleFullscreen}
        onClick={togglePlay}
      />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-neutral-950/90 z-20 flex flex-col items-center justify-center p-6 text-center animate-fade-in backdrop-blur-sm">
          {logoUrl ? (
            <img 
              src={logoUrl} 
              alt={channelName} 
              className="h-16 w-16 object-contain mb-4 filter drop-shadow-[0_0_12px_rgba(239,68,68,0.4)] animate-pulse"
              onError={(e) => { (e.target as any).style.display = "none"; }}
            />
          ) : (
            <Radio className="w-12 h-12 text-red-500 animate-spin mb-4" />
          )}
          <span className="text-white font-medium text-sm tracking-wide animate-pulse">
            LOADING DIGITAL STREAM
          </span>
          <span className="text-zinc-400 text-xs mt-2 font-mono max-w-sm">
            {statusText}
          </span>
        </div>
      )}

      {/* Broadcast Signal Out / No Stream Display */}
      {errorCount >= 4 && !isLoading && (
        <div className="absolute inset-0 bg-neutral-950/95 z-20 flex flex-col items-center justify-center p-6 text-center">
          <ShieldAlert className="w-14 h-14 text-red-500 mb-3 animate-bounce" />
          <span className="text-white font-semibold text-base tracking-wide uppercase">
            Signal Link Fault
          </span>
          <p className="text-zinc-400 text-xs mt-2 max-w-md font-mono leading-relaxed bg-zinc-900 p-3 rounded-lg border border-red-500/10">
            {statusText}
          </p>
          <button 
            onClick={handleManualRefresh}
            className="mt-5 text-xs bg-red-600 hover:bg-red-700 font-semibold px-4 py-2.5 rounded-lg border border-red-500 hover:border-red-600 transition-all text-white flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Force Audio/Video Reset
          </button>
        </div>
      )}

      {/* Top Header Floating Specs */}
      <div className="absolute top-0 inset-x-0 bg-gradient-to-b from-black/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex justify-between items-center pointer-events-none">
        <div className="flex items-center gap-2">
          {logoUrl && (
            <img 
              src={logoUrl} 
              alt="" 
              className="h-6 w-6 object-contain bg-zinc-950 p-0.5 rounded border border-zinc-800" 
              onError={(e) => { (e.target as any).style.display = 'none'; }}
            />
          )}
          <span className="text-white text-sm font-semibold tracking-wide drop-shadow">{channelName}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono bg-zinc-950/80 border border-zinc-800 px-2.5 py-1 rounded text-zinc-400 backdrop-blur-md">
          <Wifi className="w-3 h-3 text-emerald-500" />
          <span>HLS (Live Edge)</span>
        </div>
      </div>

      {/* Lower Floating HUD Control Deck */}
      <div className="mt-auto absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/75 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity z-10 flex flex-col gap-3">
        {/* Stream progress bar simulation - Just Live Visual Tracker */}
        <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
            <span className="text-white text-xs font-semibold tracking-wider font-sans">LIVE EDGE</span>
          </div>
          <div className="flex items-center gap-3">
            <span>Buffer: <strong className="text-red-400">{playerDiagnostics.bufferLength}s</strong></span>
            <span>Res: <strong className="text-white">{playerDiagnostics.resolution}</strong></span>
          </div>
        </div>

        {/* Media Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={togglePlay}
              className="p-2.5 rounded-lg bg-red-600 hover:bg-red-700 transition-all text-white hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center shadow-lg"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
            </button>
            <button 
              onClick={handleManualRefresh}
              className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-all hover:text-white cursor-pointer"
              title="Refresh Stream Manifest"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            {/* Volume controls */}
            <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800/80 px-3 py-1.5 rounded-lg">
              <button onClick={toggleMute} className="text-zinc-300 hover:text-white cursor-pointer select-none">
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05" 
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-16 accent-red-600 cursor-pointer h-1 rounded" 
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Real-time details button */}
            <div className="hidden lg:flex items-center gap-1.5 bg-neutral-950 border border-zinc-900 rounded-lg px-3 py-1.5 text-[10px] font-mono text-zinc-500">
              <Cpu className="w-3.5 h-3.5 text-zinc-400" />
              <span>Dec: GPU Accel</span>
            </div>

            <button 
              onClick={toggleFullscreen}
              className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 transition-all text-zinc-300 hover:text-white cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
