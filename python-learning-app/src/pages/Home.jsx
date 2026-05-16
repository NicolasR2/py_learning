import { useState, useEffect } from "react";
import Header from "../components/Header";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Clock, BookOpen, Zap, CheckCircle2 } from "lucide-react";

const CURSOS = [
  {
    id: 1,
    titulo: "Introducción a Python",
    descripcion: "Aprende los fundamentos del lenguaje: variables, tipos de datos, condicionales y bucles.",
    nivel: "Principiante",
    duracion: "8 horas",
    modulos: 5,
    totalEjercicios: 12,
    color: "indigo",
    emoji: "🐍",
  },
  {
    id: 2,
    titulo: "Estructuras de Datos",
    descripcion: "Listas, diccionarios, tuplas y sets. Manipulación y operaciones avanzadas.",
    nivel: "Intermedio",
    duracion: "10 horas",
    modulos: 6,
    totalEjercicios: 18,
    color: "emerald",
    emoji: "📊",
  },
  {
    id: 3,
    titulo: "Programación Orientada a Objetos",
    descripcion: "Clases, objetos, herencia y polimorfismo en Python.",
    nivel: "Avanzado",
    duracion: "12 horas",
    modulos: 7,
    totalEjercicios: 21,
    color: "purple",
    emoji: "🏗️",
  },
];

// Lee el progreso guardado en localStorage y calcula porcentaje
function calcularProgresoCurso(idCurso, idEstudiante = 1, totalEjercicios = 1) {
  try {
    const raw = localStorage.getItem(`pyl_progreso_${idEstudiante}_${idCurso}`);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    const progreso = data.progreso || {};
    let completados = 0;
    Object.values(progreso).forEach((submodulo) => {
      Object.values(submodulo).forEach((estado) => {
        if (estado === "completado") completados++;
      });
    });
    return Math.min(100, Math.round((completados / totalEjercicios) * 100));
  } catch {
    return 0;
  }
}

const COLORS = {
  indigo: {
    gradient: "from-indigo-500 to-indigo-600",
    text: "text-indigo-700",
    bg: "bg-indigo-50",
    border: "border-indigo-100",
    badge: "bg-indigo-100 text-indigo-700",
    progress: "bg-indigo-500",
  },
  emerald: {
    gradient: "from-emerald-500 to-teal-600",
    text: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-100",
    badge: "bg-emerald-100 text-emerald-700",
    progress: "bg-emerald-500",
  },
  purple: {
    gradient: "from-purple-500 to-fuchsia-600",
    text: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-100",
    badge: "bg-purple-100 text-purple-700",
    progress: "bg-purple-500",
  },
};

export default function Home() {
  const [progresos, setProgresos] = useState({});

  useEffect(() => {
    const computar = () => {
      const map = {};
      CURSOS.forEach((c) => {
        map[c.id] = calcularProgresoCurso(c.id, 1, c.totalEjercicios);
      });
      setProgresos(map);
    };
    computar();
    // Recomputar si el usuario vuelve de un curso o cambia algo en otra pestaña
    window.addEventListener("focus", computar);
    window.addEventListener("storage", computar);
    return () => {
      window.removeEventListener("focus", computar);
      window.removeEventListener("storage", computar);
    };
  }, []);

  const completados = Object.values(progresos).filter((p) => p === 100).length;
  const enProgreso = Object.values(progresos).filter((p) => p > 0 && p < 100).length;

  return (
    <div className="min-h-screen">
      <Header />

      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Hero */}
        <section className="mb-12 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 mb-4">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            <span className="text-xs font-semibold text-indigo-700">
              Aprende Python con tutor IA personalizado
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight tracking-tight mb-3">
            Domina <span className="gradient-text">Python</span> a tu ritmo
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl">
            Ejercicios interactivos con análisis de errores impulsado por IA.
            Cada equivocación se convierte en una oportunidad de aprender.
          </p>
        </section>

        {/* Stats rápidos */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {[
            { icon: BookOpen, label: "Cursos disponibles", value: CURSOS.length, color: "text-indigo-600" },
            { icon: Zap, label: "En progreso", value: enProgreso, color: "text-amber-600" },
            { icon: CheckCircle2, label: "Completados", value: completados, color: "text-emerald-600" },
            { icon: Sparkles, label: "Tutor IA", value: "Activo", color: "text-purple-600" },
          ].map(({ icon: Icon, label, value, color }) => (
            <div
              key={label}
              className="bg-white rounded-xl p-4 border border-slate-200/60 shadow-sm hover:shadow-md transition-shadow"
            >
              <Icon className={`w-5 h-5 ${color} mb-2`} />
              <p className="text-2xl font-bold text-slate-800">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          ))}
        </section>

        {/* Cursos */}
        <section>
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Tus cursos</h2>
              <p className="text-sm text-slate-500 mt-1">Continúa donde lo dejaste</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {CURSOS.map((curso, idx) => {
              const c = COLORS[curso.color];
              const progreso = progresos[curso.id] ?? 0;
              return (
                <Link
                  key={curso.id}
                  to={`/curso/${curso.id}`}
                  className="group bg-white rounded-2xl overflow-hidden border border-slate-200/60 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-slide-up"
                  style={{ animationDelay: `${idx * 80}ms` }}
                >
                  {/* Header con gradiente */}
                  <div className={`h-32 bg-gradient-to-br ${c.gradient} relative overflow-hidden`}>
                    <div className="absolute inset-0 opacity-30">
                      <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/20 rounded-full" />
                      <div className="absolute -left-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full" />
                    </div>
                    <span className="absolute top-4 right-4 text-5xl">{curso.emoji}</span>
                    <div className="absolute bottom-3 left-4 right-4">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-white/90 ${c.text}`}>
                        {curso.nivel}
                      </span>
                    </div>
                  </div>

                  {/* Contenido */}
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-slate-800 mb-1.5 group-hover:text-indigo-600 transition-colors">
                      {curso.titulo}
                    </h3>
                    <p className="text-sm text-slate-600 mb-4 line-clamp-2 leading-relaxed">
                      {curso.descripcion}
                    </p>

                    {/* Meta info */}
                    <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" /> {curso.modulos} módulos
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {curso.duracion}
                      </span>
                    </div>

                    {/* Progreso */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          Progreso
                          {progreso === 100 && (
                            <CheckCircle2 size={12} className="text-emerald-500" />
                          )}
                        </span>
                        <span className={progreso === 100 ? "text-emerald-600 font-bold" : "text-slate-500"}>
                          {progreso}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${progreso === 100 ? "bg-emerald-500" : c.progress} rounded-full transition-all duration-700`}
                          style={{ width: `${Math.max(progreso, 2)}%` }}
                        />
                      </div>
                    </div>

                    {/* CTA */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-700">
                        {progreso === 0 ? "Empezar curso" : progreso === 100 ? "Repasar" : "Continuar"}
                      </span>
                      <div className={`w-8 h-8 rounded-full ${c.bg} flex items-center justify-center group-hover:translate-x-1 transition-transform`}>
                        <ArrowRight className={`w-4 h-4 ${c.text}`} />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
