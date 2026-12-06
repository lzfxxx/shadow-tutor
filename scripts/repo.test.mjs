// Repo-level tests for installers, eval harness (offline), bundle sync, and taxonomy.
// Run with `npm test` (node --test). Never touches real user dirs or calls external models.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "bin", "cli.mjs");
const INSTALL_SH = join(ROOT, "install.sh");
const EVAL = join(ROOT, "eval", "run-eval.mjs");

function withTempEnv(fn) {
  const base = mkdtempSync(join(tmpdir(), "shadow-tutor-install-"));
  const env = {
    ...process.env,
    CLAUDE_SKILLS_DIR: join(base, ".claude", "skills"),
    CLAUDE_COMMANDS_DIR: join(base, ".claude", "commands"),
    CODEX_SKILLS_DIR: join(base, ".codex", "skills"),
  };
  try {
    fn(env);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

test("bin/cli.mjs installs Claude Code and Codex bundles into target dirs", () => {
  withTempEnv((env) => {
    const res = spawnSync("node", [CLI, "install", "all"], { env, encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    assert.ok(existsSync(join(env.CLAUDE_SKILLS_DIR, "shadow-tutor", "SKILL.md")));
    assert.ok(existsSync(join(env.CLAUDE_SKILLS_DIR, "shadow-tutor", "METHODOLOGY.md")));
    assert.ok(existsSync(join(env.CLAUDE_SKILLS_DIR, "shadow-tutor", "scripts", "knowledge.mjs")));
    assert.ok(existsSync(join(env.CLAUDE_COMMANDS_DIR, "shadow-tutor.md")));
    assert.ok(existsSync(join(env.CODEX_SKILLS_DIR, "shadow-tutor", "SKILL.md")));
    assert.ok(existsSync(join(env.CODEX_SKILLS_DIR, "shadow-tutor", "METHODOLOGY.md")));
  });
});

test("bin/cli.mjs install rejects unknown targets with exit code 2", () => {
  withTempEnv((env) => {
    const res = spawnSync("node", [CLI, "install", "unknown-tool"], { env, encoding: "utf8" });
    assert.equal(res.status, 2);
    assert.match(res.stderr, /Unknown install target/);
  });
});

test("install.sh installs cleanly, is idempotent, and rejects unknown targets", () => {
  withTempEnv((env) => {
    const first = spawnSync("bash", [INSTALL_SH, "all"], { env, encoding: "utf8" });
    assert.equal(first.status, 0, first.stderr);
    assert.ok(existsSync(join(env.CLAUDE_SKILLS_DIR, "shadow-tutor", "METHODOLOGY.md")));
    assert.ok(existsSync(join(env.CLAUDE_COMMANDS_DIR, "shadow-tutor.md")));
    assert.ok(existsSync(join(env.CODEX_SKILLS_DIR, "shadow-tutor", "scripts", "knowledge.mjs")));

    const second = spawnSync("bash", [INSTALL_SH, "all"], { env, encoding: "utf8" });
    assert.equal(second.status, 0, second.stderr);

    const bad = spawnSync("bash", [INSTALL_SH, "bogus"], { env, encoding: "utf8" });
    assert.equal(bad.status, 2);
  });
});

test("eval/run-eval.mjs handles --dry, --only filtering, and invalid flags", () => {
  const dry = spawnSync("node", [EVAL, "--dry"], { encoding: "utf8" });
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /fixtures=3/);
  assert.match(dry.stdout, /react-search-filter\.md/);
  assert.match(dry.stdout, /python-async-gather\.md/);
  assert.match(dry.stdout, /django-orm-n-plus-one\.md/);

  const filtered = spawnSync("node", [EVAL, "--only", "react", "--dry"], { encoding: "utf8" });
  assert.equal(filtered.status, 0, filtered.stderr);
  assert.match(filtered.stdout, /fixtures=1/);

  const missing = spawnSync("node", [EVAL, "--only", "does-not-exist", "--dry"], { encoding: "utf8" });
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /No fixtures matched/);

  const badProvider = spawnSync("node", [EVAL, "--provider", "invalid", "--dry"], { encoding: "utf8" });
  assert.equal(badProvider.status, 2);
  assert.match(badProvider.stderr, /Unknown provider/);
});

test("skill bundle frontmatter, plugin sync, taxonomy ids, and demo GIF are valid", () => {
  const skillMd = readFileSync(join(ROOT, "skills", "shadow-tutor", "SKILL.md"), "utf8");
  assert.match(skillMd, /^---\nname:\s*shadow-tutor\ndescription:\s*.+\n---/s);

  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const pluginJson = JSON.parse(
    readFileSync(join(ROOT, "plugins", "shadow-tutor", ".claude-plugin", "plugin.json"), "utf8")
  );
  assert.equal(pluginJson.version, pkg.version);

  for (const rel of ["SKILL.md", "METHODOLOGY.md", join("scripts", "knowledge.mjs")]) {
    assert.equal(
      readFileSync(join(ROOT, "plugins", "shadow-tutor", "skills", "shadow-tutor", rel), "utf8"),
      readFileSync(join(ROOT, "skills", "shadow-tutor", rel), "utf8"),
      `plugins copy drifted for ${rel}`
    );
  }
  assert.equal(
    readFileSync(join(ROOT, "plugins", "shadow-tutor", "commands", "shadow-tutor.md"), "utf8"),
    readFileSync(join(ROOT, "claude", "commands", "shadow-tutor.md"), "utf8")
  );

  const taxonomy = readFileSync(join(ROOT, "taxonomy.yaml"), "utf8");
  const ids = taxonomy
    .split("\n")
    .map((l) => l.match(/^\s*-\s+([^\s#]+)/)?.[1])
    .filter(Boolean);
  assert.ok(ids.length >= 100, `expected >=100 taxonomy concepts, got ${ids.length}`);
  const idRe = /^[a-z0-9][a-z0-9._-]{0,80}$/i;
  for (const id of ids) assert.match(id, idRe, `invalid taxonomy id: ${id}`);
  assert.equal(new Set(ids).size, ids.length, "duplicate concept id in taxonomy.yaml");

  const gifHeader = readFileSync(join(ROOT, "docs", "demo.gif")).subarray(0, 6).toString("ascii");
  assert.ok(gifHeader === "GIF89a" || gifHeader === "GIF87a", `unexpected GIF header: ${gifHeader}`);
});
