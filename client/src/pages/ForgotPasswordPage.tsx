import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialEmail = searchParams.get('email') || '';
  const initialToken = searchParams.get('token') || '';

  const [step, setStep] = useState<'request' | 'reset'>(initialToken ? 'reset' : 'request');
  const [email, setEmail] = useState(initialEmail);
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devTokenNotice, setDevTokenNotice] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setDevTokenNotice('');

    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{
        success: boolean;
        message: string;
        data?: { devResetToken?: string; smtpConfigured?: boolean };
      }>('/auth/forgot-password', { email: email.trim() });

      setInfoMessage(res.data.message);
      if (res.data.data?.devResetToken) {
        setDevTokenNotice(res.data.data.devResetToken);
        setToken(res.data.data.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not process password reset request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!token.trim()) {
      setError('Please enter the verification token.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError('New password must be at least 8 characters and include letters and numbers.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ success: boolean; message: string }>('/auth/reset-password', {
        email: email.trim(),
        token: token.trim(),
        newPassword,
      });
      showToast(res.data.message || 'Password updated! Please log in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to reset password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-uplift-bg p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-uplift-border shadow-card p-8">
        <BrandLogo />

        <div className="mt-6">
          <h1 className="text-2xl font-bold text-uplift-navy">
            {step === 'request' ? 'Recover your password' : 'Set a new password'}
          </h1>
          <p className="text-sm text-uplift-muted mt-1">
            {step === 'request'
              ? 'Enter your registered employee email to generate a secure 15-minute reset token.'
              : 'Verify your reset token and choose a new password.'}
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {infoMessage && (
          <div className="mt-4 rounded-xl bg-uplift-blue-soft border border-blue-200 px-4 py-3 text-sm text-uplift-navy">
            {infoMessage}
          </div>
        )}

        {devTokenNotice && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
            <p className="font-semibold">Local Development Reset Token (SMTP not configured):</p>
            <code className="block mt-1 font-mono text-xs break-all bg-white px-2 py-1 rounded border border-amber-200">
              {devTokenNotice}
            </code>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestToken} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="fp-email">
                Work Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="fp-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-uplift-navy text-white text-sm font-semibold hover:bg-uplift-navy-light disabled:opacity-60 transition"
            >
              {submitting ? 'Generating reset token...' : 'Send Reset Token'}
            </button>

            <button
              type="button"
              onClick={() => setStep('reset')}
              className="w-full text-xs font-medium text-uplift-teal hover:underline"
            >
              Already have a reset token? Enter it here
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="rp-email">
                Work Email
              </label>
              <input
                id="rp-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="rp-token">
                Reset Token
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="rp-token"
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste your 32-character reset token"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm font-mono focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="rp-pass">
                New Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="rp-pass"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, letters & numbers"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="rp-confirm">
                Confirm New Password
              </label>
              <div className="relative">
                <ShieldCheck className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="rp-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-uplift-teal text-white text-sm font-semibold hover:bg-uplift-teal/90 disabled:opacity-60 transition"
            >
              {submitting ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-uplift-border flex items-center justify-between text-sm">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-medium text-uplift-muted hover:text-uplift-navy"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Sign In</span>
          </Link>
          {step === 'reset' && (
            <button
              type="button"
              onClick={() => setStep('request')}
              className="text-xs font-medium text-uplift-teal hover:underline"
            >
              Request new token
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
