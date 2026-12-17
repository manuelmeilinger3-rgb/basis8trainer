// tests/check-data.mjs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { validateTaskCollection } from "../js/validator.js";

const DATA_DIR = path.resolve("data");

function getTaskFiles(dir) {
  if (!fs.existsSync(dir)) {
    console.error(`Fehler: Verzeichnis "${dir}" wurde nicht gefunden.`);
    process.exit(1);
  }

  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
    .map((entry) => path.join(dir, entry.name))
    .sort();
}

async function run() {
  const files = getTaskFiles(DATA_DIR);

  if (files.length === 0) {
    console.error("Keine .js-Aufgabendateien im Ordner 'data/' gefunden.");
    process.exit(1);
  }

  const allTasks = [];
  const fileCounts = [];

  for (const filePath of files) {
    const mod = await import(pathToFileURL(filePath).href);
    const relName = path.relative(process.cwd(), filePath);

    const exportedArrays = Object.values(mod).filter(Array.isArray);
    const tasksInFile = exportedArrays.flat();

    if (tasksInFile.length === 0) {
      console.warn(`Warnung: ${relName} enthält kein exportiertes Aufgaben-Array.`);
    }

    allTasks.push(...tasksInFile);
    fileCounts.push(`${relName} (${tasksInFile.length})`);
  }

  const { validTasks, errors } = validateTaskCollection(allTasks);

  console.log("Geprüfte Dateien:", fileCounts.join(", "));
  console.log(`Aufgaben gesamt: ${allTasks.length} | Gültig: ${validTasks.length} | Fehler: ${errors.length}`);

  if (errors.length > 0) {
    console.error("\nGefundene Fehler:");
    for (const err of errors) {
      console.error("  -", err);
    }
    process.exit(1);
  }

  console.log("\nOK: Alle Aufgabendateien sind fehlerfrei.");
  process.exit(0);
}

run().catch((err) => {
  console.error("Unerwarteter Fehler beim Prüfen der Daten:", err);
  process.exit(1);
});
