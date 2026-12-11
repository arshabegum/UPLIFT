import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Loader2,
  MessageSquarePlus,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import { ChatbotPreference, ChatConversation, ChatMessage } from '../../types';

export function CompanionPage() {
  const { employee } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [preference, setPreference] = useState<ChatbotPreference | null>(null);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [aiConfigured, setAiConfigured] = useState(true);
  const [providerInfo, setProviderInfo] = useState({ provider: '', model: '' });

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  // Personalization modal
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [botNameDraft, setBotNameDraft] = useState('');
  const [toneDraft, setToneDraft] = useState<'balanced' | 'warm' | 'concise'>('balanced');
  const [savingPrefs, setSavingPrefs] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const botName = preference?.botName || 'Nova';

  const loadStatus = useCallback(async () => {
    try {
      const res = await api.get<{
        success: boolean;
        data: {
          preference: ChatbotPreference;
          conversations: ChatConversation[];
          aiConfigured: boolean;
          provider: string;
          model: string;
        };
      }>('/companion/status');

      setPreference(res.data.data.preference);
      setBotNameDraft(res.data.data.preference.botName);
      setToneDraft(res.data.data.preference.tone);
      setConversations(res.data.data.conversations);
      setAiConfigured(res.data.data.aiConfigured);
      setProviderInfo({
        provider: res.data.data.provider,
        model: res.data.data.model,
      });

      if (res.data.data.conversations.length > 0 && !activeConvId) {
        setActiveConvId(res.data.data.conversations[0]._id);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load AI Companion.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [activeConvId, showToast]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const loadMessages = useCallback(
    async (convId: string) => {
      try {
        setSendError('');
        const res = await api.get<{
          success: boolean;
          data: { conversation: ChatConversation; messages: ChatMessage[] };
        }>(`/companion/conversations/${convId}`);
        setMessages(res.data.data.messages);
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Failed to load conversation history.'), 'error');
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
    } else {
      setMessages([]);
    }
  }, [activeConvId, loadMessages]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, sending]);

  const handleNewConversation = async (): Promise<string | null> => {
    try {
      const res = await api.post<{ success: boolean; data: ChatConversation }>(
        '/companion/conversations',
        {}
      );
      const created = res.data.data;
      setConversations((prev) => [created, ...prev]);
      setActiveConvId(created._id);
      setMessages([]);
      setSendError('');
      return created._id;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not start a new conversation.'), 'error');
      return null;
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await api.delete(`/companion/conversations/${id}`);
      const remaining = conversations.filter((c) => c._id !== id);
      setConversations(remaining);
      if (activeConvId === id) {
        setActiveConvId(remaining[0]?._id || null);
      }
      showToast('Conversation deleted.');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete conversation.'), 'error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent, overrideText?: string) => {
    e.preventDefault();
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;

    setSendError('');
    let targetConvId = activeConvId;
    if (!targetConvId) {
      targetConvId = await handleNewConversation();
      if (!targetConvId) return;
    }

    if (!overrideText) setInput('');
    setSending(true);

    try {
      const res = await api.post<{
        success: boolean;
        data: {
          conversation: ChatConversation;
          userMessage: ChatMessage;
          assistantMessage: ChatMessage;
        };
      }>(`/companion/conversations/${targetConvId}/messages`, { content: text });

      setMessages((prev) => [
        ...prev,
        res.data.data.userMessage,
        res.data.data.assistantMessage,
      ]);
      setConversations((prev) =>
        prev.map((c) =>
          c._id === targetConvId ? res.data.data.conversation : c
        )
      );
    } catch (err) {
      const msg = getApiErrorMessage(
        err,
        'Unable to reach the AI service. Please verify your server AI configuration.'
      );
      setSendError(msg);
      if (!overrideText) setInput(text);
    } finally {
      setSending(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botNameDraft.trim()) return;
    setSavingPrefs(true);
    try {
      const res = await api.patch<{ success: boolean; data: ChatbotPreference }>(
        '/companion/preferences',
        {
          botName: botNameDraft.trim(),
          tone: toneDraft,
        }
      );
      setPreference(res.data.data);
      setSettingsOpen(false);
      showToast(`Companion personalized as "${res.data.data.botName}".`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update companion settings.'), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Connecting to your AI Companion..." />;
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
      {/* Top Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-uplift-navy flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-uplift-teal-soft text-uplift-teal flex items-center justify-center">
              <Bot className="h-5 w-5" />
            </span>
            <span>{botName} — Personal &amp; Technical AI Companion</span>
          </h2>
          <p className="text-xs text-uplift-muted mt-1">
            Provider: <span className="font-semibold uppercase">{providerInfo.provider}</span> ({providerInfo.model})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-uplift-border bg-white text-xs font-semibold text-uplift-navy hover:bg-slate-50 transition"
          >
            <Settings2 className="h-4 w-4 text-uplift-teal" />
            <span>Customize {botName}</span>
          </button>
          <button
            type="button"
            onClick={() => handleNewConversation()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-uplift-navy text-white text-xs font-semibold hover:bg-uplift-navy-light transition"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>New Chat</span>
          </button>
        </div>
      </div>

      {!aiConfigured && (
        <div className="shrink-0 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">LLM API Key Not Configured</p>
            <p className="mt-0.5">
              Set <code className="font-mono bg-white px-1 rounded">AI_PROVIDER</code>,{' '}
              <code className="font-mono bg-white px-1 rounded">AI_API_KEY</code>, and{' '}
              <code className="font-mono bg-white px-1 rounded">AI_MODEL</code> in{' '}
              <code className="font-mono bg-white px-1 rounded">server/.env</code> (or root{' '}
              <code className="font-mono bg-white px-1 rounded">.env</code>) to enable real AI responses.
            </p>
          </div>
        </div>
      )}

      {/* Main Chat Container */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-5 overflow-hidden">
        {/* Conversation History Sidebar */}
        <div className="h-36 lg:h-full lg:col-span-3 shrink-0 min-h-0 bg-white rounded-2xl border border-uplift-border shadow-card flex flex-col overflow-hidden">
          <div className="shrink-0 px-4 py-3 border-b border-uplift-border flex items-center justify-between">
            <span className="text-xs font-semibold text-uplift-muted uppercase tracking-wide">
              Conversations
            </span>
            <span className="text-xs font-semibold text-uplift-navy">
              {conversations.length}
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-uplift-border">
            {conversations.length === 0 ? (
              <p className="p-6 text-xs text-center text-uplift-muted">
                Start a conversation with {botName} below.
              </p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv._id}
                  onClick={() => setActiveConvId(conv._id)}
                  className={`cursor-pointer px-4 py-3 flex items-center justify-between gap-2 transition ${
                    activeConvId === conv._id
                      ? 'bg-uplift-teal-soft/60 border-l-4 border-l-uplift-teal'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-uplift-navy truncate">
                      {conv.title}
                    </p>
                    <p className="text-[10px] text-uplift-muted mt-0.5">
                      {new Date(conv.lastMessageAt).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteConversation(conv._id);
                    }}
                    className="p-1 rounded text-uplift-muted hover:text-red-600 hover:bg-red-50 shrink-0"
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Active Chat Thread */}
        <div className="flex-1 min-h-0 lg:h-full lg:col-span-9 bg-white rounded-2xl border border-uplift-border shadow-card flex flex-col overflow-hidden">
          {/* Messages */}
          <div
            ref={messagesContainerRef}
            className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 bg-slate-50/50"
          >
            {messages.length === 0 ? (
              <div className="min-h-full flex flex-col items-center justify-center text-center px-4 py-4">
                <div className="h-14 w-14 rounded-2xl bg-uplift-teal-soft text-uplift-teal flex items-center justify-center mb-4">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h3 className="text-lg font-bold text-uplift-navy">
                  Hi {employee?.name.split(' ')[0]}, I&apos;m {botName}
                </h3>
                <p className="text-sm text-uplift-muted mt-1 max-w-md">
                  Talk to me about your day, work stress, or motivation — or ask technical questions about code, architecture, and learning topics.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl w-full">
                  {[
                    'I feel a bit overwhelmed with sprint deadlines today. Help me reset my focus.',
                    'Explain MongoDB compound indexing best practices with an example.',
                    'How can I structure TypeScript error handling cleanly in Express?',
                    'Give me a 20-minute study plan to practice React performance.',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={(e) => handleSendMessage(e, prompt)}
                      className="text-left p-3 rounded-xl bg-white border border-uplift-border hover:border-uplift-teal/50 text-xs text-uplift-navy transition shadow-xs"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg._id}
                    className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="h-8 w-8 rounded-xl bg-uplift-teal text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-uplift-navy text-white rounded-tr-sm'
                          : 'bg-white border border-uplift-border text-uplift-text rounded-tl-sm shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <span
                          className={`text-[11px] font-semibold ${
                            isUser ? 'text-teal-200' : 'text-uplift-teal'
                          }`}
                        >
                          {isUser ? employee?.name.split(' ')[0] || 'You' : botName}
                        </span>
                        {!isUser && msg.intentType !== 'general' && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-uplift-muted capitalize">
                            {msg.intentType}
                          </span>
                        )}
                      </div>
                      <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                    </div>

                    {isUser && (
                      <div className="h-8 w-8 rounded-xl bg-uplift-blue-soft text-uplift-navy flex items-center justify-center shrink-0 mt-0.5">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-xl bg-uplift-teal text-white flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-white border border-uplift-border rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2 text-xs text-uplift-muted shadow-xs">
                  <Loader2 className="h-4 w-4 animate-spin text-uplift-teal" />
                  <span>{botName} is thinking...</span>
                </div>
              </div>
            )}

            {sendError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{sendError}</span>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => handleSendMessage(e)}
            className="shrink-0 p-4 bg-white border-t border-uplift-border flex items-end gap-3"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder={`Message ${botName} (ask a technical question or share how your day is going)...`}
              className="flex-1 resize-none overflow-y-auto px-4 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-teal/30 max-h-32"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-uplift-teal text-white text-sm font-semibold hover:bg-uplift-teal/90 disabled:opacity-50 transition shrink-0"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>

      {/* Personalization Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-uplift-navy/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl border border-uplift-border shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-uplift-border">
              <h3 className="text-lg font-bold text-uplift-navy">Personalize AI Companion</h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-lg text-uplift-muted hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePreferences} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-uplift-navy mb-1">
                  Companion Name
                </label>
                <input
                  type="text"
                  value={botNameDraft}
                  onChange={(e) => setBotNameDraft(e.target.value)}
                  placeholder="e.g., Nova, Atlas, Sage"
                  maxLength={40}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-teal/30"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-uplift-navy mb-1">
                  Conversation Style
                </label>
                <select
                  value={toneDraft}
                  onChange={(e) =>
                    setToneDraft(e.target.value as 'balanced' | 'warm' | 'concise')
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm bg-white"
                >
                  <option value="balanced">Balanced (Friendly &amp; Practical)</option>
                  <option value="warm">Warm &amp; Supportive</option>
                  <option value="concise">Crisp &amp; Concise</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-uplift-muted hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPrefs}
                  className="px-4 py-2 rounded-xl bg-uplift-navy text-white text-sm font-semibold hover:bg-uplift-navy-light disabled:opacity-60"
                >
                  {savingPrefs ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
