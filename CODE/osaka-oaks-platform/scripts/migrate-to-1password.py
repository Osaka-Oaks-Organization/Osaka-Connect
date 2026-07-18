#!/usr/bin/env python3
"""
Migrate Credentials to 1Password CLI

Reads credentials from .env files and stores them in 1Password.
"""

import subprocess
import sys
import json
from pathlib import Path
from typing import Dict, List, Optional


class OnePasswordMigration:
    """Migrate credentials to 1Password"""
    
    def __init__(self, env_file: Path, vault: str = "Private", exclude: List[str] = None):
        self.env_file = env_file
        self.vault = vault
        self.exclude = [k.upper() for k in (exclude or [])]
    
    def check_op_cli(self) -> bool:
        """Check if 1Password CLI is installed and user is signed in"""
        try:
            result = subprocess.run(
                ['op', 'whoami'],
                capture_output=True,
                text=True
            )
            if result.returncode == 0:
                print(f"✓ Signed in to 1Password as: {result.stdout.strip()}")
                return True
            else:
                print("❌ Not signed in to 1Password")
                print("💡 Run: eval $(op signin)")
                return False
        except FileNotFoundError:
            print("❌ 1Password CLI not found")
            print("💡 Install: brew install 1password-cli")
            return False
    
    def read_credentials(self) -> Dict[str, str]:
        """Read credentials from env file"""
        if not self.env_file.exists():
            print(f"❌ File not found: {self.env_file}")
            sys.exit(1)
        
        credentials = {}
        excluded_count = 0
        
        with open(self.env_file, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    key = key.strip()
                    value = value.strip()
                    
                    # Check if excluded
                    if key.upper() in self.exclude:
                        excluded_count += 1
                        continue
                    
                    # Only include credentials with values
                    if value and self.is_credential(key):
                        credentials[key] = value
        
        if excluded_count > 0:
            print(f"ℹ️  Excluded {excluded_count} credential(s) from migration")
        
        return credentials
    
    def is_credential(self, key: str) -> bool:
        """Check if key is a credential (not config)"""
        credential_patterns = [
            'KEY', 'TOKEN', 'SECRET', 'PASSWORD', 'API',
            'CLIENT_ID', 'CLIENT_SECRET', 'CREDENTIALS'
        ]
        key_upper = key.upper()
        return any(pattern in key_upper for pattern in credential_patterns)
    
    def get_credential_category(self, key: str) -> str:
        """Determine credential category"""
        key_upper = key.upper()
        
        if 'OPENAI' in key_upper:
            return 'OpenAI API'
        elif 'CLAUDE' in key_upper or 'ANTHROPIC' in key_upper:
            return 'Claude API'
        elif 'GEMINI' in key_upper or 'GOOGLE' in key_upper:
            return 'Gemini API'
        elif 'GITHUB' in key_upper:
            return 'GitHub'
        elif 'GITLAB' in key_upper:
            return 'GitLab'
        elif 'AWS' in key_upper:
            return 'AWS'
        elif 'DATABASE' in key_upper or 'DB_' in key_upper:
            return 'Database'
        elif 'STRIPE' in key_upper:
            return 'Stripe'
        elif 'SENDGRID' in key_upper:
            return 'SendGrid'
        elif 'TWILIO' in key_upper:
            return 'Twilio'
        elif 'REDIS' in key_upper:
            return 'Redis'
        elif 'JWT' in key_upper or 'SESSION' in key_upper:
            return 'Authentication'
        elif 'SSH' in key_upper:
            return 'SSH Keys'
        else:
            return 'API Keys'
    
    def store_in_1password(self, key: str, value: str, category: str) -> bool:
        """Store credential in 1Password"""
        try:
            # Create item title
            item_title = f"{category} - {key}"
            
            # Create item with op CLI
            # Format: op item create --category="API Credential" --title="..." --vault="..." field=value
            cmd = [
                'op', 'item', 'create',
                '--category=API Credential',
                f'--title={item_title}',
                f'--vault={self.vault}',
                f'credential={value}',
                f'field_name={key}',
                f'notesPlain=Migrated from {self.env_file.name}'
            ]
            
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True
            )
            
            if result.returncode == 0:
                print(f"  ✓ Stored: {key}")
                return True
            else:
                # Check if item already exists
                if 'already exists' in result.stderr.lower():
                    print(f"  ⚠️  Already exists: {key}")
                    return True
                else:
                    print(f"  ✗ Failed: {key}")
                    print(f"     Error: {result.stderr}")
                    return False
                    
        except Exception as e:
            print(f"  ✗ Error storing {key}: {e}")
            return False
    
    def migrate(self, dry_run: bool = False):
        """Migrate credentials to 1Password"""
        print("=" * 80)
        print("🔐 Migrate Credentials to 1Password")
        print("=" * 80)
        print()
        
        # Check 1Password CLI
        if not self.check_op_cli():
            sys.exit(1)
        
        print()
        print(f"Source: {self.env_file}")
        print(f"Vault:  {self.vault}")
        print()
        
        # Read credentials
        credentials = self.read_credentials()
        
        if not credentials:
            print("❌ No credentials found in file")
            sys.exit(1)
        
        print(f"Found {len(credentials)} credentials:")
        print()
        
        # Group by category
        by_category = {}
        for key, value in credentials.items():
            category = self.get_credential_category(key)
            if category not in by_category:
                by_category[category] = []
            by_category[category].append((key, value))
        
        # Show grouped credentials
        for category, items in sorted(by_category.items()):
            print(f"📁 {category}")
            for key, value in items:
                value_preview = value[:20] + '...' if len(value) > 20 else value
                print(f"   • {key}: {value_preview}")
            print()
        
        if dry_run:
            print("🔍 DRY RUN - No changes made")
            print("💡 Run without --dry-run to migrate")
            return
        
        # Confirm migration
        print("⚠️  This will create items in your 1Password vault")
        response = input("Continue? (y/N): ")
        if response.lower() != 'y':
            print("❌ Migration cancelled")
            sys.exit(0)
        
        print()
        print("─" * 80)
        print("Migrating...")
        print("─" * 80)
        print()
        
        # Migrate each credential
        success_count = 0
        for category, items in sorted(by_category.items()):
            print(f"📁 {category}")
            for key, value in items:
                if self.store_in_1password(key, value, category):
                    success_count += 1
            print()
        
        print("─" * 80)
        print(f"✅ Migration complete: {success_count}/{len(credentials)} credentials stored")
        print("─" * 80)
        print()
        print("🎯 Next steps:")
        print("   1. Verify in 1Password app or run: op item list")
        print("   2. Test retrieval: just op-get <credential_name>")
        print("   3. Update your workflow to use 1Password")
        print()


def main():
    """Main entry point"""
    import argparse
    
    parser = argparse.ArgumentParser(
        description='Migrate credentials from .env to 1Password'
    )
    parser.add_argument(
        'file',
        nargs='?',
        default='.env.local',
        help='Environment file to migrate (default: .env.local)'
    )
    parser.add_argument(
        '--vault',
        default='Private',
        help='1Password vault name (default: Private)'
    )
    parser.add_argument(
        '--dry-run',
        action='store_true',
        help='Show what would be migrated without making changes'
    )
    parser.add_argument(
        '--exclude',
        nargs='+',
        help='Credential names to exclude from migration (e.g., DEMO_API_KEY TEST_KEY)'
    )
    
    args = parser.parse_args()
    
    # Resolve file path
    env_file = Path(args.file)
    if not env_file.is_absolute():
        if not env_file.exists():
            code_dir = Path(__file__).parent.parent
            env_file = code_dir / args.file
    
    # Run migration
    migration = OnePasswordMigration(env_file, args.vault, exclude=args.exclude)
    migration.migrate(dry_run=args.dry_run)


if __name__ == '__main__':
    main()
