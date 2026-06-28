export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
  streakCount: number;
  lastActiveDate: string;
  completedCount: number;
  totalXP: number;
  isPremium: boolean;
  level: "Beginner" | "Intermediate" | "Advanced";
  nativeLanguage: string;
  badges: Badge[];
  flashcards: Flashcard[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: string;
}

export interface Flashcard {
  id: string;
  word: string;
  meaningInNative: string;
  definition: string;
  synonyms: string[];
  antonyms: string[];
  pronunciation: string;
  exampleSentence: string;
  unlockedAt: string;
  mastered: boolean;
}

export interface Correction {
  original: string;
  corrected: string;
  explanation: string;
  nativePhrasing: string;
  phonetics: string;
}

export interface Scores {
  grammar: number;
  fluency: number;
  pronunciation: number;
  vocabulary: number;
  confidence: number;
  communication: number;
  naturalness: number;
  overall: number;
}

export interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  timestamp: string;
  detectedLanguage?: string;
  correction: Correction | null;
  scores: Scores | null;
  newVocabulary: Omit<Flashcard, "unlockedAt" | "mastered">[];
}

export interface ConversationSession {
  id: string;
  mode: string; // e.g., "Free Conversation", "Roleplay", "Job Interview", "Business English", etc.
  level: "Beginner" | "Intermediate" | "Advanced";
  startedAt: string;
  messages: Message[];
  scores: Scores | null;
  suggestions: string[];
  learningPlan: LearningPlan | null;
}

export interface LearningPlan {
  recommendedFocusArea: string;
  dailyExercisePlan: {
    day: string;
    exerciseType: string;
    instructions: string;
    targetSkill: string;
  }[];
  vocabularyRecommendations: string[];
  coachingAdvice: string;
}

export interface PronunciationFeedback {
  accuracyScore: number;
  mispronouncedWords: string[];
  detailedFeedback: {
    word: string;
    mouthPosition: string;
    syllableStress: string;
    guidance: string;
  }[];
}
