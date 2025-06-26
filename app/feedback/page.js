"use client";
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import { IconSend } from '@tabler/icons-react';

export default function Feedback() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [status, setStatus] = useState({
    loading: false,
    success: false,
    error: null,
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      setFormData(prev => ({ ...prev, email: user.email || '' }));
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, success: false, error: null });

    try {
      const response = await fetch('/api/send-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send feedback. Conact me at isidormanning@gmail.com');
      }

      setStatus({ loading: false, success: true, error: null });
      setFormData({ name: '', email: '', message: '' });
    } catch (error) {
      console.error('Error sending feedback:', error);
      setStatus({ loading: false, success: false, error: error.message });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-black text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-black backdrop-blur-sm shadow-xl sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-2xl font-bold text-pink mb-2">
                Send Feedback
              </h3>
              <div className="mt-2 max-w-xl text-sm text-gray-400">
                <p>
                  I&apos;d love to hear your thoughts, suggestions, or report any issues you&apos;ve encountered.
                </p>
              </div>
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-300">
                    Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    id="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="mt-1 block w-full bg-black/50 border border-pink rounded-md shadow-sm py-2 px-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pink focus:border-pink sm:text-sm"
                    placeholder="Your name"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-300">
                    Email
                  </label>
                  <input
                    type="email"
                    name="email"
                    id="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="mt-1 block w-full bg-black/50 border border-pink rounded-md shadow-sm py-2 px-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pink focus:border-pink sm:text-sm"
                    placeholder="your.email@example.com"
                  />
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-gray-300">
                    Message
                  </label>
                  <textarea
                    name="message"
                    id="message"
                    rows={4}
                    required
                    value={formData.message}
                    onChange={handleChange}
                    className="mt-1 block w-full bg-black/50 border border-pink rounded-md shadow-sm py-2 px-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pink focus:border-pink sm:text-sm"
                    placeholder="Tell us what's on your mind..."
                  />
                </div>

                {status.error && (
                  <div className="text-red-400 text-sm bg-red-900/20 border border-red-800 rounded-md p-3">
                    {status.error}
                  </div>
                )}

                {status.success && (
                  <div className="text-green-400 text-sm bg-green-900/20 border border-green-800 rounded-md p-3">
                    Thank you for your feedback!
                  </div>
                )}

                <div>
                  <button
                    type="submit"
                    disabled={status.loading}
                    className={`inline-flex hover:cursor-pointer items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-pink hover:bg-pink/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink focus:ring-offset-gray-900 ${
                      status.loading ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <IconSend className="w-4 h-4 mr-2" />
                    {status.loading ? 'Sending...' : 'Send Feedback'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
} 