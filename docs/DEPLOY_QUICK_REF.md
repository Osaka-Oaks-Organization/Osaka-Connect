# Path to Production - Quick Reference

One-page cheat sheet for deploying to production.

## 🚀 Quick Deploy Workflow

```bash
# 1. Pre-deployment check
just deploy-check

# 2. Create deployment log
just deploy-log v2.0.1 production

# 3. Push to feature branch
git push origin feature/my-feature

# 4. Create merge request (in GitLab UI)

# 5. After approvals and merge, notify
just deploy-notify v2.0.1 production

# 6. Monitor deployment
just obs-tasks          # Check for issues
```

## 📋 Pre-Deployment Checklist

```bash
# Safety checks
just check              # Git safety
just shellcheck         # Bash lint
just verify-all         # Full verification

# Environment validation
just validate .env.prod
just describe .env.prod

# Or all in one
just deploy-check
```

## 🔍 GitLab Pipeline Stages

| Stage | Jobs | Blocking? |
|-------|------|-----------|
| **Build** | `build` | ✓ Yes |
| **Test** | `unit_test`, `integration_test`, `lint` | ✓ Yes |
| **Scan** | `sast`, `dependency_scanning`, `container_scanning`, `dast` | ✓ Yes |
| **Staging** | `deploy_staging`, `smoke_test_staging` | ⚠️ Non-blocking |
| **Production** | `deploy_production` (manual + approval) | ✓ Yes |

## ✅ Security Scans (Must Pass)

- **SAST** - Static code analysis
- **Secret Detection** - Find committed secrets
- **Dependency Scan** - Vulnerable packages
- **Container Scan** - Image vulnerabilities  
- **DAST** - Dynamic runtime testing

**View results:** Merge Request → Security tab

## 🎯 Approval Gates

### Gate 1: Code Review (Before Merge)
- **Minimum:** 2 reviewers
- **Who:** Team members with approval rights
- **Blocks:** Merge to main

### Gate 2: Deployment Approval (Before Prod)
- **Minimum:** 2 approvers
- **Who:** Release managers, DevOps leads
- **Blocks:** Production deployment
- **Note:** Separate from code review!

## 📝 Deployment Commands

### Create Deployment Log
```bash
# Full workflow
just deploy-complete v2.0.1 production

# Or separate steps
just deploy-log v2.0.1 production
just deploy-notify v2.0.1 production

# Direct command
python3 scripts/deployment_tracker.py create v2.0.1 production
```

### List Deployments
```bash
python3 scripts/deployment_tracker.py list
python3 scripts/deployment_tracker.py list --env production --limit 5
```

### Update Status
```bash
python3 scripts/deployment_tracker.py update Deploy-v2.0.1-production-2026-07-14.md success
```

### Log to Daily Note
```bash
just obs-log "Deployed v2.0.1 to production"
python3 scripts/obsidian_cli.py log "🚀 Deploy complete: v2.0.1"
```

## 🔙 Rollback

### Via GitLab UI
```
1. Go to: Deployments → Environments → production
2. Find previous deployment
3. Click: Rollback
4. Confirm
```

### Via kubectl (Kubernetes)
```bash
# Rollback one version
kubectl rollout undo deployment/app -n production

# Rollback to specific version
kubectl rollout undo deployment/app --to-revision=5 -n production

# Check rollout status
kubectl rollout status deployment/app -n production
```

### Via Scripts
```bash
./scripts/rollback.sh production previous
./scripts/rollback.sh production v2.0.0
```

### Log Rollback
```bash
just obs-log "⚠️ ROLLBACK: production to v2.0.0"
python3 scripts/deployment_tracker.py update Deploy-v2.0.1.md "rolled back"
```

## 📊 Post-Deploy Verification

### Automated
```bash
# Health checks (in pipeline)
curl -f https://example.com/health

# Smoke tests (in pipeline)
./run-smoke-tests.sh production
```

### Manual Checks
```bash
# Check Obsidian tasks
just obs-tasks

# View vault stats
just vault-stats

# Check system status
just status
```

### Monitoring
- Check Grafana dashboards
- Review application logs
- Monitor error rates
- Check response times
- Alert on anomalies

## 🆘 Emergency Procedures

### Critical Issue Detected
```bash
# 1. Immediate rollback
kubectl rollout undo deployment/app -n production

# 2. Log incident
just obs-log "🚨 INCIDENT: Critical issue in v2.0.1, rolled back"

# 3. Create incident log
python3 scripts/obsidian_cli.py create "INCIDENT-$(date +%Y%m%d)" \
  "Critical issue detected in production deployment"

# 4. Notify team (Slack, PagerDuty, etc.)

# 5. Start incident response
# - Assemble team
# - Investigate root cause
# - Document timeline
# - Create postmortem
```

