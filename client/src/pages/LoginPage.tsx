import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookHeart, Bot, Eye, EyeOff, Lock, Mail, TrendingUp } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast('Welcome back to UPLIFT!');
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-uplift-bg">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-uplift-navy text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <BrandLogo dark />
          <div className="mt-16 max-w-md">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-uplift-teal/20 text-teal-200 border border-teal-400/20">
              Employee Growth & Personal Companion
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight leading-tight">
              Elevate your daily work, continuous learning, and personal clarity.
            </h1>
            <p className="mt-4 text-slate-300 text-sm leading-relaxed">
              One focused workspace to track skills and streaks, organize daily tasks, preserve meaningful milestones, and collaborate with your personalized AI companion.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-4">
          <div className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-4">
            <TrendingUp className="h-5 w-5 text-uplift-teal-light shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Credits, Streaks & Skills</p>
              <p className="text-xs text-slate-300 mt-0.5">
                Turn daily learning into measurable progress and unlocked achievements.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-4">
            <BookHeart className="h-5 w-5 text-uplift-blue shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Private Memory Diary & Tech Notes</p>
              <p className="text-xs text-slate-300 mt-0.5">
                Keep personal milestones separate from your engineering reference notebook.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-xl p-4">
            <Bot className="h-5 w-5 text-teal-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">Personalized AI Companion</p>
              <p className="text-xs text-slate-300 mt-0.5">
                Switch seamlessly between supportive conversation and technical problem solving.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sign In Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-uplift-border shadow-card p-8">
          <div className="lg:hidden mb-6">
            <BrandLogo />
          </div>

          <h2 className="text-2xl font-bold text-uplift-navy">Sign in to your account</h2>
          <p className="text-sm text-uplift-muted mt-1">
            Access your personal UPLIFT workspace
          </p>

          {error && (
            <div className="mt-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="login-email">
                Work Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue transition"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-uplift-navy" htmlFor="login-password">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-uplift-teal hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-uplift-muted hover:text-uplift-navy"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-uplift-navy text-white text-sm font-semibold hover:bg-uplift-navy-light disabled:opacity-60 transition shadow-sm"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-uplift-muted">
            New to UPLIFT?{' '}
            <Link to="/register" className="font-semibold text-uplift-teal hover:underline">
              Create employee account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
