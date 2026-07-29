#!/usr/bin/env python3
"""
Interactive Credentials Manager - Add API keys, SSH keys, and access tokens to .env
With Zod-inspired validation integrated
"""
import sys
import subprocess
import getpass
import re
from pathlib import Path
from datetime import datetime
from urllib.parse import urlparse

# Track script usage
try:
    from scripts._usage_tracker import track
    track("add_credentials")
except ImportError:
    pass  # Tracking optional


# Zod-style validators
class ZodStyle:
    """Zod-inspired validation for credentials"""
    
    @staticmethod
    def string_min(value: str, min_length: int) -> tuple[bool, str]:
        """z.string().min() equivalent"""
        if len(value) >= min_length:
            return True, ""
        return False, f"Must be at least {min_length} characters"
    
    @staticmethod
    def string_url(value: str) -> tuple[bool, str]:
        """z.string().url() equivalent"""
        try:
            result = urlparse(value)
            if all([result.scheme, result.netloc]):
                return True, ""
            return False, "Invalid URL format (must include scheme and domain)"
        except:
            return False, "Invalid URL"
    
    @staticmethod
    def string_email(value: str) -> tuple[bool, str]:
        """z.string().email() equivalent"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if re.match(pattern, value):
            return True, ""
        return False, "Invalid email format"
    
    @staticmethod
    def number_port(value: str) -> tuple[bool, str]:
        """z.coerce.number().int().min(1024).max(65535) equivalent"""
        try:
            port = int(value)
            if port < 1024:
                return False, f"Port {port} is reserved (must be >= 1024)"
            if port > 65535:
                return False, f"Port {port} is invalid (must be <= 65535)"
            return True, ""
        except ValueError:
            return False, "Must be a valid port number"

class CredentialsAdder:
    """Interactive tool to add credentials to environment files"""
    
    def __init__(self):
        self.code_dir = Path(__file__).parent.parent
        self.envman_script = self.code_dir / "scripts" / "manage-env.py"
        
        # Color codes for pretty output
        self.COLORS = {
            'GREEN': '\033[0;32m',
            'BLUE': '\033[0;34m',
            'YELLOW': '\033[1;33m',
            'RED': '\033[0;31m',
            'CYAN': '\033[0;36m',
            'MAGENTA': '\033[0;35m',
            'BOLD': '\033[1m',
            'NC': '\033[0m'
        }
    
    def print_header(self):
        """Print welcome header"""
        c = self.COLORS
        print(f"\n{c['CYAN']}{'='*60}{c['NC']}")
        print(f"{c['BOLD']}🔐 Interactive Credentials Manager{c['NC']}")
        print(f"{c['CYAN']}{'='*60}{c['NC']}\n")
        print(f"Add API keys, SSH keys, and access tokens securely to .env")
        print(f"{c['MAGENTA']}✨ With Zod-style validation built-in{c['NC']}")
        print(f"All secrets are stored locally and gitignored.\n")
    
    def print_menu(self):
        """Print credential type menu"""
        c = self.COLORS
        print(f"{c['BOLD']}Select credential type:{c['NC']}\n")
        print(f"  {c['GREEN']}1{c['NC']}) 🔑 API Key       - Service API keys (Claude, OpenAI, etc.)")
        print(f"  {c['GREEN']}2{c['NC']}) 🔐 SSH Key      - SSH private key or passphrase")
        print(f"  {c['GREEN']}3{c['NC']}) 🎫 Access Token - OAuth tokens, PAT, etc.")
        print(f"  {c['GREEN']}4{c['NC']}) 🔒 Generic Secret - Any other secret value")
        print(f"  {c['RED']}5{c['NC']}) ❌ Exit\n")
    
    def get_credential_type(self):
        """Get credential type from user"""
        types = {
            '1': {
                'name': 'API Key',
                'icon': '🔑',
                'suffix': '_API_KEY',
                'examples': ['OPENAI_API_KEY', 'CLAUDE_API_KEY', 'GITHUB_API_KEY'],
                'validator': lambda v: ZodStyle.string_min(v, 10),
                'validate_hint': 'Min 10 characters'
            },
            '2': {
                'name': 'SSH Key',
                'icon': '🔐',
                'suffix': '_SSH_KEY',
                'examples': ['DEPLOY_SSH_KEY', 'GITHUB_SSH_KEY', 'SERVER_SSH_KEY'],
                'validator': lambda v: ZodStyle.string_min(v, 10),
                'validate_hint': 'Min 10 characters'
            },
            '3': {
                'name': 'Access Token',
                'icon': '🎫',
                'suffix': '_TOKEN',
                'examples': ['GITHUB_TOKEN', 'GITLAB_TOKEN', 'OAUTH_TOKEN'],
                'validator': lambda v: ZodStyle.string_min(v, 10),
                'validate_hint': 'Min 10 characters'
            },
            '4': {
                'name': 'Generic Secret',
                'icon': '🔒',
                'suffix': '_SECRET',
                'examples': ['DATABASE_PASSWORD', 'WEBHOOK_SECRET', 'SIGNING_KEY'],
                'validator': lambda v: ZodStyle.string_min(v, 8),
                'validate_hint': 'Min 8 characters'
            }
        }
        
        while True:
            self.print_menu()
            choice = input(f"{self.COLORS['YELLOW']}Enter choice (1-5): {self.COLORS['NC']}").strip()
            
            if choice == '5':
                print(f"\n{self.COLORS['CYAN']}👋 Goodbye!{self.COLORS['NC']}\n")
                sys.exit(0)
            
            if choice in types:
                return types[choice]
            
            print(f"\n{self.COLORS['RED']}❌ Invalid choice. Please enter 1-5.{self.COLORS['NC']}\n")
    
    def select_environment(self):
        """Select target environment"""
        c = self.COLORS
        
        # List available environments
        env_files = []
        for env_file in ['.env', '.env.local', '.env.dev', '.env.prod']:
            full_path = self.code_dir / env_file
            if full_path.exists():
                env_files.append(env_file)
        
        if not env_files:
            env_files = ['.env']  # Default
        
        print(f"\n{c['BOLD']}Select environment:{c['NC']}\n")
        
        env_map = {}
        for idx, env_file in enumerate(env_files, 1):
            env_name = env_file.replace('.env.', '').replace('.env', 'default')
            env_map[str(idx)] = env_file
            status = "✓" if (self.code_dir / env_file).exists() else "○"
            print(f"  {c['GREEN']}{idx}{c['NC']}) {status} {env_file} ({env_name})")
        
        print()
        
        while True:
            choice = input(f"{c['YELLOW']}Select environment (1-{len(env_files)}): {c['NC']}").strip()
            
            if choice in env_map:
                selected = env_map[choice]
                # Map to envman environment names
                if selected == '.env':
                    env_name = 'default'
                else:
                    env_name = selected.replace('.env.', '')
                return selected, env_name
            
            print(f"{c['RED']}Invalid choice. Try again.{c['NC']}")
    
    def get_variable_name(self, cred_type):
        """Get variable name from user"""
        c = self.COLORS
        
        print(f"\n{c['BOLD']}Variable Name{c['NC']}\n")
        print(f"Examples for {cred_type['icon']} {cred_type['name']}:")
        for example in cred_type['examples']:
            print(f"  • {c['CYAN']}{example}{c['NC']}")
        
        print(f"\nTip: Use UPPERCASE_WITH_UNDERSCORES format")
        print(f"     Common suffix: {cred_type['suffix']}\n")
        
        while True:
            var_name = input(f"{c['YELLOW']}Enter variable name: {c['NC']}").strip().upper()
            
            if not var_name:
                print(f"{c['RED']}❌ Variable name cannot be empty{c['NC']}")
                continue
            
            # Validate format
            if not var_name.replace('_', '').isalnum():
                print(f"{c['RED']}❌ Use only letters, numbers, and underscores{c['NC']}")
                continue
            
            # Check if exists
            existing = self.check_if_exists(var_name)
            if existing:
                print(f"\n{c['YELLOW']}⚠️  Variable '{var_name}' already exists!{c['NC']}")
                overwrite = input(f"{c['YELLOW']}Overwrite? (y/n): {c['NC']}").lower().strip()
                if overwrite != 'y':
                    continue
            
            return var_name
    
    def check_if_exists(self, var_name):
        """Check if variable already exists"""
        try:
            result = subprocess.run(
                ['python3', str(self.envman_script), 'view', var_name],
                capture_output=True,
                text=True,
                cwd=self.code_dir
            )
            return result.returncode == 0
        except:
            return False
    
    def get_variable_value(self, var_name, cred_type):
        """Get variable value with hidden input and Zod-style validation"""
        c = self.COLORS
        
        print(f"\n{c['BOLD']}Value for {var_name}{c['NC']}\n")
        
        # Special handling for SSH keys
        if 'SSH' in var_name:
            print(f"Options:")
            print(f"  1) Enter passphrase/key directly")
            print(f"  2) Read from file")
            
            choice = input(f"\n{c['YELLOW']}Choice (1-2): {c['NC']}").strip()
            
            if choice == '2':
                file_path = input(f"{c['YELLOW']}Enter path to SSH key file: {c['NC']}").strip()
                file_path = Path(file_path).expanduser()
                
                if not file_path.exists():
                    print(f"{c['RED']}❌ File not found: {file_path}{c['NC']}")
                    return None
                
                with open(file_path, 'r') as f:
                    value = f.read().strip()
                
                print(f"{c['GREEN']}✓ Read {len(value)} characters from file{c['NC']}")
                return value
        
        # Get value with hidden input
        print(f"Enter the {cred_type['name'].lower()}")
        if 'validate_hint' in cred_type:
            print(f"{c['CYAN']}Validation: {cred_type['validate_hint']}{c['NC']}")
        print(f"(Input will be hidden for security)\n")
        
        max_attempts = 3
        attempt = 0
        
        while attempt < max_attempts:
            value = getpass.getpass(f"{c['YELLOW']}{cred_type['icon']} Value: {c['NC']}")
            
            if not value:
                print(f"\n{c['RED']}❌ Value cannot be empty{c['NC']}")
                return None
            
            # Zod-style validation
            if 'validator' in cred_type:
                valid, error_msg = cred_type['validator'](value)
                if not valid:
                    attempt += 1
                    remaining = max_attempts - attempt
                    print(f"\n{c['RED']}❌ Validation failed: {error_msg}{c['NC']}")
                    if remaining > 0:
                        print(f"{c['YELLOW']}   {remaining} attempt(s) remaining. Try again.{c['NC']}\n")
                        continue
                    else:
                        print(f"{c['RED']}   Max attempts reached.{c['NC']}")
                        return None
                else:
                    print(f"{c['GREEN']}✓ Validation passed{c['NC']}")
            
            # Confirm (show partial)
            if len(value) > 20:
                preview = f"{value[:10]}...{value[-10:]}"
            else:
                preview = f"{value[:5]}..."
            
            print(f"\n{c['CYAN']}Preview: {preview}{c['NC']}")
            confirm = input(f"{c['YELLOW']}Confirm this value? (y/n): {c['NC']}").lower().strip()
            
            if confirm != 'y':
                print(f"{c['RED']}❌ Cancelled{c['NC']}")
                return None
            
            return value
        
        return None
    
    def add_to_env(self, var_name, value, env_file):
        """Add variable to environment using envman"""
        c = self.COLORS
        
        # Map to envman environment names correctly
        if env_file == '.env':
            env_arg = 'default'
        else:
            env_arg = env_file.replace('.env.', '')
        
        try:
            # Use envman to add the variable
            cmd = [
                'python3',
                str(self.envman_script),
                '--env', env_arg,
                'add',
                var_name,
                value
            ]
            
            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                cwd=self.code_dir
            )
            
            if result.returncode == 0:
                return True
            else:
                print(f"{c['RED']}❌ Error: {result.stderr}{c['NC']}")
                return False
        
        except Exception as e:
            print(f"{c['RED']}❌ Error adding variable: {e}{c['NC']}")
            return False
    
    def log_addition(self, var_name, cred_type, env_file):
        """Log the credential addition to Obsidian daily note"""
        try:
            timestamp = datetime.now().strftime('%H:%M:%S')
            message = f"Added {cred_type['icon']} {var_name} to {env_file}"
            
            subprocess.run(
                ['python3', str(self.code_dir / 'scripts' / 'obsidian_cli.py'), 'log', message],
                capture_output=True,
                cwd=self.code_dir
            )
        except:
            pass  # Optional logging
    
    def print_summary(self, var_name, cred_type, env_file, value):
        """Print summary of what was added"""
        c = self.COLORS
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        
        print(f"\n{c['GREEN']}{'='*60}{c['NC']}")
        print(f"{c['GREEN']}✓ Credential Added Successfully!{c['NC']}")
        print(f"{c['GREEN']}{'='*60}{c['NC']}\n")
        
        print(f"{c['BOLD']}Summary:{c['NC']}")
        print(f"  Type:        {cred_type['icon']} {cred_type['name']}")
        print(f"  Variable:    {c['CYAN']}{var_name}{c['NC']}")
        print(f"  Environment: {env_file}")
        print(f"  Length:      {len(value)} characters")
        print(f"  Timestamp:   {timestamp}")
        
        # Show preview
        if len(value) > 20:
            preview = f"{value[:8]}...{value[-8:]}"
        else:
            preview = f"{value[:4]}..."
        print(f"  Preview:     {preview}")
        
        print(f"\n{c['BOLD']}Usage:{c['NC']}")
        print(f"  View:   {c['CYAN']}envman view {var_name}{c['NC']}")
        print(f"  Edit:   {c['CYAN']}envman edit {var_name} \"new-value\"{c['NC']}")
        print(f"  Delete: {c['CYAN']}envman delete {var_name}{c['NC']}")
        
        print(f"\n{c['BOLD']}Security:{c['NC']}")
        print(f"  ✓ Stored in gitignored {env_file}")
        print(f"  ✓ Not committed to version control")
        print(f"  ✓ Available to local scripts only")
        
        print(f"\n{c['YELLOW']}💡 Tip: Reload terminal for environment to load the new variable{c['NC']}")
        print(f"   Run: {c['CYAN']}set -a; source {env_file}; set +a{c['NC']}\n")
    
    def run(self):
        """Main interactive flow"""
        self.print_header()
        
        # Select credential type
        cred_type = self.get_credential_type()
        
        # Select environment
        env_file, env_name = self.select_environment()
        
        # Get variable name
        var_name = self.get_variable_name(cred_type)
        
        # Get variable value
        value = self.get_variable_value(var_name, cred_type)
        
        if value is None:
            print(f"\n{self.COLORS['RED']}❌ Aborted{self.COLORS['NC']}\n")
            return False
        
        # Add to environment
        print(f"\n{self.COLORS['BLUE']}⏳ Adding to {env_file}...{self.COLORS['NC']}")
        
        if self.add_to_env(var_name, value, env_file):
            self.print_summary(var_name, cred_type, env_file, value)
            self.log_addition(var_name, cred_type, env_file)
            
            # Ask if they want to add another
            print(f"\n{self.COLORS['BOLD']}Add another credential?{self.COLORS['NC']}")
            another = input(f"{self.COLORS['YELLOW']}(y/n): {self.COLORS['NC']}").lower().strip()
            
            if another == 'y':
                print()
                return self.run()
            
            return True
        
        return False


def main():
    try:
        adder = CredentialsAdder()
        adder.run()
    except KeyboardInterrupt:
        print(f"\n\n{adder.COLORS['CYAN']}👋 Interrupted by user. Goodbye!{adder.COLORS['NC']}\n")
        sys.exit(0)
    except Exception as e:
        print(f"\n❌ Error: {e}\n")
        sys.exit(1)

if __name__ == '__main__':
    main()
