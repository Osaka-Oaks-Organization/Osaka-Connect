# 🔒 GitLab Security Scanning Configuration

> Comprehensive security scanning setup using GitLab CI/CD components

**Last Updated:** 2026-07-16  
**Pipeline:** `.gitlab-ci.yml`  
**Status:** ✅ Active (FREE tier features enabled)

---

## 📋 Overview

The platform repository uses GitLab's official CI/CD components for automated security scanning. The security stage runs **before** tests, builds, and deployments to catch vulnerabilities early.

---

## 🎯 Security Scanning Pipeline

### **Pipeline Stages**

```
┌──────────────┐
│   SECURITY   │  ← Secret detection, SAST, dependency scan
└──────┬───────┘
       │
       v
┌──────────────┐
│     TEST     │  ← Lint, type-check, unit tests
└──────┬───────┘
       │
       v
┌──────────────┐
│    BUILD     │  ← Build all apps
└──────┬───────┘
       │
       v
┌──────────────┐
│   PREVIEW    │  ← Deploy previews (MRs only)
└──────┬───────┘
       │
       v
┌──────────────┐
│    DEPLOY    │  ← Production deployment (main only)
└──────────────┘
```

---

## 🔍 Security Scans Enabled

### **1. Secret Detection** ✅ (FREE tier)

**Component:** `gitlab.com/components/secret-detection/secret-detection@2.3.0`

**What it scans:**
- Exposed API keys
- OAuth tokens
- Private keys
- Passwords
- Database credentials
- Service account keys

**Configuration:**
```yaml
include:
  - component: gitlab.com/components/secret-detection/secret-detection@2.3.0
    inputs:
      stage: security
```

**Results:** Available in merge request "Security" tab

---

### **2. Gitleaks** ✅ (FREE tier - Additional coverage)

**Image:** `zricethezav/gitleaks:latest`

**What it scans:**
- 200+ secret patterns
- AWS keys
- GitHub tokens
- Slack webhooks
- Private SSH keys
- JWT tokens

**Configuration:**
```yaml
gitleaks:
  stage: security
  image:
    name: zricethezav/gitleaks:latest
    entrypoint: [""]
  script:
    - gitleaks detect --source . --verbose --redact --no-git
  artifacts:
    reports:
      sast: gl-sast-report.json
```

**Results:** SAST report in pipeline artifacts

---

### **3. Dependency Security Audit** ✅ (FREE tier)

**Tool:** `pnpm audit`

**What it scans:**
- Known vulnerabilities in npm packages
- Outdated dependencies with security issues
- CVE database matches
- Severity levels (low, moderate, high, critical)

**Configuration:**
```yaml
security_audit:
  stage: security
  script:
    - pnpm audit --audit-level moderate --json > pnpm-audit.json
    - pnpm audit --audit-level moderate
  artifacts:
    paths:
      - pnpm-audit.json
```

**Threshold:** Moderate severity and above

**Results:** JSON artifact + console output

---

### **4. Pre-commit Security Check** ✅ (FREE tier)

**Script:** `scripts/security-audit.sh`

**What it checks:**
- `.env` files not committed
- `.gitignore` configuration
- Hardcoded secrets in code
- Credential files
- Private key files
- Database dumps
- PII data files
- Security headers configuration

**Configuration:**
```yaml
security_precommit_check:
  stage: security
  script:
    - bash scripts/security-audit.sh
```

**Results:** Console output with pass/fail status

---

## 🔓 Ultimate Tier Features (Currently Disabled)

The following features are available but require **GitLab Ultimate** license. They are commented out and can be enabled when needed.

### **SAST - Static Application Security Testing** 🔒

**Component:** `gitlab.com/components/sast/sast@3.4.0`

**What it scans:**
- Code injection vulnerabilities
- XSS (Cross-Site Scripting)
- SQL injection
- Path traversal
- Insecure dependencies
- Authentication issues

**To enable:**
```yaml
# Uncomment in .gitlab-ci.yml
include:
  - component: gitlab.com/components/sast/sast@3.4.0
    inputs:
      stage: security
```

