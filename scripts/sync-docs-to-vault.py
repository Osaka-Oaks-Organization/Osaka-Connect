#!/usr/bin/env python3
"""
=============================================================================
sync-docs-to-vault
=============================================================================
PURPOSE : Sync documentation from IDE (docs/) to Obsidian vault
OWNER   : @m1876041
TYPE    : sync (bidirectional or one-way)
RUN     : just sync-docs (or python3 scripts/sync-docs-to-vault.py)
WRITES  : Obsidian vault documentation folder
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
    track("sync-docs-to-vault")
except ImportError:
    pass

class DocsSync:
    """Sync documentation between IDE and Obsidian vault"""
    
    def __init__(self):
        self.code_path = Path(__file__).parent.parent
        self.docs_path = self.code_path / "docs"
        self.vault_path = Path("/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub")
        self.vault_docs_path = self.vault_path / "05_Documentation" / "CODE"
        
        # Color codes
        self.GREEN = '\033[0;32m'
        self.BLUE = '\033[0;34m'
        self.YELLOW = '\033[1;33m'
        self.RED = '\033[0;31m'
        self.CYAN = '\033[0;36m'
        self.BOLD = '\033[1m'
        self.NC = '\033[0m'
    
    def check_paths(self):
        """Verify all required paths exist"""
        if not self.docs_path.exists():
            print(f"{self.RED}❌ docs/ folder not found at: {self.docs_path}{self.NC}")
            return False
        
        if not self.vault_path.exists():
            print(f"{self.RED}❌ Vault not found at: {self.vault_path}{self.NC}")
            return False
        
        return True
    
    def create_vault_docs_folder(self):
        """Create documentation folder in vault if it doesn't exist"""
        self.vault_docs_path.mkdir(parents=True, exist_ok=True)
        print(f"{self.GREEN}✓ Vault docs folder ready: {self.vault_docs_path}{self.NC}")
    
    def sync_to_vault(self, dry_run=False):
        """Sync docs from IDE to Obsidian vault"""
        if not self.check_paths():
            return False
        
        print(f"\n{self.CYAN}{'='*60}{self.NC}")
        print(f"{self.BOLD}📚 Syncing Documentation: IDE → Obsidian{self.NC}")
        print(f"{self.CYAN}{'='*60}{self.NC}\n")
        
        print(f"Source:      {self.BLUE}{self.docs_path}{self.NC}")
        print(f"Destination: {self.BLUE}{self.vault_docs_path}{self.NC}\n")
        
        if dry_run:
            print(f"{self.YELLOW}[DRY RUN MODE - No files will be changed]{self.NC}\n")
        
        # Create vault docs folder
        if not dry_run:
            self.create_vault_docs_folder()
        
        # Get all markdown files
        md_files = sorted(self.docs_path.glob("*.md"))
        
        if not md_files:
            print(f"{self.YELLOW}⚠️  No markdown files found in docs/{self.NC}")
            return True
        
        copied = 0
        updated = 0
        skipped = 0
        
        for src_file in md_files:
            dest_file = self.vault_docs_path / src_file.name
            
            # Check if file needs updating
            needs_update = True
            action = "copy"
            
            if dest_file.exists():
                src_mtime = src_file.stat().st_mtime
                dest_mtime = dest_file.stat().st_mtime
                
                if src_mtime <= dest_mtime:
                    needs_update = False
                    action = "skip"
                    skipped += 1
                else:
                    action = "update"
                    updated += 1
            else:
                copied += 1
            
            # Show what will happen
            if action == "skip":
                icon = "○"
                color = self.NC
            elif action == "update":
                icon = "↻"
                color = self.YELLOW
            else:
                icon = "+"
                color = self.GREEN
            
            print(f"{color}{icon} {src_file.name:<40} [{action}]{self.NC}")
            
            # Copy file
            if needs_update and not dry_run:
                shutil.copy2(src_file, dest_file)
        
        # Summary
        print(f"\n{self.CYAN}{'─'*60}{self.NC}")
        print(f"{self.BOLD}Summary:{self.NC}")
        print(f"  {self.GREEN}✓ Copied:  {copied}{self.NC}")
        print(f"  {self.YELLOW}↻ Updated: {updated}{self.NC}")
        print(f"  ○ Skipped: {skipped}")
        print(f"  {self.BOLD}Total:     {len(md_files)}{self.NC}")
        
        if dry_run:
            print(f"\n{self.YELLOW}💡 Run without --dry-run to apply changes{self.NC}")
        else:
            print(f"\n{self.GREEN}✅ Documentation synced to Obsidian vault!{self.NC}")
            self.log_to_obsidian(copied, updated)
        
        return True
    
    def sync_from_vault(self, dry_run=False):
        """Sync docs from Obsidian vault back to IDE"""
        if not self.check_paths():
            return False
        
        print(f"\n{self.CYAN}{'='*60}{self.NC}")
        print(f"{self.BOLD}📚 Syncing Documentation: Obsidian → IDE{self.NC}")
        print(f"{self.CYAN}{'='*60}{self.NC}\n")
        
        if not self.vault_docs_path.exists():
            print(f"{self.YELLOW}⚠️  No documentation found in vault at: {self.vault_docs_path}{self.NC}")
            return True
        
        print(f"Source:      {self.BLUE}{self.vault_docs_path}{self.NC}")
        print(f"Destination: {self.BLUE}{self.docs_path}{self.NC}\n")
        
        if dry_run:
            print(f"{self.YELLOW}[DRY RUN MODE - No files will be changed]{self.NC}\n")
        
        md_files = sorted(self.vault_docs_path.glob("*.md"))
        
        if not md_files:
            print(f"{self.YELLOW}⚠️  No markdown files found in vault docs{self.NC}")
            return True
        
        copied = 0
        updated = 0
        skipped = 0
        
        for src_file in md_files:
            dest_file = self.docs_path / src_file.name
            
            needs_update = True
            action = "copy"
            
            if dest_file.exists():
                src_mtime = src_file.stat().st_mtime
                dest_mtime = dest_file.stat().st_mtime
                
                if src_mtime <= dest_mtime:
                    needs_update = False
                    action = "skip"
                    skipped += 1
                else:
                    action = "update"
                    updated += 1
            else:
                copied += 1
            
            if action == "skip":
                icon = "○"
                color = self.NC
            elif action == "update":
                icon = "↻"
                color = self.YELLOW
            else:
                icon = "+"
                color = self.GREEN
            
            print(f"{color}{icon} {src_file.name:<40} [{action}]{self.NC}")
            
            if needs_update and not dry_run:
                shutil.copy2(src_file, dest_file)
        
        print(f"\n{self.CYAN}{'─'*60}{self.NC}")
        print(f"{self.BOLD}Summary:{self.NC}")
        print(f"  {self.GREEN}✓ Copied:  {copied}{self.NC}")
        print(f"  {self.YELLOW}↻ Updated: {updated}{self.NC}")
        print(f"  ○ Skipped: {skipped}")
        print(f"  {self.BOLD}Total:     {len(md_files)}{self.NC}")
        
        if dry_run:
            print(f"\n{self.YELLOW}💡 Run without --dry-run to apply changes{self.NC}")
        else:
            print(f"\n{self.GREEN}✅ Documentation synced from Obsidian!{self.NC}")
        
        return True
    
    def status(self):
        """Show sync status between IDE and vault"""
        if not self.check_paths():
            return False
        
        print(f"\n{self.CYAN}{'='*60}{self.NC}")
        print(f"{self.BOLD}📊 Documentation Sync Status{self.NC}")
        print(f"{self.CYAN}{'='*60}{self.NC}\n")
        
        print(f"{self.BOLD}Paths:{self.NC}")
        print(f"  IDE:    {self.docs_path}")
        print(f"  Vault:  {self.vault_docs_path}")
        print()
        
        # Check IDE docs
        ide_docs = sorted(self.docs_path.glob("*.md")) if self.docs_path.exists() else []
        print(f"{self.BOLD}IDE Documentation:{self.NC}")
        print(f"  Files: {len(ide_docs)}")
        
        # Check vault docs
        vault_docs = sorted(self.vault_docs_path.glob("*.md")) if self.vault_docs_path.exists() else []
        print(f"\n{self.BOLD}Vault Documentation:{self.NC}")
        print(f"  Files: {len(vault_docs)}")
        
        # Compare
        ide_names = {f.name for f in ide_docs}
        vault_names = {f.name for f in vault_docs}
        
        only_in_ide = ide_names - vault_names
        only_in_vault = vault_names - ide_names
        in_both = ide_names & vault_names
        
        print(f"\n{self.BOLD}Comparison:{self.NC}")
        print(f"  In both:        {len(in_both)}")
        print(f"  Only in IDE:    {len(only_in_ide)}")
        print(f"  Only in vault:  {len(only_in_vault)}")
        
        if only_in_ide:
            print(f"\n{self.YELLOW}Files only in IDE (will be synced):{self.NC}")
            for name in sorted(only_in_ide)[:5]:
                print(f"  • {name}")
            if len(only_in_ide) > 5:
                print(f"  ... and {len(only_in_ide) - 5} more")
        
        if only_in_vault:
            print(f"\n{self.YELLOW}Files only in vault:{self.NC}")
            for name in sorted(only_in_vault)[:5]:
                print(f"  • {name}")
            if len(only_in_vault) > 5:
                print(f"  ... and {len(only_in_vault) - 5} more")
        
        print()
        return True
    
    def log_to_obsidian(self, copied, updated):
        """Log sync action to Obsidian daily note"""
        try:
            from scripts._usage_tracker import track
            msg = f"Synced docs to vault: {copied} new, {updated} updated"
            
            import subprocess
            subprocess.run(
                ['python3', str(self.code_path / 'scripts' / 'run-obsidian-cli.py'), 'log', msg],
                capture_output=True,
                cwd=self.code_path
            )
        except:
            pass


def main():
    parser = argparse.ArgumentParser(
        description='Sync documentation between IDE and Obsidian vault',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Sync docs from IDE to vault
  python3 scripts/sync-docs-to-vault.py
  
  # Preview what will be synced (dry run)
  python3 scripts/sync-docs-to-vault.py --dry-run
  
  # Sync from vault back to IDE
  python3 scripts/sync-docs-to-vault.py --from-vault
  
  # Check sync status
  python3 scripts/sync-docs-to-vault.py --status
        """
    )
    
    parser.add_argument(
        '--dry-run',
        action='store_true',
        help='Show what would be synced without making changes'
    )
    
    parser.add_argument(
        '--from-vault',
        action='store_true',
        help='Sync FROM vault TO IDE (reverse direction)'
    )
    
    parser.add_argument(
        '--status',
        action='store_true',
        help='Show sync status without syncing'
    )
    
    args = parser.parse_args()
    
    syncer = DocsSync()
    
    if args.status:
        success = syncer.status()
    elif args.from_vault:
        success = syncer.sync_from_vault(dry_run=args.dry_run)
    else:
        success = syncer.sync_to_vault(dry_run=args.dry_run)
    
    sys.exit(0 if success else 1)


if __name__ == '__main__':
    main()
