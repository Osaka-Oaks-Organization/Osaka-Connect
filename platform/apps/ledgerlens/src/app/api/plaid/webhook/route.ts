import { NextRequest, NextResponse } from 'next/server';
import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';

const configuration = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV as keyof typeof PlaidEnvironments] || PlaidEnvironments.sandbox,
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(configuration);

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    
    console.log('📨 Plaid webhook received:', payload.webhook_type, payload.webhook_code);

    switch (payload.webhook_type) {
      case 'TRANSACTIONS':
        await handleTransactionsWebhook(payload);
        break;
      
      case 'ITEM':
        await handleItemWebhook(payload);
        break;
      
      case 'AUTH':
        await handleAuthWebhook(payload);
        break;
      
      default:
        console.log('⚠️ Unhandled webhook type:', payload.webhook_type);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

async function handleTransactionsWebhook(payload: any) {
  const { webhook_code, item_id, new_transactions } = payload;

  switch (webhook_code) {
    case 'SYNC_UPDATES_AVAILABLE':
      console.log(`🔄 Sync updates available for item ${item_id}`);
      // TODO: Trigger background job to sync transactions
      // await syncTransactions(item_id);
      break;

    case 'DEFAULT_UPDATE':
    case 'INITIAL_UPDATE':
    case 'HISTORICAL_UPDATE':
      console.log(`✅ ${webhook_code}: ${new_transactions} new transactions for item ${item_id}`);
      // TODO: Fetch and store new transactions
      // await fetchAndStoreTransactions(item_id);
      break;

    case 'TRANSACTIONS_REMOVED':
      console.log(`🗑️ Transactions removed for item ${item_id}`);
      // TODO: Mark transactions as removed
      break;

    default:
      console.log(`⚠️ Unhandled transactions webhook: ${webhook_code}`);
  }
}

async function handleItemWebhook(payload: any) {
  const { webhook_code, item_id, error } = payload;

  switch (webhook_code) {
    case 'ERROR':
      console.error(`❌ Item error for ${item_id}:`, error);
      // TODO: Mark item as error state, notify user
      // await db.query(`UPDATE plaid_items SET status = 'error', error = $1 WHERE item_id = $2`, [error, item_id]);
      break;

    case 'PENDING_EXPIRATION':
      console.warn(`⏰ Item ${item_id} credentials expiring soon`);
      // TODO: Notify user to re-authenticate
      break;

    case 'USER_PERMISSION_REVOKED':
      console.warn(`🚫 User revoked access for item ${item_id}`);
      // TODO: Mark item as revoked
      break;

    case 'WEBHOOK_UPDATE_ACKNOWLEDGED':
      console.log(`✅ Webhook update acknowledged for item ${item_id}`);
      break;

    default:
      console.log(`⚠️ Unhandled item webhook: ${webhook_code}`);
  }
}

async function handleAuthWebhook(payload: any) {
  const { webhook_code, item_id } = payload;
  
  console.log(`🔐 Auth webhook ${webhook_code} for item ${item_id}`);
  // Handle auth-specific webhooks if needed
}
