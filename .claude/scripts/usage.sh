#!/usr/bin/env bash
# Plan usage for /giga-build, /feature and /issue: the current reading, a unit's estimate, and the run history.
set -euo pipefail
dir="${CLAUDE_USAGE_DIR:-$HOME/.claude/usage}"
now=$(date +%s)

case "${1:-now}" in
  now)
    f="$dir/rate-limits.json"
    [[ -f "$f" ]] || { echo '{"known":false,"why":"no status line reading (cloud session, API key, or no reply yet)"}'; exit 0; }
    jq -c --argjson now "$now" '
      if .five_hour.used_percentage == null then {known: false, why: "no five_hour window in the last reading"}
      elif (.five_hour.resets_at // 0) < $now then {known: false, why: "the 5-hour window in the last reading has reset"}
      elif ($now - .saved_at) > 600 then {known: false, why: "last reading is over 10 minutes old"}
      else {known: true, five_hour: .five_hour.used_percentage, five_hour_resets_at: .five_hour.resets_at,
            seven_day: .seven_day.used_percentage, age_s: ($now - .saved_at)} end' "$f"
    ;;
  estimate)
    kind=$2 size=$3
    case "$kind:$size" in
      feature:S) def=10 ;; feature:M) def=20 ;; feature:L) def=40 ;;
      issue:S) def=5 ;; issue:M) def=10 ;; issue:L) def=20 ;;
      *) echo "unknown kind or size: $kind $size" >&2; exit 1 ;;
    esac
    f="$dir/runs.jsonl"
    [[ -f "$f" ]] || f=/dev/null
    jq -sc --arg k "$kind" --arg s "$size" --argjson def "$def" '
      [.[] | select(.kind == $k and .size == $s) | (.after - .before) / .concurrent] | sort as $d |
      if ($d | length) < 3 then {estimate: $def, source: "default", samples: ($d | length)}
      else {estimate: ($d[($d | length) / 2 | floor] | . * 10 | round / 10), source: "median of past runs", samples: ($d | length)} end' "$f"
    ;;
  log)
    kind=$2 size=$3 before=$4 after=$5 conc=${6:-1}
    # A drop means old usage aged out of the rolling window mid-run; that delta says nothing about the unit.
    if awk -v a="$after" -v b="$before" 'BEGIN { exit !(a > b) }'; then
      mkdir -p "$dir"
      jq -nc --argjson at "$now" --arg kind "$kind" --arg size "$size" --argjson before "$before" --argjson after "$after" --argjson concurrent "$conc" \
        '{at: $at, kind: $kind, size: $size, before: $before, after: $after, concurrent: $concurrent}' >> "$dir/runs.jsonl"
      echo logged
    else
      echo "skipped: after ($after) is not above before ($before)"
    fi
    ;;
  *) echo "usage: usage.sh [now | estimate <kind> <size> | log <kind> <size> <before> <after> <concurrent>]" >&2; exit 1 ;;
esac
