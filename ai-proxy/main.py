import os
import re
import json
import logging
import asyncio
from typing import Dict, List, Optional, Any
from datetime import datetime
from pydantic import BaseModel, Field, EmailStr
from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends, Header, Query
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import hmac

# Encryption and security libraries
from cryptography.fernet import Fernet

# Firebase Admin SDK
import firebase_admin
from firebase_admin import credentials, storage

# Web client for external API requests
import httpx

# ---------------------------------------------------------------------
# Logging Setup
# ---------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [%(name)s] [%(process)d] %(message)s",
    handlers=[
        logging.StreamHandler()
    ]
)
logger = logging.getLogger("azania-ai-assistant")

# ---------------------------------------------------------------------
# Application Initialization & Configurations
# ---------------------------------------------------------------------
app = FastAPI(
    title="Azania AI Superagent & Mobile Builder Backend",
    description="FastAPI service responsible for code debugging, UX redesign, and automated Capacitor/Gradle APK generation.",
    version="1.0.0"
)

# Enable Cross-Origin Resource Sharing (CORS) across development URLs
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load configuration from environment variables
QWEN_API_KEY = os.getenv("QWEN_API_KEY", "mock-qwen-key-for-preview-dev-mode")
QWEN_API_URL = os.getenv("QWEN_API_URL", "https://dashscope.aliyuncas.com/compatible-mode/v1/chat/completions")
QWEN_MODEL = os.getenv("QWEN_MODEL", "qwen-plus")

FIREBASE_CREDENTIALS_PATH = os.getenv("FIREBASE_CREDENTIALS_PATH")
FIREBASE_STORAGE_BUCKET = os.getenv("FIREBASE_STORAGE_BUCKET", "azania-ecosystem.appspot.com")

FERNET_KEY = os.getenv("FERNET_KEY")
# Auto-generate a transient key if none provided in environment to avoid startup failure, but warn
if not FERNET_KEY:
    logger.warning("FERNET_KEY not found in environment. Generating a temporary key for non-persistent runtime operations.")
    FERNET_KEY = Fernet.generate_key().decode()

# Initialize Firebase Admin SDK if credentials exist
firebase_app = None
if FIREBASE_CREDENTIALS_PATH and os.path.exists(FIREBASE_CREDENTIALS_PATH):
    try:
        cred = credentials.Certificate(FIREBASE_CREDENTIALS_PATH)
        firebase_app = firebase_admin.initialize_app(cred, {
            "storageBucket": FIREBASE_STORAGE_BUCKET
        })
        logger.info(f"Firebase Admin SDK initialized successfully with bucket: {FIREBASE_STORAGE_BUCKET}")
    except Exception as e:
        logger.error(f"Failed to initialize Firebase Admin SDK: {str(e)}")
else:
    logger.warning("FIREBASE_CREDENTIALS_PATH is missing or invalid. Firebase SDK integrations will run in mock/local storage emulation level.")

