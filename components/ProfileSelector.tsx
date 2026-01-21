import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { Plus, User as UserIcon, X, ArrowRight, Lock, KeyRound, AlertCircle } from 'lucide-react';

interface ProfileSelectorProps {
  onSelectUser: (user: User) => void;
}

const AVATAR_COLORS = [
  'from-cyan-400 to-blue-600',
  'from-violet-400 to-purple-600',
  'from-fuchsia-400 to-pink-600',
  'from-emerald-400 to-green-600',
  'from-amber-400 to-orange-600',
  'from-rose-400 to-red-600',
];

const ProfileSelector: React.FC<ProfileSelectorProps> = ({ onSelectUser }) => {
  const [users, setUsers] = useState<User[]>([]);
  
  // Creation State
  const [isCreating, setIsCreating] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  
  // Login State
  const [loginUser, setLoginUser] = useState<User | null>(null);
  const [loginPassword, setLoginPassword] = useState('');
  
  // Error State
  const [error, setError] = useState('');

  useEffect(() => {
    const storedUsers = localStorage.getItem('lingua_flow_users');
    if (storedUsers) {
      setUsers(JSON.parse(storedUsers));
    }
  }, []);

  // Clear errors when inputs change
  useEffect(() => {
    if (error) setError('');
  }, [newUserName, newUserPassword, loginPassword]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    if (!newUserPassword.trim()) {
        setError('Please set a password to secure your profile.');
        return;
    }

    const newUser: User = {
      id: crypto.randomUUID(),
      name: newUserName.trim(),
      password: newUserPassword.trim(),
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      createdAt: Date.now(),
    };

    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    localStorage.setItem('lingua_flow_users', JSON.stringify(updatedUsers));
    
    setNewUserName('');
    setNewUserPassword('');
    setIsCreating(false);
    onSelectUser(newUser);
  };

  const initiateLogin = (user: User) => {
    if (!user.password) {
        // Legacy support for users without password
        onSelectUser(user);
    } else {
        setLoginUser(user);
        setLoginPassword('');
        setError('');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      if (!loginUser) return;

      if (loginPassword === loginUser.password) {
          onSelectUser(loginUser);
          setLoginUser(null);
          setLoginPassword('');
      } else {
          setError('Incorrect password. Please try again.');
      }
  };

  const closeModals = () => {
      setIsCreating(false);
      setLoginUser(null);
      setError('');
      setNewUserName('');
      setNewUserPassword('');
      setLoginPassword('');
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white relative overflow-hidden p-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none"></div>

      <div className="z-10 w-full max-w-4xl text-center">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-12 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-200 to-slate-500">
          Who is practicing today?
        </h1>

        <div className="flex flex-wrap justify-center gap-8">
          {/* Existing Users */}
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => initiateLogin(user)}
              className="group flex flex-col items-center gap-4 transition-all duration-300 hover:scale-110 focus:outline-none"
            >
              <div className={`w-32 h-32 rounded-2xl bg-gradient-to-br ${user.avatarColor} shadow-lg group-hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] flex items-center justify-center relative overflow-hidden border-2 border-transparent group-hover:border-white`}>
                 <span className="text-5xl font-bold text-white uppercase drop-shadow-md">
                   {user.name.charAt(0)}
                 </span>
                 {user.password && (
                     <div className="absolute bottom-2 right-2 bg-black/40 backdrop-blur-md p-1.5 rounded-full">
                         <Lock className="w-3 h-3 text-white/70" />
                     </div>
                 )}
              </div>
              <span className="text-xl text-slate-300 group-hover:text-white font-medium transition-colors">
                {user.name}
              </span>
            </button>
          ))}

          {/* Add Profile Button */}
          {!isCreating && !loginUser && (
            <button
              onClick={() => setIsCreating(true)}
              className="group flex flex-col items-center gap-4 transition-all duration-300 hover:scale-110 focus:outline-none"
            >
              <div className="w-32 h-32 rounded-2xl bg-slate-900 border-2 border-slate-700 group-hover:border-slate-400 group-hover:bg-slate-800 flex items-center justify-center shadow-lg">
                <Plus className="w-12 h-12 text-slate-500 group-hover:text-slate-200 transition-colors" />
              </div>
              <span className="text-xl text-slate-500 group-hover:text-slate-300 font-medium transition-colors">
                Add Profile
              </span>
            </button>
          )}
        </div>

        {/* Creation Modal */}
        {isCreating && (
           <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
             <div className="bg-slate-900 p-8 rounded-3xl border border-slate-700 shadow-2xl w-full max-w-md relative">
               <button 
                 onClick={closeModals}
                 className="absolute top-4 right-4 p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
               >
                 <X className="w-6 h-6" />
               </button>
               
               <h2 className="text-2xl font-bold mb-6 text-center text-white">Create New Profile</h2>
               
               <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
                 <div className="space-y-4">
                    <div className="relative group">
                        <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-cyan-500 transition-colors" />
                        <input
                            type="text"
                            value={newUserName}
                            onChange={(e) => setNewUserName(e.target.value)}
                            placeholder="Your Name"
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all"
                            autoFocus
                        />
                    </div>
                    <div className="relative group">
                        <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-cyan-500 transition-colors" />
                        <input
                            type="password"
                            value={newUserPassword}
                            onChange={(e) => setNewUserPassword(e.target.value)}
                            placeholder="Set Password"
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all"
                        />
                    </div>
                 </div>

                 {error && (
                    <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 p-3 rounded-lg">
                        <AlertCircle className="w-4 h-4" />
                        <span>{error}</span>
                    </div>
                 )}

                 <button
                   type="submit"
                   disabled={!newUserName.trim() || !newUserPassword.trim()}
                   className="mt-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-cyan-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                 >
                   <span>Create & Start</span>
                   <ArrowRight className="w-5 h-5" />
                 </button>
               </form>
             </div>
           </div>
        )}

        {/* Login Modal */}
        {loginUser && (
           <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
             <div className="bg-slate-900 p-8 rounded-3xl border border-slate-700 shadow-2xl w-full max-w-md relative">
               <button 
                 onClick={closeModals}
                 className="absolute top-4 right-4 p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
               >
                 <X className="w-6 h-6" />
               </button>
               
               <div className="text-center mb-6">
                  <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${loginUser.avatarColor} mx-auto mb-4 flex items-center justify-center shadow-lg`}>
                      <span className="text-3xl font-bold text-white uppercase">{loginUser.name.charAt(0)}</span>
                  </div>
                  <h2 className="text-2xl font-bold text-white">Welcome back, {loginUser.name}</h2>
                  <p className="text-slate-400 text-sm mt-1">Please enter your password to continue.</p>
               </div>
               
               <form onSubmit={handleLogin} className="flex flex-col gap-4">
                 <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-cyan-500 transition-colors" />
                    <input
                        type="password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Password"
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all"
                        autoFocus
                    />
                 </div>

                 {error && (
                    <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 p-3 rounded-lg">
                        <AlertCircle className="w-4 h-4" />
                        <span>{error}</span>
                    </div>
                 )}

                 <button
                   type="submit"
                   disabled={!loginPassword}
                   className="mt-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-4 rounded-xl shadow-lg hover:shadow-cyan-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                 >
                   <span>Unlock Profile</span>
                   <ArrowRight className="w-5 h-5" />
                 </button>
               </form>
             </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default ProfileSelector;