"use client";

import { useEffect, useRef } from "react";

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
      <iframe
        ref={iframeRef}
        src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`}
        title="YouTube video player"
        width="100%"
        height="100%"
        className="absolute inset-0 h-full w-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
