import { Router } from 'express';
import { plaidClient } from '../lib/plaid-client';
import { encryptToken, decryptToken } from '../lib/encryption';
import { db } from '../db';
import { 
  Products,
  CountryCode,
  LinkTokenCreateRequest,
  ItemPublicTokenExchangeRequest,
} from 'plaid';

const router = Router();

// Middleware to check user authentication
function requireAuth(req: any, res: any, next: any) {
  const userId = req.headers['x-user-id'];
  if (!userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.userId = userId;
  next();
}

// POST /api/plaid/link-token - Create a Link token
router.post('/link-token', requireAuth, async (req, res) => {
  try {
    const products = (process.env.PLAID_PRODUCTS || 'auth,transactions,identity')
      .split(',')
      .map(p => p.trim() as Products);
    
    const countryCodes = (process.env.PLAID_COUNTRY_CODES || 'US')
      .split(',')
      .map(c => c.trim() as CountryCode);

    const request: LinkTokenCreateRequest = {
      user: {
        client_user_id: req.userId,
      },
      client_name: 'LedgerLens',
      products,
      country_codes: countryCodes,
      language: 'en',
    };

    // Add optional parameters if configured
    if (process.env.PLAID_WEBHOOK_URL) {
      request.webhook = process.env.PLAID_WEBHOOK_URL;
    }

    if (process.env.PLAID_REDIRECT_URI) {
      request.redirect_uri = process.env.PLAID_REDIRECT_URI;
    }

    const response = await plaidClient.linkTokenCreate(request);
    
    res.json({ 
      link_token: response.data.link_token,
      expiration: response.data.expiration,
    });
  } catch (error: any) {
    console.error('Link token creation error:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to create link token',
      details: error.response?.data?.error_message || error.message,
    });
  }
});

// POST /api/plaid/exchange - Exchange public token for access token
router.post('/exchange', requireAuth, async (req, res) => {
  try {
    const { public_token } = req.body;

    if (!public_token) {
      return res.status(400).json({ error: 'public_token is required' });
    }

    // Exchange public token for access token
    const exchangeRequest: ItemPublicTokenExchangeRequest = { public_token };
    const exchangeResponse = await plaidClient.itemPublicTokenExchange(exchangeRequest);
    
    const { access_token, item_id } = exchangeResponse.data;

    // Get institution info
    const itemResponse = await plaidClient.itemGet({ access_token });
    const institution_id = itemResponse.data.item.institution_id;

    // Get institution details
    let institution_name = 'Unknown';
    if (institution_id) {
      try {
        const instResponse = await plaidClient.institutionsGetById({
          institution_id,
          country_codes: ['US'] as CountryCode[],
        });
        institution_name = instResponse.data.institution.name;
      } catch (err) {
        console.error('Failed to fetch institution name:', err);
      }
    }

    // Get accounts
    const accountsResponse = await plaidClient.accountsGet({ access_token });
    const accounts = accountsResponse.data.accounts;

    // Encrypt and store access token
    const encryptedToken = encryptToken(access_token);

    // Store in database
    const result = await db.query(`
      INSERT INTO plaid_items (
        person_id,
        item_id,
        access_token_encrypted,
        institution_id,
        institution_name,
        accounts,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (item_id) 
      DO UPDATE SET
        access_token_encrypted = EXCLUDED.access_token_encrypted,
        institution_name = EXCLUDED.institution_name,
        accounts = EXCLUDED.accounts,
        status = EXCLUDED.status,
        updated_at = NOW()
      RETURNING id
    `, [
      req.userId,
      item_id,
      encryptedToken,
      institution_id,
      institution_name,
      JSON.stringify(accounts),
      'active',
    ]);

    // Store individual accounts
    for (const account of accounts) {
      await db.query(`
        INSERT INTO plaid_accounts (
          plaid_item_id,
          account_id,
          name,
          official_name,
          type,
          subtype,
          mask,
          current_balance,
          available_balance,
          iso_currency_code
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (account_id)
        DO UPDATE SET
          name = EXCLUDED.name,
          current_balance = EXCLUDED.current_balance,
          available_balance = EXCLUDED.available_balance,
          updated_at = NOW()
      `, [
        result.rows[0].id,
        account.account_id,
        account.name,
        account.official_name,
        account.type,
        account.subtype,
        account.mask,
        account.balances.current,
        account.balances.available,
        account.balances.iso_currency_code,
      ]);
    }

    res.json({
      success: true,
      item_id,
      institution_name,
      accounts: accounts.map(a => ({
        id: a.account_id,
        name: a.name,
        type: a.type,
        subtype: a.subtype,
        mask: a.mask,
        balance: a.balances.current,
      })),
    });
  } catch (error: any) {
    console.error('Token exchange error:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to exchange token',
      details: error.response?.data?.error_message || error.message,
    });
  }
});

