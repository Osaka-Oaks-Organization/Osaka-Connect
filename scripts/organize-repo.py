#!/usr/bin/env python3
"""
=============================================================================
organize-repo
=============================================================================
PURPOSE : Organize repository structure with best practices
OWNER   : @m1876041
TYPE    : organize (file operations)
RUN     : python3 scripts/organize-repo.py --check (preview changes)
WRITES  : Various folders (creates organized structure)
CREATED : 2026-07-15
EXPIRES : n/a (permanent utility)
=============================================================================
"""
import os
import sys
import shutil
import argparse
from pathlib import Path
from datetime import datetime

# Track usage
try:
    from scripts._usage_tracker import track
    track("organize-repo")
except ImportError:
    pass


class RepoOrganizer:
    """Organize repository structure following best practices"""
    
    def __init__(self, dry_run=True):
        self.repo_path = Path(__file__).parent.parent
        self.dry_run = dry_run
        
        # Color codes
        self.GREEN = '\033[0;32m'
        self.BLUE = '\033[0;34m'
        self.YELLOW = '\033[1;33m'
        self.RED = '\033[0;31m'
        self.CYAN = '\033[0;36m'
        self.BOLD = '\033[1m'
        self.NC = '\033[0m'
        
        self.changes = []
    
    def log_change(self, action, path, reason):
        """Log a proposed change"""
        self.changes.append({
            'action': action,
            'path': path,
            'reason': reason
        })
    
    def check_structure(self):
        """Analyze current structure and suggest improvements"""
        print(f"\n{self.CYAN}{'='*70}{self.NC}")
        print(f"{self.BOLD}🔍 Repository Organization Analysis{self.NC}")
        print(f"{self.CYAN}{'='*70}{self.NC}\n")
        
        issues = []
        recommendations = []
        
        # Check 1: Scripts folder has markdown files
        scripts_md = list((self.repo_path / "scripts").glob("*.md"))
        if scripts_md:
            issues.append({
                'type': 'misplaced_docs',
                'files': scripts_md,
                'severity': 'medium',
                'fix': 'Move to docs/ folder'
            })
        
        # Check 2: .history folder exists and not in .gitignore
        history_path = self.repo_path / ".history"
        if history_path.exists():
            gitignore = self.repo_path / ".gitignore"
            if gitignore.exists():
                with open(gitignore) as f:
                    if '.history' not in f.read():
                        issues.append({
                            'type': 'history_not_ignored',
                            'files': [history_path],
                            'severity': 'low',
                            'fix': 'Add .history/ to .gitignore'
                        })
            
            # Count history files
            history_files = list(history_path.rglob("*"))
            if len(history_files) > 50:
                issues.append({
                    'type': 'history_bloat',
                    'files': history_files,
                    'severity': 'low',
                    'fix': f'Clean up {len(history_files)} old history files'
                })
        
        # Check 3: No tests folder
        if not (self.repo_path / "tests").exists():
            recommendations.append({
                'type': 'missing_tests',
                'action': 'Create tests/ folder for unit tests'
            })
        
        # Check 4: No config folder for organized configs
        config_files = [
            '.cursorrules', 'cursor-config.json', '.shellcheckrc',
            '.gitlab-ci.yml.template'
        ]
        root_configs = [f for f in config_files if (self.repo_path / f).exists()]
        if len(root_configs) > 3:
            recommendations.append({
                'type': 'scattered_configs',
                'action': f'Consider organizing {len(root_configs)} config files into .config/ or config/'
            })
        
        # Check 5: Multiple env files in root
        env_files = list(self.repo_path.glob(".env*"))
        if len(env_files) > 2:
            recommendations.append({
                'type': 'env_files',
                'action': f'Keep .env.template and .env.local, move others to env/ folder'
            })
        
        # Display results
        self._display_issues(issues)
        self._display_recommendations(recommendations)
        
        return issues, recommendations
    
    def _display_issues(self, issues):
        """Display found issues"""
        if not issues:
            print(f"{self.GREEN}✓ No critical issues found{self.NC}\n")
            return
        
        print(f"{self.BOLD}Issues Found:{self.NC}\n")
        
        for i, issue in enumerate(issues, 1):
            severity_color = {
                'high': self.RED,
                'medium': self.YELLOW,
                'low': self.BLUE
            }.get(issue['severity'], self.NC)
            
            print(f"{severity_color}{i}. {issue['type'].upper()}{self.NC}")
            print(f"   Severity: {severity_color}{issue['severity']}{self.NC}")
            
            if issue['type'] == 'misplaced_docs':
                print(f"   Files: {len(issue['files'])} markdown files in scripts/")
                for f in issue['files'][:3]:
                    print(f"     • {f.name}")
                if len(issue['files']) > 3:
                    print(f"     ... and {len(issue['files']) - 3} more")
            elif issue['type'] == 'history_bloat':
                print(f"   Files: {len(issue['files'])} history files")
            
            print(f"   {self.CYAN}Fix: {issue['fix']}{self.NC}\n")
    
    def _display_recommendations(self, recommendations):
        """Display recommendations"""
        if not recommendations:
            return
        
        print(f"{self.BOLD}Recommendations:{self.NC}\n")
        
        for i, rec in enumerate(recommendations, 1):
            print(f"{self.YELLOW}{i}. {rec['action']}{self.NC}")
    
    def organize(self):
        """Apply organization improvements"""
        print(f"\n{self.CYAN}{'='*70}{self.NC}")
        print(f"{self.BOLD}🗂️  Organizing Repository{self.NC}")
        print(f"{self.CYAN}{'='*70}{self.NC}\n")
        
        if self.dry_run:
            print(f"{self.YELLOW}[DRY RUN MODE - No changes will be made]{self.NC}\n")
        
        changes_made = 0
        
        # 1. Move markdown files from scripts/ to docs/
        changes_made += self._move_scripts_docs()
        
        # 2. Add .history to .gitignore
        changes_made += self._update_gitignore()
        
        # 3. Create recommended folder structure
        changes_made += self._create_folders()
        
        # 4. Organize env files
        changes_made += self._organize_env_files()
        
        # Summary
        print(f"\n{self.CYAN}{'─'*70}{self.NC}")
        print(f"{self.BOLD}Summary:{self.NC}")
        print(f"  Changes made: {self.GREEN}{changes_made}{self.NC}")
        
        if self.dry_run:
            print(f"\n{self.YELLOW}💡 Run with --apply to make changes{self.NC}")
        else:
            print(f"\n{self.GREEN}✅ Repository organized!{self.NC}")
        
        return changes_made
    
    def _move_scripts_docs(self):
        """Move markdown files from scripts/ to docs/"""
        scripts_path = self.repo_path / "scripts"
        docs_path = self.repo_path / "docs"
        
        md_files = list(scripts_path.glob("*.md"))
        if not md_files:
            return 0
        
        print(f"{self.BOLD}Moving documentation files:{self.NC}")
        
        for md_file in md_files:
            dest = docs_path / md_file.name
            
            # Check if file already exists in docs
            if dest.exists():
                print(f"{self.YELLOW}  ○ {md_file.name} (already in docs/){self.NC}")
                if not self.dry_run:
                    # Remove duplicate from scripts
                    md_file.unlink()
                continue
            
            print(f"{self.GREEN}  + {md_file.name} → docs/{self.NC}")
            
            if not self.dry_run:
                shutil.move(str(md_file), str(dest))
        
        print()
        return len(md_files)
    
    def _update_gitignore(self):
        """Add .history to .gitignore if not present"""
        gitignore = self.repo_path / ".gitignore"
        
        if not gitignore.exists():
            print(f"{self.YELLOW}  ⚠ .gitignore not found{self.NC}\n")
            return 0
        
        with open(gitignore) as f:
            content = f.read()
        
        if '.history' in content:
            return 0
        
        print(f"{self.BOLD}Updating .gitignore:{self.NC}")
        print(f"{self.GREEN}  + Add .history/ to .gitignore{self.NC}\n")
        
        if not self.dry_run:
            with open(gitignore, 'a') as f:
                f.write("\n# Local history (cursor/IDE)\n.history/\n")
        
        return 1
    
    def _create_folders(self):
        """Create recommended folder structure"""
        folders = {
            'tests': 'Unit tests and test fixtures',
            'examples': 'Example configurations and usage',
            'templates': 'Reusable templates',
        }
        
        print(f"{self.BOLD}Creating recommended folders:{self.NC}")
        
        created = 0
        for folder, desc in folders.items():
            folder_path = self.repo_path / folder
            
            if folder_path.exists():
                print(f"{self.BLUE}  ○ {folder}/ (already exists){self.NC}")
                continue
            
            print(f"{self.GREEN}  + {folder}/ - {desc}{self.NC}")
            
            if not self.dry_run:
                folder_path.mkdir(exist_ok=True)
                
                # Add README to each folder
                readme = folder_path / "README.md"
                readme.write_text(f"# {folder.capitalize()}\n\n{desc}\n")
            
            created += 1
        
        print()
        return created
    
    def _organize_env_files(self):
        """Organize environment files"""
        # Keep .env.template and .env.local in root
        # Move .env.prod, .env.metadata to env/ folder
        
        keep_in_root = {'.env.template', '.env.local'}
        move_files = []
        
        for env_file in self.repo_path.glob(".env*"):
            if env_file.name not in keep_in_root and env_file.is_file():
                move_files.append(env_file)
        
        if not move_files:
            return 0
        
        print(f"{self.BOLD}Organizing environment files:{self.NC}")
        
        env_folder = self.repo_path / "env"
        
        for env_file in move_files:
            print(f"{self.GREEN}  → {env_file.name} → env/{self.NC}")
            
            if not self.dry_run:
                env_folder.mkdir(exist_ok=True)
                shutil.move(str(env_file), str(env_folder / env_file.name))
        
        if not self.dry_run and env_folder.exists():
            readme = env_folder / "README.md"
            readme.write_text(
                "# Environment Files\n\n"
                "Additional environment configurations.\n\n"
                "Main files remain in root:\n"
                "- `.env.template` - Reference template\n"
                "- `.env.local` - Your local values\n"
            )
        
        print()
        return len(move_files)
    
    def clean_history(self):
        """Clean up old .history files"""
        history_path = self.repo_path / ".history"
        
        if not history_path.exists():
            print(f"{self.YELLOW}No .history folder found{self.NC}")
            return 0
        
        print(f"\n{self.CYAN}{'='*70}{self.NC}")
        print(f"{self.BOLD}🧹 Cleaning History Files{self.NC}")
        print(f"{self.CYAN}{'='*70}{self.NC}\n")
        
        if self.dry_run:
            print(f"{self.YELLOW}[DRY RUN MODE - No files will be deleted]{self.NC}\n")
        
        # Get all history files
        history_files = list(history_path.rglob("*"))
        history_files = [f for f in history_files if f.is_file()]
        
        if not history_files:
            print(f"{self.GREEN}✓ No history files to clean{self.NC}")
            return 0
        
        # Group by date
        now = datetime.now()
        old_files = []
        
        for f in history_files:
            age_days = (now.timestamp() - f.stat().st_mtime) / 86400
            if age_days > 7:  # Older than 7 days
                old_files.append(f)
        
        total_size = sum(f.stat().st_size for f in old_files)
        
        print(f"{self.BOLD}History files found:{self.NC}")
        print(f"  Total: {len(history_files)}")
        print(f"  Older than 7 days: {len(old_files)}")
        print(f"  Space to reclaim: {total_size / 1024:.1f} KB\n")
        
        if old_files:
            print(f"{self.YELLOW}Will delete:{self.NC}")
            for f in old_files[:10]:
                print(f"  • {f.name}")
            if len(old_files) > 10:
                print(f"  ... and {len(old_files) - 10} more\n")
            
            if not self.dry_run:
                for f in old_files:
                    f.unlink()
                print(f"\n{self.GREEN}✅ Cleaned {len(old_files)} old history files{self.NC}")
        
        return len(old_files)


