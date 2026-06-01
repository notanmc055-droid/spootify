import { useRouter, useLocation } from "@tanstack/react-router";
import { Music, Pause, Play } from "lucide-react";
import { useLibrary } from "@/lib/audio-store";
import { usePlayer } from "@/lib/player-store";

export function MiniPlayer() {
  const router = useRouter();
  const pathname = useLocation({ select: (l) => l.pathname });
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const setIsPlaying = usePlayer((s) => s.setIsPlaying);
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const songs = useLibrary((s) => s.songs);

  const songId = index >= 0 && index < queue.length ? queue[index] : null;
  const song = songs.find((s) => s.id === songId);
  if (!song) return null;
  if (pathname === "/player") return null;

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => router.navigate({ to: "/player" })}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") router.navigate({ to: "/player" }); }}
        className="group w-full cursor-pointer overflow-hidden rounded-xl bg-surface-elevated/95 backdrop-blur-md shadow-lg border border-border text-left"
      >
        <div className="flex items-center gap-3 p-2.5">
          {song.cover ? (
            <img src={song.cover} alt="" className="h-11 w-11 rounded-md object-cover shrink-0" />
          ) : (
            <div className="grid h-11 w-11 place-items-center rounded-md bg-secondary text-foreground/70 shrink-0">
              <Music className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{song.name}</div>
            <div className="truncate text-xs text-muted-foreground">{song.artist}</div>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); setIsPlaying(!isPlaying); }}
            className="grid h-10 w-10 place-items-center rounded-full text-foreground"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 fill-current" />}
          </button>
        </div>
        <div className="h-0.5 w-full bg-border/60">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}
