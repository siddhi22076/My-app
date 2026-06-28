import React, { useState } from "react";
import { UserProfile } from "../types";
import { NATIVE_LANGUAGES, INITIAL_BADGES } from "../data";
import { Sparkles, MessageSquare, Volume2, Globe, Award, HelpCircle } from "lucide-react";

interface AuthProps {
  onLoginSuccess: (user: UserProfile) => void;
}

const AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80",
  "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80"
];

export default function Auth({ onLoginSuccess }: AuthProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [nativeLanguage, setNativeLanguage] = useState("Spanish (Español)");
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email");
      return;
    }

    // Provision user profile
    const profile: UserProfile = {
      id: "usr_" + Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      email: email.trim(),
      avatar: selectedAvatar,
      streakCount: 1, // Start with Day 1 streak
      lastActiveDate: new Date().toISOString(),
      completedCount: 0,
      totalXP: 100, // starting gift XP
      isPremium: true, // Let all preview users feel like a premium user!
      level,
      nativeLanguage,
      badges: INITIAL_BADGES, // Copy initial locked badges
      flashcards: [] // Start empty, added as they chat!
    };

    onLoginSuccess(profile);
  };

  return (
    <div className="w-full max-w-xl mx-auto py-8">
      {/* GLASSMORPHIC CONTAINER */}
      <div className="relative glass-panel rounded-3xl border border-white/10 bg-slate-950/40 p-8 sm:p-10 shadow-2xl backdrop-blur-xl overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute -top-16 -left-16 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="relative w-16 h-16 bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-400 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-indigo-500/20 mb-4 animate-float">
            <Volume2 className="w-8 h-8 text-white" />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center text-[10px] border-2 border-slate-950">
              AI
            </div>
          </div>
          <h1 className="text-3xl font-black bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent tracking-tight">
            FluentAI Coach
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-sm">
            Your premium multilingual English speaking coach. Speak naturally, get instant corrections, and unlock native confidence.
          </p>
        </div>

        {/* Feature quick-highlights */}
        <div className="grid grid-cols-3 gap-2 mb-8 bg-slate-900/50 p-3 rounded-2xl border border-white/5">
          <div className="flex flex-col items-center text-center p-2">
            <Globe className="w-4 h-4 text-indigo-400 mb-1" />
            <span className="text-[10px] font-bold text-slate-300">Bilingual Support</span>
          </div>
          <div className="flex flex-col items-center text-center p-2 border-x border-white/5">
            <MessageSquare className="w-4 h-4 text-emerald-400 mb-1" />
            <span className="text-[10px] font-bold text-slate-300">Instant Corrections</span>
          </div>
          <div className="flex flex-col items-center text-center p-2">
            <Award className="w-4 h-4 text-amber-400 mb-1" />
            <span className="text-[10px] font-bold text-slate-300">Detailed Analytics</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-200 text-xs font-semibold text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Your Avatar
            </label>
            <div className="flex flex-wrap items-center gap-3 bg-slate-900/30 p-3 rounded-2xl border border-white/5">
              {AVATARS.map((av) => (
                <button
                  type="button"
                  key={av}
                  onClick={() => setSelectedAvatar(av)}
                  className={`relative rounded-full overflow-hidden w-11 h-11 transition-all ${
                    selectedAvatar === av
                      ? "ring-4 ring-indigo-500 scale-105"
                      : "opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={av} alt="Avatar option" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                First Name / Nickname
              </label>
              <input
                id="name"
                type="text"
                placeholder="e.g. Maria"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-900/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="maria@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-900/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="nativeLanguage" className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Your Native Language
              </label>
              <select
                id="nativeLanguage"
                value={nativeLanguage}
                onChange={(e) => setNativeLanguage(e.target.value)}
                className="w-full bg-slate-900/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer"
              >
                {NATIVE_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang} className="bg-slate-950 text-white">
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                English Experience Level
              </label>
              <div className="grid grid-cols-3 gap-1 bg-slate-900/60 p-1 rounded-xl border border-white/5">
                {(["Beginner", "Intermediate", "Advanced"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`py-2 px-1 text-[11px] font-bold rounded-lg transition-all ${
                      level === lvl
                        ? "bg-indigo-600 text-white shadow"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-indigo-500 via-purple-600 to-emerald-500 text-white py-3.5 px-6 rounded-xl font-bold text-sm hover:from-indigo-600 hover:via-purple-700 hover:to-emerald-600 transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98] flex items-center justify-center gap-2 mt-2"
          >
            Start Fluent Coaching
            <Sparkles className="w-4 h-4 text-white animate-pulse" />
          </button>
        </form>

        <div className="flex items-center justify-center gap-1.5 mt-6 text-[10px] text-slate-500">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>FluentAI automatically personalizes exercises for your chosen level.</span>
        </div>
      </div>
    </div>
  );
}
