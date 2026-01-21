export interface TranscriptItem {
  speaker: 'user' | 'ai';
  text: string;
  timestamp: number;
}

export interface GrammarError {
  original: string;
  corrected: string;
  explanation: string;
}

export interface PhrasingSuggestion {
  original: string;
  better: string;
  explanation: string;
}

export interface FeedbackReport {
  overallScore: number;
  confidenceLevel: 'Low' | 'Medium' | 'High';
  confidenceAssessment: string;
  keyStrengths: string[];
  areasOfImprovement: string[];
  grammarErrors: GrammarError[];
  phrasingSuggestions: PhrasingSuggestion[];
  
  // New Fields
  pronunciationScore: number;
  pronunciationFeedback: string;
  speechPace: 'Too Slow' | 'Optimal' | 'Too Fast';
  speechPaceFeedback: string;
  bodyLanguageTip: string; // General advice based on the session topic
}

export interface User {
  id: string;
  name: string;
  password?: string; // Optional to support legacy users, but required for new ones
  avatarColor: string; // Hex code or tailwind class suffix
  createdAt: number;
}

export enum AppState {
  PROFILE_SELECTION,
  WELCOME,
  CALLING,
  ANALYZING,
  RESULTS
}