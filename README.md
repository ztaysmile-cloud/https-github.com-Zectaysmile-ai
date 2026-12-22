# Zectaysmile AI — NFT Control Center

A responsive Base network monitoring dashboard with a Netlify Function endpoint for signed Alchemy webhooks.

## Deploy
- Connect this repository/branch to Netlify or deploy the branch through your existing Netlify workflow.
- Build command: `npm run build`
- Publish directory: `.`
- Functions directory: `netlify/functions`
- Set Netlify environment variable `ALCHEMY_WEBHOOK_SIGNING_KEY` to the signing key shown in Alchemy. Never commit this secret.\n- Set `ALCHEMY_BASE_RPC_URL` to the full HTTPS Base Mainnet Alchemy RPC URL. Store it as a secret; never put the URL/API key in browser code or Git.

## Alchemy
Create a webhook for Base Mainnet (chain ID 8453), pointing to `https://YOUR-SITE.netlify.app/.netlify/functions/alchemy-webhook`. Verify with a signed test event and confirm HTTP 200.

## Safety
Read-only monitoring only. No private keys, signing, token transfers, or automatic transactions. Any future transaction feature must require explicit owner approval.

## Current limitations
Contract addresses added in the dashboard are stored only in the current browser; they do not automatically configure Alchemy monitoring. Configure tracked addresses/contracts in Alchemy separately. Validate event schemas and retention before production use.
