#!/usr/bin/env python3
"""
Runbook Creator - Create operational runbooks

Runbooks are step-by-step operational procedures for:
- Deployment processes
- Incident response
- Maintenance tasks
- Troubleshooting guides
- Recovery procedures

Usage:
    python3 scripts/create-runbook.py deployment "Production Deployment"
    python3 scripts/create-runbook.py incident "Database Outage Response"
    python3 scripts/create-runbook.py maintenance "Weekly Backup Procedure"
    python3 scripts/create-runbook.py troubleshoot "API Performance Issues"
"""

import sys
import argparse
from pathlib import Path
from datetime import datetime

class RunbookCreator:
    """Create operational runbook documents"""
    
    def __init__(self):
        self.docs_path = Path(__file__).parent.parent / 'docs'
        self.runbooks_path = self.docs_path / 'runbooks'
        self.runbooks_path.mkdir(exist_ok=True, parents=True)
    
    def create_deployment_runbook(self, title: str, filename: str = None):
        """Create deployment runbook"""
        if not filename:
            filename = title.replace(' ', '_').upper() + '_RUNBOOK.md'
        
        filepath = self.runbooks_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# {title} - Deployment Runbook

**Type:** Deployment Procedure  
**Owner:** [Team/Person]  
**Last Updated:** {datetime.now().strftime('%Y-%m-%d')}  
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
Deployment Log - {title}
Date: {datetime.now().strftime('%Y-%m-%d %H:%M')}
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

