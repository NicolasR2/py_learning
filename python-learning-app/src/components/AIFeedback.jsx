import React, { useState } from "react";
import { Bot, MapPin, AlertTriangle, Lightbulb, BookOpen, Sparkles, RotateCw, X } from "lucide-react";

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
      <div className="mt-3 p-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 animate-fade-in">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
          </div>
          <div>
            <p className="text-sm font-bold text-amber-900">
              Configura tu clave API para usar el agente IA
            </p>
            <p className="text-xs text-amber-700 mt-1">
              Haz clic en "Configurar IA" arriba para elegir tu proveedor y pegar tu API key.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4">
      {!feedback && (
        <button
          onClick={analyzeError}
          disabled={loading}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:from-purple-700 hover:to-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed shadow-sm hover:shadow-md transition-all"
        >
          {loading ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Analizando con IA...
            </>
          ) : (
            <>
              <Bot size={15} /> Analizar error con IA
            </>
          )}
        </button>
      )}

      {feedback?.error && (
        <div className="mt-2 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-sm text-rose-700">
          <X size={16} className="flex-shrink-0" /> {feedback.error}
        </div>
      )}

      {feedback && !feedback.error && (
        <div className="mt-3 rounded-2xl border border-purple-200/60 bg-gradient-to-br from-purple-50 to-indigo-50 overflow-hidden animate-fade-in shadow-sm">
          {/* Header */}
          <div className="px-4 py-3 border-b border-purple-200/40 flex items-center gap-2 bg-white/40 backdrop-blur-sm">
            <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center shadow">
              <Bot size={15} className="text-white" />
            </div>
            <h4 className="font-bold text-slate-800 text-sm">Análisis del Agente IA</h4>
          </div>

          <div className="p-4 space-y-2.5">
            {[
              { icon: MapPin, color: "purple", label: "Ubicación", value: feedback.error_location, mono: true },
              { icon: AlertTriangle, color: "orange", label: `Tipo: ${feedback.error_type || "Error"}`, value: feedback.explanation },
              { icon: Lightbulb, color: "blue", label: "Pista", value: feedback.hint },
              { icon: BookOpen, color: "emerald", label: "Concepto a reforzar", value: feedback.corrected_concept },
            ].map(({ icon: Icon, color, label, value, mono }, i) => {
              const colors = {
                purple: "bg-purple-100 text-purple-600 border-purple-100",
                orange: "bg-orange-100 text-orange-600 border-orange-100",
                blue: "bg-blue-100 text-blue-600 border-blue-100",
                emerald: "bg-emerald-100 text-emerald-600 border-emerald-100",
              };
              return (
                <div key={i} className="bg-white rounded-xl p-3 border border-slate-200/60 flex gap-3">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${colors[color]}`}>
                    <Icon size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                      {label}
                    </p>
                    <p className={`text-sm text-slate-800 ${mono ? "font-mono" : ""}`}>
                      {value}
                    </p>
                  </div>
                </div>
              );
            })}

            <div className="flex gap-2 pt-2">
              <button
                onClick={analyzeError}
                disabled={loading}
                className="inline-flex items-center gap-1 text-xs px-3 py-1.5 border border-purple-300 text-purple-700 bg-white rounded-lg hover:bg-purple-50 font-medium transition-colors"
              >
                <RotateCw size={12} /> Reanalizar
              </button>
              <button
                onClick={generateExercise}
                disabled={generatingExercise}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-lg hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-60 font-semibold shadow-sm hover:shadow-md transition-all"
              >
                {generatingExercise ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <Sparkles size={12} /> Generar ejercicio personalizado
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
