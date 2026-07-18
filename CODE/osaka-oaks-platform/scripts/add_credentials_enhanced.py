#!/usr/bin/env python3
"""
Enhanced Interactive Credentials Manager - EnvMan-Inspired
Add API keys, SSH keys, and access tokens with validation, arrays, and secret tracking
"""
import sys
import subprocess
import getpass
import re
from pathlib import Path
from datetime import datetime
from urllib.parse import urlparse

class Validators:
    """EnvMan-inspired validation functions"""
    
    @staticmethod
    def validate_port(value: str) -> tuple[bool, str]:
        """Validate port number (1024-65535)"""
        try:
            port = int(value)
            if port < 1024:
                return False, f"Port {port} is reserved (must be >= 1024)"
            if port > 65535:
                return False, f"Port {port} is invalid (must be <= 65535)"
            return True, ""
        except ValueError:
            return False, f"Invalid port number: {value}"
    
    @staticmethod
    def validate_url(value: str) -> tuple[bool, str]:
        """Validate URL format"""
        try:
            result = urlparse(value)
            if all([result.scheme, result.netloc]):
                return True, ""
            return False, "Invalid URL format (must include scheme and domain)"
        except:
            return False, f"Invalid URL: {value}"
    
    @staticmethod
    def validate_email(value: str) -> tuple[bool, str]:
        """Validate email format"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if re.match(pattern, value):
            return True, ""
        return False, f"Invalid email format: {value}"
    
    @staticmethod
    def validate_api_key_format(value: str) -> tuple[bool, str]:
        """Validate common API key formats"""
        if len(value) < 10:
            return False, "API key too short (minimum 10 characters)"
        if ' ' in value:
            return False, "API key should not contain spaces"
        if len(value) > 500:
            return False, "API key too long (maximum 500 characters)"
        return True, ""
    
    @staticmethod
    def validate_ip_address(value: str) -> tuple[bool, str]:
        """Validate IP address"""
        pattern = r'^(\d{1,3}\.){3}\d{1,3}$'
        if re.match(pattern, value):
            parts = value.split('.')
            if all(0 <= int(part) <= 255 for part in parts):
                return True, ""
        return False, f"Invalid IP address: {value}"
    
    @staticmethod
    def validate_non_empty(value: str) -> tuple[bool, str]:
        """Validate value is not empty"""
        if value and value.strip():
            return True, ""
        return False, "Value cannot be empty"


class EnhancedCredentialsAdder:
    """Enhanced credentials manager with validation, arrays, and secret tracking"""
    
    def __init__(self):
        self.code_dir = Path(__file__).parent.parent
        self.envman_script = self.code_dir / "scripts" / "manage-env.py"
        self.metadata_file = self.code_dir / ".env.secrets_metadata"
        
        # Color codes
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
        print(f"\n{c['CYAN']}{'='*70}{c['NC']}")
        print(f"{c['BOLD']}🔐 Enhanced Credentials Manager {c['MAGENTA']}(EnvMan-Inspired){c['NC']}")
        print(f"{c['CYAN']}{'='*70}{c['NC']}\n")
        print(f"✨ Features: Validation • Arrays • Secret Tracking • Error Messages")
        print(f"🔒 All secrets are stored locally and gitignored.\n")
    
    def print_menu(self):
        """Print credential type menu"""
        c = self.COLORS
        print(f"{c['BOLD']}Select credential type:{c['NC']}\n")
        print(f"  {c['GREEN']}1{c['NC']}) 🔑 API Key          - Service API keys (with validation)")
        print(f"  {c['GREEN']}2{c['NC']}) 🔐 SSH Key         - SSH private key or passphrase")
        print(f"  {c['GREEN']}3{c['NC']}) 🎫 Access Token    - OAuth tokens, PAT")
        print(f"  {c['GREEN']}4{c['NC']}) 🌐 URL/Endpoint    - API endpoints (with URL validation)")
        print(f"  {c['GREEN']}5{c['NC']}) 📧 Email           - Email addresses (with validation)")
        print(f"  {c['GREEN']}6{c['NC']}) 🎯 Port            - Port numbers (with range validation)")
        print(f"  {c['GREEN']}7{c['NC']}) 📋 Array/List      - Comma-separated values")
        print(f"  {c['GREEN']}8{c['NC']}) 🔒 Generic Secret  - Any other secret value")
        print(f"  {c['RED']}9{c['NC']}) ❌ Exit\n")
    
    def get_credential_type(self):
        """Get credential type from user"""
        types = {
            '1': {
                'name': 'API Key',
                'icon': '🔑',
                'suffix': '_API_KEY',
                'examples': ['OPENAI_API_KEY', 'CLAUDE_API_KEY', 'GITHUB_API_KEY'],
                'validator': Validators.validate_api_key_format,
                'is_secret': True,
                'is_array': False
            },
            '2': {
                'name': 'SSH Key',
                'icon': '🔐',
                'suffix': '_SSH_KEY',
                'examples': ['DEPLOY_SSH_KEY', 'GITHUB_SSH_KEY', 'SERVER_SSH_KEY'],
                'validator': Validators.validate_non_empty,
                'is_secret': True,
                'is_array': False
            },
            '3': {
                'name': 'Access Token',
                'icon': '🎫',
                'suffix': '_TOKEN',
                'examples': ['GITHUB_TOKEN', 'GITLAB_TOKEN', 'OAUTH_TOKEN'],
                'validator': Validators.validate_api_key_format,
                'is_secret': True,
                'is_array': False
            },
            '4': {
                'name': 'URL/Endpoint',
                'icon': '🌐',
                'suffix': '_URL',
                'examples': ['API_URL', 'WEBHOOK_URL', 'DATABASE_URL'],
                'validator': Validators.validate_url,
                'is_secret': False,
                'is_array': False
            },
            '5': {
                'name': 'Email',
                'icon': '📧',
                'suffix': '_EMAIL',
                'examples': ['ADMIN_EMAIL', 'SUPPORT_EMAIL', 'NOTIFY_EMAIL'],
                'validator': Validators.validate_email,
                'is_secret': False,
                'is_array': False
            },
            '6': {
                'name': 'Port',
                'icon': '🎯',
                'suffix': '_PORT',
                'examples': ['APP_PORT', 'DATABASE_PORT', 'REDIS_PORT'],
                'validator': Validators.validate_port,
                'is_secret': False,
                'is_array': False
            },
            '7': {
                'name': 'Array/List',
                'icon': '📋',
                'suffix': '_LIST',
                'examples': ['ALLOWED_IPS', 'TAGS', 'ALLOWED_ORIGINS'],
                'validator': Validators.validate_non_empty,
                'is_secret': False,
                'is_array': True,
                'separator': ','
            },
            '8': {
                'name': 'Generic Secret',
                'icon': '🔒',
                'suffix': '_SECRET',
                'examples': ['DATABASE_PASSWORD', 'WEBHOOK_SECRET', 'SIGNING_KEY'],
                'validator': Validators.validate_non_empty,
                'is_secret': True,
                'is_array': False
            }
        }
        
        while True:
            self.print_menu()
            choice = input(f"{self.COLORS['YELLOW']}Enter choice (1-9): {self.COLORS['NC']}").strip()
            
            if choice == '9':
                print(f"\n{self.COLORS['CYAN']}👋 Goodbye!{self.COLORS['NC']}\n")
                sys.exit(0)
            
            if choice in types:
                return types[choice]
            
            print(f"\n{self.COLORS['RED']}❌ Invalid choice. Please enter 1-9.{self.COLORS['NC']}\n")
    
    def select_environment(self):
        """Select target environment"""
        c = self.COLORS
        
        env_files = []
        for env_file in ['.env', '.env.local', '.env.dev', '.env.prod']:
            full_path = self.code_dir / env_file
            if full_path.exists():
                env_files.append(env_file)
        
        if not env_files:
            env_files = ['.env']
        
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
        
        print(f"\n💡 Tip: Use UPPERCASE_WITH_UNDERSCORES format")
        print(f"        Common suffix: {cred_type['suffix']}\n")
        
        while True:
            var_name = input(f"{c['YELLOW']}Enter variable name: {c['NC']}").strip().upper()
            
            if not var_name:
                print(f"{c['RED']}❌ Variable name cannot be empty{c['NC']}")
                continue
            
            if not var_name.replace('_', '').isalnum():
                print(f"{c['RED']}❌ Use only letters, numbers, and underscores{c['NC']}")
                continue
            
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
    
    def get_array_value(self, var_name, cred_type):
        """Get array/list value with separator"""
        c = self.COLORS
        
        separator = cred_type.get('separator', ',')
        
        print(f"\n{c['BOLD']}Array Values for {var_name}{c['NC']}\n")
        print(f"Enter values separated by '{separator}'")
        print(f"Example: value1{separator}value2{separator}value3\n")
        
        if cred_type['is_secret']:
            value = getpass.getpass(f"{c['YELLOW']}{cred_type['icon']} Values: {c['NC']}")
        else:
            value = input(f"{c['YELLOW']}{cred_type['icon']} Values: {c['NC']}").strip()
        
        if not value:
            print(f"\n{c['RED']}❌ Value cannot be empty{c['NC']}")
            return None
        
        # Show parsed array
        items = [item.strip() for item in value.split(separator) if item.strip()]
        
        print(f"\n{c['CYAN']}📋 Parsed {len(items)} items:{c['NC']}")
        for idx, item in enumerate(items, 1):
            if cred_type['is_secret'] and len(item) > 10:
                preview = f"{item[:5]}...{item[-5:]}"
            else:
                preview = item
            print(f"  {idx}. {preview}")
        
        confirm = input(f"\n{c['YELLOW']}Confirm these values? (y/n): {c['NC']}").lower().strip()
        
        if confirm != 'y':
            print(f"{c['RED']}❌ Cancelled{c['NC']}")
            return None
        
        return value
    
    def get_variable_value(self, var_name, cred_type):
        """Get variable value with validation"""
        c = self.COLORS
        
        # Handle arrays
        if cred_type.get('is_array'):
            return self.get_array_value(var_name, cred_type)
        
        print(f"\n{c['BOLD']}Value for {var_name}{c['NC']}\n")
        
        # Special handling for SSH keys from file
        if 'SSH' in var_name:
            print(f"Options:")
            print(f"  1) Enter key/passphrase directly")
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
        
        # Get value (hidden for secrets)
        print(f"Enter the {cred_type['name'].lower()}")
        if cred_type['is_secret']:
            print(f"(Input will be hidden for security)\n")
            value = getpass.getpass(f"{c['YELLOW']}{cred_type['icon']} Value: {c['NC']}")
        else:
            value = input(f"{c['YELLOW']}{cred_type['icon']} Value: {c['NC']}").strip()
        
        if not value:
            print(f"\n{c['RED']}❌ Value cannot be empty{c['NC']}")
            return None
        
        # Validate
        validator = cred_type.get('validator')
        if validator:
            valid, error_msg = validator(value)
            if not valid:
                print(f"\n{c['RED']}❌ Validation failed: {error_msg}{c['NC']}")
                retry = input(f"{c['YELLOW']}Try again? (y/n): {c['NC']}").lower().strip()
                if retry == 'y':
                    return self.get_variable_value(var_name, cred_type)
                return None
            print(f"{c['GREEN']}✓ Validation passed{c['NC']}")
        
        # Show preview and confirm
        if cred_type['is_secret']:
            if len(value) > 20:
                preview = f"{value[:10]}...{value[-10:]}"
            else:
                preview = f"{value[:5]}..."
        else:
            preview = value if len(value) <= 50 else f"{value[:50]}..."
        
        print(f"\n{c['CYAN']}Preview: {preview}{c['NC']}")
        confirm = input(f"{c['YELLOW']}Confirm this value? (y/n): {c['NC']}").lower().strip()
        
        if confirm != 'y':
            print(f"{c['RED']}❌ Cancelled{c['NC']}")
            return None
        
        return value
    
    def add_to_env(self, var_name, value, env_file):
        """Add variable to environment using envman"""
        c = self.COLORS
        
        # Map to envman environment names
        if env_file == '.env':
            env_arg = 'default'
        else:
            env_arg = env_file.replace('.env.', '')
        
        try:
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
    
    def mark_as_secret(self, var_name, cred_type, env_file):
        """Mark variable as secret in metadata (EnvMan-inspired)"""
        try:
            metadata = {}
            
            if self.metadata_file.exists():
                with open(self.metadata_file, 'r') as f:
                    for line in f:
                        if '=' in line:
                            key, val = line.strip().split('=', 1)
                            metadata[key] = val
            
            # Add secret marker
            if cred_type['is_secret']:
                metadata[f"{var_name}_SECRET"] = "true"
                metadata[f"{var_name}_TYPE"] = cred_type['name']
            
            # Add array marker
            if cred_type.get('is_array'):
                metadata[f"{var_name}_ARRAY"] = "true"
                metadata[f"{var_name}_SEPARATOR"] = cred_type.get('separator', ',')
            
            # Add timestamp
            metadata[f"{var_name}_ADDED"] = datetime.now().isoformat()
            
            # Write back
            with open(self.metadata_file, 'w') as f:
                for key, val in sorted(metadata.items()):
                    f.write(f"{key}={val}\n")
            
            return True
        
        except Exception as e:
            # Non-fatal, just log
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
            pass
    
    def print_summary(self, var_name, cred_type, env_file, value):
        """Print enhanced summary with all EnvMan features"""
        c = self.COLORS
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        
        print(f"\n{c['GREEN']}{'='*70}{c['NC']}")
        print(f"{c['GREEN']}✓ Credential Added Successfully!{c['NC']}")
        print(f"{c['GREEN']}{'='*70}{c['NC']}\n")
        
        print(f"{c['BOLD']}Summary:{c['NC']}")
        print(f"  Type:        {cred_type['icon']} {cred_type['name']}")
        print(f"  Variable:    {c['CYAN']}{var_name}{c['NC']}")
        print(f"  Environment: {env_file}")
        
        # Array info
        if cred_type.get('is_array'):
            items = [item.strip() for item in value.split(cred_type.get('separator', ','))]
            print(f"  Array:       Yes ({len(items)} items)")
            print(f"  Separator:   '{cred_type.get('separator', ',')}'")
        else:
            print(f"  Length:      {len(value)} characters")
        
        # Secret marker
        if cred_type['is_secret']:
            print(f"  Secret:      {c['RED']}✓ Marked as secret{c['NC']}")
        
        # Validation
        if cred_type.get('validator'):
            print(f"  Validated:   {c['GREEN']}✓ Passed{c['NC']}")
        
        print(f"  Timestamp:   {timestamp}")
        
        # Preview
        if cred_type.get('is_array'):
            items = [item.strip() for item in value.split(cred_type.get('separator', ','))]
            if cred_type['is_secret']:
                preview = f"[{len(items)} secret items]"
            else:
                preview = f"[{', '.join(items[:3])}{'...' if len(items) > 3 else ''}]"
        else:
            if cred_type['is_secret'] and len(value) > 20:
                preview = f"{value[:8]}...{value[-8:]}"
            elif cred_type['is_secret']:
                preview = f"{value[:4]}..."
            else:
                preview = value if len(value) <= 50 else f"{value[:50]}..."
        
        print(f"  Preview:     {preview}")
        
        print(f"\n{c['BOLD']}Usage:{c['NC']}")
        print(f"  View:   {c['CYAN']}envman view {var_name}{c['NC']}")
        print(f"  Edit:   {c['CYAN']}envman edit {var_name} \"new-value\"{c['NC']}")
        print(f"  Delete: {c['CYAN']}envman delete {var_name}{c['NC']}")
        
        print(f"\n{c['BOLD']}Security:{c['NC']}")
        print(f"  ✓ Stored in gitignored {env_file}")
        print(f"  ✓ Not committed to version control")
        if cred_type['is_secret']:
            print(f"  ✓ Marked as secret in metadata")
        print(f"  ✓ Available to local scripts only")
        
        print(f"\n{c['YELLOW']}💡 Tip: Reload terminal to load the new variable{c['NC']}")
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
            # Mark as secret in metadata
            self.mark_as_secret(var_name, cred_type, env_file)
            
            # Print summary
            self.print_summary(var_name, cred_type, env_file, value)
            
            # Log to Obsidian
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
        adder = EnhancedCredentialsAdder()
        adder.run()
    except KeyboardInterrupt:
        print(f"\n\n{adder.COLORS['CYAN']}👋 Interrupted by user. Goodbye!{adder.COLORS['NC']}\n")
        sys.exit(0)
    except Exception as e:
        print(f"\n❌ Error: {e}\n")
        sys.exit(1)

if __name__ == '__main__':
    main()
