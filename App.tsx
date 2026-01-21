import React, { useState, useEffect } from 'react';
import Welcome from './components/Welcome';
import LiveCall from './components/LiveCall';
import FeedbackDisplay from './components/FeedbackDisplay';
import ProfileSelector from './components/ProfileSelector';
import { AppState, FeedbackReport, TranscriptItem, User } from './types';
import { generateFeedback, updateUserMemory } from './services/geminiService';
import { Loader2, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.PROFILE_SELECTION);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [report, setReport] = useState<FeedbackReport | null>(null);
  const [topic, setTopic] = useState<string>("Casual Chat");
  const [userMemory, setUserMemory] = useState<string>("");

  useEffect(() => {
    // Determine initial state based on local storage
    const storedUsers = localStorage.getItem('lingua_flow_users');
    if (storedUsers && JSON.parse(storedUsers).length > 0) {
      setAppState(AppState.PROFILE_SELECTION);
    } else {
      // If no users exist, we still show profile selector to create the first one
      setAppState(AppState.PROFILE_SELECTION);
    }
  }, []);

  const handleUserSelect = (user: User) => {
    setCurrentUser(user);
    
    // Load specific memory for this user
    const savedMemory = localStorage.getItem(`lingua_flow_memory_${user.id}`);
    if (savedMemory) {
      setUserMemory(savedMemory);
    } else {
      setUserMemory("");
    }

    setAppState(AppState.WELCOME);
  };

  const handleSwitchUser = () => {
    setCurrentUser(null);
    setReport(null);
    setUserMemory("");
    setAppState(AppState.PROFILE_SELECTION);
  };

  const startCall = (selectedTopic: string) => {
    setTopic(selectedTopic);
    setAppState(AppState.CALLING);
  };

  const endCall = async (transcript: TranscriptItem[]) => {
    if (transcript.length === 0) {
      alert("No conversation detected. Please try speaking next time!");
      setAppState(AppState.WELCOME);
      return;
    }

    setAppState(AppState.ANALYZING);
    try {
      // Run feedback generation and memory update in parallel
      const [feedback, newMemory] = await Promise.all([
        generateFeedback(transcript, topic),
        updateUserMemory(transcript, userMemory)
      ]);

      setReport(feedback);
      
      // Update memory state and storage PER USER
      setUserMemory(newMemory);
      if (currentUser) {
        localStorage.setItem(`lingua_flow_memory_${currentUser.id}`, newMemory);
      }
      
      setAppState(AppState.RESULTS);
    } catch (error) {
      console.error("Analysis failed", error);
      alert("Failed to analyze conversation. Check console for details.");
      setAppState(AppState.WELCOME);
    }
  };

  const restart = () => {
    setReport(null);
    setAppState(AppState.WELCOME);
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-50">
      
      {appState === AppState.PROFILE_SELECTION && (
        <ProfileSelector onSelectUser={handleUserSelect} />
      )}

      {appState === AppState.WELCOME && currentUser && (
        <Welcome 
          onStart={startCall} 
          userName={currentUser.name}
          onSwitchUser={handleSwitchUser}
        />
      )}
      
      {appState === AppState.CALLING && currentUser && (
        <LiveCall 
          topic={topic} 
          memory={userMemory}
          userName={currentUser.name}
          onEndCall={endCall} 
        />
      )}
      
      {appState === AppState.ANALYZING && (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-slate-950 to-slate-950"></div>
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500 blur-xl opacity-20 animate-pulse"></div>
              <Loader2 className="w-16 h-16 text-cyan-400 animate-spin mb-8" />
            </div>
            
            <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400 mb-4">
              Analyzing Session
            </h2>
            
            <div className="space-y-3 text-center">
              <p className="text-slate-400 flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-400" /> Generating performance report...
              </p>
              <p className="text-slate-500 text-sm">Updating personal memory for {currentUser?.name}</p>
            </div>
          </div>
        </div>
      )}
      
      {appState === AppState.RESULTS && report && (
        <FeedbackDisplay report={report} onRestart={restart} />
      )}
    </div>
  );
};

export default App;