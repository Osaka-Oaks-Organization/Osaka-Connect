#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_NAME="${APP_NAME:-XcodeInstaller}"
BUNDLE_ID="${BUNDLE_ID:-com.myhome.xcodeinstaller}"
VERSION="${VERSION:-1.0.0}"
BUILD_NUMBER="${BUILD_NUMBER:-$(date +%Y%m%d%H%M%S)}"
MIN_OS="${MIN_OS:-13.0}"
INSTALL_LOCATION="${INSTALL_LOCATION:-/Applications}"
OUTPUT_DIR="${OUTPUT_DIR:-$ROOT_DIR/dist}"
SIGNING_IDENTITY="${SIGNING_IDENTITY:--}"
PKG_SIGNING_IDENTITY="${PKG_SIGNING_IDENTITY:-}"
CREATE_DMG="${CREATE_DMG:-0}"
SKIP_BUILD="${SKIP_BUILD:-0}"
BUILD_PKG=1
BUILD_DMG="${CREATE_DMG}"

APP_BUNDLE="$OUTPUT_DIR/$APP_NAME.app"
PKG_ROOT="$OUTPUT_DIR/pkg-root"
PKG_PATH="$OUTPUT_DIR/$APP_NAME.pkg"
DMG_PATH="$OUTPUT_DIR/$APP_NAME.dmg"
BIN_DIR=""
BIN_PATH=""

log() {
  printf '\n[%s] %s\n' "$(date '+%H:%M:%S')" "$1"
}

usage() {
  cat <<EOF
Usage:
  ./package-for-jamf.sh                Build app + pkg
  ./package-for-jamf.sh --pkg          Build app + pkg
  ./package-for-jamf.sh --dmg          Build app + dmg
  ./package-for-jamf.sh --all          Build app + pkg + dmg
  ./package-for-jamf.sh --pkg --dmg    Build app + pkg + dmg

Optional environment overrides:
  APP_NAME
  BUNDLE_ID
  VERSION
  BUILD_NUMBER
  MIN_OS
  OUTPUT_DIR
  SIGNING_IDENTITY
  PKG_SIGNING_IDENTITY
  CREATE_DMG=1
  SKIP_BUILD=1
EOF
}

parse_args() {
  local pkg_selected=0
  local dmg_selected=0

  while [[ $# -gt 0 ]]; do
    case "$1" in
      --pkg)
        pkg_selected=1
        ;;
      --dmg)
        dmg_selected=1
        ;;
      --all)
        pkg_selected=1
        dmg_selected=1
        ;;
      -h|--help)
        usage
        exit 0
        ;;
      *)
        echo "Unknown argument: $1" >&2
        usage >&2
        exit 1
        ;;
    esac
    shift
  done

  if [[ $pkg_selected -eq 0 && $dmg_selected -eq 0 ]]; then
    BUILD_PKG=1
    BUILD_DMG="${CREATE_DMG}"
  else
    BUILD_PKG=$pkg_selected
    BUILD_DMG=$dmg_selected
  fi
}

require_tool() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required tool: $1" >&2
    exit 1
  fi
}

build_release_binary() {
  if [[ "$SKIP_BUILD" == "1" ]]; then
    log "Skipping release build because SKIP_BUILD=1"
    return
  fi

  log "Building release binary with SwiftPM"
  swift build -c release --product "$APP_NAME"
}

resolve_binary_path() {
  BIN_DIR="$(swift build -c release --show-bin-path)"
  BIN_PATH="$BIN_DIR/$APP_NAME"

  if [[ ! -x "$BIN_PATH" ]]; then
    echo "Could not find built product at $BIN_PATH" >&2
    exit 1
  fi
}

prepare_output() {
  log "Preparing output directory at $OUTPUT_DIR"
  rm -rf "$OUTPUT_DIR"
  mkdir -p "$APP_BUNDLE/Contents/MacOS" "$APP_BUNDLE/Contents/Resources" "$PKG_ROOT"
}

