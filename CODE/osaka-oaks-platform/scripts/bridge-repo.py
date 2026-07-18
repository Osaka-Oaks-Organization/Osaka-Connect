#!/usr/bin/env python3
"""
Repository Bridge - Track and document repositories in Obsidian vault
Handles frontmatter parsing, date math, and API calls
"""
import argparse
import subprocess
from pathlib import Path
from datetime import datetime

class RepoBridge:
    VAULT_PATH = Path("/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub")
    CODE_PATH = Path(__file__).parent.parent
    REPOS_DIR = VAULT_PATH / "Repos"
    
    def __init__(self):
        self.repos_dir = self.REPOS_DIR
        self.repos_dir.mkdir(exist_ok=True)
    
    def parse_frontmatter(self, content):
        """Parse YAML frontmatter from markdown content"""
        frontmatter = {}
        if content.startswith('---\n'):
            end = content.find('\n---\n', 4)
            if end != -1:
                fm_text = content[4:end]
                for line in fm_text.split('\n'):
                    if ':' in line:
                        key, value = line.split(':', 1)
                        frontmatter[key.strip()] = value.strip()
        return frontmatter
    
    def create_frontmatter(self, data):
        """Create YAML frontmatter from dict"""
        lines = ['---']
        for key, value in data.items():
            lines.append(f"{key}: {value}")
        lines.append('---')
        return '\n'.join(lines)
    
    def get_git_info(self, repo_path):
        """Get git repository information"""
        repo_path = Path(repo_path).resolve()
        
        if not (repo_path / '.git').exists():
            return None
        
        try:
            # Get repo name
            name = repo_path.name
            
            # Get remote URL
            result = subprocess.run(
                ['git', 'remote', 'get-url', 'origin'],
                cwd=repo_path,
                capture_output=True,
                text=True
            )
            remote_url = result.stdout.strip() if result.returncode == 0 else "N/A"
            
            # Get current branch
            result = subprocess.run(
                ['git', 'branch', '--show-current'],
                cwd=repo_path,
                capture_output=True,
                text=True
            )
            branch = result.stdout.strip() if result.returncode == 0 else "N/A"
            
            # Get last commit date
            result = subprocess.run(
                ['git', 'log', '-1', '--format=%ci'],
                cwd=repo_path,
                capture_output=True,
                text=True
            )
            last_commit = result.stdout.strip() if result.returncode == 0 else "N/A"
            
            # Get commit count
            result = subprocess.run(
                ['git', 'rev-list', '--count', 'HEAD'],
                cwd=repo_path,
                capture_output=True,
                text=True
            )
            commit_count = result.stdout.strip() if result.returncode == 0 else "0"
            
            # Check for uncommitted changes
            result = subprocess.run(
                ['git', 'status', '--porcelain'],
                cwd=repo_path,
                capture_output=True,
                text=True
            )
            has_changes = len(result.stdout.strip()) > 0
            
            return {
                'name': name,
                'path': str(repo_path),
                'remote': remote_url,
                'branch': branch,
                'last_commit': last_commit,
                'commits': commit_count,
                'has_changes': has_changes
            }
        except Exception as e:
            print(f"Error getting git info: {e}")
            return None
    
    def create_template(self, repo_name):
        """Create a repo tracking template"""
        template_path = self.VAULT_PATH / "_Templates" / "Repo-Tracker.md"
        template_path.parent.mkdir(exist_ok=True)
        
        now = datetime.now()
        
        frontmatter = {
            'type': 'repo',
            'created': now.isoformat(),
            'tags': '[repo, project]',
            'status': 'active',
            'language': 'unknown',
        }
        
        content = f"""{self.create_frontmatter(frontmatter)}

# {{{{title}}}}

## Overview

**Repository:** {{{{repo_name}}}}  
**Path:** {{{{repo_path}}}}  
**Remote:** {{{{repo_remote}}}}  
**Branch:** {{{{repo_branch}}}}  
**Status:** {{{{status}}}}

## Description

_Brief description of what this repository does_

## Stack

- **Language:** 
- **Framework:** 
- **Database:** 
- **Dependencies:** 

## Links

- 🔗 [Repository]({{{{repo_url}}}})
- 📝 [Documentation]()
- 🐛 [Issues]()
- 🚀 [Deployment]()

## Environment Variables

See `[[ENV-{{{{repo_name}}}}]]` for environment configuration.

## Recent Activity

### {{{{date}}}}
- 

## Setup

```bash
# Clone repository
git clone {{{{repo_url}}}}

# Install dependencies
# (add commands here)

# Run locally
# (add commands here)
```

## Deployment

```bash
# Deploy to staging
# (add commands here)

# Deploy to production
# (add commands here)
```

## Notes

- 

## Related

- 
"""
        
        with open(template_path, 'w') as f:
            f.write(content)
        
        print(f"✓ Created template: {template_path}")
        print(f"  Use in Obsidian with: Templates → Repo-Tracker")
    
    def link_repo(self, repo_path):
        """Create or update repo documentation in vault"""
        info = self.get_git_info(repo_path)
        
        if not info:
            print(f"❌ Not a valid git repository: {repo_path}")
            return
        
        repo_name = info['name']
        note_path = self.repos_dir / f"{repo_name}.md"
        
        # Parse remote URL to get GitHub/GitLab link
        remote = info['remote']
        repo_url = remote
        if remote.startswith('git@'):
            # Convert SSH to HTTPS
            repo_url = remote.replace(':', '/').replace('git@', 'https://').replace('.git', '')
        
        # Check if note exists
        if note_path.exists():
            print(f"📝 Updating existing note: {note_path.name}")
            with open(note_path, 'r') as f:
                content = f.read()
            
            # Update frontmatter
            frontmatter = self.parse_frontmatter(content)
            frontmatter['updated'] = datetime.now().isoformat()
            frontmatter['last_commit'] = info['last_commit']
            frontmatter['commits'] = info['commits']
            frontmatter['has_changes'] = str(info['has_changes'])
            
            # Keep body, update frontmatter
            if content.startswith('---\n'):
                body_start = content.find('\n---\n', 4) + 5
                body = content[body_start:]
                new_content = self.create_frontmatter(frontmatter) + '\n' + body
            else:
                new_content = self.create_frontmatter(frontmatter) + '\n\n' + content
            
            with open(note_path, 'w') as f:
                f.write(new_content)
        else:
            print(f"📝 Creating new note: {note_path.name}")
            
            frontmatter = {
                'type': 'repo',
                'created': datetime.now().isoformat(),
                'updated': datetime.now().isoformat(),
                'tags': '[repo, project]',
                'status': 'active',
                'path': info['path'],
                'remote': info['remote'],
                'branch': info['branch'],
                'last_commit': info['last_commit'],
                'commits': info['commits'],
                'has_changes': str(info['has_changes'])
            }
            
            content = f"""{self.create_frontmatter(frontmatter)}

# {repo_name}

## Overview

**Repository:** {repo_name}  
**Path:** `{info['path']}`  
**Remote:** {info['remote']}  
**Branch:** {info['branch']}  
**Commits:** {info['commits']}  
**Last Commit:** {info['last_commit']}  
**Uncommitted Changes:** {'⚠️ Yes' if info['has_changes'] else '✓ No'}

## Description

_Add repository description here_

## Links

- 🔗 [Repository]({repo_url})
- 📝 [Documentation]({repo_url}#readme)
- 🐛 [Issues]({repo_url}/issues)

## Environment Variables

See environment configuration in CODE project.

## Recent Activity

### {datetime.now().strftime('%Y-%m-%d')}
- Repository linked to vault

## Setup

```bash
# Clone repository
git clone {info['remote']}

# Navigate to repo
cd {repo_name}
```

## Notes

- 
"""
            
            with open(note_path, 'w') as f:
                f.write(content)
        
        print(f"✓ Repository documentation: {note_path}")
        print(f"  Obsidian: [[{repo_name}]]")
    
    def log_activity(self, repo_name, message):
        """Log activity to repo note and daily note"""
        note_path = self.repos_dir / f"{repo_name}.md"
        
        if not note_path.exists():
            print(f"❌ Repository note not found: {repo_name}")
            print(f"   Create it first with: just link-repo /path/to/{repo_name}")
            return
        
        # Add to repo note
        with open(note_path, 'r') as f:
            content = f.read()
        
        today = datetime.now().strftime('%Y-%m-%d')
        time = datetime.now().strftime('%H:%M')
        
        activity_section = f"\n### {today}\n- {time} - {message}\n"
        
        # Find Recent Activity section
        if '## Recent Activity' in content:
            # Insert after Recent Activity header
            insert_pos = content.find('## Recent Activity') + len('## Recent Activity') + 1
            content = content[:insert_pos] + activity_section + content[insert_pos:]
        else:
            # Append to end
            content += f"\n## Recent Activity{activity_section}"
        
        with open(note_path, 'w') as f:
            f.write(content)
        
        print(f"✓ Logged to repo note: {repo_name}")
        
        # Also log to daily note via Obsidian CLI
        try:
            subprocess.run([
                'python3',
                str(self.CODE_PATH / 'scripts' / 'obsidian_cli.py'),
                'log',
                f"[{repo_name}] {message}"
            ], cwd=self.CODE_PATH)
            print(f"✓ Logged to daily note")
        except Exception as e:
            print(f"⚠️  Could not log to daily note: {e}")
    
    def list_repos(self):
        """List all tracked repositories"""
        if not self.repos_dir.exists():
            print("No repositories tracked yet")
            return
        
        repos = sorted(self.repos_dir.glob("*.md"))
        
        if not repos:
            print("No repositories tracked yet")
            return
        
        print(f"\n📂 Tracked Repositories ({len(repos)})\n")
        
        for repo in repos:
            with open(repo, 'r') as f:
                content = f.read()
            
            frontmatter = self.parse_frontmatter(content)
            name = repo.stem
            status = frontmatter.get('status', 'unknown')
            updated = frontmatter.get('updated', 'N/A')
            
            if updated != 'N/A':
                try:
                    dt = datetime.fromisoformat(updated)
                    days_ago = (datetime.now() - dt).days
                    if days_ago == 0:
                        updated = 'today'
                    elif days_ago == 1:
                        updated = 'yesterday'
                    else:
                        updated = f'{days_ago} days ago'
                except:
                    pass
            
            print(f"  • {name:<30} [{status:<10}] Updated: {updated}")
        
        print()
    
    def get_repo_links(self, repo_path):
        """Get Obsidian wiki links for a repository"""
        info = self.get_git_info(repo_path)
        
        if not info:
            print(f"❌ Not a valid git repository: {repo_path}")
            return
        
        repo_name = info['name']
        
        print(f"\n🔗 Obsidian Links for {repo_name}\n")
        print(f"  Wiki link: [[{repo_name}]]")
        print(f"  With alias: [[{repo_name}|{repo_name} Repo]]")
        print(f"  Embed: ![[{repo_name}]]")
        print()


