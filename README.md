# WorkFlow: AI-Powered Task Accountability & Quality Verification Platform

WorkFlow is a real-time, high-fidelity task auditing and semantic verification platform built for the manufacturing floor of **Plato**, an eco-friendly packaging company. The system ensures operational integrity by automatically auditing worker-submitted shift logs, detecting fraudulent inputs, and synthesising shift-end briefs for operations managers.

---

## 🚀 Key Features

*   **AI Semantic Audit Engine**: Powered by Groq LLM (`llama3-70b-8192`), the system evaluates operator-submitted shift logs against assigned task descriptions, producing a quality score (0–100) and structured rationale.
*   **Velocity-Based Fraud Detection Failsafe**: Prevents copy-pasting or pre-generating logs by measuring the time elapsed between opening a task and submitting it. Submissions of large volumes of text in implausibly short periods (e.g., >50 words in <5 seconds) are automatically flagged and given a score of 0.
*   **Automated Shift Briefing**: Synthesises a concise, professional daily operations report (up to 4 sentences) for managers, highlighting wins, identifying compliance rate metrics, and recommending actionable next steps.
*   **Resilient Fallback Mode**:
    *   **AI Fallback**: A rule-based local mock auditor evaluates quality and checks keywords if the Groq LLM API is unavailable.
    *   **Database Fallback**: Thread-safe in-memory caching (`IN_MEMORY_LOGS`) automatically takes over if the Supabase database is unconfigured or offline.
*   **Multi-Role Presentation Arena**: Includes a split-screen viewport showing a simulated mobile operator interface side-by-side with a real-time manager supervisor dashboard.

---

## 📁 File Structure

The project is organised into two main directories: a FastAPI backend and a Next.js frontend.

```text
/
├── backend/                        # Python FastAPI Web Server
│   ├── .env                        # Configuration file (Groq & Supabase keys)
│   ├── requirements.txt            # Python dependencies (FastAPI, Groq, Supabase, etc.)
│   └── app/
│       ├── __init__.py
│       ├── main.py                 # FastAPI app initialization, CORS, and root routers
│       ├── core/
│       │   ├── config.py           # Environment validation and Supabase setup
│       ├── api/
│       │   ├── routes/
│       │   │   ├── __init__.py
│       │   │   ├── briefing.py     # GET /generate_briefing - Synthesizes manager briefs
│       │   │   ├── logs.py         # POST /evaluate_log & GET /logs - Verification/feed
│       │   │   └── tasks.py        # GET /tasks - Fetches active manufacturing tasks
│       │   └── __init__.py
│       ├── schemas/
│       │   ├── __init__.py
│       │   └── log_schema.py       # Pydantic models for request/response validation
│       └── services/
│           ├── __init__.py
│           └── ai_service.py       # Groq client integration & local mock fallbacks
│
├── frontend/                       # Next.js App Router Interface
│   ├── package.json                # npm dependencies and scripts
│   ├── postcss.config.mjs          # PostCSS configuration
│   ├── tailwind.config.ts          # Tailwind CSS v4 styling configurations
│   ├── tsconfig.json               # TypeScript configurations
│   ├── public/                     # Static assets
│   └── src/
│       └── app/
│           ├── favicon.ico
│           ├── globals.css         # Global CSS style tokens and custom animations
│           ├── layout.tsx          # Main HTML structure and metadata
│           └── page.tsx            # Main application dashboard code (Guest, Worker, Manager views)
```

---

## 🔄 How It Works

```mermaid
sequenceDiagram
    autonumber
    actor Operator as Worker Device
    participant API as FastAPI Backend
    participant Groq as Groq LLM (Llama 3)
    participant DB as Supabase DB

    Operator->>API: Submit Log (Task, Text, Image, Timestamps)
    Note over API: Step 1: Run Velocity Failsafe
    alt Time taken < 5s AND Words > 50
        API->>DB: Store Failed Log (Score: 0, Flagged: True)
        API-->>Operator: Return Fraud Warning
    else Plausible Velocity
        Note over API: Step 2: Semantic Verification
        alt Groq Client Online
            API->>Groq: Request log evaluation & JSON parsing
            Groq-->>API: Return Score, Flag Status, Rationale
        else API Offline / No Key
            API->>API: Execute Local Mock Audit Rules
        end
        Note over API: Step 3: Persistence Pipeline
        alt Supabase Online
            API->>DB: Insert evaluated log record
        else DB Offline
            API->>API: Write to thread-safe in-memory cache
        end
        API-->>Operator: Return Evaluation Score & Rationale
    end
```

### 1. Verification Score Rubric
When a log is submitted, the AI Semantic Auditor evaluates it against these guidelines:
*   **90–100**: Detailed, specific, matches task requirements, includes clear physical metrics.
*   **70–89**: Fully operational, minor descriptive gaps.
*   **50–69**: Partially completed or missing specific data points.
*   **20–49**: Vague or loosely related.
*   **0–19**: Irrelevant, plagiarised, or flagged by velocity checks.

### 2. Shift Briefing Generation
Managers can request an end-of-shift brief. The system pulls all logs submitted within the current UTC day, formats them, and calls the Groq service to generate a concise briefing. If the API is unreachable, the system uses a statistical fallback to summarise the shift health, average scores, and outstanding action items.

---

## ⚙️ Getting Started

### 1. Prerequisites
Ensure you have the following installed on your machine:
*   **Python** (v3.9 or higher)
*   **Node.js** (v18.0 or higher) and **npm**

---

### 2. Backend Setup

Navigate to the `backend` directory:
```bash
cd backend
```

Create a Python virtual environment and activate it:
```bash
# On macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

Install the required dependencies:
```bash
pip install -r requirements.txt
```

Verify your environment configurations in `.env`:
The application is pre-configured with resilient fallbacks, but you can enter your credentials inside `backend/.env`:
*   `GROQ_API_KEY`: Obtain an API key from the [Groq Console](https://console.groq.com).
*   `SUPABASE_URL` / `SUPABASE_KEY`: Obtain credentials from [Supabase Settings](https://supabase.com).

Start the FastAPI application server:
```bash
uvicorn app.main:app --reload --port 8000
```
The backend API will be available at [http://localhost:8000](http://localhost:8000). You can explore the interactive API documentation at [http://localhost:8000/docs](http://localhost:8000/docs).

---

### 3. Frontend Setup

Open a new terminal window and navigate to the `frontend` directory:
```bash
cd frontend
```

Install the node dependencies:
```bash
npm install
```

Start the Next.js development server:
```bash
npm run dev
```
The frontend application will run at [http://localhost:3000](http://localhost:3000).

---

## 🔑 Quick Access Demo Roles

To test the application's end-to-end features, log in via the web browser interface using these credentials:

| Role | Username / Email | Password | Description |
| :--- | :--- | :--- | :--- |
| **Worker (Operator)** | `operator.line3@plato.com` | *(Any)* | Submits shift logs, simulates speech-to-text, uploads images |
| **Manager (Supervisor)** | `manager.ops@plato.com` | *(Any)* | Views compliance metrics, triggers shift briefings, audits logs |
| **Arena (Presentation)** | *(Click Arena Button)* | *N/A* | Displays both mobile operator screen and desktop dashboard |
