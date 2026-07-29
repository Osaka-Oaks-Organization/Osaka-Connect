#!/bin/bash

SYMLINK_PATH="/usr/local/bin/envman"

echo "================================================"
echo "Environment Manager Unregistration"
echo "================================================"
echo ""
echo "This will remove the symlink at: $SYMLINK_PATH"
echo ""
echo "This requires administrator privileges."
echo "You will be prompted for your password."
echo ""
read -p "Continue? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Unregistration cancelled."
    exit 1
fi

if [ ! -L "$SYMLINK_PATH" ]; then
    echo "Error: Symlink not found at $SYMLINK_PATH"
    echo "envman may not be registered."
    exit 1
fi

echo ""
echo "Removing symlink (requires sudo)..."

if sudo rm "$SYMLINK_PATH"; then
    echo ""
    echo "✓ Unregistration successful!"
    echo ""
    echo "The 'envman' command is no longer available."
    echo "You can still use: python3 scripts/env_manager.py"
    echo ""
else
    echo ""
    echo "✗ Unregistration failed."
    exit 1
fi
