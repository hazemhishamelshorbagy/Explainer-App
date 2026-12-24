"use client";

import { Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { api } from "@/core/api";

export function ImagePicker({ onPick, onClose }: { onPick: (file: string) => void; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<string[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listImages().then(
      (result) => setFiles(result.files),
      (cause: Error) => setError(cause.message),
    );
  }, []);

  async function upload(image: File) {
    setUploading(true);
    setError(null);
    try {
      onPick((await api.uploadImage(image)).file);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The image couldn't be added.");
      setUploading(false);
    }
  }

  return (
    <Dialog title="Add image" onClose={onClose} className="max-w-2xl">
      <Button variant="primary" disabled={uploading} onClick={() => input.current?.click()}>
        <Upload aria-hidden className="size-4" />
        {uploading ? "Adding…" : "Upload from this computer"}
      </Button>
      <input
        ref={input}
        type="file"
        aria-label="Image file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(event) => {
          const image = event.target.files?.[0];
          event.target.value = "";
          if (image) void upload(image);
        }}
      />
      <p className="mt-2 text-sm text-muted">
        PNG, JPG, WebP or SVG. A PNG or SVG with a transparent background looks best.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      <h3 className="mt-6 text-sm font-semibold">Your images</h3>
      {files?.length === 0 && (
        <p className="mt-2 text-sm text-muted">None yet. Images you upload stay here for every video.</p>
      )}
      <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
        {files?.map((file) => (
          <li key={file}>
            <button
              type="button"
              onClick={() => onPick(file)}
              className="w-full rounded-xl border border-border bg-background p-2 hover:border-accent"
            >
              {/* Local user files of unknown size, so next/image has nothing to optimize. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${api.imageBaseUrl}/${file}`} alt="" className="aspect-square w-full object-contain" />
              <span className="mt-1 block truncate text-xs">{file.replace(/-[0-9a-f]{8}\.\w+$/, "")}</span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
