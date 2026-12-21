"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    el: HTMLElement,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: () => void;
        onStateChange?: (ev: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YouTubePlayerControls {
  play: () => void;
  pause: () => void;
  seekToSeconds: (seconds: number, autoPlay: boolean) => void;
  setPlaybackRate: (rate: number) => void;
}

interface YouTubePlayerProps {
  videoId: string;
  onTimeUpdateMs: (ms: number) => void;
  onPlayingChange: (playing: boolean) => void;
  controlsRef: React.MutableRefObject<YouTubePlayerControls | null>;
}

export function YouTubePlayer({
  videoId,
  onTimeUpdateMs,
  onPlayingChange,
  controlsRef,
}: YouTubePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(false);
  }, [videoId]);

  useEffect(() => {
    let mounted = true;

    const initPlayer = () => {
      if (!mounted || !iframeRef.current || !window.YT?.Player) return;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
      }

      const player = new window.YT.Player(iframeRef.current, {
        events: {
          onReady: () => {
            setIsLoaded(true);
            controlsRef.current = {
              play: () => player.playVideo(),
              pause: () => player.pauseVideo(),
              seekToSeconds: (sec, autoPlay) => {
                player.seekTo(sec, true);
                if (autoPlay) player.playVideo();
              },
              setPlaybackRate: (rate) => player.setPlaybackRate(rate),
            };
          },
          onStateChange: (ev) => {
            const playing = ev.data === window.YT?.PlayerState.PLAYING;
            onPlayingChange(playing);
            if (playing) {
              if (intervalRef.current) clearInterval(intervalRef.current);
              intervalRef.current = setInterval(() => {
                onTimeUpdateMs(Math.round(player.getCurrentTime() * 1000));
              }, 50);
            } else if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
          },
        },
      });

      playerRef.current = player;
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(script);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };
    }

    return () => {
      mounted = false;
      controlsRef.current = null;
      if (intervalRef.current) clearInterval(intervalRef.current);
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [videoId, controlsRef, onPlayingChange, onTimeUpdateMs]);

  return (
    <div className="relative w-full aspect-video rounded-none md:rounded-xl overflow-hidden bg-black">
      {!isLoaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/75 pointer-events-none">
          <img
            src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-45 blur-[2px] scale-105"
          />
          <div className="relative z-10 flex items-center gap-2 rounded-full bg-black/70 px-3.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Đang tải video YouTube...</span>
          </div>
        </div>
      )}
      <iframe
        ref={iframeRef}
        src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`}
        title="YouTube video player"
        width="100%"
        height="100%"
        onLoad={() => setIsLoaded(true)}
        className="absolute inset-0 h-full w-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
