# Path to Production Runbook

Complete workflow for moving code from development to production with integrated security scanning and approval gates.

**Based on:** GitLab CI/CD Official Documentation  
**Last Updated:** 2026-07-14  
**Version:** 1.0

## 📋 Overview

**Purpose:** Define a repeatable, secure pipeline that moves code from a developer's branch through automated testing and scanning into production, with approval gates protecting sensitive environments.

**Pipeline Stages:**
1. Build
2. Test
3. Scan (Security Gates)
4. Deploy to Staging
5. Deploy to Production (Approval Required)

**Key Security Gates:**
- SAST (Static Application Security Testing)
- Dependency Scanning
- Container Scanning
- DAST (Dynamic Application Security Testing)

## 🎯 Quick Reference

| Stage | What Happens | Blocking? | Required Approval |
|-------|-------------|-----------|-------------------|
| Build | Compile/build artifacts | ✓ Yes | None |
| Test | Unit/integration tests + lint | ✓ Yes | None |
| Scan | SAST, dependency, container, DAST | ✓ Yes | None |
| Staging Deploy | Auto-deploy to staging | ⚠️ Non-blocking | None |
| Production Deploy | Manual deploy to prod | ✓ Yes | ✓ Required |

## 📚 Stage-by-Stage Guide

### Stage 1: Source Control Setup

**Protected Branches:**
```
Settings → Repository → Branch rules
```

**Configuration:**
- Protect `main` branch
- Protect `release/*` branches
- Restrict who can push/merge/force-push
- Require merge request for all changes

**Merge Request Approval Rules:**
```
Settings → Merge requests → Approval rules
```

**Configuration:**
- Set minimum number of approvers (recommend: 2)
- Enable Code Owners for domain-specific sign-off
- Prevent self-approval
- Require approval reset on new commits

**Example Code Owners (CODEOWNERS file):**
```
# Backend
/backend/**  @backend-team
/api/**      @api-team

# Frontend
/frontend/** @frontend-team

# Infrastructure
/terraform/** @devops-team
/.gitlab-ci.yml @devops-team

# Security
/security/** @security-team
```

---

### Stage 2: Pipeline Structure

**Pipeline Flow:**
```
Feature Branch
    ↓
Merge Request (triggers MR pipeline)
    ↓
Build → Test → Scan
    ↓
Code Review + Approval (minimum 2 reviewers)
    ↓
Merge to main
    ↓
Auto-deploy to Staging
    ↓
Container Scan + DAST (on staging)
    ↓
Deployment Approval Gate (separate from code review)
    ↓
Manual Deploy to Production
    ↓
Post-deploy Monitoring
```

**Sequential Stages:**
- Jobs within a stage run in parallel
- Each stage waits for previous stage to complete
- Any failure blocks progression

**Merge Request Pipelines:**
- Run against proposed changes BEFORE merge
- Show results in MR widget
- Block merge if tests/scans fail

---

### Stage 3: Automated Testing

**Test Types:**
1. **Unit Tests** - Test individual components
2. **Integration Tests** - Test component interactions
3. **Lint Checks** - Code quality and style
4. **Coverage Reports** - Ensure adequate test coverage

**Failure Behavior:**
- Any test failure blocks the pipeline
- GitLab displays failures in MR widget
- Developers must fix before merge

**Example Test Commands:**
```bash
# Python
pytest tests/ --cov=app --cov-report=html

# JavaScript/Node
npm test -- --coverage

# Java
mvn test

# Go
go test ./... -coverprofile=coverage.out
```

---

### Stage 4: Security Scanning ("Scan Test" Gates)

#### 4.1 SAST (Static Application Security Testing)

**What it does:** Scans source code for vulnerabilities on every commit

**Detects:**
- SQL injection vulnerabilities
- XSS (Cross-Site Scripting)
- Buffer overflows
- Hardcoded secrets/credentials
- Insecure crypto usage

**Tier:** Available in Free tier (basic scanning)

**Configuration:**
```yaml
include:
  - template: Jobs/SAST.gitlab-ci.yml
```

**Results:** Display in MR widget and Security tab

---

#### 4.2 Dependency Scanning

**What it does:** Checks third-party/open-source packages against vulnerability databases

**Detects:**
- Known CVEs in dependencies
- Outdated packages with security patches
- License compliance issues

