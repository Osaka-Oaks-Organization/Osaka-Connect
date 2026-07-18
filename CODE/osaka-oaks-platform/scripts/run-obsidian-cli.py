#!/usr/bin/env python3
"""
Obsidian CLI Integration - Bridge between Obsidian CLI and env management
"""
import sys
import argparse
import subprocess
from pathlib import Path
from datetime import datetime

class ObsidianCLI:
    VAULT_NAME = "Jarrel Knowledge Hub"
    
    def __init__(self, vault=None):
        self.vault = vault or self.VAULT_NAME
        self.check_cli()
    
    def check_cli(self):
        """Check if Obsidian CLI is available"""
        try:
            result = subprocess.run(['which', 'obsidian'], 
                                  capture_output=True, text=True)
            if result.returncode != 0:
                print("❌ Obsidian CLI not found")
                print("   Run: bash scripts/obsidian_verify.sh")
                sys.exit(1)
        except Exception as e:
            print(f"❌ Error checking CLI: {e}")
            sys.exit(1)
    
    def run(self, *args):
        """Run an obsidian command with vault context"""
        cmd = ['obsidian', f'vault={self.vault}'] + list(args)
        try:
            result = subprocess.run(cmd, capture_output=True, text=True)
            return result.stdout.strip()
        except Exception as e:
            print(f"❌ Command failed: {e}")
            return None
    
    def vault_stats(self):
        """Show vault statistics"""
        print(f"\n📊 Vault Statistics: {self.vault}\n")
        
        # Basic info
        info = self.run('vault')
        if info:
            for line in info.split('\n'):
                if line.strip():
                    print(f"  {line}")
        
        # File count
        file_count = self.run('files', 'total')
        print(f"\n  Total files: {file_count}")
        
        # Folder count
        folder_count = self.run('folders', 'total')
        print(f"  Total folders: {folder_count}")
        
        # Tags
        tag_count = self.run('tags', 'total')
        print(f"  Total tags: {tag_count}")
        
        # Tasks
        task_count = self.run('tasks', 'total')
        print(f"  Total tasks: {task_count}")
        
        print()
    
    def list_files(self, folder=None, ext=None):
        """List files in vault"""
        print(f"\n📄 Files in {self.vault}\n")
        
        args = ['files']
        if folder:
            args.append(f'folder={folder}')
        if ext:
            args.append(f'ext={ext}')
        
        output = self.run(*args)
        if output:
            files = output.split('\n')
            for f in files:
                if f.strip():
                    print(f"  {f}")
            print(f"\n  Total: {len(files)} files")
        print()
    
    def list_tags(self, counts=False):
        """List all tags in vault"""
        print(f"\n🏷️  Tags in {self.vault}\n")
        
        args = ['tags']
        if counts:
            args.append('counts')
        
        output = self.run(*args)
        if output:
            for line in output.split('\n'):
                if line.strip():
                    print(f"  {line}")
        print()
    
    def search(self, query, show_context=False):
        """Search vault"""
        print(f"\n🔍 Searching for: '{query}'\n")
        
        if show_context:
            output = self.run('search:context', f'query={query}')
        else:
            output = self.run('search', f'query={query}')
        
        if output:
            results = output.split('\n')
            for result in results:
                if result.strip():
                    print(f"  {result}")
            print(f"\n  Found in {len(results)} location(s)")
        else:
            print("  No results found")
        print()
    
    def daily_note(self, action='open'):
        """Work with daily notes"""
        if action == 'open':
            print(f"\n📅 Opening daily note...")
            self.run('daily')
            print("  ✓ Daily note opened")
        elif action == 'path':
            path = self.run('daily:path')
            print(f"\n📅 Daily note path:\n  {path}\n")
        elif action == 'read':
            print(f"\n📅 Daily note content:\n")
            content = self.run('daily:read')
            print(content)
            print()
    
    def create_note(self, name, content=None, template=None, folder=None):
        """Create a new note"""
        print(f"\n📝 Creating note: {name}")
        
        args = ['create', f'name={name}']
        if content:
            args.append(f'content={content}')
        if template:
            args.append(f'template={template}')
        if folder:
            # Move after creation
            pass
        
        output = self.run(*args)
        print(f"  ✓ Note created: {name}")
        print()
    
    def append_to_daily(self, content):
        """Append content to daily note"""
        print(f"\n📅 Appending to daily note...")
        
        self.run('daily:append', f'content={content}')
        print(f"  ✓ Content appended")
        print()
    
    def list_templates(self):
        """List available templates"""
        print(f"\n📋 Templates in {self.vault}\n")
        
        output = self.run('templates')
        if output:
            for line in output.split('\n'):
                if line.strip():
                    print(f"  {line}")
        print()
    
    def read_file(self, file=None, path=None):
        """Read a file's content"""
        args = ['read']
        if file:
            args.append(f'file={file}')
        elif path:
            args.append(f'path={path}')
        
        output = self.run(*args)
        if output:
            print(f"\n📄 File Content:\n")
            print(output)
            print()
    
    def list_tasks(self, status=None, daily=False):
        """List tasks"""
        print(f"\n✓ Tasks in {self.vault}\n")
        
        args = ['tasks', 'verbose']
        if daily:
            args.append('daily')
        if status == 'todo':
            args.append('todo')
        elif status == 'done':
            args.append('done')
        
        output = self.run(*args)
        if output:
            print(output)
        else:
            print("  No tasks found")
        print()
    
    def vault_to_env_note(self, env_file):
        """Create a note documenting environment variables"""
        env_path = Path(env_file)
        if not env_path.exists():
            print(f"❌ Environment file not found: {env_file}")
            return
        
        # Read env vars
        env_vars = []
        with open(env_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    env_vars.append(key.strip())
        
        # Create note content
        note_name = f"ENV-{env_path.stem}-{datetime.now().strftime('%Y%m%d')}"
        content = f"# Environment Variables: {env_path.name}\\n\\n"
        content += f"Date: {datetime.now().strftime('%Y-%m-%d %H:%M')}\\n\\n"
        content += "## Variables\\n\\n"
        
        for var in env_vars:
            content += f"- `{var}`\\n"
        
        content += f"\\n## Source\\n\\n`{env_path}`\\n"
        
        # Create the note
        self.create_note(note_name, content)
        print(f"  ✓ Created documentation note: {note_name}")
    
    def env_to_daily_log(self, message):
        """Log environment management action to daily note"""
        timestamp = datetime.now().strftime('%H:%M')
        content = f"\\n- {timestamp} - ENV: {message}"
        self.append_to_daily(content)


def main():
    parser = argparse.ArgumentParser(
        description='Obsidian CLI integration for environment management',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s vault-stats                    # Show vault statistics
  %(prog)s list-files                     # List all files
  %(prog)s list-tags --counts             # List tags with counts
  %(prog)s search "API key"               # Search vault
  %(prog)s daily                          # Open daily note
  %(prog)s daily --read                   # Read daily note
  %(prog)s tasks                          # List all tasks
  %(prog)s tasks --daily --status todo    # List incomplete tasks from daily
  %(prog)s templates                      # List templates
  %(prog)s create "New Note" "Content"    # Create note
  %(prog)s doc-env .env.local             # Document env file in vault
  %(prog)s log "Updated prod API keys"    # Log to daily note
        """
    )
    
    parser.add_argument('--vault', help='Vault name (default: Jarrel Knowledge Hub)')
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    # Vault stats
    subparsers.add_parser('vault-stats', help='Show vault statistics')
    
    # List files
    list_parser = subparsers.add_parser('list-files', help='List files')
    list_parser.add_argument('--folder', help='Filter by folder')
    list_parser.add_argument('--ext', help='Filter by extension')
    
    # List tags
    tags_parser = subparsers.add_parser('list-tags', help='List tags')
    tags_parser.add_argument('--counts', action='store_true', help='Show counts')
    
    # Search
    search_parser = subparsers.add_parser('search', help='Search vault')
    search_parser.add_argument('query', help='Search query')
    search_parser.add_argument('--context', action='store_true', help='Show context')
    
    # Daily note
    daily_parser = subparsers.add_parser('daily', help='Work with daily note')
    daily_parser.add_argument('--read', action='store_true', help='Read content')
    daily_parser.add_argument('--path', action='store_true', help='Show path')
    
    # Tasks
    tasks_parser = subparsers.add_parser('tasks', help='List tasks')
    tasks_parser.add_argument('--status', choices=['todo', 'done'], help='Filter by status')
    tasks_parser.add_argument('--daily', action='store_true', help='Daily note only')
    
    # Templates
    subparsers.add_parser('templates', help='List templates')
    
    # Read file
    read_parser = subparsers.add_parser('read', help='Read file content')
    read_parser.add_argument('file', help='File name or path')
    
    # Create note
    create_parser = subparsers.add_parser('create', help='Create note')
    create_parser.add_argument('name', help='Note name')
    create_parser.add_argument('content', nargs='?', help='Initial content')
    create_parser.add_argument('--template', help='Template to use')
    
    # Document env file
    doc_parser = subparsers.add_parser('doc-env', help='Document env file in vault')
    doc_parser.add_argument('env_file', help='Environment file path')
    
    # Log to daily
    log_parser = subparsers.add_parser('log', help='Log message to daily note')
    log_parser.add_argument('message', help='Message to log')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    cli = ObsidianCLI(args.vault)
    
    if args.command == 'vault-stats':
        cli.vault_stats()
    elif args.command == 'list-files':
        cli.list_files(args.folder, args.ext)
    elif args.command == 'list-tags':
        cli.list_tags(args.counts)
    elif args.command == 'search':
        cli.search(args.query, args.context)
    elif args.command == 'daily':
        if args.read:
            cli.daily_note('read')
        elif args.path:
            cli.daily_note('path')
        else:
            cli.daily_note('open')
    elif args.command == 'tasks':
        cli.list_tasks(args.status, args.daily)
    elif args.command == 'templates':
        cli.list_templates()
    elif args.command == 'read':
        cli.read_file(file=args.file)
    elif args.command == 'create':
        cli.create_note(args.name, args.content, args.template)
    elif args.command == 'doc-env':
        cli.vault_to_env_note(args.env_file)
    elif args.command == 'log':
        cli.env_to_daily_log(args.message)

if __name__ == '__main__':
    main()