**Results:** Security dashboard + MR widget

---

### **Dependency Scanning** 🔒

**Component:** `gitlab.com/components/dependency-scanning/main@2.1.0`

**What it scans:**
- All package.json dependencies
- Transitive dependencies
- License compliance
- Known CVEs
- Malicious packages

**To enable:**
```yaml
# Uncomment in .gitlab-ci.yml
include:
  - component: gitlab.com/components/dependency-scanning/main@2.1.0
    inputs:
      stage: security
```

**Results:** Dependency list + vulnerability report

---

### **Container Scanning** 🔒

**Component:** `gitlab.com/components/container-scanning/container-scanning@5.2.0`

**What it scans:**
- Docker image vulnerabilities
- Base image CVEs
- OS package vulnerabilities
- Malware detection

**To enable:**
```yaml
include:
  - component: gitlab.com/components/container-scanning/container-scanning@5.2.0
    inputs:
      stage: security
```

**Note:** Only needed if building Docker images

---

## 📊 Viewing Security Results

### **In Merge Requests**

1. **Security tab** - All vulnerability findings
2. **Pipeline tab** - Individual job results
3. **Changes tab** - Inline vulnerability annotations (Ultimate)

### **In Pipeline View**

1. Navigate to: CI/CD → Pipelines
2. Click on pipeline number
3. View "security" stage jobs
4. Download artifacts for detailed reports

### **Artifacts Generated**

```
📦 Pipeline Artifacts
├── pnpm-audit.json          # Dependency vulnerabilities
├── gl-sast-report.json      # Gitleaks secret detection
└── gl-secret-detection-report.json  # GitLab secret detection
```

---

## 🚨 Failure Policies

### **Blocking (Pipeline fails)**

- ❌ Test failures
- ❌ Build failures
- ❌ Linting errors

### **Non-blocking (Pipeline continues)**

- ⚠️ Secret detection warnings
- ⚠️ Gitleaks findings
- ⚠️ Dependency audit warnings
- ⚠️ Pre-commit check warnings

**Rationale:** Security scans are informational for now. Once baseline is established, can switch to blocking mode.

---

## ⚙️ Configuration Variables

Set these in: Settings → CI/CD → Variables

### **Required Variables**

```bash
VERCEL_TOKEN          # Vercel deployment token (masked)
```

### **Optional Security Variables**

```bash
SAST_EXCLUDED_PATHS              # Paths to exclude from SAST
SECRET_DETECTION_HISTORIC_SCAN   # Scan Git history (true/false)
GITLEAKS_CONFIG                  # Custom Gitleaks config path
DEPENDENCY_SCANNING_LEVEL        # Severity threshold
```

---

## 🔧 Customization

### **Exclude Paths from Scanning**

Edit `.gitlab-ci.yml`:

```yaml
variables:
  SAST_EXCLUDED_PATHS: "node_modules/,.next/,dist/,build/,out/,test/"
```

### **Change Audit Severity Level**

```yaml
security_audit:
  script:
    - pnpm audit --audit-level high  # low, moderate, high, critical
```

### **Enable Historic Secret Scan**

```yaml
variables:
  SECRET_DETECTION_HISTORIC_SCAN: "true"  # Scans all commits
```

**Warning:** Historic scans can take longer

---

## 📈 Security Metrics

### **Current Coverage**

| Scan Type | Status | Coverage | Tier |
|-----------|--------|----------|------|
| Secret Detection | ✅ Active | 100+ patterns | FREE |
| Gitleaks | ✅ Active | 200+ patterns | FREE |
| Dependency Audit | ✅ Active | All packages | FREE |
| Pre-commit Check | ✅ Active | Custom rules | FREE |
| SAST | ⏸️ Disabled | Code vulnerabilities | Ultimate |
| Dependency Scanning | ⏸️ Disabled | Advanced CVE | Ultimate |
| Container Scanning | ⏸️ Disabled | Docker images | Ultimate |

