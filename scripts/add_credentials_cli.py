#!/usr/bin/env python3
"""
CLI Credentials Manager - Zod-inspired CLI with validation
Supports both interactive mode and CLI arguments
"""
import os
import sys
import argparse
import getpass
from pathlib import Path
import re
from urllib.parse import urlparse


# Zod-style validators (like z.string().url(), z.number().min().max(), etc.)
class ZodStyle:
    """Zod-inspired validation for Python CLI"""
    
    @staticmethod
    def string_min(value: str, min_length: int, message: str = None) -> tuple[bool, str]:
        """z.string().min() equivalent"""
        if len(value) >= min_length:
            return True, ""
        return False, message or f"Must be at least {min_length} characters"
    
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
    def number_int_min_max(value: str, min_val: int, max_val: int) -> tuple[bool, str]:
        """z.coerce.number().int().min().max() equivalent"""
        try:
            num = int(value)
            if num < min_val:
                return False, f"Must be at least {min_val}"
            if num > max_val:
                return False, f"Must be at most {max_val}"
            return True, ""
        except ValueError:
            return False, "Must be a valid integer"
    
    @staticmethod
    def enum(value: str, allowed: list[str]) -> tuple[bool, str]:
        """z.enum() equivalent"""
        if value in allowed:
            return True, ""
        return False, f"Must be one of: {', '.join(allowed)}"
    
    @staticmethod
    def boolean(value: str) -> tuple[bool, str]:
        """z.boolean() equivalent"""
        if value.lower() in ['true', 'false', '1', '0', 'yes', 'no']:
            return True, ""
        return False, "Must be true/false/yes/no/1/0"


def print_validation_errors(heading: str, errors: list) -> None:
    """Zod-style error printing (like printValidationErrors in the example)"""
    print(f"\n❌ {heading}\n")
    for error in errors:
        field = error.get('field', 'input')
        message = error.get('message', 'Validation failed')
        print(f"  {field}: {message}")
    print()


def validate_environment_vars() -> tuple[bool, dict]:
    """Validate required environment variables (like EnvironmentSchema in Zod example)"""
    required_vars = {
        'APP_NAME': 'Application name',
        'APP_ENV': 'Environment (local/dev/staging/prod)',
    }
    
    errors = []
    env_data = {}
    
    for var, description in required_vars.items():
        value = os.getenv(var)
        if not value:
            errors.append({
                'field': var,
                'message': f'{description} is required but not set'
            })
        else:
            env_data[var] = value
    
    if errors:
        return False, errors
    
    # Validate APP_ENV is valid
    if env_data.get('APP_ENV'):
        valid, msg = ZodStyle.enum(env_data['APP_ENV'], ['local', 'dev', 'staging', 'prod'])
        if not valid:
            errors.append({'field': 'APP_ENV', 'message': msg})
    
    if errors:
        return False, errors
    
    return True, env_data


def validate_cli_options(args) -> tuple[bool, dict]:
    """Validate CLI options (like CliOptionsSchema in Zod example)"""
    errors = []
    validated = {}
    
    # Validate credential type
    if args.type:
        valid, msg = ZodStyle.enum(args.type, ['api-key', 'ssh-key', 'token', 'url', 'email', 'port', 'array', 'secret'])
        if not valid:
            errors.append({'field': 'type', 'message': msg})
        else:
            validated['type'] = args.type
    
    # Validate environment
    if args.environment:
        valid, msg = ZodStyle.enum(args.environment, ['default', 'local', 'dev', 'prod'])
        if not valid:
            errors.append({'field': 'environment', 'message': msg})
        else:
            validated['environment'] = args.environment
    
    # Validate variable name (must be UPPERCASE_WITH_UNDERSCORES)
    if args.name:
        if not re.match(r'^[A-Z][A-Z0-9_]*$', args.name):
            errors.append({
                'field': 'name',
                'message': 'Must be UPPERCASE_WITH_UNDERSCORES format'
            })
        else:
            validated['name'] = args.name
    
    # Validate value based on type
    if args.value and args.type:
        if args.type == 'url':
            valid, msg = ZodStyle.string_url(args.value)
            if not valid:
                errors.append({'field': 'value', 'message': msg})
        elif args.type == 'email':
            valid, msg = ZodStyle.string_email(args.value)
            if not valid:
                errors.append({'field': 'value', 'message': msg})
        elif args.type == 'port':
            valid, msg = ZodStyle.number_int_min_max(args.value, 1024, 65535)
            if not valid:
                errors.append({'field': 'value', 'message': msg})
        else:
            # Generic validation - minimum 10 chars for secrets
            if args.type in ['api-key', 'token', 'ssh-key', 'secret']:
                valid, msg = ZodStyle.string_min(args.value, 10, 'Secret must be at least 10 characters')
                if not valid:
                    errors.append({'field': 'value', 'message': msg})
        
        if not errors:
            validated['value'] = args.value
    
    if errors:
        return False, errors
    
    return True, validated


