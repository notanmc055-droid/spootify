import { useEffect } from "react";
import { useLibrary } from "@/lib/audio-store";
import { usePlayer } from "@/lib/player-store";

let audioEl: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let lastSongId: string | null = null;

export function getAudio() {
  if (typeof window === "undefined") return null;
  if (!audioEl) audioEl = new Audio();
  return audioEl;
}

export function seekTo(t: number) {
  const a = getAudio();
  if (a) a.currentTime = t;
}

export function AudioEngine() {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const setCurrentTime = usePlayer((s) => s.setCurrentTime);
  const setDuration = usePlayer((s) => s.setDuration);
  const setIsPlaying = usePlayer((s) => s.setIsPlaying);
  const next = usePlayer((s) => s.next);
  const getSongBlob = useLibrary((s) => s.getSongBlob);

  useEffect(() => {
    const a = getAudio();
    if (!a) return;
    const onTime = () => setCurrentTime(a.currentTime);
    const onMeta = () => setDuration(a.duration || 0);
    const onEnd = () => next();
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("ended", onEnd);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("ended", onEnd);
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
    };
  }, [next, setCurrentTime, setDuration, setIsPlaying]);

  useEffect(() => {
    const a = getAudio();
    if (!a) return;
    const songId = index >= 0 && index < queue.length ? queue[index] : null;
    if (!songId) {
      a.pause();
      a.removeAttribute("src");
      lastSongId = null;
      setCurrentTime(0);
      setDuration(0);
      return;
    }
    if (songId === lastSongId) return;
    lastSongId = songId;
    (async () => {
      const blob = await getSongBlob(songId);
      if (!blob) return;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = URL.createObjectURL(blob);
      a.src = currentUrl;
      a.currentTime = 0;
      try { await a.play(); } catch {}
    })();
  }, [queue, index, getSongBlob, setCurrentTime, setDuration]);

  useEffect(() => {
    const a = getAudio();
    if (!a || !a.src) return;
    if (isPlaying) a.play().catch(() => {});
    else a.pause();
  }, [isPlaying]);

  return null;
}
