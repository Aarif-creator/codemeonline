Cloudflare Workers Setup (codemeonline.in)
============================================

Files to upload to your private GitHub repo (at the root):
  wrangler.jsonc
  src/index.js
  public/index.html

1. Replace the old files in your GitHub repo with these 3 items
   (remove the old `functions/` folder and root `index.html`).
2. Cloudflare will auto-run `npx wrangler deploy` and succeed.
3. Add `codemeonline.in` under your Worker's Settings -> Domains & Routes.
4. Test: https://codemeonline.in/api/verify?code=WADESK-LOCAL-TEST&domain=localhost

To add a new purchase code + domain:
- Edit `LICENSES` in `src/index.js` on GitHub and commit.
