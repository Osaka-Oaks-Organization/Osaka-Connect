#!/usr/bin/env bash
#
# scrub-secrets.sh — purge committed secrets from osaka-oaks-project history.
#
# READ THIS BEFORE RUNNING:
#   1. This rewrites git history. Every commit SHA after the first purged
#      commit changes. Anyone with a clone must re-clone.
#   2. ROTATE THE CREDENTIALS FIRST. History rewriting does not un-leak a key
#      that was public on gitlab.com. Treat every value below as compromised.
#   3. Default mode is a DRY RUN. Nothing is modified until you pass --apply.
#   4. Pushing is a separate, explicit step: --push. Never bundled with --apply.
#
# Usage:
#   ./scrub-secrets.sh                 # dry run: show what would be purged
#   ./scrub-secrets.sh --apply         # rewrite local history (backup made first)
#   ./scrub-secrets.sh --apply --push  # rewrite, then force-push all refs
#   ./scrub-secrets.sh --verify        # post-rewrite check that paths are gone
#
set -euo pipefail

# ---------------------------------------------------------------------------
# Paths to purge from ALL refs and ALL history.
# Verified present in gitlab.com/osakaoaks/osaka-oaks-project as of 2026-08-14.
# ---------------------------------------------------------------------------

# --- branch: master -------------------------------------------------------
# .env.local.backup        54 keys; 4 live provider API keys
#                          (OPENAI_API_KEY, CLAUDE_API_KEY, GEMINI_API_KEY,
#                           OLLAMA_API_KEY). Not matched by the .gitignore
#                          rule `.env.local` because of the .backup suffix.
# .history/                86 VS Code Local History files, incl. 12 timestamped
#                          .env_*.local snapshots carrying DATABASE_PASSWORD.
#
# --- branch: main ---------------------------------------------------------
# .key-backup/             Contains private.pem.exposed-20260805164831, a
#                          1623-byte `-----BEGIN PRIVATE KEY-----` block.
#                          The filename asserts a known exposure on 2026-08-05.
#                          Almost certainly the login.gov / Okta signing key.
# scripts/__pycache__/     Compiled add_credentials.py bytecode; strings in a
#                          .pyc can retain literals. Junk regardless.

PURGE_PATHS=(
  ".env.local.backup"
)

PURGE_GLOBS=(
  ".history/*"
  ".key-backup/*"
  "*.pem"
  "*.p12"
  "*.pfx"
  "*.key"
  "scripts/__pycache__/*"
)

# Explicitly KEPT (public material, safe to retain):
#   public.crt, .key-backup/public.crt.old-*  -> public certificates
#   .env.example, .env.template               -> placeholders only (verified)
# Note: the *.pem and *.key globs above will also remove public.crt.old if it
# is ever renamed to .pem. Review the dry-run output before applying.

# ---------------------------------------------------------------------------

MODE="dry"
DO_PUSH=0
for arg in "$@"; do
  case "$arg" in
    --apply)  MODE="apply" ;;
    --push)   DO_PUSH=1 ;;
    --verify) MODE="verify" ;;
    -h|--help) sed -n '2,25p' "$0"; exit 0 ;;
    *) echo "unknown flag: $arg" >&2; exit 2 ;;
  esac
done

die() { echo "ERROR: $*" >&2; exit 1; }
say() { printf '\n\033[1m==> %s\033[0m\n' "$*"; }

# --- preflight -------------------------------------------------------------
git rev-parse --git-dir >/dev/null 2>&1 || die "not inside a git repository"

REPO_ROOT="$(git rev-parse --show-toplevel)"
cd "$REPO_ROOT"

case "$(git remote get-url origin 2>/dev/null || echo none)" in
  *osaka-oaks-project*) ;;
  *) die "origin does not look like osaka-oaks-project. Refusing to run." ;;
esac

command -v git-filter-repo >/dev/null 2>&1 \
  || die "git-filter-repo not found. Install: pip install git-filter-repo"

# --- verify mode -----------------------------------------------------------
if [[ "$MODE" == "verify" ]]; then
  say "Verifying purged paths are absent from all history"
  FAIL=0
  for p in "${PURGE_PATHS[@]}" "${PURGE_GLOBS[@]}"; do
    HITS="$(git log --all --full-history --oneline -- "$p" | head -5)"
    if [[ -n "$HITS" ]]; then
      echo "  STILL PRESENT: $p"
      echo "$HITS" | sed 's/^/      /'
      FAIL=1
    else
      echo "  clean: $p"
    fi
  done
  say "Scanning full history with gitleaks (if installed)"
  if command -v gitleaks >/dev/null 2>&1; then
    gitleaks detect --source . --redact --verbose || FAIL=1
  else
    echo "  gitleaks not installed; skipping. (brew install gitleaks)"
  fi
  [[ $FAIL -eq 0 ]] && say "VERIFIED CLEAN" || say "ISSUES REMAIN — see above"
  exit $FAIL
