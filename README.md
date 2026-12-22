# Zectaysmile AI — NFT Control Center

Responsive Base Mainnet monitoring dashboard with webhook receivers for Alchemy and Tatum Notifications.

## Netlify deployment
- Build command: `npm run build`
- Publish directory: `.`
- Functions directory: `netlify/functions`
- Deploy the `feature/nft-control-center` branch to a Netlify Preview first.

## Server-side secrets
Configure these in Netlify environment variables. Never commit them or expose them in browser code.
- `ALCHEMY_WEBHOOK_SIGNING_KEY`: Alchemy webhook signing key (only if using Alchemy).
- `ALCHEMY_BASE_RPC_URL`: Alchemy Base Mainnet HTTPS RPC URL (only if using the Alchemy RPC proxy).
- `TATUM_NOTIFICATION_HMAC_SECRET`: the HMAC secret configured for Tatum Notifications.
- `TATUM_API_KEY`: Tatum Mainnet API key, needed only for server-side subscription management (not needed by the webhook receiver itself).

## Tatum Notifications (Base Mainnet)
Webhook receiver:
`https://YOUR-SITE.netlify.app/.netlify/functions/tatum-webhook`

Health check (GET):
`https://YOUR-SITE.netlify.app/.netlify/functions/tatum-webhook`

1. In Tatum Dashboard, open Notifications and create an alert on **Base Mainnet**.
2. For NFT transfers, choose the supported incoming/outgoing NFT notification type for the intended address. For all contract event logs, choose `CONTRACT_ADDRESS_LOG_EVENT` and configure the exact contract address and event signature in Tatum.
3. Set the callback URL to the receiver above.
4. Enable HMAC signing for the same Tatum API key used to create the alert. Save the generated HMAC secret as `TATUM_NOTIFICATION_HMAC_SECRET` in Netlify.
5. Deploy a Preview and send a Tatum test notification. The receiver verifies `x-payload-hash` using HMAC-SHA512/Base64 and stores only verified payloads in Netlify Blobs.
6. Confirm a successful delivery in Tatum Notifications before enabling production alerts.

Tatum Notifications supports Base Mainnet, including NFT transfer and contract-log event types. Active alerts and sent notifications consume Tatum credits; check the account's current plan and usage before enabling multiple subscriptions.

## Alchemy
Create a Base Mainnet webhook pointing to:
`https://YOUR-SITE.netlify.app/.netlify/functions/alchemy-webhook`
Set `ALCHEMY_WEBHOOK_SIGNING_KEY` in Netlify.

## Safety
Monitoring is read-only. No private keys, signing, token transfers, or automated transactions. Subscription creation and production deployment require owner approval. Store provider keys and HMAC secrets only as Netlify secrets.
