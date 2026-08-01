-- ============================================
-- LedgerLens Database Cleanup
-- Run BEFORE deploying to production
-- ============================================

-- Purpose: Remove ALL demo and test data
-- Zero users should exist on fresh deployment

-- ============================================
-- 1. BACKUP FIRST (Optional but recommended)
-- ============================================
-- Uncomment to create backup:
-- CREATE TABLE calendar_items_backup AS SELECT * FROM calendar_items;
-- CREATE TABLE plaid_items_backup AS SELECT * FROM plaid_items;

-- ============================================
-- 2. DELETE DEMO DATA
-- ============================================

-- Delete demo calendar items
DELETE FROM calendar_item_reminders 
WHERE calendar_item_id IN (
  SELECT id FROM calendar_items 
  WHERE user_id LIKE '%demo%' 
     OR user_id LIKE '%test%'
     OR user_id = 'demo-user'
);

DELETE FROM calendar_items 
WHERE user_id LIKE '%demo%' 
   OR user_id LIKE '%test%'
   OR user_id = 'demo-user';

-- Delete demo Plaid accounts (cascade will handle plaid_accounts)
DELETE FROM plaid_accounts 
WHERE plaid_item_id IN (
  SELECT id FROM plaid_items 
  WHERE person_id LIKE '%demo%' 
     OR person_id LIKE '%test%'
);

DELETE FROM plaid_items 
WHERE person_id LIKE '%demo%' 
   OR person_id LIKE '%test%';

-- ============================================
-- 3. VERIFY CLEANUP
-- ============================================

-- Show counts (should be 0 on fresh deployment)
SELECT 
  'calendar_items' as table_name, 
  COUNT(*) as count,
  COUNT(DISTINCT user_id) as unique_users
FROM calendar_items

UNION ALL

SELECT 
  'calendar_item_reminders', 
  COUNT(*),
  COUNT(DISTINCT calendar_item_id)
FROM calendar_item_reminders

UNION ALL

SELECT 
  'plaid_items', 
  COUNT(*),
  COUNT(DISTINCT person_id)
FROM plaid_items

UNION ALL

SELECT 
  'plaid_accounts', 
  COUNT(*),
  COUNT(DISTINCT plaid_item_id)
FROM plaid_accounts;

-- ============================================
-- 4. CHECK FOR ANY REMAINING DEMO DATA
-- ============================================

-- Should return 0 rows
SELECT 'ALERT: Demo calendar items found' as warning, user_id, COUNT(*) 
FROM calendar_items 
WHERE user_id LIKE '%demo%' OR user_id LIKE '%test%'
GROUP BY user_id
HAVING COUNT(*) > 0;

SELECT 'ALERT: Demo plaid items found' as warning, person_id, COUNT(*) 
FROM plaid_items 
WHERE person_id LIKE '%demo%' OR person_id LIKE '%test%'
GROUP BY person_id
HAVING COUNT(*) > 0;

-- ============================================
-- 5. EXPECTED STATE AFTER CLEANUP
-- ============================================
-- calendar_items: 0 rows
-- calendar_item_reminders: 0 rows
-- calendar_templates: 3 rows (system templates - OK to keep)
-- calendar_template_items: ~12 rows (template definitions - OK)
-- plaid_items: 0 rows
-- plaid_accounts: 0 rows
-- identity_link: 0+ rows (created on first Okta sign-in)
-- profile: 0+ rows (created on first Okta sign-in)

-- ============================================
-- 6. SYSTEM TEMPLATES (DO NOT DELETE)
-- ============================================
-- These are shared, non-user-specific templates:
-- - College Semester
-- - Job Application  
-- - Monthly Budget Review

-- Verify they exist:
SELECT id, name, description, category, is_system_template 
FROM calendar_templates 
WHERE is_system_template = true;

-- Should show 3 rows

-- ============================================
-- DONE!
-- ============================================
-- After running this:
-- 1. Verify all counts are 0 (except templates)
-- 2. Deploy to production
-- 3. Test with real user sign-in
-- ============================================
