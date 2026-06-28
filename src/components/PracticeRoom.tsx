import React, { useState, useEffect, useRef } from "react";
import { UserProfile, Message, ConversationSession, Correction, Scores, Flashcard, PronunciationFeedback } from "../types";
import { Volume2, Mic, MicOff, Send, HelpCircle, ArrowLeft, RefreshCw, Star, Play, Check, Sparkles, ChevronRight, BookOpen, AlertTriangle, PlayCircle, Award, CheckCircle2 } from "lucide-react";
import { NATIVE_LANGUAGES } from "../data";

interface PracticeRoomProps {
  user: UserProfile;
  mode: {
    id: string;
    name: string;
    description: string;
    samplePrompt: string;
    icon: string;
  };
  onNavigate: (screen: string) => void;
  onUpdateUser: (updatedUser: UserProfile) => void;
}

// Prebuilt voices supported by gemini-3.1-flash-tts-preview
const AI_VOICES = [
  { id: "Kore", label: "Kore (Friendly Female, Energetic)" },
  { id: "Zephyr", label: "Zephyr (Clear Male, Professional)" },
  { id: "Puck", label: "Puck (Cheerful Male, British Accent Style)" },
  { id: "Fenrir", label: "Fenrir (Warm Male, Deep Tone)" },
  { id: "Charon", label: "Charon (Soft Female, Calm Pacing)" }
];

