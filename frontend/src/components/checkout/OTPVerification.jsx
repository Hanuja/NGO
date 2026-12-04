import { useState, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Shield, Lock, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { formatMoney } from '../../utils/format';
import Hero from '../home/Hero';

const OTPVerification = ({ 
  donation, 
  paymentMethod, 
  onCancel
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);
  const inputRefs = useRef([]);

  const distributeDigits = (index, value) => {
    if (value === '') {
      const nextOTP = [...otp];
      nextOTP[index] = '';
      setOtp(nextOTP);
      setError('');
      setActiveIndex(index);
      return;
    }

    if (!/^[0-9\s-]+$/.test(value)) {
      setError('Enter numbers only; spaces and hyphens are allowed when pasting.');
      setShakeKey((current) => current + 1);
      return;
    }

    const digits = value.replace(/[\s-]/g, '');
    if (!digits || digits.length > 6) {
      setError('Enter a valid six-digit code.');
      setShakeKey((current) => current + 1);
      return;
    }

    const startIndex = digits.length === 6 ? 0 : Math.min(index, 6 - digits.length);
    const nextOTP = [...otp];
    digits.split('').forEach((digit, offset) => {
      nextOTP[startIndex + offset] = digit;
    });

    setOtp(nextOTP);
    setError('');
    const lastFilledIndex = startIndex + digits.length - 1;
    const nextEmptyIndex = nextOTP.findIndex((digit, digitIndex) => (
      digitIndex > lastFilledIndex && digit === ''
    ));
    const focusIndex = nextEmptyIndex === -1 ? lastFilledIndex : nextEmptyIndex;
    inputRefs.current[focusIndex]?.focus();
    setActiveIndex(focusIndex);
  };

  const handleOTPChange = (index, value) => {
    distributeDigits(index, value);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const nextOTP = [...otp];
      const targetIndex = otp[index] ? index : Math.max(0, index - 1);
      nextOTP[targetIndex] = '';
      setOtp(nextOTP);
      setError('');
      inputRefs.current[targetIndex]?.focus();
      setActiveIndex(targetIndex);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      setActiveIndex(index - 1);
    } else if (event.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
      setActiveIndex(index + 1);
    }
  };

  const handlePaste = (event, index) => {
    event.preventDefault();
    distributeDigits(index, event.clipboardData.getData('text'));
  };

  const isOTPComplete = otp.every(digit => digit !== '');

  const handleVerify = async () => {
    if (!isOTPComplete || isVerifying) return;
    setIsVerifying(true);
    setError('');
    // No backend OTP verification endpoint exists yet — never simulate success.
    await new Promise(resolve => setTimeout(resolve, 800));
    setError('OTP verification is not yet connected to a secure backend. Please try again later or contact support.');
    setShakeKey((current) => current + 1);
    setIsVerifying(false);
  };
  const registeredPhone = donation?.mobile || donation?.phone || donation?.phone_number;
  const phoneDigits = registeredPhone ? String(registeredPhone).replace(/\D/g, '') : '';
  const maskedPhone = phoneDigits.length >= 5
    ? `${String(registeredPhone).trim().startsWith('+') ? '+' : ''}${'•'.repeat(phoneDigits.length - 4)}${phoneDigits.slice(-4)}`
    : '';

  // OTP Box Component
  const OTPBox = ({ digit, index, isActive, isFilled, isComplete }) => {
    return (
      <motion.div
        key={index}
        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.8, y: 20 }}
        animate={{ 
          opacity: 1, 
          scale: 1, 
          y: 0,
          ...(isActive && !prefersReducedMotion ? { y: -6 } : {})
        }}
        transition={{ 
          duration: 0.4, 
          delay: index * 0.08,
          ...(isActive ? { type: 'spring', stiffness: 300, damping: 20 } : {})
        }}
        className="relative"
        whileHover={!prefersReducedMotion ? { scale: 1.03 } : {}}
      >
        <div className={`relative ${isActive ? 'z-20' : 'z-10'}`}>
          {/* Floating Glass Container */}
          <motion.div
            animate={
              !prefersReducedMotion && !isActive && !isFilled
                ? {
                    y: [0, -3, 0],
                    rotateX: [0, 1, 0],
                  }
                : {}
            }
            transition={{
              duration: 4,
              repeat: Infinity,
              delay: index * 0.2,
              ease: 'easeInOut',
            }}
            className="relative"
          >
            {/* Glass Surface */}
            <div
              className={`relative w-10 h-12 sm:w-11 sm:h-14 md:w-12 rounded-2xl border-2 transition-all duration-300 ${
                error
                  ? 'border-[#DC2626] bg-white/95 shadow-lg shadow-[#DC2626]/10'
                  : isComplete
                  ? 'border-[#071629] bg-[#F0F6FF] shadow-lg shadow-[#071629]/15'
                  : isActive
                  ? 'border-[#071629] bg-white/95 shadow-2xl shadow-[#071629]/20'
                  : isFilled
                  ? 'border-[#8995A5] bg-white/85 shadow-xl shadow-[#071629]/10'
                  : 'border-[#C7CED8] bg-white/70 shadow-lg shadow-[#071629]/10 hover:border-[#8995A5]'
              }`}
              style={{
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              {/* Inner Glass Layers */}
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/50 via-white/30 to-white/20 pointer-events-none" />
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-tl from-[#071629]/8 via-transparent to-[#071629]/5 pointer-events-none" />
              
              {/* Metallic Edge Highlight */}
              <div className="absolute inset-0 rounded-2xl border border-white/70 pointer-events-none" />
              <div className="absolute inset-0 rounded-2xl border border-[#071629]/15 pointer-events-none" />
              
              {/* Glass Reflection */}
              <motion.div
                animate={
                  !prefersReducedMotion && isActive
                    ? {
                        x: ['-100%', '200%'],
                      }
                    : {}
                }
                transition={{
                  duration: 2.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none"
                style={{
                  width: '60%',
                  left: '-60%',
                }}
              />
              
              {/* Input Field */}
              <input
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                autoFocus={index === 0}
                maxLength={index === 0 ? 6 : 1}
                value={digit}
                onChange={(e) => handleOTPChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={(e) => handlePaste(e, index)}
                onFocus={(event) => {
                  setActiveIndex(index);
                  if (digit) event.currentTarget.select();
                }}
                aria-label={`Verification digit ${index + 1} of 6`}
                aria-invalid={Boolean(error)}
                className="absolute inset-0 w-full h-full text-center text-2xl font-bold text-transparent caret-transparent bg-transparent border-none outline-none rounded-2xl"
                style={{
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                }}
              />
              
              {/* Animated Cursor */}
              {isActive && !digit && !prefersReducedMotion && (
                <motion.div
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-0.5 h-8 bg-[#071629] rounded-full"
                />
              )}
              
              {/* Digit Pop-in Animation */}
              {digit && (
                <motion.div
                  initial={prefersReducedMotion ? false : { scale: 0, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.3, type: 'spring', stiffness: 500, damping: 25 }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <span className="text-[#071629] font-bold text-2xl">{digit}</span>
                </motion.div>
              )}
              
              {/* Glass Ripple Effect */}
              {digit && !prefersReducedMotion && (
                <motion.div
                  initial={{ scale: 0, opacity: 0.6 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  transition={{ duration: 0.7, ease: 'easeOut' }}
                  className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#071629]/15 to-transparent pointer-events-none"
                />
              )}
              
            </div>
          </motion.div>
        </div>
      </motion.div>
    );
  };

  return (
    <>
      <Hero showActions={false} />
      <div className="bg-white relative overflow-hidden py-8 sm:py-12">
      {/* Floating Glass Particles Background */}
      {!prefersReducedMotion && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(15)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1.5 h-1.5 bg-gradient-to-br from-[#071629]/8 to-[#071629]/3 rounded-full backdrop-blur-sm"
              style={{
                left: `${(i * 37) % 95}%`,
                top: `${(i * 61) % 95}%`,
              }}
              animate={{
                y: [0, -15, 0],
                x: [0, i % 2 === 0 ? 4 : -4, 0],
                opacity: [0.2, 0.5, 0.2],
              }}
              transition={{
                duration: 3 + (i % 4) * 0.5,
                repeat: Infinity,
                delay: (i % 5) * 0.3,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      )}

      {/* Navy Blue Gradient Accents */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-80 h-80 bg-gradient-to-br from-[#071629]/3 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-gradient-to-tl from-[#071629]/3 to-transparent rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-[#071629]/2 to-transparent rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 min-h-[60vh] flex items-center justify-center p-3 sm:p-4">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.6, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          {/* Security Shield Animation */}
          <motion.div
            animate={
              prefersReducedMotion
                ? {}
                : {
                    y: [0, -8, 0],
                    scale: [1, 1.03, 1],
                  }
            }
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="flex justify-center mb-6"
          >
            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-br from-[#071629] to-[#10243D] rounded-full flex items-center justify-center shadow-xl">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <motion.div
                animate={
                  prefersReducedMotion
                    ? {}
                    : {
                        rotate: [0, 8, -8, 0],
                      }
                }
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute -top-1 -right-1 w-5 h-5 bg-[#C7CED8] rounded-full flex items-center justify-center shadow-lg"
              >
                <Lock className="w-2.5 h-2.5 text-[#071629]" />
              </motion.div>
            </div>
          </motion.div>

          {/* OTP Verification Card */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.2 }}
            className="bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl p-4 sm:p-7 border border-[#C7CED8] relative overflow-hidden"
          >
            {/* Glass Reflection Effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-white/20 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-tl from-[#071629]/3 via-transparent to-[#071629]/2 pointer-events-none" />
            
            {/* Header */}
            <div className="text-center mb-6 relative z-10">
              <h1 className="text-2xl md:text-3xl font-bold text-[#071629] mb-3">
                Verify Your Payment
              </h1>
              <p className="text-[#071629]/70 text-sm md:text-base leading-relaxed">
                Secure payment verification will be available when your payment provider is connected.
              </p>
              {maskedPhone && (
                <p className="text-[#071629]/50 text-sm mt-2">
                  Registered mobile: <span className="font-medium text-[#071629]">{maskedPhone}</span>
                </p>
              )}
            </div>

            <div
              id="otp-provider-unavailable"
              role="status"
              aria-live="polite"
              className="relative z-10 mb-6 rounded-xl border border-[#C7CED8] bg-[#F4F7FC] px-4 py-3 text-center text-sm text-[#071629]/80"
            >
              No OTP has been sent and no payment has been processed. Verification will stay unavailable until a secure backend endpoint is added.
            </div>

            {/* Payment Summary */}
            {donation && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.4, delay: 0.3 }}
                className="bg-white/40 backdrop-blur-sm rounded-2xl p-4 mb-6 border border-white/50"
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

            {/* OTP Input Boxes */}
            <motion.div
              animate={
                !prefersReducedMotion && shakeKey > 0
                  ? { x: shakeKey % 2 ? [0, -8, 8, -8, 8, 0] : [0, 8, -8, 8, -8, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.4 }}
              className="mb-5 relative z-10"
            >
              {/* Completed State Glow */}
              {isOTPComplete && !prefersReducedMotion && (
                <motion.div
                  animate={{
                    opacity: [0.3, 0.6, 0.3],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 bg-gradient-to-r from-[#071629]/5 via-[#071629]/10 to-[#071629]/5 rounded-2xl blur-xl"
                />
              )}
              
              <div className="flex max-w-full justify-center gap-1 sm:gap-3 px-0 py-4 relative">
                {otp.map((digit, index) => (
                  OTPBox({
                    digit,
                    index,
                    isActive: index === activeIndex,
                    isFilled: digit !== '',
                    isComplete: isOTPComplete,
                  })
                ))}
              </div>
            </motion.div>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                  transition={prefersReducedMotion ? { duration: 0 } : undefined}
                  className="mb-4 relative z-10"
                >
                  <div className="flex items-center gap-2 text-[#DC2626] text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>{error}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Resend is unavailable until an OTP delivery endpoint exists. */}
            <div className="text-center mb-6 relative z-10">
              <button
                type="button"
                disabled
                className="text-sm text-[#071629]/45 font-medium flex items-center gap-2 mx-auto cursor-not-allowed"
                title="OTP delivery is not configured"
              >
                Resend Code
              </button>
              <p className="mt-1 text-xs text-[#071629]/55">
                Code delivery and resend are not configured.
              </p>
            </div>

            {/* Verify Button */}
            <motion.button
              type="button"
              aria-describedby="otp-provider-unavailable"
              onClick={handleVerify}
              disabled={!isOTPComplete || isVerifying}
              className={`w-full py-4 rounded-2xl font-semibold text-lg transition-all duration-300 flex items-center justify-center gap-3 relative z-10 ${
                isOTPComplete && !isVerifying
                  ? 'bg-gradient-to-r from-[#071629] to-[#10243D] text-white hover:shadow-lg hover:shadow-[#071629]/30'
                  : 'bg-[#071629]/10 text-[#071629]/50 cursor-not-allowed'
              }`}
            >
              {isVerifying ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
              {isVerifying ? 'Verifying...' : 'Verify & Pay'}
            </motion.button>

            {/* Cancel Button */}
            <motion.button
              onClick={onCancel}
              className="w-full mt-4 py-3 text-[#071629]/70 hover:text-[#071629] font-medium transition-colors flex items-center justify-center gap-2 relative z-10"
              whileHover={!prefersReducedMotion ? { scale: 1.02 } : {}}
              whileTap={!prefersReducedMotion ? { scale: 0.98 } : {}}
            >
              <ArrowLeft className="w-4 h-4" />
              Cancel Payment
            </motion.button>

            {/* Security Note */}
            <div className="mt-6 pt-6 border-t border-[#071629]/10 relative z-10">
              <div className="flex items-center justify-center gap-2 text-xs text-[#071629]/50">
                <Shield className="w-4 h-4" />
                <span>No OTP is transmitted from this screen.</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
      </div>
    </>
  );
};

export default OTPVerification;
