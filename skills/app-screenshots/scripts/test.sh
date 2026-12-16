#!/usr/bin/env bash
# Tests the scripts with throwaway pages and windows, in a temporary folder that it deletes.
#   scripts/test.sh [--mac] [--project <folder with playwright and sharp installed>]
# --mac also opens a small test window for a few seconds and moves the pointer. It doesn't change
# the display or the appearance, so those two stay untested. Without --project, Playwright and
# sharp are installed into the temporary folder (and Chromium, if it isn't on this computer).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
mac=""; project=""
while [ $# -gt 0 ]; do
  case "$1" in
    --mac) mac=1 ;;
    --project) project="$(cd "$2" && pwd)"; shift ;;
    *) echo "Unknown option $1"; exit 2 ;;
  esac
  shift
done
work="$(mktemp -d)"
server=""; window=""
cleanup() {
  for pid in $server $window; do kill "$pid" 2> /dev/null && wait "$pid" 2> /dev/null || true; done
  rm -rf "${work:?}"
}
trap cleanup EXIT
fail() { echo "FAIL  $1"; exit 1; }
refuses() { local what="$1"; shift; if "$@" > "$work/log" 2>&1; then cat "$work/log"; fail "$what"; fi; }

bash -n "$here/mac-shots.sh"
for f in "$here"/*.mjs "$here"/../assets/*.mjs; do node --check "$f"; done

echo "== web"
if [ -z "$project" ]; then
  project="$work/project"; mkdir "$project"
  (cd "$project" && npm init -y > /dev/null && npm i --silent playwright sharp && npx playwright install chromium > /dev/null)
fi
mkdir "$work/site"
cat > "$work/site/index.html" <<'H'
<!doctype html><title>Test</title><meta name="viewport" content="width=device-width">
<style>:root{color-scheme:light dark}body{font:16px sans-serif;background:light-dark(#fff,#111)}</style>
<button id="b" onclick="document.body.append('Opened')">Open</button><p id="t"></p>
<div class="animate-spin" style="width:9px;height:9px"></div>
<script>t.textContent="theme "+localStorage.theme;setTimeout(()=>document.querySelector(".animate-spin").remove(),1200)</script>
H
echo '<!doctype html><title>x</title><img src="/missing.png" width="50" height="50">' > "$work/site/broken.html"
node -e '
  const http=require("http"),fs=require("fs"),dir=process.argv[1];
  const s=http.createServer((q,r)=>{const f=dir+(q.url==="/"?"/index.html":q.url);if(!fs.existsSync(f)){r.writeHead(404);return r.end("no")}r.writeHead(200,{"content-type":"text/html"});r.end(fs.readFileSync(f))});
  s.listen(0,"127.0.0.1",()=>fs.writeFileSync(dir+"/../port",String(s.address().port)))' "$work/site" &
server=$!
for _ in $(seq 50); do [ -s "$work/port" ] && break; sleep 0.1; done
cat > "$work/screens.mjs" <<J
export default {
  baseURL: "http://127.0.0.1:$(cat "$work/port")",
  setup: (c, { scheme }) => c.addInitScript((t) => { localStorage.theme = t }, scheme),
  forbid: ["opened"],
  screens: [
    { name: "home", path: "/", prepare: async (p) => {
        if (await p.locator(".animate-spin").count()) throw new Error("didn't wait for the spinner") } },
    { name: "phone", path: "/", device: "phone" },
    { name: "private", path: "/", prepare: (p) => p.getByRole("button", { name: "Open" }).click() },
    { name: "broken", path: "/broken.html" },
    { name: "gone", path: "/nothing" },
  ],
};
J
cd "$project"
node "$here/web-shots.mjs" "$work/screens.mjs" --out "$work/web" --only home,phone --controls > "$work/log" || { cat "$work/log"; fail "web-shots"; }
grep -q "button: Open" "$work/log" || fail "--controls didn't list the button"
node "$here/check-shots.mjs" "$work/web" > "$work/log" || { cat "$work/log"; fail "check-shots refused good shots"; }
grep -q "home-dark.png  2560 x 1600" "$work/log" && grep -q "phone-light.png  1170 x 2532" "$work/log" || fail "wrong sizes"
cmp -s "$work/web/home-dark.png" "$work/web/home-light.png" && fail "dark and light are the same"
for name in private broken gone; do
  refuses "web-shots accepted '$name'" node "$here/web-shots.mjs" "$work/screens.mjs" --out "$work/bad" --only "$name" --scheme dark
  [ -f "$work/bad/$name-dark.PROBLEM.png" ] && [ ! -f "$work/bad/$name-dark.png" ] || fail "'$name' wasn't marked as a problem"
done
refuses "check-shots accepted failed shots" node "$here/check-shots.mjs" "$work/bad"
sed 's|http://127.0.0.1:[0-9]*|https://app.example.com|' "$work/screens.mjs" > "$work/remote.mjs"
refuses "web-shots accepted a remote server" node "$here/web-shots.mjs" "$work/remote.mjs" --out "$work/bad"
echo "ok    web-shots and check-shots"

echo '{ "close": { "from": "home", "left": 10, "top": 10, "width": 600, "height": 400 } }' > "$work/crops.json"
node "$here/import-shots.mjs" "$work/web" "$work/assets" --crops "$work/crops.json" home close > "$work/log"
grep -q "home-dark.webp  2560 x 1600" "$work/log" && grep -q "close-light.webp  600 x 400" "$work/log" || { cat "$work/log"; fail "import-shots"; }
refuses "import-shots accepted a missing shot" node "$here/import-shots.mjs" "$work/web" "$work/assets" nothing
echo "ok    import-shots"

if [ "$(uname)" = Darwin ]; then
  echo "== mac"
  export WORK="$work/mac" OUT="$work/mac-out"
  source "$here/mac-shots.sh"
  refuses "found a window that isn't there" "$shotkit" window "No Such App"
  refuses "accepted an impossible display mode" "$shotkit" display 1 1 1
  refuses "accepted letters as coordinates" "$shotkit" click a b
  "$shotkit" modes | head -1 | grep -q "(current)" || fail "modes"
  echo "ok    shotkit builds and refuses bad input"
  if [ -n "$mac" ]; then
    "$shotkit" check || fail "give the app that runs this both permissions, then try again"
    swiftc "$here/tests/window.swift" -o "$work/ShotTest"
    "$work/ShotTest" & window=$!
    sleep 2
    place ShotTest "Presses 0" 300 200 500 400 > "$work/log"
    grep -q "300, 200, 500, 400" "$work/log" || { cat "$work/log"; fail "place"; }
    "$shotkit" press ShotTest "Press Me" > /dev/null; sleep 0.5
    "$shotkit" window ShotTest "Presses 1" > /dev/null || fail "press"
    read -r x y w h <<< "$("$shotkit" ax ShotTest "press me" | cut -f3)"
    was="$("$shotkit" pointer)"
    front ShotTest
    "$shotkit" click $((x + w / 2)) $((y + h / 2)); sleep 0.5
    "$shotkit" window ShotTest "Presses 2" > /dev/null || fail "ax or click"
    shot ShotTest "Presses 2" test-dark > "$work/log" || fail "shot"
    "$shotkit" move $was
    grep -Eq " (1000 x 800|500 x 400)$" "$work/log" || { cat "$work/log"; fail "the capture isn't just the window"; }
    save_state > /dev/null && restore_state > "$work/log" || { cat "$work/log"; fail "save_state or restore_state"; }
    echo "ok    place, press, ax, click, shot, save_state"
  else
    echo "skip  the test window (add --mac)"
  fi
fi
echo "All passed"
