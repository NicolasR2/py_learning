import React, { useState, useEffect } from "react";

const PROVIDERS = [
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    placeholder: "sk-ant-...",
    url: "https://console.anthropic.com/",
    model: "claude-sonnet-4-6",
  },
  {
    id: "openai",
    name: "OpenAI (GPT-4o)",
    placeholder: "sk-...",
    url: "https://platform.openai.com/api-keys",
    model: "gpt-4o",
  },
  {
    id: "google",
    name: "Google (Gemini)",
    placeholder: "AIza...",
    url: "https://aistudio.google.com/app/apikey",
    model: "gemini-2.0-flash",
  },
];

export default function AISettings({ onClose }) {
  const [provider, setProvider] = useState(
    () => localStorage.getItem("ai_provider") || "anthropic"
  );
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem("ai_api_key") || ""
  );
  const [saved, setSaved] = useState(false);

  const current = PROVIDERS.find((p) => p.id === provider);

  const handleSave = () => {
    localStorage.setItem("ai_provider", provider);
    localStorage.setItem("ai_api_key", apiKey);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose?.();
    }, 1000);
  };

  const handleClear = () => {
    localStorage.removeItem("ai_provider");
    localStorage.removeItem("ai_api_key");
    setApiKey("");
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-800">Configuración del Agente IA</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          La clave API se guarda solo en tu navegador (localStorage). Nunca se envía a nuestros servidores.
        </p>

        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Proveedor de IA
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                onClick={() => setProvider(p.id)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border-2 transition-all ${
                  provider === p.id
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-2">
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            API Key — {current?.name}
          </label>
          <input
            type="password"
            className="w-full border rounded-lg px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder={current?.placeholder}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">
            Obtén tu clave en{" "}
            <a
              href={current?.url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-500 underline"
            >
              {current?.url}
            </a>
          </p>
        </div>

        {current && (
          <div className="mb-4 p-2 bg-gray-50 rounded text-xs text-gray-500">
            Modelo usado: <span className="font-mono font-semibold">{current.model}</span>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={handleSave}
            disabled={!apiKey.trim()}
            className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {saved ? "✅ Guardado" : "Guardar configuración"}
          </button>
          <button
            onClick={handleClear}
            className="px-4 py-2 border rounded-lg text-sm text-gray-500 hover:bg-gray-50"
          >
            Limpiar
          </button>
        </div>
      </div>
    </div>
  );
}