**Method:** SBOM-based scanning (recommended for new projects)

**Tier:** Requires Ultimate tier for full features

**Configuration:**
```yaml
include:
  - template: Jobs/Dependency-Scanning.gitlab-ci.yml
```

**Supported Languages:**
- JavaScript/Node (npm, yarn)
- Python (pip, poetry)
- Java (Maven, Gradle)
- Ruby (Bundler)
- Go (go modules)
- PHP (Composer)
- .NET (NuGet)

---

#### 4.3 Container Scanning

**What it does:** Scans built container images for vulnerabilities (using Trivy)

**Detects:**
- OS package vulnerabilities
- Base image issues
- CVEs in image layers

**Configuration:**
```yaml
include:
  - template: Jobs/Container-Scanning.gitlab-ci.yml
```

**Best Practices:**
- Use minimal base images (alpine, distroless)
- Keep base images updated
- Scan before pushing to registry
- Block images with critical vulnerabilities

---

#### 4.4 DAST (Dynamic Application Security Testing)

**What it does:** Runs penetration-style tests against deployed application

**Detects:**
- XSS (Cross-Site Scripting)
- SQL Injection
- CSRF (Cross-Site Request Forgery)
- Insecure authentication
- Session management issues
- Misconfigured CORS

**Configuration:**
```yaml
include:
  - template: DAST.gitlab-ci.yml

dast:
  variables:
    DAST_WEBSITE: "https://staging.example.com"
```

**When to run:** Against staging environment (not production!)

---

### Stage 5: Environments and Protected Deploys

**Environment Configuration:**
```yaml
deploy_staging:
  environment:
    name: staging
    url: https://staging.example.com
    
deploy_production:
  environment:
    name: production
    url: https://example.com
```

**Protected Environments:**
```
Settings → CI/CD → Protected environments
```

**Configuration for Production:**
- Restrict deployment to specific roles/users/groups
- Require approval before deploy
- Track what's deployed where
- Enable rollback capability

**Access Control:**
- Maintainer role minimum
- Or specific user/group allowlist
- Deploy keys for automation

---

### Stage 6: Deployment Approvals (Gate to Prod)

**Configuration:**
```
Settings → CI/CD → Protected environments → production
```

**Approval Settings:**
- Required number of approvers (recommend: 2)
- Allowed approver groups (e.g., @release-managers)
- Self-approval policy (recommend: disabled)
- Timeout for approvals (optional)

**Approval Flow:**
1. Pipeline reaches production deploy job
2. Job pauses and waits for approval
3. Designated approvers receive notification
4. Approvers review:
   - Test results
   - Scan results
   - Staging deployment status
   - Change description
5. Minimum required approvals granted
6. Deploy proceeds

**Separate from Code Review:**
- Code review = approve merge request
- Deploy approval = approve production deployment
- Two distinct checkpoints!

---

### Stage 7: Deploy and Verify

**Deployment Process:**
1. Manual trigger (or auto after approvals)
2. Run deployment scripts
3. Update environment tracking
4. Verify health checks
5. Monitor metrics/alerts

**Post-Deploy Verification:**
```bash
# Health check
curl https://example.com/health

# Smoke tests
./run-smoke-tests.sh production

# Monitor logs
kubectl logs -f deployment/app -n production

# Check metrics
# View Grafana/Prometheus dashboards
```

**Rollback Procedure:**
```
Environments → production → Rollback
```

Or via CLI:
```bash
# Revert to previous deployment
./scripts/rollback.sh production previous

# Or specific version
./scripts/rollback.sh production v2.3.1
```

---

## 🎯 Recommended Best-Practice Workflow

### Complete Flow:

```
1. Developer creates feature branch
   └─> git checkout -b feature/new-auth

2. Developer commits and pushes
   └─> git push origin feature/new-auth

3. Developer creates merge request
   └─> Triggers MR pipeline: build → test → SAST → dependency scan
   
4. Pipeline runs security scans
   └─> Results appear in MR widget
   └─> Reviewers see findings before approval

5. Required reviewers approve (minimum 2)
   └─> Code review focuses on logic, design, tests
   
6. Merge to main branch
   └─> Triggers main pipeline
   
7. Auto-deploy to staging
   └─> Environment: staging (https://staging.example.com)
   
8. Container scan runs
   └─> Scans built image before production
   
9. DAST runs against staging
   └─> Dynamic security testing on live app
   
10. Production deploy job pauses
    └─> Waits for deployment approval (separate from code approval)
    
11. Release managers review and approve
    └─> Check: test results, scan results, staging health
    └─> Required: 2 approvals minimum
    
12. Deploy to production
    └─> Manual trigger after approvals granted
    └─> Environment: production (https://example.com)
    
13. Post-deploy monitoring
    └─> Health checks, smoke tests, metrics
    └─> Rollback if issues detected
```

