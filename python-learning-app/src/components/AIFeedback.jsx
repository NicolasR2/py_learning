import React, { useState } from "react";

const AI_AGENT_URL = "http://localhost:8001";

/**
 * Panel de feedback del agente IA.
 * Aparece cuando el estudiante tiene un error de código.
 * Permite analizar el error y generar un ejercicio personalizado.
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
  const [noConfig, setNoConfig] = useState(false);

  const getAIConfig = () => {
    const provider = localStorage.getItem("ai_provider");
    const apiKey = localStorage.getItem("ai_api_key");
    return { provider, apiKey };
  };

  const analyzeError = async () => {
    const { provider, apiKey } = getAIConfig();
    if (!provider || !apiKey) {
      setNoConfig(true);
      return;
    }
    setNoConfig(false);
    setLoading(true);
    setFeedback(null);

    try {
      const resp = await fetch(`${AI_AGENT_URL}/api/ai/analyze-error`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          api_key: apiKey,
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

      const data = await resp.json();
      setFeedback(data);
    } catch (e) {
      setFeedback({ error: "No se pudo conectar con el agente IA. ¿Está corriendo en el puerto 8001?" });
    } finally {
      setLoading(false);
    }
  };

  const generateExercise = async () => {
    const { provider, apiKey } = getAIConfig();
    if (!provider || !apiKey) return;

    setGeneratingExercise(true);
    try {
      const resp = await fetch(`${AI_AGENT_URL}/api/ai/generate-exercise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          api_key: apiKey,
          user_id: userId,
          course_id: courseId,
          topic: feedback?.corrected_concept || submodule,
          difficulty,
          exercise_type: "escribir",
        }),
      });

      if (resp.ok) {
        const exercise = await resp.json();
        onExerciseGenerated?.(exercise);
      }
    } catch (e) {
      console.error("Error generando ejercicio:", e);
    } finally {
      setGeneratingExercise(false);
    }
  };

  if (noConfig) {
    return (
      <div className="mt-3 p-3 bg-amber-50 border border-amber-300 rounded-lg text-sm">
        <p className="text-amber-700 font-semibold">
          ⚙️ Configura tu clave API para usar el agente IA
        </p>
        <p className="text-amber-600 text-xs mt-1">
          Haz clic en el botón "⚙️ IA" arriba para configurar tu proveedor y API key.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3">
      {!feedback && (
        <button
          onClick={analyzeError}
          disabled={loading}
          className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition-all"
        >
          {loading ? (
            <>
              <span className="animate-spin">⟳</span> Analizando...
            </>
          ) : (
            "🤖 Analizar error con IA"
          )}
        </button>
      )}

      {feedback?.error && (
        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          ⚠️ {feedback.error}
        </div>
      )}

      {feedback && !feedback.error && (
        <div className="mt-2 p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-3">
          <h4 className="font-bold text-purple-800 text-base flex items-center gap-2">
            🤖 Análisis del Agente IA
          </h4>

          <div className="bg-white rounded-lg p-3 border border-purple-100">
            <p className="text-xs font-bold text-purple-600 uppercase tracking-wide mb-1">
              📍 Ubicación del error
            </p>
            <p className="text-gray-800 font-mono text-sm">{feedback.error_location}</p>
          </div>

          <div className="bg-white rounded-lg p-3 border border-purple-100">
            <p className="text-xs font-bold text-orange-600 uppercase tracking-wide mb-1">
              🔍 Tipo de error: {feedback.error_type}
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
                <><span className="animate-spin">⟳</span> Generando...</>
              ) : (
                "✨ Generar ejercicio personalizado"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
