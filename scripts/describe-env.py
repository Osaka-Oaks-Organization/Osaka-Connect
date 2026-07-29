#!/usr/bin/env python3
"""
Enhanced environment variable manager with descriptions, validation, and smart logic
"""
import argparse
from pathlib import Path
from datetime import datetime
import re

class VarDescriptions:
    """Documentation and descriptions for environment variables"""
    
    DESCRIPTIONS = {
        # API & Authentication
        'ACCESS_TOKEN': {
            'desc': 'Access token for authenticated API requests',
            'type': 'secret',
            'example': 'Bearer_token_abc123xyz',
            'required': False,
            'validation': r'^[A-Za-z0-9_\-\.]+$',
            'help': 'Used for OAuth or JWT authentication. Should be rotated regularly.'
        },
        'API_KEY': {
            'desc': 'Primary API key for external services',
            'type': 'secret',
            'example': 'sk_live_abc123xyz',
            'required': False,
            'validation': r'^[A-Za-z0-9_\-]+$',
            'help': 'Main API key for third-party integrations. Never share or commit.'
        },
        'API_SECRET': {
            'desc': 'Secret key paired with API_KEY',
            'type': 'secret',
            'example': 'secret_abc123xyz',
            'required': False,
            'validation': None,
            'help': 'Used with API_KEY for request signing. Keep absolutely private.'
        },
        
        # Application
        'APP_ENV': {
            'desc': 'Current application environment',
            'type': 'config',
            'example': 'local|dev|prod',
            'required': True,
            'validation': r'^(local|dev|development|prod|production|staging|test)$',
            'help': 'Determines which configuration set to use. Affects logging, debugging, etc.'
        },
        'APP_NAME': {
            'desc': 'Application name identifier',
            'type': 'config',
            'example': 'MyApp',
            'required': True,
            'validation': r'^[A-Za-z0-9_\- ]+$',
            'help': 'Used in logs, monitoring, and display. Should match your project name.'
        },
        'DEBUG': {
            'desc': 'Enable debug mode (verbose logging)',
            'type': 'config',
            'example': 'true|false',
            'required': False,
            'validation': r'^(true|false|1|0|yes|no)$',
            'help': 'Enable for development. MUST be false in production for security.'
        },
        
        # Database
        'DATABASE_HOST': {
            'desc': 'Database server hostname or IP',
            'type': 'config',
            'example': 'localhost|db.example.com|192.168.1.10',
            'required': True,
            'validation': None,
            'help': 'Where your database server is running. Use localhost for local dev.'
        },
        'DATABASE_PORT': {
            'desc': 'Database server port number',
            'type': 'config',
            'example': '5432|3306|27017',
            'required': True,
            'validation': r'^\d+$',
            'help': 'PostgreSQL: 5432, MySQL: 3306, MongoDB: 27017'
        },
        'DATABASE_NAME': {
            'desc': 'Name of the database to connect to',
            'type': 'config',
            'example': 'myapp_local|myapp_prod',
            'required': True,
            'validation': r'^[A-Za-z0-9_\-]+$',
            'help': 'The specific database name. Use different names per environment.'
        },
        'DATABASE_USER': {
            'desc': 'Database username for authentication',
            'type': 'config',
            'example': 'dbuser|postgres|admin',
            'required': True,
            'validation': r'^[A-Za-z0-9_\-]+$',
            'help': 'User with appropriate permissions for your app. Avoid using root/admin.'
        },
        'DATABASE_PASSWORD': {
            'desc': 'Database password (keep secret!)',
            'type': 'secret',
            'example': 'SecurePass123!',
            'required': True,
            'validation': None,
            'help': 'Strong password for database access. Rotate regularly. Never commit!'
        },
        'DATABASE_URL': {
            'desc': 'Complete database connection string',
            'type': 'secret',
            'example': 'postgresql://user:pass@host:port/dbname',
            'required': False,
            'validation': None,
            'help': 'Full connection URL. Some frameworks prefer this over separate fields.'
        },
        
        # SSH
        'SSH_KEY_PATH': {
            'desc': 'Path to SSH private key file',
            'type': 'config',
            'example': '~/.ssh/id_rsa|/path/to/key.pem',
            'required': False,
            'validation': None,
            'help': 'Path only, not the key content. Used for SSH connections or Git.'
        },
        'SSH_PUBLIC_KEY_PATH': {
            'desc': 'Path to SSH public key file',
            'type': 'config',
            'example': '~/.ssh/id_rsa.pub',
            'required': False,
            'validation': None,
            'help': 'Path to corresponding public key. Safe to share unlike private key.'
        },
    }
    
    @classmethod
    def get(cls, key):
        """Get description for a variable, or generate default if not found"""
        if key in cls.DESCRIPTIONS:
            return cls.DESCRIPTIONS[key]
        
        # Generate smart defaults based on key name
        var_type = 'secret' if any(s in key.upper() for s in ['SECRET', 'PASSWORD', 'TOKEN', 'KEY', 'PRIVATE']) else 'config'
        
        return {
            'desc': f'Custom variable: {key}',
            'type': var_type,
            'example': 'your_value_here',
            'required': False,
            'validation': None,
            'help': f'Custom environment variable. Type: {var_type}'
        }
    
    @classmethod
    def describe(cls, key, show_full=False):
        """Print description for a variable"""
        info = cls.get(key)
        
        type_icon = "🔒" if info['type'] == 'secret' else "⚙️"
        required_text = "REQUIRED" if info['required'] else "optional"
        
        print(f"\n{type_icon} {key}")
        print(f"   Description: {info['desc']}")
        print(f"   Type: {info['type']} ({required_text})")
        print(f"   Example: {info['example']}")
        
        if show_full:
            print(f"   Help: {info['help']}")
            if info['validation']:
                print(f"   Pattern: {info['validation']}")
        print()
    
    @classmethod
    def validate_value(cls, key, value):
        """Validate a value against the variable's pattern"""
        info = cls.get(key)
        
        if not value:
            if info['required']:
                return False, f"{key} is required but empty"
            return True, "OK (optional field empty)"
        
        if info['validation']:
            if not re.match(info['validation'], value):
                return False, f"{key} doesn't match expected pattern: {info['validation']}"
        
        return True, "OK"


