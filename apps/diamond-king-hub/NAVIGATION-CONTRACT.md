# Diamond King ChatGPT-6 — Flat Navigation Contract

**Human Owner:** Abu Taher / DIAMOND RAJA  
**AI collaborator:** Diamond King ChatGPT-6  
**Governance:** DR-DK SOVEREIGN AI OS 👑💎

## Goal

Provide one clear, consistent menu across TRTT Voyage web pages, SaaS pages, Blogger layouts and repository landing pages. Keep the menu short. Avoid nested dropdowns, desktop mega-menus and deeply nested navigation.

## Primary menu

Use these five top-level destinations, in this order:

1. **Home** — the main TRTT Voyage landing page.
2. **Products** — a directory of independent SaaS products and workspaces.
3. **Tools** — a directory of utilities grouped by category.
4. **Content** — a landing page linking to News, Blog and Studio.
5. **About** — TRTT Voyage, editorial policy and contact information.

Search is a separate control, not a menu dropdown.

## Site-specific display labels

Keep the same five destinations and information hierarchy across properties. A travel-first property may display **Products** as **Explore** and **Content** as **News** or **News & Blog** when those labels are clearer for its audience. This is a label adaptation, not permission to add extra top-level links or nested dropdowns.

## Page-based discovery (not dropdowns)

- The **Products** page displays product cards with a short purpose, honest status and one clear destination link.
- The **Tools** page displays category cards such as Business, Travel, Developer, Design and Productivity. Security-related tools remain review-gated.
- The **Content** page links to News, Blog and Studio as three clear destinations.
- Each destination page owns its detailed links. Do not expose every tool, article, SaaS route or external social link in the global menu.

## Responsive behavior

- Desktop: one compact horizontal row of five text links; no hover-only menus or mega-menu panels.
- Mobile: one menu button opens a flat drawer containing the same five links; no nested expansion levels.
- Keep large tap targets, clear close behavior, keyboard navigation and visible focus.
- Search remains independently accessible.

## Accessibility

Use a semantic `nav` landmark, a skip link, descriptive link text, visible focus, sufficient contrast and keyboard support. The mobile menu button must expose its expanded state and control the drawer. Support Escape-to-close and reduced motion.

## Performance

Keep navigation lightweight. Avoid third-party menu scripts, heavy icon/font dependencies, layout shifts and blocking scripts. Load page content without requiring the menu JavaScript to run.

## Platform adapters

1. **Vercel:** shared app-shell navigation using the five primary routes.
2. **Blogger:** XML-compatible theme markup; preserve Blogger widget IDs and data tags.
3. **GitHub:** README/profile/Pages links are static navigation, not a dynamic application shell.
4. **Cloudflare:** static delivery only after the relevant project, zone and deployment are verified.

Every adapter must use the same labels and information hierarchy, but must be tested independently. A specification is not proof of a deployed adapter.

## Status

**Specification updated in T-11.** The five-item flat menu is the target contract. Vercel, Blogger, GitHub Pages and Cloudflare adapters are not certified as deployed by this document. Production changes require separate validation and authorization.
