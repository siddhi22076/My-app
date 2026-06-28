import React, { useState } from "react";
import { UserProfile, ConversationSession, Flashcard, Badge, LearningPlan } from "../types";
import { LEARNING_MODES, INITIAL_BADGES } from "../data";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";
import {
  Flame,
  Award,
  BookOpen,
  TrendingUp,
  Sparkles,
  Play,
  RotateCw,
  CheckCircle,
  HelpCircle,
  Clock,
  ArrowRight,
  GraduationCap,
  Volume2,
  Lock,
  ChevronRight,
  User,
  Settings
} from "lucide-react";

interface DashboardProps {
  user: UserProfile;
  onNavigate: (screen: string, options?: any) => void;
  onUpdateUser: (updatedUser: UserProfile) => void;
}

export default function Dashboard({ user, onNavigate, onUpdateUser }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<"practice" | "vocab" | "plan">("practice");
  const [flippedCardId, setFlippedCardId] = useState<string | null>(null);
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [learningPlan, setLearningPlan] = useState<LearningPlan | null>(() => {
    const cached = localStorage.getItem(`fluent_ai_plan_${user.id}`);
    return cached ? JSON.parse(cached) : null;
  });

  // Safe fallback list of past sessions to draw charts from
  const getChartData = () => {
    const sessionsJson = localStorage.getItem(`fluent_ai_history_${user.id}`);
    const sessions: ConversationSession[] = sessionsJson ? JSON.parse(sessionsJson) : [];

    if (sessions.length === 0) {
      // Premium default starting points reflecting user's chosen starting level
      const base = user.level === "Beginner" ? 55 : user.level === "Intermediate" ? 72 : 85;
      return [
        { name: "Initial", Fluency: base - 5, Grammar: base - 2, Pronunciation: base - 8, Vocabulary: base - 4, Overall: base - 5 },
        { name: "Placement", Fluency: base - 2, Grammar: base, Pronunciation: base - 4, Vocabulary: base - 1, Overall: base - 2 },
        { name: "First Session", Fluency: base, Grammar: base + 2, Pronunciation: base, Vocabulary: base + 3, Overall: base + 1 }
      ];
    }

    return sessions.map((s, idx) => ({
      name: `Session ${idx + 1}`,
      Fluency: s.scores?.fluency || 70,
      Grammar: s.scores?.grammar || 70,
      Pronunciation: s.scores?.pronunciation || 70,
      Vocabulary: s.scores?.vocabulary || 70,
      Overall: s.scores?.overall || 70
    }));
  };

  // Trigger Personalized Learning Plan creation from server
  const generatePersonalPlan = async () => {
    setGeneratingPlan(true);
    try {
      const sampleWeaknesses = [
        user.level === "Beginner" ? "Basic preposition usage" : "Subtle tense consistency",
        "Pacing and avoiding filler words like 'um' or 'like'",
        "Expanding vocabulary for native speaker idioms"
      ];

      const sampleErrors = user.flashcards.slice(0, 3).map(fc => ({
        original: `I want to be more good in speaking English.`,
        corrected: `I want to become better at speaking English.`,
        explanation: `Use 'better at' instead of 'more good in' for comparative adjective structures.`
      }));

      const res = await fetch("/api/gemini/learning-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weaknesses: sampleWeaknesses,
          pastErrors: sampleErrors,
          level: user.level
        })
      });

      if (!res.ok) {
        throw new Error("Failed to compile customized plan from Gemini.");
      }

      const data = await res.json();
      setLearningPlan(data);
      localStorage.setItem(`fluent_ai_plan_${user.id}`, JSON.stringify(data));
    } catch (err) {
      console.error(err);
      alert("Tutor had a minor network issue generating your plan. Here is a baseline plan compiled instead.");
      // fallback beautiful plan
      const fallbackPlan: LearningPlan = {
        recommendedFocusArea: "Enhance vocabulary depth and reduce conversational filler phrases",
        dailyExercisePlan: [
          { day: "Day 1: Preposition Polishing", exerciseType: "Speak 2 minutes about your room", instructions: "Avoid using the filler word 'like' or 'um'. Notice 'on the desk' vs 'in the drawer'.", targetSkill: "Prepositions" },
          { day: "Day 2: Career Presentation", exerciseType: "Tell me about your job/studies", instructions: "Introduce 3 new business English verbs: 'leverage', 'collaborate', 'streamline'.", targetSkill: "Business Vocabulary" },
          { day: "Day 3: Speed Practice", exerciseType: "Describe a photo", instructions: "Try speaking at a natural pace. Record your transcript and check accuracy.", targetSkill: "Fluency" },
          { day: "Day 4: Passive Voice Review", exerciseType: "Describe a process", instructions: "Practice changing 'They make shoes here' to 'Shoes are manufactured here'.", targetSkill: "Grammar Structure" },
          { day: "Day 5: Scenario Roleplay", exerciseType: "Rent a car / Ask directions", instructions: "Gently explain your problem. Use polite modal structures like 'Could you please...'.", targetSkill: "Practical Phrasing" },
          { day: "Day 6: Advanced Idioms", exerciseType: "Express extreme opinion", instructions: "Replace basic terms with advanced idioms: 'over the moon', 'once in a blue moon'.", targetSkill: "Expressive English" },
          { day: "Day 7: Mock Exam", exerciseType: "Answer 3 random Part 1 questions", instructions: "Formulate full sentence responses without short cuts.", targetSkill: "TOEFL/IELTS Prep" }
        ],
        vocabularyRecommendations: ["articulate", "convey", "paramount", "meticulous"],
        coachingAdvice: "Maintain a daily 10-minute check-in. Consistent speaking is far superior to weekly cramming."
      };
      setLearningPlan(fallbackPlan);
      localStorage.setItem(`fluent_ai_plan_${user.id}`, JSON.stringify(fallbackPlan));
    } finally {
      setGeneratingPlan(false);
    }
  };

  const toggleFlashcardMastery = (fcId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent card flip when marking mastered
    const updatedCards = user.flashcards.map(fc => {
      if (fc.id === fcId) {
        return { ...fc, mastered: !fc.mastered };
      }
      return fc;
    });

    onUpdateUser({
      ...user,
      flashcards: updatedCards
    });
  };

  const getAveragedOverallScore = () => {
    const data = getChartData();
    if (data.length === 0) return 0;
    const sum = data.reduce((acc, curr) => acc + curr.Overall, 0);
    return Math.round(sum / data.length);
  };

  return (
    <div className="space-y-8">
      {/* 1. TOP BENTO ROW STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Streak Bento */}
        <div className="relative glass-panel bg-slate-900/40 p-5 rounded-2xl border border-white/5 flex flex-col justify-between overflow-hidden group hover:border-indigo-500/30 transition-all duration-300">
          <div className="absolute top-2 right-2 w-12 h-12 bg-orange-500/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <Flame className="w-6 h-6 text-orange-500 animate-pulse" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Daily Streak</p>
            <p className="text-3xl font-black text-white mt-1">{user.streakCount} Days</p>
          </div>
          <p className="text-[10px] text-slate-400 mt-4 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block animate-ping"></span>
            Active today
          </p>
        </div>

        {/* Experience Points Bento */}
        <div className="relative glass-panel bg-slate-900/40 p-5 rounded-2xl border border-white/5 flex flex-col justify-between overflow-hidden group hover:border-indigo-500/30 transition-all duration-300">
          <div className="absolute top-2 right-2 w-12 h-12 bg-indigo-500/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <Sparkles className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total Points</p>
            <p className="text-3xl font-black text-indigo-300 mt-1">{user.totalXP} XP</p>
          </div>
          <p className="text-[10px] text-slate-400 mt-4">
            Leveling up at 500 XP
          </p>
        </div>

        {/* Conversations Finished Bento */}
        <div className="relative glass-panel bg-slate-900/40 p-5 rounded-2xl border border-white/5 flex flex-col justify-between overflow-hidden group hover:border-indigo-500/30 transition-all duration-300">
          <div className="absolute top-2 right-2 w-12 h-12 bg-emerald-500/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <BookOpen className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Conversations</p>
            <p className="text-3xl font-black text-emerald-300 mt-1">{user.completedCount}</p>
          </div>
          <p className="text-[10px] text-slate-400 mt-4">
            Completed practice sessions
          </p>
        </div>

        {/* Average Proficiency Bento */}
        <div className="relative glass-panel bg-slate-900/40 p-5 rounded-2xl border border-white/5 flex flex-col justify-between overflow-hidden group hover:border-indigo-500/30 transition-all duration-300">
          <div className="absolute top-2 right-2 w-12 h-12 bg-amber-500/5 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <TrendingUp className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Fluency Rank</p>
            <p className="text-3xl font-black text-amber-300 mt-1">{getAveragedOverallScore()}%</p>
          </div>
          <p className="text-[10px] text-slate-400 mt-4">
            Level: <strong className="text-slate-200">{user.level}</strong>
          </p>
        </div>
      </div>

      {/* 2. MAIN GRID - ANALYTICS & RECHART GRAPH */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recharts Analytics Area */}
        <div className="lg:col-span-2 glass-panel bg-slate-900/20 p-6 rounded-3xl border border-white/5 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              Dynamic Performance Timeline
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Real-time multi-dimensional evaluation charting your fluency, grammar accuracy, and pronunciation trends.
            </p>
          </div>

          <div className="h-[240px] w-full mt-6 text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={getChartData()} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis domain={[40, 100]} stroke="#64748b" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.1)", borderRadius: "12px", color: "#fff" }}
                />
                <Legend iconType="circle" />
                <Line type="monotone" dataKey="Fluency" stroke="#38bdf8" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="Grammar" stroke="#a78bfa" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Pronunciation" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Vocabulary" stroke="#f59e0b" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="Overall" stroke="#ec4899" strokeWidth={3.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Badges Drawer Bento Box */}
        <div className="glass-panel bg-slate-900/20 p-6 rounded-3xl border border-white/5 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              Achievement Badges
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Earn status insignias as you conquer speech structures and speak fluently.
            </p>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-3 gap-3 my-4">
            {INITIAL_BADGES.map((badge) => {
              // check if user unlocked it
              const unlocked = user.badges.some((b) => b.id === badge.id);
              return (
                <button
                  key={badge.id}
                  onClick={() => setSelectedBadge(badge)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all ${
                    unlocked
                      ? "bg-slate-950/60 border-indigo-500/20 shadow-lg shadow-indigo-500/5 hover:scale-105"
                      : "bg-slate-950/20 border-white/5 opacity-40 hover:opacity-70"
                  }`}
                >
                  <span className="text-2xl mb-1.5 animate-float" style={{ animationDelay: `${badge.id === "streak_3" ? "0.5s" : "0s"}` }}>
                    {badge.icon}
                  </span>
                  <span className="text-[8px] font-bold text-slate-300 text-center truncate max-w-full">
                    {badge.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-3 bg-slate-950/40 rounded-2xl border border-white/5 text-[10px] text-slate-400 flex items-center justify-between">
            <span>Unlocked: <strong>{user.badges.length}</strong> / {INITIAL_BADGES.length}</span>
            <span className="text-indigo-400 font-semibold">Tutor Badges</span>
          </div>
        </div>
      </div>

      {/* 3. DYNAMIC CONTENT TABS */}
      <div>
        {/* Navigation tabs */}
        <div className="flex border-b border-white/5 mb-6">
          <button
            onClick={() => setActiveTab("practice")}
            className={`py-3 px-6 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "practice"
                ? "border-indigo-500 text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Play className="w-3.5 h-3.5 text-indigo-400" />
            Speaking Modes
          </button>
          <button
            onClick={() => setActiveTab("vocab")}
            className={`py-3 px-6 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "vocab"
                ? "border-indigo-500 text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
            Vocabulary Flashcards ({user.flashcards.length})
          </button>
          <button
            onClick={() => setActiveTab("plan")}
            className={`py-3 px-6 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "plan"
                ? "border-indigo-500 text-white"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 text-indigo-400" />
            Personal Learning Plan
          </button>
        </div>

        {/* Tab 1: Speaking Practice Rooms */}
        {activeTab === "practice" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-200">Select Practice Mode</h3>
                <p className="text-xs text-slate-400 mt-0.5">Pick a structured or free speaking context. Your friendly coach adapts to any topic instantly.</p>
              </div>
              <div className="flex items-center gap-1 text-[11px] bg-slate-900/60 p-1.5 rounded-xl border border-white/5">
                <span className="text-slate-400 px-2 font-semibold">Tutor voice:</span>
                <span className="text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg font-bold">Kore (Zephyr compatible)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {LEARNING_MODES.map((mode) => (
                <div
                  key={mode.id}
                  className="glass-panel bg-slate-900/20 p-5 rounded-2xl border border-white/5 hover:border-indigo-500/40 hover:bg-slate-900/30 hover:shadow-lg hover:shadow-indigo-500/5 group transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform duration-300">
                      {mode.icon}
                    </div>
                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-indigo-400 bg-indigo-500/5 px-2 py-0.5 rounded-md">
                      {mode.category}
                    </span>
                    <h4 className="text-sm font-bold text-white mt-2 group-hover:text-indigo-300 transition-colors">
                      {mode.name}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {mode.description}
                    </p>
                  </div>

                  <button
                    onClick={() => onNavigate("practice_room", { mode })}
                    className="w-full bg-slate-950 hover:bg-indigo-600 hover:text-white text-indigo-300 border border-indigo-500/20 hover:border-transparent py-2.5 px-4 rounded-xl font-bold text-xs mt-6 flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    Enter Practice
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Vocabulary Flashcards */}
        {activeTab === "vocab" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-200">Interactive Vocabulary Deck</h3>
                <p className="text-xs text-slate-400 mt-0.5">Click a card to flip it and reveal translation, antonyms, synonyms, and pronunciation stress.</p>
              </div>
              <div className="text-xs bg-slate-900/60 border border-white/5 rounded-xl px-4 py-2 flex items-center gap-4">
                <span>Total Words: <strong>{user.flashcards.length}</strong></span>
                <span className="text-emerald-400">Mastered: <strong>{user.flashcards.filter(f => f.mastered).length}</strong></span>
              </div>
            </div>

            {user.flashcards.length === 0 ? (
              <div className="p-10 text-center glass-panel bg-slate-900/10 border border-white/5 rounded-2xl max-w-md mx-auto">
                <BookOpen className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-white">Your Flashcard deck is empty</h4>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Start conversing with FluentAI! Complex words introduced during discussions will automatically be added as flashcards for you to review and master here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {user.flashcards.map((fc) => {
                  const isFlipped = flippedCardId === fc.id;
                  return (
                    <div
                      key={fc.id}
                      onClick={() => setFlippedCardId(isFlipped ? null : fc.id)}
                      className="h-64 cursor-pointer relative perspective"
                    >
                      {/* CARD WRAPPER WITH 3D ROTATION */}
                      <div
                        className={`w-full h-full duration-500 transform-style transition-all ${
                          isFlipped ? "rotate-y-180" : ""
                        }`}
                      >
                        {/* FRONT SIDE */}
                        <div className="absolute inset-0 backface-hidden glass-panel bg-slate-950/60 border border-white/10 rounded-2xl p-6 flex flex-col justify-between shadow-lg">
                          <div className="flex justify-between items-start">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md">
                              {fc.pronunciation}
                            </span>
                            <button
                              onClick={(e) => toggleFlashcardMastery(fc.id, e)}
                              className={`p-1 rounded-lg transition-colors ${
                                fc.mastered
                                  ? "text-emerald-400 bg-emerald-500/10"
                                  : "text-slate-500 hover:text-white bg-slate-900/40"
                              }`}
                              title={fc.mastered ? "Mark as Learning" : "Mark as Mastered"}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="my-auto text-center">
                            <h4 className="text-2xl font-black text-white tracking-tight">{fc.word}</h4>
                            <p className="text-xs text-slate-400 mt-2 italic px-4 line-clamp-2">
                              {fc.definition}
                            </p>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-white/5 pt-3">
                            <span>Tap to see meaning</span>
                            <span className="flex items-center gap-1">
                              Flip <RotateCw className="w-3 h-3 text-indigo-400" />
                            </span>
                          </div>
                        </div>

                        {/* BACK SIDE */}
                        <div className="absolute inset-0 backface-hidden rotate-y-180 glass-panel bg-slate-950/90 border border-indigo-500/20 rounded-2xl p-5 flex flex-col justify-between shadow-xl">
                          <div>
                            <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-2.5">
                              <span className="text-xs font-black text-indigo-300">{fc.word}</span>
                              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                                {fc.meaningInNative}
                              </span>
                            </div>

                            <p className="text-[10px] leading-relaxed text-slate-300">
                              <strong>Usage:</strong> "{fc.exampleSentence}"
                            </p>

                            <div className="grid grid-cols-2 gap-2 mt-3 text-[9px]">
                              <div className="p-1.5 bg-slate-900/60 rounded-lg">
                                <span className="text-slate-500 font-bold block uppercase tracking-wider">Synonyms</span>
                                <span className="text-indigo-200 mt-0.5 block truncate">
                                  {fc.synonyms.join(", ") || "None"}
                                </span>
                              </div>
                              <div className="p-1.5 bg-slate-900/60 rounded-lg">
                                <span className="text-slate-500 font-bold block uppercase tracking-wider">Antonyms</span>
                                <span className="text-indigo-200 mt-0.5 block truncate">
                                  {fc.antonyms.join(", ") || "None"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="text-[9px] text-slate-500 text-center flex items-center justify-center gap-1 border-t border-white/5 pt-2">
                            <span>Tap to return</span>
                            <RotateCw className="w-2.5 h-2.5 text-indigo-400" />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Personal Learning Plan */}
        {activeTab === "plan" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-200">Personalized 7-Day Speaking Plan</h3>
                <p className="text-xs text-slate-400 mt-0.5">A high-quality speaking curriculum compiled by Gemini, tailored for your level ({user.level}) and native language.</p>
              </div>
              <button
                onClick={generatePersonalPlan}
                disabled={generatingPlan}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs py-2.5 px-5 rounded-xl transition-all shadow-md flex items-center gap-2"
              >
                {generatingPlan ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-indigo-200 border-t-transparent rounded-full animate-spin"></span>
                    Analyzing weaknesses...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-white" />
                    Compile Personalized Plan
                  </>
                )}
              </button>
            </div>

            {!learningPlan ? (
              <div className="p-12 text-center glass-panel bg-slate-900/10 border border-white/5 rounded-3xl max-w-xl mx-auto flex flex-col items-center">
                <div className="w-14 h-14 bg-indigo-500/10 rounded-full flex items-center justify-center text-3xl mb-4 animate-bounce-slow">
                  🎯
                </div>
                <h4 className="text-base font-bold text-white">Unlock Your Personalized speaking Plan</h4>
                <p className="text-xs text-slate-400 mt-2 max-w-sm leading-relaxed">
                  We'll review your native background, vocabulary errors, and speech patterns to compile an interactive daily practice track.
                </p>
                <button
                  onClick={generatePersonalPlan}
                  disabled={generatingPlan}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 text-white font-bold text-xs py-3 px-6 rounded-xl mt-6 transition-all"
                >
                  Generate Plan Now
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 7 Day Calendar */}
                <div className="lg:col-span-2 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">7-Day Practice Routine</h4>
                  <div className="space-y-3">
                    {learningPlan.dailyExercisePlan.map((ex, idx) => (
                      <div
                        key={idx}
                        className="p-4 bg-slate-950/40 hover:bg-slate-950/60 rounded-2xl border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md">
                              {ex.day}
                            </span>
                            <span className="text-[10px] text-slate-500">({ex.targetSkill})</span>
                          </div>
                          <p className="text-sm font-bold text-white mt-1">{ex.exerciseType}</p>
                          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{ex.instructions}</p>
                        </div>
                        <button
                          onClick={() => {
                            // find a speaking mode to direct them to
                            const mode = LEARNING_MODES.find(m => m.id === "free_conv") || LEARNING_MODES[0];
                            onNavigate("practice_room", { mode });
                          }}
                          className="bg-slate-900 hover:bg-indigo-600 text-[10px] font-bold text-slate-300 hover:text-white py-2 px-3 rounded-lg border border-white/5 transition-all self-start sm:self-center shrink-0"
                        >
                          Start Day
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendations and Advice Column */}
                <div className="space-y-6">
                  {/* Focus Area */}
                  <div className="p-5 bg-indigo-950/20 rounded-2xl border border-indigo-500/10">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-400 block mb-1">Recommended Focus</span>
                    <h5 className="text-sm font-black text-white">{learningPlan.recommendedFocusArea}</h5>
                  </div>

                  {/* Recommended Vocab */}
                  <div className="p-5 bg-slate-950/40 rounded-2xl border border-white/5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-3">Vocabulary Recommendations</span>
                    <div className="flex flex-wrap gap-2">
                      {learningPlan.vocabularyRecommendations.map((v, i) => (
                        <span key={i} className="text-xs text-indigo-300 bg-slate-900 border border-indigo-500/10 px-3 py-1.5 rounded-xl font-bold font-mono">
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Coach Advice */}
                  <div className="p-5 bg-slate-950/40 rounded-2xl border border-white/5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-2">Coach Advice</span>
                    <p className="text-xs text-slate-300 leading-relaxed italic">
                      "{learningPlan.coachingAdvice}"
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. DETAILS MODALS FOR BADGES */}
      {selectedBadge && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedBadge(null)}>
          <div className="glass-panel max-w-sm w-full bg-slate-950 border border-white/10 rounded-3xl p-6 text-center shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
            <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center text-4xl mx-auto mb-4 animate-float">
              {selectedBadge.icon}
            </div>
            <h4 className="text-lg font-black text-white">{selectedBadge.name}</h4>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed px-2">
              {selectedBadge.description}
            </p>

            {/* Check unlock status */}
            {user.badges.some((b) => b.id === selectedBadge.id) ? (
              <div className="mt-6 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-bold">
                Unlocked ✓
              </div>
            ) : (
              <div className="mt-6 p-2 bg-slate-900 border border-white/5 rounded-xl text-slate-500 text-xs font-bold flex items-center justify-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> Locked Achievement
              </div>
            )}

            <button
              onClick={() => setSelectedBadge(null)}
              className="mt-4 text-xs font-bold text-indigo-400 hover:text-indigo-300 py-1"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