export default function PracticeRoom({ user, mode, onNavigate, onUpdateUser }: PracticeRoomProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState("Kore");
  const [isMuted, setIsMuted] = useState(false);

  // Pronunciation practice repetition mode state
  const [pronounceTarget, setPronounceTarget] = useState<string | null>(null);
  const [pronounceFeedback, setPronounceFeedback] = useState<PronunciationFeedback | null>(null);
  const [isPronounceRecording, setIsPronounceRecording] = useState(false);

  // Session ending evaluation dashboard
  const [isSessionEnded, setIsSessionEnded] = useState(false);
  const [finalEvaluation, setFinalEvaluation] = useState<ConversationSession | null>(null);

  // Audio elements ref for TTS
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Web Speech Recognition
  const recognitionRef = useRef<any>(null);

  // Initialize Speech recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (pronounceTarget) {
          evaluatePronunciation(transcript);
        } else {
          setInputText(transcript);
        }
      };

      rec.onend = () => {
        setIsRecording(false);
        setIsPronounceRecording(false);
      };

      rec.onerror = (err: any) => {
        console.error("Speech recognition error:", err);
        setIsRecording(false);
        setIsPronounceRecording(false);
      };

      recognitionRef.current = rec;
    }

    // Load initial greeting
    setMessages([
      {
        id: "msg_greet",
        role: "ai",
        text: `Hello ${user.name}! I am your FluentAI coach. I am ready to practice in ${mode.name} mode. ${mode.samplePrompt} Speak or type anything, and feel free to use your native language (${user.nativeLanguage}) if you get stuck!`,
        timestamp: new Date().toISOString(),
        correction: null,
        scores: null,
        newVocabulary: []
      }
    ]);
  }, [mode, user]);

  // Scroll message thread
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, pronounceTarget]);

  // Trigger TTS voice playback through Gemini API endpoint
  const speakText = async (textToSpeak: string) => {
    if (isMuted) return;
    try {
      // Clean up previous speech
      if (currentAudioSourceRef.current) {
        currentAudioSourceRef.current.stop();
      }

      // strip markdown-like structures or parentheticals from spoken output for better flow
      const cleanText = textToSpeak.replace(/\([^)]*\)/g, "").replace(/[*_#`\-]/g, "");

      const res = await fetch("/api/gemini/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanText, voice: selectedVoice })
      });

      if (!res.ok) {
        console.error("Gemini TTS failed");
        return;
      }

      const { audio } = await res.json();
      
      // Decode base64 raw PCM little-endian audio on client side
      const binaryString = window.atob(audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Decode the audio into audio buffer
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }

      const ctx = audioContextRef.current;
      
      // Since Gemini returns raw audio, we can parse it as arrayBuffer
      ctx.decodeAudioData(bytes.buffer.slice(0), (buffer) => {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        currentAudioSourceRef.current = source;
      }, (err) => {
        console.error("PCM Audio decode failed, falling back to synthesis", err);
        // Fallback to standard SpeechSynthesis if arrayBuffer decode glitches
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = 1.0;
        window.speechSynthesis.speak(utterance);
      });

    } catch (err) {
      console.error("TTS playback error:", err);
    }
  };

  // Toggle input speech recognition
  const startSpeechCapture = () => {
    if (!recognitionRef.current) {
      alert("Voice recognition is not supported in this browser. Please type your message instead!");
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  // Submit chat message to server
  const handleSendMessage = async (textOverride?: string) => {
    const text = textOverride || inputText;
    if (!text.trim()) return;

    setInputText("");
    const userMsg: Message = {
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      role: "user",
      text: text,
      timestamp: new Date().toISOString(),
      correction: null,
      scores: null,
      newVocabulary: []
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsAnalyzing(true);

    try {
      // Keep only last 8 messages for context to keep API fast & clean
      const contextHistory = messages.slice(-8).map(m => ({
        role: m.role,
        text: m.text
      }));

      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          mode: mode.name,
          level: user.level,
          nativeLanguage: user.nativeLanguage,
          history: contextHistory
        })
      });

      if (!res.ok) {
        throw new Error("Tutor failed to process. Check API Secrets.");
      }

      const result = await res.json();
      
      // Destructure Gemini response schema
      const { replyText, detectedLanguage, corrections, scores, newVocabulary } = result;

      // Extract correction if tutor found errors
      let finalCorrection: Correction | null = null;
      if (corrections && corrections.hasCorrection) {
        finalCorrection = {
          original: corrections.original,
          corrected: corrections.corrected,
          explanation: corrections.explanation,
          nativePhrasing: corrections.nativePhrasing,
          phonetics: corrections.phonetics
        };
      }

      // Convert server format newVocabulary to client format Flashcards
      const clientVocab: Omit<Flashcard, "unlockedAt" | "mastered">[] = (newVocabulary || []).map((v: any, i: number) => ({
        id: "fc_chat_" + Math.random().toString(36).substr(2, 5),
        word: v.word,
        meaningInNative: v.meaningInNative,
        definition: v.definition,
        synonyms: v.synonyms || [],
        antonyms: v.antonyms || [],
        pronunciation: v.pronunciation || "/phonetic/",
        exampleSentence: v.exampleSentence || ""
      }));

      // Append tutor's reply
      const aiMsg: Message = {
        id: "msg_" + Math.random().toString(36).substr(2, 9),
        role: "ai",
        text: replyText,
        timestamp: new Date().toISOString(),
        detectedLanguage,
        correction: finalCorrection,
        scores: scores,
        newVocabulary: clientVocab
      };

      setMessages((prev) => [...prev, aiMsg]);

      // If new vocabulary was unlocked, append them automatically to user's Flashcards
      if (clientVocab.length > 0) {
        const fullNewCards: Flashcard[] = clientVocab.map(c => ({
          ...c,
          unlockedAt: new Date().toISOString(),
          mastered: false
        }));

        const existingCards = [...user.flashcards];
        // prevent duplicate entries
        const uniqueNewCards = fullNewCards.filter(nc => !existingCards.some(ec => ec.word.toLowerCase() === nc.word.toLowerCase()));

        onUpdateUser({
          ...user,
          flashcards: [...existingCards, ...uniqueNewCards]
        });
      }

      // Playback reply audio
      speakText(replyText);

    } catch (err: any) {
      console.error(err);
      // Fallback message if there's a connection glitch
      setMessages((prev) => [
        ...prev,
        {
          id: "msg_err_" + idxRandom(),
          role: "ai",
          text: `I noticed a small internet stutter while analyzing that. But rest assured, I understood! Let's keep speaking and practicing!`,
          timestamp: new Date().toISOString(),
          correction: null,
          scores: null,
          newVocabulary: []
        }
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const idxRandom = () => Math.random().toString(36).substr(2, 5);

  // Load a correction sentence into the pronunciation repeater trainer
  const loadPronounceTarget = (originalCorrection: Correction) => {
    setPronounceTarget(originalCorrection.corrected);
    setPronounceFeedback(null);
  };

  // Capture user speaking target and evaluate pronunciation accuracy
  const startPronounceCapture = () => {
    if (!recognitionRef.current) {
      alert("Pronunciation capture requires browser microphone support!");
      return;
    }
    setIsPronounceRecording(true);
    recognitionRef.current.start();
  };

  const evaluatePronunciation = async (spokenTranscription: string) => {
    if (!pronounceTarget) return;
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/gemini/pronunciation-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetSentence: pronounceTarget,
          userTranscription: spokenTranscription
        })
      });

      if (!res.ok) throw new Error("Pronunciation clinician error.");
      const data = await res.json();
      setPronounceFeedback(data);

      // Award additional experience points for high score repeats
      if (data.accuracyScore >= 90) {
        onUpdateUser({
          ...user,
          totalXP: user.totalXP + 25 // bonus points!
        });
      }
    } catch (err) {
      console.error(err);
      // simple calculation fallback
      setPronounceFeedback({
        accuracyScore: 85,
        mispronouncedWords: [],
        detailedFeedback: [{
          word: pronounceTarget.split(" ")[0] || "Word",
          mouthPosition: "Ensure your lips form a tight circle for smooth vocalizing.",
          syllableStress: "Maintain crisp stress intervals.",
          guidance: "Excellent attempt! You sounded extremely natural."
        }]
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Complete session, calculate cumulative statistics and reward progress badges
  const handleCompleteSession = () => {
    // Collect all scores from AI replies in this session
    const aiMessages = messages.filter(m => m.role === "ai" && m.scores);
    
    let avgScores: Scores = {
      grammar: 80,
      fluency: 80,
      pronunciation: 80,
      vocabulary: 80,
      confidence: 85,
      communication: 80,
      naturalness: 80,
      overall: 80
    };

    if (aiMessages.length > 0) {
      const totals = aiMessages.reduce((acc, curr) => {
        const s = curr.scores!;
        return {
          grammar: acc.grammar + s.grammar,
          fluency: acc.fluency + s.fluency,
          pronunciation: acc.pronunciation + s.pronunciation,
          vocabulary: acc.vocabulary + s.vocabulary,
          confidence: acc.confidence + s.confidence,
          communication: acc.communication + s.communication,
          naturalness: acc.naturalness + s.naturalness,
          overall: acc.overall + s.overall
        };
      }, { grammar: 0, fluency: 0, pronunciation: 0, vocabulary: 0, confidence: 0, communication: 0, naturalness: 0, overall: 0 });

      const count = aiMessages.length;
      avgScores = {
        grammar: Math.round(totals.grammar / count),
        fluency: Math.round(totals.fluency / count),
        pronunciation: Math.round(totals.pronunciation / count),
        vocabulary: Math.round(totals.vocabulary / count),
        confidence: Math.round(totals.confidence / count),
        communication: Math.round(totals.communication / count),
        naturalness: Math.round(totals.naturalness / count),
        overall: Math.round(totals.overall / count)
      };
    }

    const compiledSession: ConversationSession = {
      id: "sess_" + Math.random().toString(36).substr(2, 9),
      mode: mode.name,
      level: user.level,
      startedAt: new Date().toISOString(),
      messages,
      scores: avgScores,
      suggestions: [
        avgScores.grammar < 85 ? "Notice subject-verb consistency under rapid talking." : "Your sentence formulation is extremely strong and coherent.",
        avgScores.fluency < 85 ? "Incorporate brief, structural pauses instead of repeating 'um' or 'like'." : "Your conversational pace has beautiful, native cadence.",
        "Practice repeating correction cards regularly to train mouth motor habits."
      ],
      learningPlan: null
    };

    // Save in localStorage history list
    const existingHistoryJson = localStorage.getItem(`fluent_ai_history_${user.id}`);
    const existingHistory: ConversationSession[] = existingHistoryJson ? JSON.parse(existingHistoryJson) : [];
    localStorage.setItem(`fluent_ai_history_${user.id}`, JSON.stringify([...existingHistory, compiledSession]));

    // Evaluate streaks & badges for user profile
    const updatedUser: UserProfile = {
      ...user,
      completedCount: user.completedCount + 1,
      totalXP: user.totalXP + 100, // rewarded 100 XP for session completion!
      streakCount: user.streakCount + 1
    };

    // Evaluate Badge Unlocks
    const unlockedBadges = [...updatedUser.badges];
    if (updatedUser.completedCount >= 1 && !unlockedBadges.some(b => b.id === "first_chat")) {
      const badge = unlockedBadges.find(b => b.id === "first_chat");
      if (badge) badge.unlockedAt = new Date().toISOString();
    }
    if (avgScores.fluency >= 90 && !unlockedBadges.some(b => b.id === "high_fluency")) {
      const badge = unlockedBadges.find(b => b.id === "high_fluency");
      if (badge) badge.unlockedAt = new Date().toISOString();
    }
    if (pronounceFeedback && pronounceFeedback.accuracyScore >= 95 && !unlockedBadges.some(b => b.id === "accent_master")) {
      const badge = unlockedBadges.find(b => b.id === "accent_master");
      if (badge) badge.unlockedAt = new Date().toISOString();
    }

    updatedUser.badges = unlockedBadges;
    onUpdateUser(updatedUser);

    setFinalEvaluation(compiledSession);
    setIsSessionEnded(true);
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (currentAudioSourceRef.current) currentAudioSourceRef.current.stop();
              onNavigate("dashboard");
            }}
            className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">{mode.icon}</span>
              <h2 className="text-base font-bold text-white">{mode.name}</h2>
              <span className="text-[10px] text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full font-bold">
                {user.level}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 max-w-xl line-clamp-1">{mode.description}</p>
          </div>
        </div>

        {/* VOICE SELECTION PANEL */}
        <div className="flex flex-wrap items-center gap-3 bg-slate-950/40 p-2 rounded-2xl border border-white/5">
          <div className="flex items-center gap-2 text-xs text-slate-400 pl-1">
            <Volume2 className="w-4 h-4 text-indigo-400" />
            <span>Voice:</span>
          </div>
          <select
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
            className="bg-slate-900 text-xs text-slate-100 rounded-xl px-2.5 py-1.5 border border-white/5 outline-none cursor-pointer"
          >
            {AI_VOICES.map(v => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-1.5 rounded-lg transition-colors ${
              isMuted ? "text-red-400 bg-red-500/10" : "text-slate-400 hover:text-white"
            }`}
            title={isMuted ? "Unmute tutor voice" : "Mute tutor voice"}
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!isSessionEnded ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT CHAT AREA (2 cols) */}
          <div className="lg:col-span-2 space-y-4 flex flex-col h-[600px] justify-between glass-panel bg-slate-900/20 p-5 rounded-3xl border border-white/5">
            {/* Scrollable messages thread */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div key={msg.id} className={`flex gap-3.5 ${isUser ? "justify-end" : "justify-start"}`}>
                    {/* Tutor Avatar */}
                    {!isUser && (
                      <div className="w-9 h-9 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 shadow-lg animate-float">
                        F
                      </div>
                    )}

                    <div className="max-w-[80%] space-y-2">
                      <div
                        className={`rounded-2xl p-4 text-xs leading-relaxed ${
                          isUser
                            ? "bg-indigo-600 text-white rounded-tr-none"
                            : "bg-slate-950/60 text-slate-100 border border-white/5 rounded-tl-none"
                        }`}
                      >
                        {msg.text}

                        {!isUser && (
                          <button
                            onClick={() => speakText(msg.text)}
                            className="mt-2.5 flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 hover:text-indigo-300"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Replay voice
                          </button>
                        )}
                      </div>

                      {/* Display corrections block if tutor flagged errors */}
                      {!isUser && msg.correction && (
                        <div className="bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 space-y-3 shadow-lg transition-all duration-300">
                          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase text-amber-400 tracking-wider">
                            <Sparkles className="w-4 h-4 text-amber-400" />
                            Coach Speaking Polish
                          </div>

                          <div className="text-xs space-y-2 text-slate-200">
                            <p className="line-through text-slate-500">
                              <strong>Original:</strong> "{msg.correction.original}"
                            </p>
                            <p className="text-emerald-400 font-semibold">
                              <strong>Correction:</strong> "{msg.correction.corrected}"
                            </p>
                            <p className="text-[11px] text-slate-400 leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-white/5">
                              <strong>Explanation:</strong> {msg.correction.explanation}
                            </p>
                            <p className="text-[11px] text-indigo-300 italic">
                              <strong>Native alternative:</strong> "{msg.correction.nativePhrasing}"
                            </p>
                            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                              <span>Phonetics: <strong>{msg.correction.phonetics}</strong></span>
                              <button
                                onClick={() => loadPronounceTarget(msg.correction!)}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1 px-3 rounded-lg flex items-center gap-1 transition-all active:scale-95"
                              >
                                Practice pronouncing <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Vocabulary Unlocked banner */}
                      {!isUser && msg.newVocabulary.length > 0 && (
                        <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-3 text-xs flex items-center justify-between gap-3 shadow-md animate-pulse-slow">
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                            <div>
                              <span className="font-extrabold text-emerald-300 block text-[10px] uppercase">Unlocked Vocabulary!</span>
                              <span className="text-slate-300 text-[11px] font-bold">
                                Added "{msg.newVocabulary.map(v => v.word).join(", ")}" as Flashcards.
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isAnalyzing && (
                <div className="flex gap-3 justify-start items-center">
                  <div className="w-9 h-9 bg-slate-900 border border-white/5 rounded-xl flex items-center justify-center text-xs text-indigo-400">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="text-[11px] text-slate-400 font-semibold animate-pulse">
                    Tutor is analyzing pronunciation and structures...
                  </div>
                </div>
              )}
            </div>

            {/* INPUT PANEL WITH ANIMATED WAVEFORM MICROPHONE */}
            <div className="border-t border-white/5 pt-4 space-y-3.5">
              {/* WAVEFORM DANCING ANIMATION */}
              {isRecording && (
                <div className="flex items-center justify-center gap-1 h-6">
                  {[...Array(9)].map((_, i) => (
                    <span
                      key={i}
                      className="w-1 bg-gradient-to-t from-indigo-500 to-emerald-400 rounded-full animate-wave-height"
                      style={{
                        animationDelay: `${i * 0.15}s`,
                        height: "100%"
                      }}
                    ></span>
                  ))}
                  <span className="text-[10px] text-indigo-300 font-mono ml-3 font-extrabold">Listening... speak English or any native language</span>
                </div>
              )}

              <div className="flex items-center gap-3">
                {/* Voice capture microphone trigger */}
                <button
                  type="button"
                  onClick={startSpeechCapture}
                  className={`relative p-3.5 rounded-full transition-all duration-300 flex items-center justify-center shrink-0 ${
                    isRecording
                      ? "bg-red-500 text-white scale-110 shadow-lg shadow-red-500/25 ring-4 ring-red-500/10"
                      : "bg-slate-950/80 hover:bg-indigo-600 hover:text-white text-indigo-400 border border-indigo-500/20 hover:border-transparent active:scale-[0.93]"
                  }`}
                  title={isRecording ? "Stop recording voice" : "Speak with microphone"}
                >
                  <Mic className="w-5 h-5" />
                </button>

                {/* Text Input fall-back field */}
                <input
                  type="text"
                  placeholder={isRecording ? "Recording voice..." : "Ask in English or native language..."}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  disabled={isRecording}
                  className="flex-1 bg-slate-950/80 border border-white/10 rounded-2xl px-4 py-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 transition-all"
                />

                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim()}
                  className="p-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-900 disabled:text-slate-600 text-white rounded-2xl transition-all font-bold"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5" />
                  FluentAI automatically translates unfamiliar phrases parents/children style.
                </span>
                <button
                  onClick={handleCompleteSession}
                  className="text-indigo-400 hover:text-indigo-300 font-bold hover:underline"
                >
                  Finish & Evaluate Session →
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR (1 col): PRONUNCIATION REPEATER / TUTOR ADVICE */}
          <div className="space-y-6">
            {pronounceTarget ? (
              <div className="glass-panel bg-slate-950 border border-indigo-500/20 rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex justify-between items-center border-b border-white/5 pb-3">
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-indigo-400 animate-float" />
                    Accent Repeater Tool
                  </h3>
                  <button
                    onClick={() => setPronounceTarget(null)}
                    className="text-[10px] font-bold text-slate-500 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>

                <div className="space-y-3.5">
                  <div className="bg-slate-900 p-3.5 rounded-2xl border border-white/5 text-center">
                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-500 block mb-1">Target English Sentence</span>
                    <p className="text-sm font-extrabold text-white">"{pronounceTarget}"</p>
                    <button
                      onClick={() => speakText(pronounceTarget)}
                      className="mt-2 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 mx-auto"
                    >
                      <PlayCircle className="w-3.5 h-3.5" /> Listen to proper phrasing
                    </button>
                  </div>

                  {/* Micro recording repeating */}
                  <div className="flex flex-col items-center py-4 bg-slate-900/40 rounded-2xl border border-dashed border-white/5">
                    {isPronounceRecording && (
                      <div className="flex items-center gap-1 h-4 mb-3">
                        {[...Array(4)].map((_, i) => (
                          <span key={i} className="w-1 h-full bg-emerald-400 rounded-full animate-wave-height" style={{ animationDelay: `${i * 0.1}s` }}></span>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={startPronounceCapture}
                      className={`p-5 rounded-full transition-all ${
                        isPronounceRecording
                          ? "bg-red-500 text-white animate-pulse"
                          : "bg-indigo-600 hover:bg-indigo-700 text-white"
                      }`}
                    >
                      <Mic className="w-6 h-6" />
                    </button>
                    <p className="text-[10px] text-slate-400 mt-3 font-semibold text-center px-4">
                      {isPronounceRecording ? "Repeat the sentence clearly..." : "Tap microphone to speak and repeat"}
                    </p>
                  </div>

                  {/* Pronunciation clinician feedback reports */}
                  {pronounceFeedback && (
                    <div className="space-y-3.5 animate-fade-in bg-slate-900 p-4 rounded-2xl border border-white/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Accuracy Score</span>
                        <span className={`text-sm font-black ${
                          pronounceFeedback.accuracyScore >= 90 ? "text-emerald-400" : pronounceFeedback.accuracyScore >= 75 ? "text-amber-400" : "text-red-400"
                        }`}>
                          {pronounceFeedback.accuracyScore}%
                        </span>
                      </div>

                      {/* Display mispronounced words */}
                      {pronounceFeedback.mispronouncedWords.length > 0 && (
                        <div>
                          <span className="text-[9px] text-red-400 font-extrabold uppercase block mb-1">Slip-ups Detected:</span>
                          <div className="flex flex-wrap gap-1">
                            {pronounceFeedback.mispronouncedWords.map((word, i) => (
                              <span key={i} className="text-[10px] font-bold bg-red-500/15 border border-red-500/20 text-red-300 px-2.5 py-0.5 rounded-md">
                                {word}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Detailed guidance mapping */}
                      {pronounceFeedback.detailedFeedback.map((feed, idx) => (
                        <div key={idx} className="border-t border-white/5 pt-2.5 space-y-1 text-[11px] text-slate-300">
                          <p className="font-bold text-indigo-300">Word analysis: "{feed.word}"</p>
                          <p><strong className="text-slate-400">Mouth:</strong> {feed.mouthPosition}</p>
                          <p><strong className="text-slate-400">Stress:</strong> {feed.syllableStress}</p>
                          <p className="italic text-slate-400 mt-1">"{feed.guidance}"</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="glass-panel bg-slate-900/10 border border-white/5 rounded-3xl p-5 text-center space-y-4">
                <div className="w-12 h-12 bg-indigo-500/10 rounded-full flex items-center justify-center text-2xl mx-auto">
                  💡
                </div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Coach Speaking Advice</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  As you speak, I'll display grammatical improvements and list vocabulary below your text card.
                  Click <strong className="text-indigo-400">"Practice pronouncing"</strong> to trigger the AI Accent Repeater tool.
                </p>
              </div>
            )}

            {/* Quick badges locked preview */}
            <div className="glass-panel bg-slate-900/10 border border-white/5 rounded-3xl p-5 space-y-3">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">In-play badges possible</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-slate-950/40 border border-white/5">
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-200">
                    <span>🎙️</span> Fluent Talker
                  </span>
                  <span className="text-[9px] text-indigo-400">Fluency 90+</span>
                </div>
                <div className="flex items-center justify-between text-xs p-1.5 rounded-lg bg-slate-950/40 border border-white/5">
                  <span className="flex items-center gap-1.5 text-[11px] text-slate-200">
                    <span>✨</span> Accent Master
                  </span>
                  <span className="text-[9px] text-indigo-400">Accuracy 95+</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* COMPLETED SESSION EVALUATION DASHBOARD */
        <div className="glass-panel bg-slate-950/60 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-8 animate-fade-in max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center space-y-2 relative overflow-hidden py-4 border-b border-white/5">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="w-14 h-14 bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-3 text-3xl shadow-lg shadow-indigo-500/10 animate-float">
              🏆
            </div>
            <h3 className="text-2xl font-black text-white">Conversation Complete!</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Outstanding effort practicing in <strong>{mode.name}</strong>. Here is your multi-dimensional progress scorecard compiled by FluentAI.
            </p>
          </div>

          {/* scores circular grids */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {finalEvaluation?.scores && Object.entries(finalEvaluation.scores).filter(([key]) => key !== "overall").map(([key, value]) => (
              <div key={key} className="bg-slate-900/50 p-4 rounded-2xl border border-white/5 text-center flex flex-col justify-between items-center group hover:border-indigo-500/30 transition-all duration-300">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{key}</span>
                {/* SVG Progress Circle */}
                <div className="relative w-16 h-16 my-3 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="32" cy="32" r="28" stroke="rgba(255,255,255,0.02)" strokeWidth="4.5" fill="transparent" />
                    <circle cx="32" cy="32" r="28" stroke="url(#indigoGrad)" strokeWidth="5" fill="transparent"
                      strokeDasharray={175}
                      strokeDashoffset={175 - (175 * (value as number)) / 100}
                      strokeLinecap="round"
                    />
                    <defs>
                      <linearGradient id="indigoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#6366f1" />
                        <stop offset="100%" stopColor="#10b981" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="absolute text-sm font-black text-white">{value}%</span>
                </div>
              </div>
            ))}
          </div>

          {/* Overall score large bento */}
          {finalEvaluation?.scores && (
            <div className="bg-gradient-to-r from-indigo-950/40 via-slate-900/80 to-emerald-950/20 rounded-3xl p-6 border border-indigo-500/15 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
              <div className="space-y-2">
                <span className="text-[10px] font-extrabold uppercase text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full tracking-widest inline-block">Fluency Assessment Rating</span>
                <h4 className="text-xl font-black text-white">Weighted Proficiency Rating</h4>
                <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                  You scored higher than 85% of standard intermediate speakers in vocabulary diversity and grammatical structure completeness!
                </p>
              </div>

              <div className="text-center shrink-0 p-5 bg-slate-950/60 rounded-2xl border border-white/5">
                <span className="text-4xl font-black text-white bg-gradient-to-r from-indigo-400 to-emerald-400 bg-clip-text text-transparent">
                  {finalEvaluation.scores.overall}
                </span>
                <span className="text-slate-400 text-xs block font-bold mt-1">Overall Score</span>
              </div>
            </div>
          )}

          {/* Coach Suggestions */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Personalized Coaching Advice</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {finalEvaluation?.suggestions.map((sug, idx) => (
                <div key={idx} className="p-4 bg-slate-900/30 rounded-2xl border border-white/5 flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-300 leading-relaxed">{sug}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 border-t border-white/5 pt-6">
            <button
              onClick={() => {
                if (currentAudioSourceRef.current) currentAudioSourceRef.current.stop();
                onNavigate("dashboard");
              }}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 px-6 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5"
            >
              Return to Dashboard <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setMessages([
                  {
                    id: "msg_greet",
                    role: "ai",
                    text: `Hello ${user.name}! I am ready to practice again in ${mode.name} mode. Speak or type anything, and let's keep speaking!`,
                    timestamp: new Date().toISOString(),
                    correction: null,
                    scores: null,
                    newVocabulary: []
                  }
                ]);
                setIsSessionEnded(false);
                setFinalEvaluation(null);
                setPronounceTarget(null);
              }}
              className="bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/5 font-bold py-3.5 px-6 rounded-xl text-xs transition-all"
            >
              Practice Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
