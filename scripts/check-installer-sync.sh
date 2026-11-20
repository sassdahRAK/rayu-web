#!/usr/bin/env bash
# Verify rayu-web/public/install.{sh,ps1} match canonical rayucode-v2/scripts/install.{sh,ps1}.
set -euo pipefail

web_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
v2_dir="${RAYU_V2_DIR:-$web_dir/../rayucode-v2}"

status=0
for f in install.sh install.ps1; do
  if [ ! -f "$v2_dir/scripts/$f" ]; then
    echo "MISSING  $v2_dir/scripts/$f" >&2
    status=1
    continue
  fi
  if cmp -s "$web_dir/public/$f" "$v2_dir/scripts/$f"; then
    echo "OK       public/$f matches rayucode-v2/scripts/$f"
  else
    echo "DRIFT    public/$f differs from rayucode-v2/scripts/$f" >&2
    status=1
  fi
done

for f in install-rayu-legacy.sh install-rayu-legacy.ps1; do
  if [ -f "$web_dir/public/$f" ]; then
    echo "OK       public/$f present"
  else
    echo "MISSING  public/$f" >&2
    status=1
  fi
done

exit "$status"
