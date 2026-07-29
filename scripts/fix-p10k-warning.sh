#!/bin/bash
"""
Quick fix for Powerlevel10k instant prompt warning
"""

echo "🔧 Fixing Powerlevel10k instant prompt warning..."
echo ""

# Check if .zshrc exists
if [ ! -f ~/.zshrc ]; then
    echo "❌ ~/.zshrc not found"
    exit 1
fi

# Backup .zshrc
cp ~/.zshrc ~/.zshrc.backup.$(date +%Y%m%d_%H%M%S)
echo "✅ Backed up ~/.zshrc"

# Check if fix already applied
if grep -q "POWERLEVEL9K_INSTANT_PROMPT=quiet" ~/.zshrc; then
    echo "✅ Fix already applied!"
    exit 0
fi

# Find the instant prompt line
if grep -q "p10k-instant-prompt" ~/.zshrc; then
    # Add quiet mode after instant prompt block
    sed -i.bak '/p10k-instant-prompt/,/^fi$/a\
\
# Suppress instant prompt warnings\
typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet
' ~/.zshrc
    
    echo "✅ Added quiet mode to ~/.zshrc"
    echo ""
    echo "📝 Changes made:"
    echo "   Added: typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet"
    echo ""
    echo "🔄 Reload shell to apply:"
    echo "   source ~/.zshrc"
else
    echo "⚠️  Powerlevel10k instant prompt not found in ~/.zshrc"
    echo "   Adding manual fix..."
    
    # Add at the top of file
    echo -e "\n# Suppress instant prompt warnings\ntypeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet\n" | cat - ~/.zshrc > ~/.zshrc.tmp
    mv ~/.zshrc.tmp ~/.zshrc
    
    echo "✅ Added quiet mode to top of ~/.zshrc"
    echo ""
    echo "🔄 Reload shell to apply:"
    echo "   source ~/.zshrc"
fi
