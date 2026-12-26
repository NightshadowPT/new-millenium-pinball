---
name: deploy
description: Build, stage, commit, push changes to GitHub and deploy to Cloudflare Pages (new-millenium-pinball)
---

# Deploy

Build, stage, commit, and push local changes to `origin main` on GitHub, then deploy `dist/` directly to the `new-millenium-pinball` Cloudflare Pages project.

## Steps

1. Run `npm test && npm run build`.
2. Commit and push to `origin main`.
3. Deploy `dist/` to Cloudflare Pages:
   ```bash
   CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-b2dac0f91f954807341a20e2ef4318fa}" npx --yes wrangler pages deploy dist --project-name=new-millenium-pinball
   ```
