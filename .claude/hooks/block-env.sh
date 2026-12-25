#!/usr/bin/env bash
# PreToolUse hook: keeps real .env files out of Claude's context and out of commits. .env.example is allowed.
set -euo pipefail

input=$(cat)
tool=$(jq -r '.tool_name // ""' <<< "$input")

deny() {
  jq -n --arg reason "$1" '{hookSpecificOutput: {hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: $reason}}'
  exit 0
}

case "$tool" in
  Read|Edit|Write)
    base=$(basename "$(jq -r '.tool_input.file_path // ""' <<< "$input")")
    if [[ "$base" == .env || ( "$base" == .env.* && "$base" != .env.example ) ]]; then
      deny "Blocked: $base holds secrets and must not be read or written by Claude. Ask the user to change it."
    fi
    ;;
  Bash)
    cmd=$(jq -r '.tool_input.command // ""' <<< "$input")
    if grep -qE '\bgit[[:space:]]+commit\b' <<< "$cmd"; then
      staged=$(git diff --cached --name-only 2>/dev/null | grep -E '(^|/)\.env(\..+)?$' | grep -vE '\.env\.example$' || true)
      if [[ -n "$staged" ]]; then
        deny "Blocked: .env files are staged: $staged. Run \`git restore --staged <file>\` first."
      fi
    fi
    # A path-like .env token (not process.env.X), other than .env.example, outside read-only git bookkeeping.
    env_files=$(grep -oE '(^|[[:space:]/"'"'"'=<>])\.env(\.[A-Za-z0-9_-]+)*' <<< "$cmd" | sed -E 's/^[^.]//' | grep -vx '\.env\.example' || true)
    if [[ -n "$env_files" ]] && ! grep -qE '^[[:space:]]*git[[:space:]]+(status|restore|reset|check-ignore|ls-files|rm([[:space:]]+-[a-z]+)*[[:space:]]+--cached)\b' <<< "$cmd"; then
      deny "Blocked: this command touches a .env file, which holds secrets. Ask the user to run it."
    fi
    ;;
esac
exit 0
