"""
AI Agent service para py_learning — rama local-model.
Usa Ollama con un modelo local (por defecto gemma3:4b / gemma4 si está disponible).
No requiere API key ni conexión a internet.
Corre en el puerto 8001.

Para usar gemma4 cuando esté disponible en Ollama:
  export OLLAMA_MODEL=gemma4
  ollama run gemma4
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
from datetime import datetime
import json, re, os, httpx

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CONTEXTS_DIR = Path(__file__).parent / "student_contexts"
CONTEXTS_DIR.mkdir(exist_ok=True)

# Configuración del modelo local
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
# Cambia a "gemma4" cuando esté disponible: ollama pull gemma4
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma3:4b")


# ─── Modelos ────────────────────────────────────────────────────────────────

class AnalyzeErrorRequest(BaseModel):
    user_id: int
    course_id: int
    code: str
    error: str
    exercise_context: str
    submodule: str

class GenerateExerciseRequest(BaseModel):
    user_id: int
    course_id: int
    topic: str
    difficulty: str
    exercise_type: str

class OllamaConfigRequest(BaseModel):
    model: str
    ollama_url: str = "http://localhost:11434"

class ContextResponse(BaseModel):
    content: str
    exists: bool


# ─── Gestión de contexto del estudiante ─────────────────────────────────────

def get_context_path(user_id: int, course_id: int) -> Path:
    user_dir = CONTEXTS_DIR / str(user_id)
    user_dir.mkdir(exist_ok=True)
    return user_dir / f"course_{course_id}.md"


def read_context(user_id: int, course_id: int) -> str:
    path = get_context_path(user_id, course_id)
    return path.read_text(encoding="utf-8") if path.exists() else ""


def get_compact_context(user_id: int, course_id: int) -> str:
    """Devuelve solo las secciones clave del contexto para no saturar el modelo local."""
    content = read_context(user_id, course_id)
    if not content:
        return "Estudiante nuevo."

    # Extraer solo las secciones más importantes
    sections = []
    for section in ["## Patrones de Error", "## Áreas de Mejora", "## Fortalezas"]:
        match = re.search(rf'{re.escape(section)}.*?(?=\n## |\Z)', content, re.DOTALL)
        if match:
            text = match.group().strip()
            if "_Sin datos" not in text:
                sections.append(text[:300])  # Max 300 chars por sección

    return "\n\n".join(sections) if sections else "Estudiante nuevo."


def initialize_context(user_id: int, course_id: int) -> str:
    now = datetime.now().isoformat(timespec="seconds")
    content = f"""---
student_id: {user_id}
course_id: {course_id}
created: {now}
last_updated: {now}
total_sessions: 0
model: {OLLAMA_MODEL}
---

# Perfil de Aprendizaje

## Patrones de Error Detectados
_Sin datos aún._

## Historial de Sesiones

## Fortalezas Identificadas
_Sin datos aún._

## Áreas de Mejora Prioritarias
_Sin datos aún._
"""
    path = get_context_path(user_id, course_id)
    path.write_text(content, encoding="utf-8")
    return content


def update_context(user_id: int, course_id: int, session_entry: str,
                   error_patterns: str = "", strengths: str = "", priorities: str = ""):
    path = get_context_path(user_id, course_id)
    content = path.read_text(encoding="utf-8") if path.exists() else initialize_context(user_id, course_id)

    now = datetime.now().isoformat(timespec="seconds")
    content = re.sub(r"last_updated: .+", f"last_updated: {now}", content)
    def inc_sessions(m):
        return f"total_sessions: {int(m.group(1)) + 1}"
    content = re.sub(r"total_sessions: (\d+)", inc_sessions, content)

    for section, new_data in [
        ("## Patrones de Error Detectados", error_patterns),
        ("## Fortalezas Identificadas", strengths),
        ("## Áreas de Mejora Prioritarias", priorities),
    ]:
        if new_data:
            content = re.sub(
                rf'{re.escape(section)}\n[\s\S]*?(?=\n## |\Z)',
                f"{section}\n{new_data}\n",
                content,
            )

    content = content.replace(
        "## Historial de Sesiones\n",
        f"## Historial de Sesiones\n{session_entry}\n",
    )
    path.write_text(content, encoding="utf-8")


# ─── Llamada a Ollama ────────────────────────────────────────────────────────

async def call_ollama(prompt: str, system: str = "") -> str:
    """Llama al modelo local via Ollama API."""
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "system": system,
        "stream": False,
        "options": {
            "temperature": 0.3,
            "num_predict": 1024,
        },
    }
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(f"{OLLAMA_URL}/api/generate", json=payload)
            resp.raise_for_status()
            return resp.json()["response"]
    except httpx.ConnectError:
        raise HTTPException(
            503,
            f"No se puede conectar a Ollama en {OLLAMA_URL}. "
            "¿Está corriendo? Ejecuta: ollama serve"
        )
    except httpx.HTTPStatusError as e:
        raise HTTPException(502, f"Error de Ollama: {e.response.text}")


def extract_json(text: str) -> dict:
    match = re.search(r'\{[\s\S]*\}', text)
    if not match:
        raise HTTPException(500, "El modelo no devolvió JSON válido")
    try:
        return json.loads(match.group())
    except json.JSONDecodeError:
        raise HTTPException(500, "Error parseando JSON del modelo")


# ─── Endpoints ──────────────────────────────────────────────────────────────

@app.post("/api/ai/analyze-error")
async def analyze_error(req: AnalyzeErrorRequest):
    """Analiza el error del estudiante con el modelo local."""
    context = get_compact_context(req.user_id, req.course_id)

    system = (
        "Eres un tutor de Python. Analiza errores de código con precisión. "
        "Responde siempre en español con JSON válido exactamente como se pide."
    )

    prompt = f"""Contexto del estudiante: {context}

