import React, { useState, useEffect } from "react";
import { UserProfile } from "./types";
import Auth from "./components/Auth";
import Dashboard from "./components/Dashboard";
import PracticeRoom from "./components/PracticeRoom";
import {
  Sparkles,
  Volume2,
  BookOpen,
  Award,
  LogOut,
  Menu,
  X,
  Compass,
  LayoutDashboard,
  Flame,
  HelpCircle,
  GraduationCap
} from "lucide-react";

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeScreen, setActiveScreen] = useState<string>("dashboard");
  const [activeScreenOptions, setActiveScreenOptions] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Initialize session on load
  useEffect(() => {
    const savedSession = localStorage.getItem("fluent_ai_user_session");
    if (savedSession) {
      try {
        setUser(JSON.parse(savedSession));
      } catch (err) {
        console.error("Failed to parse user session", err);
      }
    }
  }, []);

  const saveUserSession = (updatedUser: UserProfile) => {
    setUser(updatedUser);
    localStorage.setItem("fluent_ai_user_session", JSON.stringify(updatedUser));
  };

  const handleLoginSuccess = (loggedInUser: UserProfile) => {
    saveUserSession(loggedInUser);
    setActiveScreen("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("fluent_ai_user_session");
    setUser(null);
    setActiveScreen("dashboard");
    setActiveScreenOptions(null);
  };

  const handleNavigate = (screen: string, options?: any) => {
    setActiveScreen(screen);
    setActiveScreenOptions(options || null);
    setIsMobileMenuOpen(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center p-4 relative overflow-hidden">
        {/* Background glow meshes */}
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-600/10 blur-[130px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-emerald-500/10 blur-[130px] rounded-full pointer-events-none" />
        <Auth onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#070b13] text-slate-100 font-sans transition-colors duration-300 relative">
      
      {/* GLOW DECORATIONS */}
      <div className="absolute top-[-5%] left-[-10%] w-[500px] h-[500px] bg-indigo-600/10 blur-[120px] rounded-full pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none animate-pulse-slow" style={{ animationDelay: "3s" }} />

      {/* DESKTOP SIDEBAR CONTAINER */}
      <aside className="hidden lg:flex w-72 flex-col justify-between p-6 bg-slate-950/40 backdrop-blur-xl border-r border-white/5 shrink-0 select-none z-20">
        <div>
          {/* Logo Brand */}
          <div className="flex items-center gap-3 mb-10 pl-2">
            <div className="relative w-10 h-10 bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-400 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-500/20">
              <Volume2 className="w-5 h-5 text-white" />
              <div className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 bg-emerald-500 rounded-full flex items-center justify-center text-[8px] font-black border-2 border-slate-950 text-white">
                AI
              </div>
            </div>
            <div>
              <span className="text-xl font-black bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent tracking-tight">
                FluentAI
              </span>
              <span className="text-[9px] font-black tracking-widest text-emerald-400 block uppercase">English Coach</span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1.5">
            <button
              onClick={() => handleNavigate("dashboard")}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                activeScreen === "dashboard"
                  ? "bg-slate-900 text-white border border-white/10 shadow-md shadow-indigo-500/5"
                  : "text-slate-400 hover:text-white hover:bg-slate-900/40"
              }`}
            >
              <LayoutDashboard className={`w-4 h-4 ${activeScreen === "dashboard" ? "text-indigo-400" : "text-slate-400"}`} />
              Dashboard Hub
            </button>

            {user.flashcards.length > 0 && (
              <div className="px-4 py-2 mt-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Unlocked Flashcards
              </div>
            )}
            
            {user.flashcards.slice(0, 3).map((fc) => (
              <div
                key={fc.id}
                className="flex items-center justify-between px-4 py-2 text-[11px] text-slate-300 hover:text-white bg-slate-950/20 rounded-xl border border-white/5"
              >
                <span className="font-semibold">{fc.word}</span>
                <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  {fc.meaningInNative.split(" ")[0]}
                </span>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom controls */}
        <div className="space-y-4 pt-6 border-t border-white/5">
          {/* Streak tracker indicator in sidebar */}
          <div className="flex items-center justify-between p-3.5 bg-slate-900/60 rounded-2xl border border-white/5">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-orange-500 animate-pulse" />
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Daily streak</p>
                <p className="text-xs font-black text-white">{user.streakCount} Days</p>
              </div>
            </div>
            <span className="text-[8px] bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded-full font-bold">ACTIVE</span>
          </div>

          {/* User Profile Info Footer */}
          <div className="flex items-center justify-between gap-2.5 p-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={user.avatar}
                alt={user.name}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-indigo-500/20 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-200 truncate leading-snug">{user.name}</p>
                <p className="text-[9px] text-slate-500 truncate mt-0.5">{user.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
              title="Logout session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MOBILE HEADER */}
      <div className="lg:hidden w-full absolute top-0 left-0 bg-slate-950/60 backdrop-blur-xl border-b border-white/5 p-4 flex justify-between items-center z-30">
        <div className="flex items-center gap-2">
          <div className="relative w-8 h-8 bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-400 rounded-lg flex items-center justify-center text-white font-black text-base shadow-md">
            <Volume2 className="w-4 h-4 text-white" />
          </div>
          <span className="text-base font-black bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent tracking-tight">
            FluentAI
          </span>
        </div>

        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-xl text-slate-300 hover:bg-white/5 transition-colors"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* MOBILE SCREEN DRAWER */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40" onClick={() => setIsMobileMenuOpen(false)}>
          <div
            className="w-72 h-full bg-[#0b0f19] p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-2">
                  <div className="relative w-8 h-8 bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-400 rounded-lg flex items-center justify-center text-white font-black text-base">
                    <Volume2 className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-base font-black text-white">FluentAI</span>
                </div>
                <button onClick={() => setIsMobileMenuOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1.5">
                <button
                  onClick={() => handleNavigate("dashboard")}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all ${
                    activeScreen === "dashboard"
                      ? "bg-slate-900 text-white border border-white/5"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard Hub
                </button>
              </nav>
            </div>

            <div className="pt-6 border-t border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={user.avatar} className="w-8 h-8 rounded-full object-cover" />
                <div>
                  <p className="text-xs font-black text-slate-200">{user.name}</p>
                  <p className="text-[10px] text-slate-500">{user.email}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-red-400 rounded-xl"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT CONTAINER */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10 pt-20 lg:pt-10 flex flex-col min-w-0 z-10 overflow-x-hidden">
        
        {/* UPPER HEADER PANEL */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 border-b border-white/5 pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
              {activeScreen === "dashboard" && "Speaking Dashboard"}
              {activeScreen === "practice_room" && "Live Coaching Session"}
              <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
              {activeScreen === "dashboard" && "Review flashcards, check your personalized speaking plan, or select a mode."}
              {activeScreen === "practice_room" && "Speak or type naturally. Get instant grammar feedback and accent repeating guidance."}
            </p>
          </div>

          {/* Native Language and Level badge */}
          <div className="flex gap-2 text-[10px] sm:text-xs font-bold font-mono text-indigo-300 bg-slate-900/60 backdrop-blur border border-white/5 rounded-2xl px-4 py-2 sm:py-2.5 shadow-lg">
            <span>NATIVE: {user.nativeLanguage.split(" ")[0].toUpperCase()}</span>
            <span className="text-slate-600">|</span>
            <span>LEVEL: {user.level.toUpperCase()}</span>
          </div>
        </header>

        {/* ACTIVE SCREEN WORKSPACE */}
        <div className="flex-1 animate-fade-in">
          {activeScreen === "dashboard" && (
            <Dashboard user={user} onNavigate={handleNavigate} onUpdateUser={saveUserSession} />
          )}

          {activeScreen === "practice_room" && activeScreenOptions?.mode && (
            <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 bg-slate-950/20 backdrop-blur-xl shadow-2xl">
              <PracticeRoom
                user={user}
                mode={activeScreenOptions.mode}
                onNavigate={handleNavigate}
                onUpdateUser={saveUserSession}
              />
            </div>
          )}
        </div>
      </main>

    </div>
  );
}
