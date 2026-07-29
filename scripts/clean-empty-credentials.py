#!/usr/bin/env python3
"""
Clean Empty Credentials from Environment Files

Removes all environment variables that have empty values, keeping only:
- Variables with actual values
- Required variables (with placeholder comments)
- Section headers and comments
"""

import sys
from pathlib import Path
from typing import List, Tuple


class CredentialCleaner:
    """Clean empty credentials from environment files"""
    
    def __init__(self, env_file: Path):
        self.env_file = env_file
        self.backup_file = env_file.with_suffix('.local.backup')
        
        # Required variables to keep even if empty
        self.required_vars = {
            'APP_NAME',
            'APP_ENV',
            'DEBUG',
            'DATABASE_HOST',
            'DATABASE_NAME',
            'DATABASE_USER',
            'DATABASE_PASSWORD',
            'DATABASE_PORT'
        }
    
    def read_file(self) -> List[str]:
        """Read environment file"""
        if not self.env_file.exists():
            print(f"❌ File not found: {self.env_file}")
            sys.exit(1)
        
        with open(self.env_file, 'r') as f:
            return f.readlines()
    
    def create_backup(self, lines: List[str]):
        """Create backup of original file"""
        with open(self.backup_file, 'w') as f:
            f.writelines(lines)
        print(f"✓ Backup created: {self.backup_file}")
    
    def parse_line(self, line: str) -> Tuple[bool, str, str]:
        """
        Parse environment variable line
        
        Returns:
            (is_var, key, value)
        """
        line = line.strip()
        
        # Skip empty lines, comments, section headers
        if not line or line.startswith('#') or line.startswith('='):
            return (False, '', '')
        
        # Parse KEY=VALUE
        if '=' in line:
            parts = line.split('=', 1)
            key = parts[0].strip()
            value = parts[1].strip() if len(parts) > 1 else ''
            return (True, key, value)
        
        return (False, '', '')
    
    def should_keep(self, key: str, value: str) -> bool:
        """Determine if variable should be kept"""
        # Keep if has value
        if value:
            return True
        
        # Keep if required (even if empty)
        if key in self.required_vars:
            return True
        
        # Remove if empty and not required
        return False
    
    def clean_file(self, lines: List[str]) -> List[str]:
        """Clean empty credentials from file"""
        cleaned = []
        removed = []
        kept_empty_required = []
        
        for line in lines:
            is_var, key, value = self.parse_line(line)
            
            # Keep non-variable lines (comments, headers, empty lines)
            if not is_var:
                cleaned.append(line)
                continue
            
            # Check if should keep
            if self.should_keep(key, value):
                cleaned.append(line)
                if not value and key in self.required_vars:
                    kept_empty_required.append(key)
            else:
                removed.append(key)
        
        return cleaned, removed, kept_empty_required
    
    def write_file(self, lines: List[str]):
        """Write cleaned file"""
        with open(self.env_file, 'w') as f:
            f.writelines(lines)
    
    def run(self, dry_run: bool = False):
        """Run the cleanup process"""
        print("=" * 80)
        print("🧹 Cleaning Empty Credentials")
        print("=" * 80)
        print(f"\nFile: {self.env_file}")
        print()
        
        # Read file
        lines = self.read_file()
        print(f"✓ Read {len(lines)} lines")
        
        # Clean file
        cleaned_lines, removed, kept_empty = self.clean_file(lines)
        
        # Show results
        print()
        print("─" * 80)
        print("Results:")
        print("─" * 80)
        
        if removed:
            print(f"\n🗑️  Removed {len(removed)} empty credentials:")
            for key in sorted(removed):
                print(f"   ✗ {key}")
        else:
            print("\n✓ No empty credentials to remove")
        
        if kept_empty:
            print(f"\n📌 Kept {len(kept_empty)} empty required variables:")
            for key in sorted(kept_empty):
                print(f"   ⚠️  {key} (REQUIRED - please fill this)")
        
        # Calculate stats
        original_vars = sum(1 for line in lines if self.parse_line(line)[0])
        cleaned_vars = sum(1 for line in cleaned_lines if self.parse_line(line)[0])
        
        print()
        print("─" * 80)
        print("Summary:")
        print("─" * 80)
        print(f"  Original variables:  {original_vars}")
        print(f"  Cleaned variables:   {cleaned_vars}")
        print(f"  Removed:             {len(removed)}")
        print(f"  Kept (empty but required): {len(kept_empty)}")
        
        # Dry run or apply
        if dry_run:
            print()
            print("🔍 DRY RUN - No changes made")
            print("💡 Run without --dry-run to apply changes")
        else:
            # Create backup
            self.create_backup(lines)
            
            # Write cleaned file
            self.write_file(cleaned_lines)
            
            print()
            print("✅ File cleaned successfully!")
            print(f"📁 Original backed up to: {self.backup_file}")
            
            if kept_empty:
                print()
                print("⚠️  Action needed: Fill required empty variables:")
                print("   Run: just add-creds")
        
        print()
        print("=" * 80)


def main():
    """Main entry point"""
    import argparse
    
    parser = argparse.ArgumentParser(
        description='Clean empty credentials from environment files'
    )
    parser.add_argument(
        'file',
        nargs='?',
        default='.env.local',
        help='Environment file to clean (default: .env.local)'
    )
    parser.add_argument(
        '--dry-run',
        action='store_true',
        help='Show what would be removed without making changes'
    )
    
    args = parser.parse_args()
    
    # Resolve file path
    env_file = Path(args.file)
    if not env_file.is_absolute():
        # Look in current directory or CODE directory
        if not env_file.exists():
            code_dir = Path(__file__).parent.parent
            env_file = code_dir / args.file
    
    # Run cleaner
    cleaner = CredentialCleaner(env_file)
    cleaner.run(dry_run=args.dry_run)


if __name__ == '__main__':
    main()