**Last Reviewed:** {datetime.now().strftime('%Y-%m-%d')}  
**Next Review:** [Date]  
**Version:** 1.0
"""
        
        filepath.write_text(content)
        print(f"✅ Created deployment runbook: {filepath}")
        return True
    
    def create_incident_runbook(self, title: str, filename: str = None):
        """Create incident response runbook"""
        if not filename:
            filename = title.replace(' ', '_').upper() + '_INCIDENT_RUNBOOK.md'
        
        filepath = self.runbooks_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# {title} - Incident Response Runbook

**Type:** Incident Response  
**Severity:** [P1/P2/P3/P4]  
**Owner:** [Team/Person]  
**Last Updated:** {datetime.now().strftime('%Y-%m-%d')}

---

## 🚨 Incident Overview

**Symptoms:**
- [Symptom 1: e.g., API returning 500 errors]
- [Symptom 2: e.g., Users unable to login]
- [Symptom 3: e.g., Database connection timeouts]

**Impact:**
- **Users Affected:** [All / Percentage / Specific segment]
- **Services Down:** [List affected services]
- **Business Impact:** [Revenue, reputation, SLA breach]

**Severity Levels:**
- **P1 (Critical):** Complete outage, immediate action required
- **P2 (High):** Partial outage, affects many users
- **P3 (Medium):** Degraded performance, workaround available
- **P4 (Low):** Minor issue, minimal user impact

---

## 🎯 Immediate Actions (First 5 Minutes)

**DO THIS FIRST:**

### **1. Acknowledge & Assess**
```bash
# Check system status
just health-check prod

# Check error rates
just monitor-errors --last 15m

# Check recent deployments
git log -5 --oneline
```

**Quick Assessment:**
- [ ] When did it start?
- [ ] What changed recently?
- [ ] How many users affected?
- [ ] Are other services impacted?

---

### **2. Notify Team**

**Post in #incidents:**
```
🚨 INCIDENT: {title}
Severity: [P1/P2/P3/P4]
Impact: [Description]
Incident Commander: [Your Name]
Status: Investigating
```

**Page on-call if P1/P2:**
```bash
just page-oncall "{title} - P1 incident"
```

---

### **3. Start Incident Log**

Create incident document:
```bash
# Create incident log
echo "Incident: {title}" > incident-$(date +%Y%m%d-%H%M).md
echo "Start Time: $(date)" >> incident-$(date +%Y%m%d-%H%M).md
```

**Log Everything:**
- Actions taken
- Commands run
- Observations
- Time stamps

---

## 🔍 Investigation Steps

### **Step 1: Check Recent Changes**

```bash
# Recent deployments
git log -10 --oneline --since="2 hours ago"

# Recent configuration changes
just config-history --last 24h

# Recent database migrations
just db-migrations --status
```

**Questions:**
- Was there a recent deployment?
- Any configuration changes?
- Any database migrations?
- External service issues?

---

### **Step 2: Check Logs**

```bash
# Application logs (last 100 lines)
just logs-prod --tail 100

# Error logs only
just logs-prod --level error --since 1h

# Search for specific errors
just logs-search "error pattern"

# Check specific service
just logs-prod --service api --follow
```

**Look for:**
- Error messages
- Stack traces
- Connection timeouts
- Resource exhaustion
- Unusual patterns

---

### **Step 3: Check System Metrics**

```bash
# CPU usage
just metrics cpu --service all

# Memory usage
just metrics memory --service all

# Disk usage
just metrics disk

# Network
just metrics network
```

**Red Flags:**
- CPU > 90%
- Memory > 95%
- Disk > 90%
- Network saturation
- High error rates

---

### **Step 4: Check Dependencies**

```bash
# Database connectivity
just db-ping prod

# External APIs
just check-external-apis

# Queue status
just queue-status

# Cache status
just cache-status
```

**Common Issues:**
- Database connection pool exhausted
- External API down/slow
- Queue backlog
- Cache miss rate high

---

## 🔧 Resolution Procedures

### **Option 1: Quick Rollback (If recent deployment)**

```bash
# Rollback to previous version
just rollback-prod

# Verify services restored
just health-check prod

# Monitor for 5 minutes
just monitor-errors --duration 5m
```

**Use when:**
- Issue started after recent deployment
- Previous version was stable
- No data migration concerns

---

### **Option 2: Service Restart**

```bash
# Restart affected service
just restart-service api prod

# Wait for health check
just wait-for-health api --timeout 60

# Verify service recovered
just smoke-test prod
```

**Use when:**
- Service appears hung/unresponsive
- Memory leak suspected
- Logs show connection issues

---

### **Option 3: Scale Up Resources**

```bash
# Increase instances
just scale-up api --instances 10

# Increase resource limits
just increase-resources api --cpu 2 --memory 4G

# Monitor impact
just watch-metrics
```

**Use when:**
- High load/traffic spike
- Resources maxed out
- Need immediate capacity

---

### **Option 4: Database Issues**

```bash
# Check database connections
just db-connections prod

# Kill long-running queries
just db-kill-long-queries --threshold 60s

# Check replication lag
just db-replication-status

# Failover if needed
just db-failover prod
```

**Use when:**
- Database queries timing out
- High connection count
- Replication lag high
- Primary database issues

---

### **Option 5: External Service Outage**

```bash
# Enable circuit breaker
just circuit-breaker-enable external-api

# Use fallback/cache
just enable-fallback-mode

# Notify users
just update-status-page "Degraded - External service issue"
```

**Use when:**
- Third-party service down
- External API unreachable
- Can operate in degraded mode

---

## ✅ Verification Steps

**After applying fix:**

### **1. Confirm Resolution**
```bash
# Health checks
just health-check prod

# Error rate normal
just monitor-errors --last 5m

# Response times normal
just metrics response-time --compare baseline

# User reports
# Check #support channel for confirmations
```

**Success Criteria:**
- [ ] Error rate < 0.1%
- [ ] Response time < 200ms
- [ ] No new errors in logs
- [ ] Users can access service
- [ ] All health checks pass

---

### **2. Monitor Stability (30 min)**

```bash
# Watch metrics continuously
just monitor-dashboard

# Watch error rates
just monitor-errors --duration 30m

# Check for anomalies
just anomaly-detection --duration 30m
```

**Watch for:**
- Error rate stability
- Resource usage trends
- User complaints
- Secondary effects

---

## 📊 Post-Incident Tasks

### **Immediate (Within 1 hour)**

- [ ] **Update status page:** "Resolved - Monitoring"
- [ ] **Notify stakeholders:** Send resolution email
- [ ] **Document timeline:** Record all actions taken
- [ ] **Continue monitoring:** Watch for 24 hours

### **Within 24 hours**

- [ ] **Complete incident report:** Use template below
- [ ] **Schedule postmortem:** Within 48 hours of incident
- [ ] **Identify root cause:** Deep dive analysis
- [ ] **Document lessons learned**

### **Within 1 week**

- [ ] **Implement preventive measures**
- [ ] **Update monitoring/alerting**
- [ ] **Update runbook if needed**
- [ ] **Share knowledge with team**

---

## 📝 Incident Report Template

```markdown
# Incident Report: {title}

**Date:** {datetime.now().strftime('%Y-%m-%d')}
**Incident Commander:** [Name]
**Severity:** [P1/P2/P3/P4]

## Summary
[Brief description of what happened]

## Timeline

| Time | Event |
|------|-------|
| [HH:MM] | Incident detected |
| [HH:MM] | Team notified |
| [HH:MM] | Root cause identified |
| [HH:MM] | Fix deployed |
| [HH:MM] | Incident resolved |

## Impact
- **Duration:** [X hours/minutes]
- **Users Affected:** [Number/Percentage]
- **Services Impacted:** [List]
- **Financial Impact:** [$X or N/A]
- **SLA Impact:** [Breached/Within SLA]

## Root Cause
[Detailed explanation of what caused the incident]

## Resolution
[What was done to resolve it]

## Action Items

| Action | Owner | Due Date | Status |
|--------|-------|----------|--------|
| [Action 1] | [Name] | [Date] | [ ] |
| [Action 2] | [Name] | [Date] | [ ] |

## Lessons Learned

**What went well:**
- [Point 1]
- [Point 2]

**What could be improved:**
- [Point 1]
- [Point 2]

**Preventive Measures:**
- [Measure 1]
- [Measure 2]
```

---

## 🚨 Escalation Path

| If | Then | Contact |
|----|------|---------|
| Can't resolve in 15 min | Escalate to senior engineer | [Name/Slack] |
| P1 incident | Page engineering manager | [PagerDuty] |
| Database issue | Contact DBA team | [Slack: #database] |
| Infrastructure issue | Contact DevOps | [Slack: #devops] |
| Customer impact severe | Notify customer success | [Slack: #customer-success] |

---

## 📞 Emergency Contacts

| Role | Name | Primary | Secondary |
|------|------|---------|-----------|
| **On-Call Engineer** | [Name] | [PagerDuty] | [Phone] |
| **Engineering Manager** | [Name] | [Phone] | [Slack] |
| **CTO** | [Name] | [Phone] | [Email] |
| **DevOps Lead** | [Name] | [Slack] | [Phone] |
| **Database Admin** | [Name] | [Slack] | [Phone] |

---

## 🔗 Related Resources

- [System Architecture Diagram]
- [Monitoring Dashboard]
- [Status Page]
- [Deployment Runbook]
- [Database Runbook]

---

**Last Reviewed:** {datetime.now().strftime('%Y-%m-%d')}  
**Next Review:** [Date]  
**Version:** 1.0
"""
        
        filepath.write_text(content)
        print(f"✅ Created incident runbook: {filepath}")
        return True
    
    def create_maintenance_runbook(self, title: str, filename: str = None):
        """Create maintenance runbook"""
        if not filename:
            filename = title.replace(' ', '_').upper() + '_MAINTENANCE.md'
        
        filepath = self.runbooks_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# {title} - Maintenance Runbook

