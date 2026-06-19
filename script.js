/* ============================================================
   script.js — Core Logic for Resume ATS Checker App
   
   This file handles:
   1. PDF text extraction (using pdf.js CDN)
   2. ATS score calculation
   3. Section detection (Contact, Education, etc.)
   4. Job Match analysis (keyword comparison)
   5. UI helpers (score ring animation, tags, etc.)
   ============================================================ */

// ---- PDF.js Worker Setup ----
// pdf.js is a Mozilla open-source library to read PDF files in the browser.
// We load it from a CDN (no installation needed).
//
// Setting workerSrc to an empty string disables the Web Worker and makes
// pdf.js run on the main thread instead. This is slightly slower but
// allows the app to work when opened directly as a file (file://) without
// needing a local server like Live Server or Python.
if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '';
}

/* ============================================================
   SECTION 1 — PDF TEXT EXTRACTION
   Reads the uploaded PDF file and extracts all text content.
   ============================================================ */

/**
 * extractTextFromPDF(file)
 * Takes a File object (PDF), returns a Promise that resolves
 * to the full extracted text as a string.
 */
async function extractTextFromPDF(file) {
  // Read the file as an ArrayBuffer (binary format)
  const arrayBuffer = await file.arrayBuffer();

  // Load the PDF document using pdf.js
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';

  // Loop through every page of the PDF
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Join all text items on this page with spaces
    const pageText = textContent.items.map(item => item.str).join(' ');
    fullText += pageText + '\n';
  }

  return fullText.trim();
}


/* ============================================================
   SECTION 2 — ATS SCORE CALCULATION
   Checks the resume text for important sections and keywords,
   then calculates a score out of 100.
   ============================================================ */

/**
 * List of keywords associated with each resume section.
 * We look for these words in the extracted text (case-insensitive).
 */
const SECTION_KEYWORDS = {
  contact: [
    'email', 'phone', 'mobile', 'linkedin', 'github', 'address',
    'gmail', 'yahoo', 'outlook', '@', 'contact'
  ],
  education: [
    'education', 'university', 'college', 'degree', 'bachelor',
    'master', 'b.tech', 'b.e', 'm.tech', 'b.sc', 'school',
    'gpa', 'cgpa', 'graduation', 'graduate'
  ],
  skills: [
    'skills', 'technologies', 'tools', 'languages', 'frameworks',
    'proficient', 'expertise', 'technical skills', 'core competencies'
  ],
  projects: [
    'projects', 'project', 'built', 'developed', 'implemented',
    'created', 'designed', 'portfolio', 'github.com'
  ],
  experience: [
    'experience', 'internship', 'intern', 'work history',
    'employment', 'worked at', 'position', 'role', 'responsibilities',
    'company', 'organization', 'job'
  ]
};

/**
 * detectSections(text)
 * Checks which resume sections are present in the text.
 * Returns an object like: { contact: true, education: false, ... }
 */
function detectSections(text) {
  const lowerText = text.toLowerCase();
  const found = {};

  for (const [section, keywords] of Object.entries(SECTION_KEYWORDS)) {
    // A section is "found" if at least 2 of its keywords appear in the text
    const matches = keywords.filter(kw => lowerText.includes(kw));
    found[section] = matches.length >= 2;
  }

  return found;
}

/**
 * calculateATSScore(text)
 * Main scoring function. Returns an object with:
 * - score (0–100)
 * - sections (which sections were found)
 * - strengths, weaknesses, suggestions (arrays of strings)
 */
