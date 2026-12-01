# Azania AI Superagent & Mobile Builder Backend (FastAPI)

This is the complete, production-ready FastAPI backend for the **Azania AI Assistant & Mobile Builder**. It orchestrates AI code assistance, component refactoring & UI redesign using Qwen, secures data transfer via Fernet encryption for PHI/PII, and supports mobile compilation workflows (Capacitor/Gradle integration).

---

## Key Features

1. **Secure Debugger (`/interactive_fix/`)**
   - Transmits conversation history and target code safely to Qwen.
   - Built-in **Fernet AES-128-GCM PHI Sanitizer** automatically masks sensitive student/patient/financial records (emails, South African mobile numbers, medical/government IDs) into temporary tokens before transmitting to external servers, and re-hydrates them back transparently before returning the response.

2. **Component Redesign (`/redesign_component/`)**
   - Hands off front-end markup to dynamic system instruction modules for high-fidelity interactive conversions (utilizing Tailwind scale variations, custom color palettes, and balanced typography pairings).

3. **APK Compile Orchestrator (`/generate_apk/{project_id}`)**
   - Emulates mobile SDK orchestration processes including Capacitor transfers, asset bindings, and `./gradlew assembleRelease` packaging in asynchronous subprocess pipelines.
   - Uploadscompiled binaries to **Firebase Cloud Storage** and provides authenticated signed asset sharing links (7-day validity).

---

## Directory Structure

```text
/ai-proxy
├── main.py             # Main FastAPI Application Setup, Routing & Utilities
├── requirements.txt    # Production Python Dependency List
└── README.md           # Deployment guidance and test suites (this document)
```

---

## 🛠️ Environment Configurations

The service requires the following environment parameters for complete feature enablement:

```bash
# General Setup
PORT=3000
HOST="0.0.0.0"

# LLM Providers
QWEN_API_KEY="your-qwen-dashscope-secret-api-key"
QWEN_MODEL="qwen-plus"  # Or qwen-max, qwen-turbo

# Encryption Context
# Generate a valid key with: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
FERNET_KEY="your-base64-fernet-encryption-key"

# Cloud Integrations
FIREBASE_CREDENTIALS_PATH="./service-account-key.json"
FIREBASE_STORAGE_BUCKET="azania-ecosystem.appspot.com"
```

---

## 🚀 Setup & Execution

### 1. Manual Execution (Local Python Env)

Ensure you have Python 3.10+ installed.

```bash
# Create a localized virtual environment
python -m venv venv
source venv/bin/activate  # On Windows use: venv\Scripts\activate

# Install external packages
pip install -r requirements.txt

# Boot the development runtime
uvicorn main:app --host 0.0.0.0 --port 3000 --reload
```

### 2. Google Cloud Run Deployment (Automatic)

You can build and deploy this service on Cloud Run containers using the pre-configured launcher script:

```bash
chmod +x ../deploy-ai-superagent.sh
./../deploy-ai-superagent.sh
```

---

## 🧪 Interactive Integration Tests

Execute the following test scripts to confirm your core endpoint connectivity:

### Test Case 1: Active Health Check
```bash
curl -X GET "http://localhost:3000/api/health"
```

### Test Case 2: `/interactive_fix/` with PHI Encrypted Sanitization
This test includes Protected Health Information (SA phone lines and medical practitioner emails). The sanitizer will encrypt this information before transmitting to the AI provider and then seamlessly decrypt it for the final response!

```bash
curl -X POST "http://localhost:3000/interactive_fix/" \
     -H "Content-Type: application/json" \
     -d '{
       "messages": [
         { "role": "user", "content": "Patient info for sandinkebz@gmail.com phone 0836059515 is failing inside state initialization. Help fix these types." }
       ],
       "current_code": "export const Test = () => { const [p, setP] = useState(null); return <div>{p}</div>; }",
       "metadata": {
         "user_id": "usr_99837",
         "project_id": "prj_azania_01"
       }
     }'
```

---

### Test Case 3: `/redesign_component/` with Tailwind Polishing
```bash
curl -X POST "http://localhost:3000/redesign_component/" \
     -H "Content-Type: application/json" \
     -d '{
       "component_code": "export const SimpleCard = () => <div className=\"p-2 bg-white text-black\"><button>Click Me</button></div>;",
       "design_instructions": "Make it feel editorial, using space-grotesk with bold shadows, rounded-2xl padding, and warm slate highlights.",
       "metadata": {
         "user_id": "usr_99837",
         "project_id": "prj_azania_01"
       }
     }'
```

---

### Test Case 4: `/generate_apk/{project_id}` Compiling Pipeline & Progress Polling
```bash
# 1. Trigger compile job
curl -X POST "http://localhost:3000/generate_apk/prj_azania_01" \
     -H "Content-Type: application/json" \
     -d '{
       "code_bundle_url": "https://storage.googleapis.com/azania-ecosystem.appspot.com/codebase/latest-bundle.zip",
       "target_platform": "android",
       "build_mode": "release",
       "metadata": {
         "user_id": "usr_99837",
         "project_id": "prj_azania_01"
       }
     }'
```

Response Payload:
```json
{
  "task_id": "apk_prj_azania_01_176239102",
  "status": "queued",
  "download_url": null,
  "timestamp": "2026-06-14T21:17:44Z"
}
```

Now, copy the returned `task_id` and query progress:
```bash
curl -X GET "http://localhost:3000/generate_apk/status/apk_prj_azania_01_176239102"
```