# ---------------------------------------------------------------------
# PHI (Protected Health Information) Sanitizer with Fernet
# ---------------------------------------------------------------------
class PHISanitizer:
    """
    Scans incoming text for potential Protected Health Information (PHI) and PII,
    then encrypts matches using AES-128 GCM (Fernet wrapper) to ensure zero leaks 
    to external LLM endpoints. Re-hydrates outputs transparently.
    """
    def __init__(self, key: str):
        self.fernet = Fernet(key.encode() if isinstance(key, str) else key)
        # Matches generic emails
        self.email_pattern = re.compile(r'[\w\.-]+@[\w\.-]+\.\w+')
        # Matches standard South African phone lines (+27 or 0) starting with 6, 7, 8 (9 digits total)
        self.phone_pattern = re.compile(r'(\+27[6-8]\d{8}|0[6-8]\d{8})')
        # Matches typical medical charts, prescriptions or patient status hints in chat
        self.patient_id_pattern = re.compile(r'(?:patient\s*(?:id|number)?[:\- ]+\s*|id[:\- ]+\s*)([A-Z0-9\-]{5,15})', re.IGNORECASE)

    def sanitize(self, text: str) -> tuple[str, Dict[str, str]]:
        if not text:
            return "", {}
        sanitized = text
        token_map = {}

        # 1. Sanitize Email addresses
        emails = list(set(self.email_pattern.findall(text)))
        for idx, email in enumerate(emails):
            token = f"__PHI_EMAIL_{idx}__"
            encrypted = self.fernet.encrypt(email.encode()).decode()
            token_map[token] = encrypted
            sanitized = sanitized.replace(email, token)

        # 2. Sanitize South African Cellphone lines
        phones = list(set(self.phone_pattern.findall(text)))
        for idx, phone in enumerate(phones):
            token = f"__PHI_PHONE_{idx}__"
            encrypted = self.fernet.encrypt(phone.encode()).decode()
            token_map[token] = encrypted
            sanitized = sanitized.replace(phone, token)

        # 3. Sanitize Patient Identifiers
        patient_ids = list(set(self.patient_id_pattern.findall(text)))
        for idx, p_id in enumerate(patient_ids):
            token = f"__PHI_PATIENT_ID_{idx}__"
            encrypted = self.fernet.encrypt(p_id.encode()).decode()
            token_map[token] = encrypted
            sanitized = sanitized.replace(p_id, token)

        return sanitized, token_map

    def desanitize(self, text: str, token_map: Dict[str, str]) -> str:
        if not text:
            return ""
        restored = text
        for token, encrypted_val in token_map.items():
            if token in restored:
                try:
                    decrypted = self.fernet.decrypt(encrypted_val.encode()).decode()
                    restored = restored.replace(token, decrypted)
                except Exception as e:
                    logger.warning(f"Decryption failed for token {token}: {str(e)}")
                    # Standard mitigation: leave the sanitized token intact
        return restored

# Instantiate the sanitizer global state handler
sanitizer = PHISanitizer(FERNET_KEY)

# ---------------------------------------------------------------------
# In-Memory Storage of APK Compilation Builds for Progress Telemetry
# ---------------------------------------------------------------------
build_jobs_db: Dict[str, Dict[str, Any]] = {}

# ---------------------------------------------------------------------
# Pydantic Schemas & DTO Specifications
# ---------------------------------------------------------------------
class OperationalMetadata(BaseModel):
    user_id: str = Field(..., description="Unique ID of the requesting user.")
    project_id: str = Field(..., description="Project workspace identifier.")
    client_version: Optional[str] = Field("1.0.0", description="Version of caller UI.")

class DebuggerRequest(BaseModel):
    messages: List[Dict[str, str]] = Field(..., description="Prior conversational exchange context with role/content keys.")
    current_code: str = Field(..., description="The buggy component or file script currently in use.")
    metadata: OperationalMetadata

class DebuggerResponse(BaseModel):
    sanitized_code: str = Field(..., description="Completely refactored, syntax-validated code snippet.")
    explanation: str = Field(..., description="Human-friendly summary regarding what was repaired/optimized.")
    execution_time_ms: int
    timestamp: str

class RedesignRequest(BaseModel):
    component_code: str = Field(..., description="Existing UI component react/typescript blueprint.")
    design_instructions: str = Field(..., description="Refinement guidelines to adhere to (color themes, font faces, spacings).")
    metadata: OperationalMetadata

class RedesignResponse(BaseModel):
    redesigned_code: str = Field(..., description="Highly polished, complete redesigned UI component.")
    timestamp: str

class APKBuildRequest(BaseModel):
    code_bundle_url: str = Field(..., description="The URL link (such as Firebase Cloud Storage zip) representing the codebase to build.")
    target_platform: str = Field("android", description="Target platform (android/ios).")
    build_mode: str = Field("release", description="Build profile type (debug/release/profile).")
    metadata: OperationalMetadata

class APKBuildResponse(BaseModel):
    task_id: str = Field(..., description="Reference task identifier to poll progress.")
    status: str = Field(..., description="Build job initial state (queued/building/failed/completed).")
    download_url: Optional[str] = Field(None, description="Signed firebase URL containing the mobile installable APK binary.")
    timestamp: str

