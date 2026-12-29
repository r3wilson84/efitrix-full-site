# EFItrix website

Website: https://efitrix.com

## Recovery baseline — December 28, 2026

The production deployment was recovered from Netlify deploy `69d02ad9dc9d045e6374f8f2` (published April 3, 2026). `recovery/deployed/` preserves its deployed files. These are compiled assets, not the original React/Vite source.

The live site has not been modified as part of recovery. Do not publish recovery files directly: the recovered redirect targets a missing construction page, and several referenced images are absent.

## Development workflow

Keep source and assets in GitHub. Make changes on branches, test a working preview, and publish to the existing Netlify project only after Ryan approves the preview. Recover the original source from the original computer when available; distinguish any reconstructed source from that original.

## Known recovery findings

- `_redirects` rewrites all paths to `/under-construction.html`, which is absent.
- An empty file named `under construction.html` exists instead.
- The archive includes the EFItrix logo and five other PNGs.
- Referenced Fuel Factory logos, hero image, and other branding assets are missing.
- Check exact filename capitalization before Linux/Netlify deployment.
- Netlify Forms was reported disabled at recovery time.
