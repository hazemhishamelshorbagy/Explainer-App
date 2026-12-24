// Installs the voice-cloning engine into data/voice/engine. Run it once: npm run voice:setup
import { spawnSync } from "node:child_process";
import path from "node:path";

// The published package is older than the models we use, so take a fixed version of the source.
const CHATTERBOX = "https://github.com/resemble-ai/chatterbox/archive/ab55923c27757c90cfcc407baa57dc25a7d25217.zip";

const root = path.join(import.meta.dirname, "..");
const environment = path.join(root, "data", "voice", "engine");
const python = path.join(
  environment,
  ...(process.platform === "win32" ? ["Scripts", "python.exe"] : ["bin", "python"]),
);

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
console.log("1/3 Preparing Python");
if (!works(python, ["--version"])) run("uv", ["venv", environment, "--python", "3.11"]);
console.log(`2/3 Installing the engine${hasNvidia ? " for your NVIDIA graphics card" : ""}`);
const install = ["pip", "install", "--python", python];
run("uv", [
  ...install,
  ...(hasNvidia ? ["--torch-backend", "cu124"] : []),
  "-r",
  path.join(root, "voice-engine", "requirements.txt"),
]);
run("uv", [...install, "--no-deps", CHATTERBOX]);
console.log("3/3 Downloading the voice models. This is the long part.");
run(python, [path.join(root, "voice-engine", "engine.py"), "--download"]);
console.log("\nDone. In the app, open a scene and choose My cloned voice.");
