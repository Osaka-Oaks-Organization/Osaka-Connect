#!/usr/bin/env python3
"""
Simple Environment Validator (No Pydantic required)
Fallback validator without external dependencies
"""
import sys
import re
from pathlib import Path
from urllib.parse import urlparse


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


def validate_email(value: str) -> tuple[bool, str]:
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    if re.match(pattern, value):
        return True, ""
    return False, f"Invalid email format"


def validate_url(value: str) -> tuple[bool, str]:
    """Validate URL format"""
    try:
        result = urlparse(value)
        if all([result.scheme, result.netloc]):
            return True, ""
        return False, "Invalid URL format (must include scheme and domain)"
    except:
        return False, "Invalid URL"


def validate_env_type(value: str) -> tuple[bool, str]:
    """Validate environment type"""
    valid = ['local', 'dev', 'staging', 'prod']
    if value.lower() in valid:
        return True, ""
    return False, f"Must be one of: {', '.join(valid)}"


def validate_debug(value: str) -> tuple[bool, str]:
    """Validate debug flag"""
    valid = ['true', 'false', 'True', 'False', '1', '0']
    if value in valid:
        return True, ""
    return False, "Must be true/false/1/0"


def validate_log_level(value: str) -> tuple[bool, str]:
    """Validate log level"""
    valid = ['DEBUG', 'INFO', 'WARNING', 'ERROR', 'CRITICAL']
    if value.upper() in valid:
        return True, ""
    return False, f"Must be one of: {', '.join(valid)}"


def load_env_file(env_file: Path) -> dict:
    """Load environment file into dictionary"""
    env_vars = {}
    
    if not env_file.exists():
        return env_vars
    
    with open(env_file, 'r') as f:
        for line in f:
            line = line.strip()
            
            # Skip comments and empty lines
            if not line or line.startswith('#'):
                continue
            
            # Parse KEY=VALUE
            if '=' in line:
                key, value = line.split('=', 1)
                key = key.strip()
                value = value.strip()
                
                # Remove quotes if present
                if value.startswith('"') and value.endswith('"'):
                    value = value[1:-1]
                elif value.startswith("'") and value.endswith("'"):
                    value = value[1:-1]
                
                if value:  # Only add non-empty values
                    env_vars[key] = value
    
    return env_vars


def validate_environment(env_file: Path) -> tuple[bool, list]:
    """
    Validate environment file using simple validation
    
    Returns:
        (success: bool, errors: list)
    """
    print(f"\n🔍 Validating {env_file.name}...\n")
    
    # Load environment variables
    env_vars = load_env_file(env_file)
    
    if not env_vars:
        print(f"⚠️  No variables found in {env_file.name}")
        return True, []
    
    errors = []
    warnings = []
    
    # Define validation rules
    validations = {
        'APP_ENV': validate_env_type,
        'DEBUG': validate_debug,
        'PORT': validate_port,
        'LOG_LEVEL': validate_log_level,
        'ADMIN_EMAIL': validate_email,
        'SUPPORT_EMAIL': validate_email,
        'FROM_EMAIL': validate_email,
        'API_URL': validate_url,
        'FRONTEND_URL': validate_url,
        'WEBHOOK_URL': validate_url,
        'DATABASE_PORT': validate_port,
        'REDIS_PORT': validate_port,
    }
    
    # Required fields
    required = ['APP_NAME', 'APP_ENV', 'DEBUG']
    
    # Check required fields
    for field in required:
        if field not in env_vars:
            errors.append({
                'field': field,
                'message': 'Required field is missing',
                'type': 'missing_required'
            })
    
    # Validate fields
    for field, value in env_vars.items():
        if field in validations:
            validator = validations[field]
            valid, error_msg = validator(value)
            
            if not valid:
                errors.append({
                    'field': field,
                    'message': error_msg,
                    'type': 'validation_error'
                })
    
    # Print results
    if errors:
        print(f"❌ Validation failed!\n")
        
        for error in errors:
            field = error['field']
            message = error['message']
            print(f"  • {field}: {message}")
        
        print(f"\n💡 Fix these errors and run validation again\n")
        return False, errors
    
    print(f"✅ Validation passed!")
    print(f"\n📊 Summary:")
    print(f"   Variables: {len(env_vars)}")
    print(f"   Required fields: ✓")
    print(f"   Format validation: ✓")
    
    if warnings:
        print(f"\n⚠️  Warnings:")
        for warning in warnings:
            print(f"   • {warning}")
    
    return True, []


def main():
    """Main validation function"""
    import argparse
    
    parser = argparse.ArgumentParser(description="Validate environment files (simple)")
    parser.add_argument('env_file', help="Environment file to validate (.env, .env.local, etc.)")
    
    args = parser.parse_args()
    
    env_path = Path(args.env_file)
    
    if not env_path.exists():
        print(f"❌ File not found: {env_path}")
        sys.exit(1)
    
    success, errors = validate_environment(env_path)
    
    if not success:
        sys.exit(1)
    
    print(f"\n✅ {env_path.name} is valid!\n")


if __name__ == '__main__':
    main()
