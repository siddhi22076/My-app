import { Badge, Flashcard } from "./types";

export const INITIAL_BADGES: Badge[] = [
  {
    id: "first_chat",
    name: "Ice Breaker",
    description: "Completed your first English coaching conversation.",
    icon: "💬",
    unlockedAt: "",
  },
  {
    id: "streak_3",
    name: "Consistency Champion",
    description: "Maintained a 3-day practice streak.",
    icon: "🔥",
    unlockedAt: "",
  },
  {
    id: "word_smith",
    name: "Vocabulary Collector",
    description: "Added 5+ words to your custom Flashcards library.",
    icon: "📚",
    unlockedAt: "",
  },
  {
    id: "high_fluency",
    name: "Fluent Talker",
    description: "Achieved a Fluency or Overall Score above 90.",
    icon: "🎙️",
    unlockedAt: "",
  },
  {
    id: "accent_master",
    name: "Native Whisperer",
    description: "Achieved over 95% accuracy in a Pronunciation Repeat practice.",
    icon: "✨",
    unlockedAt: "",
  },
];

export const INITIAL_FLASHCARDS: Flashcard[] = [
  {
    id: "fc_1",
    word: "Eloquent",
    meaningInNative: "Hablar con elocuencia / expresivo",
    definition: "Fluent or persuasive in speaking or writing.",
    synonyms: ["articulate", "persuasive", "expressive"],
    antonyms: ["inarticulate", "hesitant", "mute"],
    pronunciation: "/EH-luh-kwuhnt/",
    exampleSentence: "She delivered an eloquent speech that moved the entire crowd.",
    unlockedAt: new Date().toISOString(),
    mastered: false
  },
  {
    id: "fc_2",
    word: "Tenacious",
    meaningInNative: "Tenaz / persistente",
    definition: "Tending to keep a firm hold of something; clinging or adhering closely; persistent.",
    synonyms: ["persistent", "determined", "resolute"],
    antonyms: ["weak", "irresolute", "surrendering"],
    pronunciation: "/tuh-NAY-shuhs/",
    exampleSentence: "His tenacious practice schedule is the main reason his English became so fluent.",
    unlockedAt: new Date().toISOString(),
    mastered: false
  },
  {
    id: "fc_3",
    word: "Mitigate",
    meaningInNative: "Mitigar / aliviar",
    definition: "Make less severe, serious, or painful.",
    synonyms: ["alleviate", "reduce", "diminish", "ease"],
    antonyms: ["aggravate", "intensify", "increase"],
    pronunciation: "/MIT-ih-gayt/",
    exampleSentence: "Using filler words less can mitigate the awkwardness of long pauses.",
    unlockedAt: new Date().toISOString(),
    mastered: true
  }
];

export interface LearningMode {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: "General" | "Professional" | "Exam Prep" | "Practical";
  samplePrompt: string;
}

export const LEARNING_MODES: LearningMode[] = [
  {
    id: "free_conv",
    name: "Free Conversation",
    description: "Talk about anything you like! Perfect for practicing fluid, casual conversation pacing.",
    icon: "🗣️",
    category: "General",
    samplePrompt: "Let's talk about our favorite hobbies and how we like to spend our weekends."
  },
  {
    id: "daily_speaking",
    name: "Daily Speaking Practice",
    description: "A friendly daily check-in with your coach about your goals, routine, and day.",
    icon: "📅",
    category: "General",
    samplePrompt: "How was your day today? Let's discuss what challenges you faced."
  },
  {
    id: "roleplay",
    name: "Roleplay Conversations",
    description: "Simulate daily tasks like ordering coffee, renting an apartment, or resolving issues.",
    icon: "🎭",
    category: "Practical",
    samplePrompt: "Let's roleplay: You are a customer at an upscale coffee shop and I am the barista."
  },
  {
    id: "job_interview",
    name: "Job Interview Prep",
    description: "Prepare and practice answering high-pressure career questions with professional advice.",
    icon: "💼",
    category: "Professional",
    samplePrompt: "Can you tell me about a time you handled a difficult conflict with a team member?"
  },
  {
    id: "business_english",
    name: "Business English",
    description: "Practice giving corporate project updates, pitches, or leading formal board meetings.",
    icon: "📈",
    category: "Professional",
    samplePrompt: "Pitch me your favorite application idea using professional business vocabulary."
  },
  {
    id: "travel_english",
    name: "Travel English",
    description: "Essential speak-practice for checking in, asking directions, ordering food, and exploring.",
    icon: "✈️",
    category: "Practical",
    samplePrompt: "Imagine you are lost in London. Ask me for directions to the nearest tube station."
  },
  {
    id: "ielts_speaking",
    name: "IELTS Speaking Practice",
    description: "Realistic Part 1, 2, and 3 questions evaluated under standard IELTS scoring.",
    icon: "🏆",
    category: "Exam Prep",
    samplePrompt: "Describe a memorable journey you took. You should say where you went and why it was special."
  },
  {
    id: "toefl_speaking",
    name: "TOEFL Speaking Practice",
    description: "Integrated and independent speaking tasks with precise academic structure scoring.",
    icon: "🎓",
    category: "Exam Prep",
    samplePrompt: "Do you agree or disagree with the statement that universities should fund sports equally to academic facilities?"
  }
];

export const NATIVE_LANGUAGES = [
  "Spanish (Español)",
  "French (Français)",
  "German (Deutsch)",
  "Portuguese (Português)",
  "Japanese (日本語)",
  "Chinese (中文)",
  "Hindi (हिन्दी)",
  "Arabic (العربية)",
  "Russian (Русский)",
  "Italian (Italiano)",
  "Korean (한국어)",
  "Turkish (Türkçe)",
  "Vietnamese (Tiếng Việt)"
];
