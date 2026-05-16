"""
AI Agent service for py_learning.
Runs on port 8001, separate from the code executor (port 8000).

Supports multiple AI providers: anthropic, openai, google
Provider and API key are passed per-request from the frontend.
Student context is stored as .md files (one per student/course).
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pathlib import Path
from datetime import datetime
import json, re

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


# ─── Modelos ────────────────────────────────────────────────────────────────

class AnalyzeErrorRequest(BaseModel):
    provider: str          # "anthropic" | "openai" | "google"
    api_key: str
    user_id: int
    course_id: int
    code: str
    error: str
    exercise_context: str  # enunciado del ejercicio
    submodule: str         # nombre del submódulo

class GenerateExerciseRequest(BaseModel):
    provider: str
    api_key: str
    user_id: int
    course_id: int
    topic: str
    difficulty: str        # "facil" | "intermedio" | "dificil"
    exercise_type: str     # "escribir" | "interpretar"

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
    if path.exists():
        return path.read_text(encoding="utf-8")
    return ""


def initialize_context(user_id: int, course_id: int) -> str:
    """Crea el archivo de contexto inicial para un estudiante/curso."""
    now = datetime.now().isoformat(timespec="seconds")
    content = f"""---
student_id: {user_id}
course_id: {course_id}
created: {now}
last_updated: {now}
total_sessions: 0
---

# Perfil de Aprendizaje del Estudiante

## Evaluación de Habilidades
| Habilidad | Nivel | Errores Cometidos |
|-----------|-------|-------------------|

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


def append_session_to_context(
    user_id: int,
    course_id: int,
    exercise: str,
    error: str,
    analysis: str,
    submodule: str,
    updated_skills: str,
    error_patterns: str,
    strengths: str,
    priorities: str,
):
    """Actualiza el archivo .md del estudiante con los datos de la sesión actual."""
    path = get_context_path(user_id, course_id)
    content = path.read_text(encoding="utf-8") if path.exists() else initialize_context(user_id, course_id)

    now = datetime.now().isoformat(timespec="seconds")
    now_readable = datetime.now().strftime("%Y-%m-%d %H:%M")

    # Actualizar last_updated y total_sessions en el frontmatter
    content = re.sub(r"last_updated: .+", f"last_updated: {now}", content)
    def inc_sessions(m):
        n = int(m.group(1)) + 1
        return f"total_sessions: {n}"
    content = re.sub(r"total_sessions: (\d+)", inc_sessions, content)

    # Reemplazar secciones dinámicas
    if updated_skills:
        skills_block = f"## Evaluación de Habilidades\n{updated_skills}"
        content = re.sub(
            r"## Evaluación de Habilidades\n[\s\S]*?(?=\n## )",
            skills_block + "\n",
            content,
        )

    if error_patterns:
        patterns_block = f"## Patrones de Error Detectados\n{error_patterns}"
        content = re.sub(
            r"## Patrones de Error Detectados\n[\s\S]*?(?=\n## )",
            patterns_block + "\n",
            content,
        )

    if strengths:
        strengths_block = f"## Fortalezas Identificadas\n{strengths}"
        content = re.sub(
            r"## Fortalezas Identificadas\n[\s\S]*?(?=\n## |\Z)",
            strengths_block + "\n",
            content,
        )

    if priorities:
        priorities_block = f"## Áreas de Mejora Prioritarias\n{priorities}"
        content = re.sub(
            r"## Áreas de Mejora Prioritarias\n[\s\S]*?(\Z)",
            priorities_block + "\n",
            content,
        )

    # Agregar entrada de sesión
    session_entry = f"""
### Sesión {now_readable} — {submodule}
- **Ejercicio**: {exercise}
- **Error encontrado**: `{error[:200]}`
- **Análisis IA**: {analysis}
"""
    content = content.replace(
        "## Historial de Sesiones\n",
        "## Historial de Sesiones\n" + session_entry,
    )

    path.write_text(content, encoding="utf-8")


# ─── Llamadas a proveedores de IA ───────────────────────────────────────────

def call_anthropic(api_key: str, system_prompt: str, user_prompt: str) -> str:
    try:
        import anthropic
        client = anthropic.Anthropic(api_key=api_key)
        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=2048,
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
        )
        return message.content[0].text
    except ImportError:
        raise HTTPException(503, "Instala 'anthropic': pip install anthropic")
    except Exception as e:
        raise HTTPException(400, f"Error Anthropic: {str(e)}")


def call_openai(api_key: str, system_prompt: str, user_prompt: str) -> str:
    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)
        resp = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            max_tokens=2048,
        )
        return resp.choices[0].message.content
    except ImportError:
        raise HTTPException(503, "Instala 'openai': pip install openai")
    except Exception as e:
        raise HTTPException(400, f"Error OpenAI: {str(e)}")


def call_google(api_key: str, system_prompt: str, user_prompt: str) -> str:
    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel(
            model_name="gemini-2.0-flash",
            system_instruction=system_prompt,
        )
        resp = model.generate_content(user_prompt)
        return resp.text
    except ImportError:
        raise HTTPException(503, "Instala 'google-generativeai': pip install google-generativeai")
    except Exception as e:
        raise HTTPException(400, f"Error Google: {str(e)}")