Ejercicio: {req.exercise_context}
Submódulo: {req.submodule}

Código:
```python
{req.code}
```

Error: {req.error[:500]}

Responde SOLO con este JSON:
{{
  "error_location": "Línea X: descripción exacta",
  "error_type": "tipo de error",
  "explanation": "explicación simple y clara",
  "hint": "pista concreta sin dar la solución",
  "corrected_concept": "concepto Python a reforzar",
  "session_analysis": "análisis breve de esta sesión",
  "error_patterns": "lista markdown de patrones de error del estudiante",
  "strengths": "lista markdown de fortalezas",
  "priorities": "lista numerada de áreas de mejora"
}}"""

    raw = await call_ollama(prompt, system)
    data = extract_json(raw)

    now = datetime.now().strftime("%Y-%m-%d %H:%M")
    session_entry = (
        f"\n### Sesión {now} — {req.submodule}\n"
        f"- **Error**: `{req.error[:150]}`\n"
        f"- **Análisis**: {data.get('session_analysis', '')}\n"
    )

    if not read_context(req.user_id, req.course_id):
        initialize_context(req.user_id, req.course_id)

    update_context(
        req.user_id, req.course_id, session_entry,
        error_patterns=data.get("error_patterns", ""),
        strengths=data.get("strengths", ""),
        priorities=data.get("priorities", ""),
    )

    return {
        "error_location": data.get("error_location"),
        "error_type": data.get("error_type"),
        "explanation": data.get("explanation"),
        "hint": data.get("hint"),
        "corrected_concept": data.get("corrected_concept"),
    }


@app.post("/api/ai/generate-exercise")
async def generate_exercise(req: GenerateExerciseRequest):
    """Genera un ejercicio personalizado con el modelo local."""
    context = get_compact_context(req.user_id, req.course_id)

    system = (
        "Eres un experto en diseño de ejercicios pedagógicos de Python. "
        "Crea ejercicios adaptados al nivel del estudiante. "
        "Responde en español con JSON válido exactamente como se pide."
    )

    prompt = f"""Perfil del estudiante: {context}

Genera un ejercicio de Python:
- Tema: {req.topic}
- Dificultad: {req.difficulty}
- Tipo: {req.exercise_type}

Responde SOLO con este JSON:
{{
  "id": 9999,
  "tipo": "{req.exercise_type}",
  "enunciado": "descripción clara del ejercicio",
  "respuestas_correctas": ["respuesta"],
  "salida": "salida esperada o null",
  "pista": "pista útil"
}}"""

    raw = await call_ollama(prompt, system)
    return extract_json(raw)


@app.get("/api/ai/context/{user_id}/{course_id}")
async def get_context(user_id: int, course_id: int):
    content = read_context(user_id, course_id)
    return ContextResponse(content=content, exists=bool(content))


@app.get("/api/ai/model")
async def get_model_info():
    """Devuelve la configuración del modelo local activo."""
    return {
        "model": OLLAMA_MODEL,
        "ollama_url": OLLAMA_URL,
        "provider": "ollama",
    }


@app.get("/health")
async def health():
    """Verifica que Ollama esté disponible."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{OLLAMA_URL}/api/tags")
            models = [m["name"] for m in resp.json().get("models", [])]
            model_available = any(OLLAMA_MODEL in m for m in models)
            return {
                "status": "ok",
                "ollama": "connected",
                "model": OLLAMA_MODEL,
                "model_available": model_available,
                "available_models": models,
            }
    except Exception as e:
        return {"status": "degraded", "ollama": "unreachable", "error": str(e)}
