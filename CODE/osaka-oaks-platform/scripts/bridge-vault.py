#!/usr/bin/env python3
"""
Vault Bridge - Connect CODE scripts with VAULTS templates and resources
"""
import os
import argparse
import subprocess
from pathlib import Path
from datetime import datetime

class VaultBridge:
    VAULT_PATH = Path("/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub")
    CODE_PATH = Path(__file__).parent.parent
    
    def __init__(self):
        self.vault_templates = self.VAULT_PATH / "_Templates"
        self.vault_scripts = self.VAULT_PATH / "scripts"
        self.vault_projects = self.VAULT_PATH / "02_Projects"
        self.vault_runbooks = self.VAULT_PATH / "04_Runbooks"
        self.vault_resources = self.VAULT_PATH / "03_Resources"
        
    def check_vault_access(self):
        """Verify vault directory is accessible"""
        if not self.VAULT_PATH.exists():
            print(f"❌ Vault not found at: {self.VAULT_PATH}")
            print("   Check the path in vault_bridge.py")
            return False
        
        print(f"✓ Vault accessible: {self.VAULT_PATH}")
        return True
    
    def list_templates(self):
        """List all available templates from vault"""
        if not self.vault_templates.exists():
            print("No templates directory found")
            return
        
        print(f"\n📝 Available Templates (from VAULTS)\n")
        templates = sorted(self.vault_templates.glob("*.md"))
        
        if not templates:
            print("No templates found\n")
            return
        
        for template in templates:
            stat = template.stat()
            size = stat.st_size
            modified = datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d')
            print(f"  {template.name:<30} {size:>6} bytes  Modified: {modified}")
        
        print()
    
    def list_vault_scripts(self):
        """List available scripts from vault"""
        if not self.vault_scripts.exists():
            print("No scripts directory found in vault")
            return
        
        print(f"\n🔧 Available Vault Scripts\n")
        
        scripts = []
        for ext in ['*.sh', '*.py', '*.md']:
            scripts.extend(self.vault_scripts.glob(ext))
        
        for script in sorted(scripts):
            stat = script.stat()
            size = stat.st_size
            modified = datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d')
            executable = "✓" if os.access(script, os.X_OK) else " "
            print(f"  [{executable}] {script.name:<30} {size:>6} bytes  Modified: {modified}")
        
        print()
    
    def show_info(self):
        """Show vault structure and paths"""
        print(f"\n📂 Vault Bridge Information\n")
        print(f"Vault Location:  {self.VAULT_PATH}")
        print(f"CODE Location:   {self.CODE_PATH}\n")
        
        locations = {
            "Templates": self.vault_templates,
            "Scripts": self.vault_scripts,
            "Projects": self.vault_projects,
            "Runbooks": self.vault_runbooks,
            "Resources": self.vault_resources,
        }
        
        for name, path in locations.items():
            exists = "✓" if path.exists() else "✗"
            count = len(list(path.iterdir())) if path.exists() else 0
            print(f"  {exists} {name:<12} {path.name:<20} ({count} items)")
        
        print()
    
    def link_template(self, template_name, output_name=None):
        """Copy a template from vault to current directory"""
        template_path = self.vault_templates / template_name
        
        if not template_path.exists():
            print(f"❌ Template not found: {template_name}")
            self.list_templates()
            return
        
        output_name = output_name or template_name
        output_path = Path.cwd() / output_name
        
        if output_path.exists():
            response = input(f"File {output_name} exists. Overwrite? (y/n): ")
            if response.lower() != 'y':
                print("Cancelled")
                return
        
        with open(template_path, 'r') as src:
            content = src.read()
        
        with open(output_path, 'w') as dst:
            dst.write(content)
        
        print(f"✓ Template copied: {template_name} → {output_name}")
        print(f"  Location: {output_path}")
    
    def use_vault_script(self, script_name):
        """Run a script from the vault"""
        script_path = self.vault_scripts / script_name
        
        if not script_path.exists():
            print(f"❌ Script not found: {script_name}")
            self.list_vault_scripts()
            return
        
        print(f"Running vault script: {script_name}\n")
        
        if script_name.endswith('.sh'):
            subprocess.run(['bash', str(script_path)])
        elif script_name.endswith('.py'):
            subprocess.run(['python3', str(script_path)])
        else:
            print(f"View file: {script_path}")
            subprocess.run(['cat', str(script_path)])
    
    def open_in_cursor(self, location):
        """Open a vault location in Cursor"""
        locations = {
            'templates': self.vault_templates,
            'scripts': self.vault_scripts,
            'projects': self.vault_projects,
            'runbooks': self.vault_runbooks,
            'resources': self.vault_resources,
            'vault': self.VAULT_PATH,
        }
        
        path = locations.get(location.lower())
        if not path or not path.exists():
            print(f"❌ Location not found: {location}")
            return
        
        print(f"Opening in Cursor: {path}")
        subprocess.run(['cursor', str(path)])
    
    def create_symlinks(self):
        """Create symlinks to vault resources in CODE directory"""
        links = {
            'vault-templates': self.vault_templates,
            'vault-scripts': self.vault_scripts,
            'vault-runbooks': self.vault_runbooks,
        }
        
        print("\n🔗 Creating symbolic links...\n")
        
        for link_name, target in links.items():
            link_path = self.CODE_PATH / link_name
            
            if link_path.exists():
                if link_path.is_symlink():
                    print(f"  ✓ {link_name} → {target} (already exists)")
                else:
                    print(f"  ⚠ {link_name} exists but is not a symlink (skipped)")
                continue
            
            try:
                link_path.symlink_to(target)
                print(f"  ✓ Created: {link_name} → {target}")
            except Exception as e:
                print(f"  ✗ Failed to create {link_name}: {e}")
        
        print()
    
    def sync_env_files(self):
        """Compare and sync .env files with vault"""
        print("\n🔄 Environment Files Sync\n")
        
        vault_envs = sorted(self.VAULT_PATH.glob('.env*'))
        code_envs = sorted(self.CODE_PATH.glob('.env*'))
        
        print("Vault environment files:")
        for env in vault_envs:
            print(f"  {env.name}")
        
        print("\nCODE environment files:")
        for env in code_envs:
            print(f"  {env.name}")
        
        print("\n⚠️  Note: .env files should NOT be synced (contain secrets)")
        print("    Only .env.example should be version controlled")
        print()
    
    def search_vault(self, query):
        """Search for content across vault markdown files"""
        print(f"\n🔍 Searching vault for: '{query}'\n")
        
        try:
            result = subprocess.run(
                ['grep', '-r', '-i', '--include=*.md', query, str(self.VAULT_PATH)],
                capture_output=True,
                text=True
            )
            
            if result.stdout:
                lines = result.stdout.strip().split('\n')[:20]  # Limit to 20 results
                for line in lines:
                    parts = line.split(':', 1)
                    if len(parts) == 2:
                        file_path = Path(parts[0]).relative_to(self.VAULT_PATH)
                        content = parts[1][:100]
                        print(f"  {file_path}")
                        print(f"    {content}")
                        print()
            else:
                print(f"  No results found for '{query}'")
        except Exception as e:
            print(f"  Search failed: {e}")
        
        print()
    
    def quick_note(self, title, content=None):
        """Create a quick note in vault inbox"""
        inbox = self.VAULT_PATH / "00_Inbox"
        if not inbox.exists():
            print("❌ Inbox directory not found")
            return
        
        filename = f"{datetime.now().strftime('%Y-%m-%d')}-{title.replace(' ', '-')}.md"
        filepath = inbox / filename
        
        note_content = f"""---
created: {datetime.now().isoformat()}
tags: [inbox, quick-note]
---

# {title}

"""
        
        if content:
            note_content += content + "\n"
        else:
            note_content += "_Add your notes here_\n"
        
        with open(filepath, 'w') as f:
            f.write(note_content)
        
        print(f"✓ Created note in vault inbox: {filename}")
        print(f"  Location: {filepath}")
    
    def obsidian_stats(self):
        """Get vault statistics using Obsidian CLI"""
        try:
            subprocess.run(['python3', 'scripts/obsidian_cli.py', 'vault-stats'], 
                         cwd=self.CODE_PATH)
        except Exception as e:
            print(f"Error: {e}")
            print("Make sure Obsidian CLI is installed")
            print("Run: bash scripts/obsidian_verify.sh")
    
    def obsidian_search(self, query):
        """Search vault using Obsidian CLI"""
        try:
            subprocess.run(['python3', 'scripts/obsidian_cli.py', 'search', query],
                         cwd=self.CODE_PATH)
        except Exception as e:
            print(f"Error: {e}")