**Type:** Maintenance Procedure  
**Owner:** [Team/Person]  
**Last Updated:** {datetime.now().strftime('%Y-%m-%d')}  
**Frequency:** [Daily / Weekly / Monthly / Quarterly]  
**Estimated Time:** [X minutes/hours]

---

## 📋 Overview

**Purpose:** [Brief description of maintenance task]

**When to perform:**
- Scheduled: [Day/Time]
- Trigger: [Specific condition]
- Frequency: [How often]

**Prerequisites:**
- [ ] Required access/permissions
- [ ] Maintenance window scheduled
- [ ] Team notified
- [ ] Backup completed

---

## ⚠️ Pre-Maintenance Checklist

**Before starting:**

- [ ] **Schedule maintenance window:** Notify users
- [ ] **Create backup:** `just backup-all`
- [ ] **Verify backup:** Test restore capability
- [ ] **Check current state:** Record baseline metrics
- [ ] **Notify stakeholders:** Post in #maintenance
- [ ] **Update status page:** Scheduled maintenance
- [ ] **Test rollback:** Ensure can revert changes

**Maintenance Window:**
- **Start:** [YYYY-MM-DD HH:MM]
- **End:** [YYYY-MM-DD HH:MM]
- **Duration:** [X hours]
- **Impact:** [Expected user impact]