def main():
    parser = argparse.ArgumentParser(
        description='Organize repository structure with best practices',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Check current organization and get recommendations
  python3 scripts/organize-repo.py --check
  
  # Preview what will be organized (dry run)
  python3 scripts/organize-repo.py --organize
  
  # Apply organization changes
  python3 scripts/organize-repo.py --organize --apply
  
  # Clean old history files
  python3 scripts/organize-repo.py --clean-history --apply
  
  # Do everything
  python3 scripts/organize-repo.py --all --apply
        """
    )
    
    parser.add_argument(
        '--check',
        action='store_true',
        help='Analyze structure and show recommendations'
    )
    
    parser.add_argument(
        '--organize',
        action='store_true',
        help='Organize repository structure'
    )
    
    parser.add_argument(
        '--clean-history',
        action='store_true',
        help='Clean up old .history files (>7 days)'
    )
    
    parser.add_argument(
        '--all',
        action='store_true',
        help='Run all organization tasks'
    )
    
    parser.add_argument(
        '--apply',
        action='store_true',
        help='Apply changes (without this, runs in dry-run mode)'
    )
    
    args = parser.parse_args()
    
    # Default to --check if no options specified
    if not any([args.check, args.organize, args.clean_history, args.all]):
        args.check = True
    
    organizer = RepoOrganizer(dry_run=not args.apply)
    
    try:
        if args.check or args.all:
            organizer.check_structure()
        
        if args.organize or args.all:
            organizer.organize()
        
        if args.clean_history or args.all:
            organizer.clean_history()
        
        sys.exit(0)
    
    except KeyboardInterrupt:
        print(f"\n\n{organizer.YELLOW}⚠️  Cancelled by user{organizer.NC}")
        sys.exit(1)
    except Exception as e:
        print(f"\n{organizer.RED}❌ Error: {e}{organizer.NC}")
        sys.exit(1)


if __name__ == '__main__':
    main()
