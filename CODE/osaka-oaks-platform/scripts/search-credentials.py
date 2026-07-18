#!/usr/bin/env python3
"""
Credentials Search and Display Tool

Search for API keys, tokens, secrets, and other credentials across environment files.
Shows names and partial values for security.
"""

import sys
import argparse
from pathlib import Path
from typing import List, Dict, Any

class CredentialsSearcher:
    """Search and display credentials from environment files"""
    
    def __init__(self):
        self.code_path = Path(__file__).parent.parent
        self.env_files = [
            self.code_path / '.env',
            self.code_path / '.env.local',
            self.code_path / '.env.dev',
            self.code_path / '.env.prod',
        ]
        
        # Patterns to identify credentials
        self.credential_patterns = [
            'KEY', 'TOKEN', 'SECRET', 'PASSWORD', 'API',
            'CLIENT_ID', 'CLIENT_SECRET', 'AUTH',
            'CREDENTIALS', 'PRIVATE', 'PUBLIC',
            'SSH', 'CERT', 'LICENSE'
        ]
    
    def mask_value(self, value: str, show_length: int = 8) -> str:
        """Mask sensitive value, showing only first few characters"""
        if not value or len(value) == 0:
            return "[empty]"
        
        if len(value) <= show_length:
            return '*' * len(value)
        
        # Show first few chars, mask the rest
        visible = value[:show_length]
        masked_count = len(value) - show_length
        return f"{visible}{'*' * min(masked_count, 20)}... ({len(value)} chars)"
    
    def is_credential(self, var_name: str) -> bool:
        """Check if variable name suggests it's a credential"""
        var_upper = var_name.upper()
        return any(pattern in var_upper for pattern in self.credential_patterns)
    
    def parse_env_file(self, file_path: Path) -> List[Dict[str, Any]]:
        """Parse environment file and extract credentials"""
        if not file_path.exists():
            return []
        
        credentials = []
        
        try:
            lines = file_path.read_text().splitlines()
            
            for line_num, line in enumerate(lines, 1):
                # Skip comments and empty lines
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                
                # Parse variable=value
                if '=' in line:
                    var_name, _, value = line.partition('=')
                    var_name = var_name.strip()
                    value = value.strip()
                    
                    # Remove quotes if present
                    if value.startswith('"') and value.endswith('"'):
                        value = value[1:-1]
                    elif value.startswith("'") and value.endswith("'"):
                        value = value[1:-1]
                    
                    # Check if it's a credential
                    if self.is_credential(var_name):
                        credentials.append({
                            'name': var_name,
                            'value': value,
                            'file': file_path.name,
                            'line': line_num,
                            'has_value': bool(value)
                        })
        
        except Exception as e:
            print(f"⚠️  Error reading {file_path.name}: {e}")
        
        return credentials
    
    def search_all_files(self) -> Dict[str, List[Dict[str, Any]]]:
        """Search all environment files for credentials"""
        results = {}
        
        for env_file in self.env_files:
            if env_file.exists():
                creds = self.parse_env_file(env_file)
                if creds:
                    results[env_file.name] = creds
        
        return results
    
    def search_by_name(self, query: str) -> Dict[str, List[Dict[str, Any]]]:
        """Search for credentials matching query"""
        all_creds = self.search_all_files()
        filtered = {}
        
        query_lower = query.lower()
        
        for file_name, creds in all_creds.items():
            matching = [
                cred for cred in creds
                if query_lower in cred['name'].lower()
            ]
            if matching:
                filtered[file_name] = matching
        
        return filtered
    
    def display_credentials(self, results: Dict[str, List[Dict[str, Any]]], 
                           show_values: bool = False, show_empty: bool = True):
        """Display credentials in a formatted table"""
        if not results:
            print("\n❌ No credentials found\n")
            return
        
        total_count = sum(len(creds) for creds in results.values())
        
        print("\n" + "=" * 80)
        print(f"  🔐 CREDENTIALS FOUND: {total_count}")
        print("=" * 80 + "\n")
        
        for file_name, creds in sorted(results.items()):
            print(f"📁 {file_name}")
            print("─" * 80)
            
            # Filter by empty if needed
            display_creds = creds if show_empty else [c for c in creds if c['has_value']]
            
            if not display_creds:
                print("   (No credentials with values)\n")
                continue
            
            for cred in display_creds:
                status = "✓" if cred['has_value'] else "✗"
                
                print(f"\n  {status} {cred['name']}")
                print(f"     Line: {cred['line']}")
                
                if show_values and cred['has_value']:
                    # Show full value (use with caution!)
                    print(f"     Value: {cred['value']}")
                elif cred['has_value']:
                    # Show masked value
                    print(f"     Value: {self.mask_value(cred['value'])}")
                else:
                    print(f"     Value: [empty]")
            
            print()
    
    def display_summary(self, results: Dict[str, List[Dict[str, Any]]]):
        """Display summary statistics"""
        if not results:
            print("\n❌ No credentials found\n")
            return
        
        print("\n" + "=" * 80)
        print("  📊 CREDENTIALS SUMMARY")
        print("=" * 80 + "\n")
        
        total = 0
        with_values = 0
        empty = 0
        
        for file_name, creds in sorted(results.items()):
            file_total = len(creds)
            file_with_values = sum(1 for c in creds if c['has_value'])
            file_empty = file_total - file_with_values
            
            total += file_total
            with_values += file_with_values
            empty += file_empty
            
            print(f"📁 {file_name}")
            print(f"   Total:      {file_total}")
            print(f"   With value: {file_with_values}")
            print(f"   Empty:      {file_empty}")
            print()
        
        print("─" * 80)
        print(f"Total credentials:  {total}")
        print(f"With values:        {with_values}")
        print(f"Empty/missing:      {empty}")
        print()
    
    def display_by_type(self, results: Dict[str, List[Dict[str, Any]]]):
        """Group and display credentials by type"""
        if not results:
            print("\n❌ No credentials found\n")
            return
        
        # Group by type
        types = {
            'API Keys': [],
            'Tokens': [],
            'Secrets': [],
            'Passwords': [],
            'SSH Keys': [],
            'IDs': [],
            'Other': []
        }
        
        for file_name, creds in results.items():
            for cred in creds:
                name_upper = cred['name'].upper()
                cred_with_file = {**cred, 'file': file_name}
                
                if 'API' in name_upper or '_KEY' in name_upper:
                    types['API Keys'].append(cred_with_file)
                elif 'TOKEN' in name_upper:
                    types['Tokens'].append(cred_with_file)
                elif 'SECRET' in name_upper:
                    types['Secrets'].append(cred_with_file)
                elif 'PASSWORD' in name_upper:
                    types['Passwords'].append(cred_with_file)
                elif 'SSH' in name_upper:
                    types['SSH Keys'].append(cred_with_file)
                elif 'ID' in name_upper:
                    types['IDs'].append(cred_with_file)
                else:
                    types['Other'].append(cred_with_file)
        
        print("\n" + "=" * 80)
        print("  🔐 CREDENTIALS BY TYPE")
        print("=" * 80 + "\n")
        
        for type_name, creds in types.items():
            if not creds:
                continue
            
            print(f"📋 {type_name} ({len(creds)})")
            print("─" * 80)
            
            for cred in creds:
                status = "✓" if cred['has_value'] else "✗"
                print(f"  {status} {cred['name']:<30} ({cred['file']})")
            
            print()
    
    def list_empty(self, results: Dict[str, List[Dict[str, Any]]]):
        """List credentials that are empty/missing values"""
        empty_creds = []
        
        for file_name, creds in results.items():
            for cred in creds:
                if not cred['has_value']:
                    empty_creds.append({**cred, 'file': file_name})
        
        if not empty_creds:
            print("\n✅ All credentials have values!\n")
            return
        
        print("\n" + "=" * 80)
        print(f"  ⚠️  EMPTY CREDENTIALS: {len(empty_creds)}")
        print("=" * 80 + "\n")
        
        for cred in empty_creds:
            print(f"  ✗ {cred['name']}")
            print(f"     File: {cred['file']}")
            print(f"     Line: {cred['line']}")
            print()

