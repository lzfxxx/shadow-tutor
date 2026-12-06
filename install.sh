#!/usr/bin/env bash
# Shadow Tutor shell installer.
# Claude Code and Codex use the same SKILL.md format (<skills>/<name>/SKILL.md),
# so both install from the single self-contained bundle at skills/shadow-tutor/.
# Re-running this script overwrites the installed files cleanly (idempotent).
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CC_SKILLS="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
CC_CMD="${CLAUDE_COMMANDS_DIR:-$HOME/.claude/commands}"
CODEX_SKILLS="${CODEX_SKILLS_DIR:-$HOME/.codex/skills}"

say() { printf '  %s\n' "$1"; }

# Copy the self-contained skill bundle into the given skills root directory.
install_skill_into() {
  local root="$1" dest="$1/shadow-tutor"
  mkdir -p "$dest"
  cp -R "$REPO/skills/shadow-tutor/." "$dest/"
  say "skill -> $dest"
}

install_cc() {
  echo "-> Claude Code"
  install_skill_into "$CC_SKILLS"
  mkdir -p "$CC_CMD"
  cp "$REPO/claude/commands/shadow-tutor.md" "$CC_CMD/shadow-tutor.md"
  say "command -> $CC_CMD/shadow-tutor.md"
}

install_codex() {
  echo "-> Codex"
  install_skill_into "$CODEX_SKILLS"
}

target="${1:-all}"
case "$target" in
  cc|claude)  install_cc ;;
  codex)      install_codex ;;
  all)        install_cc; install_codex ;;
  -h|--help)  echo "Usage: ./install.sh [cc|codex|all]"; exit 0 ;;
  *) echo "Usage: ./install.sh [cc|codex|all]" >&2; exit 2 ;;
esac
echo 'Done. Invoke with /shadow-tutor (or say "what should I learn from this?").'
