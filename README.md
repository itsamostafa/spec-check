# SpecCheck

Turn each feature into an interactive HTML prototype and review its user story with TensorPass AI Connect. Each feature has its own story, design notes and current prototype. Data stays in this browser’s local storage until cleared. AI requests share the selected input with the answering service. Use fictional data.

## Try it locally

Use Node.js 24 and npm.

~~~sh
npm ci
cp .env.example .env.local
npm run dev
~~~

Open the URL printed by Vite. Try **Payment failed → Retry payment** in the example. Add a feature, enter a story, then try **Simulate error → Try again → Continue**. Download HTML and open the file offline. The starter is a generic template. All prototype actions are simulations, with no business transactions or backend writes.

## Generate a feature-specific prototype

Create a public site key at [TensorPass Your sites](https://plan.tensorpass.app/sites). Set VITE_TENSORPASS_SITE_KEY=tpk_... in .env.local and restart Vite. Use the key for your deployment domain, also accepted on localhost. Never enter a provider secret. For deployment, set the variable before building and serve dist/ at the domain root.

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