function calculateATSScore(text) {
  const sections = detectSections(text);
  const lowerText = text.toLowerCase();

  // --- Base score from sections ---
  // Each section is worth up to 15 points (5 sections × 15 = 75 max)
  const sectionWeights = {
    contact:    16,
    education:  16,
    skills:     18,
    projects:   16,
    experience: 14
  };

  let sectionScore = 0;
  for (const [section, found] of Object.entries(sections)) {
    if (found) sectionScore += sectionWeights[section];
  }

  // --- Bonus points (up to 25) ---
  let bonusScore = 0;

  // Word count check (good resumes have 200–800 words)
  const wordCount = text.split(/\s+/).filter(w => w.length > 0).length;
  if (wordCount >= 200 && wordCount <= 800) bonusScore += 8;
  else if (wordCount > 800) bonusScore += 5;   // Too long
  else bonusScore += 2;                          // Too short

  // Quantified achievements (numbers in resume = better ATS score)
  const numberMatches = text.match(/\d+[%+]?/g) || [];
  if (numberMatches.length >= 5) bonusScore += 7;
  else if (numberMatches.length >= 2) bonusScore += 4;

  // Action verbs (strong action words = better)
  const actionVerbs = [
    'developed', 'built', 'designed', 'implemented', 'created',
    'managed', 'led', 'improved', 'increased', 'reduced',
    'achieved', 'delivered', 'collaborated', 'optimized', 'launched'
  ];
  const verbCount = actionVerbs.filter(v => lowerText.includes(v)).length;
  if (verbCount >= 5) bonusScore += 10;
  else if (verbCount >= 3) bonusScore += 6;
  else if (verbCount >= 1) bonusScore += 3;

  // Total score (capped at 100)
  const totalScore = Math.min(100, sectionScore + bonusScore);

  // --- Generate feedback ---
  const strengths    = [];
  const weaknesses   = [];
  const suggestions  = [];

  // Strengths
  if (sections.contact)    strengths.push('✅ Contact information is present and easily found');
  if (sections.education)  strengths.push('✅ Education section is clearly included');
  if (sections.skills)     strengths.push('✅ Skills section present — good for keyword matching');
  if (sections.projects)   strengths.push('✅ Projects section showcases practical experience');
  if (sections.experience) strengths.push('✅ Work/Internship experience is mentioned');
  if (verbCount >= 5)      strengths.push('✅ Strong use of action verbs throughout the resume');
  if (numberMatches.length >= 5) strengths.push('✅ Quantified achievements help ATS rank higher');
  if (wordCount >= 200 && wordCount <= 800) strengths.push('✅ Resume length is within the ideal ATS range');

  // Weaknesses
  if (!sections.contact)    weaknesses.push('❌ Contact information is missing or hard to detect');
  if (!sections.education)  weaknesses.push('❌ Education section not found — add degree and institution');
  if (!sections.skills)     weaknesses.push('❌ Skills section is missing — critical for ATS matching');
  if (!sections.projects)   weaknesses.push('❌ No projects section — add personal or academic projects');
  if (!sections.experience) weaknesses.push('❌ Experience section not detected — add internships or jobs');
  if (verbCount < 3)        weaknesses.push('❌ Too few action verbs — use words like "built", "led", "improved"');
  if (wordCount < 200)      weaknesses.push('❌ Resume is too short (under 200 words) — add more detail');
  if (wordCount > 900)      weaknesses.push('❌ Resume may be too long — consider trimming to 1–2 pages');

  // Suggestions
  if (!sections.skills)   suggestions.push('💡 Add a dedicated "Skills" section listing your tech stack and tools');
  if (!sections.projects) suggestions.push('💡 Include 2–3 projects with title, tech used, and a brief description');
  if (numberMatches.length < 3) suggestions.push('💡 Quantify your achievements (e.g., "Improved performance by 30%")');
  if (verbCount < 3) suggestions.push('💡 Start bullet points with strong verbs: Built, Designed, Developed...');
  suggestions.push('💡 Use a clean single-column format for best ATS compatibility');
  suggestions.push('💡 Save and submit resume as a PDF to preserve formatting');
  suggestions.push('💡 Match keywords from each specific job description you apply to');
  if (!lowerText.includes('linkedin')) suggestions.push('💡 Add your LinkedIn profile URL to the contact section');

  return { score: totalScore, sections, strengths, weaknesses, suggestions, wordCount };
}


/* ============================================================
   SECTION 3 — JOB MATCH ANALYSIS
   Compares resume text with job description text to find
   matching keywords and missing skills.
   ============================================================ */

/**
 * Common "stop words" to ignore when extracting keywords.
 * These are words that appear in almost every document and
 * don't carry meaningful information.
 */
const STOP_WORDS = new Set([
  'the','a','an','and','or','but','in','on','at','to','for','of','with',
  'is','are','was','were','be','been','being','have','has','had','do',
  'does','did','will','would','could','should','may','might','shall',
  'this','that','these','those','it','its','we','our','you','your',
  'they','their','he','she','his','her','i','my','me','us','them',
  'as','by','from','up','about','into','through','during','before',
  'after','above','below','between','each','all','both','few','more',
  'most','other','some','such','than','then','too','very','just',
  'also','not','no','nor','so','yet','if','then','than','while',
  'who','what','when','where','how','which','one','two','three',
  'can','use','using','used','new','good','must','work','need',
  'well','able','strong','high','excellent','great','including',
  'required','preferred','responsibilities','role','position',
  'experience','years','year','candidate','join','team','company',
  'ability','knowledge','skills','skill','looking','seeking','minimum'
]);

/**
 * extractKeywords(text)
 * Extracts meaningful words (keywords) from a block of text.
 * Returns an array of lowercase words, de-duplicated.
 */
