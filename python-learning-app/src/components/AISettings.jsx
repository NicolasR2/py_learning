import React, { useState, useEffect } from "react";

const AI_AGENT_URL = "http://localhost:8001";

/**
 * Panel de estado del modelo local (rama local-model).
 * No requiere API key — usa Ollama corriendo localmente.
 */
export default function AISettings({ onClose }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`${AI_AGENT_URL}/health`);
      const data = await resp.json();
      setStatus(data);
    } catch {
      setStatus({ status: "error", ollama: "unreachable" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { checkHealth(); }, []);

  const statusColor =
    status?.status === "ok" && status?.model_available
      ? "green"
      : status?.ollama === "connected"
      ? "yellow"
      : "red";

  const colorClasses = {
    green: { badge: "bg-green-100 text-green-700", dot: "bg-green-500" },
    yellow: { badge: "bg-yellow-100 text-yellow-700", dot: "bg-yellow-500" },
    red: { badge: "bg-red-100 text-red-700", dot: "bg-red-500" },
  }[statusColor];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Estado del Modelo Local</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>

        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg mb-4 ${colorClasses.badge}`}>
          <span className={`w-2.5 h-2.5 rounded-full ${colorClasses.dot}`} />
          <span className="font-semibold text-sm">
            {statusColor === "green" && "Modelo listo"}
            {statusColor === "yellow" && "Ollama conectado — modelo no descargado"}
            {statusColor === "red" && "Ollama no disponible"}
          </span>
        </div>

        {loading ? (
          <p className="text-gray-500 text-sm text-center py-4">Verificando...</p>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Modelo activo</p>
              <p className="font-mono font-semibold text-gray-800">
                {status?.model || "desconocido"}
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Ollama URL</p>
              <p className="font-mono text-gray-700">http://localhost:11434</p>
            </div>

            {status?.available_models?.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">
                  Modelos disponibles en Ollama
                </p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {status.available_models.map((m) => (
                    <span
                      key={m}
                      className={`text-xs px-2 py-0.5 rounded font-mono ${
                        status.model && m.includes(status.model.split(":")[0])
                          ? "bg-blue-100 text-blue-700 font-bold"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {statusColor !== "green" && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-700">
                <p className="font-semibold mb-1">Para activar el agente IA:</p>
                <pre className="text-xs bg-amber-100 rounded p-2 overflow-x-auto">
{`# 1. Instala Ollama desde https://ollama.com
# 2. Descarga el modelo:
ollama pull ${status?.model || "gemma3:4b"}
# 3. Inicia el servicio:
ollama serve`}
                </pre>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2 mt-4">
          <button
            onClick={checkHealth}
            className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-semibold hover:bg-blue-700"
          >
            ↺ Verificar estado
          </button>
          <button onClick={onClose} className="px-4 py-2 border rounded-lg text-sm text-gray-500 hover:bg-gray-50">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
