# QuickTools

QuickTools is a responsive, installable all-in-one PWA for text, developer, design, calculator, and generator tools. All core tools run locally in the browser.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## PWA testing

1. Open the preview site in Chrome or Edge on localhost or HTTPS.
2. Use the Install App button or the browser install menu.
3. Open DevTools > Application > Manifest to verify the manifest and icons.
4. Open DevTools > Application > Service Workers, ensure the worker is registered, then select Offline and reload.
