import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useSpring, useTransform, animate } from 'motion/react';
import { 
  Flame, 
  Sun, 
  Moon, 
  Search, 
  CheckCircle2, 
  Circle, 
  ArrowRight, 
  Zap, 
  Dna, 
  Utensils, 
  Move,
  Info,
  X,
  Lock
} from 'lucide-react';
import { cn } from './lib/utils';
import { UserStats, DailyTask, FoodInfo, ExerciseInfo } from './types';
import { searchFood, searchExercise, getDailyWisdom } from './services/gemini';
import { format } from 'date-fns';

// --- Components ---

const NumberCounter = ({ value, suffix = "" }: { value: number; suffix?: string }) => {
  const [displayValue, setDisplayValue] = useState(value);
  
  useEffect(() => {
    const controls = animate(displayValue, value, {
      duration: 1,
      ease: "easeOut",
      onUpdate: (latest) => setDisplayValue(Math.round(latest))
    });
    return () => controls.stop();
  }, [value]);

  return <span>{displayValue}{suffix}</span>;
};

const Campfire = ({ streak, active, progress }: { streak: number; active: boolean; progress: number }) => {
  const radius = 140;
  const stroke = 6;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;

  // Calculate rotation for the current time dot
  // 0% (Midnight) is at the bottom (90deg)
  // 50% (Noon) is at the top (270deg)
  const rotation = (progress / 100) * 360 + 90;

  return (
    <div className="relative flex flex-col items-center justify-center py-24">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-fire-orange/5 blur-[140px] rounded-full" />
      
      {/* 24h Circadian Circle */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <svg
          height={radius * 2}
          width={radius * 2}
          viewBox={`0 0 ${radius * 2} ${radius * 2}`}
          className="overflow-visible -rotate-90"
        >
          <defs>
            <linearGradient id="kelvinGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f8fafc" /> {/* Noon (Top) */}
              <stop offset="25%" stopColor="#f97316" /> {/* Sunset (Right) */}
              <stop offset="50%" stopColor="#020617" /> {/* Midnight (Bottom) */}
              <stop offset="75%" stopColor="#f97316" /> {/* Sunrise (Left) */}
              <stop offset="100%" stopColor="#f8fafc" /> {/* Noon (Top) */}
            </linearGradient>
            
            {/* We need a gradient that follows the circle. 
                Since SVG linear gradients are linear, we'll use a few stops 
                and rotate the SVG to align them roughly.
                Actually, let's use a simpler vertical gradient and rotate the circle.
            */}
            <linearGradient id="circadianKelvin" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#020617" /> {/* Bottom: Midnight */}
              <stop offset="45%" stopColor="#1e293b" />
              <stop offset="50%" stopColor="#f97316" /> {/* Mid: Sunrise/Sunset */}
              <stop offset="55%" stopColor="#fdba74" />
              <stop offset="100%" stopColor="#f8fafc" /> {/* Top: Noon */}
            </linearGradient>
          </defs>

          {/* Full Track */}
          <circle
            cx={radius}
            cy={radius}
            r={normalizedRadius}
            stroke="rgba(255,255,255,0.03)"
            fill="transparent"
            strokeWidth={stroke}
          />

          {/* Kelvin Gradient Track */}
          <circle
            cx={radius}
            cy={radius}
            r={normalizedRadius}
            stroke="url(#circadianKelvin)"
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference}
            className="opacity-40"
          />

          {/* Progress Arc */}
          <motion.circle
            cx={radius}
            cy={radius}
            r={normalizedRadius}
            stroke="url(#circadianKelvin)"
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference - (progress / 100) * circumference }}
            transition={{ duration: 2, ease: "circOut" }}
            strokeLinecap="round"
            className="drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]"
          />
        </svg>

        {/* Markers & Icons */}
        <div className="absolute inset-0 flex items-center justify-center">
           <div className="relative w-[280px] h-[280px]">
              {/* Noon */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-8 flex flex-col items-center">
                <Sun size={14} className="text-white mb-1" />
                <span className="text-[8px] font-black text-white/20 uppercase tracking-tighter">Noon</span>
              </div>
              
              {/* Midnight */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-8 flex flex-col items-center">
                <Moon size={14} className="text-blue-400 mb-1" />
                <span className="text-[8px] font-black text-white/20 uppercase tracking-tighter">Midnight</span>
              </div>

              {/* Sunrise (6 AM) */}
              <div className="absolute left-0 top-1/2 -translate-x-8 -translate-y-1/2 flex flex-col items-center">
                <Sun size={12} className="text-orange-400 mb-1" />
                <span className="text-[8px] font-black text-white/20 uppercase tracking-tighter">Sunrise</span>
              </div>

              {/* Sunset (6 PM) */}
              <div className="absolute right-0 top-1/2 translate-x-8 -translate-y-1/2 flex flex-col items-center">
                <Moon size={12} className="text-orange-600 mb-1" />
                <span className="text-[8px] font-black text-white/20 uppercase tracking-tighter">Sunset</span>
              </div>

              {/* Current Time Indicator Dot */}
              <motion.div 
                className="absolute top-1/2 left-1/2 w-4 h-4 -ml-2 -mt-2 z-20"
                animate={{ rotate: rotation }}
                transition={{ duration: 2, ease: "circOut" }}
              >
                <div 
                  className="w-3 h-3 bg-white rounded-full shadow-[0_0_15px_white] border-2 border-black"
                  style={{ transform: `translateY(${normalizedRadius}px)` }}
                />
              </motion.div>
           </div>
        </div>
      </div>

      <motion.div
        animate={{
          scale: active ? [1, 1.05, 1] : 0.9,
          opacity: active ? 1 : 0.6,
        }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10"
      >
        <div className="relative">
          {/* Flame layers */}
          <motion.div 
            animate={{ 
              y: [0, -8, 0], 
              scaleX: [1, 1.1, 1],
              filter: ["blur(8px)", "blur(12px)", "blur(8px)"]
            }}
            transition={{ duration: 0.8, repeat: Infinity }}
            className="w-20 h-28 bg-gradient-to-t from-fire-orange to-fire-yellow rounded-full opacity-80"
          />
          <motion.div 
            animate={{ 
              y: [0, -12, 0], 
              scaleX: [1, 1.05, 1] 
            }}
            transition={{ duration: 1.2, repeat: Infinity, delay: 0.3 }}
            className="absolute bottom-0 left-3 w-14 h-20 bg-gradient-to-t from-red-600 to-orange-400 rounded-full blur-sm opacity-90"
          />
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-6 h-10 bg-white rounded-full blur-md opacity-40" />
        </div>
      </motion.div>

      <div className="mt-10 text-center z-10">
        <motion.h2 
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-6xl font-bold tracking-tighter mb-1 bg-clip-text text-transparent bg-gradient-to-b from-white to-white/50"
        >
          <NumberCounter value={streak} />
        </motion.h2>
        <p className="text-white/30 uppercase text-[9px] tracking-[0.3em] font-bold">Day Streak</p>
      </div>

      {/* Logs */}
      <div className="flex gap-3 mt-6 opacity-20">
        <div className="w-14 h-3 bg-stone-800 rounded-full rotate-12" />
        <div className="w-14 h-3 bg-stone-900 rounded-full -rotate-12 -ml-4" />
      </div>
    </div>
  );
};

const GlassCard = ({ children, className, title, icon: Icon, subtitle }: { children: React.ReactNode; className?: string; title?: string; icon?: any; subtitle?: string }) => (
  <div className={cn("glass-card p-6 relative overflow-hidden group", className)}>
    {/* Subtle Inner Glow */}
    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />
    
    {title && (
      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:border-white/20 transition-colors">
            {Icon && <Icon size={16} className="text-white/60" />}
          </div>
          <div>
            <h3 className="text-[11px] uppercase tracking-[0.2em] text-white/40 font-black">{title}</h3>
            {subtitle && <p className="text-[10px] text-white/20 font-medium">{subtitle}</p>}
          </div>
        </div>
      </div>
    )}
    <div className="relative z-10">
      {children}
    </div>
  </div>
);

const PrimalPlate = ({ carbs, protein, fat }: { carbs: number; protein: number; fat: number }) => {
  const total = carbs + protein + fat;
  const pC = (carbs / total) * 100;
  const pP = (protein / total) * 100;
  const pF = (fat / total) * 100;

  return (
    <div className="flex items-center gap-6 py-4">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
          <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="3" />
          <circle 
            cx="18" cy="18" r="15.915" fill="transparent" 
            stroke="var(--color-fire-orange)" strokeWidth="3" 
            strokeDasharray={`${pP} ${100 - pP}`} strokeDashoffset="0" 
          />
          <circle 
            cx="18" cy="18" r="15.915" fill="transparent" 
            stroke="#60a5fa" strokeWidth="3" 
            strokeDasharray={`${pF} ${100 - pF}`} strokeDashoffset={-pP} 
          />
          <circle 
            cx="18" cy="18" r="15.915" fill="transparent" 
            stroke="#4ade80" strokeWidth="3" 
            strokeDasharray={`${pC} ${100 - pC}`} strokeDashoffset={-(pP + pF)} 
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <Utensils size={12} className="text-white/20" />
        </div>
      </div>
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
          <span className="text-fire-orange">Protein</span>
          <span className="text-white/60">{pP}%</span>
        </div>
        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full bg-fire-orange" style={{ width: `${pP}%` }} />
        </div>
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
          <span className="text-blue-400">Healthy Fats</span>
          <span className="text-white/60">{pF}%</span>
        </div>
        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full bg-blue-400" style={{ width: `${pF}%` }} />
        </div>
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
          <span className="text-green-400">Ancestral Carbs</span>
          <span className="text-white/60">{pC}%</span>
        </div>
        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
          <div className="h-full bg-green-400" style={{ width: `${pC}%` }} />
        </div>
      </div>
    </div>
  );
};

const SubscriptionModal = ({ isOpen, onClose, onSubscribe }: { isOpen: boolean; onClose: () => void; onSubscribe: () => void }) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="relative w-full max-w-md bg-[#111] border border-white/10 rounded-[40px] overflow-hidden p-8 text-center"
        >
          <button onClick={onClose} className="absolute top-6 right-6 text-white/20 hover:text-white">
            <X size={24} />
          </button>
          
          <div className="w-20 h-20 bg-fire-orange/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Zap size={40} className="text-fire-orange" />
          </div>
          
          <h2 className="text-3xl font-bold tracking-tight mb-2">Unlock Primal Power</h2>
          <p className="text-white/60 mb-8">Get personalized ancestral insights, unlimited food searches, and deep circadian analytics.</p>
          
          <div className="space-y-4 mb-8">
            {[
              "Unlimited AI Food Analysis",
              "Custom Primal Movement Plans",
              "Advanced Light Exposure Tracking",
              "Priority Community Support"
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-3 text-left">
                <div className="w-5 h-5 rounded-full bg-fire-orange/20 flex items-center justify-center">
                  <ArrowRight size={12} className="text-fire-orange" />
                </div>
                <span className="text-sm text-white/80">{feature}</span>
              </div>
            ))}
          </div>
          
          <button 
            onClick={onSubscribe}
            className="w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-white/90 transition-colors"
          >
            Start 7-Day Free Trial
          </button>
          <p className="mt-4 text-[10px] text-white/30">Then $9.99/month. Cancel anytime.</p>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

