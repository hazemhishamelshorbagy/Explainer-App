// Installs the voice-cloning engine into data/voice/engine. Run it once: npm run voice:setup
import { spawnSync } from "node:child_process";
import path from "node:path";

// The published package is older than the models we use, so take a fixed version of the source.
const CHATTERBOX = "https://github.com/resemble-ai/chatterbox/archive/ab55923c27757c90cfcc407baa57dc25a7d25217.zip";

const root = path.join(import.meta.dirname, "..");
/** Each language has its own Python, because the two models need different libraries. */
const engines = [
  { name: "English", language: "en", folder: "engine", requirements: "requirements.txt", source: CHATTERBOX },
  {
    name: "Egyptian Arabic",
    language: "ar",
    folder: "egyptian",
    requirements: "requirements-egyptian.txt",
    source: "omnivoice==0.2.1",
  },
];

const works = (command, args) => spawnSync(command, args, { stdio: "ignore" }).status === 0;

function run(command, args) {
  const { status } = spawnSync(command, args, { stdio: "inherit", cwd: root });
  if (status === 0) return;
  console.error("\nThe setup stopped. The lines above say why. Running it again continues where it left off.");
  process.exit(1);
}

if (!works("uv", ["--version"])) {
  console.error(
    [
      "First install uv, the tool that brings Python:",
      process.platform === "win32"
        ? "  winget install --id=astral-sh.uv -e"
        : "  curl -LsSf https://astral.sh/uv/install.sh | sh",
      "Then close this terminal, open a new one, and run: npm run voice:setup",
    ].join("\n"),
  );
  process.exit(1);
}

const hasNvidia = works("nvidia-smi", []);
if (hasNvidia) console.log("Setting up for your NVIDIA graphics card.");
for (const { name, language, folder, requirements, source } of engines) {
  const environment = path.join(root, "data", "voice", folder);
  const python = path.join(
    environment,
    ...(process.platform === "win32" ? ["Scripts", "python.exe"] : ["bin", "python"]),
  );
  const install = ["pip", "install", "--python", python];

  console.log(`\n${name}, 1/3: preparing Python`);
  if (!works(python, ["--version"])) run("uv", ["venv", environment, "--python", "3.11"]);
  console.log(`${name}, 2/3: installing the engine`);
  run("uv", [
    ...install,
    ...(hasNvidia ? ["--torch-backend", "cu124"] : []),
    "-r",
    path.join(root, "voice-engine", requirements),
  ]);
  run("uv", [...install, "--no-deps", source]);
  console.log(`${name}, 3/3: downloading the voice model. This is the long part.`);
  run(python, [path.join(root, "voice-engine", "engine.py"), "--download", language]);
}
console.log("\nDone. In the app, open a scene and choose My cloned voice.");
