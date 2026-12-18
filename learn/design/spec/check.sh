#!/usr/bin/env bash
# Model-check the specs. Every committed config must pass; every mutant in
# mutants/ must fail, and fail on the check its first line names
# ("expected to FAIL <Name>").
#
#   TLA2TOOLS=/path/to/tla2tools.jar ./check.sh [filter]
#
# filter is a substring of the config path (e.g. "Merge", "mutants/soc_").
# TLC runs in a temporary copy of this directory, so its states/ directory
# never lands in the repository. Exit status is non-zero if any config fails
# or any mutant passes or fails on the wrong check.
set -u
here=$(cd "$(dirname "$0")" && pwd)
jar=${TLA2TOOLS:?set TLA2TOOLS to the path of tla2tools.jar}
filter=${1:-}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -r "$here/." "$work/"

module_for() {
  case $(basename "$1") in
    SyncConvergence*|sync_*) echo MC_SyncConvergence ;;
    SyncProtocol*|proto_*)   echo SyncProtocol ;;
    MergeAlgebra*|merge_*)   echo MergeAlgebra ;;
    SocraticLesson*|soc_*)   echo MC_SocraticLesson ;;
    MasteryGating*|mg_*)     echo MC_MasteryGating ;;
    *) echo "no module for $1" >&2; return 1 ;;
  esac
}

run_tlc() { # cfg -> writes $work/<label>.log, returns TLC's exit code
  local cfg=$1 label=${1//\//_}
  ( cd "$work" && java -XX:+UseParallelGC -cp "$jar" tlc2.TLC -deadlock -workers auto \
      -cleanup -metadir "$work/states/$label" -config "$cfg" "$(module_for "$cfg")" \
      > "$work/$label.log" 2>&1 )
}

summary() { grep -E "^[0-9]+ states generated|depth of the complete|^Finished in" "$1" | sed 's/ at (.*//' | tr '\n' ' '; }

status=0
for cfg in $(cd "$work" && ls *.cfg mutants/*.cfg); do
  [[ -n $filter && $cfg != *"$filter"* ]] && continue
  label=${cfg//\//_}; log="$work/$label.log"
  if [[ $cfg == mutants/* ]]; then
    want=$(grep -o 'expected to FAIL [A-Za-z]*' "$work/$cfg" | head -1 | awk '{print $4}')
    run_tlc "$cfg"
    if grep -Eq "^Error: .*\\b$want\\b" "$log"; then
      echo "caught  $cfg ($want)"
    else
      echo "MISSED  $cfg: expected $want; got: $(grep -m1 '^Error:' "$log" || echo 'no error')"
      status=1
    fi
  else
    if run_tlc "$cfg" && grep -q "No error has been found" "$log"; then
      echo "pass    $cfg  $(summary "$log")"
    else
      echo "FAIL    $cfg: $(grep -m2 '^Error:' "$log" | tr '\n' ' ')"
      status=1
    fi
  fi
done
exit $status
