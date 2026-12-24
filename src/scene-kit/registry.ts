import type { SceneDefinition } from "./define-scene";

interface ModuleContext {
  keys(): string[];
  (id: string): { default: SceneDefinition };
}

declare global {
  // `require.context` is a bundler feature: it imports every matching file.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace NodeJS {
    interface Require {
      context(directory: string, recursive: boolean, pattern: RegExp): ModuleContext;
    }
  }
}

/** Every .tsx file directly inside src/scenes is a look. No list to maintain. */
const modules = require.context("../scenes", false, /^\.\/[^/]+\.tsx$/);

const registry = new Map<string, SceneDefinition>();
for (const file of modules.keys()) {
  const definition = modules(file).default;
  if (!definition?.id) throw new Error(`src/scenes/${file} must default-export defineScene(...)`);
  if (registry.has(definition.id)) throw new Error(`Two scenes share the id "${definition.id}"`);
  registry.set(definition.id, definition);
}

export const sceneDefinitions: readonly SceneDefinition[] = [...registry.values()].sort((a, b) =>
  a.name.localeCompare(b.name),
);

export const getSceneDefinition = (id: string) => registry.get(id);
