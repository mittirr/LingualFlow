import { GoogleGenAI, Type } from "@google/genai";
import { FeedbackReport, TranscriptItem } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateFeedback(transcript: TranscriptItem[], topic: string): Promise<FeedbackReport> {
  const conversationText = transcript
    .map((t) => `${t.speaker.toUpperCase()}: ${t.text}`)
    .join('\n');

  const prompt = `
    You are an expert Language Communication Coach.
    The user has just completed a video practice session on the topic: "${topic}".
    
    Analyze the following conversation transcript.
    
    Transcript:
    ${conversationText}
    
    Tasks:
    1. Assess confidence based on fluency, sentence structure, and vocabulary.
    2. Identify grammar mistakes (in the target language of the conversation).
    3. Suggest better phrasing.
    4. Infer pronunciation and fluency issues based on the text.
    5. Determine speaking pace based on the length and complexity of user responses.
    6. Provide a specific body language and gesture tip relevant to the topic "${topic}".
    
    Output JSON format only.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.INTEGER, description: "0-100" },
          confidenceLevel: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
          confidenceAssessment: { type: Type.STRING },
          keyStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          areasOfImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
          grammarErrors: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                corrected: { type: Type.STRING },
                explanation: { type: Type.STRING }
              }
            }
          },
          phrasingSuggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                better: { type: Type.STRING },
                explanation: { type: Type.STRING }
              }
            }
          },
          pronunciationScore: { type: Type.INTEGER, description: "0-100 estimate based on fluency" },
          pronunciationFeedback: { type: Type.STRING, description: "Advice on articulation and flow" },
          speechPace: { type: Type.STRING, enum: ["Too Slow", "Optimal", "Too Fast"] },
          speechPaceFeedback: { type: Type.STRING },
          bodyLanguageTip: { type: Type.STRING, description: "Contextual advice for this specific scenario" }
        }
      }
    }
  });

  if (response.text) {
    return JSON.parse(response.text) as FeedbackReport;
  }
  
  throw new Error("Failed to generate feedback report");
}

export async function updateUserMemory(transcript: TranscriptItem[], currentMemory: string): Promise<string> {
  const conversationText = transcript
    .map((t) => `${t.speaker.toUpperCase()}: ${t.text}`)
    .join('\n');

  const prompt = `
    You are the Memory Manager for an AI Language Tutor.
    
    Your goal is to maintain a concise but comprehensive summary of the user's profile, preferences, and important details based on their conversations.
    
    Current Memory Context:
    "${currentMemory || "No previous memory."}"
    
    New Conversation Transcript:
    ${conversationText}
    
    Instructions:
    1. Update the "Current Memory" to include new relevant information from the "New Conversation".
    2. PRIORITIZE: If the user explicitly says "remember that..." or "don't forget...", you MUST include that detail.
    3. Include personal details revealed (name, job, location, hobbies, goals).
    4. Note persistent language struggles if they occur repeatedly.
    5. Remove outdated or trivial information to keep the summary concise (approx. 200 words max).
    6. Return ONLY the updated memory text string. Do not include markdown formatting or explanations.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text || currentMemory;
}