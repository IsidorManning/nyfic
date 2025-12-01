"use client";
import { useState, useRef, useEffect } from 'react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useAIPanel } from '@/lib/AIPanelContext';
import MarkdownRenderer from '@/components/ai/MarkdownRenderer';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import { IconSend2 } from '@tabler/icons-react';
import Loading from '@/components/ai/AILoadingIndicator';
import UpgradeNotice from '../UpgradeNotice';
import AiConsentPopup from '@/components/AiConsentPopup'
import Link from 'next/link';
import CustomTooltip from '../CustomTooltip';
import { fetchWithAuth } from '@/lib/utils/apiUtils';
import { useAuth } from '@/lib/AuthContext';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';

const ChatSidebar = () => {
  const { isOpen, close } = useAIPanel();
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    { role: 'system', content: 'You are a helpful study mentor.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [usage, setUsage] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [presetContext, setPresetContext] = useState(null);
  const [isPreset, setIsPreset] = useState(false);
  const messagesEndRef = useRef(null);
  const [plan, setPlan] = useState('free');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchUsage = async () => {
    try {
      const res = await fetchWithAuth('/api/ai-chat/usage');
      if (res.ok) {
        const data = await res.json();
        setUsage(data);
      }
    } catch (err) {
      console.error('usage fetch error', err);
    }
  };
  // Fetch plan when panel opens
  useEffect(() => {
    let cancelled = false;
    const loadPlan = async () => {
      if (!isOpen || !user) return;
      try {
        const p = await getUserPlan(user.id);
        if (!cancelled) setPlan(p);
      } catch (e) {
        // default stays 'free'
      }
    };
    loadPlan();
    return () => {
      cancelled = true;
    };
  }, [isOpen, user]);

  // Only initialize once per open
  useEffect(() => {
    if (!isOpen) return;
    if (plan !== 'pro') return; // gate init for free users
    // If user or assistant has already spoken, skip init
    if (messages.filter(m => m.role !== 'system').length > 0) return;

    // Skip initial greeting when using a preset insight
    if (isPreset) return;

    const initChat = async () => {
      setLoading(true);
      try {
        const res = await fetchWithAuth('/api/ai-chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ messages: [] }),
        });
        const { summary } = await res.json();
        setMessages(prev => [...prev, { role: 'assistant', content: summary }]);
      } catch (err) {
        console.error('Init chat error:', err);
        setMessages(prev => [...prev, { role: 'assistant', content: 'Error loading initial summary.' }]);
      } finally {
        setLoading(false);
        scrollToBottom();
      }
    };

    initChat();
    fetchUsage();
  }, [isOpen, messages, isPreset, plan]);

  useEffect(() => {
    if (isOpen) fetchUsage();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  useEffect(() => {
    const handler = (e) => {
      const { prompt, context } = e.detail || {};
      setInput(prompt || '');
      setPresetContext(context || null);
      setIsPreset(true);
    };
    window.addEventListener('mentor-prompt', handler);
    return () => window.removeEventListener('mentor-prompt', handler);
  }, []);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      // Only send string-based messages to the server to avoid serializing
      // React components such as <UpgradeNotice /> that are used for UI only.
      const textMessages = messages
        .filter(m => typeof m.content === 'string')
        .map(({ role, content }) => ({ role, content }));
      const payload = {
        messages: [...textMessages, userMsg],
        conversationId,
      };
      if (isPreset) {
        payload.context = presetContext || {};
        payload.insight = true;
      }
      const res = await fetchWithAuth('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (res.status === 403) {
        const data = await res.json().catch(() => ({}));
        const type = data.limit || (data.summary?.toLowerCase().includes('insight') ? 'insight' : 'messages');
        setMessages(prev => {
          const updated = prev.slice(0, -1); // remove last user message to clear context
          const msg =
            type === 'insight'
              ? "You've reached your mentor insight limit for today."
              : `You've reached your mentor chat limit ${periodLabel}.`;
          return [
            ...updated,
            {
              role: 'assistant',
              content: <UpgradeNotice message={msg} />,
            },
          ];
        });
        fetchUsage();
        return;
      }

      if (!res.ok) {
        throw new Error('AI chat request failed');
      }

      const data = await res.json();
      const assistantReply = data.summary;
      if (data.conversationId) {
        setConversationId(data.conversationId);
      }
      setMessages(prev => [...prev, { role: 'assistant', content: assistantReply }]);
      fetchUsage();
    } catch (error) {
      console.error('Send message error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error sending message.' }]);
      fetchUsage();
    } finally {
      setLoading(false);
      setPresetContext(null);
      setIsPreset(false);
      scrollToBottom();
    }
  };

  const periodLabel = usage
    ? usage.messages.days >= 30
      ? 'this month'
      : usage.messages.days >= 7
        ? 'this week'
        : usage.messages.days === 1
          ? 'today'
          : `last ${usage.messages.days}d`
    : '';

  return (
    <SlideInSidebar
      width="w-full sm:w-[80vw] md:w-[70vw] lg:w-[50vw] xl:w-[40vw]"
      isOpen={isOpen}
      onClose={close}
      position="right"
      navbarAware
      title={
        <div className='flex flex-row justify-center items-center'>
          Chat with Curiosity
          {usage && (
            <div className='flex flex-row ml-2 sm:ml-8'>
              <CustomTooltip
                icon
                triggerClassName="items-center"
                content={(
                  <>
                    <span className="ml-2 text-sm text-gray-300">
                      {isFinite(usage.messages.limit) && (
                        <> Regular chats: {usage.messages.message_count}/{usage.messages.limit} {periodLabel} </>
                      )}
                    </span>
                    <span className="ml-2 text-sm text-gray-300">
                      {isFinite(usage.insights.limit) && (
                        <> Mentor Insights: {usage.insights.insight_count}/{usage.insights.limit} today</>
                      )}
                    </span>
                  </>
                )}
              />
              <p className='text-[12px] ml-2'>Usage</p>
            </div>
          )}
          <Link href="/ai/archive" className="ml-4 underline text-sm">
            Archive
          </Link>
        </div>
      }
    >
      {plan !== 'pro' ? (
        <div className="p-6">
          <UpgradeNotice
            mode="block"
            plan={plan}
            title="AI Mentor"
            message="AI mentor chat and insights are Pro features."
            buttonText="Upgrade to Pro"
          />
        </div>
      ) : (
        <AiConsentPopup>
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.filter(m => m.role !== 'system').map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[90%] px-6 py-4 rounded-2xl ${m.role === 'user' ? 'bg-pink text-white' : 'bg-gray-200 text-black'
                    }`}
                  >
                    {typeof m.content === 'string' ? (
                      <MarkdownRenderer source={m.content} />
                    ) : (
                      m.content
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start text-white">
                  <div className="max-w-[70%]">
                    {messages.filter(m => m.role !== 'system').length === 0 ? (
                      <Loading text="Analyzing your study data" />
                    ) : (
                      <Loading text="Thinking" />
                    )}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 flex-shrink-0">
              <div className="flex border-2 border-[#CEABB1] rounded-xl px-4">
                <TextField
                  label="message"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  multiline
                  minRows={1}
                  maxRows={5}
                  fullWidth
                  disabled={loading}
                  onKeyDown={(e) => {
                    // If user pressed Enter without Shift, send
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'transparent' },
                      '&:hover fieldset': { borderColor: 'transparent' },
                      '&.Mui-focused fieldset': { borderColor: 'transparent' },
                    },
                    '& .MuiInputLabel-root': {
                      color: 'white',
                      '&.Mui-focused': {
                        color: 'transparent',
                      },
                      '&.MuiFormLabel-filled': {
                        color: 'transparent',
                      },
                    },
                    '& .MuiInputBase-input': { color: 'white' },
                    '& .MuiInputLabel-shrink': {
                      bgcolor: 'transparent',
                    },
                  }}
                />
                <Button
                  variant="contained"
                  endIcon={<IconSend2 />}
                  onClick={sendMessage}
                  disabled={loading}
                  sx={{
                    marginLeft: 2,
                    color: 'white',
                    borderRadius: '8px',
                    '&:hover': {
                      color: '#CEABB1',
                    },
                  }}
                >
                  {loading ? '...' : 'Send'}
                </Button>
              </div>
            </div>
          </div>
        </AiConsentPopup>
      )}
    </SlideInSidebar>
  );
};

export default ChatSidebar;
