import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { CheckCircle, Download, Home, FileText, Calendar, CreditCard, DollarSign } from 'lucide-react';
import Hero from '../home/Hero';
import { formatMoney } from '../../utils/format';

const PaymentSuccess = ({ donation, paymentMethod, transactionId, onDownloadReceipt, onViewDetails, onReturnHome }) => {
  const prefersReducedMotion = useReducedMotion();
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const confettiParticles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    delay: Math.random() * 2,
    duration: 2 + Math.random() * 2,
    color: ['#D6B46A', '#C7CED8', '#10B981', '#F4C430'][Math.floor(Math.random() * 4)],
  }));

  return (
    <>
      <Hero showActions={false} />
      <div className="relative flex min-h-[60vh] items-center justify-center overflow-hidden bg-white p-4 py-12">
      {/* Confetti Animation */}
      <AnimatePresence>
        {showConfetti && !prefersReducedMotion && (
          <div className="absolute inset-0 pointer-events-none">
            {confettiParticles.map((particle) => (
              <motion.div
                key={particle.id}
                initial={{ 
                  x: `${particle.x}%`, 
                  y: '-10%', 
                  opacity: 0,
                  rotate: 0 
                }}
                animate={{ 
                  y: '110%', 
                  opacity: [0, 1, 1, 0],
                  rotate: 360,
                }}
                transition={{
                  duration: particle.duration,
                  delay: particle.delay,
                  ease: 'easeIn',
                }}
                className="absolute w-3 h-3 rounded-full"
                style={{ backgroundColor: particle.color }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        {/* Success Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/70 backdrop-blur-2xl rounded-3xl shadow-2xl p-8 md:p-10 border border-white/60 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-white/10 pointer-events-none" />
          {/* Success Checkmark */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.3 }}
            className="relative w-24 h-24 mx-auto mb-6"
          >
            {/* Outer Ring */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.4, delay: 0.5 }}
              className="absolute inset-0 bg-gradient-to-br from-[#10B981] to-[#D6B46A] rounded-full"
            />
            {/* Inner Circle */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.3, delay: 0.7 }}
              className="absolute inset-2 bg-white rounded-full flex items-center justify-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3, delay: 0.9 }}
              >
                <CheckCircle className="w-12 h-12 text-[#10B981]" />
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="text-2xl md:text-3xl font-bold text-[#071629] mb-2"
          >
            Payment Successful!
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.7 }}
            className="text-[#071629]/70 mb-8"
          >
            Thank you for your generous contribution.
          </motion.p>

          {/* Transaction Details */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.9 }}
            className="bg-white/50 backdrop-blur-sm rounded-xl p-6 mb-8 text-left border border-white/50 relative z-10"
          >
            <div className="space-y-4">
              {/* Amount */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-[#071629]/50" />
                  <span className="text-sm text-[#071629]/70">Amount</span>
                </div>
                <span className="font-bold text-[#071629]">
                  {formatMoney(donation?.amount, donation?.currency)}
                </span>
              </div>

              {/* Transaction ID */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#071629]/50" />
                  <span className="text-sm text-[#071629]/70">Transaction ID</span>
                </div>
                <span className="font-mono text-sm text-[#071629]">{transactionId}</span>
              </div>

              {/* Payment Method */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-[#071629]/50" />
                  <span className="text-sm text-[#071629]/70">Payment Method</span>
                </div>
                <span className="font-medium text-[#071629] capitalize">{paymentMethod}</span>
              </div>

              {/* Date & Time */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#071629]/50" />
                  <span className="text-sm text-[#071629]/70">Date & Time</span>
                </div>
                <span className="text-sm text-[#071629]">
                  {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}
                </span>
              </div>

              {/* Status */}
              <div className="flex justify-between items-center pt-4 border-t border-[#071629]/10">
                <span className="text-sm text-[#071629]/70">Status</span>
                <span className="font-medium text-[#10B981]">Successful</span>
              </div>
            </div>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 1.1 }}
            className="space-y-3 relative z-10"
          >
            <motion.button
              onClick={onDownloadReceipt}
              className="w-full py-4 bg-gradient-to-r from-[#D6B46A] to-[#C7CED8] text-[#071629] font-semibold rounded-xl hover:shadow-lg hover:shadow-[#D6B46A]/30 transition-all duration-300 flex items-center justify-center gap-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Download className="w-5 h-5" />
              Download PDF Receipt
            </motion.button>

            <motion.button
              onClick={onViewDetails}
              className="w-full py-4 bg-white/80 backdrop-blur-sm border-2 border-[#071629]/20 text-[#071629] font-semibold rounded-xl hover:border-[#D6B46A] hover:bg-[#D6B46A]/5 transition-all duration-300 flex items-center justify-center gap-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <FileText className="w-5 h-5" />
              View Donation Details
            </motion.button>

            <motion.button
              onClick={onReturnHome}
              className="w-full py-4 text-[#071629]/70 hover:text-[#071629] font-medium transition-colors flex items-center justify-center gap-2"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Home className="w-4 h-4" />
              Return to Home
            </motion.button>
          </motion.div>
        </motion.div>
      </motion.div>
      </div>
    </>
  );
};

export default PaymentSuccess;
