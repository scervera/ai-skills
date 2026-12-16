# Helpers for taking window screenshots on a Mac. Source it from bash, not zsh:
#   export WORK=<temporary folder> OUT=<folder for the finished shots>
#   source mac-shots.sh
# Builds shotkit into $WORK the first time. references/mac.md shows how to use these.
[ -n "${BASH_VERSION:-}" ] || { echo "mac-shots.sh: source it from bash" >&2; return 1; }
: "${WORK:?set WORK to a temporary folder}" "${OUT:?set OUT to the folder for the finished shots}"
_here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "$WORK" "$OUT"
shotkit="$WORK/shotkit"
if [ ! -x "$shotkit" ] || [ "$_here/shotkit.swift" -nt "$shotkit" ]; then
  swiftc -O "$_here/shotkit.swift" -o "$shotkit" || return 1
fi

_events() { osascript -e "tell application \"System Events\" to $1"; }

# front <app>: bring an app forward. (`tell application X to activate` can hang for minutes.)
front() { _events "set frontmost of process \"$1\" to true"; sleep 0.8; }

# key '<System Events command>': key 'keystroke "f" using command down', key 'key code 53' (Esc)
key() { _events "$1" > /dev/null; sleep 0.6; }

# menu <app> <menu> <item>: choose a menu item
menu() { osascript -e "tell application \"System Events\" to tell process \"$1\" to click menu item \"$3\" of menu \"$2\" of menu bar 1" > /dev/null; sleep 1.5; }

# place <app> <window title> <x> <y> <w> <h>: move and size a window, in points. Prints what it got.
place() {
  osascript -e "tell application \"System Events\" to tell process \"$1\"" \
    -e "set position of window \"$2\" to {$3, $4}" -e "set size of window \"$2\" to {$5, $6}" \
    -e "get {position, size} of window \"$2\"" -e "end tell"
  sleep 1
}

# sysdark true|false: switch the whole Mac between Dark and Light Mode
sysdark() { _events "tell appearance preferences to set dark mode to $1"; sleep 3; }

# save_state: record the display mode and the appearance, once. restore_state: put them back.
save_state() {
  [ -e "$WORK/state" ] && { echo "Already saved in $WORK/state"; return; }
  local mode dark auto
  mode="$("$shotkit" modes | head -1 | sed 's/ (current)//')"
  dark="$(_events 'tell appearance preferences to get dark mode')"
  auto="$(defaults read -g AppleInterfaceStyleSwitchesAutomatically 2> /dev/null || echo 0)"
  [ -n "$mode" ] && [ -n "$dark" ] || { echo "Couldn't read the display or appearance" >&2; return 1; }
  printf '%s\n%s\n%s\n' "$mode" "$dark" "$auto" > "$WORK/state"
  echo "Saved: display $mode, dark $dark, automatic $auto"
}
restore_state() {
  [ -e "$WORK/state" ] || { echo "Nothing saved in $WORK/state" >&2; return 1; }
  local mode dark auto
  { read -r mode; read -r dark; read -r auto; } < "$WORK/state"
  "$shotkit" display $mode || return 1
  [ "$(_events 'tell appearance preferences to get dark mode')" = "$dark" ] || sysdark "$dark"
  if [ "$auto" = 1 ]; then echo "Appearance was on Auto: check it in System Settings > Appearance"; fi
}

# _finish <file>: print the pixel size and make a small copy to look at, $WORK/view.png
_finish() {
  sips -g pixelWidth -g pixelHeight "$1" | awk -v f="$1" '/pixelWidth/{w=$2} /pixelHeight/{print f, w, "x", $2}'
  sips -Z 1500 "$1" --out "$WORK/view.png" > /dev/null
}

# shot <app> <window title or ""> <name>: capture one window, without its shadow, as $OUT/<name>.png
shot() {
  local id
  id="$("$shotkit" window "$1" "$2")" || return 1   # an empty id would make screencapture fail
  "$shotkit" park || return 1; sleep 0.7             # no tooltip or hover state in the picture
  [ "$("$shotkit" frontmost)" = "$1" ] || echo "Warning: $1 isn't in front, so its buttons may look inactive" >&2
  screencapture -o -x -l "$id" "$OUT/$3.png" || return 1
  _finish "$OUT/$3.png"
}

# shot_area <x> <y> <w> <h> <name>: capture part of the screen, for several windows together.
# Anything else on that part of the screen is in the picture too.
shot_area() {
  "$shotkit" park || return 1; sleep 0.7
  screencapture -x -R "$1,$2,$3,$4" "$OUT/$5.png" || return 1
  _finish "$OUT/$5.png"
}

# pair <app> <window title or ""> <name>: dark and light versions, through the system setting.
# If the app has its own Dark Mode switch, define look() { … } taking "dark" or "light".
pair() {
  local scheme
  for scheme in dark light; do
    if declare -F look > /dev/null; then look "$scheme"
    elif [ "$scheme" = dark ]; then sysdark true; else sysdark false; fi
    front "$1"; sleep "${WAIT:-2}"
    shot "$1" "$2" "$3-$scheme" || return 1
  done
}

# record <seconds> <name>: start a silent recording of the main display, with the pointer, in the
# background. Give it about 2 seconds before the action, then: wait $recording
record() {
  [ -e "$OUT/$2.mov" ] && { echo "$OUT/$2.mov exists; use another name" >&2; return 1; }
  screencapture -x -v -V "$1" -C "$OUT/$2.mov" &
  recording=$!
}
