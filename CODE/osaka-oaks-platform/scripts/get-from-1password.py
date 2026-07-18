#!/usr/bin/env python3
"""
Retrieve Credentials from 1Password CLI

Fetches credentials from 1Password and optionally updates .env files.
"""

import subprocess
import sys
import json
from pathlib import Path
from typing import Optional


class OnePasswordRetrieval:
    """Retrieve credentials from 1Password"""
    
    def __init__(self, vault: str = "Private"):
        self.vault = vault
    
    def check_op_cli(self) -> bool:
        """Check if 1Password CLI is installed and user is signed in"""
        try:
            result = subprocess.run(
                ['op', 'whoami'],
                capture_output=True,
                text=True
            )
            return result.returncode == 0
        except FileNotFoundError:
            return False
    
    def get_credential(self, name: str) -> Optional[str]:
        """Get a single credential from 1Password"""
        try:
            # Try to get item by title
            cmd = [
                'op', 'item', 'get', name,
                '--vault', self.vault,
                '--format', 'json'
            ]
            
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True
            )
            
            if result.returncode == 0:
                item = json.loads(result.stdout)
                
                # Find credential field
                for field in item.get('fields', []):
                    if field.get('id') == 'credential' or field.get('label') == 'credential':
                        return field.get('value')
                    # Also check field_name
                    if field.get('label') == 'field_name':
                        field_name = field.get('value')
                
                # If no credential field, try to get password
                for field in item.get('fields', []):
                    if field.get('type') == 'CONCEALED':
                        return field.get('value')
                
                return None
            else:
                return None
                
        except Exception as e:
            print(f"Error: {e}", file=sys.stderr)
            return None
    
    def list_items(self):
        """List all items in vault"""
        try:
            cmd = [
                'op', 'item', 'list',
                '--vault', self.vault,
                '--format', 'json'
            ]
            
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True
            )
            
            if result.returncode == 0:
                items = json.loads(result.stdout)
                return items
            else:
                return []
                
        except Exception as e:
            print(f"Error: {e}", file=sys.stderr)
            return []


def main():
    """Main entry point"""
    import argparse
    
    parser = argparse.ArgumentParser(
        description='Retrieve credentials from 1Password'
    )
    parser.add_argument(
        'credential',
        nargs='?',
        help='Credential name to retrieve'
    )
    parser.add_argument(
        '--vault',
        default='Private',
        help='1Password vault name (default: Private)'
    )
    parser.add_argument(
        '--list',
        action='store_true',
        help='List all items in vault'
    )
    
    args = parser.parse_args()
    
    retrieval = OnePasswordRetrieval(args.vault)
    
    # Check CLI
    if not retrieval.check_op_cli():
        print("❌ Not signed in to 1Password", file=sys.stderr)
        print("💡 Run: eval $(op signin)", file=sys.stderr)
        sys.exit(1)
    
    # List items
    if args.list:
        items = retrieval.list_items()
        if items:
            print(f"\n📋 Items in vault '{args.vault}':")
            print("─" * 80)
            for item in items:
                title = item.get('title', 'Unknown')
                category = item.get('category', 'Unknown')
                print(f"  • {title} ({category})")
            print()
        else:
            print("No items found")
        return
    
    # Get credential
    if not args.credential:
        parser.print_help()
        sys.exit(1)
    
    value = retrieval.get_credential(args.credential)
    
    if value:
        print(value)
    else:
        print(f"❌ Credential not found: {args.credential}", file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
