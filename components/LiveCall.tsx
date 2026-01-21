import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, MicOff, Video, VideoOff, PhoneOff, ScanFace, Activity, RefreshCw, AlertTriangle } from 'lucide-react';
import { TranscriptItem } from '../types';
import { createPcmBlob, decodeAudioData, base64ToBytes, blobToBase64 } from '../utils/audioUtils';

interface LiveCallProps {
  topic: string;
  memory: string;
  userName: string;
  onEndCall: (transcript: TranscriptItem[]) => void;
}

const LiveCall: React.FC<LiveCallProps> = ({ topic, memory, userName, onEndCall }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [status, setStatus] = useState<string>('Initializing systems...');
  const [isConnected, setIsConnected] = useState(true);
  const [activeSpeaker, setActiveSpeaker] = useState<'user' | 'ai' | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<Promise<any> | null>(null);
  
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const transcriptRef = useRef<TranscriptItem[]>([]);
  const currentInputTransRef = useRef<string>('');
  const currentOutputTransRef = useRef<string>('');

  // Refs for cleanup
  const frameIntervalRef = useRef<number | null>(null);
  const visualizerIntervalRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const cleanupAudioContexts = () => {
    if (inputAudioContextRef.current) {
      inputAudioContextRef.current.close();
      inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close();
      outputAudioContextRef.current = null;
    }
  };

  const stopCall = useCallback(() => {
    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
    if (visualizerIntervalRef.current) clearInterval(visualizerIntervalRef.current);
    
    cleanupAudioContexts();
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }

    onEndCall(transcriptRef.current);
  }, [onEndCall]);

  const startSession = async () => {
    try {
      setErrorMsg(null);
      setIsConnected(true);
      setStatus('Accessing sensor feeds...');
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { echoCancellation: true, autoGainControl: true, noiseSuppression: true }, 
        video: { width: 1280, height: 720 } 
      });
      
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setStatus('Connecting to Neural Tutor...');
      
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      // Ensure contexts are running (vital for preventing auto-suspension)
      await inputAudioContextRef.current.resume();
      await outputAudioContextRef.current.resume();

      // Visualizer Setup
      if (inputAudioContextRef.current) {
        const source = inputAudioContextRef.current.createMediaStreamSource(stream);
        const analyser = inputAudioContextRef.current.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        analyserRef.current = analyser;
        
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        visualizerIntervalRef.current = window.setInterval(() => {
          analyser.getByteFrequencyData(dataArray);
          const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
          setAudioLevel(avg);
        }, 100);
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // Use the updated model version
      sessionRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setStatus('Session Active');
            setIsConnected(true);
            
            if (!inputAudioContextRef.current) return;
            
            const source = inputAudioContextRef.current.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              if (isMuted) return; 
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              
              sessionRef.current?.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              }).catch(err => {
                console.error("Send Input Error:", err);
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current.destination);

            const videoEl = videoRef.current;
            const canvasEl = canvasRef.current;
            
            if (videoEl && canvasEl) {
              const ctx = canvasEl.getContext('2d');
              frameIntervalRef.current = window.setInterval(async () => {
                if (isVideoOff) return;

                canvasEl.width = videoEl.videoWidth / 2;
                canvasEl.height = videoEl.videoHeight / 2;
                if (ctx) {
                   ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
                   canvasEl.toBlob(async (blob) => {
                     if (blob) {
                       const base64Data = await blobToBase64(blob);
                       sessionRef.current?.then((session) => {
                         session.sendRealtimeInput({
                           media: { data: base64Data, mimeType: 'image/jpeg' }
                         });
                       }).catch(e => console.error("Video send error", e));
                     }
                   }, 'image/jpeg', 0.5); 
                }
              }, 1000); 
            }
          },
          onmessage: async (message: LiveServerMessage) => {
             const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             
             if (base64Audio && outputAudioContextRef.current) {
               setActiveSpeaker('ai');
               const ctx = outputAudioContextRef.current;
               nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
               
               try {
                 const audioBuffer = await decodeAudioData(
                   base64ToBytes(base64Audio),
                   ctx,
                   24000,
                   1
                 );
                 
                 const source = ctx.createBufferSource();
                 source.buffer = audioBuffer;
                 source.connect(ctx.destination);
                 source.onended = () => {
                   sourcesRef.current.delete(source);
                   if (sourcesRef.current.size === 0) setActiveSpeaker(null);
                 };
                 
                 source.start(nextStartTimeRef.current);
                 nextStartTimeRef.current += audioBuffer.duration;
                 sourcesRef.current.add(source);
               } catch (e) {
                 console.error("Audio decode error", e);
               }
             }

             if (message.serverContent?.interrupted) {
               sourcesRef.current.forEach(src => src.stop());
               sourcesRef.current.clear();
               nextStartTimeRef.current = 0;
             }

             const outputT = message.serverContent?.outputTranscription?.text;
             const inputT = message.serverContent?.inputTranscription?.text;

             if (outputT) currentOutputTransRef.current += outputT;
             if (inputT) {
               currentInputTransRef.current += inputT;
               setActiveSpeaker('user');
             }

             if (message.serverContent?.turnComplete) {
               if (currentInputTransRef.current.trim()) {
                 transcriptRef.current.push({
                   speaker: 'user',
                   text: currentInputTransRef.current.trim(),
                   timestamp: Date.now()
                 });
               }
               if (currentOutputTransRef.current.trim()) {
                 transcriptRef.current.push({
                   speaker: 'ai',
                   text: currentOutputTransRef.current.trim(),
                   timestamp: Date.now()
                 });
               }
               
               currentInputTransRef.current = '';
               currentOutputTransRef.current = '';
               setActiveSpeaker(null);
             }
          },
          onerror: (err) => {
            console.error("Gemini Live Error:", err);
            setStatus("Connection Error");
            setIsConnected(false);
            setErrorMsg("Connection to AI server failed. Please try reconnecting.");
          },
          onclose: (e) => {
            console.log("Session Closed", e);
            setStatus("Connection Closed");
            setIsConnected(false);
          }
        },
        config: {
           responseModalities: [Modality.AUDIO],
           inputAudioTranscription: {},
           outputAudioTranscription: {},
           systemInstruction: `You are a sophisticated Language Communication Coach. 
           
           CURRENT USER: ${userName}
           Topic: "${topic}".
           
           Greeting: ALWAYS start by greeting the user by their name (${userName}).
           
           If the topic implies a specific language (e.g., "Japanese Practice"), conduct the conversation in that language.
           If the topic is "Learn Vocabulary", focus on teaching new words.
           Otherwise, default to English conversation practice.

           CONTEXT MEMORY FOR ${userName}:
           "${memory}"
           
           Your Goals:
           1. PERSONALIZE: Use the memory to ask about their specific hobbies, job, or past discussions.
           2. OBSERVATION: Watch for body language via the video feed.
           3. CORRECTION: Gently correct pronunciation or grammar errors.
           
           Tone: Warm, Encouraging, and Personal. Make ${userName} feel comfortable.`,
        }
      });

    } catch (err) {
      console.error("Setup Error", err);
      setStatus('Hardware Access Failed');
      setErrorMsg("Could not access microphone or camera.");
      setIsConnected(false);
    }
  };

  useEffect(() => {
    startSession();

    return () => {
      if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
      if (visualizerIntervalRef.current) clearInterval(visualizerIntervalRef.current);
      cleanupAudioContexts();
    };
  }, []); // Only run once on mount

  const handleReconnect = () => {
    cleanupAudioContexts();
    startSession();
  };

  const toggleMute = () => setIsMuted(!isMuted);
  const toggleVideo = () => setIsVideoOff(!isVideoOff);

  return (
    <div className="flex flex-col items-center justify-center h-screen w-full bg-slate-950 text-white relative overflow-hidden">
      
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none"></div>

      {/* Video Container */}
      <div className="relative w-full max-w-5xl aspect-video bg-black rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-slate-800 ring-1 ring-white/10 mx-4">
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className={`w-full h-full object-cover transform scale-x-[-1] ${isVideoOff ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        />
        
        {isVideoOff && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 backdrop-blur-sm">
            <VideoOff className="w-16 h-16 text-slate-600 mb-4" />
            <span className="text-slate-500 text-lg font-medium">Camera Feed Disabled</span>
          </div>
        )}

        {/* Reconnect Overlay */}
        {!isConnected && (
           <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-8 text-center">
             <div className="bg-slate-900 p-6 rounded-2xl border border-slate-700 shadow-2xl max-w-md w-full">
               <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
               <h3 className="text-xl font-bold text-white mb-2">{status}</h3>
               <p className="text-slate-400 mb-6">{errorMsg || "The session ended unexpectedly. Please reconnect to continue."}</p>
               <div className="flex gap-4 justify-center">
                 <button 
                   onClick={stopCall}
                   className="px-6 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
                 >
                   End Session
                 </button>
                 <button 
                   onClick={handleReconnect}
                   className="px-6 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold transition-colors flex items-center gap-2"
                 >
                   <RefreshCw className="w-4 h-4" /> Reconnect
                 </button>
               </div>
             </div>
           </div>
        )}

        {/* Overlay UI */}
        <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between">
          
          {/* Top Bar */}
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/5">
              <div className={`w-2.5 h-2.5 rounded-full ${status.includes('Active') ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-amber-500 animate-pulse'}`}></div>
              <span className="text-sm font-medium tracking-wide text-slate-200">{status}</span>
            </div>

            {/* AI Status */}
            <div className={`flex items-center gap-3 transition-all duration-500 ${activeSpeaker === 'ai' ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}`}>
              <div className="bg-gradient-to-r from-cyan-500/20 to-blue-500/20 backdrop-blur-md px-5 py-2 rounded-full border border-cyan-500/30 flex items-center gap-3">
                 <Activity className="w-4 h-4 text-cyan-400 animate-bounce" />
                 <span className="text-cyan-100 font-semibold text-sm">AI Coach Speaking</span>
              </div>
            </div>
          </div>

          {/* Body Language Scanner Effect (Visual Gimmick) */}
          {!isVideoOff && isConnected && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] opacity-20 border border-cyan-500/30 rounded-lg">
               <div className="absolute top-0 left-0 right-0 h-0.5 bg-cyan-500/50 shadow-[0_0_15px_#06b6d4] animate-scan"></div>
               <div className="absolute top-4 right-4 flex flex-col gap-1 items-end">
                  <div className="flex items-center gap-1 text-[10px] text-cyan-500 font-mono uppercase tracking-widest">
                    <ScanFace className="w-3 h-3" />
                    <span>Gesture Tracking</span>
                  </div>
                  <div className="h-0.5 w-16 bg-cyan-900 overflow-hidden rounded-full">
                     <div className="h-full bg-cyan-500 transition-all duration-300" style={{width: `${Math.random() * 100}%`}}></div>
                  </div>
               </div>
            </div>
          )}

          {/* Bottom Bar: User Audio */}
          <div className="flex justify-between items-end">
             <div className="bg-black/40 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/5 flex flex-col gap-1 w-48">
               <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Microphone Input</span>
               <div className="flex items-end gap-0.5 h-8">
                  {[...Array(12)].map((_, i) => (
                    <div 
                      key={i} 
                      className={`w-full rounded-sm transition-all duration-75 ${i < (audioLevel / 20) ? 'bg-green-400 shadow-[0_0_5px_#4ade80]' : 'bg-slate-700/50'}`}
                      style={{ height: `${Math.max(10, Math.random() * 100)}%` }}
                    ></div>
                  ))}
               </div>
             </div>
          </div>
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Control Dock */}
      <div className="mt-8 flex items-center gap-6 bg-slate-900/50 p-4 rounded-3xl border border-slate-800 backdrop-blur-xl shadow-2xl">
        <button 
          onClick={toggleMute}
          className={`p-5 rounded-2xl transition-all duration-200 group ${isMuted ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-slate-800/50 text-white hover:bg-slate-700'}`}
        >
          {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6 group-hover:scale-110 transition-transform" />}
        </button>

        <button 
          onClick={stopCall}
          className="px-10 py-5 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-bold text-lg shadow-lg hover:shadow-red-900/30 hover:scale-105 active:scale-95 transition-all duration-200 flex items-center gap-3"
        >
          <PhoneOff className="w-6 h-6" />
          <span>End Session</span>
        </button>

        <button 
          onClick={toggleVideo}
          className={`p-5 rounded-2xl transition-all duration-200 group ${isVideoOff ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' : 'bg-slate-800/50 text-white hover:bg-slate-700'}`}
        >
          {isVideoOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6 group-hover:scale-110 transition-transform" />}
        </button>
      </div>
    </div>
  );
};

export default LiveCall;