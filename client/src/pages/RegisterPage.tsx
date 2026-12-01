import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Briefcase, Building2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        jobTitle: jobTitle.trim() || undefined,
        department: department.trim() || undefined,
      });
      showToast('Account created! Welcome to UPLIFT.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-uplift-bg p-6">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-uplift-border shadow-card p-8 sm:p-10">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo />
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-uplift-blue-soft text-uplift-navy">
            Employee Account
          </span>
        </div>

        <h1 className="text-2xl font-bold text-uplift-navy">Create your UPLIFT account</h1>
        <p className="text-sm text-uplift-muted mt-1">
          Your personal space for growth tracking, notes, diary, and AI guidance.
        </p>

        {error && (
          <div className="mt-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="reg-name">
                Full Name *
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="reg-email">
                Work Email *
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan@company.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="reg-title">
                Job Title
              </label>
              <div className="relative">
                <Briefcase className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-title"
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Software Engineer"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="reg-dept">
                Department
              </label>
              <div className="relative">
                <Building2 className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Product Engineering"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="reg-pass">
                Password *
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, letters & numbers"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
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

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5" htmlFor="reg-confirm">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-uplift-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-uplift-teal text-white text-sm font-semibold hover:bg-uplift-teal/90 disabled:opacity-60 transition shadow-sm"
          >
            <span>{submitting ? 'Creating account...' : 'Create Employee Account'}</span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-uplift-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-uplift-navy hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
