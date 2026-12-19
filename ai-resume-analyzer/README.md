# AI Resume Analyzer

A production-oriented, modular, type-safe, and secure full-stack application that parses PDF resumes, validates target job descriptions, and leverages AI to provide detailed skill alignment feedback, missing skill gap analysis, resume enhancement suggestions, and interview preparation guidance.

---

## 🌟 Features

- **In-Memory PDF Text Extraction**: Safe, buffer-based PDF text parsing using `pdf-parse` with automatic whitespace normalization and image-only PDF detection.
- **AI Service Abstraction**: Provider-independent AI abstraction layer (`AIService`) interfacing with LLMs (Google Gemini API / OpenAI) via server-side configuration.
- **Strict Zod Schema Validation**: Complete runtime validation of user inputs, file upload metadata, and raw AI responses to ensure type safety.
- **AI-Generated Heuristic Match Score**: Transparent match score clearly labeled as an AI heuristic (not an objective hiring decision).
- **Polished Results Dashboard**: Modular React UI rendering Executive Summaries, Extracted Skills, Relevant Experience, Matching Areas, Missing Skill Gaps, Resume Improvements, Interview Prep Topics, and Learning Suggestions.
- **Security & Privacy**: Strict server-side file type and size validation (5 MB limit), in-memory handling without permanent file storage, Helmet security headers, CORS protection, rate limiting, and zero credential exposure.

---

## 🏗️ Architecture & Data Flow

```text
React 19 Frontend
  └─ Drag & Drop / File Picker (PDF Validation & Max 5 MB check)
  └─ Axios Client (services/api.ts & services/analysis.service.ts)
        │ (multipart/form-data)
        ▼
Express 5 API Server
  ├─ Helmet & CORS Origin Restrictions
  ├─ Rate Limiter Middleware (10 requests / 15 mins per IP)
  ├─ Multer In-Memory Storage (fileSize: 5MB, application/pdf filter)
  └─ Analysis Controller & Service Pipeline
        │
        ├─► PDF Service (Buffer extraction & text normalization)
        ├─► Job Description Zod Validation
        ├─► AI Service Abstraction (Gemini Provider / LLM SDK)
        └─► AI Response Zod Schema Validator
        │
        ▼
JSON Analysis Response
  └─ React Results Dashboard (Modular Section Components & Reset Flow)
```

---

## 📂 Repository Structure

```text
ai-resume-analyzer/
├── client/                      # React 19 Frontend (Vite + TypeScript)
│   ├── src/
│   │   ├── components/
│   │   │   └── analysis/        # Modular Dashboard Cards & Visualizations
│   │   ├── constants/           # File size & MIME constants
│   │   ├── pages/               # AnalyzePage (Upload & Dashboard Shell)
│   │   ├── schemas/             # Client Zod upload form schemas
│   │   ├── services/            # Axios instance & upload services
│   │   ├── types/               # TypeScript interfaces (ResumeAnalysis, etc.)
│   │   ├── utils/               # File formatters & client validation
│   │   ├── App.tsx              # React Router setup
│   │   └── main.tsx
│   ├── package.json
│   └── tsconfig.json
│
├── server/                      # Node.js Express API Server
│   ├── src/
│   │   ├── config/              # Zod environment variable parser (env.ts)
│   │   ├── controllers/         # Thin controllers (health, analysis)
│   │   ├── middleware/          # Multer upload, rate limiter, errors, 404
│   │   ├── routes/              # Express router endpoints
│   │   ├── services/            # pdf.service.ts, analysis.service.ts
│   │   │   └── ai/              # ai.service.ts, ai.types.ts, prompt.builder.ts
│   │   ├── types/               # Server-side TypeScript interfaces
│   │   ├── utils/               # ApiError class
│   │   ├── validators/          # Zod input & AI output validators
│   │   ├── app.ts               # Express application entry
│   │   └── server.ts            # Server listener
│   ├── package.json
│   └── tsconfig.json
│
├── .env.example                 # Environment configuration template
├── .gitignore
├── README.md                    # Project documentation
└── package.json                 # Workspace root scripts
```

---

## ⚡ Quick Start & Local Setup

From the project root, the two commands that do all of it: `npm run setup` then
`npm run dev:all` (API and client together, each on its own port).

### 1. Prerequisites
- Node.js 20 or newer installed on your machine (`engines` in `package.json` enforces it).
- An AI API key (e.g., Google Gemini API Key).

### 2. Environment Setup
Copy `.env.example` to `server/.env` (or root `.env`):
```bash
cp .env.example server/.env
```

Fill in your configuration:
```env
PORT=5102
NODE_ENV=development
CLIENT_URL=http://localhost:3102

AI_API_KEY=
AI_MODEL=gemini-3.6-flash
AI_TIMEOUT_MS=30000
AI_MAX_RESUME_CHARS=40000
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=10
TRUST_PROXY=0
```

`AI_API_KEY` is optional. Leave it empty and the API still analyzes a resume: it
falls back to the offline analysis described below, which needs no account and no
network. The response says which engine ran in `data.engine` (`local` or
`gemini`).

### 3. Install Dependencies & Build
From the workspace root:
```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 4. Run Locally
Start backend server:
```bash
cd server
npm run dev
```

In a second terminal, start frontend client:
```bash
cd client
npm run dev
```
Open `http://localhost:3102` in your browser to start analyzing resumes!

---

## 🔌 API Documentation

### 1. Health Check
- **Endpoint**: `GET /api/health`
- **Response**:
```json
{
  "success": true,
  "message": "API is healthy"
}
```

