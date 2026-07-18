#!/usr/bin/env python3
import argparse
from datetime import datetime
from pathlib import Path
import getpass
import json

class EnvManager:
    def __init__(self, env_path=None, environment=None):
        if env_path:
            self.env_path = Path(env_path)
        elif environment:
            self.env_path = Path.cwd() / f'.env.{environment}'
        else:
            self.env_path = Path.cwd() / '.env'
        
        self.environment = environment
        self.metadata_path = self.env_path.parent / '.env.metadata'
        
    def _load_env(self):
        """Load environment variables from .env file"""
        env_vars = {}
        if self.env_path.exists():
            with open(self.env_path, 'r') as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith('#'):
                        if '=' in line:
                            key, value = line.split('=', 1)
                            env_vars[key.strip()] = value.strip()
        return env_vars
    
    def _load_metadata(self):
        """Load metadata (timestamps and last edited by)"""
        if self.metadata_path.exists():
            with open(self.metadata_path, 'r') as f:
                return json.load(f)
        return {}
    
    def _save_metadata(self, metadata):
        """Save metadata to file"""
        with open(self.metadata_path, 'w') as f:
            json.dump(metadata, f, indent=2)
    
    def _save_env(self, env_vars):
        """Save environment variables to .env file"""
        self.env_path.parent.mkdir(parents=True, exist_ok=True)
        with open(self.env_path, 'w') as f:
            for key, value in sorted(env_vars.items()):
                f.write(f"{key}={value}\n")
    
    def _update_metadata(self, key, action="updated"):
        """Update metadata for a key"""
        metadata = self._load_metadata()
        if key not in metadata:
            metadata[key] = {}
        
        metadata[key]['last_action'] = action
        metadata[key]['last_modified'] = datetime.now().isoformat()
        metadata[key]['last_edited_by'] = getpass.getuser()
        
        self._save_metadata(metadata)
    
    def show_location(self):
        """Show the location of .env file"""
        print(f"\n📍 .env file location: {self.env_path.absolute()}")
        print(f"   Exists: {'✓ Yes' if self.env_path.exists() else '✗ No'}")
        if self.env_path.exists():
            stat = self.env_path.stat()
            print(f"   Size: {stat.st_size} bytes")
            print(f"   Last modified: {datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d %H:%M:%S')}")
        print()
    
    def list_all(self):
        """List all environment variables"""
        env_vars = self._load_env()
        metadata = self._load_metadata()
        
        if not env_vars:
            print("No environment variables found.\n")
            return
        
        print(f"\n{'KEY':<30} {'VALUE':<30} {'LAST MODIFIED':<20} {'EDITED BY':<15}")
        print("=" * 105)
        
        for key, value in sorted(env_vars.items()):
            meta = metadata.get(key, {})
            last_mod = meta.get('last_modified', 'N/A')
            if last_mod != 'N/A':
                last_mod = datetime.fromisoformat(last_mod).strftime('%Y-%m-%d %H:%M:%S')
            edited_by = meta.get('last_edited_by', 'N/A')
            
            value_display = value[:27] + '...' if len(value) > 30 else value
            print(f"{key:<30} {value_display:<30} {last_mod:<20} {edited_by:<15}")
        print()
    
    def search(self, query):
        """Search for keys or values containing the query"""
        env_vars = self._load_env()
        metadata = self._load_metadata()
        
        results = {k: v for k, v in env_vars.items() 
                  if query.lower() in k.lower() or query.lower() in v.lower()}
        
        if not results:
            print(f"No variables found matching '{query}'.\n")
            return
        
        print(f"\n🔍 Found {len(results)} variable(s) matching '{query}':\n")
        print(f"{'KEY':<30} {'VALUE':<30} {'LAST MODIFIED':<20} {'EDITED BY':<15}")
        print("=" * 105)
        
        for key, value in sorted(results.items()):
            meta = metadata.get(key, {})
            last_mod = meta.get('last_modified', 'N/A')
            if last_mod != 'N/A':
                last_mod = datetime.fromisoformat(last_mod).strftime('%Y-%m-%d %H:%M:%S')
            edited_by = meta.get('last_edited_by', 'N/A')
            
            value_display = value[:27] + '...' if len(value) > 30 else value
            print(f"{key:<30} {value_display:<30} {last_mod:<20} {edited_by:<15}")
        print()
    
    def view(self, key):
        """View a specific environment variable with full details"""
        env_vars = self._load_env()
        metadata = self._load_metadata()
        
        if key not in env_vars:
            print(f"Variable '{key}' not found.\n")
            return
        
        meta = metadata.get(key, {})
        print(f"\n📋 Variable Details:")
        print(f"   Key: {key}")
        print(f"   Value: {env_vars[key]}")
        print(f"   Last Modified: {meta.get('last_modified', 'N/A')}")
        print(f"   Last Edited By: {meta.get('last_edited_by', 'N/A')}")
        print(f"   Last Action: {meta.get('last_action', 'N/A')}")
        print()
    
    def add(self, key, value):
        """Add a new environment variable"""
        env_vars = self._load_env()
        
        if key in env_vars:
            print(f"Variable '{key}' already exists. Use 'edit' to update it.\n")
            return
        
        env_vars[key] = value
        self._save_env(env_vars)
        self._update_metadata(key, "added")
        
        print(f"✓ Added '{key}' successfully.\n")
    
    def edit(self, key, value):
        """Edit an existing environment variable"""
        env_vars = self._load_env()
        
        if key not in env_vars:
            print(f"Variable '{key}' not found. Use 'add' to create it.\n")
            return
        
        old_value = env_vars[key]
        env_vars[key] = value
        self._save_env(env_vars)
        self._update_metadata(key, "edited")
        
        print(f"✓ Updated '{key}'")
        print(f"  Old: {old_value}")
        print(f"  New: {value}\n")
    
    def delete(self, key):
        """Delete an environment variable"""
        env_vars = self._load_env()
        metadata = self._load_metadata()
        
        if key not in env_vars:
            print(f"Variable '{key}' not found.\n")
            return
        
        del env_vars[key]
        self._save_env(env_vars)
        
        if key in metadata:
            del metadata[key]
            self._save_metadata(metadata)
        
        print(f"✓ Deleted '{key}' successfully.\n")