// --- Main App ---

type AppView = 'welcome' | 'explain' | 'login' | 'greeting' | 'app';
type Tab = 'rhythm' | 'fuel' | 'move' | 'about';

const OnboardingExplanation = ({ onNext }: { onNext: () => void }) => {
  const [step, setStep] = useState(0);
  const steps = [
    {
      title: "Circadian Rhythm",
      desc: "Align your biology with the solar cycle. Track your light exposure to optimize hormones and sleep.",
      icon: Sun,
      color: "text-fire-orange",
      bg: "bg-fire-orange/10"
    },
    {
      title: "Ancestral Fuel",
      desc: "Nourish your body with nutrient-dense, whole foods that your ancestors would recognize.",
      icon: Utensils,
      color: "text-blue-400",
      bg: "bg-blue-400/10"
    },
    {
      title: "Primal Movement",
      desc: "Move your body the way it was evolved to move. Sprint, climb, carry, and ground yourself.",
      icon: Move,
      color: "text-green-400",
      bg: "bg-green-400/10"
    },
    {
      title: "The Campfire",
      desc: "Your daily habits keep the flame alive. Maintain your streak to fuel your primal spirit.",
      icon: Flame,
      color: "text-fire-yellow",
      bg: "bg-fire-yellow/10"
    }
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className={cn("absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 blur-[120px] rounded-full transition-colors duration-1000", steps[step].bg.replace('/10', '/5'))} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 1.1 }}
          transition={{ type: "spring", damping: 20, stiffness: 100 }}
          className="max-w-xs relative z-10"
        >
          <div className={cn("w-28 h-28 rounded-[44px] flex items-center justify-center mx-auto mb-10 shadow-2xl transition-colors duration-500", steps[step].bg)}>
            {React.createElement(steps[step].icon, { size: 56, className: steps[step].color })}
          </div>
          <h2 className="text-4xl font-black tracking-tighter mb-4">{steps[step].title}</h2>
          <p className="text-white/40 text-sm leading-relaxed mb-12 px-4">{steps[step].desc}</p>
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-2 mb-12 relative z-10">
        {steps.map((_, i) => (
          <div 
            key={i} 
            className={cn(
              "h-1 rounded-full transition-all duration-700", 
              i === step ? "w-10 bg-white" : "w-2 bg-white/10"
            )} 
          />
        ))}
      </div>

      <button 
        onClick={() => {
          if (step < steps.length - 1) setStep(step + 1);
          else onNext();
        }}
        className="w-full max-w-xs py-5 bg-white text-black font-black rounded-3xl flex items-center justify-center gap-3 hover:bg-white/90 transition-all active:scale-95 relative z-10 shadow-[0_20px_40px_rgba(255,255,255,0.1)]"
      >
        {step < steps.length - 1 ? "Next" : "Continue to Login"}
        <ArrowRight size={20} />
      </button>
    </div>
  );
};