### 2. Resume & Job Description Analysis
- **Endpoint**: `POST /api/analysis`
- **Content-Type**: `multipart/form-data`
- **Fields**:
  - `resume`: PDF file (max 5 MB)
  - `jobDescription`: Target job description text (min 10 chars, max 10,000 chars)
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "message": "Resume analysis completed successfully.",
  "data": {
    "fileName": "resume.pdf",
    "fileSize": 363929,
    "mimeType": "application/pdf",
    "analysis": {
      "summary": "Candidate shows strong experience in full-stack web development...",
      "skills": [
        {
          "name": "React",
          "category": "Frontend",
          "evidence": "Built responsive dashboards using React and Vite"
        }
      ],
      "relevantExperience": [
        {
          "title": "Senior Software Engineer",
          "company": "Tech Corp",
          "relevance": "Direct alignment with required Node.js & React stack",
          "evidence": "Architected microservices handling high traffic"
        }
      ],
      "jobRequirements": [
        {
          "requirement": "5+ years of TypeScript experience",
          "importance": "high"
        }
      ],
      "matchingAreas": [
        {
          "area": "Full Stack Web Architecture",
          "explanation": "Resume demonstrates extensive work with Express and React."
        }
      ],
      "missingSkills": [
        {
          "skill": "AWS Serverless / Lambda",
          "importance": "medium",
          "explanation": "Role requires cloud deployment experience not explicitly listed in resume."
        }
      ],
      "resumeImprovements": [
        {
          "section": "Experience",
          "suggestion": "Quantify backend performance metrics (e.g. latency reductions)."
        }
      ],
      "interviewTopics": [
        "Explain strategies for optimizing React component rendering and state management."
      ],
      "learningAreas": [
        {
          "topic": "AWS Cloud Practitioner / Serverless",
          "reason": "Bridging this cloud gap will make your profile ideal for senior roles."
        }
      ],
      "heuristicMatchScore": 82
    }
  }
}
```

- **Error Response (400 / 429 / 502 / 504)**:
```json
{
  "success": false,
  "error": {
    "code": "INVALID_FILE_TYPE",
    "message": "Only PDF files are supported."
  }
}
```

---

## 🧪 Tests

```bash
cd server
npm test        # vitest + supertest, 29 tests in 5 files
```

`tests/pdf.test.ts` exercises the PDF extraction directly: a text-based PDF
yields its text, a scanned PDF with no text layer is refused with `PDF_NO_TEXT`,
and a file that is not a PDF raises the controlled error rather than a crash.
`tests/api.test.ts` drives the HTTP surface: the health route, a request with no
file, a `.txt` upload refused with `INVALID_FILE_TYPE`, a real PDF analyzed end
to end with the offline engine, and the shared 404 shape.
`tests/local-ai.test.ts` covers the offline engine on its own: skills found on
both sides, a skill the job description asks for and the resume never mentions,
a partial match, case-insensitive matching that does not credit `JavaScript`
for `Java`, the quoted evidence line, and the same output on every run.
`tests/rate-limit.test.ts` drives the limiter with a tiny window: the allowed
calls, the 429 with its `Retry-After`, a fresh window afterwards, and a forged
`X-Forwarded-For` that must not buy a new bucket.
`tests/ai-provider.test.ts` stands in a fake `fetch` for the model client: a
provider that never answers becomes a 504, an error status a 502 without the
provider body, a reply that is not JSON and an empty reply are refused, a long
resume is cut to `AI_MAX_RESUME_CHARS`, and no key at all is a configuration
error. `tests/pdf.test.ts` also checks that the resume text never reaches the
log.

No database, Docker or hosted service is involved; the suite needs nothing but
`npm install`.

## 🧠 The two engines

`src/services/ai/local-ai.service.ts` is the offline engine. It reads the resume
text, looks for the skills the job description names, and reports what matched,
what is missing and the line it found each skill on. It only compares names, so
it makes no claim about seniority or quality, and it invents nothing.

With `AI_API_KEY` set, `GeminiAIService` sends the resume and the job description
to the configured model and validates the reply against the response schema. The
call has a deadline (`AI_TIMEOUT_MS`, 30 seconds by default, answering 504
`AI_TIMEOUT` when it passes), and the resume is cut to `AI_MAX_RESUME_CHARS`
characters first, because a 5 MB PDF can hold far more text than one model call
should read. The offline engine reads the whole document, since comparing skill
names costs nothing.
The offline engine stays in the code as the baseline and as the path the tests
use, so the project runs with one command and no account.

## 🔒 Security & Privacy Considerations

1. **In-Memory Buffer Processing**: Uploaded PDF resumes are processed exclusively in memory buffers (`multer.memoryStorage()`). Resumes are never saved to disk or written to a database, and the logs carry the text length only, never the text.
2. **Untrusted Input Handling**: Rigorous MIME type and extension validation preventing malicious file uploads.
3. **No Credential Exposure**: AI API keys reside strictly on the backend server in environment variables.
4. **Rate Limiting**: Analysis requests are limited per caller (`RATE_LIMIT_MAX` per `RATE_LIMIT_WINDOW_MS`, 10 per 15 minutes by default) with `X-RateLimit-*` and `Retry-After` headers. The bucket is keyed on the address Express resolved, never on a header the client controls; behind a proxy, set `TRUST_PROXY` to the number of hops you trust.
5. **Sanitized Errors**: Public error responses present clean domain error messages without revealing internal stack traces.

---

## ⚖️ AI Disclaimer & Limitations

- The analysis produced by this application is **AI-generated output intended strictly for resume enhancement and candidate self-preparation**.
- The `heuristicMatchScore` is an **AI-calculated heuristic** based on keyword overlap and requirement alignment. It is **NOT an objective hiring score or prediction of hiring probability**.
- The AI does not invent experience or credentials not present in the uploaded document.

---

## 📄 License
ISC License