def add_credential_with_validation(var_name: str, value: str, env_file: str, cred_type: str) -> bool:
    """Add credential to environment file using manage-env.py"""
    code_dir = Path(__file__).parent.parent
    envman_script = code_dir / "scripts" / "manage-env.py"
    
    # Map environment names
    env_map = {
        'default': '.env',
        'local': '.env.local',
        'dev': '.env.dev',
        'prod': '.env.prod'
    }
    
    target_file = env_map.get(env_file, '.env.local')
    
    # Build command
    import subprocess
    cmd = [
        'python3',
        str(envman_script),
        '--env', env_file,
        'add',
        var_name,
        value
    ]
    
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            cwd=code_dir
        )
        
        if result.returncode == 0:
            print(f"✅ Added {var_name} to {target_file}")
            return True
        else:
            print(f"❌ Error: {result.stderr}")
            return False
    
    except Exception as e:
        print(f"❌ Error adding variable: {e}")
        return False


def main():
    """Main CLI entry point - Zod-style validation"""
    parser = argparse.ArgumentParser(
        description='CLI Credentials Manager with Zod-inspired validation',
        epilog='Examples:\n'
               '  %(prog)s add --type api-key --name OPENAI_API_KEY --env local\n'
               '  %(prog)s add --type port --name APP_PORT --value 8080 --env local\n'
               '  %(prog)s add --type url --name API_URL --value https://api.example.com\n',
        formatter_class=argparse.RawDescriptionHelpFormatter
    )
    
    # Subcommands (like Commander in Node.js)
    subparsers = parser.add_subparsers(dest='command', help='Command to run')
    
    # Add command
    add_parser = subparsers.add_parser('add', help='Add a credential')
    add_parser.add_argument(
        '-t', '--type',
        required=True,
        choices=['api-key', 'ssh-key', 'token', 'url', 'email', 'port', 'array', 'secret'],
        help='Type of credential'
    )
    add_parser.add_argument(
        '-n', '--name',
        required=True,
        help='Variable name (UPPERCASE_WITH_UNDERSCORES)'
    )
    add_parser.add_argument(
        '-v', '--value',
        help='Value (will prompt if not provided)'
    )
    add_parser.add_argument(
        '-e', '--environment',
        default='local',
        choices=['default', 'local', 'dev', 'prod'],
        help='Target environment (default: local)'
    )
    add_parser.add_argument(
        '--confirm',
        action='store_true',
        help='Confirm before adding (for prod)'
    )
    
    # Validate command
    validate_parser = subparsers.add_parser('validate', help='Validate environment')
    validate_parser.add_argument(
        'env_file',
        help='Environment file to validate'
    )
    
    # List command
    list_parser = subparsers.add_parser('list', help='List all credentials')
    list_parser.add_argument(
        '-e', '--environment',
        default='local',
        choices=['default', 'local', 'dev', 'prod'],
        help='Environment to list'
    )
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        sys.exit(1)
    
    # Handle commands
    if args.command == 'add':
        # Validate CLI options (Zod-style)
        valid, result = validate_cli_options(args)
        
        if not valid:
            print_validation_errors('Invalid CLI options:', result)
            sys.exit(1)
        
        validated_options = result
        
        # Get value if not provided
        value = args.value
        if not value:
            if args.type in ['api-key', 'ssh-key', 'token', 'secret']:
                value = getpass.getpass(f"🔒 Enter {args.type} value (hidden): ")
            else:
                value = input(f"Enter {args.type} value: ")
        
        # Validate value
        errors = []
        if args.type == 'url':
            valid, msg = ZodStyle.string_url(value)
            if not valid:
                errors.append({'field': 'value', 'message': msg})
        elif args.type == 'email':
            valid, msg = ZodStyle.string_email(value)
            if not valid:
                errors.append({'field': 'value', 'message': msg})
        elif args.type == 'port':
            valid, msg = ZodStyle.number_int_min_max(value, 1024, 65535)
            if not valid:
                errors.append({'field': 'value', 'message': msg})
        else:
            if args.type in ['api-key', 'token', 'ssh-key', 'secret']:
                valid, msg = ZodStyle.string_min(value, 10)
                if not valid:
                    errors.append({'field': 'value', 'message': msg})
        
        if errors:
            print_validation_errors('Invalid value:', errors)
            sys.exit(1)
        
        # Confirm for production
        if args.environment == 'prod' and not args.confirm:
            print("❌ Production changes require the --confirm flag")
            sys.exit(1)
        
        # Add the credential
        print(f"\n📝 Adding {args.name} to .env.{args.environment}...")
        success = add_credential_with_validation(
            args.name,
            value,
            args.environment,
            args.type
        )
        
        if success:
            print(f"✅ Success! {args.name} added to {args.environment} environment")
            print(f"\n💡 Reload your terminal to use: source .env.{args.environment}")
        else:
            sys.exit(1)
    
    elif args.command == 'validate':
        print(f"🔍 Validating {args.env_file}...")
        # Call the simple validator
        import subprocess
        result = subprocess.run([
            'python3',
            'scripts/env_validator_simple.py',
            args.env_file
        ])
        sys.exit(result.returncode)
    
    elif args.command == 'list':
        print(f"📋 Credentials in {args.environment} environment:")
        import subprocess
        subprocess.run([
            'python3',
            'scripts/manage-env.py',
            '--env', args.environment,
            'list'
        ])


if __name__ == '__main__':
    main()