export default function App() {
  const [view, setView] = useState<AppView>('welcome');
  const [currentTab, setCurrentTab] = useState<Tab>('rhythm');
  const [stats, setStats] = useState<UserStats>({
    streak: 12,
    lastCheckIn: new Date().toISOString(),
    isSubscribed: false
  });

  const [tasks, setTasks] = useState<DailyTask[]>([
    { id: '1', title: 'Morning sunlight exposure', completed: true, type: 'circadian' },
    { id: '2', title: 'Eat whole, unprocessed food', completed: false, type: 'nutrition' },
    { id: '3', title: 'Ancestral movement session', completed: false, type: 'movement' },
    { id: '4', title: 'No blue light after sunset', completed: false, type: 'circadian' },
  ]);

  const [wisdom, setWisdom] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);

  // Calculate circadian progress (0-100)
  const circadianProgress = useMemo(() => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    return (mins / 1440) * 100;
  }, []);

  useEffect(() => {
    getDailyWisdom().then(setWisdom);
  }, []);

  const allTasksCompleted = useMemo(() => tasks.every(t => t.completed), [tasks]);
  const completedCount = useMemo(() => tasks.filter(t => t.completed).length, [tasks]);

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const handleSearch = async (e: React.FormEvent, type: 'food' | 'movement') => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setSearchResult(null);
    try {
      if (type === 'food') {
        const res = await searchFood(searchQuery);
        setSearchResult(res);
      } else {
        const res = await searchExercise(searchQuery);
        setSearchResult(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const renderTabContent = () => {
    switch (currentTab) {
      case 'rhythm':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Campfire Section with Arched Rhythm */}
            <section className="relative">
              <Campfire streak={stats.streak} active={allTasksCompleted} progress={circadianProgress} />
              <div className="absolute bottom-0 left-0 w-full flex justify-between px-4 pointer-events-none">
                <div className="text-left">
                  <p className="text-[9px] uppercase tracking-widest text-white/20 font-bold">Sunrise</p>
                  <p className="text-xs font-medium text-white/60">06:12</p>
                </div>
                <div className="text-right">
                  <p className="text-[9px] uppercase tracking-widest text-white/20 font-bold">Sunset</p>
                  <p className="text-xs font-medium text-white/60">18:45</p>
                </div>
              </div>
            </section>

            {/* Daily Wisdom */}
            {wisdom && (
              <div className="text-center px-8">
                <p className="text-sm italic text-white/50 font-serif leading-relaxed">"{wisdom}"</p>
              </div>
            )}

            {/* Primal Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <GlassCard className="flex flex-col items-center justify-center text-center py-8">
                <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold mb-1">Primal Score</p>
                <h3 className="text-3xl font-bold tracking-tighter text-fire-orange">
                  <NumberCounter value={Math.round((completedCount / tasks.length) * 100)} suffix="%" />
                </h3>
              </GlassCard>
              <GlassCard className="flex flex-col items-center justify-center text-center py-8">
                <p className="text-[9px] uppercase tracking-widest text-white/30 font-bold mb-1">Energy Level</p>
                <h3 className="text-3xl font-bold tracking-tighter text-blue-400">High</h3>
              </GlassCard>
            </div>

            {/* Habits */}
            <GlassCard title="Primal Habits" icon={CheckCircle2}>
              <div className="space-y-3">
                {tasks.map(task => (
                  <button
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className={cn(
                      "w-full flex items-center gap-4 p-5 rounded-[24px] border transition-all duration-500 text-left group",
                      task.completed 
                        ? "bg-white/10 border-white/20 text-white shadow-lg shadow-fire-orange/5" 
                        : "bg-white/5 border-transparent text-white/40 hover:bg-white/[0.07]"
                    )}
                  >
                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-500",
                      task.completed ? "bg-fire-orange border-fire-orange" : "border-white/10 group-hover:border-white/30"
                    )}>
                      {task.completed && <CheckCircle2 size={14} className="text-white" />}
                    </div>
                    <span className="text-sm font-semibold tracking-tight">{task.title}</span>
                  </button>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        );
      case 'fuel':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center py-8">
              <h2 className="text-3xl font-bold tracking-tight mb-2">Ancestral Fuel</h2>
              <p className="text-white/40 text-sm">Nourish your biology with what it evolved to process.</p>
            </div>

            <GlassCard title="Primal Plate" subtitle="Optimal Nutrient Density" icon={Utensils}>
              <PrimalPlate protein={40} fat={40} carbs={20} />
              <p className="mt-4 text-[10px] text-white/30 italic">Targeting high nutrient density and metabolic flexibility.</p>
            </GlassCard>

            <GlassCard title="Fuel Intelligence" subtitle="AI Food Analysis" icon={Search}>
              <form onSubmit={(e) => handleSearch(e, 'food')} className="relative mb-6">
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search food (e.g. Honey, Liver, Berries)"
                  className="w-full bg-white/5 border border-white/10 rounded-[24px] py-5 pl-14 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-white/10 transition-all"
                />
                <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20" />
                <button 
                  type="submit"
                  disabled={isSearching}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-white text-black rounded-2xl flex items-center justify-center shadow-xl active:scale-95 transition-transform"
                >
                  {isSearching ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <ArrowRight size={20} />}
                </button>
              </form>

              <AnimatePresence mode="wait">
                {searchResult && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    className="space-y-6 p-6 bg-white/5 rounded-[32px] border border-white/10"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-2xl font-bold tracking-tight">{searchResult.name}</h4>
                        <p className="text-xs text-white/40 mt-1 uppercase tracking-widest font-bold">Primal Rating</p>
                      </div>
                      <div className="w-16 h-16 rounded-full border-2 border-fire-orange/30 flex items-center justify-center relative">
                        <div className="absolute inset-0 bg-fire-orange/5 rounded-full blur-md" />
                        <span className="text-xl font-black text-fire-orange z-10">{searchResult.ancestralRating}</span>
                      </div>
                    </div>
                    
                    <p className="text-sm text-white/60 leading-relaxed">{searchResult.description}</p>
                    
                    <div className="grid grid-cols-1 gap-3">
                      {searchResult.benefits.map((b: string, i: number) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
                          <div className="w-6 h-6 rounded-lg bg-fire-orange/10 flex items-center justify-center shrink-0">
                            <Zap size={12} className="text-fire-orange" />
                          </div>
                          <span className="text-xs text-white/80 font-medium">{b}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </GlassCard>

            <GlassCard title="Ancestral Principles" subtitle="The Primal Way" icon={Info}>
              <div className="space-y-4">
                {[
                  { title: "Nose-to-Tail", desc: "Prioritize organ meats for maximum nutrient density.", icon: "🥩" },
                  { title: "Seasonal & Local", desc: "Eat what is growing in your current environment.", icon: "🌿" },
                  { title: "Fermentation", desc: "Support your gut with ancestral preservation methods.", icon: "🏺" },
                  { title: "Avoid Seed Oils", desc: "Stick to animal fats, olive oil, and avocado oil.", icon: "🚫" }
                ].map((p, i) => (
                  <div key={i} className="flex gap-4 p-4 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/[0.08] transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-xl shrink-0">
                      {p.icon}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold mb-1">{p.title}</h4>
                      <p className="text-xs text-white/40 leading-relaxed">{p.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        );
      case 'move':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center py-8">
              <h2 className="text-3xl font-bold tracking-tight mb-2">Primal Movement</h2>
              <p className="text-white/40 text-sm">Move your body the way it was evolved to move.</p>
            </div>

            <GlassCard title="Movement Intelligence" subtitle="Ancestral Context" icon={Search}>
              <form onSubmit={(e) => handleSearch(e, 'movement')} className="relative mb-6">
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search movement (e.g. Sprint, Climb, Carry)"
                  className="w-full bg-white/5 border border-white/10 rounded-[24px] py-5 pl-14 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-white/10 transition-all"
                />
                <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-white/20" />
                <button 
                  type="submit"
                  disabled={isSearching}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-white text-black rounded-2xl flex items-center justify-center shadow-xl active:scale-95 transition-transform"
                >
                  {isSearching ? <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> : <ArrowRight size={20} />}
                </button>
              </form>

              <AnimatePresence mode="wait">
                {searchResult && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    className="space-y-6 p-6 bg-white/5 rounded-[32px] border border-white/10"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-2xl font-bold tracking-tight">{searchResult.name}</h4>
                        <span className="inline-block mt-2 px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-[10px] font-black uppercase tracking-widest">{searchResult.type}</span>
                      </div>
                    </div>
                    
                    <p className="text-sm text-white/60 leading-relaxed">{searchResult.description}</p>
                    
                    <div className="p-5 bg-blue-500/5 rounded-3xl border border-blue-500/10 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10">
                        <Dna size={40} className="text-blue-400" />
                      </div>
                      <p className="text-[10px] uppercase tracking-widest text-blue-400 font-black mb-2">Ancestral Context</p>
                      <p className="text-xs text-white/80 italic leading-relaxed relative z-10">
                        "{searchResult.primalContext}"
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </GlassCard>

            <GlassCard title="Movement Pillars" subtitle="Functional Foundations" icon={Move}>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: "🧗", label: "Climb", desc: "Vertical mobility" },
                  { icon: "🏃", label: "Sprint", desc: "High intensity" },
                  { icon: "📦", label: "Carry", desc: "Functional load" },
                  { icon: "🧘", label: "Ground", desc: "Natural rest" },
                  { icon: "🏹", label: "Hunt", desc: "Precision & focus" },
                  { icon: "🏊", label: "Swim", desc: "Fluid resistance" }
                ].map((p, i) => (
                  <div key={i} className="flex flex-col p-5 bg-white/5 rounded-[32px] border border-white/5 hover:bg-white/[0.08] transition-all group">
                    <span className="text-3xl mb-3 group-hover:scale-110 transition-transform">{p.icon}</span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/60 mb-1">{p.label}</span>
                    <span className="text-[9px] text-white/20 font-medium">{p.desc}</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        );
      case 'about':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="text-center py-12 relative">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-fire-orange/5 blur-[80px] rounded-full" />
              <div className="w-24 h-24 bg-white/5 border border-white/10 rounded-[40px] flex items-center justify-center mx-auto mb-8 relative z-10 backdrop-blur-xl">
                <Dna size={48} className="text-fire-orange" />
              </div>
              <h2 className="text-4xl font-black tracking-tighter mb-4 relative z-10">Primal Rhythm</h2>
              <p className="text-white/40 text-sm max-w-xs mx-auto leading-relaxed relative z-10">Reconnecting modern humans with their ancestral biological heritage through technology.</p>
            </div>

            <GlassCard title="Our Philosophy" subtitle="The Biological Mismatch" icon={Info}>
              <div className="space-y-6">
                <p className="text-sm text-white/60 leading-relaxed">
                  We believe that most modern ailments stem from a mismatch between our ancient genes and our current environment. 
                  Primal Rhythm is designed to bridge that gap by encouraging habits that align with our evolutionary biology.
                </p>
                
                <div className="space-y-4">
                  {[
                    { title: "Light", desc: "Aligning with the sun's cycle to optimize hormones and sleep.", icon: Sun, color: "text-fire-orange", bg: "bg-fire-orange/10" },
                    { title: "Fuel", desc: "Nourishing the body with nutrient-dense, whole foods.", icon: Utensils, color: "text-blue-400", bg: "bg-blue-400/10" },
                    { title: "Move", desc: "Engaging in diverse, functional movements every day.", icon: Move, color: "text-green-400", bg: "bg-green-400/10" }
                  ].map((item, i) => (
                    <div key={i} className="flex gap-5 p-5 bg-white/5 rounded-3xl border border-white/5">
                      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shrink-0", item.bg)}>
                        <item.icon size={20} className={item.color} />
                      </div>
                      <div>
                        <h4 className="text-sm font-black uppercase tracking-widest mb-1">{item.title}</h4>
                        <p className="text-xs text-white/40 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>

            <GlassCard title="Biological Heritage" subtitle="Evolutionary Context" icon={Dna}>
              <div className="p-6 bg-fire-orange/5 rounded-[32px] border border-fire-orange/10 text-center">
                <p className="text-xs text-white/60 leading-relaxed mb-4 italic">
                  "Your DNA is a library of survival strategies perfected over millions of years. This app is the interface to that wisdom."
                </p>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="w-1 h-8 bg-fire-orange/20 rounded-full animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                  ))}
                </div>
              </div>
            </GlassCard>

            <div className="text-center pb-12">
              <p className="text-[10px] text-white/20 uppercase tracking-[0.4em] font-black mb-6">Version 1.0.0 (Alpha)</p>
              <div className="flex justify-center gap-8">
                <button className="text-[10px] text-white/40 hover:text-white uppercase tracking-widest font-black transition-colors">Privacy</button>
                <button className="text-[10px] text-white/40 hover:text-white uppercase tracking-widest font-black transition-colors">Terms</button>
                <button className="text-[10px] text-white/40 hover:text-white uppercase tracking-widest font-black transition-colors">Support</button>
              </div>
            </div>
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto relative overflow-x-hidden bg-black text-white font-sans selection:bg-fire-orange/30">
      <AnimatePresence mode="wait">
        {view === 'welcome' && (
          <motion.div 
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="min-h-screen flex flex-col items-center justify-center p-8 text-center relative"
          >
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-fire-orange/10 blur-[120px] rounded-full animate-pulse" />
            </div>
            
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="w-24 h-24 bg-white/5 border border-white/10 rounded-[40px] flex items-center justify-center mb-8 backdrop-blur-xl"
            >
              <Dna size={48} className="text-fire-orange" />
            </motion.div>
            
            <motion.h1 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-5xl font-black tracking-tighter mb-4"
            >
              Primal Rhythm
            </motion.h1>
            
            <motion.p 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-white/40 text-sm max-w-[240px] leading-relaxed mb-12"
            >
              Reclaim your biological heritage. Align with the sun, eat real food, and move as nature intended.
            </motion.p>
            
            <motion.button 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              onClick={() => setView('explain')}
              className="w-full py-5 bg-white text-black font-black rounded-3xl flex items-center justify-center gap-2 hover:bg-white/90 transition-all active:scale-95"
            >
              Get Started
              <ArrowRight size={20} />
            </motion.button>
          </motion.div>
        )}

        {view === 'explain' && (
          <motion.div 
            key="explain"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <OnboardingExplanation onNext={() => setView('login')} />
          </motion.div>
        )}

        {view === 'login' && (
          <motion.div 
            key="login"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="min-h-screen flex flex-col items-center justify-center p-8 text-center relative"
          >
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/5 blur-[120px] rounded-full" />
            </div>

            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", damping: 15 }}
              className="w-24 h-24 bg-white/5 border border-white/10 rounded-[40px] flex items-center justify-center mb-10 backdrop-blur-xl relative z-10"
            >
              <Lock size={40} className="text-white/40" />
            </motion.div>
            
            <motion.h2 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-4xl font-black tracking-tighter mb-4 relative z-10"
            >
              Secure Your Rhythm
            </motion.h2>
            <motion.p 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-white/40 text-sm leading-relaxed mb-12 max-w-[280px] relative z-10"
            >
              Join thousands of others reclaiming their ancestral health. Your data is encrypted and private.
            </motion.p>
            
            <div className="w-full space-y-4 relative z-10">
              <motion.button 
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                onClick={() => setView('greeting')}
                className="w-full py-5 bg-white text-black font-black rounded-3xl flex items-center justify-center gap-3 hover:bg-white/90 transition-all active:scale-95 shadow-xl"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                Continue with Google
              </motion.button>
              
              <motion.button 
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                onClick={() => setView('greeting')}
                className="w-full py-5 bg-white/5 border border-white/10 text-white font-black rounded-3xl flex items-center justify-center gap-3 hover:bg-white/10 transition-all active:scale-95"
              >
                Continue as Guest
              </motion.button>
            </div>
            
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-12 text-[10px] text-white/20 uppercase tracking-[0.3em] font-black"
            >
              By continuing, you agree to our terms.
            </motion.p>
          </motion.div>
        )}

        {view === 'greeting' && (
          <motion.div 
            key="greeting"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onAnimationComplete={() => setTimeout(() => setView('app'), 2000)}
            className="min-h-screen flex flex-col items-center justify-center p-8 text-center relative"
          >
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-fire-orange/10 blur-[150px] rounded-full animate-pulse" />
            </div>

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="relative z-10"
            >
              <div className="w-32 h-32 bg-fire-orange/20 rounded-[48px] flex items-center justify-center mx-auto mb-10 shadow-[0_0_100px_rgba(255,78,0,0.2)]">
                <Flame size={64} className="text-fire-orange animate-pulse" />
              </div>
              <h2 className="text-5xl font-black tracking-tighter mb-4">Welcome Home</h2>
              <p className="text-white/40 text-lg font-medium tracking-tight">The fire is waiting for you.</p>
            </motion.div>
          </motion.div>
        )}

        {view === 'app' && (
          <motion.div 
            key="app"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            className="min-h-screen px-6 pt-12 pb-32 relative"
          >
            {/* Background Glow */}
            <div className="fixed inset-0 pointer-events-none z-0">
              <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] bg-fire-orange/5 blur-[150px] rounded-full animate-pulse" />
              <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-blue-600/5 blur-[150px] rounded-full animate-pulse" />
            </div>

            <header className="relative z-10 flex justify-between items-center mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                  <Dna size={20} className="text-fire-orange" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">Primal</h1>
                  <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest">Rhythm</p>
                </div>
              </div>
              <button 
                onClick={() => setShowSubModal(true)}
                className="px-4 py-2 rounded-full bg-white/5 border border-white/10 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/60 hover:text-white transition-all active:scale-95"
              >
                {stats.isSubscribed ? <Zap size={12} className="text-fire-orange" /> : <Lock size={12} />}
                {stats.isSubscribed ? "Premium" : "Upgrade"}
              </button>
            </header>

            <main className="relative z-10">
              <AnimatePresence mode="wait">
                {renderTabContent()}
              </AnimatePresence>
            </main>

            {/* Bottom Nav (Floating) */}
            <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[calc(100%-48px)] max-w-[380px] h-20 bg-black/60 backdrop-blur-3xl border border-white/10 rounded-[32px] z-40 flex items-center justify-around px-8 shadow-2xl">
              <button 
                onClick={() => { setCurrentTab('rhythm'); setSearchResult(null); setSearchQuery(""); }}
                className={cn("relative flex flex-col items-center gap-1 transition-all", currentTab === 'rhythm' ? "text-fire-orange" : "text-white/30 hover:text-white")}
              >
                <Zap size={24} />
                <span className="text-[8px] font-bold uppercase tracking-widest">Rhythm</span>
                {currentTab === 'rhythm' && <div className="absolute -bottom-2 w-1 h-1 bg-fire-orange rounded-full shadow-[0_0_8px_var(--color-fire-orange)]" />}
              </button>
              <button 
                onClick={() => { setCurrentTab('fuel'); setSearchResult(null); setSearchQuery(""); }}
                className={cn("relative flex flex-col items-center gap-1 transition-all", currentTab === 'fuel' ? "text-blue-400" : "text-white/30 hover:text-white")}
              >
                <Utensils size={24} />
                <span className="text-[8px] font-bold uppercase tracking-widest">Fuel</span>
                {currentTab === 'fuel' && <div className="absolute -bottom-2 w-1 h-1 bg-blue-400 rounded-full shadow-[0_0_8px_#60a5fa]" />}
              </button>
              <button 
                onClick={() => { setCurrentTab('move'); setSearchResult(null); setSearchQuery(""); }}
                className={cn("relative flex flex-col items-center gap-1 transition-all", currentTab === 'move' ? "text-green-400" : "text-white/30 hover:text-white")}
              >
                <Move size={24} />
                <span className="text-[8px] font-bold uppercase tracking-widest">Move</span>
                {currentTab === 'move' && <div className="absolute -bottom-2 w-1 h-1 bg-green-400 rounded-full shadow-[0_0_8px_#4ade80]" />}
              </button>
              <button 
                onClick={() => { setCurrentTab('about'); setSearchResult(null); setSearchQuery(""); }}
                className={cn("relative flex flex-col items-center gap-1 transition-all", currentTab === 'about' ? "text-white" : "text-white/30 hover:text-white")}
              >
                <Info size={24} />
                <span className="text-[8px] font-bold uppercase tracking-widest">About</span>
                {currentTab === 'about' && <div className="absolute -bottom-2 w-1 h-1 bg-white rounded-full shadow-[0_0_8px_white]" />}
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      <SubscriptionModal 
        isOpen={showSubModal} 
        onClose={() => setShowSubModal(false)} 
        onSubscribe={() => {
          setStats(prev => ({ ...prev, isSubscribed: true }));
          setShowSubModal(false);
        }}
      />
    </div>
  );
}
