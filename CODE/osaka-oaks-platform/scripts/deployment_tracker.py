#!/usr/bin/env python3
"""
Deployment Tracker - Create and manage deployment logs in Obsidian vault
"""
import argparse
from pathlib import Path
from datetime import datetime
import subprocess

class DeploymentTracker:
    VAULT_PATH = Path("/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub")
    DEPLOYMENTS_DIR = VAULT_PATH / "Deployments"
    TEMPLATE_PATH = VAULT_PATH / "_Templates" / "Deployment-Log.md"
    
    def __init__(self):
        self.deployments_dir = self.DEPLOYMENTS_DIR
        self.deployments_dir.mkdir(exist_ok=True)
    
    def create_deployment_log(self, version, environment, commit=None):
        """Create a deployment log in the vault"""
        now = datetime.now()
        date_str = now.strftime('%Y-%m-%d')
        time_str = now.strftime('%H:%M:%S')
        
        # Generate deployment log filename
        log_name = f"Deploy-{version}-{environment}-{date_str}.md"
        log_path = self.deployments_dir / log_name
        
        # Get git info if in git repo
        if commit is None:
            try:
                result = subprocess.run(
                    ['git', 'rev-parse', '--short', 'HEAD'],
                    capture_output=True,
                    text=True,
                    cwd=Path.cwd()
                )
                commit = result.stdout.strip() if result.returncode == 0 else "N/A"
            except:
                commit = "N/A"
        
        # Get username
        try:
            result = subprocess.run(['whoami'], capture_output=True, text=True)
            username = result.stdout.strip()
        except:
            username = "unknown"
        
        # Read template or create basic structure
        if self.TEMPLATE_PATH.exists():
            with open(self.TEMPLATE_PATH, 'r') as f:
                content = f.read()
            
            # Replace placeholders
            content = content.replace('{{date}}', date_str)
            content = content.replace('{{time}}', time_str)
            content = content.replace('{{title}}', f"{version} to {environment}")
            content = content.replace('{{version}}', version)
            content = content.replace('{{commit}}', commit)
            content = content.replace('{{environment}}', environment)
            content = content.replace('{{user}}', username)
            content = content.replace('{{status}}', 'pending')
        else:
            # Create basic deployment log
            content = f"""---
type: deployment
created: {now.isoformat()}
tags: [deployment, {environment}, release]
status: pending
environment: {environment}
version: {version}
commit: {commit}
---

# Deployment: {version} to {environment}

## 📋 Deployment Details

**Version:** {version}  
**Commit:** {commit}  
**Environment:** {environment}  
**Date:** {date_str}  
**Time:** {time_str}  
**Deployed By:** {username}

## ✅ Pre-Deployment Checklist

- [ ] All tests passing
- [ ] Security scans completed
- [ ] Code review approved
- [ ] Deployment approval granted
- [ ] Rollback plan documented

## 📝 Changes in This Release

### Features
- 

### Bug Fixes
- 

## ✅ Post-Deployment Verification

- [ ] Health check endpoint responding
- [ ] Smoke tests passed
- [ ] Metrics normal

## 🎉 Status

**Deployment Status:** Pending

**Final Outcome:** 

---

#deployment #{environment} #v{version}
"""
        
        # Write deployment log
        with open(log_path, 'w') as f:
            f.write(content)
        
        print(f"✓ Created deployment log: {log_path.name}")
        print(f"  Obsidian: [[{log_path.stem}]]")
        print(f"  Path: {log_path}")
        
        return log_path
    
    def list_deployments(self, environment=None, limit=10):
        """List recent deployment logs"""
        if not self.deployments_dir.exists():
            print("No deployments tracked yet")
            return
        
        logs = sorted(self.deployments_dir.glob("Deploy-*.md"), reverse=True)
        
        if environment:
            logs = [log for log in logs if environment in log.name]
        
        if not logs:
            print(f"No deployments found{' for ' + environment if environment else ''}")
            return
        
        print(f"\n📦 Recent Deployments ({len(logs)} total)\n")
        
        for log in logs[:limit]:
            # Parse frontmatter for status
            with open(log, 'r') as f:
                content = f.read()
            
            status = "unknown"
            version = "unknown"
            env = "unknown"
            date = "unknown"
            
            if content.startswith('---'):
                end = content.find('\n---\n', 4)
                if end != -1:
                    frontmatter = content[4:end]
                    for line in frontmatter.split('\n'):
                        if 'status:' in line:
                            status = line.split(':', 1)[1].strip()
                        elif 'version:' in line:
                            version = line.split(':', 1)[1].strip()
                        elif 'environment:' in line:
                            env = line.split(':', 1)[1].strip()
                        elif 'created:' in line:
                            date_str = line.split(':', 1)[1].strip()
                            try:
                                dt = datetime.fromisoformat(date_str)
                                date = dt.strftime('%Y-%m-%d %H:%M')
                            except:
                                date = date_str[:16]
            
            status_emoji = {
                'pending': '⏳',
                'in progress': '🔄',
                'success': '✓',
                'failed': '✗',
                'rolled back': '↩️'
            }.get(status.lower(), '❓')
            
            print(f"  {status_emoji} {log.stem}")
            print(f"     Version: {version} | Environment: {env}")
            print(f"     Status: {status} | Date: {date}")
            print()
    
    def update_status(self, log_file, status):
        """Update deployment status"""
        log_path = self.deployments_dir / log_file
        
        if not log_path.exists():
            print(f"❌ Deployment log not found: {log_file}")
            return
        
        with open(log_path, 'r') as f:
            content = f.read()
        
        # Update status in frontmatter
        if content.startswith('---'):
            end = content.find('\n---\n', 4)
            if end != -1:
                frontmatter = content[4:end]
                lines = frontmatter.split('\n')
                new_lines = []
                
                for line in lines:
                    if line.startswith('status:'):
                        new_lines.append(f'status: {status}')
                    else:
                        new_lines.append(line)
                
                new_frontmatter = '\n'.join(new_lines)
                content = f"---\n{new_frontmatter}\n---\n" + content[end+5:]
        
        with open(log_path, 'w') as f:
            f.write(content)
        
        print(f"✓ Updated status to: {status}")
        print(f"  Log: {log_file}")
    
    def get_latest_deployment(self, environment):
        """Get the latest deployment for an environment"""
        logs = sorted(
            [log for log in self.deployments_dir.glob("Deploy-*.md") 
             if environment in log.name],
            reverse=True
        )
        
        if logs:
            return logs[0]
        return None