function extractKeywords(text) {
  return [...new Set(
    text
      .toLowerCase()
      // Split on anything that isn't a letter, number, dot, or hyphen
      .split(/[^a-z0-9.+#-]+/)
      // Filter out stop words and very short/long words
      .filter(word => word.length > 2 && !STOP_WORDS.has(word))
  )];
}

/**
 * analyzeJobMatch(resumeText, jobText)
 * Compares keywords from both texts.
 * Returns: { matchPercent, matched, missing, recommended }
 */
function analyzeJobMatch(resumeText, jobText) {
  const resumeKeywords = extractKeywords(resumeText);
  const jobKeywords    = extractKeywords(jobText);

  // Filter job keywords to only "meaningful" tech/skill-like terms
  // (longer words are usually more meaningful)
  const meaningfulJobKeywords = jobKeywords.filter(w => w.length >= 3);

  // Find which job keywords appear in the resume
  const matched = meaningfulJobKeywords.filter(kw => resumeKeywords.includes(kw));
  const missing = meaningfulJobKeywords.filter(kw => !resumeKeywords.includes(kw));

  // Calculate match percentage
  const matchPercent = meaningfulJobKeywords.length > 0
    ? Math.round((matched.length / meaningfulJobKeywords.length) * 100)
    : 0;

  // Recommended skills = missing keywords that look like tech skills
  // (We try to pick nouns/technical-looking words)
  const techPattern = /^[a-z][a-z0-9.+#-]{2,}$/;
  const recommended = missing
    .filter(w => techPattern.test(w) && w.length <= 20)
    .slice(0, 20); // Limit to top 20

  // Improvement suggestions based on analysis
  const suggestions = generateMatchSuggestions(matchPercent, missing, matched);

  return {
    matchPercent,
    matched: matched.slice(0, 40),
    missing: missing.slice(0, 40),
    recommended: recommended.slice(0, 15),
    suggestions
  };
}

/**
 * generateMatchSuggestions(percent, missing, matched)
 * Creates tailored suggestions based on match results.
 */
function generateMatchSuggestions(percent, missing, matched) {
  const tips = [];

  if (percent < 40) {
    tips.push('🔴 Low match — heavily tailor your resume to this job description');
    tips.push('📋 Copy exact keywords from the job posting into your Skills section');
  } else if (percent < 70) {
    tips.push('🟡 Moderate match — add more relevant keywords from the job description');
    tips.push('🎯 Focus on incorporating the missing keywords naturally in your resume');
  } else {
    tips.push('🟢 Strong match — your resume is well-aligned with this job description!');
    tips.push('✨ Minor tweaks to highlight specific achievements should make it even stronger');
  }

  if (missing.length > 10) {
    tips.push('🔑 There are many missing keywords — prioritize adding the most important ones to your Skills or Experience sections');
  }

  tips.push('📝 Use the exact terminology from the job description (e.g., "React.js" not just "React")');
  tips.push('💼 Customize your resume\'s summary/objective for each job you apply to');
  tips.push('📊 Add metrics and achievements relevant to the job requirements');

  return tips;
}


/* ============================================================
   SECTION 4 — UI HELPER FUNCTIONS
   Functions to update the DOM with results.
   ============================================================ */

/**
 * animateScoreRing(score, elementId)
 * Draws and animates the circular ATS score ring.
 * Uses SVG stroke-dasharray/dashoffset technique.
 */
function animateScoreRing(score, svgId, numberEl) {
  const svg = document.getElementById(svgId);
  if (!svg) return;

  const fill = svg.querySelector('.score-ring-fill');
  if (!fill) return;

  // Circle circumference = 2 × π × radius (radius = 60)
  const circumference = 2 * Math.PI * 60;
  fill.style.strokeDasharray = circumference;

  // Determine color based on score
  let colorClass, scoreLabel;
  if (score >= 80)      { colorClass = 'score-excellent'; scoreLabel = 'Excellent'; }
  else if (score >= 60) { colorClass = 'score-good';      scoreLabel = 'Good'; }
  else if (score >= 40) { colorClass = 'score-average';   scoreLabel = 'Average'; }
  else                  { colorClass = 'score-poor';       scoreLabel = 'Needs Work'; }

  fill.classList.add(colorClass);

  // Animate from full offset (hidden) to partial offset (showing score)
  const targetOffset = circumference - (score / 100) * circumference;
  fill.style.strokeDashoffset = circumference; // Start hidden

  // Trigger animation on next frame
  requestAnimationFrame(() => {
    fill.style.strokeDashoffset = targetOffset;
  });

  // Animate the number counting up
  if (numberEl) {
    numberEl.classList.add(colorClass);
    animateCounter(numberEl, 0, score, 1500);
  }

  return { colorClass, scoreLabel };
}

/**
 * animateCounter(element, start, end, duration)
 * Counts a number from start to end over 'duration' ms.
 */
function animateCounter(element, start, end, duration) {
  const range    = end - start;
  const step     = range / (duration / 16); // 60fps
  let   current  = start;

  const timer = setInterval(() => {
    current += step;
    if (current >= end) {
      current = end;
      clearInterval(timer);
    }
    element.textContent = Math.floor(current);
  }, 16);
}

/**
 * renderSectionChecks(sections, containerId)
 * Renders the Found/Missing section checklist UI.
 */
function renderSectionChecks(sections, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const sectionLabels = {
    contact:    '📧 Contact Info',
    education:  '🎓 Education',
    skills:     '💡 Skills',
    projects:   '🛠️ Projects',
    experience: '💼 Experience'
  };

  container.innerHTML = Object.entries(sections).map(([key, found]) => `
    <div class="section-check-item ${found ? 'found' : 'missing'}">
      <span class="check-dot"></span>
      <span>${sectionLabels[key]}</span>
      <span style="margin-left:auto;font-size:0.75rem;">${found ? 'Found' : 'Missing'}</span>
    </div>
  `).join('');
}

/**
 * renderInsightList(items, containerId)
 * Renders a list of strength/weakness/suggestion items into a <ul>.
 */
function renderInsightList(items, containerId) {
  const ul = document.getElementById(containerId);
  if (!ul) return;

  if (items.length === 0) {
    ul.innerHTML = '<li style="color:var(--text-muted)">None found</li>';
    return;
  }

  ul.innerHTML = items.map(item => `<li>${item}</li>`).join('');
}

/**
 * renderTagCloud(items, containerId, tagClass)
 * Renders keyword tags into a container.
 */
function renderTagCloud(items, containerId, tagClass) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (items.length === 0) {
    container.innerHTML = '<span style="color:var(--text-muted);font-size:0.83rem;">None detected</span>';
    return;
  }

  container.innerHTML = items.map(kw =>
    `<span class="tag ${tagClass}">${kw}</span>`
  ).join('');
}

/**
 * animateProgressBar(percent, barId)
 * Animates a horizontal progress bar to a given percentage.
 */
function animateProgressBar(percent, barId) {
  const bar = document.getElementById(barId);
  if (!bar) return;

  bar.style.width = '0%';
  requestAnimationFrame(() => {
    bar.style.width = percent + '%';
  });
}

/**
 * showLoader(wrapperId)
 * Shows the loading spinner inside a wrapper element.
 */
function showLoader(wrapperId) {
  const el = document.getElementById(wrapperId);
  if (el) el.classList.add('show');
}

/**
 * hideLoader(wrapperId)
 * Hides the loading spinner.
 */
function hideLoader(wrapperId) {
  const el = document.getElementById(wrapperId);
  if (el) el.classList.remove('show');
}

/**
 * showResults(areaId)
 * Shows the results section by adding the 'show' class.
 */
function showResults(areaId) {
  const el = document.getElementById(areaId);
  if (el) el.classList.add('show');
}

/**
 * formatFileSize(bytes)
 * Converts bytes to a human-readable string (e.g., "1.2 MB").
 */
function formatFileSize(bytes) {
  if (bytes < 1024)        return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

/**
 * setupFileUpload(inputId, zoneId, infoId, nameId, sizeId)
 * Sets up drag-and-drop + click behavior for a file upload zone.
 */
function setupFileUpload(inputId, zoneId, infoId, nameId, sizeId) {
  const input = document.getElementById(inputId);
  const zone  = document.getElementById(zoneId);
  const info  = document.getElementById(infoId);
  const name  = document.getElementById(nameId);
  const size  = document.getElementById(sizeId);

  if (!input || !zone) return;

  // Handle file selection
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (file && info && name && size) {
      name.textContent = file.name;
      size.textContent = formatFileSize(file.size);
      info.classList.add('show');
    }
  });

  // Drag-over highlight
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });

  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      // Manually assign to file input
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    } else {
      alert('Please drop a PDF file.');
    }
  });
}

/**
 * setupNavToggle()
 * Sets up the mobile hamburger menu toggle.
 */
function setupNavToggle() {
  const toggle = document.getElementById('navToggle');
  const links  = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
    });
  }
}

// Initialize nav toggle on every page
document.addEventListener('DOMContentLoaded', setupNavToggle);
