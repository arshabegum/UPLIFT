import React, { useEffect, useRef, useState } from 'react';
import { Camera, KeyRound, Mail, Trash2, User, UserCheck } from 'lucide-react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import { Employee } from '../types';

export function ProfileSettingsPage() {
  const { employee, setEmployee, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Always fetch the latest authenticated employee record from MongoDB on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await refreshProfile();
      } finally {
        if (active) setLoadingProfile(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const derivedNameParts = (employee?.name || '').trim().split(/\s+/).filter(Boolean);
  const firstName = employee?.firstName || derivedNameParts[0] || '';
  const lastName = employee?.lastName || derivedNameParts.slice(1).join(' ') || '';
  const initials =
    `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() ||
    employee?.name?.[0]?.toUpperCase() ||
    'U';

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    setUploadingAvatar(true);
    try {
      const res = await api.post<{ success: boolean; data: Employee }>('/auth/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setEmployee(res.data.data);
      showToast('Profile picture updated successfully.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to upload profile picture.'), 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setRemovingAvatar(true);
    try {
      const res = await api.delete<{ success: boolean; data: Employee }>('/auth/avatar');
      setEmployee(res.data.data);
      showToast('Profile picture removed.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to remove profile picture.'), 'error');
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      showToast('Password must be 8+ characters with letters and numbers.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await api.patch('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated successfully.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update password.'), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loadingProfile && !employee) {
    return <LoadingSpinner label="Loading your profile..." />;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-uplift-navy">Employee Profile Settings</h2>
        <p className="text-sm text-uplift-muted mt-1">
          View your account details, manage your profile picture, and update your security credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Profile Picture + Read-Only Personal Information */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-uplift-border shadow-card p-6 space-y-6">
          {/* Profile Picture Upload / Change / Remove */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-uplift-border">
            <div className="flex items-center gap-4">
              {employee?.avatarUrl ? (
                <img
                  src={employee.avatarUrl}
                  alt={employee.name}
                  className="h-16 w-16 rounded-full object-cover border-2 border-uplift-teal/40 shrink-0"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-uplift-navy text-white text-lg font-bold flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div>
                <h3 className="text-base font-semibold text-uplift-navy">Profile Picture</h3>
                <p className="text-xs text-uplift-muted mt-0.5">
                  JPEG, PNG, WebP, or GIF up to 5 MB
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleAvatarSelected}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-uplift-navy text-white text-xs font-semibold hover:bg-uplift-navy-light disabled:opacity-60 transition"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>
                  {uploadingAvatar
                    ? 'Uploading...'
                    : employee?.avatarUrl
                    ? 'Change Photo'
                    : 'Upload Photo'}
                </span>
              </button>

              {employee?.avatarUrl && (
                <button
                  type="button"
                  disabled={removingAvatar}
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-60 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{removingAvatar ? 'Removing...' : 'Remove'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Read-Only Personal Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-uplift-teal" />
              <h3 className="text-base font-semibold text-uplift-navy">Personal Information</h3>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50/80 border border-uplift-border/80 px-4 py-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-uplift-muted uppercase tracking-wide">
                  <User className="h-3.5 w-3.5 text-uplift-teal" />
                  <span>First Name</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-uplift-navy break-words">
                  {firstName}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50/80 border border-uplift-border/80 px-4 py-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-uplift-muted uppercase tracking-wide">
                  <User className="h-3.5 w-3.5 text-uplift-teal" />
                  <span>Last Name</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-uplift-navy break-words">
                  {lastName}
                </dd>
              </div>

              <div className="sm:col-span-2 rounded-xl bg-slate-50/80 border border-uplift-border/80 px-4 py-3.5">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-uplift-muted uppercase tracking-wide">
                  <Mail className="h-3.5 w-3.5 text-uplift-blue" />
                  <span>Email</span>
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-uplift-navy break-all">
                  {employee?.email}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Security / Change Password */}
        <form
          onSubmit={handlePasswordChange}
          className="bg-white rounded-2xl border border-uplift-border shadow-card p-6 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-uplift-border">
            <KeyRound className="h-5 w-5 text-uplift-blue" />
            <h3 className="text-base font-semibold text-uplift-navy">Change Password</h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-uplift-navy mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-uplift-navy mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="8+ chars, letters & numbers"
              className="w-full px-3 py-2 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-uplift-navy mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30"
              required
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full py-2.5 px-4 rounded-xl bg-uplift-teal text-white text-sm font-semibold hover:bg-uplift-teal/90 disabled:opacity-60 transition"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
