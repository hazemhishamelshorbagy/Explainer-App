import path from "node:path";
import { fileResponse, route } from "@/server/http";
import { IMAGE_TYPES } from "@/server/images";
import { storage } from "@/server/storage";

export const GET = route<RouteContext<"/api/images/[file]">>(
  async (request, { params }) => {
    const { file } = await params;
    const location = storage.imagePath(file);
    return fileResponse(request, location, {
      "Content-Type": IMAGE_TYPES[path.extname(file).slice(1) as keyof typeof IMAGE_TYPES],
      // An SVG can contain scripts. This stops them if the file is opened directly.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });
  },
  { forRenderer: true },
);
