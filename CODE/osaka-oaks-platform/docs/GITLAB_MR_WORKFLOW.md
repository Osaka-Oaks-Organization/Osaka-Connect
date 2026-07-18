# 🔄 GitLab Merge Request Workflow

> Guide for creating and managing merge requests in the platform monorepo

**Last Updated:** 2026-07-16

---

## 🎯 Quick Start

### **Create Merge Request**

**Your branch is ready!** Create MR here:

🔗 **https://gitlab.com/osaka-oaks-team/osaka-oaks-platform/-/merge_requests/new?merge_request%5Bsource_branch%5D=feature%2Fplatform-monorepo-setup**

---

## 📋 Current MR Details

### **Branch:** `feature/platform-monorepo-setup`

### **Changes Made:**

1. ✅ **Enhanced GitLab CI/CD Pipeline**
   - Added preview deployments for merge requests
   - Added pnpm caching for faster builds
   - Added code quality checks
   - Added environment URLs
   - Added cleanup jobs for preview environments

2. ✅ **Added MR Template**
   - Comprehensive checklist
   - Code quality guidelines
   - Security checks
   - Testing requirements

3. ✅ **Added CODEOWNERS**
   - Automatic reviewer assignment
   - Ownership by directory/file

---

## 🚀 Creating the Merge Request

### **Step 1: Open MR Creation Page**

Click the link above or manually:
1. Go to: https://gitlab.com/osaka-oaks-team/osaka-oaks-platform
2. Click **"Merge Requests"** → **"New merge request"**
3. **Source branch:** `feature/platform-monorepo-setup`
4. **Target branch:** `main` (or `master`)

---

### **Step 2: Fill in MR Details**

The template will auto-populate. Fill in:

**Title:**
```
feat: Enhanced GitLab CI/CD pipeline with MR support
```

**Description:** (template will guide you)
- ✅ Type of change: ✨ New feature, 🔧 Configuration change
- ✅ Changes made: CI/CD enhancements, MR workflow, CODEOWNERS
- ✅ Testing: CI pipeline validates automatically
- ✅ Checklists: Mark completed items

---

### **Step 3: Configure MR Settings**

**Assignee:** @osakaoaks (you)

**Reviewer:** (optional, or add team members)

**Labels:** (add if available)
- `enhancement`
- `ci-cd`
- `infrastructure`

**Milestone:** (optional)

**Delete source branch:** ✅ Check (recommended)

---

### **Step 4: Submit**

Click **"Create merge request"**

---

## 🔍 What Happens Next?

### **Automated CI/CD Pipeline**

When you create the MR, GitLab CI will automatically:

1. **Test Stage**
   - ✅ Run linting (`pnpm run lint`)
   - ✅ Run type checking (`pnpm run type-check`)
   - ✅ Run tests (`pnpm run test`)
   - ✅ Code quality checks

2. **Build Stage**
   - ✅ Build all apps
   - ✅ Generate artifacts

3. **Preview Stage** (for MRs only)
   - 🚀 Deploy preview for `nihongo` app
   - 🚀 Deploy preview for `veterans` app
   - 📝 Preview URLs in MR comments

4. **Deploy Stage** (main branch only)
   - Skipped for MRs
   - Runs only after merge to `main`

---

## 📊 CI/CD Pipeline Features

### **Caching**

```yaml
cache:
  key:
    files:
      - pnpm-lock.yaml
  paths:
    - .pnpm-store
    - node_modules/
```

**Benefit:** Faster builds (~50% reduction)

---

### **Preview Deployments**

For every MR, automatically deploy previews:

```yaml
preview:nihongo:
  only:
    - merge_requests
  script:
    - cd apps/nihongo
    - npx vercel --token=$VERCEL_TOKEN
  environment:
    name: preview/nihongo-$CI_COMMIT_REF_SLUG
```

**Preview URL:** Available in MR page and GitLab Environments

---

### **Production Deployments**

Only on `main` branch:

```yaml
deploy:nihongo:
  only:
    - main
  script:
    - npx vercel --prod --token=$VERCEL_TOKEN
  environment:
    name: production/nihongo
    url: https://shiritori.osakaoaks.org
```

---

## ✅ MR Checklist (from template)

### **Before Creating MR**

- [x] Code follows style guidelines
- [x] Self-review completed
- [x] Comments added for complex code
- [x] No hardcoded credentials
- [x] All tests pass locally

### **In MR Description**

- [ ] Clear description of changes
- [ ] Type of change selected
- [ ] Related issues linked
- [ ] Test steps documented
- [ ] Screenshots added (if UI changes)

### **Before Merging**

- [ ] All CI checks pass ✅
- [ ] Reviewer approved
- [ ] Conflicts resolved
- [ ] No open discussions
- [ ] Documentation updated

---

## 🛠️ Common MR Commands

### **Update Your Branch**

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform

# Get latest from main
git checkout main
git pull origin main

# Switch to your branch
git checkout feature/platform-monorepo-setup

