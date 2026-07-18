"""
=============================================================================
_usage_tracker
=============================================================================
PURPOSE : Track when scripts are actually run (runtime telemetry)
OWNER   : @m1876041
TYPE    : library (imported by other scripts)
RUN     : import and call track("script-name")
WRITES  : .script-usage.log (local) or can send to DB/Slack
CREATED : 2026-07-14
EXPIRES : n/a (permanent utility)
=============================================================================
"""
import os
from datetime import datetime
from pathlib import Path


def track(script_name: str, log_file: str = ".script-usage.log"):
    """
    Track script usage - answers "did a human actually run this?"
    
    Usage:
        from scripts._usage_tracker import track
        track("backfill-users")
    
    Args:
        script_name: Name of the script being run
        log_file: Path to log file (relative to project root)
    """
    try:
        # Get project root
        project_root = Path(__file__).parent.parent
        log_path = project_root / log_file
        
        # Get user
        user = os.environ.get('USER', 'unknown')
        
        # Log format: timestamp \t script_name \t user
        timestamp = datetime.now().isoformat()
        log_entry = f"{timestamp}\t{script_name}\t{user}\n"
        
        # Append to log
        with open(log_path, 'a') as f:
            f.write(log_entry)
    
    except Exception:
        # Silent fail - don't break scripts if tracking fails
        pass


def track_with_slack(script_name: str, webhook_url: str = None):
    """
    Track usage and send to Slack webhook (for team visibility)
    
    Usage:
        track_with_slack("migrate-users", os.environ.get('SLACK_WEBHOOK'))
    """
    import requests
    from datetime import datetime
    
    # Always log locally
    track(script_name)
    
    # Send to Slack if webhook provided
    if webhook_url:
        try:
            user = os.environ.get('USER', 'unknown')
            timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            
            payload = {
                "text": f"🔧 Script executed: `{script_name}` by {user} at {timestamp}"
            }
            
            requests.post(webhook_url, json=payload, timeout=5)
        except Exception:
            pass  # Silent fail


def track_to_db(script_name: str, db_connection_string: str = None):
    """
    Track usage to database (for teams - persistent, queryable)
    
    Usage:
        track_to_db("sync-stripe", os.environ.get('DATABASE_URL'))
    
    Creates table if not exists:
        CREATE TABLE IF NOT EXISTS script_usage (
            id SERIAL PRIMARY KEY,
            script_name TEXT NOT NULL,
            run_at TIMESTAMP DEFAULT NOW(),
            run_by TEXT,
            hostname TEXT
        );
    """
    import socket
    
    # Always log locally
    track(script_name)
    
    if not db_connection_string:
        return
    
    try:
        import psycopg2
        
        conn = psycopg2.connect(db_connection_string)
        cur = conn.cursor()
        
        # Create table if not exists
        cur.execute("""
            CREATE TABLE IF NOT EXISTS script_usage (
                id SERIAL PRIMARY KEY,
                script_name TEXT NOT NULL,
                run_at TIMESTAMP DEFAULT NOW(),
                run_by TEXT,
                hostname TEXT
            )
        """)
        
        # Insert usage record
        cur.execute(
            "INSERT INTO script_usage (script_name, run_by, hostname) VALUES (%s, %s, %s)",
            (script_name, os.environ.get('USER'), socket.gethostname())
        )
        
        conn.commit()
        cur.close()
        conn.close()
    
    except Exception:
        pass  # Silent fail


if __name__ == '__main__':
    # Demo
    track("_usage_tracker")
    print("✅ Usage tracked to .script-usage.log")
