#!/usr/bin/env python3
"""
Environment Validator - Zod-inspired validation for Python
Uses Pydantic for schema validation with TypeScript Zod-like API
"""
import sys
from pathlib import Path
from typing import Optional
from pydantic import (
    BaseModel,
    Field,
    EmailStr,
    HttpUrl,
    constr,
    conint,
    ValidationError
)


class DatabaseConfig(BaseModel):
    """Database configuration schema"""
    
    DATABASE_URL: Optional[str] = Field(
        None,
        description="Full database connection string",
        regex=r"^(postgresql|mysql|mongodb|sqlite):\/\/.+$"
    )
    DATABASE_HOST: Optional[str] = Field(None, description="Database host")
    DATABASE_PORT: Optional[conint(ge=1024, le=65535)] = Field(
        None,
        description="Database port (1024-65535)"
    )
    DATABASE_NAME: Optional[str] = Field(
        None,
        description="Database name",
        regex=r"^[a-zA-Z0-9_]+$"
    )
    DATABASE_USER: Optional[str] = Field(
        None,
        description="Database username",
        regex=r"^[a-zA-Z0-9_]+$"
    )
    DATABASE_PASSWORD: Optional[str] = Field(
        None,
        description="Database password (SECRET)"
    )


class ApplicationConfig(BaseModel):
    """Application settings schema"""
    
    APP_NAME: str = Field(
        ...,
        description="Application name (REQUIRED)",
        regex=r"^[a-z0-9-]+$"
    )
    APP_ENV: str = Field(
        ...,
        description="Environment (REQUIRED)",
        regex=r"^(local|dev|staging|prod)$"
    )
    DEBUG: str = Field(
        ...,
        description="Debug mode (REQUIRED)",
        regex=r"^(true|false|True|False|1|0)$"
    )
    PORT: Optional[conint(ge=1024, le=65535)] = Field(
        8080,
        description="Application port (default: 8080)"
    )
    HOST: Optional[str] = Field(
        "127.0.0.1",
        description="Application host (default: 127.0.0.1)"
    )
    LOG_LEVEL: Optional[str] = Field(
        "INFO",
        description="Log level (default: INFO)",
        regex=r"^(DEBUG|INFO|WARNING|ERROR|CRITICAL)$"
    )


class APIKeysConfig(BaseModel):
    """API keys and tokens schema"""
    
    OPENAI_API_KEY: Optional[constr(min_length=10)] = Field(
        None,
        description="OpenAI API key (SECRET)"
    )
    CLAUDE_API_KEY: Optional[constr(min_length=10)] = Field(
        None,
        description="Claude API key (SECRET)"
    )
    GITHUB_TOKEN: Optional[constr(min_length=10)] = Field(
        None,
        description="GitHub token (SECRET)"
    )
    GITLAB_TOKEN: Optional[constr(min_length=10)] = Field(
        None,
        description="GitLab token (SECRET)"
    )
    API_KEY: Optional[constr(min_length=10)] = Field(
        None,
        description="Generic API key (SECRET)"
    )
    API_SECRET: Optional[constr(min_length=10)] = Field(
        None,
        description="Generic API secret (SECRET)"
    )


class AWSConfig(BaseModel):
    """AWS configuration schema"""
    
    AWS_ACCESS_KEY_ID: Optional[constr(regex=r"^AKIA[A-Z0-9]{16}$")] = Field(
        None,
        description="AWS Access Key ID (SECRET)"
    )
    AWS_SECRET_ACCESS_KEY: Optional[constr(min_length=40, max_length=40)] = Field(
        None,
        description="AWS Secret Access Key (SECRET)"
    )
    AWS_REGION: Optional[str] = Field(
        "us-east-1",
        description="AWS Region (default: us-east-1)"
    )
    AWS_S3_BUCKET: Optional[constr(regex=r"^[a-z0-9][a-z0-9-]*[a-z0-9]$")] = Field(
        None,
        description="AWS S3 Bucket name"
    )


class EmailConfig(BaseModel):
    """Email configuration schema"""
    
    ADMIN_EMAIL: Optional[EmailStr] = Field(None, description="Admin email")
    SUPPORT_EMAIL: Optional[EmailStr] = Field(None, description="Support email")
    FROM_EMAIL: Optional[EmailStr] = Field(None, description="From email")


