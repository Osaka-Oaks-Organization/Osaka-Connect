#!/usr/bin/env python3
"""
Improved Credentials Manager - Clear prompts with folder selection

Features:
- Clear labeled prompts with colons
- Folder location picker
- File name selection
- Better visual formatting
"""

import sys
import os
import getpass
from pathlib import Path
from datetime import datetime

class ImprovedCredentialsManager:
    """Enhanced credentials manager with better UX"""
    
    def __init__(self):
        self.code_path = Path(__file__).parent.parent
        self.available_locations = {
            '1': {
                'path': self.code_path / '.env.local',
                'name': '.env.local',
                'description': 'Local development'
            },
            '2': {
                'path': self.code_path / '.env.dev',
                'name': '.env.dev',
                'description': 'Development server'
            },
            '3': {
                'path': self.code_path / '.env.prod',
                'name': '.env.prod',
                'description': 'Production'
            },
            '4': {
                'path': self.code_path / '.env',
                'name': '.env',
                'description': 'Default environment'
            }
        }
        
        self.credential_types = {
            '1': {
                'name': 'API Key',
                'emoji': '🔑',
                'suffix': '_API_KEY',
                'examples': ['OPENAI_API_KEY', 'CLAUDE_API_KEY', 'GITHUB_API_KEY']
            },
            '2': {
                'name': 'SSH Key',
                'emoji': '🔐',
                'suffix': '_SSH_KEY',
                'examples': ['DEPLOY_SSH_KEY', 'SERVER_SSH_KEY']
            },
            '3': {
                'name': 'Access Token',
                'emoji': '🎫',
                'suffix': '_TOKEN',
                'examples': ['GITHUB_TOKEN', 'GITLAB_TOKEN']
            },
            '4': {
                'name': 'Database URL',
                'emoji': '🗄️',
                'suffix': '_URL',
                'examples': ['DATABASE_URL', 'REDIS_URL', 'POSTGRES_URL']
            },
            '5': {
                'name': 'Email',
                'emoji': '📧',
                'suffix': '_EMAIL',
                'examples': ['ADMIN_EMAIL', 'SUPPORT_EMAIL']
            },
            '6': {
                'name': 'Host',
                'emoji': '🖥️',
                'suffix': '_HOST',
                'examples': ['DATABASE_HOST', 'REDIS_HOST', 'API_HOST']
            },
            '7': {
                'name': 'Port',
                'emoji': '🔌',
                'suffix': '_PORT',
                'examples': ['DATABASE_PORT', 'API_PORT', 'REDIS_PORT']
            },
            '8': {
                'name': 'URL/Endpoint',
                'emoji': '🌐',
                'suffix': '_URL',
                'examples': ['API_BASE_URL', 'WEBHOOK_URL']
            },
            '9': {
                'name': 'ID',
                'emoji': '🆔',
                'suffix': '_ID',
                'examples': ['CLIENT_ID', 'APP_ID', 'USER_ID']
            },
            '10': {
                'name': 'Secret',
                'emoji': '🔒',
                'suffix': '_SECRET',
                'examples': ['CLIENT_SECRET', 'WEBHOOK_SECRET']
            },
            '11': {
                'name': 'Password',
                'emoji': '🔑',
                'suffix': '_PASSWORD',
                'examples': ['DATABASE_PASSWORD', 'ADMIN_PASSWORD']
            },
            '12': {
                'name': 'Feature Flag',
                'emoji': '🚩',
                'prefix': 'FEATURE_',
                'suffix': '',
                'examples': ['FEATURE_NEW_UI', 'FEATURE_BETA_ACCESS']
            }
        }
    
    def clear_screen(self):
        """Clear terminal screen"""
        os.system('clear' if os.name != 'nt' else 'cls')
    
    def print_header(self, title):
        """Print formatted header"""
        print("\n" + "=" * 70)
        print(f"  {title}")
        print("=" * 70 + "\n")
    
    def print_section(self, title):
        """Print section title"""
        print(f"\n{'─' * 70}")
        print(f"  {title}")
        print('─' * 70 + "\n")
    
    def select_folder(self):
        """Select folder location for env file"""
        self.print_header("📁 Step 1: Select Folder Location")
        
        print("Available locations:\n")
        for key, location in self.available_locations.items():
            path = location['path']
            exists = "✓" if path.exists() else "✗"
            print(f"  {key}) {exists} {location['name']:<15} - {location['description']}")
            print(f"     Path: {path}")
        
        while True:
            choice = input("\nFolder location (1-4): ").strip()
            if choice in self.available_locations:
                selected = self.available_locations[choice]
                print(f"\n✓ Selected: {selected['name']}")
                print(f"  Path: {selected['path']}")
                return selected['path']
            else:
                print("❌ Invalid choice. Please select 1-4.")
    
    def select_credential_type(self):
        """Select credential type"""
        self.print_header("🔐 Step 2: Select Credential Type")
        
        print("Available types:\n")
        for key, cred_type in self.credential_types.items():
            print(f"  {key:>2}) {cred_type['emoji']} {cred_type['name']}")
        
        while True:
            choice = input("\nCredential type (1-12): ").strip()
            if choice in self.credential_types:
                selected = self.credential_types[choice]
                print(f"\n✓ Selected: {selected['emoji']} {selected['name']}")
                return selected, choice
            else:
                print("❌ Invalid choice. Please select 1-12.")
    
    def get_variable_name(self, cred_type):
        """Get variable name from user"""
        self.print_header(f"📝 Step 3: Enter Variable Name")
        
        print(f"Type: {cred_type['emoji']} {cred_type['name']}\n")
        print("Examples:")
        for example in cred_type['examples']:
            print(f"  • {example}")
        
        print(f"\n💡 Tip: Use UPPERCASE_WITH_UNDERSCORES")
        if 'prefix' in cred_type:
            print(f"   Prefix: {cred_type['prefix']}")
        if cred_type.get('suffix'):
            print(f"   Suffix: {cred_type['suffix']}")
        
        while True:
            name = input("\nVariable name: ").strip().upper()
            if not name:
                print("❌ Variable name cannot be empty")
                continue
            
            # Add prefix/suffix if not present
            if 'prefix' in cred_type and not name.startswith(cred_type['prefix']):
                name = cred_type['prefix'] + name
            if cred_type.get('suffix') and not name.endswith(cred_type['suffix']):
                name = name + cred_type['suffix']
            
            print(f"\n✓ Variable name: {name}")
            confirm = input("  Confirm? (y/n): ").strip().lower()
            if confirm == 'y':
                return name
            print("\n  Let's try again...")
    
    def get_variable_value(self, var_name, cred_type):
        """Get variable value from user"""
        self.print_header(f"🔒 Step 4: Enter Value")
        
        print(f"Variable: {var_name}")
        print(f"Type: {cred_type['emoji']} {cred_type['name']}\n")
        
        # Determine if input should be hidden
        hide_input = cred_type['name'] in ['API Key', 'SSH Key', 'Access Token', 'Secret', 'Password']
        
        if hide_input:
            print("🔒 Input will be hidden for security")
            value = getpass.getpass(f"\n{var_name}: ")
        else:
            value = input(f"\n{var_name}: ").strip()
        
        if not value:
            print("\n❌ Value cannot be empty")
            return None
        
        print(f"\n✓ Value received ({len(value)} characters)")
        return value
    
    def confirm_addition(self, env_file, var_name, value, cred_type):
        """Confirm before adding"""
        self.print_header("✅ Step 5: Confirm")
        
        # Check if variable already exists
        if env_file.exists():
            content = env_file.read_text()
            if f"{var_name}=" in content:
                print(f"⚠️  Variable '{var_name}' already exists in {env_file.name}")
                overwrite = input("\n  Overwrite? (y/n): ").strip().lower()
                if overwrite != 'y':
                    print("\n❌ Cancelled")
                    return False
        
        print("Summary:\n")
        print(f"  File:     {env_file.name}")
        print(f"  Path:     {env_file}")
        print(f"  Variable: {var_name}")
        print(f"  Type:     {cred_type['emoji']} {cred_type['name']}")
        print(f"  Length:   {len(value)} characters")
        
        confirm = input("\n  Add this credential? (y/n): ").strip().lower()
        return confirm == 'y'
    
    def add_to_file(self, env_file, var_name, value):
        """Add credential to file"""
        # Ensure file exists
        env_file.parent.mkdir(parents=True, exist_ok=True)
        env_file.touch(exist_ok=True)
        
        # Read existing content
        if env_file.exists():
            lines = env_file.read_text().splitlines()
        else:
            lines = []
        
        # Remove existing variable if present
        lines = [line for line in lines if not line.startswith(f"{var_name}=")]
        
        # Add new variable with timestamp comment
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        lines.append(f"# Added: {timestamp}")
        lines.append(f"{var_name}={value}")
        lines.append("")  # Empty line for readability
        
        # Write back
        env_file.write_text('\n'.join(lines))
        
        print("\n" + "=" * 70)
        print(f"✅ SUCCESS!")
        print("=" * 70)
        print(f"\n  ✓ Added to: {env_file.name}")
        print(f"  ✓ Variable: {var_name}")
        print(f"  ✓ Location: {env_file}")
        print()
    
    def run(self):
        """Run interactive credential manager"""
        try:
            self.clear_screen()
            
            print("\n" + "=" * 70)
            print("  🔐 IMPROVED CREDENTIALS MANAGER")
            print("=" * 70)
            print("\n  ✨ Features:")
            print("     • Clear labeled prompts")
            print("     • Folder location picker")
            print("     • Multiple credential types")
            print("     • Secure hidden input")
            print()
            
            input("Press Enter to continue...")
            
            # Step 1: Select folder
            env_file = self.select_folder()
            
            # Step 2: Select credential type
            cred_type, type_choice = self.select_credential_type()
            
            # Step 3: Get variable name
            var_name = self.get_variable_name(cred_type)
            
            # Step 4: Get value
            value = self.get_variable_value(var_name, cred_type)
            if not value:
                print("\n❌ Cancelled - no value provided")
                return
            
            # Step 5: Confirm and add
            if self.confirm_addition(env_file, var_name, value, cred_type):
                self.add_to_file(env_file, var_name, value)
                
                # Ask if want to add another
                print("─" * 70)
                another = input("\n  Add another credential? (y/n): ").strip().lower()
                if another == 'y':
                    self.run()
            else:
                print("\n❌ Cancelled")
        
        except KeyboardInterrupt:
            print("\n\n❌ Cancelled by user")
            sys.exit(0)
        except Exception as e:
            print(f"\n\n❌ Error: {e}")
            sys.exit(1)

def main():
    manager = ImprovedCredentialsManager()
    manager.run()

if __name__ == '__main__':
    main()