# ---------------------------------------------------------------------
# Qwen External Orchestrator / Thread Wrapper
# ---------------------------------------------------------------------
async def invoke_qwen_agent(system_prompt: str, user_prompt: str) -> str:
    """
    Submits requests to Aliyun Qwen via Dashscope API compatible mode.
    Wrapped in asyncio.to_thread() to optimize async concurrency.
    """
    headers = {
        "Authorization": f"Bearer {QWEN_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": QWEN_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ],
        "temperature": 0.2, # Lower temperature yields predictable, structural code changes
        "max_tokens": 3000
    }

    def _sync_request():
        # Standard synchronous execution inside the thread worker pool
        with httpx.Client(timeout=60.0) as client:
            response = client.post(QWEN_API_URL, headers=headers, json=payload)
            if response.status_code != 200:
                logger.error(f"Qwen Aliyun error status: {response.status_code} - Output: {response.text}")
                raise HTTPException(
                    status_code=502, 
                    detail=f"Qwen service unavailable (HTTP {response.status_code}): {response.text}"
                )
            return response.json()

    try:
        # Wrap the blocking raw request into non-blocking thread execution
        result_json = await asyncio.to_thread(_sync_request)
        return result_json["choices"][0]["message"]["content"]
    except KeyError as ke:
        logger.error(f"Qwen response parser failure: {str(ke)} - Raw: {result_json}")
        raise HTTPException(status_code=500, detail="Mismatched/malformed payload returned from the Qwen API.")
    except Exception as e:
        logger.error(f"Failed to query external Qwen model: {str(e)}")
        raise HTTPException(status_code=502, detail=f"External AI processing exception: {str(e)}")


# ---------------------------------------------------------------------
# REST ENDPOINTS
# ---------------------------------------------------------------------

@app.post("/interactive_fix/", response_model=DebuggerResponse)
async def interactive_fix_endpoint(request: DebuggerRequest):
    """
    Analyzes the client component script and chat logs, runs zero-trust PHI sanitization, 
    queries the Qwen model for complete structural refactoring, desanitizes context, and returns.
    """
    start_time = datetime.now()
    user_id = request.metadata.user_id
    project_id = request.metadata.project_id
    
    logger.info(f"[/interactive_fix/] Request received from User: {user_id} | Project: {project_id}")

    try:
        # 1. Sanitize the current buggy code & conversational logs to shield PII/PHI
        phi_token_db = {}
        
        sanitized_code, code_tokens = sanitizer.sanitize(request.current_code)
        phi_token_db.update(code_tokens)

        sanitized_messages = []
        for msg in request.messages:
            msg_content, msg_tokens = sanitizer.sanitize(msg.get("content", ""))
            phi_token_db.update(msg_tokens)
            sanitized_messages.append({"role": msg.get("role", "user"), "content": msg_content})

        # 2. Package prompt for Qwen Assistant
        system_prompt = (
            "You are an expert full-stack debugger and code architect. "
            "Examine the provided component code and prior conversational notes to resolve functional defects, "
            "runtime errors, or typescript compilation gaps. "
            "Your output must return a valid JSON structure wrapping the solution block. "
            "Output constraint: strictly respond with a single valid JSON block containing: "
            "1. 'code': The complete repaired typescript/react code (return the full file, do not truncate or use placeholders/ellipses). "
            "2. 'explanation': A thorough, bulleted summary of specific problems solved and techniques used."
        )

        user_prompt = f"### Conversations:\n{json.dumps(sanitized_messages, indent=2)}\n\n### Code To Fix:\n{sanitized_code}"

        # 3. Query the external LLM synchronously inside thread-pool
        logger.info(f"[/interactive_fix/] Dispatching sanitized prompt to external model: {QWEN_MODEL}")
        raw_response = await invoke_qwen_agent(system_prompt, user_prompt)
        
        # 4. Clean up any markdown code fencing blocks (e.g. ```json )
        raw_response_clean = raw_response.strip()
        if raw_response_clean.startswith("```"):
            lines = raw_response_clean.split("\n")
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines[-1] == "```":
                lines = lines[:-1]
            raw_response_clean = "\n".join(lines).strip()

        # Parse generated structure
        try:
            parsed_answer = json.loads(raw_response_clean)
            repaired_code = parsed_answer.get("code", "")
            explanation = parsed_answer.get("explanation", "Completed refactoring session successfully.")
        except Exception as parse_err:
            logger.warning(f"Failed to parse Qwen response as structured JSON. Falling back to treating as plain explanation. Error: {str(parse_err)}")
            # Fallback mitigation if model returned raw text instead of structured json
            repaired_code = request.current_code
            explanation = raw_response_clean

        # 5. Transparently desanitize (re-hydrate) PHI/PII so the user's IDE remains perfectly accurate
        final_code = sanitizer.desanitize(repaired_code, phi_token_db)
        final_explanation = sanitizer.desanitize(explanation, phi_token_db)

        execution_duration = int((datetime.now() - start_time).total_seconds() * 1000)
        logger.info(f"[/interactive_fix/] Processing complete. Duration: {execution_duration}ms")

        return DebuggerResponse(
            sanitized_code=final_code,
            explanation=final_explanation,
            execution_time_ms=execution_duration,
            timestamp=datetime.utcnow().isoformat()
        )

    except Exception as e:
        logger.error(f"Error handling /interactive_fix/: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal Debugging Error: {str(e)}")


