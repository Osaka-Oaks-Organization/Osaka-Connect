# VeteransConnect — local CI mirrors .gitlab-ci.yml
# Usage:
#   make ci          # full gate before push
#   make ci-quick    # lint + typecheck + unit (pre-push)
#   make ci-docker   # same jobs inside Docker
#   make ci-live     # live app smoke on :3003

.PHONY: help ci ci-quick ci-docker ci-live check-depth lint typecheck test coverage build smoke clean-artifacts artifacts

NPM ?= npm run
COMPOSE_CI := docker compose -f docker-compose.ci.yml
ARTIFACTS := artifacts

help:
	@echo "VeteransConnect CI (local = GitLab jobs)"
	@echo "  make ci           lint + format + typecheck + unit + artifacts"
	@echo "  make ci-quick     typecheck + unit (fast pre-push)"
	@echo "  make ci-docker    run ci-quick inside Docker"
	@echo "  make ci-live      health + smoke against Docker live (:3003)"
	@echo "  make artifacts    collect junit/coverage into ./artifacts"
	@echo ""
	@echo "Before push:  git pull --rebase origin main && make ci"

ci-quick: check-depth typecheck test
	@echo "✅ ci-quick passed"

ci: check-depth lint typecheck test artifacts
	@echo "✅ ci passed — safe to push (after pull --rebase)"

check-depth:
	npm run check:depth

lint:
	npm run lint
	npm run format:check

typecheck:
	npm run type-check

test:
	npm run test:ci

coverage:
	npm run test:coverage

build:
	npm run build

artifacts:
	@mkdir -p $(ARTIFACTS)
	@test -f junit.xml && cp junit.xml $(ARTIFACTS)/ || true
	@test -d coverage && cp -R coverage $(ARTIFACTS)/ || true
	@echo "📦 Artifacts in $(ARTIFACTS)/"
	@ls -la $(ARTIFACTS) 2>/dev/null || true

clean-artifacts:
	rm -rf $(ARTIFACTS) junit.xml coverage

ci-docker:
	$(COMPOSE_CI) run --rm ci
	@echo "✅ ci-docker passed"

ci-live:
	@./scripts/ci-live.sh
