#!/bin/bash
"""
Setup 1Password Vaults

Creates the required vaults if they don't exist.
"""

set -e

echo "🔐 1Password Vault Setup"
echo "=" | head -c 80 | tr ' ' '='
echo ""

# Check if signed in
if ! op whoami > /dev/null 2>&1; then
    echo "❌ Not signed in to 1Password"
    echo "💡 Run: eval \$(op signin)"
    exit 1
fi

echo "✓ Signed in to 1Password as: $(op whoami)"
echo ""

# Function to create vault if it doesn't exist
create_vault_if_missing() {
    local vault_name="$1"
    local description="$2"
    
    echo "Checking vault: $vault_name"
    
    # Check if vault exists
    if op vault get "$vault_name" > /dev/null 2>&1; then
        echo "  ✓ Vault already exists: $vault_name"
    else
        echo "  📦 Creating vault: $vault_name"
        if op vault create "$vault_name" --description "$description"; then
            echo "  ✓ Created: $vault_name"
        else
            echo "  ⚠️  Could not create vault: $vault_name"
            echo "     You may need to create it manually in the 1Password app"
        fi
    fi
    echo ""
}

# Create required vaults
echo "Setting up vaults..."
echo ""

create_vault_if_missing "Personal" "Personal credentials and API keys"
create_vault_if_missing "Work" "Work-related credentials and company accounts"
create_vault_if_missing "osakaoaks" "Custom project-specific credentials"

# List all vaults
echo "=" | head -c 80 | tr ' ' '='
echo ""
echo "✅ Vault Setup Complete"
echo ""
echo "Available vaults:"
echo ""
op vault list
echo ""
echo "=" | head -c 80 | tr ' ' '='
echo ""

echo "🎯 Next steps:"
echo "   1. Verify vaults in 1Password app"
echo "   2. Migrate credentials: just op-migrate-osakaoaks-preview"
echo "   3. Or choose another vault"
echo ""
