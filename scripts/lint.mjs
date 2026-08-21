import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const files = [];
for (const directory of ["bin", "src", "test", "scripts", "examples", "schema", "docs"]) {
  await collect(join(root, directory));
}
for (const file of [
  ".gitignore",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  "README.md",
  "RELEASE_NOTES.md",
  "SECURITY.md",
  "package-lock.json",
  "package.json",
]) {
  files.push(join(root, file));
}

const failures = [];
for (const path of files.sort()) {
  const source = await readFile(path, "utf8");
  const relative = path.slice(root.length + 1);
  if (!source.endsWith("\n")) failures.push(`${relative}: missing final newline`);
  source.split(/\r?\n/).forEach((line, index) => {
    if (/[ \t]+$/.test(line)) failures.push(`${relative}:${index + 1}: trailing whitespace`);
  });

  if (extname(path) === ".json") {
    try {
      JSON.parse(source);
    } catch (error) {
      failures.push(`${relative}: invalid JSON: ${error.message}`);
    }
  }
  if ([".js", ".mjs"].includes(extname(path))) {
    try {
      execFileSync(process.execPath, ["--check", path], {
        encoding: "utf8",
        stdio: "pipe",
        windowsHide: true,
      });
    } catch (error) {
      failures.push(`${relative}: ${error.stderr || error.message}`);
    }
  }
}

if (failures.length > 0) {
  throw new Error(`lint failed:\n${failures.join("\n")}`);
}
console.log(`Lint passed for ${files.length} files.`);

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path);
    else files.push(path);
  }
}