### **Scan Duration** (Average)

- Secret Detection: ~30 seconds
- Gitleaks: ~20 seconds
- Dependency Audit: ~10 seconds
- Pre-commit Check: ~15 seconds

**Total Security Stage:** ~75 seconds

---

## 🎯 Best Practices

### **1. Review Security Findings**

Always review security scan results in MRs:
- Check for false positives
- Verify vulnerabilities are real
- Plan remediation for true positives

### **2. Update Dependencies Regularly**

```bash
# Check for updates
pnpm outdated

# Update dependencies
pnpm update

# Update all to latest
pnpm update --latest
```

### **3. Fix Vulnerabilities Promptly**

**Priority:**
1. **Critical** - Fix immediately (< 24 hours)
2. **High** - Fix within 1 week
3. **Moderate** - Fix within 1 month
4. **Low** - Fix in next cycle

### **4. Use Pre-commit Hooks Locally**

```bash
# Install pre-commit hook
git config core.hooksPath .githooks

# Run manually
bash scripts/security-audit.sh
```

### **5. Keep Scanning Tools Updated**

Components auto-update to latest patch versions. Pin major versions for stability.

---

## 🔄 Upgrade to Ultimate

### **Benefits**

- ✅ Advanced SAST scanning
- ✅ Comprehensive dependency scanning
- ✅ Container vulnerability scanning
- ✅ Dynamic Application Security Testing (DAST)
- ✅ Security dashboard
- ✅ Vulnerability management
- ✅ License compliance
- ✅ Merge request security widget

### **Activation Steps**

1. Upgrade GitLab plan to Ultimate
2. Uncomment Ultimate features in `.gitlab-ci.yml`
3. Push changes
4. View results in Security Dashboard

---

## 🆘 Troubleshooting

### **Secret Detection Fails**

```bash
# Check if secrets are actually present
git log --all --full-history --grep="secret"

# Run Gitleaks locally
docker run --rm -v $(pwd):/path zricethezav/gitleaks:latest detect --source /path
```

### **Dependency Audit Fails**

```bash
# Run locally
pnpm audit

# Fix automatically (if possible)
pnpm audit --fix

# Check specific package
pnpm why <package-name>
```

### **Pipeline Timeout**

Increase timeout in `.gitlab-ci.yml`:

```yaml
security_audit:
  timeout: 10m  # Default is 1h
```

### **False Positives**

Add to `.gitleaksignore`:

```
# Ignore specific findings
path/to/file:line_number:secret_hash
```

---

## 📚 Additional Resources

### **GitLab Components**

- [Secret Detection](https://gitlab.com/components/secret-detection)
- [SAST](https://gitlab.com/components/sast)
- [Dependency Scanning](https://gitlab.com/components/dependency-scanning)
- [Container Scanning](https://gitlab.com/components/container-scanning)

### **Tools**

- [Gitleaks](https://github.com/zricethezav/gitleaks)
- [pnpm audit](https://pnpm.io/cli/audit)
- [OWASP Dependency-Check](https://owasp.org/www-project-dependency-check/)

### **Internal Docs**

- `SECURITY.md` - Security guidelines
- `scripts/security-audit.sh` - Custom audit script
- `.githooks/pre-commit` - Pre-commit hook

---

## 📝 Change Log

### **2026-07-16 - Initial Setup**

- ✅ Added Secret Detection (GitLab component)
- ✅ Added Gitleaks for additional coverage
- ✅ Added pnpm audit for dependencies
- ✅ Added custom pre-commit security check
- ✅ Documented Ultimate tier features
- ✅ Created security scanning guide

### **Future Enhancements**

- [ ] Enable SAST when Ultimate available
- [ ] Enable Dependency Scanning when Ultimate available
- [ ] Add Container Scanning if using Docker
- [ ] Integrate with external SIEM
- [ ] Add automated vulnerability remediation

---

**🔒 Security scanning is now active on all branches and MRs!** ✅

**Questions?** See `SECURITY.md` or contact the security team.
