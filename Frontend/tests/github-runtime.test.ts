import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import ts from "typescript";

test("compiled Vercel handler initializes without TypeScript sources and handles requests", async () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const temporary = await mkdtemp(join(tmpdir(), "portfolio-github-runtime-"));
  try {
    const output = join(temporary, "compiled");
    const program = ts.createProgram([join(root, "api/github.ts")], {
      target: ts.ScriptTarget.ES2023,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      rootDir: root,
      outDir: output,
      skipLibCheck: true,
      types: ["node"],
      typeRoots: [join(root, "node_modules/@types")],
      verbatimModuleSyntax: true,
    });
    program.emit();
    // Copy only the function's runtime dependencies, never application source .ts files. Runtime npm dependencies are linked below.
    const packaged = join(temporary, "function");
    for (const directory of ["api", "server"]) {
      await mkdir(join(packaged, directory), { recursive: true });
      const file = `${directory}/github.js`;
      const javascript = await readFile(join(output, file), "utf8");
      assert.doesNotMatch(javascript, /(?:from\s*|import\s*\()["'][^"']+\.ts["']/);
      await writeFile(join(packaged, file), javascript);
    }
    await symlink(join(root, "node_modules"), join(packaged, "node_modules"));
    await writeFile(join(packaged, "package.json"), '{"type":"module"}');
    // A fresh Node process has no TS loader and cannot fall back to source-tree modules.
    for (const visibility of ["public", "restricted"]) {
      execFileSync(process.execPath, [
        fileURLToPath(new URL("fixtures/github-runtime.mjs", import.meta.url)),
        join(packaged, "api/github.js"),
        visibility,
      ], { env: { ...process.env, GITHUB_TOKEN: "" }, stdio: "pipe" });
    }
    assert.deepEqual(ts.getPreEmitDiagnostics(program).map((diagnostic) =>
      ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")), []);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
});
