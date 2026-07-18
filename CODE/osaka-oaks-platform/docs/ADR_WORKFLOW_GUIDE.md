# 📝 ADR Workflow Guide

How to create and maintain Architecture Decision Records (ADRs) using Cursor and Obsidian.

---

## 🎯 What is an ADR?

**Architecture Decision Record (ADR)** documents important architectural decisions made in a project.

**Why use ADRs?**
- ✅ Document context behind decisions
- ✅ Capture alternatives considered
- ✅ Record trade-offs and consequences
- ✅ Enable knowledge transfer
- ✅ Support future decision-making

---

## 📂 Where ADRs Live

### In Your Workspace

```
vault/
├── templates/
│   └── ADR Template.md         ← Template to copy
└── projects/
    ├── ADR-001 IAM Role Strategy.md
    ├── ADR-002 Database Choice.md
    └── ADR-003 API Design.md
```

### In Obsidian

```
Jarrel Knowledge Hub/
├── _Templates/
│   └── ADR Template.md         ← Template
└── 02_Projects/
    ├── ADR-001 IAM Role Strategy.md
    └── ...
```

**They're the same files!** Edit in either Cursor or Obsidian.

---

## 🚀 Complete Walkthrough: Creating an ADR

### Step 1: Open Template in Cursor

**In Cursor:**
```
1. Click vault/templates/ in sidebar
2. Open "ADR Template.md"
3. Review the structure
```

**Template sections:**
- Status (Proposed → Accepted → Deprecated)
- Context (Why this decision?)
- Decision (What are we doing?)
- Rationale (Why this approach?)
- Alternatives Considered
- Consequences (Pros/cons)
- Implementation (Action items)
- Compliance & Security
- References

---

### Step 2: Copy Template to Projects

**Option A: In Cursor**
```
1. Cmd+A (select all template content)
2. Cmd+C (copy)
3. Create new file in vault/projects/
4. Name it: ADR-001 [Topic].md
5. Cmd+V (paste template)
```

**Option B: In Terminal**
```bash
# Copy template
cp "vault/templates/ADR Template.md" "vault/projects/ADR-001 IAM Roles.md"

# Open in Cursor
code "vault/projects/ADR-001 IAM Roles.md"
```

**Option C: In Obsidian**
- Use Templater plugin (if installed)
- Or manually copy template

---

### Step 3: Fill Out the ADR

**Edit in Cursor (with AI help!):**

#### A. Update Frontmatter
```yaml
---
title: "ADR-001: IAM Role-Based Access Control Strategy"
status: "Proposed"
date: 2026-07-15
deciders: "@yourname"
consulted: "Security Team"
informed: "Engineering Team"
tags: [adr, architecture, iam, security]
---
```

#### B. Write Context Section

**Use Cursor AI (Cmd+K):**
```
Select the Context section and ask:
"Help me document the context for moving to IAM roles.
We currently use IAM users with access keys and need
better security and compliance."
```

**AI will generate:**
- Business drivers
- Technical context
- Problem statement
- Background

#### C. Define the Decision

**Ask Cursor AI:**
```
"Write a clear decision statement for adopting
IAM role-based access with SSO integration"
```

#### D. Document Rationale

**Ask Cursor AI:**
```
"List 5 reasons why IAM roles with SSO are better
than IAM users with access keys"
```

#### E. List Alternatives

**Manually or with AI:**
```
"What are 3 alternatives to IAM roles for AWS access
management? Include pros and cons for each."
```

#### F. Describe Consequences

**Think through:**
- What improves? (security, audit trail, scalability)
- What gets harder? (learning curve, migration)
- What changes? (workflow, tools)

#### G. Add Implementation Plan

**Create action items:**
```
- [ ] Set up AWS SSO
- [ ] Create role definitions
- [ ] Migrate dev environment
- [ ] Train team
- [ ] Migrate production
```

---

### Step 4: Review and Refine

**Use Cursor's features:**

1. **Markdown Preview** (Cmd+Shift+V)
   - See formatted view
   - Check structure

2. **Spelling/Grammar**
   - Use Cursor AI to review
   - Select text → Cmd+K → "Improve writing"

3. **Add Code Examples**
   ```
   Select code block → Cmd+K →
   "Add Terraform example for IAM role with SSO trust policy"
   ```

