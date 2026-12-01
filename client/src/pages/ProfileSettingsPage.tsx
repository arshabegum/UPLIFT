import React, { useState } from 'react';
import { KeyRound, Save, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';
import { Employee } from '../types';

export function ProfileSettingsPage() {
  const { employee, setEmployee } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(employee?.name || '');
  const [jobTitle, setJobTitle] = useState(employee?.jobTitle || '');
  const [department, setDepartment] = useState(employee?.department || '');
  const [bio, setBio] = useState(employee?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'error');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.patch<{ success: boolean; data: Employee }>('/auth/profile', {
        name: name.trim(),
        jobTitle: jobTitle.trim(),
        department: department.trim(),
        bio: bio.trim(),
      });
      setEmployee(res.data.data);
      showToast('Profile settings updated successfully.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSavingProfile(false);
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

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-uplift-navy">Employee Profile Settings</h2>
        <p className="text-sm text-uplift-muted mt-1">
          Manage your account identity, professional details, and security credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleProfileSave}
          className="lg:col-span-2 bg-white rounded-2xl border border-uplift-border shadow-card p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-uplift-border">
            <UserCheck className="h-5 w-5 text-uplift-teal" />
            <h3 className="text-base font-semibold text-uplift-navy">Personal Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5">Work Email</label>
              <input
                type="email"
                value={employee?.email || ''}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border bg-slate-50 text-uplift-muted text-sm cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5">Job Title</label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-uplift-navy mb-1.5">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-uplift-navy mb-1.5">
              Professional Bio & Focus Areas
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share your current growth goals or engineering focus..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-uplift-navy text-white text-sm font-semibold hover:bg-uplift-navy-light disabled:opacity-60 transition"
            >
              <Save className="h-4 w-4" />
              <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>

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