def main():
    parser = argparse.ArgumentParser(
        description='Bridge between CODE scripts and VAULTS resources',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s info                          # Show vault structure
  %(prog)s list templates                # List available templates
  %(prog)s list scripts                  # List vault scripts
  %(prog)s template Daily.md             # Copy template to current dir
  %(prog)s run onboard.sh                # Run vault script
  %(prog)s open templates                # Open templates in Cursor
  %(prog)s link                          # Create symlinks to vault
  %(prog)s search "API key"              # Search vault content
  %(prog)s note "Meeting notes" "..."    # Create quick inbox note
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    # Info command
    subparsers.add_parser('info', help='Show vault structure and paths')
    
    # List command
    list_parser = subparsers.add_parser('list', help='List resources')
    list_parser.add_argument('type', choices=['templates', 'scripts'], help='Resource type')
    
    # Template command
    template_parser = subparsers.add_parser('template', help='Copy template from vault')
    template_parser.add_argument('name', help='Template filename')
    template_parser.add_argument('--output', help='Output filename (default: same as template)')
    
    # Run command
    run_parser = subparsers.add_parser('run', help='Run a vault script')
    run_parser.add_argument('script', help='Script filename')
    
    # Open command
    open_parser = subparsers.add_parser('open', help='Open vault location in Cursor')
    open_parser.add_argument('location', 
                            choices=['templates', 'scripts', 'projects', 'runbooks', 'resources', 'vault'],
                            help='Location to open')
    
    # Link command
    subparsers.add_parser('link', help='Create symlinks to vault resources')
    
    # Sync command
    subparsers.add_parser('sync', help='Compare CODE and vault .env files')
    
    # Search command
    search_parser = subparsers.add_parser('search', help='Search vault content')
    search_parser.add_argument('query', help='Search query')
    
    # Note command
    note_parser = subparsers.add_parser('note', help='Create quick note in vault inbox')
    note_parser.add_argument('title', help='Note title')
    note_parser.add_argument('content', nargs='?', help='Note content (optional)')
    
    # Obsidian CLI commands
    subparsers.add_parser('obs-stats', help='Get vault stats via Obsidian CLI')
    
    obs_search_parser = subparsers.add_parser('obs-search', help='Search via Obsidian CLI')
    obs_search_parser.add_argument('query', help='Search query')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    bridge = VaultBridge()
    
    if not bridge.check_vault_access():
        return
    
    if args.command == 'info':
        bridge.show_info()
    elif args.command == 'list':
        if args.type == 'templates':
            bridge.list_templates()
        elif args.type == 'scripts':
            bridge.list_vault_scripts()
    elif args.command == 'template':
        bridge.link_template(args.name, args.output)
    elif args.command == 'run':
        bridge.use_vault_script(args.script)
    elif args.command == 'open':
        bridge.open_in_cursor(args.location)
    elif args.command == 'link':
        bridge.create_symlinks()
    elif args.command == 'sync':
        bridge.sync_env_files()
    elif args.command == 'search':
        bridge.search_vault(args.query)
    elif args.command == 'note':
        bridge.quick_note(args.title, args.content)
    elif args.command == 'obs-stats':
        bridge.obsidian_stats()
    elif args.command == 'obs-search':
        bridge.obsidian_search(args.query)

if __name__ == '__main__':
    main()
