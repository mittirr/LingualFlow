import React from 'react';
import { FeedbackReport } from '../types';
import { CheckCircle2, AlertCircle, TrendingUp, BookOpen, RotateCcw, Activity, Mic, Zap, UserCheck } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Label } from 'recharts';

interface FeedbackDisplayProps {
  report: FeedbackReport;
  onRestart: () => void;
}

const FeedbackDisplay: React.FC<FeedbackDisplayProps> = ({ report, onRestart }) => {
  const scoreData = [
    { name: 'Score', value: report.overallScore },
    { name: 'Remaining', value: 100 - report.overallScore },
  ];
  
  const getScoreColor = (score: number) => {
    if (score >= 80) return '#22c55e'; // green-500
    if (score >= 60) return '#eab308'; // yellow-500
    return '#ef4444'; // red-500
  };

  const scoreColor = getScoreColor(report.overallScore);

  return (
    <div className="w-full min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 pb-20">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
          <div>
             <h2 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">Session Analysis</h2>
             <p className="text-slate-400 mt-1">Detailed breakdown of your communication skills.</p>
          </div>
          <button 
            onClick={onRestart}
            className="flex items-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-full font-bold transition-all border border-slate-700 hover:border-cyan-500/50 hover:shadow-[0_0_15px_rgba(6,182,212,0.2)]"
          >
            <RotateCcw className="w-4 h-4" /> Start New Session
          </button>
        </div>

        {/* Top Grid: Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          
          {/* Overall Score */}
          <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 flex flex-col items-center justify-center relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-blue-500"></div>
             <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-4">Overall Score</h3>
             <div className="h-40 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={scoreData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    startAngle={90}
                    endAngle={-270}
                    dataKey="value"
                    stroke="none"
                  >
                    <Cell key="score" fill={scoreColor} />
                    <Cell key="bg" fill="#1e293b" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                 <span className="text-4xl font-bold text-white">{report.overallScore}</span>
              </div>
            </div>
          </div>

          {/* Pronunciation Card */}
          <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 flex flex-col">
            <div className="flex items-center gap-3 mb-4">
               <div className="p-2 bg-violet-500/10 rounded-lg text-violet-400"><Mic className="w-5 h-5" /></div>
               <h3 className="text-lg font-bold text-slate-200">Pronunciation</h3>
            </div>
            <div className="flex items-end gap-2 mb-2">
               <span className="text-3xl font-bold text-white">{report.pronunciationScore}%</span>
               <span className="text-sm text-slate-500 mb-1">accuracy estimate</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mt-2">{report.pronunciationFeedback}</p>
          </div>

          {/* Body Language Card */}
          <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 flex flex-col">
            <div className="flex items-center gap-3 mb-4">
               <div className="p-2 bg-fuchsia-500/10 rounded-lg text-fuchsia-400"><UserCheck className="w-5 h-5" /></div>
               <h3 className="text-lg font-bold text-slate-200">Body Language</h3>
            </div>
            <div className="bg-slate-950 rounded-xl p-3 border border-slate-800/50 mb-2">
               <p className="text-xs font-mono text-fuchsia-300">AI TIP FOR THIS TOPIC:</p>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">{report.bodyLanguageTip}</p>
          </div>

          {/* Confidence & Pace */}
          <div className="bg-slate-900/50 backdrop-blur-sm p-6 rounded-3xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                 <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400"><TrendingUp className="w-5 h-5" /></div>
                 <h3 className="text-lg font-bold text-slate-200">Confidence</h3>
              </div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2
                 ${report.confidenceLevel === 'High' ? 'bg-green-500/20 text-green-400' : 
                   report.confidenceLevel === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' : 
                   'bg-red-500/20 text-red-400'}`}>
                 {report.confidenceLevel}
              </span>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-800">
               <div className="flex items-center gap-2 mb-1">
                 <Zap className="w-4 h-4 text-amber-400" />
                 <span className="text-sm font-semibold text-slate-300">Pace: {report.speechPace}</span>
               </div>
               <p className="text-xs text-slate-500">{report.speechPaceFeedback}</p>
            </div>
          </div>
        </div>

        {/* Confidence Assessment Text */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 mb-8">
           <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-2">Assessment Summary</h3>
           <p className="text-lg text-slate-300 italic">"{report.confidenceAssessment}"</p>
        </div>

        {/* Strengths & Improvements */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-slate-900/50 p-6 rounded-3xl border border-green-900/30 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><CheckCircle2 className="w-24 h-24 text-green-500" /></div>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-green-500/10 rounded-full"><CheckCircle2 className="w-6 h-6 text-green-500" /></div>
              <h3 className="text-xl font-bold text-slate-100">Key Strengths</h3>
            </div>
            <ul className="space-y-4">
              {report.keyStrengths.map((s, i) => (
                <li key={i} className="flex items-start gap-3 text-slate-300">
                  <span className="mt-2 w-1.5 h-1.5 bg-green-500 rounded-full flex-shrink-0 shadow-[0_0_5px_#22c55e]"></span>
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-900/50 p-6 rounded-3xl border border-amber-900/30 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity"><AlertCircle className="w-24 h-24 text-amber-500" /></div>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-amber-500/10 rounded-full"><AlertCircle className="w-6 h-6 text-amber-500" /></div>
              <h3 className="text-xl font-bold text-slate-100">Focus Areas</h3>
            </div>
            <ul className="space-y-4">
              {report.areasOfImprovement.map((s, i) => (
                <li key={i} className="flex items-start gap-3 text-slate-300">
                  <span className="mt-2 w-1.5 h-1.5 bg-amber-500 rounded-full flex-shrink-0 shadow-[0_0_5px_#f59e0b]"></span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Detailed Analysis */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Grammar */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
            <div className="p-5 bg-slate-900 border-b border-slate-800 flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-red-400" />
              <h3 className="font-bold text-slate-100">Grammar & Syntax</h3>
            </div>
            <div className="p-6 space-y-4">
              {report.grammarErrors.length === 0 ? (
                 <div className="text-center py-8 text-slate-500">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p>Perfect grammar detected.</p>
                 </div>
              ) : (
                report.grammarErrors.map((err, i) => (
                  <div key={i} className="bg-slate-950 rounded-xl p-5 border border-slate-800/50 hover:border-red-500/30 transition-colors">
                    <div className="grid grid-cols-1 gap-2 mb-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-red-400 tracking-wider">You Said</span>
                        <p className="text-slate-400 line-through decoration-red-500/50 decoration-2">{err.original}</p>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-green-400 tracking-wider">Correction</span>
                        <p className="text-slate-100 font-medium">{err.corrected}</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-2">
                      <Zap className="w-3 h-3" /> {err.explanation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Phrasing */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
            <div className="p-5 bg-slate-900 border-b border-slate-800 flex items-center gap-3">
              <Activity className="w-5 h-5 text-blue-400" />
              <h3 className="font-bold text-slate-100">Vocabulary & Flow</h3>
            </div>
            <div className="p-6 space-y-4">
               {report.phrasingSuggestions.length === 0 ? (
                 <div className="text-center py-8 text-slate-500">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p>Native-level phrasing detected.</p>
                 </div>
              ) : (
                report.phrasingSuggestions.map((item, i) => (
                  <div key={i} className="bg-slate-950 rounded-xl p-5 border border-slate-800/50 hover:border-blue-500/30 transition-colors">
                    <div className="mb-3">
                      <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Original</span>
                      <p className="text-slate-400">"{item.original}"</p>
                    </div>
                    <div className="mb-3">
                      <span className="text-[10px] font-bold uppercase text-blue-400 tracking-wider">Level Up</span>
                      <p className="text-blue-100 font-medium">"{item.better}"</p>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-2">
                      <Zap className="w-3 h-3" /> {item.explanation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default FeedbackDisplay;