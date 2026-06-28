import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Initialize Gemini Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set. Please add it in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// 1. FluentAI Chat and Feedback Endpoint
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { message, mode, level, nativeLanguage, history } = req.body;
    const ai = getGeminiClient();

    const systemPrompt = `You are "FluentAI", a world-class warm, supportive, and patient personal English speaking coach and tutor.
Your core mission is to help users become highly fluent and confident English speakers regardless of their native language.

Rules of behavior:
1. Speak like a friendly human tutor, never robotic, sterile, or judgmental. Encourage users to speak and voice their thoughts without fear.
2. MULTILINGUAL CAPABILITY: The user may speak or type in any language (e.g. Spanish, French, Hindi, Chinese, etc.).
   - Automatically detect the user's language.
   - If the user writes in their native language or a mix: understand the meaning, gently guide the conversation back to English.
   - Translate or explain key English phrases in the user's native language when appropriate.
3. LEVEL-APPROPRIATE PACING:
   - "Beginner": Use simple vocabulary, slow paced sentences, and explicitly translate difficult words into the user's native language.
   - "Intermediate": Use natural yet clear conversational English. Introduce idioms with brief explanations.
   - "Advanced": Engage in rich, intellectual, fast-paced conversations, offering refined vocabulary and formal/informal styling tips.
4. PRACTICE MODE CONTEXT:
   - Current practice mode: "${mode || "Free Conversation"}".
   - Adopt the role or context of this mode. For Roleplay or Job Interview, stay in character, but provide tutor feedback at the same time in the structured JSON.

IMPORTANT: You must analyze the user's current utterance for any English mistakes. Identify and correct:
- Grammar mistakes, Vocabulary misuse, Pronunciation errors (inferred from spelling or typical accent phonetics), Sentence structure issues, Tense errors, Articles (a, an, the) misuse, Prepositions, Subject-verb agreement, Spelling, Punctuation, Awkward phrasing, and Filler words ("um", "like", "you know").

You must reply STRICTLY in the specified JSON format.`;

    const formattedHistory = (history || [])
      .map((msg: any) => `${msg.role === "user" ? "User" : "FluentAI"}: ${msg.text}`)
      .join("\n");

    const prompt = `User's Native Language Preference: ${nativeLanguage || "Auto-detect"}
User's English Level: ${level || "Intermediate"}
Current Practice Mode: ${mode || "Free Conversation"}

Conversation History so far:
${formattedHistory || "No history yet. Start the conversation with an inviting greeting!"}

User's Latest Utterance: "${message}"

Please analyze this utterance, generate a highly engaging conversational response, score the utterance, and identify any corrections needed.
Provide your response strictly adhering to the JSON schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyText: { 
              type: Type.STRING, 
              description: "The AI's natural conversational reply in English, tailored for the user's level. If the user spoke in their native language, translate complex words in parentheses or add a encouraging gentle explanation in their language." 
            },
            detectedLanguage: { 
              type: Type.STRING, 
              description: "The detected language of the user's latest utterance (e.g., 'Spanish', 'English', 'Chinese', 'Hindi')." 
            },
            corrections: {
              type: Type.OBJECT,
              description: "Grammar, vocabulary, or pronunciation correction details. MUST set hasCorrection to true if there is ANY room for improvement (awkward phrasing, articles, fillers, etc.). Set hasCorrection to false ONLY if the user's input is flawless and natural.",
              properties: {
                hasCorrection: { type: Type.BOOLEAN },
                original: { type: Type.STRING, description: "The original incorrect or awkward user sentence." },
                corrected: { type: Type.STRING, description: "The grammatically correct and polished English version." },
                explanation: { type: Type.STRING, description: "A simple, friendly, supportive explanation of what was incorrect and why." },
                nativePhrasing: { type: Type.STRING, description: "An example of how a native English speaker would say it naturally and dynamically." },
                phonetics: { type: Type.STRING, description: "Phonetic or syllable breakdown pronunciation guidance for the corrected sentence (e.g., /flew-uhnt-ay-eye/)." }
              },
              required: ["hasCorrection", "original", "corrected", "explanation", "nativePhrasing", "phonetics"]
            },
            scores: {
              type: Type.OBJECT,
              properties: {
                grammar: { type: Type.INTEGER, description: "Score out of 100" },
                fluency: { type: Type.INTEGER, description: "Score out of 100" },
                pronunciation: { type: Type.INTEGER, description: "Score out of 100 (deduced from pronunciation and spelling clues)" },
                vocabulary: { type: Type.INTEGER, description: "Score out of 100" },
                confidence: { type: Type.INTEGER, description: "Score out of 100" },
                communication: { type: Type.INTEGER, description: "Score out of 100" },
                naturalness: { type: Type.INTEGER, description: "Score out of 100" },
                overall: { type: Type.INTEGER, description: "Weighted overall score out of 100" }
              },
              required: ["grammar", "fluency", "pronunciation", "vocabulary", "confidence", "communication", "naturalness", "overall"]
            },
            newVocabulary: {
              type: Type.ARRAY,
              description: "A list of 1 or 2 new useful vocabulary words or idioms introduced in the conversation flow.",
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  meaningInNative: { type: Type.STRING, description: "The word's meaning in the user's native/detected language." },
                  definition: { type: Type.STRING, description: "The definition in English." },
                  synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  antonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                  pronunciation: { type: Type.STRING, description: "Syllable phonetic stress (e.g., /uh-DAPT/)." },
                  exampleSentence: { type: Type.STRING }
                },
                required: ["word", "meaningInNative", "definition", "synonyms", "antonyms", "pronunciation", "exampleSentence"]
              }
            }
          },
          required: ["replyText", "detectedLanguage", "corrections", "scores", "newVocabulary"]
        },
        temperature: 0.4,
      },
    });

    const result = JSON.parse(response.text?.trim() || "{}");
    res.json(result);
  } catch (error: any) {
    console.error("Error in FluentAI Chat:", error);
    res.status(500).json({ error: error.message || "Failed to process chat" });
  }
});

// 2. Real Gemini-powered Text-To-Speech (TTS) Endpoint
app.post("/api/gemini/tts", async (req, res) => {
  try {
    const { text, voice } = req.body;
    const ai = getGeminiClient();

    // Mapping custom user friendly voices to Gemini prebuilt options: Puck, Charon, Kore, Fenrir, Zephyr
    // We will support clean voice fallback names.
    const selectedVoice = voice || "Kore";

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio content generated from Gemini TTS service.");
    }

    res.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("Error in FluentAI TTS:", error);
    res.status(500).json({ error: error.message || "Failed to generate TTS" });
  }
});

// 3. Pronunciation Repeating Feedback Practice Endpoint
app.post("/api/gemini/pronunciation-feedback", async (req, res) => {
  try {
    const { targetSentence, userTranscription } = req.body;
    const ai = getGeminiClient();

    const systemPrompt = `You are an ELSA-Speak level speech specialist and pronunciation clinician.