# Rebase on main
git rebase main

# Push updated branch
git push --force-with-lease
```

---

### **Make Additional Changes**

```bash
# Make your changes
# ...

# Stage and commit
git add .
git commit -m "fix: address review comments"

# Push to same branch
git push
```

**Note:** MR updates automatically!

---

### **View MR Status**

```bash
# Check CI pipeline status
# Visit: https://gitlab.com/osaka-oaks-team/osaka-oaks-platform/-/merge_requests

# Or use GitLab CLI (if installed)
glab mr view
glab mr status
```

---

## 🎨 MR Template Features

### **Sections Included**

1. **Description** - What changed and why
2. **Type of Change** - Bug fix, feature, breaking, etc.
3. **Changes Made** - Bullet list of changes
4. **Related Issues** - Link to issues
5. **Testing** - Test steps and results
6. **Deployment Notes** - Special considerations
7. **Checklist** - Code quality, testing, docs, security
8. **Screenshots** - Before/after visuals
9. **Reviewer Guidelines** - Focus areas and questions

---

### **Usage Tips**

- Delete sections you don't need
- Check all applicable items
- Add screenshots for UI changes
- Link related issues
- Request specific reviewers
- Keep descriptions concise

---

## 🔐 CODEOWNERS

Automatic reviewer assignment by path:

```
# Apps
/apps/nihongo/ @osakaoaks

# Infrastructure
/.gitlab-ci.yml @osakaoaks

# Documentation
/docs/ @osakaoaks
```

**Benefit:** Right reviewers auto-assigned for each change

---

## 🚦 Merge Strategies

### **Merge Commit** (Default)

Preserves all commits and branch history.

```bash
git merge --no-ff feature/platform-monorepo-setup
```

---

### **Squash and Merge** (Recommended for features)

Combines all commits into one.

**Pros:**
- Clean main branch history
- Easy to revert features
- Clear feature boundaries

**Usage:** Select "Squash commits" in MR settings

---

### **Rebase and Merge** (For linear history)

Replays commits on top of main.

**Pros:**
- Linear history
- No merge commits
- Clean timeline

**Usage:** Select "Rebase" in MR settings

---

## 📈 Best Practices

### **MR Size**

- ✅ Keep MRs small (< 400 lines changed)
- ✅ Focus on single feature/fix
- ✅ Split large features into multiple MRs

### **Commit Messages**

Use conventional commits:

```bash
feat: add new feature
fix: resolve bug
docs: update documentation
chore: maintenance task
refactor: code improvement
test: add tests
style: formatting changes
perf: performance improvement
```

### **Branch Naming**

```bash
feature/descriptive-name
fix/issue-123-bug-description
chore/update-dependencies
docs/improve-readme
```

### **Reviews**

- Respond to all comments
- Mark resolved discussions
- Request re-review after changes
- Be respectful and constructive

---

## 🔄 MR Workflow Diagram

```
┌─────────────────┐
│  Create Branch  │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Make Changes   │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Commit & Push  │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Create MR      │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  CI/CD Runs     │◄─── Auto preview deployment
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Code Review    │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Address        │
│  Comments       │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Approval       │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Merge to Main  │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  Production     │◄─── Auto production deployment
│  Deployment     │
└─────────────────┘
```

---

## 🎯 Quick Reference

### **Create MR**
```
https://gitlab.com/osaka-oaks-team/osaka-oaks-platform/-/merge_requests/new?merge_request%5Bsource_branch%5D=feature%2Fplatform-monorepo-setup
```

### **View All MRs**
```
https://gitlab.com/osaka-oaks-team/osaka-oaks-platform/-/merge_requests
```

### **View CI/CD Pipelines**
```
https://gitlab.com/osaka-oaks-team/osaka-oaks-platform/-/pipelines
```

### **View Environments**
```
https://gitlab.com/osaka-oaks-team/osaka-oaks-platform/-/environments
```

---

## 🆘 Troubleshooting

### **CI Pipeline Failing**

```bash
# Run checks locally first
cd /Users/m1876041/Documents/MYHOME/CODE/platform

pnpm run lint          # Check linting
pnpm run type-check    # Check TypeScript
pnpm run test          # Run tests
pnpm run build         # Build apps
```

### **Merge Conflicts**

```bash
git checkout main
git pull origin main
git checkout feature/platform-monorepo-setup
git rebase main

# Resolve conflicts in editor
git add .
git rebase --continue
git push --force-with-lease
```

### **Preview Deployment Failed**

Check:
1. `VERCEL_TOKEN` is set in GitLab CI/CD variables
2. Vercel projects exist
3. Apps build successfully locally

---

## 📚 Related Docs

- **Platform Setup:** `docs/PLATFORM_SETUP_GUIDE.md`
- **Vercel CLI:** `docs/VERCEL_DASHBOARD_TO_CLI_MAPPING.md`
- **Project Inventory:** `docs/PROJECT_INVENTORY.md`

---

**Ready to create your MR!** Click the link above 🚀
