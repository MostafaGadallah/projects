#!/usr/bin/env bash
# Runs the suite for every project in this repository and prints one line per
# project. The README quotes a test count per project; this is the command that
# produces them. Pass project folder names to run only those.
#
#   scripts/test-all.sh                      # everything
#   scripts/test-all.sh ecommerce url-shortener-api
#
# Node 20 or newer. Each project needs its own `npm install` first.

set -u

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# project:server-folder[:client-or-mobile-folder that has its own tests]
projects=(
  "api-gateway-platform:server:client"
  "ecommerce:ecommerce-server:ecommerce-app"
  "event-management-platform:server:client"
  "social-media:server:client"
  "ai-customer-support:server:client"
  "ai-resume-analyzer:server:client"
  "api-monitoring:server"
  "delivery-tracking-app:server:mobile"
  "gym-management-ai:server:client"
  "learning-management-system:server:client"
  "job-application-tracker:server:client"
  "realtime-chat:server"
  "campus-companion:server"
  "url-shortener-api:."
  "project-management-app:."
  "expense-manager:mobile"
  "gadallah-school:."
)

selected=("$@")
want() {
  [ ${#selected[@]} -eq 0 ] && return 0
  local name
  for name in "${selected[@]}"; do [ "$name" = "$1" ] && return 0; done
  return 1
}

failed=()
for entry in "${projects[@]}"; do
  IFS=':' read -r project server_dir extra_dir <<<"$entry"
  want "$project" || continue
  dir="$root/$project/$server_dir"

  if [ ! -d "$dir/node_modules" ]; then
    printf '%-32s skipped: run npm install in %s\n' "$project" "${dir#"$root"/}"
    continue
  fi

  out="$(cd "$dir" && npm test 2>&1)"
  if [ $? -ne 0 ]; then
    printf '%-32s FAILED\n' "$project"
    printf '%s\n' "$out" | tail -20
    failed+=("$project")
    continue
  fi

  # Strip the colour codes vitest writes, then read the count.
  plain="$(printf '%s\n' "$out" | sed -E 's/\x1B\[[0-9;]*[a-zA-Z]//g')"
  # Jest prints "Tests: 75 passed, 75 total", vitest prints "Tests  40 passed
  # (40)", and the projects that use node:test print "# pass 43".
  count="$(printf '%s\n' "$plain" | grep -oE 'Tests[: ]+[0-9]+ passed' | head -1 | grep -oE '[0-9]+')"
  if [ -z "$count" ]; then
    count="$(printf '%s\n' "$plain" | grep -oE '^# pass [0-9]+' | head -1 | grep -oE '[0-9]+')"
  fi
  # api-monitoring prints its own summary line.
  if [ -z "$count" ]; then
    count="$(printf '%s\n' "$plain" | grep -oE 'TEST SUMMARY: [0-9]+ PASSED' | head -1 | grep -oE '[0-9]+')"
  fi
  printf '%-32s %s passed\n' "$project" "${count:-?}"

  # A client or mobile app with its own suite runs from its own folder.
  if [ -n "${extra_dir:-}" ]; then
    extra="$root/$project/$extra_dir"
    if [ -d "$extra/node_modules" ]; then
      extra_out="$(cd "$extra" && npm test 2>&1)"
      if [ $? -ne 0 ]; then
        printf '%-32s FAILED\n' "$project ($extra_dir)"
        printf '%s\n' "$extra_out" | tail -20
        failed+=("$project ($extra_dir)")
      else
        extra_plain="$(printf '%s\n' "$extra_out" | sed -E 's/\x1B\[[0-9;]*[a-zA-Z]//g')"
        extra_count="$(printf '%s\n' "$extra_plain" | grep -oE 'Tests[: ]+[0-9]+ passed' | head -1 | grep -oE '[0-9]+')"
        printf '%-32s %s passed\n' "$project ($extra_dir)" "${extra_count:-?}"
      fi
    fi
  fi
done

if [ ${#failed[@]} -gt 0 ]; then
  printf '\nnot green: %s\n' "${failed[*]}"
  exit 1
fi
