#!/usr/bin/env bash
# Status line: saves the plan usage the CLI passes in (for usage.sh and /giga-build), then prints it.
dir="${CLAUDE_USAGE_DIR:-$HOME/.claude/usage}"
f="$dir/rate-limits.json"
printf -v now '%(%s)T' -1
{ read -r model; read -r five; read -r week; read -r rl; } < <(jq -r '.model.display_name // "", (.rate_limits.five_hour.used_percentage // ""), (.rate_limits.seven_day.used_percentage // ""), (.rate_limits // "" | if . == "" then "" else tojson end)' 2>/dev/null)
# Rewrite only when the reading changed or is over a minute old; usage.sh accepts one up to 10 minutes old.
if [[ -n "$rl" ]]; then
  saved=0 old=""
  [[ -f "$f" ]] && { read -r saved; read -r old; } < <(jq -r '(.saved_at // 0), (del(.saved_at) | tojson)' "$f" 2>/dev/null)
  if [[ "$rl" != "$old" ]] || (( now - saved > 60 )); then
    mkdir -p "$dir" && printf '%s' "${rl%\}},\"saved_at\":$now}" > "$f.tmp" && mv "$f.tmp" "$f"
  fi
fi
printf '%s' "$model"
[[ -n "$five" ]] && printf ' | 5h %.0f%%' "$five"
[[ -n "$week" ]] && printf ' | 7d %.0f%%' "$week"
exit 0