// GET /api/plaid/accounts - Get all linked accounts for user
router.get('/accounts', requireAuth, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        pi.id,
        pi.item_id,
        pi.institution_id,
        pi.institution_name,
        pi.accounts,
        pi.status,
        pi.created_at,
        pi.updated_at
      FROM plaid_items pi
      WHERE pi.person_id = $1
      ORDER BY pi.created_at DESC
    `, [req.userId]);

    res.json({ items: result.rows });
  } catch (error: any) {
    console.error('Accounts fetch error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch accounts',
      details: error.message,
    });
  }
});

// GET /api/plaid/balances - Get current balances
router.get('/balances', requireAuth, async (req, res) => {
  try {
    const itemsResult = await db.query(`
      SELECT id, item_id, access_token_encrypted, status
      FROM plaid_items
      WHERE person_id = $1 AND status = 'active'
    `, [req.userId]);

    const balances = [];

    for (const item of itemsResult.rows) {
      try {
        const accessToken = decryptToken(item.access_token_encrypted);
        const response = await plaidClient.accountsBalanceGet({ access_token: accessToken });
        
        balances.push({
          item_id: item.item_id,
          accounts: response.data.accounts,
        });
      } catch (error: any) {
        console.error(`Failed to fetch balances for item ${item.item_id}:`, error.message);
        
        // If item needs reauth, update status
        if (error.response?.data?.error_code === 'ITEM_LOGIN_REQUIRED') {
          await db.query(`
            UPDATE plaid_items SET status = 'needs_reauth' WHERE id = $1
          `, [item.id]);
        }
      }
    }

    res.json({ balances });
  } catch (error: any) {
    console.error('Balances fetch error:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch balances',
      details: error.message,
    });
  }
});

// POST /api/plaid/webhook - Handle Plaid webhooks
router.post('/webhook', async (req, res) => {
  try {
    const { webhook_type, webhook_code, item_id, error } = req.body;

    console.log('Webhook received:', { webhook_type, webhook_code, item_id });

    // Log webhook
    await db.query(`
      INSERT INTO plaid_webhook_logs (webhook_type, webhook_code, item_id, payload)
      VALUES ($1, $2, $3, $4)
    `, [webhook_type, webhook_code, item_id, JSON.stringify(req.body)]);

    // Handle different webhook types
    switch (webhook_type) {
      case 'TRANSACTIONS':
        if (webhook_code === 'SYNC_UPDATES_AVAILABLE') {
          console.log(`Transaction sync needed for item: ${item_id}`);
          // TODO: Trigger transaction sync job
        }
        break;

      case 'ITEM':
        if (webhook_code === 'ERROR' || webhook_code === 'PENDING_EXPIRATION') {
          await db.query(`
            UPDATE plaid_items SET status = 'needs_reauth' WHERE item_id = $1
          `, [item_id]);
          console.log(`Item ${item_id} marked for re-authentication`);
        } else if (webhook_code === 'USER_PERMISSION_REVOKED') {
          await db.query(`
            UPDATE plaid_items SET status = 'revoked' WHERE item_id = $1
          `, [item_id]);
          console.log(`Item ${item_id} access revoked`);
        }
        break;

      case 'ASSETS':
        // Handle asset report webhooks
        console.log('Asset webhook received:', webhook_code);
        break;

      default:
        console.log(`Unhandled webhook type: ${webhook_type}`);
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error('Webhook processing error:', error.message);
    // Still return 200 to prevent Plaid retries for logging errors
    res.json({ received: true, error: error.message });
  }
});

// DELETE /api/plaid/item/:itemId - Remove a linked item
router.delete('/item/:itemId', requireAuth, async (req, res) => {
  try {
    const { itemId } = req.params;

    // Verify ownership
    const result = await db.query(`
      SELECT id, access_token_encrypted
      FROM plaid_items
      WHERE item_id = $1 AND person_id = $2
    `, [itemId, req.userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const accessToken = decryptToken(result.rows[0].access_token_encrypted);

    // Remove item from Plaid
    try {
      await plaidClient.itemRemove({ access_token: accessToken });
    } catch (error) {
      console.error('Failed to remove item from Plaid:', error);
      // Continue with local deletion even if Plaid removal fails
    }

    // Delete from database (cascades to accounts and transactions)
    await db.query(`
      DELETE FROM plaid_items WHERE item_id = $1
    `, [itemId]);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Item deletion error:', error.message);
    res.status(500).json({ 
      error: 'Failed to delete item',
      details: error.message,
    });
  }
});

export default router;
