"use client";
import { useState, useRef, useEffect } from 'react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useAIPanel } from '@/lib/AIPanelContext';
import { supabase } from '@/lib/supabaseClient';
import MarkdownRenderer from '@/components/ai/MarkdownRenderer';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import SendIcon from '@mui/icons-material/Send';

const ChatSidebar = () => {
  const { isOpen, close } = useAIPanel();
  const [messages, setMessages] = useState([
    { role: 'system', content: 'You are a helpful study mentor.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Only initialize once per open
  useEffect(() => {
    if (!isOpen) return;
    // If user or assistant has already spoken, skip init
    if (messages.filter(m => m.role !== 'system').length > 0) return;

    const initChat = async () => {
      setLoading(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;

        const res = await fetch('/api/ai-chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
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
  }, [isOpen, messages]);

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messages: [...messages, userMsg] }),
      });

      if (!res.ok) {
        throw new Error('AI chat request failed');
      }

      // Handle JSON response
      const data = await res.json();
      const assistantReply = data.summary;
      setMessages(prev => [...prev, { role: 'assistant', content: assistantReply }]);
    } catch (error) {
      console.error('Send message error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error sending message.' }]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  return (
    <SlideInSidebar width="w-full sm:w-[80vw] md:w-[70vw] lg:w-[50vw] xl:w-[40vw]" isOpen={isOpen} onClose={close} title="324curi">
      <div className="flex flex-col h-full">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.filter(m => m.role !== 'system').map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[70%] px-4 py-2 rounded-2xl ${m.role === 'user' ? 'bg-pink text-white' : 'bg-gray-200 text-black'
                }`}
              >
                <MarkdownRenderer source={m.content} />
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 border-t border-gray-300">
          <div className="flex">
            <TextField
              label="message"
              value={input}
              onChange={e => setInput(e.target.value)}
              multiline
              rows={1}
              fullWidth
              disabled={loading}
              variant="outlined"
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': { borderColor: '#CEABB1' },
                  '&:hover fieldset': { borderColor: '#CEABB1' },
                  '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
                  bgcolor: 'black',
                },
                '& .MuiInputLabel-root': {
                  color: 'white',
                  '&.Mui-focused': {
                    color: '#CEABB1',
                  },
                  '&.MuiFormLabel-filled': {
                    color: 'white',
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
              endIcon={<SendIcon />}
              onClick={sendMessage}
              disabled={loading}
              sx={{
                marginLeft: 2,
                color: 'white',
                borderRadius: '8px',
                '&:hover': {
                  backgroundColor: '#CEABB1',
                },
              }}
            >
              {loading ? '...' : 'Send'}
            </Button>
          </div>
        </div>
      </div>
    </SlideInSidebar>
  );
};

export default ChatSidebar;
