import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Shield, Lock, CheckCircle, CreditCard, Loader2 } from 'lucide-react';
import { formatMoney } from '../../utils/format';

const PaymentProcessing = ({ donation, paymentMethod, onComplete, onError }) => {
  const prefersReducedMotion = useReducedMotion();
  const [currentStage, setCurrentStage] = useState(0);
  const [progress, setProgress] = useState(0);

  const stages = [
    { id: 1, name: 'Verifying payment authentication', icon: Shield },
    { id: 2, name: 'Connecting securely to payment provider', icon: Lock },
    { id: 3, name: 'Processing transaction', icon: CreditCard },
    { id: 4, name: 'Confirming payment', icon: CheckCircle },
  ];

  useEffect(() => {
    const stageDuration = 2000; // 2 seconds per stage
    const totalDuration = stages.length * stageDuration;
    const startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / totalDuration) * 100, 100);
      setProgress(newProgress);

      const newStage = Math.floor((elapsed / stageDuration) % stages.length);
      setCurrentStage(newStage);

      if (elapsed >= totalDuration) {
        clearInterval(interval);
        onComplete?.();
      }
    }, 100);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#071629] via-[#10243D] to-[#071629] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Floating Glass Particles Background */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-gradient-to-br from-white/10 to-white/5 rounded-full backdrop-blur-sm"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -20, 0],
              x: [0, Math.random() * 10 - 5, 0],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Navy Blue Gradient Accents */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-white/5 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-tl from-white/5 to-transparent rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        {/* Processing Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/70 backdrop-blur-2xl rounded-3xl shadow-2xl p-8 md:p-10 border border-white/60 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-white/10 pointer-events-none" />
          {/* Animated Circular Progress */}
          <div className="relative w-32 h-32 mx-auto mb-8">
            {/* Outer Ring */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#071629"
                strokeWidth="3"
                opacity="0.1"
              />
              <motion.circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 45}`}
                animate={{
                  strokeDashoffset: `${2 * Math.PI * 45 * (1 - progress / 100)}`,
                }}
                transition={{ duration: 0.1 }}
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#D6B46A" />
                  <stop offset="100%" stopColor="#C7CED8" />
                </linearGradient>
              </defs>
            </svg>
            
            {/* Center Icon */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                animate={
                  prefersReducedMotion
                    ? {}
                    : {
                        rotate: 360,
                      }
                }
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="w-16 h-16 bg-gradient-to-br from-[#D6B46A] to-[#C7CED8] rounded-full flex items-center justify-center"
              >
                <Loader2 className="w-8 h-8 text-[#071629] animate-spin" />
              </motion.div>
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl font-bold text-[#071629] mb-2">
            Processing Your Payment
          </h1>
          <p className="text-[#071629]/70 mb-8">
            Please wait while we securely process your donation.
          </p>

          {/* Payment Summary */}
          {donation && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="bg-white/50 backdrop-blur-sm rounded-xl p-4 mb-8 border border-white/50 relative z-10"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-[#071629]/70">Amount</p>
                  <p className="text-lg font-bold text-[#071629]">
                    {formatMoney(donation.amount, donation.currency)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-[#071629]/70">Payment Method</p>
                  <p className="font-medium text-[#071629] capitalize">{paymentMethod}</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Processing Stages */}
          <div className="space-y-4 relative z-10">
            {stages.map((stage, index) => {
              const Icon = stage.icon;
              const isActive = index === currentStage;
              const isCompleted = index < currentStage;

              return (
                <motion.div
                  key={stage.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className={`flex items-center gap-4 p-3 rounded-xl transition-all duration-300 ${
                    isActive
                      ? 'bg-[#D6B46A]/10 border border-[#D6B46A]/30'
                      : isCompleted
                      ? 'bg-[#10B981]/10 border border-[#10B981]/30'
                      : 'bg-[#071629]/5 border border-transparent'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    isCompleted
                      ? 'bg-[#10B981]'
                      : isActive
                      ? 'bg-gradient-to-br from-[#D6B46A] to-[#C7CED8]'
                      : 'bg-[#071629]/10'
                  }`}>
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5 text-white" />
                    ) : (
                      <Icon className={`w-5 h-5 ${isActive ? 'text-[#071629]' : 'text-[#071629]/50'}`} />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${
                      isActive
                        ? 'text-[#071629]'
                        : isCompleted
                        ? 'text-[#10B981]'
                        : 'text-[#071629]/50'
                    }`}>
                      {stage.name}
                    </p>
                    {isActive && (
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: '100%' }}
                        transition={{ duration: stageDuration / 1000 }}
                        className="h-1 bg-gradient-to-r from-[#D6B46A] to-[#C7CED8] rounded-full mt-2"
                      />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default PaymentProcessing;