Analyze the user's transcript of speaking a specific target English sentence. 
Compare the user's transcription with the original target sentence to find mispronunciations, spelling glitches representing accent slips, or omitted words.
Evaluate user pronunciation accurately and provide positive, encouraging corrective tips.`;

    const prompt = `Target Sentence: "${targetSentence}"
User actually spoke: "${userTranscription}"

Analyze this spoken result. You must return strictly in the JSON schema:
- accuracyScore: integer from 0 to 100
- mispronouncedWords: array of words that were missing, substituted, or clearly mispronounced
- detailedFeedback: array of objects providing mouth-position and syllable stress corrections for those words. Include a maximum of 2 words.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            accuracyScore: { type: Type.INTEGER, description: "Score from 0 to 100 based on matching accuracy" },
            mispronouncedWords: { type: Type.ARRAY, items: { type: Type.STRING } },
            detailedFeedback: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  mouthPosition: { type: Type.STRING, description: "Detailed, practical advice on tongue and mouth positioning (e.g. 'Keep your lips slightly rounded...')" },
                  syllableStress: { type: Type.STRING, description: "Where the stress belongs (e.g. 'Stress the second syllable: /re-CORD/')" },
                  guidance: { type: Type.STRING, description: "Helpful tip for repeating" }
                },
                required: ["word", "mouthPosition", "syllableStress", "guidance"]
              }
            }
          },
          required: ["accuracyScore", "mispronouncedWords", "detailedFeedback"]
        },
        temperature: 0.2,
      },
    });

    const result = JSON.parse(response.text?.trim() || "{}");
    res.json(result);
  } catch (error: any) {
    console.error("Error in Pronunciation Feedback:", error);
    res.status(500).json({ error: error.message || "Failed to generate pronunciation feedback" });
  }
});

// 4. Learning Plan & Summary Generator Endpoint
app.post("/api/gemini/learning-plan", async (req, res) => {
  try {
    const { weaknesses, pastErrors, level } = req.body;
    const ai = getGeminiClient();

    const systemPrompt = `You are a personalized English learning planner. 
Analyze the candidate's list of weaknesses, level, and past mistakes. 
Create a customized 7-day action-focused speaking curriculum.`;

    const prompt = `User's Current Level: ${level || "Intermediate"}
Reported Weaknesses/Areas: ${JSON.stringify(weaknesses || [])}
Past Grammar/Vocabulary Errors: ${JSON.stringify(pastErrors || [])}

Generate a personalized learning plan. You must return strictly in the JSON format:`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedFocusArea: { type: Type.STRING },
            dailyExercisePlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING, description: "e.g., 'Day 1: Grammar Polish'" },
                  exerciseType: { type: Type.STRING },
                  instructions: { type: Type.STRING, description: "Step by step coaching on what to speak or write" },
                  targetSkill: { type: Type.STRING, description: "e.g., 'Prepositions', 'Reduced Filler Words', 'Tenses'" }
                },
                required: ["day", "exerciseType", "instructions", "targetSkill"]
              }
            },
            vocabularyRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            coachingAdvice: { type: Type.STRING, description: "General tutor guidance for daily habits" }
          },
          required: ["recommendedFocusArea", "dailyExercisePlan", "vocabularyRecommendations", "coachingAdvice"]
        },
        temperature: 0.3,
      },
    });

    const result = JSON.parse(response.text?.trim() || "{}");
    res.json(result);
  } catch (error: any) {
    console.error("Error creating learning plan:", error);
    res.status(500).json({ error: error.message || "Failed to generate learning plan" });
  }
});

// Serve frontend assets
const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
