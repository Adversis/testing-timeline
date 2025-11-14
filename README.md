# Strategic Testing Timeline Planner

A single-page application (SPA) that helps security teams plan penetration tests around key business events like board meetings, compliance audits, and product launches.

**🔒 Privacy-First**: All calculations happen in your browser. No data is sent to any server.

## Deployment

### GitHub Pages

1. Push this repository to GitHub
2. Go to Settings → Pages
3. Set source to main branch, root directory
4. Your app will be live at `https://yourusername.github.io/repository-name/`

### Local Development

Due to browser CORS restrictions with ES6 modules, you need to run a local web server:

**Option 1: Use the start script (easiest)**
```bash
./start-server.sh
```
This will start a server and open your browser automatically.

**Option 2: Python HTTP server**
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000 in your browser.

**Option 3: Use any other local server**
- VS Code Live Server extension
- Node.js `npx serve`
- PHP `php -S localhost:8000`

**Note**: You cannot simply open `index.html` directly due to CORS restrictions with ES6 modules.

## Usage

1. **Start Planning**: Click "Start Planning" on the landing page
2. **Add Key Events**: Add your board meetings, audits, launches, and other important dates
3. **Set Remediation Capacity**: Select your team size and typical remediation speed
4. **Generate Timeline**: Click "Show My Timeline" to see recommendations
5. **Review Recommendations**: See optimal testing windows ranked by strategic value with full timeline breakdown
6. **Export**: Download as PDF or share a link
