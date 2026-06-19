# 📄 Resume ATS Checker & Job Match Analyzer

A **free, browser-only** web app that:
- Checks your resume's ATS (Applicant Tracking System) score out of 100
- Analyzes how well your resume matches a specific job description
- Runs 100% in your browser — no backend, no server, no signup

---

## 📁 Project Structure

```
Resume/
├── index.html       ← Landing / home page
├── ats.html         ← ATS Resume Checker page
├── job-match.html   ← Job Match Analyzer page
├── style.css        ← All styles (dark theme, responsive layout)
├── script.js        ← All JavaScript logic (PDF reading, scoring, matching)
└── README.md        ← This file
```

---

## 🚀 How to Run Locally

### Option 1 — Open directly in browser
1. Double-click `index.html`
2. Done! (Note: PDF reading may not work with `file://` URLs due to browser security)

### Option 2 — Use VS Code Live Server (Recommended)
1. Install VS Code → Install extension: **"Live Server"**
2. Right-click `index.html` → **"Open with Live Server"**
3. App opens at `http://127.0.0.1:5500`

### Option 3 — Python HTTP Server (if Python is installed)
```bash
# Navigate to your project folder
cd path/to/Resume

# Python 3
python -m http.server 8000

# Then open: http://localhost:8000
```

---

## 🌐 Hosting on GitHub Pages (Free)

Follow these steps to deploy your app for free on GitHub Pages:

### Step 1 — Create a GitHub Account
Go to [github.com](https://github.com) and sign up if you don't have an account.

### Step 2 — Create a New Repository
1. Click the **"+"** button → **"New repository"**
2. Repository name: `resume-ats-checker` (or any name you like)
3. Set visibility to **Public**
4. Click **"Create repository"**

### Step 3 — Upload Your Files
**Option A — GitHub Web UI (easiest for beginners):**
1. On your new repo page, click **"uploading an existing file"**
2. Drag and drop ALL your project files:
   - `index.html`
   - `ats.html`
   - `job-match.html`
   - `style.css`
   - `script.js`
3. Click **"Commit changes"**

**Option B — Git Command Line:**
```bash
git init
git add .
git commit -m "Initial commit — Resume ATS Checker"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/resume-ats-checker.git
git push -u origin main
```

### Step 4 — Enable GitHub Pages
1. Go to your repository on GitHub
2. Click **Settings** (top menu)
3. Click **Pages** (left sidebar)
4. Under **"Source"** → Select branch: `main`, folder: `/ (root)`
5. Click **Save**

### Step 5 — Access Your Live Site
After 1–2 minutes, your site will be live at:
```
https://YOUR-USERNAME.github.io/resume-ats-checker/
```

GitHub will show the URL on the Pages settings page. Share it with recruiters, friends, or add it to your portfolio!

---

## 🛠️ How the App Works (For Developers)

### PDF Text Extraction
We use **[pdf.js](https://mozilla.github.io/pdf.js/)** — a free, open-source library by Mozilla that reads PDF files directly in the browser without any server. It's loaded from a CDN.

```javascript
// In script.js
const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
const page = await pdf.getPage(pageNum);
const textContent = await page.getTextContent();
```

### ATS Scoring Logic
The ATS score (0–100) is calculated by:
- **Section detection** (+16 points each): Contact, Education, Skills, Projects, Experience
- **Word count** (+up to 8 points): Ideal range is 200–800 words
- **Quantified achievements** (+up to 7 points): Numbers in resume
- **Action verbs** (+up to 10 points): Words like "built", "led", "improved"

### Job Match Algorithm
1. Extract meaningful keywords from both resume and job description
2. Filter out common "stop words" (the, a, and, etc.)
3. Calculate: `match% = (matched keywords / total job keywords) × 100`

---

## 📦 Dependencies

| Library | Version | Loaded Via | Purpose |
|---------|---------|------------|---------|
| pdf.js  | 3.11.174 | CDN       | Read PDF files in browser |
| Inter Font | — | Google Fonts | Typography |

No npm, no build tools, no installation required!

---

## 💡 Tips for Customization

- **Change colors**: Edit CSS variables in `style.css` under `:root { ... }`
- **Add more keywords**: Edit `SECTION_KEYWORDS` object in `script.js`
- **Change scoring weights**: Edit `sectionWeights` in `calculateATSScore()` in `script.js`
- **Add a new page**: Create a new `.html` file and add a link in the `<nav>` of all pages

---

## 🔒 Privacy

Your resume is **never uploaded** to any server. All PDF reading and analysis happens entirely in your browser using JavaScript. Once you close the tab, nothing is stored.

---

## 📚 Built With

- HTML5 (semantic structure)
- CSS3 (custom properties, flexbox, grid, animations)
- Vanilla JavaScript (ES2017+ async/await)
- pdf.js (Mozilla CDN)

Perfect for a 4th-year CSE final year project or portfolio piece!
