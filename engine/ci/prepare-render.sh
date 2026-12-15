#!/usr/bin/env bash
# Bounded dependencies: avoid a single slow Ubuntu mirror blocking all workers.
set -euo pipefail
mode="${1:-render}"
retry() {
  local label="$1"; shift
  local start=$SECONDS
  for attempt in 1 2; do
    echo "$label attempt $attempt (max 120s)"
    if timeout --kill-after=10s 120s "$@"; then
      echo "$label completed in $((SECONDS-start))s"
      return 0
    fi
    echo "::warning::$label attempt $attempt failed or timed out"
    if [ "$attempt" = 1 ]; then sleep 3; fi
  done
  return 1
}
start=$SECONDS
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  # The previous ubuntu-latest job spent 17 minutes downloading from azure.archive.
  # Prefer the official archive on the pinned LTS image; retain security sources.
  for file in /etc/apt/sources.list /etc/apt/sources.list.d/ubuntu.sources; do
    if [ -f "$file" ]; then
      sudo sed -i 's|azure.archive.ubuntu.com|archive.ubuntu.com|g' "$file"
    fi
  done
  retry FFmpeg bash -c '
    set -e
    sudo dpkg --configure -a
    # FFmpeg only needs Ubuntu repositories. Avoid unrelated third-party feeds.
    source=/etc/apt/sources.list.d/ubuntu.sources
    if [ ! -s "$source" ]; then source=/etc/apt/sources.list; fi
    test -s "$source"
    opts=(-o "Dir::Etc::sourcelist=$source" -o Dir::Etc::sourceparts=- -o Acquire::http::Timeout=15 -o Acquire::https::Timeout=15 -o Acquire::Retries=0)
    sudo apt-get "${opts[@]}" update
    sudo apt-get "${opts[@]}" install -y --no-install-recommends ffmpeg
  '
fi
ffmpeg -version | sed -n '1p'
ffprobe -version | sed -n '1p'
echo "FFmpeg setup seconds: $((SECONDS-start))"
if [ "$mode" = render ]; then
  start=$SECONDS
  retry npm npm ci --prefix engine --prefer-offline --no-audit --no-fund --fetch-retries=1 --fetch-timeout=30000
  echo "npm setup seconds: $((SECONDS-start))"
fi
