#!/bin/bash
# Security audit script for platform repository

set -e

echo "🔒 Platform Security Audit"
echo "=========================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

ISSUES_FOUND=0

# Function to print section header
section() {
    echo ""
    echo -e "${BLUE}▶ $1${NC}"
    echo "---"
}

# Function to report issue
issue() {
    echo -e "${RED}  ❌ $1${NC}"
    ISSUES_FOUND=$((ISSUES_FOUND + 1))
}

# Function to report warning
warning() {
    echo -e "${YELLOW}  ⚠️  $1${NC}"
}

# Function to report success
success() {
    echo -e "${GREEN}  ✅ $1${NC}"
}

section "Checking for .env files"
if find . -name ".env" -o -name ".env.local" -o -name ".env.production" 2>/dev/null | grep -v node_modules | grep -q .; then
    warning "Found .env files (ensure they're gitignored):"
    find . \( -name ".env" -o -name ".env.local" -o -name ".env.production" \) 2>/dev/null | grep -v node_modules
else
    success "No .env files found"
fi

section "Checking gitignore for secret patterns"
if grep -q "\.env" .gitignore; then
    success ".env patterns in .gitignore"
else
    issue ".env not in .gitignore!"
fi

if grep -q "secrets" .gitignore; then
    success "secrets patterns in .gitignore"
else
    warning "secrets pattern missing from .gitignore"
fi

section "Checking for hardcoded secrets in code"
echo "Searching for API keys, tokens, passwords..."
if grep -r -i -E "(api[_-]?key\s*=|secret[_-]?key\s*=|password\s*=.*['\"])" \
    --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" \
    . 2>/dev/null | grep -v node_modules | grep -v ".git" | grep -v "password: string" | grep -v "apiKey:" | head -5; then
    warning "Potential hardcoded secrets found (review manually)"
else
    success "No obvious hardcoded secrets detected"
fi

section "Checking for credential files"
if find . \( -name "*credentials*.json" -o -name "service-account*.json" -o -name "secrets.json" \) 2>/dev/null | grep -v node_modules | grep -q .; then
    issue "Credential files found:"
    find . \( -name "*credentials*.json" -o -name "service-account*.json" -o -name "secrets.json" \) 2>/dev/null | grep -v node_modules
else
    success "No credential files found"
fi

section "Checking for private key files"
if find . \( -name "*.pem" -o -name "*.key" -o -name "*.p12" -o -name "*.pfx" \) 2>/dev/null | grep -v node_modules | grep -q .; then
    issue "Private key files found:"
    find . \( -name "*.pem" -o -name "*.key" -o -name "*.p12" -o -name "*.pfx" \) 2>/dev/null | grep -v node_modules
else
    success "No private key files found"
fi

section "Checking for database files"
if find . \( -name "*.sql" -o -name "*.dump" -o -name "*.sqlite" -o -name "*.db" \) 2>/dev/null | grep -v node_modules | grep -q .; then
    warning "Database files found (may contain sensitive data):"
    find . \( -name "*.sql" -o -name "*.dump" -o -name "*.sqlite" -o -name "*.db" \) 2>/dev/null | grep -v node_modules
else
    success "No database files found"
fi

section "Checking for PII in data files"
if find . \( -name "*.csv" -o -name "*.xlsx" -o -name "*.xls" \) 2>/dev/null | grep -v node_modules | grep -q .; then
    warning "Data files found (may contain PII):"
    find . \( -name "*.csv" -o -name "*.xlsx" -o -name "*.xls" \) 2>/dev/null | grep -v node_modules
else
    success "No data files found"
fi

section "Checking for console.log with secrets"
if grep -r "console\.log.*\(process\.env\|password\|token\|key\)" \
    --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" \
    . 2>/dev/null | grep -v node_modules | grep -v ".git" | head -5; then
    warning "console.log statements may be logging secrets"
else
    success "No suspicious console.log statements"
fi

section "Checking Git history for secrets"
echo "Scanning last 10 commits..."
if git log --all --full-history --pretty=format: --name-only -10 | \
   grep -E "\.env$|credentials|secret" | sort -u | grep -q .; then
    warning "Potential secrets in Git history:"
    git log --all --full-history --pretty=format: --name-only -10 | \
        grep -E "\.env$|credentials|secret" | sort -u
    echo ""
    echo "If these should not be in history, consider using git filter-branch"
else
    success "No obvious secrets in recent Git history"
fi

section "Checking for security headers configuration"
if [ -f "vercel.json" ] && grep -q "X-Frame-Options" vercel.json; then
    success "Security headers configured in vercel.json"
elif find apps -name "vercel.json" -exec grep -l "X-Frame-Options" {} \; 2>/dev/null | grep -q .; then
    success "Security headers configured in app vercel.json"
else
    warning "Security headers not found in vercel.json"
fi

section "Checking dependencies for vulnerabilities"
if command -v pnpm &> /dev/null; then
    echo "Running pnpm audit..."
    if pnpm audit --audit-level moderate 2>&1 | grep -q "found 0"; then
        success "No dependency vulnerabilities found"
    else
        warning "Dependency vulnerabilities detected (run 'pnpm audit' for details)"
    fi
else
    warning "pnpm not installed, skipping dependency audit"
fi

# Summary
echo ""
echo "================================"
if [ $ISSUES_FOUND -eq 0 ]; then
    echo -e "${GREEN}✅ Security audit completed: No critical issues found${NC}"
    echo ""
    echo "Note: Warnings should be reviewed but are not blocking."
else
    echo -e "${RED}❌ Security audit completed: $ISSUES_FOUND critical issue(s) found${NC}"
    echo ""
    echo "Fix critical issues before committing or creating MR."
fi
echo "================================"
echo ""

# Return exit code based on issues
exit $ISSUES_FOUND
