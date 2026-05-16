#!/bin/bash
# Inicia ambos servicios del backend en paralelo

echo "=== py_learning backend (local-model) ==="
echo "Modelo: ${OLLAMA_MODEL:-gemma3:4b}"
echo ""

# Verificar que Ollama esté corriendo
if ! curl -s http://localhost:11434/api/tags > /dev/null 2>&1; then
  echo "⚠️  Ollama no está corriendo. Inicia con: ollama serve"
  echo "   Luego descarga el modelo: ollama pull ${OLLAMA_MODEL:-gemma3:4b}"
  echo ""
fi

# Ejecutor de código Python (puerto 8000)
echo "▶ Iniciando ejecutor de código en http://localhost:8000"
uvicorn main:app --port 8000 --reload &
PID_EXECUTOR=$!

# Agente IA local (puerto 8001)
echo "▶ Iniciando agente IA local en http://localhost:8001"
uvicorn ai_agent:app --port 8001 --reload &
PID_AGENT=$!

echo ""
echo "Servicios corriendo. Ctrl+C para detener."
wait $PID_EXECUTOR $PID_AGENT