def main():
    parser = argparse.ArgumentParser(
        description='Manage .env file variables with timestamps and metadata',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s list                          # List all variables from .env
  %(prog)s --env local list              # List variables from .env.local
  %(prog)s --env dev list                # List variables from .env.dev
  %(prog)s --env prod list               # List variables from .env.prod
  %(prog)s search DATABASE               # Search for variables containing 'DATABASE'
  %(prog)s view API_KEY                  # View details of API_KEY
  %(prog)s --env prod add API_KEY "key"  # Add to production environment
  %(prog)s edit API_KEY "new-key"        # Edit existing variable
  %(prog)s delete OLD_VAR                # Delete a variable
  %(prog)s location                      # Show .env file location
  %(prog)s --env-path /custom/.env list  # Use custom .env path
        """
    )
    
    parser.add_argument('--env-path', help='Custom path to .env file (default: ./.env)')
    parser.add_argument('--env', choices=['local', 'dev', 'prod'], 
                       help='Environment: local (.env.local), dev (.env.dev), or prod (.env.prod)')
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    subparsers.add_parser('list', help='List all environment variables')
    
    search_parser = subparsers.add_parser('search', help='Search for variables')
    search_parser.add_argument('query', help='Search query')
    
    view_parser = subparsers.add_parser('view', help='View a specific variable')
    view_parser.add_argument('key', help='Variable key')
    
    add_parser = subparsers.add_parser('add', help='Add a new variable')
    add_parser.add_argument('key', help='Variable key')
    add_parser.add_argument('value', help='Variable value')
    
    edit_parser = subparsers.add_parser('edit', help='Edit an existing variable')
    edit_parser.add_argument('key', help='Variable key')
    edit_parser.add_argument('value', help='New value')
    
    delete_parser = subparsers.add_parser('delete', help='Delete a variable')
    delete_parser.add_argument('key', help='Variable key')
    
    subparsers.add_parser('location', help='Show .env file location')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    manager = EnvManager(args.env_path, args.env)
    
    if args.command == 'list':
        manager.show_location()
        manager.list_all()
    elif args.command == 'search':
        manager.show_location()
        manager.search(args.query)
    elif args.command == 'view':
        manager.view(args.key)
    elif args.command == 'add':
        manager.add(args.key, args.value)
    elif args.command == 'edit':
        manager.edit(args.key, args.value)
    elif args.command == 'delete':
        manager.delete(args.key)
    elif args.command == 'location':
        manager.show_location()

if __name__ == '__main__':
    main()
