import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../supabase';
import { useAppStore } from '../store';

interface SplashViewProps {
  onLoginSuccess: () => void;
  onExploreDemo?: () => void; // Keeping for layout structure but removing actual mock data usage
}

export default function SplashView({ onLoginSuccess }: SplashViewProps) {
  const store = useAppStore();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shakeError, setShakeError] = useState(false);
  
  const [stats, setStats] = useState(0);

  // Animated stats counter
  useEffect(() => {
    let start = 0;
    const target = 12450;
    const duration = 2000;
    const increment = target / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setStats(target);
        clearInterval(timer);
      } else {
        setStats(Math.floor(start));
      }
    }, 16);
    
    return () => clearInterval(timer);
  }, []);

  const triggerError = (msg: string) => {
    setError(msg);
    setShakeError(true);
    setTimeout(() => setShakeError(false), 500);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      triggerError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (authMode === 'login') {
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
      } else {
        const { data, error: signupError } = await supabase.auth.signUp({ email, password });
        if (signupError) throw signupError;
        
        if (!data.session) {
          store.triggerToast('Verification email sent! Please check your inbox.');
          setAuthMode('login');
          setLoading(false);
          return;
        }
      }
      onLoginSuccess();
    } catch (err: any) {
      console.error('Auth error:', err);
      if (err.message?.includes('Invalid login credentials')) {
        triggerError('Invalid email or password.');
      } else if (err.message?.includes('already registered') || err.code === 'user_already_exists') {
        triggerError('Email is already registered. Please login.');
      } else if (err.message?.includes('Password should be at least')) {
        triggerError('Password should be at least 6 characters.');
      } else {
        triggerError(err.message || 'Authentication failed.');
      }
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      triggerError('Please enter your email to reset password.');
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      setError('');
      alert('Password reset email sent. Please check your inbox.');
    } catch (err: any) {
      triggerError(err.message || 'Failed to send reset email.');
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-background font-sans">
      {/* Dynamic Background */}
      <motion.div
        initial={{ scale: 1.1, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        className="absolute inset-0"
      >
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?q=80&w=1080&auto=format&fit=crop')] bg-cover bg-center opacity-40 mix-blend-luminosity animate-subtle-zoom" />
        <div className="absolute inset-0 hero-overlay" />
      </motion.div>

      {/* Main Content */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-between py-12 px-6">
        
        {/* Header - Staggered entrance */}
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.2 } }
          }}
          className="text-center mt-[15vh]"
        >
          <motion.div 
            variants={{ hidden: { opacity: 0, y: -20 }, visible: { opacity: 1, y: 0 } }}
            className="w-20 h-20 mx-auto rounded-3xl bg-primary/20 backdrop-blur-md flex items-center justify-center border border-primary/30 mb-6 shadow-[0_0_40px_rgba(192,193,255,0.15)]"
          >
            <span className="material-symbols-outlined text-primary text-4xl material-icons-filled">volunteer_activism</span>
          </motion.div>
          
          <motion.h1 
            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
            className="text-4xl md:text-5xl font-black text-white tracking-tight mb-4"
          >
            Hook - <span className="text-primary">Marwadi Dating</span>
          </motion.h1>
          
          <motion.p 
            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
            className="text-sm md:text-base text-on-surface-variant max-w-[280px] mx-auto font-medium leading-relaxed"
          >
            Curated matchmaking for the modern Marwadi community. Authentic, Verified, and Private.
          </motion.p>
        </motion.div>

        {/* Bottom Actions */}
        <div className="w-full max-w-sm space-y-6 animate-fade-slide-up" style={{ animationDelay: '0.8s' }}>
          
          {/* Stats Ticker */}
          <div className="text-center pb-4 border-b border-white/10">
            <p className="text-primary text-xl font-black font-mono tracking-tight">{stats.toLocaleString()}+</p>
            <p className="text-[10px] text-on-surface-variant uppercase font-bold tracking-widest mt-0.5">Verified Profiles</p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => { setAuthMode('signup'); setShowAuthModal(true); }}
              className="w-full btn-primary btn-haptic text-sm py-4 rounded-xl"
            >
              Create Account
            </button>
            
            <button
              onClick={() => { setAuthMode('login'); setShowAuthModal(true); }}
              className="w-full btn-ghost btn-haptic text-sm py-4 rounded-xl"
            >
              Sign In
            </button>
          </div>

          <p className="text-center text-[10px] text-on-surface-variant font-medium opacity-60">
            By continuing, you agree to our{' '}
            <button
              onClick={() => store.setActiveView('termsOfService')}
              className="text-primary hover:underline font-bold bg-transparent border-none p-0 cursor-pointer inline-block"
            >
              Terms of Service
            </button>{' '}
            and{' '}
            <button
              onClick={() => store.setActiveView('privacyPolicy')}
              className="text-primary hover:underline font-bold bg-transparent border-none p-0 cursor-pointer inline-block"
            >
              Privacy Policy
            </button>.
          </p>
        </div>
      </div>

      {/* Auth Bottom Sheet */}
      <AnimatePresence>
        {showAuthModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bottom-sheet-overlay"
              onClick={() => setShowAuthModal(false)}
            />
            
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bottom-sheet p-6 pt-2 h-[80vh] flex flex-col rounded-t-[32px] bg-surface border-t border-white/10"
            >
              <div className="bottom-sheet-handle w-12 h-1.5 bg-white/20 mb-8" />
              
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-black text-white">
                  {authMode === 'login' ? 'Welcome Back' : 'Join the Community'}
                </h2>
                <button onClick={() => setShowAuthModal(false)} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-on-surface-variant btn-haptic">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>

              {/* Error Alert */}
              <AnimatePresence>
                {error && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }} 
                    animate={{ opacity: 1, height: 'auto' }} 
                    exit={{ opacity: 0, height: 0 }}
                    className={`bg-error/10 border border-error/20 rounded-xl p-3 mb-6 text-error text-xs font-semibold flex gap-2 items-center ${shakeError ? 'animate-shake-error' : ''}`}
                  >
                    <span className="material-symbols-outlined text-sm">error</span>
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleAuth} className="space-y-5 flex-1 overflow-y-auto thin-scrollbar pb-safe">
                <div className="input-group-float">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder=" "
                    className="input-premium h-14 bg-surface-container-high border-white/10"
                    autoComplete="email"
                  />
                  <label>Email Address</label>
                </div>
                
                <div className="input-group-float">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder=" "
                    className="input-premium h-14 bg-surface-container-high border-white/10"
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <label>Password</label>
                </div>

                {authMode === 'login' && (
                  <div className="flex justify-end">
                    <button type="button" onClick={handleResetPassword} className="text-xs font-bold text-primary hover:underline btn-haptic">
                      Forgot Password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary btn-haptic py-4 h-14 rounded-xl mt-4 flex justify-center items-center gap-2"
                >
                  {loading ? (
                    <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                  ) : (
                    <>
                      {authMode === 'login' ? 'Sign In' : 'Continue'}
                      <span className="material-symbols-outlined text-lg">arrow_forward</span>
                    </>
                  )}
                </button>

                <div className="text-center mt-6">
                  <button
                    type="button"
                    onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setError(''); }}
                    className="text-xs font-semibold text-on-surface-variant hover:text-white transition-colors"
                  >
                    {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
                    <span className="text-primary font-bold">{authMode === 'login' ? 'Sign Up' : 'Log In'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
