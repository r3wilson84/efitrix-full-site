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

## Automatic review previews — December 29, 2026

The separate Netlify project `efitrix-recovery-preview` is linked to this repository. The live `efitrix.com` project remains unchanged.

- Keep current review changes on `homepage-preview` with pull request #1 open against `main`.
- Each pushed revision updates `https://deploy-preview-1--efitrix-recovery-preview.netlify.app/` automatically. Confirm the Netlify check is successful before sharing it.
- Branch deploys are disabled to avoid building the same revision twice. Pull-request Deploy Previews are enabled.
- Root `netlify.toml` installs and builds `site/`, publishes `site/dist`, and skips normal production-context builds. Do not use Netlify Drop, manual production uploads, or build hooks for routine review changes. Initial/manual forced builds can bypass the ignore command.
- The production branch is `main`, which currently preserves the recovery archive. Do not merge the working branch or enable production publishing without Ryan approving the website.
- Preview deployment itself has no deployment-credit charge. Traffic and any separately enabled metered services still count toward usage.
- `.netlify/` is ignored at both repository and site level; never commit Netlify local state or credentials.

For a future live launch, deliberately configure the live project's Git connection, remove or scope the preview-only production guard, validate submission/email behavior, and obtain Ryan's publication approval.
