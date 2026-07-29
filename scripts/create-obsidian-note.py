#!/usr/bin/env python3
"""
Obsidian File Creator - Create files with templates in specific folders
"""
import argparse
import subprocess
from pathlib import Path
from datetime import datetime

class ObsidianCreator:
    VAULT_PATH = Path("/Users/m1876041/Documents/MYHOME/VAULTS/Jarrel Knowledge Hub")
    TEMPLATES_DIR = VAULT_PATH / "_Templates"
    
    def __init__(self):
        self.vault_path = self.VAULT_PATH
        self.templates_dir = self.TEMPLATES_DIR
    
    def list_templates(self):
        """List all available templates"""
        if not self.templates_dir.exists():
            print("❌ Templates directory not found")
            return []
        
        templates = sorted(self.templates_dir.glob("*.md"))
        
        if not templates:
            print("No templates found")
            return []
        
        print(f"\n📋 Available Templates ({len(templates)})\n")
        for template in templates:
            print(f"  • {template.stem}")
        print()
        
        return templates
    
    def list_folders(self):
        """List all folders in vault"""
        folders = []
        
        for item in self.vault_path.iterdir():
            if item.is_dir() and not item.name.startswith('.') and not item.name.startswith('_'):
                folders.append(item)
        
        folders = sorted(folders)
        
        print(f"\n📂 Available Folders ({len(folders)})\n")
        for folder in folders:
            print(f"  • {folder.name}")
        print()
        
        return folders
    
    def create_file(self, filename, folder=None, template=None, content=None):
        """Create a file in Obsidian vault with optional template"""
        
        # Determine target path
        if folder:
            target_folder = self.vault_path / folder
            if not target_folder.exists():
                print(f"Creating folder: {folder}")
                target_folder.mkdir(parents=True)
        else:
            target_folder = self.vault_path
        
        # Add .md extension if not present
        if not filename.endswith('.md'):
            filename = f"{filename}.md"
        
        target_path = target_folder / filename
        
        # Check if file already exists
        if target_path.exists():
            print(f"⚠️  File already exists: {target_path.name}")
            overwrite = input("Overwrite? (y/n): ").lower()
            if overwrite != 'y':
                print("Cancelled.")
                return None
        
        # Get content from template or use provided content
        if template:
            template_path = self.templates_dir / f"{template}.md"
            if not template_path.exists():
                # Try with .md extension
                template_path = self.templates_dir / template
                if not template_path.exists():
                    print(f"❌ Template not found: {template}")
                    return None
            
            print(f"📄 Using template: {template_path.name}")
            
            with open(template_path, 'r') as f:
                file_content = f.read()
            
            # Replace common placeholders
            now = datetime.now()
            replacements = {
                '{{date}}': now.strftime('%Y-%m-%d'),
                '{{time}}': now.strftime('%H:%M:%S'),
                '{{datetime}}': now.isoformat(),
                '{{title}}': filename.replace('.md', ''),
                '{{year}}': str(now.year),
                '{{month}}': now.strftime('%m'),
                '{{day}}': now.strftime('%d'),
            }
            
            for placeholder, value in replacements.items():
                file_content = file_content.replace(placeholder, value)
        
        elif content:
            file_content = content
        
        else:
            # Create basic file with frontmatter
            now = datetime.now()
            file_content = f"""---
created: {now.isoformat()}
tags: []
---

# {filename.replace('.md', '')}

"""
        
        # Write file
        with open(target_path, 'w') as f:
            f.write(file_content)
        
        print(f"✓ Created: {target_path.relative_to(self.vault_path)}")
        print(f"  Full path: {target_path}")
        print(f"  Wiki link: [[{filename.replace('.md', '')}]]")
        
        return target_path
    
    def verify_file(self, filepath):
        """Verify a file exists and show its details"""
        path = Path(filepath)
        
        if not path.is_absolute():
            # Try relative to vault
            path = self.vault_path / filepath
        
        if not path.exists():
            print(f"❌ File not found: {filepath}")
            return False
        
        print(f"\n✓ File exists: {path.name}")
        print(f"  Path: {path.relative_to(self.vault_path)}")
        print(f"  Size: {path.stat().st_size} bytes")
        print(f"  Modified: {datetime.fromtimestamp(path.stat().st_mtime).strftime('%Y-%m-%d %H:%M:%S')}")
        
        # Show first few lines
        print(f"\n📄 Preview:")
        with open(path, 'r') as f:
            lines = f.readlines()[:10]
            for line in lines:
                print(f"  {line.rstrip()}")
            if len(lines) >= 10:
                print("  ...")
        
        print()
        return True
    
    def create_with_obsidian_cli(self, filename, folder=None, template=None):
        """Create file using Obsidian CLI"""
        
        cmd = ['obsidian', f'vault=Jarrel Knowledge Hub', 'create']
        
        # Add folder to filename if specified
        if folder:
            filename = f"{folder}/{filename}"
        
        cmd.append(f'name={filename}')
        
        if template:
            cmd.append(f'template={template}')
        
        # Add open flag to open in Obsidian
        cmd.append('open')
        
        print(f"🚀 Creating via Obsidian CLI...")
        print(f"   Command: {' '.join(cmd)}")
        
        try:
            result = subprocess.run(cmd, capture_output=True, text=True)
            
            if result.returncode == 0:
                print(f"✓ File created: {filename}")
                print(f"  Opened in Obsidian")
                return True
            else:
                print(f"❌ Error: {result.stderr}")
                return False
        
        except Exception as e:
            print(f"❌ Failed to run Obsidian CLI: {e}")
            return False
    
    def quick_note(self, title, folder=None, template=None):
        """Quick note creation with common patterns"""
        
        # Sanitize title for filename
        filename = title.replace(' ', '-').replace('/', '-')
        
        # Add date prefix for certain folders
        if folder in ['Daily', 'Logs', 'Deployments']:
            date_prefix = datetime.now().strftime('%Y-%m-%d')
            filename = f"{date_prefix}-{filename}"
        
        return self.create_file(filename, folder, template)
    
    def check_vault(self):
        """Check vault accessibility and structure"""
        print(f"\n🔍 Vault Check\n")
        
        # Check vault exists
        if not self.vault_path.exists():
            print(f"❌ Vault not found: {self.vault_path}")
            return False
        
        print(f"✓ Vault accessible: {self.vault_path}")
        
        # Check templates
        if self.templates_dir.exists():
            templates = list(self.templates_dir.glob("*.md"))
            print(f"✓ Templates directory: {len(templates)} templates")
        else:
            print(f"⚠️  Templates directory not found")
        
        # Count files and folders
        files = list(self.vault_path.rglob("*.md"))
        folders = [f for f in self.vault_path.iterdir() if f.is_dir() and not f.name.startswith('.')]
        
        print(f"✓ Vault contents: {len(files)} files, {len(folders)} folders")
        
        # Check Obsidian CLI
        try:
            result = subprocess.run(['obsidian', 'version'], 
                                  capture_output=True, text=True)
            if result.returncode == 0:
                print(f"✓ Obsidian CLI: {result.stdout.strip()}")
            else:
                print(f"⚠️  Obsidian CLI not responding")
        except:
            print(f"⚠️  Obsidian CLI not found")
        
        print()
        return True