---

## 🔧 Maintenance Steps

### **Step 1: [Task Name]**

**Commands:**
```bash
# [Command description]
just command-1

# [Command description]
just command-2
```

**Expected Output:**
```
[Expected result]
```

**Validation:**
```bash
# Verify step completed
just verify-step-1
```

**If issues:** [Troubleshooting steps]

---

### **Step 2: [Task Name]**

**Commands:**
```bash
# [Command description]
just command-3
```

**Expected Output:**
```
[Expected result]
```

---

## ✅ Post-Maintenance Validation

**Verify everything works:**

```bash
# Health checks
just health-check all

# Smoke tests
just smoke-test prod

# Performance baseline
just metrics-compare before after
```

**Checklist:**
- [ ] All services running
- [ ] No errors in logs
- [ ] Metrics within normal range
- [ ] User functionality restored
- [ ] Backup verified

---

## 📊 Completion Checklist

- [ ] Maintenance completed successfully
- [ ] All validation tests passed
- [ ] Status page updated
- [ ] Stakeholders notified
- [ ] Documentation updated
- [ ] Cleanup tasks completed
- [ ] Next maintenance scheduled

---

## 🚨 Rollback Procedure

**If maintenance fails:**

```bash
# Restore from backup
just restore-backup [backup-id]

# Verify restoration
just verify-restore

# Notify team
echo "Maintenance rolled back" | slack-notify
```

---

## 📝 Maintenance Log

**Template for each maintenance:**

```
Maintenance Log: {title}
Date: {datetime.now().strftime('%Y-%m-%d %H:%M')}
Performer: [Your Name]

Pre-Maintenance:
- Start Time: [HH:MM]
- System State: [Normal/Degraded]
- Backup ID: [backup-id]

Maintenance Steps:
- [Step 1]: [Status]
- [Step 2]: [Status]
- [Step 3]: [Status]

Post-Maintenance:
- End Time: [HH:MM]
- Duration: [X minutes]
- Status: [Success/Failed/Rolled Back]
- Issues: [Any problems encountered]

Validation:
- [ ] Health checks passing
- [ ] Tests passing
- [ ] Performance normal

Notes:
[Observations and lessons learned]
```

---

