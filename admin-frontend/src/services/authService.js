import { get, post, put } from './api';

export const authService = {
  login: (email, password) => post('/auth/login', { email, password }),
  loginVerifyOtp: (challengeToken, otp) => post('/admin/login/verify-otp', { challenge_token: challengeToken, otp }),
  loginResendOtp: (challengeToken) => post('/admin/login/resend-otp', { challenge_token: challengeToken }),
  logout: () => post('/auth/logout'),
  profile: () => get('/auth/profile'),
  updateProfile: (data) => put('/auth/profile', data),
  changePassword: (data) => put('/auth/profile', data, { action: 'password' }),
  // Email-based reset (legacy, not used in new 2FA flow)
  forgotPassword: (email) => post('/auth/forgot-password', { email }),
  resetPassword: (data) => post('/auth/reset-password', data),
  // SMS OTP password reset flow
  requestPasswordResetByMobile: (mobile) => post('/admin/forgot-password', { mobile }),
  sendResetOtp: (challengeToken) => post('/admin/forgot-password/resend-otp', { challenge_token: challengeToken }),
  verifyResetOtp: (challengeToken, otp) => post('/admin/forgot-password/verify-otp', { challenge_token: challengeToken, otp }),
  resetPasswordOtp: (data) => post('/admin/reset-password', data),
};
