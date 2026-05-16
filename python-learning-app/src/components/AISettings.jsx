import React, { useState, useEffect } from "react";
import { X, Check, Key, ExternalLink, Sparkles, Trash2 } from "lucide-react";

const PROVIDERS = [
  {
    id: "anthropic",
    name: "Anthropic",
    fullName: "Claude Sonnet 4.6",
    placeholder: "sk-ant-...",
    url: "https://console.anthropic.com/",
    accent: "from-orange-500 to-amber-600",
    emoji: "🤖",
  },
  {
    id: "openai",
    name: "OpenAI",
    fullName: "GPT-4o",
    placeholder: "sk-...",
    url: "https://platform.openai.com/api-keys",
    accent: "from-emerald-500 to-teal-600",
    emoji: "🧠",
  },
  {
    id: "google",
    name: "Google",
    fullName: "Gemini 2.0 Flash",
    placeholder: "AIza...",
    url: "https://aistudio.google.com/app/apikey",
    accent: "from-blue-500 to-indigo-600",
    emoji: "✨",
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

  // Cerrar con ESC
  useEffect(() => {
    const handler = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleSave = () => {
    localStorage.setItem("ai_provider", provider);
    localStorage.setItem("ai_api_key", apiKey);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose?.();
    }, 800);
  };

  const handleClear = () => {
    localStorage.removeItem("ai_provider");
    localStorage.removeItem("ai_api_key");
    setApiKey("");
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-md">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 leading-tight">Configurar Agente IA</h2>
              <p className="text-xs text-slate-500">Elige tu proveedor y pega tu API key</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Disclaimer */}
          <div className="flex items-start gap-2 text-xs text-slate-500 bg-slate-50 rounded-lg p-3 border border-slate-200/60">
            <Key className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-slate-400" />
            <p>Tu clave se guarda solo en tu navegador (<span className="font-mono">localStorage</span>). Nunca viaja a nuestros servidores.</p>
          </div>

          {/* Proveedores */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Proveedor
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PROVIDERS.map((p) => {
                const active = provider === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setProvider(p.id)}
                    className={`relative p-3 rounded-xl border-2 transition-all text-left ${
                      active
                        ? "border-indigo-500 bg-indigo-50 shadow-sm"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    {active && (
                      <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center">
                        <Check size={10} className="text-white" strokeWidth={3} />
                      </div>
                    )}
                    <div className="text-xl mb-1">{p.emoji}</div>
                    <div className={`text-xs font-bold ${active ? "text-indigo-700" : "text-slate-700"}`}>
                      {p.name}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                      {p.fullName}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* API Key */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              API Key — {current?.name}
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                className="w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition-all"
                placeholder={current?.placeholder}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                autoFocus
              />
            </div>
            <a
              href={current?.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 mt-2 font-medium"
            >
              Obtener clave en {current?.name} <ExternalLink size={11} />
            </a>
          </div>

          {/* Botones */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleSave}
              disabled={!apiKey.trim()}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-2.5 rounded-xl font-semibold text-sm hover:from-indigo-600 hover:to-purple-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all"
            >
              {saved ? (
                <>
                  <Check size={15} /> Guardado
                </>
              ) : (
                "Guardar configuración"
              )}
            </button>
            <button
              onClick={handleClear}
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
              title="Limpiar"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
