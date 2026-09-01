#!/bin/bash
set -euo pipefail

DRY_RUN="${DRY_RUN:-1}"

run() {
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "[dry-run] $*"
  else
    eval "$@"
  fi
}

echo "Scanning for installed Xcode..."

shopt -s nullglob
xcode_apps=(/Applications/Xcode*.app)
shopt -u nullglob

if [[ ${#xcode_apps[@]} -eq 0 ]]; then
  echo "No Xcode apps found in /Applications."
else
  for app in "${xcode_apps[@]}"; do
    echo "Found: $app"
    run "/bin/rm -rf \"$app\""
  done
fi

if [[ -d /Library/Developer/CommandLineTools ]]; then
  echo "Found: /Library/Developer/CommandLineTools"
  run "/bin/rm -rf /Library/Developer/CommandLineTools"
else
  echo "No CommandLineTools directory found."
fi

echo "Resetting xcode-select"
run "/usr/bin/xcode-select --reset || true"

echo "Done."
