import { HttpError, route } from "@/server/http";
import { libraryFileName } from "@/server/images";
import { detectSound } from "@/server/sounds";
import { storage } from "@/server/storage";

const MAX_BYTES = 50 * 1024 * 1024;

export const GET = route(async () => Response.json({ files: await storage.listSounds() }));

export const POST = route(async (request) => {
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    throw new HttpError(413, "This sound is larger than 50 MB.");
  const bytes = new Uint8Array(await request.arrayBuffer());
  const extension = detectSound(bytes);
  if (!extension) throw new HttpError(400, "Use an MP3, WAV, OGG or M4A file.");
  const file = libraryFileName(new URL(request.url).searchParams.get("name") ?? "", extension, "sound");
  await storage.saveSound(file, bytes);
  return Response.json({ file }, { status: 201 });
});