4. **Add Diagrams**
   ```
   Cmd+K → "Create a mermaid diagram showing the role assumption flow"
   ```

---

### Step 5: Change Status

**As ADR evolves:**

```yaml
status: "Proposed"     # Initial draft
       ↓
status: "Accepted"     # After team approval
       ↓
status: "Implemented"  # After deployment
       ↓
status: "Deprecated"   # When superseded
```

**In the document:**
```markdown
## Status

**Accepted** - 2026-07-15

*Approved in Architecture Review on 2026-07-15*
```

---

### Step 6: Link to Other Documents

**In Cursor, create links:**

```markdown
## References

### Related Documents
- [[ADR-002 Multi-Account Strategy]]
- [[IAM Role Assumption Runbook]]
- [[Security Incident Response Plan]]

### Related Project
- [[Payments Service]]
```

**These links work in Obsidian!**
- Click to navigate
- Shows in graph view
- Creates backlinks

---

### Step 7: Save and Sync

**Automatic in Cursor:**
```
1. Save file (Cmd+S)
2. Changes instantly appear in Obsidian!
3. No manual sync needed
```

**Check in Obsidian:**
- Open "02_Projects" folder
- Your ADR is there
- Links work
- Tags work
- Shows in graph

---

## 🎨 Real Example: IAM Roles ADR

### I've Created This For You

**Location:** `vault/projects/ADR-001 IAM Role Strategy.md`

**Open it in Cursor to see:**
- Complete ADR structure
- Real-world IAM decision
- Terraform examples
- Security considerations
- Implementation timeline
- Compliance requirements

**What it covers:**
- Context: Why move from IAM users to roles
- Decision: Adopt role-based access with SSO
- Alternatives: Evaluated 4 different approaches
- Consequences: Security benefits vs learning curve
- Implementation: 8-week migration plan
- References: Links to AWS docs and related ADRs

---

## 💡 Tips for Great ADRs

### 1. **Write Early**
- Create ADR when considering decision
- Don't wait until decided
- Capture thinking process

### 2. **Be Specific**
- Concrete examples
- Code snippets
- Architecture diagrams
- Real numbers/metrics

### 3. **Consider Alternatives**
- Document what you rejected
- Explain why
- Show trade-offs

### 4. **Think Long-Term**
- What future decisions does this enable/block?
- What will we need to revisit?
- When should we reconsider?

### 5. **Use Cursor AI**
```
Good prompts:
- "What alternatives should we consider for [decision]?"
- "What are the security implications of [approach]?"
- "Create a timeline for implementing [solution]"
- "What metrics should we track to validate this decision?"
```

---

## 🔗 Obsidian Integration

### Benefits of ADRs in Obsidian

**1. Graph View**
- See relationships between ADRs
- Understand decision dependencies
- Find related decisions

**2. Backlinks**
- See which documents reference this ADR
- Track decision impact

**3. Tags**
- `#adr` - All ADRs
- `#security` - Security-related
- `#architecture` - Architecture decisions
- `#deprecated` - Superseded ADRs

**4. Search**
- Find ADRs by topic
- Search decision history
- Track decision evolution

**5. Daily Notes**
- Link to ADRs from daily work
- Track decision discussions
- Reference in meeting notes

---

## 📋 ADR Numbering Convention

### Format: ADR-XXX

```
ADR-001: First decision
ADR-002: Second decision
ADR-003: Third decision
...
```

### Categories (Optional)

```
ADR-001-IAM: IAM decision
ADR-001-DB: Database decision
ADR-001-API: API decision
```

**Or by subsystem:**
```
ADR-AUTH-001: Authentication decision
ADR-DATA-001: Data layer decision
ADR-INFRA-001: Infrastructure decision
```

---

## 🎯 ADR Lifecycle

### 1. **Proposed** (Draft)
```markdown
status: "Proposed"
```
- Initial draft
- Gathering feedback
- Evaluating alternatives

**Actions:**
- Share with team
- Get feedback
- Iterate on content

---

### 2. **Accepted** (Approved)
```markdown
status: "Accepted"
date: 2026-07-15
```
- Team has approved
- Ready to implement
- Becomes the standard

**Actions:**
- Communicate decision
- Start implementation
- Update related docs

---

### 3. **Implemented** (Done)
```markdown
status: "Accepted"  # Keep as accepted
implementation_date: 2026-08-15
```
- Decision is implemented
- In production
- Metrics tracked