---

## 🔧 GitLab UI Configuration Checklist

### Before First Pipeline Run:

- [ ] **Protected Branches** (Settings → Repository → Branch rules)
  - [ ] Protect `main` branch
  - [ ] Set allowed to merge: Maintainers only
  - [ ] Set allowed to push: Nobody
  - [ ] Require merge request

- [ ] **Merge Request Approval Rules** (Settings → Merge requests)
  - [ ] Set minimum approvers: 2
  - [ ] Prevent author approval
  - [ ] Require approval reset on new push
  - [ ] Configure Code Owners (if applicable)

- [ ] **Protected Environments** (Settings → CI/CD → Protected environments)
  - [ ] Add `production` environment
  - [ ] Set deployment tier: production
  - [ ] Add required approver groups
  - [ ] Configure approval count: 2

- [ ] **Deployment Approvals** (Settings → CI/CD → Protected environments → production)
  - [ ] Enable deployment approvals
  - [ ] Set required approvers: 2
  - [ ] Add approver groups: @release-managers, @devops
  - [ ] Disable self-approval
  - [ ] Optional: Set approval timeout

- [ ] **CI/CD Variables** (Settings → CI/CD → Variables)
  - [ ] `STAGING_URL` - Staging environment URL
  - [ ] `PRODUCTION_URL` - Production URL
  - [ ] `DAST_WEBSITE` - URL for DAST scanning
  - [ ] Add any deployment credentials (mark as protected + masked)

- [ ] **Security Scanning** (Verify tier requirements)
  - [ ] SAST: Available (Free tier)
  - [ ] Dependency Scanning: Ultimate tier required
  - [ ] Container Scanning: Ultimate tier required
  - [ ] DAST: Ultimate tier required
  - [ ] Check license tier: Settings → General → License

---

## 📝 Integration with Your Tools

### Log Deployments to Obsidian

```bash
# After successful staging deploy
python3 scripts/obsidian_cli.py log "Deployed to staging: v${CI_COMMIT_TAG}"

# After production deploy (with approval)
python3 scripts/obsidian_cli.py log "✓ PROD DEPLOY: v${CI_COMMIT_TAG} - Approved by: ${APPROVER_NAMES}"

# On rollback
python3 scripts/obsidian_cli.py log "⚠️ ROLLBACK: production to v${PREVIOUS_VERSION} - Reason: ${ROLLBACK_REASON}"
```

### Track in Repository Documentation

```bash
# Link repository to vault with deployment info
python3 scripts/repo_bridge.py link-repo .

# Log deployment activity
python3 scripts/repo_bridge.py log-activity "MyProject" "Deployed v2.0 to production"

# Update deployment status
python3 scripts/repo_bridge.py log-activity "MyProject" "Passed all security scans"
```

### Quick Commands via Orchestration

```bash
# Check if environments are ready
just verify-all

# Validate environment variables before deploy
just validate .env.prod

# Check gitignore safety
just check

# Morning routine (check everything)
just morning
```

---

## 🔒 Security Best Practices

### 1. Secrets Management
- ✓ Never commit secrets to repository
- ✓ Use GitLab CI/CD variables (masked + protected)
- ✓ Use HashiCorp Vault or AWS Secrets Manager
- ✓ Rotate credentials regularly

### 2. Vulnerability Response
- ✓ Critical vulnerabilities block deployment
- ✓ High vulnerabilities require waiver + tracking
- ✓ Medium/Low vulnerabilities tracked in backlog
- ✓ Regular dependency updates

### 3. Access Control
- ✓ Principle of least privilege
- ✓ Separate code review and deploy approval
- ✓ Audit log all production changes
- ✓ Review access quarterly

