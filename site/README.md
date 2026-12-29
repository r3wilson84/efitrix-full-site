# EFItrix homepage preview

Editable React/Vite homepage concept with one shared header and footer on every route. The original deployment remains archived in the repository's recovery folder. Secondary routes use the recovered compiled application in `public/legacy/`; their page content has not been redesigned or reconstructed. The preview build suppresses only the recovered app's original header/footer mounts. `src/SiteLayout.jsx` and `src/shared.css` provide the same navigation, dropdowns, branding, and footer everywhere.

Run `npm install`, then `npm run dev` or `npm run build` inside `site/` for local development. The separate Netlify project is linked to GitHub: commit review changes to `homepage-preview` while pull request #1 remains open. Netlify automatically builds and updates `https://deploy-preview-1--efitrix-recovery-preview.netlify.app/`. Do not use Netlify Drop or manual production uploads for review revisions. Root `netlify.toml` skips normal production builds, and branch deploys are disabled to avoid duplicate builds. Preview indexing is disabled in the HTML and response headers. Ryan must approve before any live publication.

The Viper image is recovered illustrative branding, not evidence of a customer project. Project features and Ryan's portrait are explicitly marked as pending. No customer outcomes, reviews, credentials, or performance figures have been invented.

Homepage contact buttons open an email draft or dialer. The recovered Request a Tune page remains unfinished and has not been promoted as a working submission flow.

Fuel Factory and VP include a detailed fuel support section with brand-specific consultation and quote email drafts. Subjects match the clicked action and bodies prompt for the customer's setup. `/?fuel=quote#race-fuels` opens the homepage's quote tab directly. On recovered pages, cross-page navigation reloads the destination so route-specific support sections mount consistently.

The local dependency directory may be linked to an existing installation for recovery work. It is ignored and is not part of the project source.