**Last Reviewed:** {datetime.now().strftime('%Y-%m-%d')}  
**Version:** 1.0
"""
        
        filepath.write_text(content)
        print(f"✅ Created maintenance runbook: {filepath}")
        return True
    
    def create_troubleshooting_runbook(self, title: str, filename: str = None):
        """Create troubleshooting runbook"""
        if not filename:
            filename = title.replace(' ', '_').upper() + '_TROUBLESHOOTING.md'
        
        filepath = self.runbooks_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# {title} - Troubleshooting Guide

**Type:** Troubleshooting  
**Component:** [System/Service/Feature]  
**Owner:** [Team/Person]  
**Last Updated:** {datetime.now().strftime('%Y-%m-%d')}

---

## 🎯 Common Issues & Solutions

This guide covers common issues with {title} and how to resolve them.

---

## 🔍 Issue: [Problem Description]

**Symptoms:**
- [Symptom 1]
- [Symptom 2]
- [User complaint pattern]

**Severity:** [P1/P2/P3/P4]

---

### **Diagnosis**

**Check these first:**
```bash
# Command to diagnose
just check-status

# Review logs
just logs-service --tail 50
```

**Look for:**
- [Error pattern 1]
- [Error pattern 2]
- [Metric anomaly]

---

### **Root Causes**

**Most common causes:**

1. **[Cause 1: e.g., Connection pool exhausted]**
   - Why it happens: [Explanation]
   - How to confirm: `just check-connections`

2. **[Cause 2: e.g., Memory leak]**
   - Why it happens: [Explanation]
   - How to confirm: `just memory-usage`

3. **[Cause 3: e.g., Configuration error]**
   - Why it happens: [Explanation]
   - How to confirm: `just validate-config`

---

### **Solutions**

#### **Solution 1: [Quick Fix]**

**When to use:** [Situation]

**Steps:**
```bash
# Step 1
just command-1

# Step 2
just command-2

# Verify fix
just verify-fix
```

**Expected Result:** [What should happen]

---

#### **Solution 2: [Permanent Fix]**

**When to use:** [Situation]

**Steps:**
```bash
# Implement fix
just apply-fix

# Test
just test-fix

# Deploy
just deploy-fix
```

**Follow-up:** [Next steps]

---

### **Prevention**

**To prevent this issue:**
- [Preventive measure 1]
- [Preventive measure 2]
- [Monitoring to add]

---

## 📊 Diagnostic Commands

**Quick diagnosis toolkit:**

```bash
# System health
just health-check all

# Resource usage
just metrics all

# Recent errors
just errors --last 1h

# Service status
just service-status all

# Network connectivity
just network-test

# Database health
just db-health

# Cache status
just cache-info

# Queue status
just queue-info
```

---

## 🔗 Related Documentation

- [System Architecture]
- [Monitoring Dashboard]
- [Related Runbooks]

---

**Last Reviewed:** {datetime.now().strftime('%Y-%m-%d')}  
**Version:** 1.0
"""
        
        filepath.write_text(content)
        print(f"✅ Created troubleshooting runbook: {filepath}")
        return True
    
    def list_runbooks(self):
        """List existing runbooks"""
        if not self.runbooks_path.exists():
            print("📁 No runbooks found")
            return
        
        runbooks = sorted(self.runbooks_path.glob('*.md'))
        
        if not runbooks:
            print("📁 No runbooks found")
            return
        
        print(f"\n📚 Runbooks in {self.runbooks_path}:\n")
        
        for runbook in runbooks:
            # Read first line to get title
            try:
                first_line = runbook.read_text().split('\n')[0]
                title = first_line.replace('#', '').strip()
                print(f"  📄 {runbook.name}")
                print(f"     {title}")
                print()
            except:
                print(f"  📄 {runbook.name}")
                print()

def main():
    parser = argparse.ArgumentParser(
        description='Create operational runbooks',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Create deployment runbook
  %(prog)s deployment "Production Deployment"
  
  # Create incident response runbook
  %(prog)s incident "Database Outage Response"
  
  # Create maintenance runbook
  %(prog)s maintenance "Weekly Backup Procedure"
  
  # Create troubleshooting guide
  %(prog)s troubleshoot "API Performance Issues"
  
  # List existing runbooks
  %(prog)s list
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Runbook type')
    
    # Deployment runbook
    deploy_parser = subparsers.add_parser('deployment', help='Create deployment runbook')
    deploy_parser.add_argument('title', help='Runbook title')
    deploy_parser.add_argument('--filename', help='Custom filename')
    
    # Incident runbook
    incident_parser = subparsers.add_parser('incident', help='Create incident response runbook')
    incident_parser.add_argument('title', help='Runbook title')
    incident_parser.add_argument('--filename', help='Custom filename')
    
    # Maintenance runbook
    maint_parser = subparsers.add_parser('maintenance', help='Create maintenance runbook')
    maint_parser.add_argument('title', help='Runbook title')
    maint_parser.add_argument('--filename', help='Custom filename')
    
    # Troubleshooting runbook
    trouble_parser = subparsers.add_parser('troubleshoot', help='Create troubleshooting guide')
    trouble_parser.add_argument('title', help='Runbook title')
    trouble_parser.add_argument('--filename', help='Custom filename')
    
    # List runbooks
    list_parser = subparsers.add_parser('list', help='List existing runbooks')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    creator = RunbookCreator()
    
    if args.command == 'deployment':
        creator.create_deployment_runbook(args.title, args.filename)
    elif args.command == 'incident':
        creator.create_incident_runbook(args.title, args.filename)
    elif args.command == 'maintenance':
        creator.create_maintenance_runbook(args.title, args.filename)
    elif args.command == 'troubleshoot':
        creator.create_troubleshooting_runbook(args.title, args.filename)
    elif args.command == 'list':
        creator.list_runbooks()

if __name__ == '__main__':
    main()
