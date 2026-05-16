import React, { useState } from "react";

const AI_AGENT_URL = "http://localhost:8001";

/**
 * Panel de feedback del agente IA — rama local-model.
 * No requiere API key. Llama directamente al agente Ollama local.
 */
export default function AIFeedback({
  userId,
  courseId,
  code,
  error,
  exerciseContext,
  submodule,
  difficulty,
  onExerciseGenerated,
}) {
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [generatingExercise, setGeneratingExercise] = useState(false);

  const analyzeError = async () => {
    setLoading(true);
    setFeedback(null);

    try {
      const resp = await fetch(`${AI_AGENT_URL}/api/ai/analyze-error`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          course_id: courseId,
          code,
          error,
          exercise_context: exerciseContext,
          submodule,
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        setFeedback({ error: err.detail || "Error al analizar el código" });
        return;
      }

      setFeedback(await resp.json());
    } catch {
      setFeedback({
        error: "No se pudo conectar con el agente IA local. ¿Está corriendo Ollama y el agente en el puerto 8001?",
      });
    } finally {
      setLoading(false);
    }
  };

  const generateExercise = async () => {
    setGeneratingExercise(true);
    try {
      const resp = await fetch(`${AI_AGENT_URL}/api/ai/generate-exercise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          course_id: courseId,
          topic: feedback?.corrected_concept || submodule,
          difficulty,
          exercise_type: "escribir",
        }),
      });

      if (resp.ok) {
        onExerciseGenerated?.(await resp.json());
      }
    } catch (e) {
      console.error("Error generando ejercicio:", e);
    } finally {
      setGeneratingExercise(false);
    }
  };

  return (
    <div className="mt-3">
      {!feedback && (
        <button
          onClick={analyzeError}
          disabled={loading}
          className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition-all"
        >
          {loading ? (
            <><span className="animate-spin inline-block">⟳</span> Analizando con IA local...</>
          ) : (
            "🤖 Analizar error (modelo local)"
          )}
        </button>
      )}

      {loading && (
        <p className="text-xs text-gray-400 mt-1">
          Los modelos locales pueden tardar unos segundos...
        </p>
      )}

      {feedback?.error && (
        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          ⚠️ {feedback.error}
        </div>
      )}

      {feedback && !feedback.error && (
        <div className="mt-2 p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-3">
          <h4 className="font-bold text-purple-800 text-base flex items-center gap-2">
            🤖 Análisis del Modelo Local
          </h4>

          <div className="bg-white rounded-lg p-3 border border-purple-100">
            <p className="text-xs font-bold text-purple-600 uppercase tracking-wide mb-1">
              📍 Ubicación del error
            </p>
            <p className="text-gray-800 font-mono text-sm">{feedback.error_location}</p>
          </div>

          <div className="bg-white rounded-lg p-3 border border-purple-100">
            <p className="text-xs font-bold text-orange-600 uppercase tracking-wide mb-1">
              🔍 Tipo: {feedback.error_type}
            </p>
            <p className="text-gray-700 text-sm">{feedback.explanation}</p>
          </div>

          <div className="bg-white rounded-lg p-3 border border-purple-100">
            <p className="text-xs font-bold text-blue-600 uppercase tracking-wide mb-1">
              💡 Pista
            </p>
            <p className="text-gray-700 text-sm">{feedback.hint}</p>
          </div>

          <div className="bg-white rounded-lg p-3 border border-purple-100">
            <p className="text-xs font-bold text-green-600 uppercase tracking-wide mb-1">
              📚 Concepto a reforzar
            </p>
            <p className="text-gray-700 text-sm">{feedback.corrected_concept}</p>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={analyzeError}
              disabled={loading}
              className="text-xs px-3 py-1 border border-purple-300 text-purple-700 rounded-lg hover:bg-purple-50"
            >
              ↺ Reanálisis
            </button>
            <button
              onClick={generateExercise}
              disabled={generatingExercise}
              className="flex items-center gap-1 text-xs px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {generatingExercise ? (
                <><span className="animate-spin inline-block">⟳</span> Generando...</>
              ) : (
                "✨ Generar ejercicio"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