write_info_plist() {
  cat > "$APP_BUNDLE/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>en</string>
    <key>CFBundleDisplayName</key>
    <string>$APP_NAME</string>
    <key>CFBundleExecutable</key>
    <string>$APP_NAME</string>
    <key>CFBundleIdentifier</key>
    <string>$BUNDLE_ID</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>$APP_NAME</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>$VERSION</string>
    <key>CFBundleVersion</key>
    <string>$BUILD_NUMBER</string>
    <key>LSApplicationCategoryType</key>
    <string>public.app-category.developer-tools</string>
    <key>LSMinimumSystemVersion</key>
    <string>$MIN_OS</string>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSSupportsAutomaticTermination</key>
    <false/>
    <key>NSSupportsSuddenTermination</key>
    <false/>
</dict>
</plist>
EOF
}

assemble_app_bundle() {
  log "Assembling app bundle"
  cp "$BIN_PATH" "$APP_BUNDLE/Contents/MacOS/$APP_NAME"
  chmod 755 "$APP_BUNDLE/Contents/MacOS/$APP_NAME"
  write_info_plist
}

sign_app_bundle() {
  log "Signing app bundle with identity: $SIGNING_IDENTITY"
  codesign --force --deep --sign "$SIGNING_IDENTITY" "$APP_BUNDLE"
}

build_pkg() {
  if [[ "$BUILD_PKG" != "1" ]]; then
    return
  fi

  log "Creating installer package"
  cp -R "$APP_BUNDLE" "$PKG_ROOT/"

  if [[ -n "$PKG_SIGNING_IDENTITY" ]]; then
    pkgbuild \
      --root "$PKG_ROOT" \
      --identifier "$BUNDLE_ID" \
      --version "$VERSION" \
      --install-location "$INSTALL_LOCATION" \
      --sign "$PKG_SIGNING_IDENTITY" \
      "$PKG_PATH"
  else
    pkgbuild \
      --root "$PKG_ROOT" \
      --identifier "$BUNDLE_ID" \
      --version "$VERSION" \
      --install-location "$INSTALL_LOCATION" \
      "$PKG_PATH"
  fi
}

build_dmg() {
  if [[ "$BUILD_DMG" != "1" ]]; then
    return
  fi

  log "Creating DMG"
  hdiutil create \
    -volname "$APP_NAME" \
    -srcfolder "$APP_BUNDLE" \
    -ov \
    -format UDZO \
    "$DMG_PATH"
}

print_summary() {
  local pkg_summary=""
  local dmg_summary=""
  local jamf_summary=""

  if [[ "$BUILD_PKG" == "1" ]]; then
    pkg_summary="- Package:    $PKG_PATH"
    jamf_summary=$(cat <<EOF
Recommended Jamf workflow:
1. Upload $PKG_PATH to Jamf Admin / Jamf Pro.
2. Create a Self Service policy that installs the package.
3. Scope the policy to your target Macs.
4. Use Self Service or a policy URL to let users install the app.
EOF
)
  fi

  if [[ "$BUILD_DMG" == "1" ]]; then
    dmg_summary="- DMG:        $DMG_PATH"
  fi

  cat <<EOF

Created artifacts:
- App bundle: $APP_BUNDLE
$pkg_summary
$dmg_summary

$jamf_summary
Optional environment overrides:
- APP_NAME
- BUNDLE_ID
- VERSION
- BUILD_NUMBER
- MIN_OS
- OUTPUT_DIR
- SIGNING_IDENTITY        (defaults to ad-hoc '-'; set a real Developer ID to sign properly)
- PKG_SIGNING_IDENTITY    (optional signing identity for pkgbuild)
- CREATE_DMG=1            (default DMG output when no flags are passed)
- SKIP_BUILD=1            (reuse an existing release build)
EOF
}

main() {
  parse_args "$@"

  require_tool swift
  require_tool codesign

  if [[ "$BUILD_PKG" == "1" ]]; then
    require_tool pkgbuild
  fi

  if [[ "$BUILD_DMG" == "1" ]]; then
    require_tool hdiutil
  fi

  build_release_binary
  resolve_binary_path
  prepare_output
  assemble_app_bundle
  sign_app_bundle
  build_pkg
  build_dmg
  print_summary
}

main "$@"