fi

# --- dry run ---------------------------------------------------------------
say "Repository: $REPO_ROOT"
echo "Branches present:"
git for-each-ref --format='  %(refname:short)  %(committerdate:short)' refs/heads refs/remotes

say "Commits touching each target path (dry run)"
TOTAL=0
for p in "${PURGE_PATHS[@]}" "${PURGE_GLOBS[@]}"; do
  N="$(git log --all --full-history --oneline -- "$p" | wc -l | tr -d ' ')"
  printf '  %-32s %s commit(s)\n' "$p" "$N"
  TOTAL=$((TOTAL + N))
done
echo "  ---"
echo "  $TOTAL commit-path pairs would be rewritten."

if [[ "$MODE" == "dry" ]]; then
  cat <<'EOF'

DRY RUN COMPLETE. Nothing was modified.

Before you run with --apply, confirm you have done these, in order:
  [ ] Revoked/rotated OPENAI_API_KEY   (platform.openai.com -> API keys)
  [ ] Revoked/rotated CLAUDE_API_KEY   (console.anthropic.com -> API keys)
  [ ] Revoked/rotated GEMINI_API_KEY   (aistudio.google.com -> API keys)
  [ ] Revoked/rotated OLLAMA_API_KEY
  [ ] Re-keyed the login.gov / Okta signing cert and uploaded the new public
      cert to the login.gov partner dashboard + Okta admin
      (you already have scripts/rotate-okta-client-secret.py on main)
  [ ] Rotated DATABASE_PASSWORD if that local value was ever reused elsewhere
  [ ] Set project visibility to Private:
      Settings -> General -> Visibility, project features, permissions
  [ ] Told any collaborator to stop pushing until the rewrite lands

Then:  ./scrub-secrets.sh --apply
EOF
  exit 0
fi

# --- apply -----------------------------------------------------------------
say "Safety checks"
[[ -z "$(git status --porcelain)" ]] || die "working tree is dirty. Commit or stash first."

BACKUP="../osaka-oaks-project-backup-$(date +%Y%m%d%H%M%S).git"
say "Creating mirror backup at $BACKUP"
git clone --mirror . "$BACKUP"
echo "  Backup complete. To restore: git clone $BACKUP"

say "Fetching all refs so every branch gets rewritten"
git fetch --all --tags --prune

FR_ARGS=()
for p in "${PURGE_PATHS[@]}"; do FR_ARGS+=(--path "$p"); done
for g in "${PURGE_GLOBS[@]}"; do FR_ARGS+=(--path-glob "$g"); done

say "Running git filter-repo (invert-paths)"
echo "  git filter-repo --invert-paths ${FR_ARGS[*]} --force"
git filter-repo --invert-paths "${FR_ARGS[@]}" --force

say "Re-adding origin (filter-repo strips remotes by design)"
git remote add origin git@gitlab.com:osakaoaks/osaka-oaks-project.git 2>/dev/null \
  || git remote set-url origin git@gitlab.com:osakaoaks/osaka-oaks-project.git

say "Closing the gitignore gap that let these through"
{
  echo ''
  echo '# --- added by scrub-secrets.sh ---'
  echo '# .env.local did not match .env.local.backup; be explicit.'
  echo '.env*.backup'
  echo '*.backup'
  echo '.history/'
  echo '.key-backup/'
  echo '*.pem'
  echo '*.p12'
  echo '*.pfx'
  echo '__pycache__/'
  echo '!public.crt'
} >> .gitignore
git add .gitignore
git commit -m "chore(security): harden gitignore after history scrub" || true

say "Untracking anything still in the index"
git rm -r --cached .history .key-backup .env.local.backup 2>/dev/null || true
git commit -m "chore(security): untrack secret-bearing paths" || true

say "LOCAL REWRITE COMPLETE"
echo "Run  ./scrub-secrets.sh --verify  before pushing."

if [[ $DO_PUSH -eq 1 ]]; then
  say "Force-pushing all refs to origin"
  read -r -p "This overwrites remote history irreversibly. Type REWRITE to continue: " CONFIRM
  [[ "$CONFIRM" == "REWRITE" ]] || die "aborted"
  git push origin --force --all
  git push origin --force --tags
  say "PUSHED"
  cat <<'EOF'

Post-push, still to do by hand:
  - GitLab caches old objects. Open a support request, or wait for the
    housekeeping GC, if you need the unreachable blobs purged server-side:
    Settings -> Repository -> Housekeeping -> Run housekeeping
  - Delete any merge request that shows the old diffs (MR !1 references
    pipelines on the pre-rewrite SHAs).
  - Every collaborator must re-clone. `git pull` will not recover.
EOF
else
  echo
  echo "Not pushed. When ready:  ./scrub-secrets.sh --push"
fi
