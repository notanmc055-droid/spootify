import { useRef } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { ChevronDown, Music, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useLibrary, formatTime } from "@/lib/audio-store";
import { usePlayer } from "@/lib/player-store";
import { seekTo } from "@/components/audio-engine";

export const Route = createFileRoute("/player")({
  component: PlayerPage,
});

function PlayerPage() {
  const router = useRouter();
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const setIsPlaying = usePlayer((s) => s.setIsPlaying);
  const next = usePlayer((s) => s.next);
  const prev = usePlayer((s) => s.prev);
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const songs = useLibrary((s) => s.songs);

  const songId = index >= 0 && index < queue.length ? queue[index] : null;
  const song = songs.find((s) => s.id === songId);

  const barRef = useRef<HTMLDivElement>(null);
  const seekFromEvent = (clientX: number) => {
    const el = barRef.current;
    if (!el || !duration) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };
  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    seekFromEvent(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.buttons !== 1) return;
    seekFromEvent(e.clientX);
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="min-h-screen flex flex-col pb-10">
      <header className="flex items-center justify-between px-5 pt-6">
        <button onClick={() => router.history.back()} className="grid h-10 w-10 place-items-center rounded-full bg-surface active:scale-95">
          <ChevronDown className="h-5 w-5" />
        </button>
        <div className="text-xs font-semibold tracking-widest text-muted-foreground">NOW PLAYING</div>
        <div className="w-10" />
      </header>

      <div className="px-8 mt-10">
        <div className="aspect-square w-full max-w-[340px] mx-auto rounded-2xl overflow-hidden bg-gradient-to-br from-primary/40 via-primary/15 to-background grid place-items-center shadow-2xl">
          {song?.cover ? (
            <img src={song.cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <Music className="h-24 w-24 text-foreground/80" />
          )}
        </div>
      </div>

      <div className="px-8 mt-10">
        <h1 className="text-2xl font-bold truncate">{song?.name ?? "Nothing playing"}</h1>
        <p className="mt-1 text-muted-foreground truncate">{song?.artist ?? "Select a song to start"}</p>
      </div>

      <div className="px-8 mt-8">
        <div
          ref={barRef}
          className="h-6 flex items-center cursor-pointer touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
        >
          <div className="relative w-full h-1.5 rounded-full bg-surface-elevated">
            <div className="absolute inset-y-0 left-0 rounded-full bg-foreground" style={{ width: `${progress}%` }} />
            <div
              className="absolute -top-1.5 h-4 w-4 -translate-x-1/2 rounded-full bg-foreground shadow"
              style={{ left: `${progress}%` }}
            />
          </div>
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration || song?.duration || 0)}</span>
        </div>
      </div>

      <div className="px-8 mt-10 flex items-center justify-center gap-10">
        <button
          onClick={prev}
          disabled={index <= 0}
          className="text-foreground disabled:opacity-30 active:scale-90 transition"
          aria-label="Previous"
        >
          <SkipBack className="h-9 w-9 fill-current" />
        </button>
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          disabled={!song}
          className="grid h-16 w-16 place-items-center rounded-full bg-foreground text-background active:scale-95 disabled:opacity-30"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? <Pause className="h-7 w-7 fill-current" /> : <Play className="h-7 w-7 fill-current ml-0.5" />}
        </button>
        <button
          onClick={next}
          disabled={index >= queue.length - 1}
          className="text-foreground disabled:opacity-30 active:scale-90 transition"
          aria-label="Next"
        >
          <SkipForward className="h-9 w-9 fill-current" />
        </button>
      </div>
    </div>
  );
}