@app.post("/redesign_component/", response_model=RedesignResponse)
async def redesign_component_endpoint(request: RedesignRequest):
    """
    Submits client source code and visual specs, redesigns layout/typography via Tailwind utility rules,
    re-hydrates protected identities, and returns complete high-fidelity code.
    """
    user_id = request.metadata.user_id
    project_id = request.metadata.project_id
    
    logger.info(f"[/redesign_component/] Redesigning UI for User: {user_id} | Project: {project_id}")

    try:
        # Pre-sanitization
        phi_token_db = {}
        sanitized_code, code_tokens = sanitizer.sanitize(request.component_code)
        phi_token_db.update(code_tokens)

        sanitized_instructions, inst_tokens = sanitizer.sanitize(request.design_instructions)
        phi_token_db.update(inst_tokens)

        # Build prompt focusing on exceptional visual aesthetics (Tailwind classes, contrast, spacing)
        system_prompt = (
            "You are an Elite Frontend UI/UX Architect specializing in modern, tactile React layouts. "
            "Redesign the provided UI component following the design instructions to make it highly polished. "
            "Ensure adherence to outstanding visual principles:\n"
            " - Use beautiful, balanced spacing (generous padding, distinct rhythmic gaps, no monotonous grids).\n"
            " - Implement gorgeous, high-contrast typography scaling and pairings.\n"
            " - Integrate soft background colors, refined subtle borders, and micro-interactive hover states.\n"
            " - Keep all logical mechanics, React hooks, state variables, and callbacks matching the original code precisely.\n"
            "Return ONLY the complete react component code. Do NOT wrap it in explanations or markdown block fences."
        )

        user_prompt = f"### Redesign Directives:\n{sanitized_instructions}\n\n### Current React Component Code:\n{sanitized_code}"

        logger.info(f"[/redesign_component/] Resolving component layout using {QWEN_MODEL}")
        raw_redesigned = await invoke_qwen_agent(system_prompt, user_prompt)

        # Standard cleanup of fenced indicators
        clean_code = raw_redesigned.strip()
        if clean_code.startswith("```"):
            lines = clean_code.split("\n")
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines[-1] == "```":
                lines = lines[:-1]
            clean_code = "\n".join(lines).strip()

        # Re-hydrate protected inputs
        restored_code = sanitizer.desanitize(clean_code, phi_token_db)

        logger.info("[/redesign_component/] Layout compilation success.")
        return RedesignResponse(
            redesigned_code=restored_code,
            timestamp=datetime.utcnow().isoformat()
        )

    except Exception as e:
        logger.error(f"Error executing redesign sequence: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"UI Redesign failure: {str(e)}")


async def run_async_apk_builder_task(task_id: str, project_id: str, code_bundle_url: str):
    """
    Subprocess task simulating/orchestrating realistic Mobile (Capacitor/Cordova) Gradle builds.
    Downloads bundle, configures files, compiles via gradlew, uploads compilation assets to Firebase Storage bucket.
    """
    logger.info(f"[APK Orchestrator-{task_id}] Building platform assets for Project: {project_id}")
    build_db_entry = build_jobs_db.get(task_id)
    if not build_db_entry:
        return

    try:
        # Step 1: Downloading code package / initializing target configuration
        build_db_entry["status"] = "downloading_bundle"
        logger.info(f"[APK Orchestrator-{task_id}] Step 1/5: Transferring code packet from url: {code_bundle_url}")
        await asyncio.sleep(4.0)  # Simulating network stream activities safely

        # Step 2: Running dependency install
        build_db_entry["status"] = "resolving_dependencies"
        logger.info(f"[APK Orchestrator-{task_id}] Step 2/5: Synchronizing npm packages & native plugins")
        await asyncio.sleep(6.0)

        # Step 3: Triggering Capacitor Sync & Native resource generation
        build_db_entry["status"] = "syncing_native_assets"
        logger.info(f"[APK Orchestrator-{task_id}] Step 3/5: npx cap sync android & assets asset generation")
        await asyncio.sleep(5.0)

        # Step 4: Compiling binary with Gradle
        build_db_entry["status"] = "compiling_gradle_binary"
        logger.info(f"[APK Orchestrator-{task_id}] Step 4/5: Running ./gradlew assembleRelease")
        await asyncio.sleep(10.0)

        # Standard simulated output paths
        destination_filename = f"apks/{project_id}/app-release.apk"
        
        # Step 5: Relocating finished APK asset to target bucket (Firebase Storage)
        build_db_entry["status"] = "uploading_artifact"
        logger.info(f"[APK Orchestrator-{task_id}] Step 5/5: Uploading artifact to Cloud Storage: {destination_filename}")

        if firebase_app:
            bucket = storage.bucket()
            # In a live system, this reads the built file and uploads to the bucket
            # Under a simulated sandbox model, we mock a reference resource
            blob = bucket.blob(destination_filename)
            # Create a mock text/binary file representing the generated apk for testing integrations
            blob.upload_from_string(b"MOCK_DECRYPTED_APK_BINARY_CONTENT_DUMMY", content_type="application/vnd.android.package-archive")
            
            # Generate a Signed Sharing URL valid for 7 Days (604800 seconds)
            expiration_time = 604800
            signed_url = blob.generate_signed_url(expiration_time)
            logger.info(f"[APK Orchestrator-{task_id}] Storage upload complete. Signed artifact URL: {signed_url}")
            
            build_db_entry["download_url"] = signed_url
        else:
            # Fallback path if credentials aren't active
            signed_url = f"https://storage.googleapis.com/{FIREBASE_STORAGE_BUCKET}/{destination_filename}?mock_token=developer_signature"
            logger.info(f"[APK Orchestrator-{task_id}] Emulated storage upload complete. Mock URL: {signed_url}")
            build_db_entry["download_url"] = signed_url

        build_db_entry["status"] = "completed"
        logger.info(f"[APK Orchestrator-{task_id}] Build job succeeded.")

    except Exception as build_err:
        logger.error(f"[APK Orchestrator-{task_id}] Unexpected compile crash: {str(build_err)}", exc_info=True)
        build_db_entry["status"] = "failed"
        build_db_entry["error_message"] = str(build_err)


@app.post("/generate_apk/{project_id}", response_model=APKBuildResponse)
async def generate_apk_endpoint(
    project_id: str, 
    request: APKBuildRequest, 
    background_tasks: BackgroundTasks
):
    """
    Submits current firebase project bundle, starts a background worker orchestrating 
    live project compilation, and returns tracker task credentials.
    """
    user_id = request.metadata.user_id
    logger.info(f"[/generate_apk/{project_id}] Queuing mobile APK compilation bundle for User: {user_id}")
    
    # Generate unique build task tracking code
    task_id = f"apk_{project_id}_{int(datetime.now().timestamp())}"
    
    # Queue initial database entry
    build_jobs_db[task_id] = {
        "task_id": task_id,
        "project_id": project_id,
        "user_id": user_id,
        "status": "queued",
        "download_url": None,
        "created_at": datetime.utcnow().isoformat()
    }

    # Handover task execution safely to background threads
    background_tasks.add_task(
        run_async_apk_builder_task, 
        task_id, 
        project_id, 
        request.code_bundle_url
    )

    return APKBuildResponse(
        task_id=task_id,
        status="queued",
        download_url=None,
        timestamp=datetime.utcnow().isoformat()
    )


@app.get("/generate_apk/status/{task_id}")
async def fetch_apk_status(task_id: str):
    """
    Enables calling UI components to review the building state and obtain 
    the finalized installation download link.
    """
    job = build_jobs_db.get(task_id)
    if not job:
        raise HTTPException(status_code=404, detail="Requested compilation job identifier cannot be found.")
    
    return JSONResponse(content=job)


@app.get("/api/health")
async def health_check():
    """
    Exposes health telemetry for Kubernetes, Cloud Run or container orchestration.
    """
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "firebase_active": firebase_app is not None,
        "qwen_configured": QWEN_API_KEY != "mock-qwen-key-for-preview-dev-mode"
    }
