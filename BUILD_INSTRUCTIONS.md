# Build Instructions for ContractSight

## Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Build the Extension**
   ```bash
   npm run build
   ```

3. **Load in Chrome**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Navigate to the `dist/` folder and select it

## Development Mode

```bash
npm run dev
```

This will watch for file changes and rebuild automatically.

## Build Output Structure

After building, the `dist/` folder will contain:

```
dist/
├── manifest.json           # Extension manifest
├── public/
│   └── icon128.png        # Extension icon
├── src/
│   ├── background.js      # Service worker
│   └── contentScript.js   # Content script
├── popup/
│   ├── Popup.html
│   └── PopupEntry.js
├── dashboard/
│   ├── Dashboard.html
│   └── DashboardEntry.js
└── chunks/                # Shared code chunks
```

## Chrome AI APIs

**Note:** Chrome's built-in AI APIs (`chrome.ai.prompt`, `chrome.ai.summarizer`, `chrome.ai.rewriter`) may require:
- Chrome Canary or a specific Chrome version
- Experimental flags enabled
- Chrome AI feature flags enabled

If the APIs are not available, the extension will automatically use a fallback keyword-based analysis system.

## Testing

1. Load the extension in Chrome
2. Navigate to any website with contract text (e.g., Terms of Service)
3. Highlight a clause
4. Right-click and select "Analyze Clause with ContractSight"
5. Or click the extension icon and paste text manually

## Troubleshooting

### Extension won't load
- Check that all files are in `dist/`
- Verify `manifest.json` is at the root of `dist/`
- Check Chrome's console for errors (`chrome://extensions/` → Developer mode → Errors)

### AI features not working
- Ensure Chrome AI APIs are available (may need Chrome Canary)
- Check background script console for errors
- The extension will use fallback analysis if AI APIs are unavailable

### Build errors
- Ensure Node.js 18+ is installed
- Delete `node_modules/` and `dist/` and reinstall: `rm -rf node_modules dist && npm install && npm run build`

## Icon

Replace `public/icon128.png` with your own 128x128 PNG icon before building.

