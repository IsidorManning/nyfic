"use client";
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import { IconSend } from '@tabler/icons-react';
import {
  CustomBox,
  CustomButton,
  CustomContainer,
  CustomStack,
  CustomTextField,
  CustomTypography,
} from '@/components/ui';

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
        throw new Error(data.error || 'Failed to send feedback. Contact me at isidor@nyfic.app');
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
      <CustomBox sx={{ minHeight: '100vh', py: { xs: 6, md: 10 } }}>
        <CustomContainer maxWidth="sm">
          <CustomBox
            bordered
            elevated
            sx={{
              p: { xs: 3, md: 4 },
              borderRadius: 3,
              backgroundColor: 'rgba(0,0,0,0.65)',
            }}
          >
            <CustomStack spacing={3} component="form" onSubmit={handleSubmit}>
              <CustomStack spacing={1}>
                <CustomTypography variant="h4" sx={{ fontWeight: 600, color: '#F2BDC6' }}>
                  Send Feedback
                </CustomTypography>
                <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
                  I&apos;d love to hear your thoughts, suggestions, or report any issues you&apos;ve encountered.
                </CustomTypography>
              </CustomStack>

              <CustomStack spacing={2.5}>
                <CustomTextField
                  name="name"
                  label="Name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Your name"
                />
                <CustomTextField
                  type="email"
                  name="email"
                  label="Email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="your.email@example.com"
                />
                <CustomTextField
                  name="message"
                  label="Message"
                  value={formData.message}
                  onChange={handleChange}
                  multiline
                  minRows={4}
                  required
                  placeholder="Tell us what's on your mind..."
                />
              </CustomStack>

              {status.error ? (
                <CustomBox
                  sx={{
                    borderRadius: 2,
                    border: '1px solid rgba(248,113,113,0.4)',
                    backgroundColor: 'rgba(248,113,113,0.08)',
                    color: '#FCA5A5',
                    px: 2.5,
                    py: 1.5,
                    fontSize: 14,
                  }}
                >
                  {status.error}
                </CustomBox>
              ) : null}

              {status.success ? (
                <CustomBox
                  sx={{
                    borderRadius: 2,
                    border: '1px solid rgba(52,211,153,0.4)',
                    backgroundColor: 'rgba(16,185,129,0.08)',
                    color: '#6EE7B7',
                    px: 2.5,
                    py: 1.5,
                    fontSize: 14,
                  }}
                >
                  Thank you for your feedback!
                </CustomBox>
              ) : null}

              <CustomButton
                type="submit"
                disabled={status.loading}
                startIcon={<IconSend size={16} />}
                sx={{
                  alignSelf: { xs: 'stretch', sm: 'flex-start' },
                  px: 3,
                  py: 1.5,
                  minHeight: 44,
                  borderColor: '#CEABB1',
                  backgroundColor: '#CEABB1',
                  color: '#1F1B1C',
                  '&:hover': { backgroundColor: '#E0C3C9', borderColor: '#E0C3C9' },
                  opacity: status.loading ? 0.7 : 1,
                }}
              >
                {status.loading ? 'Sending...' : 'Send Feedback'}
              </CustomButton>
            </CustomStack>
          </CustomBox>
        </CustomContainer>
      </CustomBox>
    </ProtectedRoute>
  );
}