def main():
    parser = argparse.ArgumentParser(
        description='Repository tracking and documentation bridge',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s create-template MyRepo           # Create tracking template
  %(prog)s link-repo /path/to/repo          # Link repo to vault
  %(prog)s log-activity myrepo "Bug fix"    # Log activity
  %(prog)s list                             # List tracked repos
  %(prog)s get-links /path/to/repo          # Get Obsidian links
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    # Create template
    template_parser = subparsers.add_parser('create-template', help='Create repo tracking template')
    template_parser.add_argument('name', help='Repository name')
    
    # Link repo
    link_parser = subparsers.add_parser('link-repo', help='Link repo to vault')
    link_parser.add_argument('path', help='Path to repository')
    
    # Log activity
    log_parser = subparsers.add_parser('log-activity', help='Log activity')
    log_parser.add_argument('repo', help='Repository name')
    log_parser.add_argument('message', help='Activity message')
    
    # List repos
    subparsers.add_parser('list', help='List tracked repositories')
    
    # Get links
    links_parser = subparsers.add_parser('get-links', help='Get Obsidian links')
    links_parser.add_argument('path', help='Path to repository')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    bridge = RepoBridge()
    
    if args.command == 'create-template':
        bridge.create_template(args.name)
    elif args.command == 'link-repo':
        bridge.link_repo(args.path)
    elif args.command == 'log-activity':
        bridge.log_activity(args.repo, args.message)
    elif args.command == 'list':
        bridge.list_repos()
    elif args.command == 'get-links':
        bridge.get_repo_links(args.path)

if __name__ == '__main__':
    main()
