# Production Deployment - Deployment Runbook

**Type:** Deployment Procedure  
**Owner:** [Team/Person]  
**Last Updated:** 2026-07-15  
**Frequency:** [One-time / Daily / Weekly / On-demand]

---

## 📋 Overview

**Purpose:** Deploy [system/feature] to [environment]

**Estimated Time:** [X minutes/hours]

**Prerequisites:**
- [ ] Access to [system/environment]
- [ ] Required credentials configured
- [ ] Approval from [stakeholder]
- [ ] Backup completed
- [ ] Tests passing on staging

**Success Criteria:**
- [ ] Deployment completes without errors
- [ ] Health checks pass
- [ ] No alerts triggered
- [ ] Smoke tests pass

---

## ⚠️ Pre-Deployment Checklist

**Before starting:**

- [ ] **Verify branch/version:** `git log -1`
- [ ] **Run tests:** `just test`
- [ ] **Check build status:** All CI/CD pipelines green
- [ ] **Notify team:** Post in #deployments channel
- [ ] **Check monitoring:** No active incidents
- [ ] **Create backup:** `just backup-prod`
- [ ] **Review changes:** Check CHANGELOG.md

**Rollback Plan Ready:**
- [ ] Previous version tagged: `v[X.Y.Z]`
- [ ] Rollback script tested: `just rollback`
- [ ] Database migrations reversible
- [ ] Contact list prepared (on-call, stakeholders)

---

## 🚀 Deployment Steps

### **Step 1: Pre-Deployment Validation**

**Commands:**
```bash
# Verify you're on correct branch
git branch --show-current

# Check for uncommitted changes
git status

# Verify credentials
just check-credentials

# Run pre-deployment tests
just test-integration
```

**Expected Output:**
```
✅ Branch: main
✅ No uncommitted changes
✅ All credentials configured
✅ Tests passed: 42/42
```

**If issues:** Stop and investigate before proceeding

---

### **Step 2: Build & Package**

**Commands:**
```bash
# Build for production
just build-prod

# Verify build artifacts
ls -lh dist/

# Run security scan
just security-scan
```

**Expected Output:**
```
✅ Build completed: dist/app-v1.2.3.tar.gz
✅ Size: 12.5 MB
✅ No vulnerabilities found
```

**If build fails:** Check build logs in `logs/build.log`

---

### **Step 3: Deploy to Staging (Dry Run)**

**Commands:**
```bash
# Deploy to staging first
just deploy-staging

# Wait for deployment
just wait-for-deployment staging

# Run smoke tests
just smoke-test staging
```

**Expected Output:**
```
✅ Deployed to staging: v1.2.3
✅ Health check: OK
✅ Smoke tests: All passed
```

**If staging fails:** Fix issues before proceeding to production

---

### **Step 4: Deploy to Production**

**Commands:**
```bash
# Deploy to production
just deploy-prod

# Monitor deployment progress
just watch-deployment

# Wait for all instances to update
just wait-for-deployment prod --timeout 300
```

**Expected Output:**
```
🚀 Starting production deployment...
✅ Instance 1/3 updated
✅ Instance 2/3 updated
✅ Instance 3/3 updated
✅ Deployment complete: v1.2.3
```

**Monitor:**
- Check logs: `just logs-prod --follow`
- Watch metrics dashboard
- Monitor error rates

---

### **Step 5: Post-Deployment Validation**

**Commands:**
```bash
# Health checks
just health-check prod

# Smoke tests
just smoke-test prod

# Check metrics
just metrics-check

# Verify endpoints
curl https://api.example.com/health
```

**Expected Output:**
```
✅ Health: OK
✅ Smoke tests: All passed
✅ Error rate: < 0.1%
✅ Response time: < 200ms
```

**Critical Checks:**
- [ ] All endpoints responding
- [ ] No error spikes in logs
- [ ] Database connections healthy
- [ ] Queue processing normally
- [ ] No memory/CPU anomalies

---

### **Step 6: Monitoring & Validation (15 min)**

**Watch for issues:**
```bash
# Monitor error rates
just monitor-errors --duration 15m

# Check user reports
# Monitor #support channel
# Watch error tracking (Sentry/Rollbar)
```

**Key Metrics to Watch:**
- Error rate < 0.1%
- Response time < 200ms
- CPU usage < 70%
- Memory usage < 80%
- Queue depth < 100