### Pipeline Stuck
```bash
# 1. Check pipeline status
# GitLab UI: Pipelines → Select pipeline

# 2. Cancel if needed
# Click: Cancel pipeline

# 3. Retry
# Click: Retry pipeline

# 4. Debug
# Click: Failed job → View logs
```

### Approval Blocked
```bash
# 1. Check who needs to approve
# GitLab: Environments → production → Pending approvals

# 2. Notify approvers
# Slack: @release-managers need approval for v2.0.1

# 3. Emergency override (break glass)
# Settings → CI/CD → Protected environments → Edit production
# Temporarily add yourself to allowed approvers
# IMPORTANT: Revert after emergency!
```

## 📞 Quick Contacts

**DevOps Team:** #devops (Slack)  
**Release Managers:** #release (Slack)  
**On-Call:** PagerDuty  
**Security Team:** #security (Slack)

## 🔗 Quick Links

### Documentation
```bash
just docs-deploy        # Open runbook
just docs               # Main README
just docs-security      # Security guide
```

### GitLab URLs
- **Project:** https://gitlab.com/your-org/your-project
- **Pipelines:** https://gitlab.com/your-org/your-project/-/pipelines
- **Environments:** https://gitlab.com/your-org/your-project/-/environments
- **Security:** https://gitlab.com/your-org/your-project/-/security/dashboard

### Monitoring
- **Grafana:** https://grafana.example.com
- **Logs:** https://logs.example.com
- **APM:** https://apm.example.com

## 📚 Common Scenarios

### Scenario 1: Normal Release
```bash
1. just deploy-check
2. Create MR → Review → Approve → Merge
3. Auto-deploy to staging
4. Approval granted
5. Manual deploy to production
6. just deploy-complete v2.0.1 production
7. Monitor for 30 minutes
```

### Scenario 2: Hotfix
```bash
1. Create hotfix branch from main
2. Make minimal fix
3. Fast-track MR (1 reviewer minimum)
4. just deploy-check
5. Merge → Auto to staging
6. Expedited approval
7. Deploy to production
8. just obs-log "🔥 HOTFIX: v2.0.2 deployed"
9. Close monitoring
```

### Scenario 3: Failed Security Scan
```bash
1. Pipeline fails at scan stage
2. Review findings in Security tab
3. Fix critical/high vulnerabilities
4. Push fix to branch
5. Pipeline re-runs automatically
6. If passes → proceed with review
7. If false positive → Dismiss with reason
```

### Scenario 4: Staging Issues
```bash
1. Issues found during staging
2. DO NOT proceed to production
3. Investigate and fix
4. Push fix → New pipeline
5. Re-test on staging
6. Only proceed when staging is stable
```

## 💡 Pro Tips

**Before Creating MR:**
- Run `just deploy-check` locally
- Run `just shellcheck` on bash scripts
- Test locally first

**During Review:**
- Check Security tab for scan results
- Verify all tests passed
- Review deployment plan

**After Merge:**
- Watch staging deployment closely
- Review DAST results
- Verify smoke tests passed

**Production Deploy:**
- Deploy during low-traffic hours
- Have rollback command ready
- Monitor for 15-30 minutes minimum
- Check error rates and response times

**Documentation:**
- Log every deployment to Obsidian
- Update deployment logs with issues
- Create postmortems for incidents
- Keep runbook updated

## 🎯 Success Metrics

**Target Metrics:**
- Deployment frequency: Multiple times per week
- Lead time: < 1 day (commit to production)
- Change failure rate: < 15%
- Mean time to recovery: < 1 hour
- Security scan failures: 0 critical issues

**Track Progress:**
```bash
# List recent deployments
python3 scripts/deployment_tracker.py list --limit 20

# Check vault for deployment logs
just vault-search "deployment"

# Review Obsidian daily notes
just obs-daily
```

## 📖 Full Documentation

**Complete guides:**
- `PATH_TO_PROD_RUNBOOK.md` - Complete runbook
- `.gitlab-ci.yml.template` - Pipeline template
- `SETUP.md` - System setup
- `SECURITY.md` - Security practices

**Open docs:**
```bash
just docs-deploy        # Deployment runbook
just docs-security      # Security guide
just docs               # Main README
```

---

**Keep this file handy during deployments!**

**Quick access:**
```bash
cat DEPLOY_QUICK_REF.md
# or
open DEPLOY_QUICK_REF.md
```
