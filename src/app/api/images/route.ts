import { HttpError, route } from "@/server/http";
import { detectImage, libraryFileName } from "@/server/images";
import { storage } from "@/server/storage";

const MAX_BYTES = 20 * 1024 * 1024;

export const GET = route(async () => Response.json({ files: await storage.listImages() }));

export const POST = route(async (request) => {
  if (Number(request.headers.get("content-length")) > MAX_BYTES)
    throw new HttpError(413, "This image is larger than 20 MB.");
  const bytes = new Uint8Array(await request.arrayBuffer());
  const extension = detectImage(bytes);
  if (!extension) throw new HttpError(400, "Use a PNG, JPG, WebP or SVG image.");
  const file = libraryFileName(new URL(request.url).searchParams.get("name") ?? "", extension, "image");
  await storage.saveImage(file, bytes);
  return Response.json({ file }, { status: 201 });
});
