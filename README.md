# ContractSight – AI-Powered Contract Clause Scanner

**Tagline:** "Understand, assess, and rewrite any contract clause — instantly, privately, and clearly."

## Overview

ContractSight is a Chrome extension that uses Chrome's built-in AI APIs to analyze contract clauses locally in your browser. It extracts and classifies clauses, rates risk levels, explains them in plain English, and suggests safer redline rewrites.

## Features

- 🔍 **Instant Clause Analysis**: Highlight any contract text and get instant analysis
- ⚠️ **Risk Assessment**: Automatic risk level classification (Low, Medium, High)
- 📝 **Plain English Explanations**: Understand complex legal language
- ✏️ **Redline Suggestions**: Get safer alternative wording suggestions
- 💾 **Save & Export**: Save analyses locally and export as JSON
- 🔒 **Privacy-First**: All processing done locally using Chrome's built-in AI

## Tech Stack

- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS + Framer Motion
- **Chrome APIs**: 
  - `chrome.ai.prompt` - For clause analysis
  - `chrome.ai.summarizer` - For plain language summaries
  - `chrome.ai.rewriter` - For redline suggestions (future)

## Installation

### Prerequisites

- Node.js 18+ and npm
- Chrome Browser with Chrome AI APIs enabled (may require Chrome Canary or specific flags)

### Build Steps

1. Install dependencies:
```bash
npm install
```

2. Build the extension:
```bash
npm run build
```

3. Load the extension in Chrome:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist/` folder

## Development

```bash
# Watch mode for development
npm run dev

# Production build
npm run build
```

## Usage

1. Open any contract or Terms of Service page
2. Highlight a clause or paragraph
3. Right-click and select "Analyze Clause with ContractSight"
   - OR click the extension icon and paste the text
4. View the analysis including:
   - Clause type (Indemnification, Liability, etc.)
   - Risk level with color coding
   - Plain English explanation
   - Suggested redline rewrite
5. Save or export the analysis for later review

## Project Structure

```
contract-sight/
├── public/
│   └── icon128.png          # Extension icon
├── src/
│   ├── manifest.json        # Chrome extension manifest
│   ├── background.ts        # Service worker (AI engine)
│   ├── contentScript.ts     # Text selection capture
│   ├── index.ts            # Background entry point
│   ├── contentScriptEntry.ts # Content script entry
│   ├── types.ts            # TypeScript interfaces
│   ├── utils/
│   │   └── prompts.ts      # AI prompt templates
│   ├── popup/
│   │   ├── Popup.tsx       # Main popup UI
│   │   ├── PopupEntry.tsx  # React entry point
│   │   ├── Popup.html      # Popup HTML
│   │   └── Popup.css       # Styles
│   └── dashboard/
│       ├── Dashboard.tsx    # Dashboard UI
│       ├── DashboardEntry.tsx
│       ├── Dashboard.html
│       └── Dashboard.css
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## API Usage

The extension uses Chrome's built-in AI APIs:

- **chrome.ai.prompt.generate()**: Analyzes clauses and returns structured JSON
- **chrome.ai.summarizer.summarize()**: Creates plain-language summaries
- **Fallback**: If AI APIs are unavailable, uses keyword-based analysis

## Privacy & Disclaimer

- All analysis is performed locally in your browser
- No data is sent to external servers
- **This is not legal advice. For professional review, consult a lawyer.**

## Future Enhancements

- Batch document analysis
- PDF clause recognition
- Cross-version comparison (redline diff)
- Team collaboration features
- Google Docs/Notion integration

## License

MIT License

## Contributing

This is a Devpost submission project. Contributions and feedback are welcome!

