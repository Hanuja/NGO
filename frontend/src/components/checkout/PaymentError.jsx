import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CreditCard, ArrowLeft, RefreshCw, Home, XCircle, Clock, Wifi, Shield } from 'lucide-react';
import { formatMoney } from '../../utils/format';

const PaymentError = ({ 
  errorType = 'generic',
  donation, 
  onTryAgain, 
  onUseAnotherCard, 
  onReturnHome,
  onCancel 
}) => {
  const prefersReducedMotion = useReducedMotion();

  const errorConfigs = {
    insufficient_balance: {
      icon: CreditCard,
      title: 'Insufficient Balance',
      message: 'Your payment could not be completed because your available balance is insufficient. Please use another payment method or contact your bank.',
      color: 'amber',
      actions: ['try_again', 'another_card', 'return_home']
    },
    invalid_otp: {
      icon: XCircle,
      title: 'Invalid OTP',
      message: 'The verification code you entered is incorrect. Please check and try again.',
      color: 'red',
      actions: ['try_again', 'cancel']
    },
    expired_otp: {
      icon: Clock,
      title: 'OTP Expired',
      message: 'The verification code has expired. Please request a new code.',
      color: 'amber',
      actions: ['try_again', 'cancel']
    },
    payment_declined: {
      icon: XCircle,
      title: 'Payment Declined',
      message: 'Your payment was declined by the bank. Please try another payment method or contact your bank.',
      color: 'red',
      actions: ['try_again', 'another_card', 'return_home']
    },
    auth_failed: {
      icon: Shield,
      title: 'Authentication Failed',
      message: 'Bank authentication failed. Please try again or use another payment method.',
      color: 'red',
      actions: ['try_again', 'another_card']
    },
    network_error: {
      icon: Wifi,
      title: 'Network Error',
      message: 'Connection error occurred. Please check your internet connection and try again.',
      color: 'amber',
      actions: ['try_again', 'cancel']
    },
    payment_cancelled: {
      icon: XCircle,
      title: 'Payment Cancelled',
      message: 'The payment was cancelled. You can try again or return to the donation page.',
      color: 'gray',
      actions: ['try_again', 'return_home']
    },
    pending: {
      icon: Clock,
      title: 'Payment Pending',
      message: 'Your payment is being processed. Please wait for confirmation.',
      color: 'blue',
      actions: ['cancel']
    },
    generic: {
      icon: AlertCircle,
      title: 'Payment Error',
      message: 'An error occurred during payment processing. Please try again.',
      color: 'red',
      actions: ['try_again', 'cancel']
    }
  };

  const config = errorConfigs[errorType] || errorConfigs.generic;
  const Icon = config.icon;

  const getColorClasses = (color) => {
    switch (color) {
      case 'amber':
        return {
          bg: 'from-[#F59E0B] to-[#D97706]',
          text: 'text-[#F59E0B]',
          border: 'border-[#F59E0B]/30',
          glow: 'shadow-[#F59E0B]/30'
        };
      case 'red':
        return {
          bg: 'from-[#EF4444] to-[#DC2626]',
          text: 'text-[#EF4444]',
          border: 'border-[#EF4444]/30',
          glow: 'shadow-[#EF4444]/30'
        };
      case 'blue':
        return {
          bg: 'from-[#3B82F6] to-[#2563EB]',
          text: 'text-[#3B82F6]',
          border: 'border-[#3B82F6]/30',
          glow: 'shadow-[#3B82F6]/30'
        };
      case 'gray':
        return {
          bg: 'from-[#6B7280] to-[#4B5563]',
          text: 'text-[#6B7280]',
          border: 'border-[#6B7280]/30',
          glow: 'shadow-[#6B7280]/30'
        };
      default:
        return {
          bg: 'from-[#EF4444] to-[#DC2626]',
          text: 'text-[#EF4444]',
          border: 'border-[#EF4444]/30',
          glow: 'shadow-[#EF4444]/30'
        };
    }
  };

  const colors = getColorClasses(config.color);

  const renderAction = (action) => {
    switch (action) {
      case 'try_again':
        return (
          <motion.button
            key={action}
            onClick={onTryAgain}
            className="w-full py-4 bg-gradient-to-r from-[#071629] to-[#10243D] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-[#D6B46A]/30 transition-all duration-300 flex items-center justify-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <RefreshCw className="w-5 h-5" />
            Try Again
          </motion.button>
        );
      case 'another_card':
        return (
          <motion.button
            key={action}
            onClick={onUseAnotherCard}
            className="w-full py-4 bg-white/80 backdrop-blur-sm border-2 border-[#071629]/20 text-[#071629] font-semibold rounded-xl hover:border-[#D6B46A] hover:bg-[#D6B46A]/5 transition-all duration-300 flex items-center justify-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <CreditCard className="w-5 h-5" />
            Use Another Card
          </motion.button>
        );
      case 'return_home':
        return (
          <motion.button
            key={action}
            onClick={onReturnHome}
            className="w-full py-4 text-[#071629]/70 hover:text-[#071629] font-medium transition-colors flex items-center justify-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Home className="w-4 h-4" />
            Return to Donation Page
          </motion.button>
        );
      case 'cancel':
        return (
          <motion.button
            key={action}
            onClick={onCancel}
            className="w-full py-4 text-[#071629]/70 hover:text-[#071629] font-medium transition-colors flex items-center justify-center gap-2"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <ArrowLeft className="w-4 h-4" />
            Cancel Payment
          </motion.button>
        );
      default:
        return null;
    }
  };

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
        {/* Error Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/70 backdrop-blur-2xl rounded-3xl shadow-2xl p-8 md:p-10 border border-white/60 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-white/10 pointer-events-none" />
          {/* Error Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="relative w-24 h-24 mx-auto mb-6"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${colors.bg} rounded-full opacity-20`} />
            <div className={`absolute inset-2 bg-gradient-to-br ${colors.bg} rounded-full flex items-center justify-center`}>
              <Icon className="w-12 h-12 text-white" />
            </div>
            {/* Warning Glow */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? {}
                  : {
                      scale: [1, 1.1, 1],
                      opacity: [0.3, 0.6, 0.3],
                    }
              }
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className={`absolute inset-0 bg-gradient-to-br ${colors.bg} rounded-full blur-xl ${colors.glow}`}
            />
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-2xl font-bold text-[#071629] mb-3"
          >
            {config.title}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="text-[#071629]/70 mb-6 leading-relaxed"
          >
            {config.message}
          </motion.p>

          {/* Donation Details */}
          {donation && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.5 }}
              className="bg-white/50 backdrop-blur-sm rounded-xl p-4 mb-8 border border-white/50 relative z-10"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-[#071629]/70">Requested Amount</p>
                  <p className="text-lg font-bold text-[#071629]">
                    {formatMoney(donation.amount, donation.currency)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-[#071629]/70">Status</p>
                  <p className="font-medium text-[#EF4444]">Not Completed</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="space-y-3 relative z-10"
          >
            {config.actions.map(renderAction)}
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default PaymentError;
