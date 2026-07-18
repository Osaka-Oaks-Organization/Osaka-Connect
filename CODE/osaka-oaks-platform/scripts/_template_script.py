#!/usr/bin/env python3
"""
=============================================================================
script-name-here
=============================================================================
PURPOSE : One-line description of what this script does
OWNER   : @your-github-username
TYPE    : one-time | recurring | manual | automated
RUN     : python scripts/script-name-here.py --dry-run
WRITES  : None (read-only) | table_name (UPDATE/INSERT/DELETE) | filesystem
CREATED : 2026-07-14
EXPIRES : 2026-12-31 | n/a | after-release-v2
=============================================================================

USAGE:
    python scripts/script-name-here.py [OPTIONS]

OPTIONS:
    --dry-run    Show what would happen without making changes
    --verbose    Show detailed output
    --help       Show this help message

EXAMPLES:
    # Dry run (safe)
    python scripts/script-name-here.py --dry-run

    # Actual run
    python scripts/script-name-here.py

DEPENDENCIES:
    - Python 3.11+
    - requests
    - psycopg2

NOTES:
    - This script requires DATABASE_URL environment variable
    - Run during off-peak hours (low traffic)
    - Notify team in #engineering before running in prod

HISTORY:
    2026-07-14  @username  Initial version
    2026-07-20  @username  Added --dry-run flag
"""

import argparse
import os
import sys

# Add usage tracking
from scripts._usage_tracker import track

# Track script usage
track("script-name-here")


def main():
    """Main entry point"""
    parser = argparse.ArgumentParser(
        description="Description of what this script does"
    )
    parser.add_argument(
        '--dry-run',
        action='store_true',
        help='Show what would happen without making changes'
    )
    parser.add_argument(
        '--verbose',
        action='store_true',
        help='Show detailed output'
    )
    
    args = parser.parse_args()
    
    if args.verbose:
        print("Running in verbose mode...")
    
    if args.dry_run:
        print("🔍 DRY RUN MODE - No changes will be made")
    
    # Your script logic here
    print("Hello from template script!")
    
    # Example: Check for required environment variables
    database_url = os.environ.get('DATABASE_URL')
    if not database_url:
        print("❌ Error: DATABASE_URL environment variable not set")
        sys.exit(1)
    
    # Do your work here
    # ...
    
    print("✅ Script completed successfully")


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n⚠️  Interrupted by user")
        sys.exit(130)
    except Exception as e:
        print(f"❌ Error: {e}")
        sys.exit(1)
