#!/usr/bin/env python3
"""
Documentation Creator - Create standardized docs in docs/ folder

Usage:
    python3 scripts/create-doc.py guide "API Integration Guide"
    python3 scripts/create-doc.py reference "Command Reference"
    python3 scripts/create-doc.py howto "How to Deploy"
"""

import sys
import argparse
from pathlib import Path
from datetime import datetime

class DocCreator:
    """Create documentation files with templates"""
    
    def __init__(self):
        self.docs_path = Path(__file__).parent.parent / 'docs'
        self.docs_path.mkdir(exist_ok=True)
    
    def create_guide(self, title: str, filename: str = None):
        """Create a guide document"""
        if not filename:
            filename = title.replace(' ', '_').upper() + '.md'
        
        filepath = self.docs_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# {title}

A comprehensive guide for [topic].

---

## 🎯 Overview

Brief description of what this guide covers.

**Who this is for:**
- [Audience 1]
- [Audience 2]

**What you'll learn:**
- [Learning objective 1]
- [Learning objective 2]
- [Learning objective 3]

---

## 📋 Prerequisites

Before starting, you should have:
- [ ] Prerequisite 1
- [ ] Prerequisite 2
- [ ] Prerequisite 3

---

## 🚀 Quick Start

**Fastest way to get started:**

```bash
# Quick command
command here
```

**Expected output:**
```
output here
```

---

## 📖 Step-by-Step Guide

### Step 1: [First Step]

**What:** Brief description

**How:**
```bash
# Commands
command1
command2
```

**Why:** Explanation

---

### Step 2: [Second Step]

**What:** Brief description

**How:**
```bash
# Commands
command here
```

**Why:** Explanation

---

### Step 3: [Third Step]

**What:** Brief description

**How:**
```bash
# Commands
command here
```

**Why:** Explanation

---

## 💡 Examples

### Example 1: [Use Case]

**Scenario:** Description

**Solution:**
```bash
# Commands
command here
```

**Result:**
```
output here
```

---

### Example 2: [Another Use Case]

**Scenario:** Description

**Solution:**
```bash
# Commands
command here
```

---

## 🔧 Configuration

### Required Settings

```yaml
# Configuration
setting1: value1
setting2: value2
```

### Optional Settings

```yaml
# Optional
option1: value1
option2: value2
```

---

## 🛠️ Troubleshooting

### Issue 1: [Problem]

**Symptoms:**
- Symptom 1
- Symptom 2

**Solution:**
```bash
# Fix
command here
```

---

### Issue 2: [Another Problem]

**Symptoms:**
- Symptom description

**Solution:**
```bash
# Fix
command here
```

---

## 📚 Reference

### Key Concepts

**Concept 1:** Explanation

**Concept 2:** Explanation

### Related Documentation

- [`OTHER_GUIDE.md`](OTHER_GUIDE.md) - Related guide
- [`REFERENCE.md`](REFERENCE.md) - Additional reference

### External Resources

