import path from "node:path";
import { fileResponse, route } from "@/server/http";
import { SOUND_TYPES } from "@/server/sounds";
import { storage } from "@/server/storage";

export const GET = route<RouteContext<"/api/sounds/[file]">>(
  async (request, { params }) => {
    const { file } = await params;
    const location = storage.soundPath(file);
    return fileResponse(request, location, {
      "Content-Type": SOUND_TYPES[path.extname(file).slice(1) as keyof typeof SOUND_TYPES],
    });
  },
  { forRenderer: true },
);
