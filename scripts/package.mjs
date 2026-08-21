import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const packageDirectory = join(root, "dist", "package");
const installDirectory = await mkdtemp(join(tmpdir(), "dinner-dag-package-"));
const npmCli = process.env.npm_execpath;
const sourcePackage = JSON.parse(
  await readFile(join(root, "package.json"), "utf8"),
);

await mkdir(packageDirectory, { recursive: true });
try {
  const packed = JSON.parse(
    await run(
      process.execPath,
      [
        npmCli,
        "pack",
        "--json",
        "--ignore-scripts",
        "--pack-destination",
        packageDirectory,
      ],
      root,
    ),
  );
  const tarballPath = join(packageDirectory, packed[0].filename);
  await writeFile(
    join(installDirectory, "package.json"),
    '{"name":"dinner-dag-package-smoke","private":true}\n',
    "utf8",
  );
  await run(
    process.execPath,
    [npmCli, "install", "--ignore-scripts", "--no-audit", "--no-fund", tarballPath],
    installDirectory,
  );

  const installedRoot = join(installDirectory, "node_modules", "dinner-dag");
  const installedPackage = JSON.parse(
    await readFile(join(installedRoot, "package.json"), "utf8"),
  );
  if (installedPackage.version !== sourcePackage.version) {
    throw new Error(
      `installed version is ${installedPackage.version}, expected ${sourcePackage.version}`,
    );
  }
  const output = await run(
    process.execPath,
    [
      npmCli,
      "exec",
      "--offline",
      "--",
      "dinner-dag",
      "check",
      join(installedRoot, "examples", "weeknight-stir-fry.json"),
    ],
    installDirectory,
  );
  if (!output.startsWith("OK Weeknight tofu stir-fry")) {
    throw new Error("installed tarball binary returned unexpected output");
  }
  console.log(`Package smoke passed: ${tarballPath}`);
} finally {
  await rm(installDirectory, { recursive: true, force: true });
}

function run(command, args, cwd) {
  return new Promise((resolve, reject) => {
    execFile(
      command,
      args,
      { cwd, encoding: "utf8", windowsHide: true },
      (error, stdout, stderr) => {
        if (error) reject(new Error(`${stderr || stdout || error.message}`.trim()));
        else resolve(stdout);
      },
    );
  });
}
