#!/usr/bin/env python3
"""
=============================================================================
link-vault-to-ide
=============================================================================
PURPOSE : Link Obsidian vault folders into IDE for live editing
OWNER   : @m1876041
TYPE    : setup (symlink creation)
RUN     : python3 scripts/link-vault-to-ide.py --setup
WRITES  : Symlinks in vault/ folder
CREATED : 2026-07-15
EXPIRES : n/a (permanent utility)
=============================================================================
"""
import os
import sys
import json
import argparse
from pathlib import Path
from datetime import datetime

# Track usage
try:
    from scripts._usage_tracker import track
    track("link-vault-to-ide")
except ImportError:
    pass


class VaultLinker:
    """Link Obsidian vault folders into IDE workspace"""
    
    def __init__(self):
        self.code_path = Path(__file__).parent.parent
        self.vault_path = Path("/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub")
        self.links_path = self.code_path / "vault"
        
        # Color codes
        self.GREEN = '\033[0;32m'
        self.BLUE = '\033[0;34m'
        self.YELLOW = '\033[1;33m'
        self.RED = '\033[0;31m'
        self.CYAN = '\033[0;36m'
        self.BOLD = '\033[1m'
        self.NC = '\033[0m'
        
        # Folders to link
        self.link_config = {
            '01_Daily': {
                'link_name': 'daily-notes',
                'description': 'Daily notes and journals',
                'watch': True
            },
            '02_Projects': {
                'link_name': 'projects',
                'description': 'Project documentation',
                'watch': True
            },
            '03_Resources': {
                'link_name': 'resources',
                'description': 'Learning resources and references',
                'watch': False
            },
            '04_Runbooks': {
                'link_name': 'runbooks',
                'description': 'Operational runbooks',
                'watch': True
            },
            '05_Documentation/CODE': {
                'link_name': 'synced-docs',
                'description': 'Synced CODE documentation',
                'watch': True
            },
            '_Templates': {
                'link_name': 'templates',
                'description': 'Obsidian templates',
                'watch': False
            }
        }
    
    def check_vault(self):
        """Verify vault exists"""
        if not self.vault_path.exists():
            print(f"{self.RED}❌ Vault not found at: {self.vault_path}{self.NC}")
            return False
        
        print(f"{self.GREEN}✓ Vault found: {self.vault_path}{self.NC}")
        return True
    
    def create_symlinks(self, dry_run=False):
        """Create symlinks from vault to IDE"""
        if not self.check_vault():
            return False
        
        print(f"\n{self.CYAN}{'='*70}{self.NC}")
        print(f"{self.BOLD}🔗 Linking Obsidian Vault to IDE{self.NC}")
        print(f"{self.CYAN}{'='*70}{self.NC}\n")
        
        if dry_run:
            print(f"{self.YELLOW}[DRY RUN MODE - No links will be created]{self.NC}\n")
        
        # Create vault/ directory
        if not dry_run:
            self.links_path.mkdir(exist_ok=True)
        
        print(f"{self.BOLD}Creating symlinks in: {self.BLUE}{self.links_path}{self.NC}\n")
        
        created = 0
        skipped = 0
        errors = 0
        
        for vault_folder, config in self.link_config.items():
            source = self.vault_path / vault_folder
            target = self.links_path / config['link_name']
            
            # Check if source exists
            if not source.exists():
                print(f"{self.YELLOW}⚠ {vault_folder:<30} (source not found){self.NC}")
                errors += 1
                continue
            
            # Check if link already exists
            if target.exists():
                if target.is_symlink() and target.resolve() == source.resolve():
                    print(f"{self.BLUE}○ {config['link_name']:<20} → {vault_folder}{self.NC}")
                    skipped += 1
                    continue
                else:
                    print(f"{self.YELLOW}⚠ {config['link_name']:<20} (exists but not correct link){self.NC}")
                    if not dry_run:
                        target.unlink()
            
            # Create symlink
            print(f"{self.GREEN}+ {config['link_name']:<20} → {vault_folder}{self.NC}")
            print(f"  {self.CYAN}{config['description']}{self.NC}")
            
            if not dry_run:
                target.symlink_to(source)
            
            created += 1
        
        # Create README
        if not dry_run:
            self._create_vault_readme()
        
        # Summary
        print(f"\n{self.CYAN}{'─'*70}{self.NC}")
        print(f"{self.BOLD}Summary:{self.NC}")
        print(f"  {self.GREEN}✓ Created: {created}{self.NC}")
        print(f"  {self.BLUE}○ Skipped: {skipped}{self.NC}")
        if errors > 0:
            print(f"  {self.RED}✗ Errors:  {errors}{self.NC}")
        
        if dry_run:
            print(f"\n{self.YELLOW}💡 Run with --setup to create links{self.NC}")
        else:
            print(f"\n{self.GREEN}✅ Vault linked to IDE!{self.NC}")
            print(f"\n{self.BOLD}Access in IDE:{self.NC}")
            print(f"  {self.BLUE}vault/{self.NC} folder in your workspace")
            print(f"\n{self.BOLD}Quick access:{self.NC}")
            print(f"  {self.CYAN}code vault/daily-notes/{self.NC}")
            print(f"  {self.CYAN}code vault/projects/{self.NC}")
            print(f"  {self.CYAN}code vault/runbooks/{self.NC}")
        
        return True
    
    def _create_vault_readme(self):
        """Create README in vault/ folder"""
        readme = self.links_path / "README.md"
        
        content = f"""# 🔗 Obsidian Vault Links

This folder contains symlinks to your Obsidian vault for live editing in the IDE.

## 📂 Linked Folders

"""
        
        for vault_folder, config in self.link_config.items():
            source = self.vault_path / vault_folder
            if source.exists():
                content += f"### `{config['link_name']}/` → `{vault_folder}`\n"
                content += f"{config['description']}\n\n"
        
        content += f"""
## ✏️ Live Editing

**Edit files directly in your IDE:**
```bash
code vault/daily-notes/2026-07-15.md
code vault/projects/MyProject.md
code vault/runbooks/Deployment.md
```

**Changes sync instantly** to your Obsidian vault!

## 🔄 Bidirectional Sync

- **Edit in IDE** → Changes appear in Obsidian
- **Edit in Obsidian** → Changes appear in IDE
- **Auto-refresh** - Both tools see changes immediately

## 🎯 Common Tasks

### Open Today's Daily Note
```bash
code vault/daily-notes/$(date +%Y-%m-%d).md
```

### Find Project Files
```bash
ls vault/projects/
find vault/projects/ -name "*.md"
```

### Search Across Vault
```bash
grep -r "search term" vault/
```

### Edit Runbook
```bash
code vault/runbooks/PATH_TO_PROD_RUNBOOK.md
```

## 🚀 Quick Commands

See `just vault-*` commands for more operations:
```bash
just vault-info        # Show vault info
just vault-daily       # Open today's daily note
just vault-search "query"  # Search vault
```

## ⚠️ Important Notes

### These are symlinks (symbolic links)
- Not copies - direct links to vault
- Changes are immediate
- Deleting a symlink doesn't delete the vault
- Deleting files inside DOES affect the vault

### Git
- Symlinks are gitignored
- Don't commit vault content to CODE repo
- Keep vault separate

### Conflicts
- If you edit the same file in both IDE and Obsidian simultaneously, last save wins
- Obsidian auto-saves frequently
- IDE saves on Ctrl+S / Cmd+S

## 🛠️ Maintenance

### Recreate Links
```bash
just link-vault
```

### Remove Links
```bash
rm -rf vault/
```

### Check Links
```bash
ls -la vault/
```

---

**Last linked:** {datetime.now().strftime('%Y-%m-%d %H:%M')}
**Vault location:** `{self.vault_path}`
"""
        
        readme.write_text(content)
    
    def status(self):
        """Show current link status"""
        if not self.check_vault():
            return False
        
        print(f"\n{self.CYAN}{'='*70}{self.NC}")
        print(f"{self.BOLD}🔗 Vault Link Status{self.NC}")
        print(f"{self.CYAN}{'='*70}{self.NC}\n")
        
        print(f"{self.BOLD}Vault Location:{self.NC}")
        print(f"  {self.vault_path}\n")
        
        print(f"{self.BOLD}Links Location:{self.NC}")
        print(f"  {self.links_path}\n")
        
        if not self.links_path.exists():
            print(f"{self.YELLOW}⚠️  No links created yet{self.NC}")
            print(f"\n{self.CYAN}Run: {self.BOLD}just link-vault{self.CYAN} to create links{self.NC}")
            return True
        
        print(f"{self.BOLD}Link Status:{self.NC}\n")
        
        total = 0
        working = 0
        broken = 0
        
        for vault_folder, config in self.link_config.items():
            source = self.vault_path / vault_folder
            target = self.links_path / config['link_name']
            total += 1
            
            if not source.exists():
                status = f"{self.RED}✗ source missing{self.NC}"
                broken += 1
            elif not target.exists():
                status = f"{self.YELLOW}○ not linked{self.NC}"
            elif target.is_symlink() and target.resolve() == source.resolve():
                status = f"{self.GREEN}✓ linked{self.NC}"
                working += 1
            else:
                status = f"{self.RED}✗ broken link{self.NC}"
                broken += 1
            
            print(f"  {config['link_name']:<20} {status}")
        
        print(f"\n{self.CYAN}{'─'*70}{self.NC}")
        print(f"{self.BOLD}Summary:{self.NC}")
        print(f"  Total: {total}")
        print(f"  {self.GREEN}Working: {working}{self.NC}")
        if broken > 0:
            print(f"  {self.RED}Broken: {broken}{self.NC}")
        
        if working == total:
            print(f"\n{self.GREEN}✅ All links working!{self.NC}")
        elif working == 0:
            print(f"\n{self.YELLOW}💡 Run: {self.BOLD}just link-vault{self.YELLOW} to create links{self.NC}")
        else:
            print(f"\n{self.YELLOW}💡 Run: {self.BOLD}just link-vault{self.YELLOW} to fix broken links{self.NC}")
        
        return True
    
    def remove_links(self):
        """Remove all symlinks"""
        if not self.links_path.exists():
            print(f"{self.YELLOW}No links to remove{self.NC}")
            return True
        
        print(f"\n{self.CYAN}{'='*70}{self.NC}")
        print(f"{self.BOLD}🗑️  Removing Vault Links{self.NC}")
        print(f"{self.CYAN}{'='*70}{self.NC}\n")
        
        # List what will be removed
        links = list(self.links_path.iterdir())
        
        print(f"{self.BOLD}Will remove:{self.NC}")
        for link in links:
            if link.is_symlink():
                print(f"  {self.YELLOW}✗ {link.name}{self.NC}")
        
        print(f"\n{self.RED}⚠️  This will remove symlinks (vault content is safe){self.NC}")
        
        confirm = input(f"\n{self.BOLD}Remove links? [y/N]: {self.NC}")
        
        if confirm.lower() != 'y':
            print(f"{self.YELLOW}Cancelled{self.NC}")
            return False
        
        # Remove symlinks
        import shutil
        shutil.rmtree(self.links_path)
        
        print(f"\n{self.GREEN}✅ Links removed{self.NC}")
        print(f"{self.BLUE}💡 Vault content is safe at: {self.vault_path}{self.NC}")
        
        return True
    
    def update_gitignore(self):
        """Add vault/ to .gitignore"""
        gitignore = self.code_path / ".gitignore"
        
        if not gitignore.exists():
            print(f"{self.YELLOW}⚠️  .gitignore not found{self.NC}")
            return False
        
        with open(gitignore) as f:
            content = f.read()
        
        if 'vault/' in content:
            print(f"{self.GREEN}✓ vault/ already in .gitignore{self.NC}")
            return True
        
        print(f"{self.YELLOW}Adding vault/ to .gitignore...{self.NC}")
        
        with open(gitignore, 'a') as f:
            f.write("\n# Obsidian vault symlinks\nvault/\n")
        
        print(f"{self.GREEN}✓ Updated .gitignore{self.NC}")
        return True