### 4. Deployment Safety
- ✓ Always deploy to staging first
- ✓ Run smoke tests post-deploy
- ✓ Monitor metrics for 15-30 minutes
- ✓ Have rollback plan ready

---

## 📊 Monitoring and Metrics

### Key Metrics to Track:

**Deployment Frequency:**
- How often you deploy to production
- Target: Multiple times per day/week

**Lead Time:**
- Time from commit to production
- Target: < 1 day

**Change Failure Rate:**
- % of deployments causing issues
- Target: < 15%

**Mean Time to Recovery (MTTR):**
- Time to recover from failure
- Target: < 1 hour

**Security Scan Results:**
- Vulnerabilities found and fixed
- Time to remediate critical issues
- Target: Critical issues fixed within 24 hours

---

## 🆘 Troubleshooting

### Pipeline Fails at Build Stage
```bash
# Check build logs
# Fix compilation/build errors
# Push fix and pipeline retries
```

### Tests Fail
```bash
# Review test logs in pipeline
# Run tests locally: pytest / npm test / mvn test
# Fix failing tests
# Push fix
```

### Security Scan Finds Issues
```bash
# Review findings in Security tab
# Critical/High: Must fix before merge
# Medium/Low: Create issues and track
# False positives: Mark as dismissed with reason
```

### DAST Fails
```bash
# Check staging environment is accessible
# Verify DAST_WEBSITE URL is correct
# Review DAST configuration
# Check authentication if required
```

### Deployment Approval Stuck
```bash
# Check who needs to approve: Environments → production
# Notify approvers via Slack/email
# Review if approval rules are too restrictive
# Emergency override (break glass): Settings → Protected environments
```

### Production Deploy Fails
```bash
# Check deploy logs
# Verify credentials/permissions
# Test deployment script locally
# Rollback if needed: Environments → Rollback
```

---

## 📚 Additional Resources

### GitLab Documentation:
- [CI/CD Pipelines](https://docs.gitlab.com/ee/ci/pipelines/)
- [Protected Branches](https://docs.gitlab.com/ee/user/project/protected_branches.html)
- [Protected Environments](https://docs.gitlab.com/ee/ci/environments/protected_environments.html)
- [Deployment Approvals](https://docs.gitlab.com/ee/ci/environments/deployment_approvals.html)
- [Security Scanning](https://docs.gitlab.com/ee/user/application_security/)
- [SAST](https://docs.gitlab.com/ee/user/application_security/sast/)
- [Dependency Scanning](https://docs.gitlab.com/ee/user/application_security/dependency_scanning/)
- [Container Scanning](https://docs.gitlab.com/ee/user/application_security/container_scanning/)
- [DAST](https://docs.gitlab.com/ee/user/application_security/dast/)

### Internal Documentation:
- `README.md` - Project overview
- `SECURITY.md` - Security practices
- `.gitlab-ci.yml.template` - Pipeline template
- `ORCHESTRATION_GUIDE.md` - Command orchestration
- Track deployments in Obsidian vault: [[Deployments]]

---

## 📅 Maintenance Schedule

**Daily:**
- Monitor pipeline runs
- Review security scan results
- Check deployment success rate

**Weekly:**
- Review failed pipelines
- Update dependencies
- Review vulnerability report

**Monthly:**
- Audit access controls
- Review approval rules
- Update runbook
- Test rollback procedures

**Quarterly:**
- Security audit
- Update base images
- Review and optimize pipeline
- Team training on new features

---

## 🎯 Success Criteria

**Your pipeline is successful when:**
- ✅ All commits trigger automated tests
- ✅ Security scans catch vulnerabilities before production
- ✅ Code review is separate from deployment approval
- ✅ Staging environment mirrors production
- ✅ Production deploys require approval
- ✅ Rollback works reliably
- ✅ Mean time to recovery < 1 hour
- ✅ Deployment frequency increasing
- ✅ Change failure rate decreasing

---

## 📞 Support

**Pipeline Issues:** Contact DevOps team  
**Security Scan Questions:** Contact Security team  
**Approval Process:** Contact Release Managers  
**Emergency Deploy:** Use break-glass procedure (documented separately)

---

**Runbook Version:** 1.0  
**Last Review:** 2026-07-14  
**Next Review:** 2026-10-14  
**Owner:** DevOps Team
