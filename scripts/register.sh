#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT_PATH="$SCRIPT_DIR/env_manager.py"
SYMLINK_PATH="/usr/local/bin/envman"

echo "================================================"
echo "Environment Manager Registration"
echo "================================================"
echo ""
echo "This will create a symlink at: $SYMLINK_PATH"
echo "Pointing to: $SCRIPT_PATH"
echo ""
echo "This requires administrator privileges."
echo "You will be prompted for your password."
echo ""
read -p "Continue? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Registration cancelled."
    exit 1
fi

if [ ! -f "$SCRIPT_PATH" ]; then
    echo "Error: env_manager.py not found at $SCRIPT_PATH"
    exit 1
fi

echo ""
echo "Creating symlink (requires sudo)..."

if sudo ln -sf "$SCRIPT_PATH" "$SYMLINK_PATH"; then
    sudo chmod +x "$SYMLINK_PATH"
    echo ""
    echo "✓ Registration successful!"
    echo ""
    echo "You can now use 'envman' from anywhere:"
    echo "  envman list"
    echo "  envman add KEY value"
    echo "  envman search query"
    echo "  envman view KEY"
    echo "  envman edit KEY value"
    echo "  envman delete KEY"
    echo "  envman location"
    echo ""
else
    echo ""
    echo "✗ Registration failed."
    exit 1
fi
