"use client";

import { Music, Play, Plus, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Dialog, IconButton } from "@/components/ui";
import { api } from "@/core/api";
import type { Music as MusicTrack } from "@/core/project";
import { BUILTIN_SOUNDS, FREE_MUSIC } from "@/core/sounds";

type Sound = Omit<MusicTrack, "volume">;

const soundUrl = (file: string) => `${api.soundBaseUrl}/${file}`;

/** Uploaded files don't tell their length, so the browser measures it. */
async function measure(file: string): Promise<number> {
  const context = new AudioContext();
  try {
    const response = await fetch(soundUrl(file));
    return (await context.decodeAudioData(await response.arrayBuffer())).duration * 1000;
  } catch {
    throw new Error("This sound couldn't be read. Try an MP3 or WAV file.");
  } finally {
    await context.close();
  }
}

/** Picks a sound for the scene, or music for the whole video. */
export function SoundDialog({
  onAddEffect,
  onUseAsMusic,
  onClose,
}: {
  onAddEffect: (sound: Sound) => void;
  onUseAsMusic: (sound: Sound) => void;
  onClose: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const player = useRef<HTMLAudioElement>(null);
  const [files, setFiles] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listSounds().then(
      (result) => setFiles(result.files),
      (cause: Error) => setError(cause.message),
    );
  }, []);

  async function attempt(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The sound couldn't be added.");
    }
    setBusy(false);
  }

  const nameOf = (file: string) => file.replace(/-[0-9a-f]{8}\.\w+$/, "").replaceAll("-", " ");
  const use = (file: string, action: (sound: Sound) => void) =>
    attempt(async () => action({ file, name: nameOf(file), durationMs: await measure(file) }));

  function listen(file: string) {
    if (!player.current) return;
    player.current.src = soundUrl(file);
    void player.current.play().catch(() => setError("This sound couldn't be played."));
  }

  return (
    <Dialog title="Add sound" onClose={onClose} className="max-w-xl">
      <audio ref={player} className="hidden" />
      <h3 className="text-sm font-semibold">Effects</h3>
      <p className="text-sm text-muted">Added to this scene where the playhead is. Move it later on the timeline.</p>
      <ul className="mt-2 grid gap-1 sm:grid-cols-2">
        {BUILTIN_SOUNDS.map((sound) => (
          <li key={sound.file} className="flex items-center gap-1 rounded-lg border border-border px-2 py-1">
            <IconButton label={`Listen to ${sound.name}`} onClick={() => listen(sound.file)}>
              <Play aria-hidden className="size-4" />
            </IconButton>
            <span className="flex-1 text-sm font-semibold">{sound.name}</span>
            <IconButton label={`Add ${sound.name}`} onClick={() => onAddEffect({ ...sound })}>
              <Plus aria-hidden className="size-4" />
            </IconButton>
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-sm font-semibold">Free music</h3>
      <p className="text-sm text-muted">
        Public domain, so you can post it anywhere. You don&apos;t have to credit anyone.
      </p>
      <ul className="mt-2 space-y-1">
        {FREE_MUSIC.map(({ file, name, mood, durationMs }) => (
          <li key={file} className="flex items-center gap-2 rounded-lg border border-border px-2 py-1">
            <IconButton label={`Listen to ${name}`} onClick={() => listen(file)}>
              <Play aria-hidden className="size-4" />
            </IconButton>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="text-xs text-muted">{mood}</p>
            </div>
            <Button aria-label={`Use ${name} as music`} onClick={() => onUseAsMusic({ file, name, durationMs })}>
              <Music aria-hidden className="size-4" />
              Use as music
            </Button>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Your sounds and music</h3>
        <Button variant="primary" disabled={busy} onClick={() => input.current?.click()}>
          <Upload aria-hidden className="size-4" />
          {busy ? "One moment…" : "Upload"}
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        aria-label="Sound file"
        accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,.mp3,.wav,.ogg,.m4a"
        className="hidden"
        onChange={(event) => {
          const sound = event.target.files?.[0];
          event.target.value = "";
          if (!sound) return;
          void attempt(async () => {
            const { file } = await api.uploadSound(sound);
            setFiles((current) => [file, ...(current ?? [])]);
          });
        }}
      />
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {files?.length === 0 && (
        <p className="mt-2 text-sm text-muted">
          None yet. Upload music you&apos;re allowed to use. Facebook and Instagram mute videos with someone else&apos;s
          songs.
        </p>
      )}
      <ul className="mt-2 space-y-1">
        {files?.map((file) => (
          <li key={file} className="flex items-center gap-2 rounded-lg border border-border px-2 py-1">
            <IconButton label={`Listen to ${nameOf(file)}`} onClick={() => listen(file)}>
              <Play aria-hidden className="size-4" />
            </IconButton>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{nameOf(file)}</span>
            <Button disabled={busy} onClick={() => use(file, onAddEffect)}>
              Add as effect
            </Button>
            <Button disabled={busy} onClick={() => use(file, onUseAsMusic)}>
              <Music aria-hidden className="size-4" />
              Use as music
            </Button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
