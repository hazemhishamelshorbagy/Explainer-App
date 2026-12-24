import path from "node:path";
import { bundle } from "@remotion/bundler";

/** Packs src/video for the headless browser that draws each frame. */
export function bundleVideo(outDir: string): Promise<string> {
  const root = process.cwd();
  return bundle({
    entryPoint: path.join(root, "src", "video", "index.tsx"),
    rootDir: root,
    outDir,
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...config.resolve,
        alias: { ...config.resolve?.alias, "@": path.join(root, "src") },
      },
    }),
  });
}