def main():
    parser = argparse.ArgumentParser(
        description='Search and display credentials from environment files',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # List all credentials
  %(prog)s list
  
  # List with summary statistics
  %(prog)s summary
  
  # Group by type
  %(prog)s by-type
  
  # Search for specific credential
  %(prog)s search "OPENAI"
  
  # List empty credentials
  %(prog)s empty
  
  # Show full values (CAUTION: displays secrets!)
  %(prog)s list --show-values
  
  # Hide empty credentials
  %(prog)s list --hide-empty
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Command to run')
    
    # List command
    list_parser = subparsers.add_parser('list', help='List all credentials')
    list_parser.add_argument('--show-values', action='store_true', help='Show full values (CAUTION!)')
    list_parser.add_argument('--hide-empty', action='store_true', help='Hide empty credentials')
    
    # Summary command
    summary_parser = subparsers.add_parser('summary', help='Show summary statistics')
    
    # By-type command
    type_parser = subparsers.add_parser('by-type', help='Group by credential type')
    
    # Search command
    search_parser = subparsers.add_parser('search', help='Search for credentials')
    search_parser.add_argument('query', help='Search query')
    search_parser.add_argument('--show-values', action='store_true', help='Show full values')
    
    # Empty command
    empty_parser = subparsers.add_parser('empty', help='List empty credentials')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    searcher = CredentialsSearcher()
    
    if args.command == 'list':
        results = searcher.search_all_files()
        searcher.display_credentials(results, 
                                     show_values=args.show_values,
                                     show_empty=not args.hide_empty)
    
    elif args.command == 'summary':
        results = searcher.search_all_files()
        searcher.display_summary(results)
    
    elif args.command == 'by-type':
        results = searcher.search_all_files()
        searcher.display_by_type(results)
    
    elif args.command == 'search':
        results = searcher.search_by_name(args.query)
        if results:
            searcher.display_credentials(results, show_values=args.show_values)
        else:
            print(f"\n❌ No credentials matching '{args.query}' found\n")
    
    elif args.command == 'empty':
        results = searcher.search_all_files()
        searcher.list_empty(results)

if __name__ == '__main__':
    main()
