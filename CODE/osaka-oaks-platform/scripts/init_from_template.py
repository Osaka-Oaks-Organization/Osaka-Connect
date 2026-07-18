#!/usr/bin/env python3
"""
Initialize .env.local from .env.template
Extracts variable names and creates proper structure
"""
from pathlib import Path


def extract_variables_from_template(template_path):
    """Extract variable names from template (ignore comments)"""
    variables = []
    
    with open(template_path, 'r') as f:
        for line in f:
            line = line.strip()
            
            # Skip comments and empty lines
            if not line or line.startswith('#') or line.startswith('='):
                continue
            
            # Look for variable assignments (VAR_NAME=)
            if '=' in line and not line.startswith('export'):
                var_name = line.split('=')[0].strip()
                
                # Validate it's a proper variable name
                if var_name and var_name.replace('_', '').isalnum() and var_name[0].isalpha():
                    variables.append(var_name)
    
    return sorted(set(variables))


def create_env_file_with_structure(output_path, variables):
    """Create .env file with proper structure"""
    
    with open(output_path, 'w') as f:
        f.write("# Local Environment Configuration\n")
        f.write("# Generated from .env.template\n")
        f.write("# Fill in your actual values below\n")
        f.write("#\n")
        f.write("# Usage:\n")
        f.write("#   just cred-add api-key VARIABLE_NAME \"your-value\" local\n")
        f.write("#   OR edit this file directly\n")
        f.write("#\n")
        f.write("# Tip: See .env.template for descriptions and examples\n")
        f.write("#\n\n")
        
        # Group variables by prefix
        groups = {}
        for var in variables:
            # Get prefix (first part before _)
            prefix = var.split('_')[0] if '_' in var else 'OTHER'
            if prefix not in groups:
                groups[prefix] = []
            groups[prefix].append(var)
        
        # Write grouped variables
        for prefix in sorted(groups.keys()):
            f.write(f"# {prefix} Configuration\n")
            for var in sorted(groups[prefix]):
                f.write(f"{var}=\n")
            f.write("\n")


def main():
    code_dir = Path(__file__).parent.parent
    template_path = code_dir / '.env.template'
    output_path = code_dir / '.env.local'
    
    if not template_path.exists():
        print(f"❌ Template not found: {template_path}")
        return
    
    print(f"📋 Extracting variables from {template_path.name}...")
    variables = extract_variables_from_template(template_path)
    
    print(f"✓ Found {len(variables)} unique variables")
    
    # Backup existing if it exists
    if output_path.exists():
        backup_path = code_dir / '.env.local.backup'
        output_path.rename(backup_path)
        print(f"💾 Backed up existing file to {backup_path.name}")
    
    print(f"📝 Creating {output_path.name} with structure...")
    create_env_file_with_structure(output_path, variables)
    
    print(f"\n✅ Created {output_path.name}")
    print(f"\n📖 Next steps:")
    print(f"   1. View template: cat .env.template | less")
    print(f"   2. Add credentials: just cred-add api-key CLAUDE_API_KEY \"your-key\" local")
    print(f"   3. OR edit directly: nano .env.local")
    print(f"   4. Validate: just validate .env.local")
    print(f"   5. Load: set -a; source .env.local; set +a")
    print()


if __name__ == '__main__':
    main()