def main():
    parser = argparse.ArgumentParser(
        description='Deployment tracking and documentation',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s create v2.0.1 production           # Create deployment log
  %(prog)s list                               # List all deployments
  %(prog)s list --env production              # List production deployments
  %(prog)s update Deploy-v2.0.1.md success    # Update status
  %(prog)s latest production                  # Show latest prod deployment
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    # Create deployment log
    create_parser = subparsers.add_parser('create', help='Create deployment log')
    create_parser.add_argument('version', help='Version being deployed')
    create_parser.add_argument('environment', help='Target environment')
    create_parser.add_argument('--commit', help='Git commit hash')
    
    # List deployments
    list_parser = subparsers.add_parser('list', help='List deployments')
    list_parser.add_argument('--env', '--environment', help='Filter by environment')
    list_parser.add_argument('--limit', type=int, default=10, help='Number to show')
    
    # Update status
    update_parser = subparsers.add_parser('update', help='Update deployment status')
    update_parser.add_argument('log_file', help='Deployment log filename')
    update_parser.add_argument('status', 
                              choices=['pending', 'in progress', 'success', 'failed', 'rolled back'],
                              help='New status')
    
    # Latest deployment
    latest_parser = subparsers.add_parser('latest', help='Show latest deployment')
    latest_parser.add_argument('environment', help='Environment')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    tracker = DeploymentTracker()
    
    if args.command == 'create':
        tracker.create_deployment_log(args.version, args.environment, args.commit)
    elif args.command == 'list':
        tracker.list_deployments(args.env, args.limit)
    elif args.command == 'update':
        tracker.update_status(args.log_file, args.status)
    elif args.command == 'latest':
        latest = tracker.get_latest_deployment(args.environment)
        if latest:
            print(f"Latest {args.environment} deployment:")
            print(f"  {latest.name}")
        else:
            print(f"No {args.environment} deployments found")

if __name__ == '__main__':
    main()
