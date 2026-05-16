import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Code2, BookOpen, BarChart3, User } from "lucide-react";

export default function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { label: "Cursos", to: "/home", icon: BookOpen },
    { label: "Progreso", to: "/progreso", icon: BarChart3 },
    { label: "Perfil", to: "/perfil", icon: User },
  ];

  const isActive = (to) => location.pathname === to || (to === "/home" && location.pathname === "/");

  return (
    <header className="sticky top-0 z-40 glass border-b border-slate-200/60">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        <Link to="/home" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all">
            <Code2 className="w-5 h-5 text-white" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-base font-bold text-slate-800">Python Learning</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">
              Aprende programando
            </span>
          </div>
        </Link>

        {/* Botón Hamburguesa */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
          onClick={() => setOpen(!open)}
          aria-label="Abrir menú"
        >
          {open ? <X size={22} className="text-slate-700" /> : <Menu size={22} className="text-slate-700" />}
        </button>

        {/* Menú en pantallas grandes */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(({ label, to, icon: Icon }) => (
            <Link
              key={label}
              to={to}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                isActive(to)
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Menú desplegable móvil */}
      {open && (
        <nav className="md:hidden border-t border-slate-200/60 bg-white/95 backdrop-blur-md animate-fade-in">
          <div className="px-4 py-2 flex flex-col">
            {navItems.map(({ label, to, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                  isActive(to)
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
