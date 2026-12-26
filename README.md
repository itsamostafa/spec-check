# SpecCheck

Turn each feature into an interactive HTML prototype and review its user story with TensorPass AI Connect. Each feature has its own story, design notes and current prototype. Data stays in this browser’s local storage until cleared. AI requests share the selected input with the answering service. Use fictional data.

## Live demo

**[Open SpecCheck](https://itsamostafa.github.io/spec-check/)** — deployed on GitHub Pages with TensorPass AI Connect. Open the example payment-retry feature and choose **Still pending** to see how uncertainty is handled. Try **Payment found** or **Payment failed** to explore confirmed outcomes. Enable AI to generate a feature-specific prototype or review. If prompted, connect your own AI provider. No server-side API keys are required.

The app has been smoke-tested with live AI generation and review responses, including interactive prototype navigation. Generated content is a draft: validate it against real business rules before using it in delivery.

Deployment runs through [GitHub Actions](https://github.com/itsamostafa/spec-check/actions): install, test, build with base `/spec-check/`, and publish to Pages. The public TensorPass site key is supplied through the repository variable `VITE_TENSORPASS_SITE_KEY`. The GitHub Pages hostname works for AI Connect but is not eligible for TensorPass Explore listings.

## Try it locally

Use Node.js 24 and npm.

~~~sh
npm ci
cp .env.example .env.local
npm run dev
~~~

Open the URL printed by Vite. Try **Still pending → Check status again**, then **Payment failed → Retry payment** in the example. Add a feature, enter a story, then try **Simulate error → Try again → Continue**. Download HTML and open the file offline. The starter is a generic template. All prototype actions are simulations, with no business transactions or backend writes.

## Generate a feature-specific prototype

Create a public site key at [TensorPass Your sites](https://plan.tensorpass.app/sites). Set VITE_TENSORPASS_SITE_KEY=tpk_... in .env.local and restart Vite. Use the key for your deployment domain, also accepted on localhost. Never enter a provider secret. For deployment, set the variable before building. Set Vite’s base to the hosting path (the Pages workflow uses `/spec-check/`) and serve dist/ there.

Select a feature, connect your AI if prompted, then choose **Generate prototype**. Try “As a customer, I want to reschedule my booking and choose another time if a slot has been taken.” Check the success and unavailable-slot paths. Generated flows replace the current preview after validation. Download a copy before replacing one. Switching feature or mode during generation can discard an unfinished result.

Paste design notes in the optional Design system field. New features copy the previous feature’s notes. These CSS tokens apply immediately to the preview and export:

~~~css
--primary: #3344aa;
--background: #f3f4ff;
--radius: 8px;
--font: Georgia;
~~~

Use six-digit hex colors, radius 0–32px and system-ui, Georgia, Arial or monospace. Other notes guide generation within the available components. Regenerate after changing free-text notes. No external libraries or Figma links are imported.

## Integration

AiConnectProvider, ConnectButton and useAiChat from @tensorpass/aiconnect-react connect the browser to TensorPass. Prototype generation asks for a JSON screen graph. prototype.js checks links and reachability, escapes display text and renders self-contained HTML inside a sandboxed iframe. Only the built-in navigation script runs. Screens support titles, body copy, required text inputs and action buttons. Inputs do not persist to a server. Review modes cover acceptance criteria, open questions and edge cases.

Run npm test for unit tests and npm run build for production. A live AI smoke test requires a valid site key and an answering provider. Verify generated flows before sharing.

AI assistance: GPT-6.3 Astra helped write the code, tests and documentation.

## Edit and verify a feature

Use **Edit screens** to adjust titles, descriptions and button copy without an AI account. Save the draft before switching features. Navigation targets stay fixed. Restart flow clears typed prototype inputs. Name or story changes mark a saved prototype out of date and block HTML export until you regenerate or use the starter. Changing the story also clears saved reviews. Completed reviews are stored per feature and focus in this browser, so use sample data on shared devices.

The workspace module validates stored records and decides when a review or export is current. Invalid storage opens a temporary workspace without overwriting the previous data. Each mounted AI task has a separate SDK conversation reference. The app accepts a completed answer only for the question it submitted.

For a browser smoke test, install Python Playwright and Chromium, run npm run build without a site key, serve dist on localhost:4195 and run python tests/browser.py. Set CHROMIUM to a custom browser executable if needed. The test covers editing, storage recovery and a downloaded prototype. It does not call an AI service.

## Privacy and loading

With a site key configured, choose **Enable AI** to load the TensorPass SDK. The local editor and HTML export work before loading it. A public site key is included in the build. Never put a secret in a Vite client variable. Stories, designs and reviews are stored unencrypted in browser storage. Use fictional data on shared devices. Exported files contain visible screen copy and all alternate screens.

The preview uses a sandboxed iframe. Standalone HTML permits only the bundled navigation script by its SHA-256 hash, blocks external connections and disables form submission. The test suite checks the hash against the emitted script. Update the policy when intentionally changing navigation code.

Storage writes are batched after 250 ms of inactivity and flushed on page hide. A changed storage snapshot pauses saving to avoid overwriting another tab. This check is best effort, not a transactional multi-user store.

## Epics, richer reviews and design files

An epic has a name and description and groups features. Add an epic, create features in it, or use Move to epic on an existing feature. Existing local workspaces migrate into General automatically. Reviews use Markdown headings, bold and italic labels, and ordered or unordered lists rendered as text-safe React elements. Each review tab has an Edit button to open its rich-text editor; edit generated output, the sample, or start a review manually. Save or cancel changes independently per feature and review type. Formatting is stored as Markdown rather than arbitrary HTML, and pasted content arrives as plain text. Editing does not send anything to the AI provider.

Paste guidance or use **Upload file** / **Browse GitHub** inside the Design system field. The importer shows the selected source, confirms before replacing existing guidance, and allows detaching the source without losing its text. The picker navigates folders in public GitHub repositories, optionally at a branch/tag, and imports one supported text file up to 50 KB (CSS, SCSS, JSON, Markdown, text, YAML or tokens). Private repositories require downloading the file and uploading it manually. No GitHub access token is collected. Imported content is editable and is included in AI prototype requests after user action. The local renderer applies supported CSS tokens only; other formats provide design context to the AI. Inspect file content for secrets before importing. All storage remains local.

The epic and file-picker browser checks live in tests/epics-browser.py and simulate GitHub responses. Run tests/reviews-browser.py for the review editor, persistence, cancellation, feature isolation, safe text rendering, and mobile layout. The pull-request CI runs these browser checks before merge.
