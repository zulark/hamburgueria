// Gera os modelos do montador: Blender modela e assa as texturas, gltf-transform compacta.
//
//   node blender/gera.mjs                  todos
//   node blender/gera.mjs brioche bacon    só alguns
//   RASCUNHO=1 node blender/gera.mjs ...   texturas com metade do lado, para testar rápido
//
// Se o Blender não estiver no caminho padrão, aponte com a variável BLENDER.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const output = join(here, "..", "public", "models");
const blender = process.env.BLENDER ?? "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe";
const compressor = "@gltf-transform/cli@4.5.1";
const threads = 2;
const jobs = Math.max(1, Math.floor((cpus().length - 2) / threads));

const known = [...readFileSync(join(here, "ingredientes.py"), "utf8").split("MODELOS = {")[1].matchAll(/^ {4}"([\w-]+)":/gm)].map((match) => match[1]);
const requested = process.argv.slice(2);
const unknown = requested.filter((id) => !known.includes(id));
if (unknown.length) throw new Error(`Não conheço: ${unknown.join(", ")}. Opções: ${known.join(", ")}`);
if (!existsSync(blender)) throw new Error(`Blender não encontrado em ${blender}. Defina a variável BLENDER.`);

function run(command, args, shell = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell });
    let log = "";
    child.stdout.on("data", (chunk) => (log += chunk));
    child.stderr.on("data", (chunk) => (log += chunk));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(log) : reject(new Error(log.slice(-2000)))));
  });
}

const quote = (path) => `"${path}"`;
const temporary = mkdtempSync(join(tmpdir(), "brasa-"));
mkdirSync(output, { recursive: true });
const queue = requested.length ? [...requested] : known;

async function worker() {
  for (let id = queue.shift(); id; id = queue.shift()) {
    const start = Date.now();
    await run(blender, ["-b", "--factory-startup", "-t", String(threads), "--python-exit-code", "1", "--python", join(here, "gera.py"), "--", temporary, id]);
    const target = join(output, `${id}.glb`);
    await run("npx", ["--yes", compressor, "meshopt", quote(join(temporary, `${id}.glb`)), quote(target), "--level", "medium"], true);
    console.log(`${id}: ${Math.round(statSync(target).size / 1024)} KB em ${Math.round((Date.now() - start) / 1000)}s`);
  }
}

try {
  await Promise.all(Array.from({ length: jobs }, worker));
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
