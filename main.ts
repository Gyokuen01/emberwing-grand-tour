// Emberwing Grand Tour — hand-in program for the make.fun flight game bounty.
// Copies game/ and screenshots/ into the output directory and writes dossier.json
// with the kit library, exactly as the sealed gate rebuilds it.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTree(name: string): void {
  const from = join(repoDir, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error("missing " + name + "/ in repository");
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("Emberwing Grand Tour handed in: game/, screenshots/, dossier.json (" + dossier.length + " bytes)");