def call_provider(provider: str, api_key: str, system_prompt: str, user_prompt: str) -> str:
    if provider == "anthropic":
        return call_anthropic(api_key, system_prompt, user_prompt)
    elif provider == "openai":
        return call_openai(api_key, system_prompt, user_prompt)
    elif provider == "google":
        return call_google(api_key, system_prompt, user_prompt)
    else:
        raise HTTPException(400, f"Proveedor desconocido: {provider}. Usa 'anthropic', 'openai' o 'google'.")


# ─── Endpoints ──────────────────────────────────────────────────────────────

@app.post("/api/ai/analyze-error")
async def analyze_error(req: AnalyzeErrorRequest):
    """
    Analiza el error del estudiante y actualiza su contexto.
    Devuelve: ubicación exacta del error, explicación y sugerencias.
    """
    context = read_context(req.user_id, req.course_id)
    if not context:
        context = initialize_context(req.user_id, req.course_id)

    system_prompt = """Eres un tutor experto en Python para estudiantes principiantes.
Tu objetivo es analizar errores de código de manera clara, precisa y empática.
Siempre respondes en español con JSON estructurado exactamente como se te pide.
Sé específico sobre la línea del error y la causa exacta."""

    user_prompt = f"""Analiza este error de un estudiante y responde SOLO con JSON válido.

## Contexto del estudiante (historial de aprendizaje):
{context}

## Ejercicio actual:
{req.exercise_context}

## Submódulo:
{req.submodule}

## Código del estudiante:
```python
{req.code}
```

## Error obtenido:
{req.error}

Responde ÚNICAMENTE con este JSON (sin texto extra):
{{
  "error_location": "Línea X: descripción exacta de dónde está el error",
  "error_type": "tipo de error (ej: NameError, SyntaxError)",
  "explanation": "Explicación clara y simple del por qué ocurre este error",
  "hint": "Pista concreta para corregirlo sin dar la solución directa",
  "corrected_concept": "Concepto Python que el estudiante debe reforzar",
  "session_analysis": "Análisis breve de esta sesión para el contexto del estudiante",
  "updated_skills": "Tabla markdown actualizada de habilidades del estudiante basada en TODO el historial + este error",
  "error_patterns": "Lista markdown actualizada de patrones de error del estudiante",
  "strengths": "Lista markdown de fortalezas identificadas del estudiante",
  "priorities": "Lista numerada markdown de áreas de mejora prioritarias"
}}"""

    raw = call_provider(req.provider, req.api_key, system_prompt, user_prompt)

    # Extraer JSON aunque haya texto alrededor
    match = re.search(r'\{[\s\S]*\}', raw)
    if not match:
        raise HTTPException(500, "El modelo no devolvió JSON válido")

    try:
        data = json.loads(match.group())
    except json.JSONDecodeError:
        raise HTTPException(500, "Error parseando respuesta del modelo")

    # Actualizar contexto del estudiante
    append_session_to_context(
        user_id=req.user_id,
        course_id=req.course_id,
        exercise=req.exercise_context[:100],
        error=req.error,
        analysis=data.get("session_analysis", ""),
        submodule=req.submodule,
        updated_skills=data.get("updated_skills", ""),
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
    """
    Genera un ejercicio personalizado basado en las debilidades del estudiante.
    """
    context = read_context(req.user_id, req.course_id)

    system_prompt = """Eres un experto en diseño de ejercicios pedagógicos para enseñar Python.
Creas ejercicios específicamente adaptados a las debilidades detectadas del estudiante.
Respondes SOLO con JSON válido en el formato exacto que se te pide.
Los ejercicios son en español, claros y con dificultad adecuada al nivel del estudiante."""

    user_prompt = f"""Genera un ejercicio de Python personalizado basado en el perfil del estudiante.

## Perfil del estudiante (contexto de aprendizaje):
{context if context else "Estudiante nuevo sin historial."}

## Parámetros del ejercicio:
- Tema: {req.topic}
- Dificultad: {req.difficulty}
- Tipo: {req.exercise_type} ({"el estudiante escribe código" if req.exercise_type == "escribir" else "el estudiante elige una respuesta"})

Crea un ejercicio que ayude al estudiante a superar sus errores más frecuentes.

Responde ÚNICAMENTE con este JSON (sin texto extra):
{{
  "id": 9999,
  "tipo": "{req.exercise_type}",
  "enunciado": "Descripción clara del ejercicio",
  "respuestas_correctas": ["respuesta1"],
  "salida": "salida esperada si es tipo escribir (puede ser null)",
  "pista": "Pista útil si el estudiante falla",
  "objetivo_pedagogico": "Qué habilidad específica refuerza este ejercicio"
}}"""

    raw = call_provider(req.provider, req.api_key, system_prompt, user_prompt)

    match = re.search(r'\{[\s\S]*\}', raw)
    if not match:
        raise HTTPException(500, "El modelo no devolvió JSON válido")

    try:
        exercise = json.loads(match.group())
    except json.JSONDecodeError:
        raise HTTPException(500, "Error parseando ejercicio generado")

    return exercise


@app.get("/api/ai/context/{user_id}/{course_id}")
async def get_context(user_id: int, course_id: int):
    content = read_context(user_id, course_id)
    return ContextResponse(content=content, exists=bool(content))


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai_agent"}