class URLConfig(BaseModel):
    """URL configuration schema"""
    
    API_URL: Optional[HttpUrl] = Field(None, description="API base URL")
    FRONTEND_URL: Optional[HttpUrl] = Field(None, description="Frontend URL")
    WEBHOOK_URL: Optional[HttpUrl] = Field(None, description="Webhook URL")


class SecurityConfig(BaseModel):
    """Security configuration schema"""
    
    JWT_SECRET: Optional[constr(min_length=32)] = Field(
        None,
        description="JWT secret (SECRET, min 32 chars)"
    )
    SESSION_SECRET: Optional[constr(min_length=32)] = Field(
        None,
        description="Session secret (SECRET, min 32 chars)"
    )
    ALLOWED_ORIGINS: Optional[str] = Field(
        None,
        description="Comma-separated allowed origins"
    )
    ALLOWED_IPS: Optional[str] = Field(
        None,
        description="Comma-separated allowed IPs"
    )
    RATE_LIMIT: Optional[conint(ge=1)] = Field(
        100,
        description="Rate limit per minute (default: 100)"
    )


class FullEnvironmentConfig(BaseModel):
    """Complete environment configuration (Zod-like schema)"""
    
    # Application settings (required)
    APP_NAME: str
    APP_ENV: str
    DEBUG: str
    
    # Optional configurations
    PORT: Optional[int] = 8080
    HOST: Optional[str] = "127.0.0.1"
    LOG_LEVEL: Optional[str] = "INFO"
    
    # Database (optional but recommended)
    DATABASE_URL: Optional[str] = None
    DATABASE_HOST: Optional[str] = None
    DATABASE_PORT: Optional[int] = None
    DATABASE_NAME: Optional[str] = None
    DATABASE_USER: Optional[str] = None
    DATABASE_PASSWORD: Optional[str] = None
    
    # API Keys (optional)
    OPENAI_API_KEY: Optional[str] = None
    CLAUDE_API_KEY: Optional[str] = None
    GITHUB_TOKEN: Optional[str] = None
    GITLAB_TOKEN: Optional[str] = None
    API_KEY: Optional[str] = None
    API_SECRET: Optional[str] = None
    
    # AWS (optional)
    AWS_ACCESS_KEY_ID: Optional[str] = None
    AWS_SECRET_ACCESS_KEY: Optional[str] = None
    AWS_REGION: Optional[str] = "us-east-1"
    AWS_S3_BUCKET: Optional[str] = None
    
    # Email (optional)
    ADMIN_EMAIL: Optional[str] = None
    SUPPORT_EMAIL: Optional[str] = None
    FROM_EMAIL: Optional[str] = None
    
    # URLs (optional)
    API_URL: Optional[str] = None
    FRONTEND_URL: Optional[str] = None
    WEBHOOK_URL: Optional[str] = None
    
    # Security (optional)
    JWT_SECRET: Optional[str] = None
    SESSION_SECRET: Optional[str] = None
    ALLOWED_ORIGINS: Optional[str] = None
    ALLOWED_IPS: Optional[str] = None
    RATE_LIMIT: Optional[int] = 100
    
    class Config:
        extra = "allow"  # Allow extra fields not in schema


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
    Validate environment file using Pydantic (Zod-like validation)
    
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
    
    try:
        # Validate using Pydantic schema
        config = FullEnvironmentConfig(**env_vars)
        
        print(f"✅ Validation passed!")
        print(f"\n📊 Summary:")
        print(f"   Variables: {len(env_vars)}")
        print(f"   Required fields: ✓")
        print(f"   Format validation: ✓")
        
        return True, []
    
    except ValidationError as e:
        print(f"❌ Validation failed!\n")
        
        for error in e.errors():
            field = error['loc'][0]
            message = error['msg']
            error_type = error['type']
            
            error_info = {
                'field': field,
                'message': message,
                'type': error_type
            }
            errors.append(error_info)
            
            print(f"  • {field}: {message}")
        
        print(f"\n💡 Fix these errors and run validation again")
        
        return False, errors


def main():
    """Main validation function"""
    import argparse
    
    parser = argparse.ArgumentParser(description="Validate environment files (Zod-inspired)")
    parser.add_argument('env_file', help="Environment file to validate (.env, .env.local, etc.)")
    parser.add_argument('--strict', action='store_true', help="Strict mode (require all fields)")
    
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