- [Link 1](https://example.com) - Description
- [Link 2](https://example.com) - Description

---

## 🎯 Best Practices

1. **Practice 1:** Description
2. **Practice 2:** Description
3. **Practice 3:** Description

---

## 📊 Summary

**Key takeaways:**
- Takeaway 1
- Takeaway 2
- Takeaway 3

**Next steps:**
- [ ] Action 1
- [ ] Action 2
- [ ] Action 3

---

**Last updated:** {datetime.now().strftime('%Y-%m-%d')}
"""
        
        filepath.write_text(content)
        print(f"✅ Created: {filepath}")
        print(f"📝 Open with: code {filepath}")
        return True
    
    def create_reference(self, title: str, filename: str = None):
        """Create a reference document"""
        if not filename:
            filename = title.replace(' ', '_').upper() + '.md'
        
        filepath = self.docs_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# {title}

Quick reference for [topic].

---

## 📋 Command Reference

### Category 1

| Command | Description | Example |
|---------|-------------|---------|
| `command1` | Does X | `command1 arg` |
| `command2` | Does Y | `command2 arg` |
| `command3` | Does Z | `command3 arg` |

---

### Category 2

| Command | Description | Example |
|---------|-------------|---------|
| `command4` | Does A | `command4 arg` |
| `command5` | Does B | `command5 arg` |

---

## 🎯 Common Tasks

### Task 1: [Task Name]

```bash
# Quick command
command here
```

### Task 2: [Task Name]

```bash
# Quick command
command here
```

### Task 3: [Task Name]

```bash
# Quick command
command here
```

---

## 🔧 Configuration Options

### Option 1: `setting_name`

- **Type:** `string`
- **Default:** `"default_value"`
- **Description:** What it does
- **Example:** `setting_name: "value"`

---

### Option 2: `another_setting`

- **Type:** `boolean`
- **Default:** `true`
- **Description:** What it does
- **Example:** `another_setting: false`

---

## 💡 Examples

### Example 1: [Use Case]

```bash
# Command
command here
```

**Output:**
```
expected output
```

---

### Example 2: [Another Use Case]

```bash
# Command
command here
```

---

## 📊 Quick Reference Table

| Feature | Command | Notes |
|---------|---------|-------|
| Feature 1 | `cmd1` | Note 1 |
| Feature 2 | `cmd2` | Note 2 |
| Feature 3 | `cmd3` | Note 3 |

---

## 🔗 Related Documentation

- [`GUIDE.md`](GUIDE.md) - Detailed guide
- [`HOWTO.md`](HOWTO.md) - How-to instructions

---

**Last updated:** {datetime.now().strftime('%Y-%m-%d')}
"""
        
        filepath.write_text(content)
        print(f"✅ Created: {filepath}")
        print(f"📝 Open with: code {filepath}")
        return True
    
    def create_howto(self, title: str, filename: str = None):
        """Create a how-to document"""
        if not filename:
            filename = title.replace(' ', '_').upper() + '.md'
        
        filepath = self.docs_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# How to {title}

Step-by-step instructions for [task].

---

## 🎯 Goal

By the end of this guide, you will be able to [outcome].

**Time required:** ~X minutes

---

## 📋 Prerequisites

- [ ] Prerequisite 1
- [ ] Prerequisite 2
- [ ] Tools/access needed

---

## 🚀 Instructions

### Step 1: [First Action]

```bash
# Command
command here
```

**Expected result:**
```
output here
```

✅ **Verification:** How to confirm this step worked

---

### Step 2: [Second Action]

```bash
# Command
command here
```

**Expected result:**
```
output here
```

✅ **Verification:** How to confirm this step worked

---

### Step 3: [Third Action]

```bash
# Command
command here
```

**Expected result:**
```
output here
```

✅ **Verification:** How to confirm this step worked

---

## ✅ Verification

**How to verify everything worked:**

```bash
# Verification command
command here
```

**Expected output:**
```
success output
```

---

## 🛠️ Troubleshooting

### Problem: [Common Issue]

**Solution:**
```bash
# Fix
command here
```

---

### Problem: [Another Issue]

**Solution:**
```bash
# Fix
command here
```

---

## 💡 Tips

- **Tip 1:** Description
- **Tip 2:** Description
- **Tip 3:** Description

---

## 🔗 Related

- [`RELATED_GUIDE.md`](RELATED_GUIDE.md) - Related guide
- [`REFERENCE.md`](REFERENCE.md) - Reference

---

**Last updated:** {datetime.now().strftime('%Y-%m-%d')}
"""
        
        filepath.write_text(content)
        print(f"✅ Created: {filepath}")
        print(f"📝 Open with: code {filepath}")
        return True
    
    def create_readme(self, title: str, filename: str = "README.md"):
        """Create a README document"""
        filepath = self.docs_path / filename
        
        if filepath.exists():
            print(f"❌ File already exists: {filepath}")
            return False
        
        content = f"""# {title}

Brief description of what this is.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Getting Started](#getting-started)
- [Features](#features)
- [Documentation](#documentation)
- [Contributing](#contributing)

---

## 🎯 Overview

**What this is:**
Brief description of the project/module/component.

**Key features:**
- Feature 1
- Feature 2
- Feature 3

---

## 🚀 Getting Started

### Prerequisites

- Requirement 1
- Requirement 2
- Requirement 3

### Installation

```bash
# Installation steps
step1
step2
```

### Quick Start

```bash
# Quick usage example
command here
```

---

## ✨ Features

### Feature 1: [Name]

Description of feature 1.

### Feature 2: [Name]

Description of feature 2.

### Feature 3: [Name]

Description of feature 3.

---

## 📖 Documentation

- [`GUIDE.md`](GUIDE.md) - Complete guide
- [`REFERENCE.md`](REFERENCE.md) - API reference
- [`EXAMPLES.md`](EXAMPLES.md) - Usage examples

---

## 🤝 Contributing

Contributions welcome! See contributing guidelines.

---

## 📄 License

License information here.

---

**Last updated:** {datetime.now().strftime('%Y-%m-%d')}
"""
        
        filepath.write_text(content)
        print(f"✅ Created: {filepath}")
        print(f"📝 Open with: code {filepath}")
        return True
    
    def list_templates(self):
        """List available templates"""
        print("\n📋 Available Templates:\n")
        print("  • guide      - Comprehensive guide document")
        print("  • reference  - Quick reference / command list")
        print("  • howto      - Step-by-step how-to instructions")
        print("  • readme     - README overview document")
        print()
    
    def list_docs(self):
        """List existing docs"""
        docs = sorted(self.docs_path.glob('*.md'))
        
        if not docs:
            print("\n📂 No documents yet in docs/\n")
            return
        
        print(f"\n📂 Existing Documents ({len(docs)}):\n")
        for doc in docs:
            size = doc.stat().st_size
            size_str = f"{size/1024:.1f}KB" if size > 1024 else f"{size}B"
            print(f"  • {doc.name} ({size_str})")
        print()

def main():
    parser = argparse.ArgumentParser(
        description='Create documentation files in docs/ folder',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # List available templates
  %(prog)s list
  
  # List existing docs
  %(prog)s ls
  
  # Create a guide
  %(prog)s guide "API Integration Guide"
  
  # Create a reference
  %(prog)s reference "Command Reference"
  
  # Create a how-to
  %(prog)s howto "Deploy to Production"
  
  # Create README
  %(prog)s readme "Project Name"
  
  # Specify custom filename
  %(prog)s guide "My Guide" --filename CUSTOM_NAME.md
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Command to run')
    
    # List templates
    list_parser = subparsers.add_parser('list', help='List available templates')
    
    # List docs
    ls_parser = subparsers.add_parser('ls', help='List existing documents')
    
    # Create guide
    guide_parser = subparsers.add_parser('guide', help='Create guide document')
    guide_parser.add_argument('title', help='Document title')
    guide_parser.add_argument('--filename', help='Custom filename')
    
    # Create reference
    ref_parser = subparsers.add_parser('reference', help='Create reference document')
    ref_parser.add_argument('title', help='Document title')
    ref_parser.add_argument('--filename', help='Custom filename')
    
    # Create howto
    howto_parser = subparsers.add_parser('howto', help='Create how-to document')
    howto_parser.add_argument('title', help='Task description')
    howto_parser.add_argument('--filename', help='Custom filename')
    
    # Create readme
    readme_parser = subparsers.add_parser('readme', help='Create README document')
    readme_parser.add_argument('title', help='Project title')
    readme_parser.add_argument('--filename', default='README.md', help='Filename (default: README.md)')
    
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    creator = DocCreator()
    
    if args.command == 'list':
        creator.list_templates()
    elif args.command == 'ls':
        creator.list_docs()
    elif args.command == 'guide':
        creator.create_guide(args.title, args.filename)
    elif args.command == 'reference':
        creator.create_reference(args.title, args.filename)
    elif args.command == 'howto':
        creator.create_howto(args.title, args.filename)
    elif args.command == 'readme':
        creator.create_readme(args.title, args.filename)

if __name__ == '__main__':
    main()
