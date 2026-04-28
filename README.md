# Kredent.ai

Kredent.ai is an enterprise-grade AI-driven credit assessment and monitoring platform. It leverages a multi-agent workforce and stateful graph orchestration to automate financial risk analysis, document verification, and real-time user engagement via Web and WhatsApp.

## 🏗 System Architecture

Kredent.ai is built on a modular, event-driven architecture designed for high consistency and low latency in financial decision-making.

### 1. Frontend Web Interface (Next.js 15)
- **Technology:** Next.js 15 (App Router), Tailwind CSS, Lucide React.
- **Key Features:** Server Actions for secure data mutations, real-time credit dashboards, and a robust document upload pipeline.
- **Function:** Serves as the primary administrative and user-facing portal.

### 2. Backend API Service (FastAPI)
- **Technology:** Python 3.11+, Pydantic v2, SQLAlchemy.
- **Key Features:** Asynchronous request handling, JWT-based authentication, and centralized middleware for logging and CORS.
- **Function:** Acts as the gateway between the frontend, the WhatsApp bridge, and the agentic core.

### 3. Agentic State Orchestrator (LangGraph)
- **Technology:** LangChain / LangGraph.
- **Function:** Manages the lifecycle of a credit application. It maintains stateful, cyclic flows ensuring that complex assessments (e.g., risk scoring) can involve Human-in-the-loop (HITL) checkpoints before final approval.

### 4. Multi-Agent Workforce (CrewAI)
- **Technology:** CrewAI, GPT-4o / Claude 3.5 Sonnet.
- **Agents:**
    - **Financial Researcher:** Scrapes web data and public filings.
    - **Risk Analyst:** Performs quantitative analysis on uploaded bank statements.
    - **Compliance Officer:** Validates documents against KYC/AML regulatory standards.

### 5. Vector & Relational Store (PostgreSQL + pgvector)
- **Technology:** PostgreSQL 16 with `pgvector` extension.
- **Function:** Unified storage for relational data (users, applications) and high-dimensional embeddings (PDF chunks) for Retrieval-Augmented Generation (RAG).

### 6. WhatsApp Communication Bridge (Interakt API)
- **Technology:** Interakt WhatsApp Business API.
- **Function:** Webhook-driven interface for sending automated alerts, status updates, and interactive data collection via WhatsApp.

---

## 📊 Data Schema

The system utilizes a hybrid relational-vector schema to support both structured business logic and unstructured document intelligence.

### `users`
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Unique user identifier |
| whatsapp_phone | VARCHAR(20) | Registered phone for Interakt updates |
| email | VARCHAR(255) | Primary contact email |
| kyc_status | ENUM | pending, verified, rejected |
| created_at | TIMESTAMP | Record creation time |

### `credit_applications`
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Unique application identifier |
| user_id | UUID (FK) | Reference to users table |
| risk_score | DECIMAL | AI-calculated creditworthiness score |
| agent_summary | TEXT | Synthesis of agent findings |
| status | VARCHAR(50) | Current state in LangGraph workflow |
| metadata | JSONB | Raw agent logs and intermediate data |

### `document_embeddings`
| Column | Type | Description |
|---|---|---|
| id | UUID (PK) | Unique chunk identifier |
| application_id | UUID (FK) | Reference to application |
| content_chunk | TEXT | Extracted text segment |
| embedding | VECTOR(1536) | OpenAI/Ada vector representation |
| source_type | VARCHAR(50) | e.g., 'bank_statement', 'tax_return' |

### `conversation_history`
| Column | Type | Description |
|---|---|---|
| thread_id | UUID (PK) | LangGraph thread identifier |
| user_id | UUID (FK) | Reference to user |
| state_snapshot | JSONB | Serialized state for HITL resumption |
| last_message | TEXT | The most recent prompt or response |

---

## 🚀 API Endpoints

### WhatsApp Integration
- `POST /api/v1/whatsapp/webhook`
  - Receives messages from Interakt.
  - Triggers the LangGraph orchestrator to process user input.

### Credit Analysis
- `POST /api/v1/analyze-credit`
  - Dispatches the CrewAI workforce.
  - Aggregates findings from Financial Researchers and Risk Analysts.

### Real-time Interaction
- `GET /api/v1/chat/stream`
  - Server-Sent Events (SSE) endpoint.
  - Streams agent thought-process and final answers to the Next.js UI.

### Document Management
- `POST /api/v1/documents/upload`
  - Handles multi-part PDF/Image uploads.
  - Triggers OCR and stores hierarchical chunks in `pgvector`.

### Dashboard Data
- `GET /api/v1/user/dashboard`
  - Returns consolidated credit metrics and active application statuses.

---

## 🛠 Setup & Installation

### Prerequisites
- Docker & Docker Compose
- Python 3.11+
- Node.js 20+
- OpenAI API Key
- Interakt API Credentials

### Environment Configuration
Create a `.env` file in the root directory:
DATABASE_URL=postgresql://user:pass@localhost:5432/kredent
OPENAI_API_KEY=sk-...
INTERAKT_API_KEY=your_key_here
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000

### Backend Setup
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn main:app --reload

### Frontend Setup
cd frontend
npm install
npm run dev

---

## 🛡 Security & Compliance
- **Data Encryption:** AES-256 for document storage.
- **HITL:** No high-risk credit decision is finalized without a human "Approve/Reject" action within LangGraph.
- **Privacy:** SOC2-compliant logging and PII masking in agent prompts.

## 📄 License
Copyright © 2024 Kredent.ai. All rights reserved.