def main():
    parser = argparse.ArgumentParser(
        description='Create files in Obsidian vault with templates',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # List templates and folders
  %(prog)s list-templates
  %(prog)s list-folders
  
  # Create file with template
  %(prog)s create "My Note" --folder Deployments --template Deployment-Log
  
  # Create quick note
  %(prog)s quick "Bug Fix" --folder Logs
  
  # Create via Obsidian CLI (opens in app)
  %(prog)s cli-create "My Note" --folder Projects --template Project
  
  # Verify file exists
  %(prog)s verify "Deployments/Deploy-v2.0.1-production-2026-07-14.md"
  
  # Check vault
  %(prog)s check
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    # List templates
    subparsers.add_parser('list-templates', help='List available templates')
    
    # List folders
    subparsers.add_parser('list-folders', help='List vault folders')
    
    # Create file
    create_parser = subparsers.add_parser('create', help='Create file with template')
    create_parser.add_argument('filename', help='Filename (without path)')
    create_parser.add_argument('--folder', help='Target folder in vault')
    create_parser.add_argument('--template', help='Template name')
    create_parser.add_argument('--content', help='Direct content')
    
    # Quick note
    quick_parser = subparsers.add_parser('quick', help='Create quick note')
    quick_parser.add_argument('title', help='Note title')
    quick_parser.add_argument('--folder', help='Target folder')
    quick_parser.add_argument('--template', help='Template name')
    
    # Create via CLI
    cli_parser = subparsers.add_parser('cli-create', help='Create via Obsidian CLI')
    cli_parser.add_argument('filename', help='Filename')
    cli_parser.add_argument('--folder', help='Target folder')
    cli_parser.add_argument('--template', help='Template name')
    
    # Verify
    verify_parser = subparsers.add_parser('verify', help='Verify file exists')
    verify_parser.add_argument('filepath', help='File path (relative to vault)')
    
    # Check vault
    subparsers.add_parser('check', help='Check vault accessibility')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    creator = ObsidianCreator()
    
    if args.command == 'list-templates':
        creator.list_templates()
    
    elif args.command == 'list-folders':
        creator.list_folders()
    
    elif args.command == 'create':
        creator.create_file(args.filename, args.folder, args.template, args.content)
    
    elif args.command == 'quick':
        creator.quick_note(args.title, args.folder, args.template)
    
    elif args.command == 'cli-create':
        creator.create_with_obsidian_cli(args.filename, args.folder, args.template)
    
    elif args.command == 'verify':
        creator.verify_file(args.filepath)
    
    elif args.command == 'check':
        creator.check_vault()

if __name__ == '__main__':
    main()
