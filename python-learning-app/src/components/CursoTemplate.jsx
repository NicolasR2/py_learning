import React, { useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { BlockMath, InlineMath } from "react-katex";
import { Link } from "react-router-dom";
import { ArrowLeft, Settings, CheckCircle2, XCircle, Play, Check, Lightbulb, Sparkles, BookOpen, Code, FileText, RotateCcw, Save } from "lucide-react";
import Header from "./Header";
import AIFeedback from "./AIFeedback";
import AISettings from "./AISettings";

// ====== DATOS MOCK DEL CURSO ======
const CURSO_MOCK = {
  curso: {
    id: 1,
    titulo: "Introducción a Python",
    descripcion: "Aprende los fundamentos de Python desde cero",
    modulos: [
      {
        id: 1,
        titulo: "Módulo 1: Primeros Pasos",
        submodulos: [
          {
            id: 1,
            titulo: "1.1 Variables y Tipos de Datos",
            teoria: [
              { tipo: "texto", valor: "En Python, las variables se crean asignando un valor. " },
              { tipo: "codigo", valor: 'nombre = "Juan"\nedad = 25' }
            ],
            ejemplos: [
              {
                descripcion: "Ejemplo básico",
                codigo: 'nombre = "María"\nprint(nombre)',
                salida: "María"
              }
            ],
            ejercicios: {
              facil: [
                {
                  id: 1,
                  tipo: "interpretar",
                  enunciado: "¿Qué imprimirá?\n\nx = 5\ny = 2\nprint(x * y)",
                  respuestas_correctas: ["10"],
                  salida: null
                }
              ],
              intermedio: [
                {
                  id: 3,
                  tipo: "escribir",
                  enunciado: "Crea una variable 'mensaje' con 'Hola Mundo' e imprímela.",
                  respuestas_correctas: [],
                  salida: "Hola Mundo"
                }
              ],
              dificil: []
            }
          }
        ]
      }
    ]
  }
};

const DIFICULTADES = ["facil", "intermedio", "dificil"];

// ====== PERSISTENCIA EN LOCALSTORAGE ======
const storageKey = (idEstudiante, idCurso) => `pyl_progreso_${idEstudiante}_${idCurso}`;

const Storage = {
  cargar(idEstudiante, idCurso) {
    try {
      const raw = localStorage.getItem(storageKey(idEstudiante, idCurso));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  guardar(idEstudiante, idCurso, data) {
    try {
      localStorage.setItem(
        storageKey(idEstudiante, idCurso),
        JSON.stringify({ ...data, _updatedAt: new Date().toISOString() })
      );
    } catch (e) {
      console.warn("No se pudo guardar progreso:", e);
    }
  },

  borrar(idEstudiante, idCurso) {
    try {
      localStorage.removeItem(storageKey(idEstudiante, idCurso));
    } catch {}
  },
};

export default function CursoTemplate({ curso, idEstudiante = 1 }) {
  // Usar datos mock si no se pasa curso
  const cursoData = curso || CURSO_MOCK;
  
  const [sessionId, setSessionId] = useState("");
  const [respuestas, setRespuestas] = useState({});
  const [resultados, setResultados] = useState({});
  const [progreso, setProgreso] = useState({}); // { submodulo_id: { dificultad: "completado/fallado" } }
  const [cargando, setCargando] = useState(true);
  const [showAISettings, setShowAISettings] = useState(false);
  const [erroresIA, setErroresIA] = useState({}); // { ejercicioId: { code, error } }
  const [ejerciciosGenerados, setEjerciciosGenerados] = useState({}); // { submoduloId: ejercicio }

  // Cargar progreso al iniciar (desde localStorage)
  useEffect(() => {
    setSessionId(uuidv4());

    const guardado = Storage.cargar(idEstudiante, cursoData.curso.id);
    if (guardado) {
      setProgreso(guardado.progreso || {});
      setRespuestas(guardado.respuestas || {});
      setEjerciciosGenerados(guardado.ejerciciosGenerados || {});
    }

    setCargando(false);
  }, [cursoData.curso.id, idEstudiante]);

  // Auto-guardar progreso cada vez que cambia algún estado relevante
  useEffect(() => {
    if (cargando) return; // no guardar durante la hidratación inicial
    Storage.guardar(idEstudiante, cursoData.curso.id, {
      progreso,
      respuestas,
      ejerciciosGenerados,
    });
  }, [progreso, respuestas, ejerciciosGenerados, cargando, idEstudiante, cursoData.curso.id]);

  // Reiniciar progreso del curso (borra localStorage y resetea estado)
  const reiniciarProgreso = () => {
    if (!confirm("¿Reiniciar todo el progreso de este curso? Esta acción no se puede deshacer.")) return;
    Storage.borrar(idEstudiante, cursoData.curso.id);
    setProgreso({});
    setRespuestas({});
    setResultados({});
    setErroresIA({});
    setEjerciciosGenerados({});
  };

  const obtenerDificultadActual = (submoduloId, ejercicios) => {
    const progresoSub = progreso[submoduloId] || {};

    for (const dif of DIFICULTADES) {
      if (!ejercicios[dif] || ejercicios[dif].length === 0) continue;

      const estado = progresoSub[dif];
      if (!estado || estado === "fallado") {
        return dif;
      }
    }
    return null;
  };

  /**********************
   * VERIFICAR RESPUESTA
   **********************/
  const verificarRespuesta = (ejercicio, submoduloId, dificultad) => {
    const id = ejercicio.id;
    const userInput = (respuestas[id] || "").trim();

    const respuestasCorrectas = ejercicio.respuestas_correctas || [];
    const salidaEsperada = ejercicio.salida?.trim();

    let isCorrect = false;

    if (respuestasCorrectas.length > 0) {
      isCorrect = respuestasCorrectas.some((r) => r.trim() === userInput);
    } else if (salidaEsperada) {
      isCorrect = userInput === salidaEsperada;
    }

    setResultados((prev) => ({
      ...prev,
      [id]: isCorrect ? "correcto" : "incorrecto",
    }));

    if (isCorrect) {
      setTimeout(() => {
        setProgreso((prev) => ({
          ...prev,
          [submoduloId]: {
            ...(prev[submoduloId] || {}),
            [dificultad]: "completado",
          },
        }));
        setRespuestas((prev) => ({ ...prev, [id]: "" }));
        setResultados((prev) => ({ ...prev, [id]: null }));
      }, 1200);
    }
  };

  /**********************
   * EJECUTAR CÓDIGO PYTHON
   **********************/
  const ejecutarCodigo = async (ejercicio, submoduloId, dificultad) => {
    const id = ejercicio.id;
    const codigo = respuestas[id] || "";

    if (!codigo.trim()) {
      setResultados((prev) => ({
        ...prev,
        [id]: "❌ Escribe tu código antes de ejecutar",
      }));
      return;
    }

    try {
      const resp = await fetch("http://localhost:8000/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          code: codigo,
        }),
      });

      const data = await resp.json();
      const output = data.error ? `❌ ERROR:\n${data.error}` : data.output.trim();

      const respuestasCorrectas = ejercicio.respuestas_correctas || [];
      const salidaEsperada = ejercicio.salida?.trim();

      let isCorrect = false;

      if (respuestasCorrectas.length > 0) {
        isCorrect = respuestasCorrectas.includes(codigo.trim());
      }

      if (salidaEsperada) {
        isCorrect = isCorrect || (output === salidaEsperada);
      }

      if (isCorrect) {
        setResultados((prev) => ({
          ...prev,
          [id]: "correcto_con_codigo",
        }));
        // Limpiar error IA al corregir
        setErroresIA((prev) => { const n = {...prev}; delete n[id]; return n; });

        setTimeout(() => {
          setProgreso((prev) => ({
            ...prev,
            [submoduloId]: {
              ...(prev[submoduloId] || {}),
              [dificultad]: "completado",
            },
          }));
          setRespuestas((prev) => ({ ...prev, [id]: "" }));
          setResultados((prev) => ({ ...prev, [id]: null }));
        }, 1200);
      } else {
        setResultados((prev) => ({
          ...prev,
          [id]: `salida:\n${output || "(sin salida)"}`,
        }));
        // Registrar error para análisis IA
        if (data.error) {
          setErroresIA((prev) => ({
            ...prev,
            [id]: { code: codigo, error: data.error },
          }));
        }
      }
    } catch (e) {
      setResultados((prev) => ({
        ...prev,
        [id]: "❌ Error al conectar con el servidor",
      }));
    }
  };

  /**********************
   * RENDER DE TEORÍA
   **********************/
  const renderTeoria = (teoria) => {
    return teoria.map((item, i) => {
      if (item.tipo === "texto")
        return <span key={i} className="text-slate-700 leading-relaxed">{item.valor}</span>;
      if (item.tipo === "codigo")
        return (
          <pre key={i} className="bg-slate-900 text-emerald-300 p-3 rounded-lg my-3 font-mono text-sm overflow-x-auto border border-slate-700/50">
            <code>{item.valor}</code>
          </pre>
        );
      if (item.tipo === "latex")
        return <InlineMath key={i} math={item.valor} />;

      return null;
    });
  };

  const dificultadColors = {
    facil: { bg: "bg-emerald-100", text: "text-emerald-700", border: "border-emerald-200", solid: "bg-emerald-500" },
    intermedio: { bg: "bg-amber-100", text: "text-amber-700", border: "border-amber-200", solid: "bg-amber-500" },
    dificil: { bg: "bg-rose-100", text: "text-rose-700", border: "border-rose-200", solid: "bg-rose-500" },
  };

  /**********************
   * RENDER DE EJERCICIO
   **********************/
  const renderEjercicio = (ej, dificultad, submoduloId, submoduloTitulo) => {
    const id = ej.id;
    const resultado = resultados[id];
    const errorIA = erroresIA[id];
    const done = resultado === "correcto" || resultado === "correcto_con_codigo";
    const dc = dificultadColors[dificultad] || dificultadColors.facil;
    const esEscribir = ej.tipo === "escribir";

    return (
      <div
        key={id}
        className={`bg-white rounded-2xl border ${done ? "border-emerald-200" : "border-slate-200/60"} shadow-sm overflow-hidden transition-all`}
      >
        {/* Header del ejercicio */}
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${dc.bg} ${dc.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${dc.solid}`} />
              {dificultad}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
              {esEscribir ? <Code size={12} /> : <FileText size={12} />}
              {esEscribir ? "Escribir código" : "Interpretar"}
            </span>
            {ej.id === 9999 && (
              <span className="inline-flex items-center gap-1 text-xs bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">
                <Sparkles size={11} /> Generado por IA
              </span>
            )}
          </div>
          {done && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 size={14} /> Completado
            </span>
          )}
        </div>

        {/* Cuerpo */}
        <div className="p-5">
          <p className="text-slate-800 whitespace-pre-line mb-3 leading-relaxed">
            {ej.enunciado}
          </p>

          {ej.pista && (
            <details className="mb-3 group">
              <summary className="cursor-pointer inline-flex items-center gap-1.5 text-sm font-medium text-amber-700 hover:text-amber-800 select-none">
                <Lightbulb size={14} className="group-open:fill-amber-400" />
                Ver pista
              </summary>
              <p className="mt-2 text-sm text-slate-600 bg-amber-50 border border-amber-100 rounded-lg p-3">
                {ej.pista}
              </p>
            </details>
          )}

          <textarea
            className={`w-full p-3 rounded-xl border font-mono text-sm bg-slate-900 text-emerald-300 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 transition-all resize-y ${done ? "opacity-60" : ""}`}
            rows={esEscribir ? 6 : 3}
            placeholder={esEscribir ? "# Escribe tu código Python aquí..." : "Tu respuesta aquí..."}
            value={respuestas[id] || ""}
            onChange={(e) =>
              setRespuestas((prev) => ({ ...prev, [id]: e.target.value }))
            }
            disabled={done}
          />

          <div className="flex gap-2 mt-3">
            {esEscribir ? (
              <button
                onClick={() => ejecutarCodigo(ej, submoduloId, dificultad)}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md transition-all"
                disabled={done}
              >
                <Play size={14} fill="currentColor" /> Ejecutar código
              </button>
            ) : (
              <button
                onClick={() => verificarRespuesta(ej, submoduloId, dificultad)}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:from-indigo-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md transition-all"
                disabled={done}
              >
                <Check size={14} /> Verificar
              </button>
            )}
          </div>

          {resultado && (
            <div className="mt-3 animate-fade-in">
              {(resultado === "correcto" || resultado === "correcto_con_codigo") && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="text-emerald-600" size={18} />
                  <p className="text-emerald-800 font-semibold text-sm">
                    {resultado === "correcto" ? "¡Respuesta correcta!" : "¡Código correcto y ejecutado!"}
                  </p>
                </div>
              )}

              {resultado === "incorrecto" && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2">
                  <XCircle className="text-rose-600" size={18} />
                  <p className="text-rose-800 font-semibold text-sm">
                    Respuesta incorrecta, intenta de nuevo
                  </p>
                </div>
              )}

              {typeof resultado === "string" && resultado.includes("salida") && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Salida obtenida</p>
                  <pre className="bg-slate-900 text-emerald-300 p-3 rounded-xl font-mono text-sm overflow-x-auto border border-slate-700/50">
                    {resultado.replace("salida:\n", "")}
                  </pre>
                </div>
              )}

              {typeof resultado === "string" &&
                resultado.includes("❌") &&
                !resultado.includes("salida") && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                    {resultado}
                  </div>
                )}
            </div>
          )}

          {/* Agente IA — aparece cuando hay un error de código */}
          {errorIA && !done && (
            <AIFeedback
              userId={idEstudiante}
              courseId={cursoData.curso.id}
              code={errorIA.code}
              error={errorIA.error}
              exerciseContext={ej.enunciado}
              submodule={submoduloTitulo}
              difficulty={dificultad}
              onExerciseGenerated={(nuevoEj) =>
                setEjerciciosGenerados((prev) => ({ ...prev, [submoduloId]: nuevoEj }))
              }
            />
          )}
        </div>
      </div>
    );
  };

  if (cargando) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin mb-4" />
        <p className="text-slate-600 font-medium">Cargando curso...</p>
      </div>
    );
  }

  /**********************
   * RENDER PRINCIPAL
   **********************/
  return (
    <div className="min-h-screen">
      <Header />
      {showAISettings && <AISettings onClose={() => setShowAISettings(false)} />}

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Breadcrumb / volver */}
        <Link
          to="/home"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 font-medium mb-4 transition-colors"
        >
          <ArrowLeft size={16} /> Volver a cursos
        </Link>

        {/* Header del curso */}
        <div className="mb-8 flex items-start justify-between gap-4 animate-fade-in">
          <div className="flex-1">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight gradient-text mb-2">
              {cursoData.curso.titulo}
            </h1>
            <p className="text-slate-600 leading-relaxed">{cursoData.curso.descripcion}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={reiniciarProgreso}
              className="inline-flex items-center gap-1.5 text-sm px-3 py-2 bg-white text-slate-600 rounded-xl hover:bg-rose-50 hover:text-rose-600 font-semibold whitespace-nowrap shadow-sm transition-all border border-slate-200 hover:border-rose-200"
              title="Reiniciar progreso del curso"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">Reiniciar</span>
            </button>
            <button
              onClick={() => setShowAISettings(true)}
              className="inline-flex items-center gap-1.5 text-sm px-3.5 py-2 bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-700 rounded-xl hover:from-purple-200 hover:to-indigo-200 font-semibold whitespace-nowrap shadow-sm hover:shadow-md transition-all border border-purple-200/50"
              title="Configurar agente IA"
            >
              <Settings size={15} />
              <span className="hidden sm:inline">Configurar IA</span>
            </button>
          </div>
        </div>

        {/* Indicador de progreso guardado */}
        {Object.keys(progreso).length > 0 && (
          <div className="mb-6 inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1">
            <Save size={11} />
            Tu progreso se guarda automáticamente
          </div>
        )}

        {cursoData.curso.modulos.map((modulo, mIdx) => (
          <div key={modulo.id} className="mb-10 animate-slide-up" style={{ animationDelay: `${mIdx * 100}ms` }}>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold shadow-md">
                {mIdx + 1}
              </div>
              <h2 className="text-2xl font-bold text-slate-800">{modulo.titulo}</h2>
            </div>

            {modulo.submodulos.map((sub) => {
              const dificultadActual = obtenerDificultadActual(sub.id, sub.ejercicios);
              const todosCompletados = !dificultadActual;

              return (
                <div
                  key={sub.id}
                  className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden mb-6"
                >
                  {/* Header del submódulo */}
                  <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-2">
                      <BookOpen className="text-indigo-500" size={18} />
                      <h3 className="text-lg font-bold text-slate-800">{sub.titulo}</h3>
                    </div>

                    {/* Progreso por dificultad */}
                    <div className="flex gap-1.5 items-center">
                      {DIFICULTADES.map((dif) => {
                        const ejerciciosExisten = sub.ejercicios[dif] && sub.ejercicios[dif].length > 0;
                        const estado = (progreso[sub.id] || {})[dif] || "pendiente";
                        const dc = dificultadColors[dif];

                        if (!ejerciciosExisten) return null;

                        const isCompleted = estado === "completado";
                        const isFailed = estado === "fallado";
                        const isActive = dif === dificultadActual;

                        return (
                          <div
                            key={dif}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                              isCompleted
                                ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                : isFailed
                                ? "bg-rose-100 text-rose-700 border border-rose-200"
                                : isActive
                                ? `${dc.bg} ${dc.text} border ${dc.border} ring-2 ring-offset-1 ring-indigo-300`
                                : "bg-slate-100 text-slate-400 border border-slate-200"
                            }`}
                          >
                            {isCompleted && <Check size={10} strokeWidth={3} />}
                            {dif}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-6">
                    {todosCompletados && (
                      <div className="mb-5 p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                          <CheckCircle2 size={22} />
                        </div>
                        <div>
                          <p className="font-bold text-emerald-900">¡Submódulo completado! 🎉</p>
                          <p className="text-sm text-emerald-700">
                            Completaste todos los ejercicios de esta sección.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* TEORÍA */}
                    <div className="prose prose-slate max-w-none mb-6 text-base">
                      {renderTeoria(sub.teoria)}
                    </div>

                    {/* EJEMPLOS */}
                    {sub.ejemplos.length > 0 && (
                      <div className="mb-6">
                        <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <Code size={14} /> Ejemplos
                        </h4>
                        <div className="space-y-3">
                          {sub.ejemplos.map((ej, i) => (
                            <div
                              key={i}
                              className="bg-slate-50 border border-slate-200/60 rounded-xl p-4"
                            >
                              <p className="font-semibold text-slate-800 mb-2 text-sm">
                                {ej.descripcion}
                              </p>
                              <pre className="bg-slate-900 text-emerald-300 p-3 rounded-lg font-mono text-sm overflow-x-auto border border-slate-700/50">
                                <code>{ej.codigo}</code>
                              </pre>
                              <div className="mt-2 flex items-start gap-2 text-sm">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-0.5">Salida:</span>
                                <span className="text-slate-700 font-mono">{ej.salida}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* EJERCICIOS */}
                    <div>
                      <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                        <Sparkles size={14} /> Ejercicios
                      </h4>

                      {dificultadActual ? (
                        <div className="space-y-4">
                          {sub.ejercicios[dificultadActual].map((ej) =>
                            renderEjercicio(ej, dificultadActual, sub.id, sub.titulo)
                          )}

                          {/* Ejercicio generado por IA para este submódulo */}
                          {ejerciciosGenerados[sub.id] && (
                            <div className="mt-4 pt-4 border-t border-dashed border-purple-200">
                              <p className="text-xs text-purple-700 font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5">
                                <Sparkles size={12} /> Ejercicio personalizado por IA
                              </p>
                              {renderEjercicio(
                                ejerciciosGenerados[sub.id],
                                dificultadActual,
                                sub.id,
                                sub.titulo
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-slate-500 italic text-sm flex items-center gap-2">
                          <CheckCircle2 size={16} className="text-emerald-500" />
                          Todos los ejercicios completados
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </main>
    </div>
  );
}