**Actions:**
- Document lessons learned
- Update with actual results
- Track success metrics

---

### 4. **Deprecated** (Superseded)
```markdown
status: "Deprecated"
superseded_by: "[[ADR-015 New Approach]]"
deprecated_date: 2027-01-15
```
- No longer the standard
- Replaced by new decision
- Keep for historical record

**Actions:**
- Link to new ADR
- Document why superseded
- Archive

---

## 🔍 Finding ADRs

### In Cursor

**Quick Open (Cmd+P):**
```
Type: ADR
→ Shows all ADR files
```

**Search (Cmd+Shift+F):**
```
Search in: vault/projects
Query: "ADR-" or "#adr"
```

**File Explorer:**
```
vault/projects/
└── Filter: "ADR"
```

---

### In Obsidian

**Search:**
```
tag:#adr
tag:#security
tag:#architecture
```

**Graph View:**
```
Filter: tag:#adr
→ Shows all ADRs and relationships
```

**Dataview Plugin** (if installed):
```dataview
TABLE status, date, deciders
FROM #adr
SORT date DESC
```

---

## 🛠️ Maintenance

### Regular Reviews

**Quarterly:**
- Review all "Proposed" ADRs (implement or reject)
- Check "Accepted" ADRs still valid
- Update with lessons learned

**When Making Related Decisions:**
- Link to existing ADRs
- Note if superseding
- Update references

### Update Process

**In Cursor:**
```
1. Open ADR
2. Add to "Revision History" table
3. Update content
4. Save (Cmd+S)
5. Commit to git
```

**Version History:**
```markdown
| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2026-07-15 | 1.0 | @alice | Initial draft |
| 2026-08-01 | 1.1 | @bob | Added security review |
| 2026-09-15 | 2.0 | @alice | Updated after implementation |
```

---

## 📚 Templates Available

### 1. **ADR Template.md**
**Location:** `vault/templates/ADR Template.md`
**Use for:** Architecture decisions

### 2. Create More Templates

**Security ADR Template:**
- Add security-specific sections
- Threat modeling
- Security controls

**Data ADR Template:**
- Data flow diagrams
- Privacy considerations
- Data retention

**API ADR Template:**
- API design patterns
- Versioning strategy
- Breaking changes

---

## 🎓 Learning Resources

### ADR Best Practices

**External Resources:**
- [Michael Nygard's ADR Repo](https://github.com/joelparkerhenderson/architecture-decision-record)
- [ADR GitHub Organization](https://adr.github.io/)
- [ThoughtWorks ADR Guide](https://www.thoughtworks.com/radar/techniques/lightweight-architecture-decision-records)

### Examples

**View the IAM example:**
```bash
# In Cursor
code vault/projects/ADR-001\ IAM\ Role\ Strategy.md
```

**Study the structure:**
- Clear problem statement
- Multiple alternatives
- Detailed consequences
- Implementation plan
- Code examples

---

## 🚀 Quick Start Checklist

**Your Next Steps:**

- [ ] Open `vault/templates/ADR Template.md` in Cursor
- [ ] Review the template structure
- [ ] Open `vault/projects/ADR-001 IAM Role Strategy.md`
- [ ] Study the complete example
- [ ] Identify a decision to document
- [ ] Copy template to new ADR file
- [ ] Fill out your ADR using Cursor AI
- [ ] Save and see it in Obsidian
- [ ] Share with team for feedback
- [ ] Update status after approval

---

## 📊 Summary

| Task | Where | How |
|------|-------|-----|
| **Create template** | `vault/templates/` | Copy existing or create new |
| **Write ADR** | `vault/projects/` | Copy template, fill out |
| **Use AI help** | Cursor | Cmd+K for AI assistance |
| **Preview** | Cursor | Cmd+Shift+V |
| **Link docs** | Markdown | `[[Document Name]]` |
| **View in Obsidian** | Automatic | Changes sync instantly |
| **Find ADRs** | Cursor/Obsidian | Search `#adr` or `ADR-` |

---

**You now have a complete ADR workflow!** 📝

**Created for you:**
- ✅ ADR Template in `vault/templates/`
- ✅ Complete IAM Roles example in `vault/projects/`
- ✅ This guide in `docs/`

**Try it:** Create your first ADR for a decision you're facing! 🚀

**Last updated:** 2026-07-15
