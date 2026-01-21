import React, { useState } from 'react';
import { Play, MessageCircle, Briefcase, MapPin, Utensils, Scale, Sparkles, BookOpen, Languages, LogOut } from 'lucide-react';

interface WelcomeProps {
  onStart: (topic: string) => void;
  userName: string;
  onSwitchUser: () => void;
}

const TOPICS = [
  { id: 'casual', label: 'Casual Chat', icon: MessageCircle, description: 'Hobbies, daily life, & interests.' },
  { id: 'vocab', label: 'Learn Vocabulary', icon: BookOpen, description: 'Expand your lexicon with new words.' },
  { id: 'interview', label: 'Job Interview', icon: Briefcase, description: 'Professional Q&A practice.' },
  { id: 'travel', label: 'Travel', icon: MapPin, description: 'Directions, hotels, & logistics.' },
  { id: 'restaurant', label: 'Dining Out', icon: Utensils, description: 'Ordering & reservations.' },
  { id: 'japanese', label: 'Japanese Practice', icon: Languages, description: 'Speak Japanese (Nihongo).' },
  { id: 'debate', label: 'Debate', icon: Scale, description: 'Persuasion & opinion sharing.' },
];

const Welcome: React.FC<WelcomeProps> = ({ onStart, userName, onSwitchUser }) => {
  const [selectedTopic, setSelectedTopic] = useState(TOPICS[0]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 md:p-8 text-center max-w-6xl mx-auto bg-slate-950 text-slate-50 relative overflow-hidden">
      
      {/* Background Decor */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* User Switcher Top Right */}
      <div className="absolute top-6 right-6 z-20">
         <button 
           onClick={onSwitchUser}
           className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/50 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors text-sm font-medium"
         >
           <LogOut className="w-4 h-4" />
           Switch Profile
         </button>
      </div>

      <div className="z-10 flex flex-col items-center w-full">
        <div className="mb-8 p-4 bg-slate-900/50 backdrop-blur-sm border border-slate-800 rounded-2xl shadow-2xl inline-block ring-1 ring-white/10">
          <span className="text-4xl">🎙️</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500">
          LinguaFlow
        </h1>
        
        <p className="text-2xl font-light text-slate-200 mb-8">
           Welcome back, <span className="font-semibold text-cyan-400">{userName}</span>
        </p>
        
        <p className="text-lg md:text-xl text-slate-400 mb-12 max-w-2xl leading-relaxed">
          Your AI-powered communication coach. Master new languages with real-time feedback on 
          <span className="text-cyan-400 font-medium"> pronunciation</span>, 
          <span className="text-violet-400 font-medium"> confidence</span>, and 
          <span className="text-fuchsia-400 font-medium"> body language</span>.
        </p>

        {/* Topic Grid */}
        <div className="w-full max-w-5xl mb-12">
           <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-6">Select a Conversation Scenario</h2>
           <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {TOPICS.map((topic) => {
              const Icon = topic.icon;
              const isSelected = selectedTopic.id === topic.id;
              return (
                <button
                  key={topic.id}
                  onClick={() => setSelectedTopic(topic)}
                  className={`relative p-4 rounded-xl border transition-all duration-300 flex flex-col items-center gap-3 group outline-none h-full justify-between
                    ${isSelected 
                      ? 'border-cyan-500 bg-cyan-950/20 shadow-[0_0_20px_rgba(6,182,212,0.3)]' 
                      : 'border-slate-800 bg-slate-900/40 hover:border-slate-600 hover:bg-slate-800/60'
                    }`}
                >
                  <div className={`p-3 rounded-full transition-colors duration-300 ${isSelected ? 'bg-cyan-500 text-white' : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700 group-hover:text-cyan-400'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="text-center">
                    <h3 className={`font-bold text-base mb-1 ${isSelected ? 'text-cyan-100' : 'text-slate-200'}`}>
                      {topic.label}
                    </h3>
                    <p className="text-xs text-slate-500 leading-snug">
                      {topic.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={() => onStart(selectedTopic.label)}
          className="group relative inline-flex items-center justify-center px-8 py-4 text-lg font-bold text-white transition-all duration-300 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 hover:shadow-[0_0_30px_rgba(6,182,212,0.4)] hover:scale-105 active:scale-95"
        >
          <span className="mr-2">Start Session</span>
          <Play className="w-5 h-5 fill-current group-hover:translate-x-1 transition-transform" />
          
          <div className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/20 group-hover:ring-white/40"></div>
        </button>

        {/* Feature Highlights */}
        <div className="mt-12 flex flex-wrap justify-center gap-6 text-xs text-slate-500 font-medium uppercase tracking-wider">
          <span className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-cyan-500" /> Real-time Video Analysis</span>
          <span className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-violet-500" /> Pronunciation Check</span>
          <span className="flex items-center gap-2"><Sparkles className="w-3 h-3 text-fuchsia-500" /> Gesture Coaching</span>
        </div>
      </div>
    </div>
  );
};

export default Welcome;