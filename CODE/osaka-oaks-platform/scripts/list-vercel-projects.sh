#!/bin/bash
"""
List Vercel Projects and Deployments

Quick script to list all Vercel projects and recent deployments.
"""

set -e

echo "🚀 Vercel Projects and Deployments"
echo "=" | head -c 80 | tr ' ' '='
echo ""

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found"
    echo "💡 Install: npm install -g vercel"
    exit 1
fi

# Check if logged in
echo "Checking authentication..."
if ! vercel whoami &> /dev/null; then
    echo "❌ Not logged in to Vercel"
    echo "💡 Run: vercel login"
    exit 1
fi

ACCOUNT=$(vercel whoami 2>/dev/null)
echo "✓ Logged in as: $ACCOUNT"
echo ""

# List all projects
echo "=" | head -c 80 | tr ' ' '='
echo ""
echo "📦 All Vercel Projects"
echo "=" | head -c 80 | tr ' ' '='
echo ""

vercel project ls

echo ""
echo "=" | head -c 80 | tr ' ' '='
echo ""
echo "🚀 Recent Deployments (current project)"
echo "=" | head -c 80 | tr ' ' '='
echo ""

# List recent deployments for linked project (if in a project directory)
vercel list 2>/dev/null || echo "Not in a linked Vercel project directory"

echo ""
echo "=" | head -c 80 | tr ' ' '='
echo ""
echo "💡 Useful Commands:"
echo ""
echo "  vercel project ls                  # List all projects"
echo "  vercel list                        # List deployments (linked project)"
echo "  vercel list <project-name>         # List deployments for specific project"
echo "  vercel inspect <url>               # Inspect specific deployment"
echo "  vercel switch <team>               # Switch organization/team"
echo "  vercel whoami                      # Show current account"
echo ""
echo "📖 Full runbook: docs/runbooks/VERCEL_CLI_—_ADMIN_&_OWNER_RUNBOOK.md"
echo ""