**If issues detected:** Proceed to rollback immediately

---

## 🔄 Rollback Procedure

**If deployment fails:**

### **Quick Rollback:**
```bash
# Rollback to previous version
just rollback-prod

# Verify rollback
just health-check prod

# Monitor for stability
just monitor-errors --duration 5m
```

### **Manual Rollback:**
```bash
# 1. Identify previous version
git tag --sort=-version:refname | head -5

# 2. Deploy previous version
just deploy-prod --version v1.2.2

# 3. Verify rollback
just smoke-test prod

# 4. Notify team
echo "Rolled back to v1.2.2" | slack-notify
```

**Rollback Verification:**
- [ ] Previous version deployed
- [ ] Health checks passing
- [ ] Error rates normal
- [ ] No data loss
- [ ] Users can access system

---

## 📊 Post-Deployment Tasks

**After successful deployment:**

- [ ] **Update documentation:** Version number, changes
- [ ] **Notify stakeholders:** Email/Slack announcement
- [ ] **Update status page:** Mark deployment complete
- [ ] **Tag release:** `git tag v1.2.3 && git push --tags`
- [ ] **Update CHANGELOG:** Record changes
- [ ] **Monitor for 24h:** Watch for delayed issues
- [ ] **Conduct retrospective:** What went well/poorly

---

## 🚨 Troubleshooting

### **Issue: Deployment Timeout**

**Symptoms:** Deployment hangs, instances not updating

**Steps:**
```bash
# Check deployment status
just deployment-status

# Check instance health
just list-instances prod

# Review logs
just logs-prod --tail 100
```

**Common Causes:**
- Network connectivity issues
- Health check failing
- Insufficient resources
- Configuration error

**Resolution:** Check error logs, verify configuration, increase timeout

---

### **Issue: Health Check Failing**

**Symptoms:** Deployment completes but health checks fail

**Steps:**
```bash
# Check specific health endpoint
curl https://api.example.com/health -v

# Check service logs
just logs-prod --service api --tail 50

# Verify database connection
just db-ping prod
```

**Common Causes:**
- Database connection issues
- Missing environment variables
- Port conflicts
- Dependency failures

**Resolution:** Verify configuration, check dependencies, rollback if needed

---

### **Issue: High Error Rate After Deployment**

**Symptoms:** Error rate spikes after deployment

**Steps:**
```bash
# Check error logs
just errors-prod --tail 100

# Compare with previous version
just compare-metrics v1.2.2 v1.2.3

# Check specific endpoints
just test-endpoints prod
```

**Resolution:**
- If > 1% error rate: **ROLLBACK IMMEDIATELY**
- If < 1%: Investigate specific errors
- Check for new bugs introduced

---

## 📞 Contacts

**Escalation Path:**

| Role | Name | Contact |
|------|------|---------|
| **Deployment Lead** | [Name] | [Slack/Phone] |
| **On-Call Engineer** | [Name] | [PagerDuty] |
| **Engineering Manager** | [Name] | [Slack/Phone] |
| **Product Owner** | [Name] | [Slack/Email] |
| **Infrastructure Team** | [Team] | [Slack Channel] |

**Communication Channels:**
- **Incidents:** #incidents
- **Deployments:** #deployments
- **Status Updates:** #engineering-status

---

## 📝 Deployment Log Template

**Copy and fill out for each deployment:**

```
Deployment Log - Production Deployment
Date: 2026-07-15 14:44
Version: v[X.Y.Z]
Deployer: [Your Name]

Pre-Deployment:
- [ ] Checklist completed
- [ ] Staging validated
- [ ] Team notified

Deployment:
- Start Time: [HH:MM]
- End Time: [HH:MM]
- Duration: [X minutes]
- Status: [Success/Rolled Back]

Issues Encountered:
- [Issue 1]
- [Issue 2]

Resolution:
- [Action taken]

Post-Deployment:
- [ ] Health checks passing
- [ ] Monitoring normal
- [ ] Team notified

Notes:
[Any observations or lessons learned]
```

---

## 🔗 Related Documentation

- [Related Runbook 1]
- [Related Runbook 2]
- [Architecture Document]
- [API Documentation]

---

**Last Reviewed:** 2026-07-15  
**Next Review:** [Date]  
**Version:** 1.0
