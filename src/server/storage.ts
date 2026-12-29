import { promises as fs } from "node:fs";
import path from "node:path";
import { BUILTIN_SOUNDS, FREE_MUSIC } from "@/core/sounds";
import { accountSchema, type Account } from "@/core/account";
import type { VoiceLanguage } from "@/core/cloned-voice";
import {
  audioFileSchema,
  idSchema,
  imageFileSchema,
  projectSchema,
  soundFileSchema,
  type Project,
} from "@/core/project";

/**
 * Everything the app saves goes through this interface. Moving to a server
 * means writing a second implementation (a database plus file storage) and
 * changing the `storage` export below. No other file touches the disk.
 */
export interface Storage {
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  saveProject(project: Project): Promise<void>;
  deleteProject(id: string): Promise<void>;
  saveAudio(projectId: string, file: string, bytes: Uint8Array): Promise<void>;
  /** Local path of a voice clip. */
  audioPath(projectId: string, file: string): string;
  /** Images are shared by every video. Newest first. */
  listImages(): Promise<string[]>;
  saveImage(file: string, bytes: Uint8Array): Promise<void>;
  imagePath(file: string): string;
  /** Music and sound effects, shared like images. Newest first. */
  listSounds(): Promise<string[]>;
  saveSound(file: string, bytes: Uint8Array): Promise<void>;
  soundPath(file: string): string;
  /** The recording your cloned voice copies, one per language. */
  saveVoiceSample(language: VoiceLanguage, bytes: Uint8Array): Promise<void>;
  deleteVoiceSample(language: VoiceLanguage): Promise<void>;
  hasVoiceSample(language: VoiceLanguage): Promise<boolean>;
  voiceSamplePath(language: VoiceLanguage): string;
  /** Folder of the voice engine, its Python and its working files. */
  voiceDir(): string;
  /** The owner's password and sessions, as hashes. Null until a password is chosen. */
  getAccount(): Promise<Account | null>;
  saveAccount(account: Account): Promise<void>;
  /** Local path a finished video is written to. */
  renderPath(projectId: string, file: string): string;
  /** Scratch folder the renderer may overwrite. */
  bundleDir(): string;
}

/** Sounds that come with the app live in the repository, not in the data folder. */
const assets = path.join(/* turbopackIgnore: true */ process.cwd(), "assets");
const builtinFiles = new Map<string, string>([
  ...BUILTIN_SOUNDS.map(({ file }) => [file, path.join(assets, "sounds", file)] as const),
  ...FREE_MUSIC.map(({ file }) => [file, path.join(assets, "music", file)] as const),
]);

const renderFilePattern = /^[a-zA-Z0-9_-]{1,120}\.(mp4|jpg)$/;

export function createDiskStorage(root: string): Storage {
  // Every id is checked before it becomes part of a path, so a crafted
  // request such as "../../secrets" can never leave the data folder.
  const projectDir = (id: string) => path.join(root, "projects", idSchema.parse(id));
  const projectFile = (id: string) => path.join(projectDir(id), "project.json");

  const accountFile = path.join(root, "account.json");

  async function readJson(file: string): Promise<unknown> {
    try {
      return JSON.parse(await fs.readFile(file, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async function writeJson(target: string, value: unknown): Promise<void> {
    await fs.mkdir(path.dirname(target), { recursive: true });
    // Write beside the real file, then swap, so a crash can't leave half a file.
    const temporary = `${target}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(temporary, JSON.stringify(value, null, 2), { mode: 0o600 });
    await fs.rename(temporary, target);
  }

  async function getProject(id: string): Promise<Project | null> {
    if (!idSchema.safeParse(id).success) return null;
    const json = await readJson(projectFile(id));
    return json === null ? null : projectSchema.parse(json);
  }

  /** Files of one library folder, newest first. */
  async function listLibrary(name: "images" | "sounds", schema: typeof imageFileSchema): Promise<string[]> {
    const folder = path.join(root, name);
    await fs.mkdir(folder, { recursive: true });
    const files = (await fs.readdir(folder)).filter((file) => schema.safeParse(file).success);
    const dated = await Promise.all(
      files.map(async (file) => ({ file, time: (await fs.stat(path.join(folder, file))).mtimeMs })),
    );
    return dated.sort((a, b) => b.time - a.time).map(({ file }) => file);
  }

  return {
    getProject,

    async listProjects() {
      const folder = path.join(root, "projects");
      await fs.mkdir(folder, { recursive: true });
      const loaded = await Promise.all(
        (await fs.readdir(folder)).map((id) =>
          getProject(id).catch((error: unknown) => {
            // One damaged file shouldn't hide every other video.
            console.error(`Skipping project "${id}": its project.json can't be read.`, error);
            return null;
          }),
        ),
      );
      return loaded.filter((project) => project !== null).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    saveProject: (project) => writeJson(projectFile(project.id), project),

    async getAccount() {
      const json = await readJson(accountFile);
      // A damaged file throws. Reading it as "no password yet" would open the app to anyone.
      return json === null ? null : accountSchema.parse(json);
    },

    saveAccount: (account) => writeJson(accountFile, account),

    async deleteProject(id) {
      await fs.rm(projectDir(id), { recursive: true, force: true });
    },

    async saveAudio(projectId, file, bytes) {
      const target = this.audioPath(projectId, file);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, bytes);
    },

    audioPath: (projectId, file) => path.join(projectDir(projectId), "audio", audioFileSchema.parse(file)),

    listImages: () => listLibrary("images", imageFileSchema),

    async saveImage(file, bytes) {
      const target = this.imagePath(file);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, bytes);
    },

    imagePath: (file) => path.join(root, "images", imageFileSchema.parse(file)),

    listSounds: () => listLibrary("sounds", soundFileSchema),

    async saveSound(file, bytes) {
      const target = this.soundPath(file);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, bytes);
    },

    soundPath: (file) => builtinFiles.get(file) ?? path.join(root, "sounds", soundFileSchema.parse(file)),

    async saveVoiceSample(language, bytes) {
      await fs.mkdir(this.voiceDir(), { recursive: true });
      await fs.writeFile(this.voiceSamplePath(language), bytes);
    },

    async deleteVoiceSample(language) {
      await fs.rm(this.voiceSamplePath(language), { force: true });
    },

    hasVoiceSample(language) {
      return fs.access(this.voiceSamplePath(language)).then(
        () => true,
        () => false,
      );
    },

    // "sample-ar" held readings of another text. Keep the fixed start of the name: without it,
    // the build takes every file in this folder for a match, gigabytes of models included.
    voiceSamplePath: (language) =>
      path.join(/* turbopackIgnore: true */ root, "voice", `sample-${language === "ar" ? "egyptian" : language}.wav`),

    voiceDir: () => path.join(/* turbopackIgnore: true */ root, "voice"),

    renderPath(projectId, file) {
      if (!renderFilePattern.test(file)) throw new Error("Invalid video file name");
      return path.join(projectDir(projectId), "renders", file);
    },

    bundleDir: () => path.join(root, ".bundle"),
  };
}

export const storage: Storage = createDiskStorage(path.join(/* turbopackIgnore: true */ process.cwd(), "data"));