def main():
    parser = argparse.ArgumentParser(
        description='Link Obsidian vault folders into IDE for live editing',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Check current link status
  python3 scripts/link-vault-to-ide.py --status
  
  # Preview what will be linked (dry run)
  python3 scripts/link-vault-to-ide.py
  
  # Create symlinks
  python3 scripts/link-vault-to-ide.py --setup
  
  # Remove all links
  python3 scripts/link-vault-to-ide.py --remove
  
After setup, access vault in IDE:
  code vault/daily-notes/
  code vault/projects/
  code vault/runbooks/
        """
    )
    
    parser.add_argument(
        '--setup',
        action='store_true',
        help='Create symlinks (without this, runs in dry-run mode)'
    )
    
    parser.add_argument(
        '--status',
        action='store_true',
        help='Show link status'
    )
    
    parser.add_argument(
        '--remove',
        action='store_true',
        help='Remove all symlinks'
    )
    
    args = parser.parse_args()
    
    linker = VaultLinker()
    
    try:
        if args.status:
            success = linker.status()
        elif args.remove:
            success = linker.remove_links()
        else:
            # Default: create links
            if args.setup:
                linker.update_gitignore()
            success = linker.create_symlinks(dry_run=not args.setup)
        
        sys.exit(0 if success else 1)
    
    except KeyboardInterrupt:
        print(f"\n\n{linker.YELLOW}⚠️  Cancelled{linker.NC}")
        sys.exit(1)
    except Exception as e:
        print(f"\n{linker.RED}❌ Error: {e}{linker.NC}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == '__main__':
    main()
