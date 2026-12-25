#!/usr/bin/env bash
# /giga-build local units: launch starts one detached and prints its pid (exit code lands in <log>.exit).
# wait returns when any pid exits or the time is up (the check-in timer); status reads one unit's state and RESULT line.
set -euo pipefail
case "$1" in
  launch)
    log=$2; shift 3
    nohup setsid bash -c '"$@"; echo $? > "$0.exit"' "$log" "$@" > "$log" 2>&1 < /dev/null &
    echo $!
    ;;
  wait)
    end=$(( $(date +%s) + $2 )); shift 2
    while (( $(date +%s) < end )); do
      for p in "$@"; do kill -0 "$p" 2>/dev/null || { echo "exited $p"; exit 0; }; done
      sleep 20
    done
    echo "check-in"
    ;;
  status)
    log=$2 pid=$3
    result=$(grep '^RESULT ' "$log" 2>/dev/null | tail -1 | sed 's/^RESULT //' || true)
    if [[ -f "$log.exit" ]]; then state=exited code=$(cat "$log.exit")
    elif kill -0 "$pid" 2>/dev/null; then state=running code=null
    else state=gone code=null
    fi
    jq -nc --arg state "$state" --argjson exit "$code" --arg result "$result" '{state: $state, exit: $exit, result: ($result | fromjson? // null)}'
    ;;
  *) echo "usage: giga-run.sh launch <log> -- <cmd...> | wait <seconds> <pid...> | status <log> <pid>" >&2; exit 1 ;;
esac