class GitignoreValidator:
    """Validate operations against .gitignore rules"""
    
    def __init__(self, base_path=None):
        self.base_path = Path(base_path) if base_path else Path.cwd()
        self.gitignore_path = self.base_path / '.gitignore'
        self.patterns = []
        self._load_patterns()
    
    def _load_patterns(self):
        """Load and parse .gitignore patterns"""
        if not self.gitignore_path.exists():
            return
        
        with open(self.gitignore_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#'):
                    self.patterns.append(line)
    
    def is_ignored(self, filename):
        """Check if a file would be ignored by git"""
        if not self.patterns:
            return False
        
        filename = str(filename)
        
        for pattern in self.patterns:
            # Simple pattern matching (basic gitignore rules)
            if pattern == filename:
                return True
            
            # Wildcard patterns
            if '*' in pattern:
                pattern_regex = pattern.replace('.', r'\.').replace('*', '.*')
                if re.match(pattern_regex, filename):
                    return True
            
            # Directory patterns
            if pattern.endswith('/') and filename.startswith(pattern[:-1]):
                return True
        
        return False
    
    def validate_env_file(self, env_file):
        """Validate that an env file is properly gitignored"""
        if not self.gitignore_path.exists():
            return False, "No .gitignore file found"
        
        if self.is_ignored(env_file):
            return True, f"{env_file} is gitignored ✓"
        else:
            return False, f"⚠️  DANGER: {env_file} is NOT gitignored!"
    
    def get_safe_env_files(self):
        """List which .env files are safe (gitignored)"""
        env_files = [
            '.env',
            '.env.local',
            '.env.dev',
            '.env.prod',
            '.env.development',
            '.env.production',
            '.env.staging',
            '.env.test',
            '.env.metadata'
        ]
        
        results = {}
        for env_file in env_files:
            is_safe, msg = self.validate_env_file(env_file)
            results[env_file] = is_safe
        
        return results


class EnhancedEnvManager:
    """Enhanced environment manager with descriptions and validation"""
    
    def __init__(self, env_path=None):
        self.env_path = Path(env_path) if env_path else Path.cwd() / '.env.local'
        self.validator = GitignoreValidator(self.env_path.parent)
        self.descriptions = VarDescriptions()
    
    def describe_all(self, env_file=None):
        """Show descriptions for all variables in an env file"""
        if env_file:
            self.env_path = Path(env_file)
        
        if not self.env_path.exists():
            print(f"File not found: {self.env_path}\n")
            return
        
        # Validate gitignore
        is_safe, msg = self.validator.validate_env_file(self.env_path.name)
        print(f"\n📍 File: {self.env_path}")
        print(f"   Safety: {msg}\n")
        
        if not is_safe:
            print("⚠️  WARNING: This file should be in .gitignore!\n")
        
        print("=" * 70)
        
        # Parse and describe each variable
        with open(self.env_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    key = key.strip()
                    value = value.strip()
                    
                    self.descriptions.describe(key, show_full=False)
                    
                    if value:
                        # Validate the value
                        is_valid, validation_msg = self.descriptions.validate_value(key, value)
                        if not is_valid:
                            print(f"   ⚠️  Validation: {validation_msg}\n")
    
    def explain(self, key):
        """Explain a single variable in detail"""
        self.descriptions.describe(key, show_full=True)
    
    def validate_file(self, env_file=None):
        """Validate all variables in an env file"""
        if env_file:
            self.env_path = Path(env_file)
        
        if not self.env_path.exists():
            print(f"File not found: {self.env_path}\n")
            return
        
        print(f"\n🔍 Validating: {self.env_path}\n")
        
        # Check gitignore
        is_safe, msg = self.validator.validate_env_file(self.env_path.name)
        if is_safe:
            print(f"✓ {msg}")
        else:
            print(f"✗ {msg}")
        
        print("\nVariable Validation:")
        print("=" * 70)
        
        issues = []
        with open(self.env_path, 'r') as f:
            for line_num, line in enumerate(f, 1):
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, value = line.split('=', 1)
                    key = key.strip()
                    value = value.strip()
                    
                    is_valid, validation_msg = self.descriptions.validate_value(key, value)
                    
                    if is_valid:
                        print(f"  ✓ Line {line_num}: {key}")
                    else:
                        print(f"  ✗ Line {line_num}: {key} - {validation_msg}")
                        issues.append((line_num, key, validation_msg))
        
        print("\n" + "=" * 70)
        
        if issues:
            print(f"\n⚠️  Found {len(issues)} issue(s):")
            for line_num, key, msg in issues:
                print(f"   Line {line_num}: {key} - {msg}")
        else:
            print("\n✓ All variables validated successfully")
        
        print()
    
    def check_gitignore_safety(self):
        """Check which env files are safely gitignored"""
        print("\n🔒 Gitignore Safety Check\n")
        
        results = self.validator.get_safe_env_files()
        
        safe_count = sum(1 for is_safe in results.values() if is_safe)
        total_count = len(results)
        
        print(f"Checking {total_count} standard environment files:\n")
        
        for env_file, is_safe in results.items():
            status = "✓ SAFE" if is_safe else "✗ EXPOSED"
            icon = "🔒" if is_safe else "⚠️"
            print(f"  {icon} {status:12} {env_file}")
        
        print(f"\nResult: {safe_count}/{total_count} files are properly gitignored")
        
        if safe_count < total_count:
            print("\n⚠️  WARNING: Some .env files are NOT protected!")
            print("   Run: python3 scripts/env_setup.py check")
        else:
            print("\n✓ All environment files are protected")
        
        print()
    
    def interactive_fill(self, template_file=None):
        """Interactively fill out environment variables with help"""
        template = template_file or '.env.example'
        template_path = Path(template)
        
        if not template_path.exists():
            print(f"Template not found: {template}\n")
            return
        
        print(f"\n📝 Interactive Environment Setup")
        print(f"   Template: {template}")
        print(f"   Target: {self.env_path}\n")
        
        # Check if target is safe
        is_safe, msg = self.validator.validate_env_file(self.env_path.name)
        if not is_safe:
            print(f"⚠️  WARNING: {msg}")
            proceed = input("Continue anyway? (y/n): ").lower()
            if proceed != 'y':
                print("Cancelled.\n")
                return
        
        print("\nFilling out environment variables...")
        print("Type '?' for help on any variable\n")
        print("=" * 70)
        
        env_vars = {}
        
        with open(template_path, 'r') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#') and '=' in line:
                    key, default_value = line.split('=', 1)
                    key = key.strip()
                    default_value = default_value.strip()
                    
                    info = self.descriptions.get(key)
                    
                    print(f"\n{key}")
                    print(f"  {info['desc']}")
                    print(f"  Example: {info['example']}")
                    
                    if default_value:
                        prompt = f"  Value [{default_value}]: "
                    else:
                        prompt = f"  Value: "
                    
                    while True:
                        if info['type'] == 'secret':
                            import getpass
                            value = getpass.getpass(prompt + "[hidden] ")
                        else:
                            value = input(prompt)
                        
                        if value == '?':
                            print(f"\n  Help: {info['help']}")
                            if info['validation']:
                                print(f"  Pattern: {info['validation']}")
                            print()
                            continue
                        
                        if not value:
                            value = default_value
                        
                        # Validate
                        is_valid, validation_msg = self.descriptions.validate_value(key, value)
                        if is_valid or not value:
                            env_vars[key] = value
                            break
                        else:
                            print(f"  ⚠️  {validation_msg}")
                            print(f"  Please try again or leave empty to skip\n")
        
        # Save
        print("\n" + "=" * 70)
        print(f"\nSaving to: {self.env_path}")
        
        with open(self.env_path, 'w') as f:
            f.write(f"# Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"# Environment configuration\n\n")
            
            for key, value in env_vars.items():
                f.write(f"{key}={value}\n")
        
        print(f"✓ Environment file created\n")


def main():
    parser = argparse.ArgumentParser(
        description='Enhanced environment manager with descriptions and validation',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s describe .env.local              # Show descriptions for all variables
  %(prog)s explain API_KEY                  # Detailed help for one variable
  %(prog)s validate .env.local              # Validate all variables
  %(prog)s check                            # Check gitignore safety
  %(prog)s fill .env.example                # Interactive fill from template
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Commands')
    
    # Describe command
    desc_parser = subparsers.add_parser('describe', help='Show descriptions for all variables in file')
    desc_parser.add_argument('file', help='Environment file to describe')
    
    # Explain command
    explain_parser = subparsers.add_parser('explain', help='Explain a specific variable')
    explain_parser.add_argument('key', help='Variable name')
    
    # Validate command
    validate_parser = subparsers.add_parser('validate', help='Validate environment file')
    validate_parser.add_argument('file', help='Environment file to validate')
    
    # Check command
    subparsers.add_parser('check', help='Check gitignore safety')
    
    # Fill command
    fill_parser = subparsers.add_parser('fill', help='Interactive fill from template')
    fill_parser.add_argument('template', nargs='?', default='.env.example', help='Template file')
    fill_parser.add_argument('--output', help='Output file (default: .env.local)')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    manager = EnhancedEnvManager()
    
    if args.command == 'describe':
        manager.describe_all(args.file)
    elif args.command == 'explain':
        manager.explain(args.key)
    elif args.command == 'validate':
        manager.validate_file(args.file)
    elif args.command == 'check':
        manager.check_gitignore_safety()
    elif args.command == 'fill':
        if hasattr(args, 'output') and args.output:
            manager.env_path = Path(args.output)
        manager.interactive_fill(args.template)

if __name__ == '__main__':
    main()
