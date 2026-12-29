# EFItrix review site

The React/Vite project in this folder serves all 13 pages from editable source. The original production files are archived in `../recovery/deployed`. Only the five original artwork files listed in `scripts/prepare-public.mjs` are copied for a clean build. No archive JavaScript or stylesheets are needed. The production build uses Netlify image resizing, with a fallback to the original files. Local development uses originals.

Run `npm install`, then `npm run dev` or `npm run build` inside `site/` for local development. The separate Netlify project is linked to GitHub: commit review changes to `homepage-preview` while pull request #1 remains open. Netlify automatically builds and updates `https://deploy-preview-1--efitrix-recovery-preview.netlify.app/`. Do not use Netlify Drop or manual production uploads for review revisions. Root `netlify.toml` skips normal production builds, and branch deploys are disabled to avoid duplicate builds. Preview indexing is disabled in the HTML and response headers. Ryan must approve before any live publication.

## Checks before review

Run `npm test` in this folder. The Netlify build also runs the route, email, fuel tab, tuning option and form tests. For a new page, register its title in `src/site.mjs`, component in `src/main.jsx` and rewrite in `public/_redirects`. Keep the 404 rule last. Check direct navigation, reload, mobile menus, keyboard use and the active dropdown at both screen sizes.

The Viper is illustrative branding. Our Work describes how the shop tests components and vehicles. Only add customer results or photographs once approved. Check product names and availability with Ryan before launch. The MD500 and AWD capability came from Ryan. Ratings on the separate hub dyno came from the recovered equipment page. The dyno waiver link requests the current paperwork by email until an approved document is available.

## Contact and forms

The `request-a-tune` form uses Netlify Forms and `public/__forms.html` as its static field registration and POST target. `src/tune-form.mjs` owns the submitted field contract and rejects failed HTTP/network requests. The UI preserves entries on error and shows success after form acceptance. Run `node --test scripts/tune-form.test.mjs` to check static registration, encoding, and failure handling.

On December 29, 2026, form detection was enabled on the recovery preview project. One clearly labeled AWD-option functionality check was submitted through the page, displayed a success confirmation, and was verified in Netlify's stored submissions (form ID `6b334450998694ad62afacfc`). Desktop and 375px mobile checks passed without horizontal overflow. The preview project's email notification now targets the active Netlify team address `efitrix@gmail.com` with no pending confirmation. A second clearly labeled Gmail-notification test was accepted by the website; receipt in Gmail still needs Ryan to confirm. Business email addresses are not set up yet. Before going live, set up and verify the required @efitrix.com mailboxes/aliases, switch form notifications to tuning@efitrix.com, and test email and reply delivery plus every mailto link. No changes were made to the efitrix.com project's form settings. Configure and verify notifications on the live project as part of an approved launch.

All preview email links use `inbox` in `src/site.mjs`. Replace the temporary Gmail destinations after the general, fuel and tuning mailboxes are verified. Netlify notifications are configured separately.

The homepage fuel links accept `/?fuel=quote#race-fuels`, `/?fuel=e85#race-fuels` and `/?fuel=data#race-fuels`. Check both brand-specific support sections and each draft subject. Prices remain by request. See `RACE_FUEL_COPY_NOTES.md` for product references.
