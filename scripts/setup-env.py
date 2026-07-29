#!/usr/bin/env python3
from pathlib import Path
from datetime import datetime
import getpass
import subprocess

class EnvSetup:
    ENVIRONMENTS = ['local', 'dev', 'prod']
    SENSITIVE_KEYS = [
        'API_KEY', 'API_SECRET', 'ACCESS_TOKEN', 'REFRESH_TOKEN',
        'PASSWORD', 'SECRET', 'TOKEN', 'PRIVATE_KEY', 'SSH_KEY',
        'AWS_SECRET', 'DATABASE_PASSWORD', 'JWT_SECRET', 'OAUTH'
    ]
    
    def __init__(self, base_path=None):
        self.base_path = Path(base_path) if base_path else Path.cwd()
        self.gitignore_path = self.base_path / '.gitignore'
        self.example_path = self.base_path / '.env.example'
    
    def check_git_safety(self):
        """Check if .env files are properly gitignored"""
        print("\n🔒 Checking Git Safety...\n")
        
        required_ignores = [
            '.env', '.env.local', '.env.dev', '.env.prod',
            '.env.metadata', '*.pem', '*.key', 'ssh_keys/'
        ]
        
        if not self.gitignore_path.exists():
            print("⚠️  WARNING: No .gitignore found!")
            create = input("Create .gitignore with secure defaults? (y/n): ").lower()
            if create == 'y':
                self._create_gitignore()
            return False
        
        with open(self.gitignore_path, 'r') as f:
            content = f.read()
        
        missing = []
        for pattern in required_ignores:
            if pattern not in content:
                missing.append(pattern)
        
        if missing:
            print("⚠️  WARNING: Missing gitignore patterns:")
            for pattern in missing:
                print(f"   - {pattern}")
            print()
            add = input("Add missing patterns to .gitignore? (y/n): ").lower()
            if add == 'y':
                self._append_gitignore(missing)
        else:
            print("✓ All sensitive files are properly gitignored\n")
        
        self._check_git_status()
    
    def _create_gitignore(self):
        """Create a secure .gitignore file"""
        gitignore_content = """# Environment files - NEVER commit these!
.env
.env.local
.env.dev
.env.prod
.env.*.local
.env.metadata

# SSH Keys
*.pem
*.key
id_rsa
*.ppk
ssh_keys/

# Secrets
*secret*
*token*
*.credentials
"""
        with open(self.gitignore_path, 'w') as f:
            f.write(gitignore_content)
        print("✓ Created .gitignore\n")
    
    def _append_gitignore(self, patterns):
        """Append missing patterns to .gitignore"""
        with open(self.gitignore_path, 'a') as f:
            f.write("\n# Added by env_setup.py\n")
            for pattern in patterns:
                f.write(f"{pattern}\n")
        print("✓ Updated .gitignore\n")
    
    def _check_git_status(self):
        """Check if any .env files are tracked by git"""
        try:
            result = subprocess.run(
                ['git', 'ls-files', '*.env*'],
                cwd=self.base_path,
                capture_output=True,
                text=True
            )
            
            if result.returncode == 0 and result.stdout.strip():
                tracked = result.stdout.strip().split('\n')
                print("🚨 DANGER: The following .env files are tracked by git:")
                for file in tracked:
                    print(f"   - {file}")
                print("\nTo remove them from git (but keep local):")
                print("   git rm --cached <file>")
                print()
        except FileNotFoundError:
            pass
    
    def create_environment(self, env):
        """Create a new environment file with interactive prompts"""
        if env not in self.ENVIRONMENTS:
            print(f"Invalid environment. Choose from: {', '.join(self.ENVIRONMENTS)}")
            return
        
        env_file = self.base_path / f'.env.{env}'
        
        if env_file.exists():
            overwrite = input(f"\n.env.{env} already exists. Overwrite? (y/n): ").lower()
            if overwrite != 'y':
                print("Cancelled.")
                return
        
        print(f"\n📝 Creating {env.upper()} Environment Configuration")
        print("=" * 60)
        print("Press Enter to skip any field\n")
        
        env_vars = {}
        
        # General settings
        print("### General Settings ###")
        env_vars['APP_NAME'] = self._prompt("Application Name", required=True)
        env_vars['APP_ENV'] = env
        env_vars['DEBUG'] = self._prompt("Debug Mode (true/false)", default='false' if env == 'prod' else 'true')
        
        # Database
        print("\n### Database Configuration ###")
        if self._confirm("Configure database?"):
            env_vars['DATABASE_HOST'] = self._prompt("Database Host", default='localhost')
            env_vars['DATABASE_PORT'] = self._prompt("Database Port", default='5432')
            env_vars['DATABASE_NAME'] = self._prompt("Database Name", required=True)
            env_vars['DATABASE_USER'] = self._prompt("Database User", required=True)
            env_vars['DATABASE_PASSWORD'] = self._prompt_secure("Database Password", required=True)
            
            user = env_vars.get('DATABASE_USER', '')
            pwd = env_vars.get('DATABASE_PASSWORD', '')
            host = env_vars.get('DATABASE_HOST', 'localhost')
            port = env_vars.get('DATABASE_PORT', '5432')
            db = env_vars.get('DATABASE_NAME', '')
            env_vars['DATABASE_URL'] = f"postgresql://{user}:{pwd}@{host}:{port}/{db}"
        
        # API Keys
        print("\n### API Keys & Tokens ###")
        if self._confirm("Add API keys?"):
            env_vars['API_KEY'] = self._prompt_secure("API Key")
            env_vars['API_SECRET'] = self._prompt_secure("API Secret")
            env_vars['ACCESS_TOKEN'] = self._prompt_secure("Access Token")
        
        # AWS
        print("\n### AWS Configuration ###")
        if self._confirm("Configure AWS?"):
            env_vars['AWS_ACCESS_KEY_ID'] = self._prompt_secure("AWS Access Key ID")
            env_vars['AWS_SECRET_ACCESS_KEY'] = self._prompt_secure("AWS Secret Access Key")
            env_vars['AWS_REGION'] = self._prompt("AWS Region", default='us-east-1')
            env_vars['AWS_S3_BUCKET'] = self._prompt("S3 Bucket Name")
        
        # SSH Keys
        print("\n### SSH Configuration ###")
        if self._confirm("Configure SSH keys?"):
            env_vars['SSH_KEY_PATH'] = self._prompt("SSH Private Key Path", default='~/.ssh/id_rsa')
            env_vars['SSH_PUBLIC_KEY_PATH'] = self._prompt("SSH Public Key Path", default='~/.ssh/id_rsa.pub')
        
        # Custom variables
        print("\n### Custom Variables ###")
        if self._confirm("Add custom variables?"):
            while True:
                key = self._prompt("Variable Name (empty to finish)")
                if not key:
                    break
                
                is_sensitive = any(s in key.upper() for s in self.SENSITIVE_KEYS)
                
                if is_sensitive:
                    value = self._prompt_secure(f"Value for {key}")
                else:
                    value = self._prompt(f"Value for {key}")
                
                if value:
                    env_vars[key] = value
        
        # Save to file
        self._save_env_file(env_file, env_vars, env)
        
        print(f"\n✓ Created {env_file}")
        print(f"✓ File is gitignored: {self._is_gitignored(env_file.name)}")
        print()
    
    def _prompt(self, message, default=None, required=False):
        """Standard prompt"""
        prompt = f"  {message}"
        if default:
            prompt += f" [{default}]"
        prompt += ": "
        
        value = input(prompt).strip()
        
        if not value and default:
            return default
        
        if required and not value:
            print("  ⚠️  This field is required!")
            return self._prompt(message, default, required)
        
        return value
    
    def _prompt_secure(self, message, required=False):
        """Secure prompt for sensitive data"""
        import getpass
        prompt = f"  {message} [🔒 hidden]: "
        
        value = getpass.getpass(prompt)
        
        if required and not value:
            print("  ⚠️  This field is required!")
            return self._prompt_secure(message, required)
        
        return value
    
    def _confirm(self, message):
        """Yes/no confirmation"""
        response = input(f"  {message} (y/n): ").lower()
        return response in ['y', 'yes']
    
    def _save_env_file(self, path, env_vars, env_name):
        """Save environment variables to file"""
        with open(path, 'w') as f:
            f.write(f"# {env_name.upper()} Environment Configuration\n")
            f.write(f"# Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"# Last edited by: {getpass.getuser()}\n\n")
            
            for key, value in sorted(env_vars.items()):
                if value:
                    f.write(f"{key}={value}\n")
    
    def _is_gitignored(self, filename):
        """Check if file is in .gitignore"""
        if not self.gitignore_path.exists():
            return False
        
        with open(self.gitignore_path, 'r') as f:
            content = f.read()
            return filename in content or '.env' in content
    
    def list_environments(self):
        """List all environment files"""
        print("\n📂 Environment Files:\n")
        
        env_files = sorted(self.base_path.glob('.env*'))
        
        if not env_files:
            print("No environment files found.\n")
            return
        
        for env_file in env_files:
            if env_file.name == '.env.example':
                continue
            
            stat = env_file.stat()
            size = stat.st_size
            modified = datetime.fromtimestamp(stat.st_mtime).strftime('%Y-%m-%d %H:%M:%S')
            gitignored = "✓" if self._is_gitignored(env_file.name) else "✗ DANGER"
            
            print(f"  {env_file.name:<20} {size:>6} bytes  Modified: {modified}  Gitignored: {gitignored}")
        
        print()
    
    def validate_security(self):
        """Validate security of all environment files"""
        print("\n🔍 Security Validation\n")
        
        issues = []
        
        # Check gitignore
        if not self.gitignore_path.exists():
            issues.append("Missing .gitignore file")
        
        # Check for tracked .env files
        try:
            result = subprocess.run(
                ['git', 'ls-files', '.env*'],
                cwd=self.base_path,
                capture_output=True,
                text=True
            )
            if result.returncode == 0 and result.stdout.strip():
                for file in result.stdout.strip().split('\n'):
                    if file != '.env.example':
                        issues.append(f"Environment file tracked by git: {file}")
        except FileNotFoundError:
            pass
        
        # Check file permissions
        for env_file in self.base_path.glob('.env*'):
            if env_file.name == '.env.example':
                continue
            
            mode = oct(env_file.stat().st_mode)[-3:]
            if mode != '600' and mode != '644':
                issues.append(f"{env_file.name} has insecure permissions: {mode}")
        
        if issues:
            print("⚠️  Security Issues Found:\n")
            for issue in issues:
                print(f"   - {issue}")
            print()
        else:
            print("✓ No security issues found\n")
        
        return len(issues) == 0

def main():
    import argparse
    
    parser = argparse.ArgumentParser(
        description='Setup and manage multi-environment .env files securely',
        formatter_class=argparse.RawDescriptionHelpFormatter
    )
    
    parser.add_argument('command', choices=['create', 'list', 'check', 'validate'],
                       help='Command to execute')
    parser.add_argument('--env', choices=['local', 'dev', 'prod'],
                       help='Environment name for create command')
    parser.add_argument('--path', help='Base path (default: current directory)')
    
    args = parser.parse_args()
    
    setup = EnvSetup(args.path)
    
    if args.command == 'create':
        if not args.env:
            print("Error: --env required for create command")
            print("Choose from: local, dev, prod")
            return
        setup.check_git_safety()
        setup.create_environment(args.env)
    
    elif args.command == 'list':
        setup.list_environments()
    
    elif args.command == 'check':
        setup.check_git_safety()
    
    elif args.command == 'validate':
        setup.validate_security()

if __name__ == '__main__':
    main()
