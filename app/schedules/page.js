"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { IconPlus, IconClock, IconBook, IconTarget, IconHistory, IconChartBar } from '@tabler/icons-react';
import SlideInSidebar from '@/components/SlideInSidebar';
import ScheduleItem from '@/components/schedules/ScheduleItem';
import ScheduleSidebar from '@/components/schedules/ScheduleSidebar';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from "@mui/material"
import CustomTooltip from '@/components/CustomTooltip';

const QuickTemplate = ({ title, duration, icon: Icon, onClick }) => (
  <Button
    onClick={onClick}
    className="flex items-center gap-3 p-4 bg-black-2 rounded-lg hover:bg-black-3 transition-all duration-200"
  >
    <div className="p-2 bg-pink/10 rounded-lg">
      <Icon size={24} className="text-pink" />
    </div>
    <div className="text-left">
      <h3 className="text-white font-medium">{title}</h3>
      <p className="text-white/60 text-sm">{duration} minutes</p>
    </div>
  </Button>
);

const RecentSession = ({ session, onClick }) => (
  <Button
    onClick={onClick}
    className="flex items-center gap-3 p-4 bg-black-2 rounded-lg hover:bg-black-3 transition-all duration-200"
  >
    <div className="p-2 bg-pink/10 rounded-lg">
      <IconBook size={24} className="text-pink" />
    </div>
    <div className="text-left flex-1">
      <h3 className="text-white font-medium">{session.topic_name}</h3>
      <p className="text-white/60 text-sm">
        {new Date(session.created_at).toLocaleDateString()} • {Math.floor(session.duration / 60)} minutes
      </p>
    </div>
  </Button>
);

const TopicCard = ({ topic, onClick }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-3 p-4 bg-black-2 rounded-lg hover:bg-black-3 transition-all duration-200"
  >
    <div className="p-2 bg-pink/10 rounded-lg">
      <IconBook size={24} className="text-pink" />
    </div>
    <div className="text-left flex-1">
      <h3 className="text-white font-medium">{topic.name}</h3>
      <p className="text-white/60 text-sm">{topic.field}</p>
    </div>
    <div className="text-pink text-sm">
      {Math.floor(topic.total_study_time / 60)}h
    </div>
  </button>
);

export default function SchedulesPage() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [allTopics, setAllTopics] = useState([]);
  const router = useRouter();
  const [recentSessions, setRecentSessions] = useState([]);
  const [topics, setTopics] = useState([]);

  useEffect(() => {
    if (user) {
      fetchSchedules();
      fetchAllTopics();
      fetchRecentSessions();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchAllTopics = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('topics')
        .select('id, name')
        .eq('user_id', user.id);

      if (error) throw error;
      setAllTopics(data || []);
    } catch (error) {
      console.error('Error fetching topics:', error);
    }
  };

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      // Assuming we have a 'study_schedules' table as planned
      const { data, error } = await supabase
        .from('study_schedules')
        .select('*') // Changed back to select all from schedules
        .eq('user_id', user.id)
        .order('start_time', { ascending: true });

      if (error) throw error;
      setSchedules(data || []);
    } catch (error) {
      console.error('Error fetching schedules:', error);
      setSchedules([]); // Clear schedules on error
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setRecentSessions(data.map(session => ({
        ...session,
        topic_name: session.topics?.name || 'No Topic'
      })));
    } catch (error) {
      console.error('Error fetching recent sessions:', error);
    }
  };

  const handleSaveSchedule = async (scheduleData) => {
    try {
      // Add user_id and potentially other default values
      const scheduleToSave = {
        ...scheduleData,
        user_id: user.id,
        // Convert day names to numbers (0 for Sunday, 1 for Monday, etc.)
        day_of_week: scheduleData.day_of_week.map(day => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(day)),
      };

      if (editingSchedule) {
        // Update existing schedule
        const { error } = await supabase
          .from('study_schedules')
          .update(scheduleToSave)
          .eq('id', editingSchedule.id)
          .eq('user_id', user.id);

        if (error) throw error;
        setEditingSchedule(null); // Clear editing state
      } else {
        // Insert new schedule
        const { error } = await supabase
          .from('study_schedules')
          .insert([scheduleToSave]);

        if (error) throw error;
      }

      setIsSidebarOpen(false);
      fetchSchedules(); // Refresh the list after saving/updating
    } catch (error) {
      console.error('Error saving schedule:', error);
      // Optionally show an error message to the user
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    try {
      const { error } = await supabase
        .from('study_schedules')
        .delete()
        .eq('id', scheduleId)
        .eq('user_id', user.id); // Ensure users can only delete their own schedules

      if (error) throw error;
      fetchSchedules(); // Refresh the list after deleting
    } catch (error) {
      console.error('Error deleting schedule:', error);
      // Optionally show an error message to the user
    }
  };

  // Function to handle editing a schedule - opens the sidebar and sets the editingSchedule state
  const handleEditSchedule = (schedule) => {
    setEditingSchedule(schedule);
    setIsSidebarOpen(true);
  };

  // Function to handle starting a session from a schedule
  const handleStartSession = (schedule) => {
    console.log('Starting session for schedule:', schedule);
    // Navigate to the timer/sessions page with topicId and duration
    router.push(`/sessions?topicId=${schedule.topic_id}&duration=${schedule.duration}`);
  };

  const startSession = (duration, topicId = null) => {
    const params = new URLSearchParams();
    if (duration) params.set('duration', duration);
    if (topicId) params.set('topicId', topicId);
    router.push(`/sessions?${params.toString()}`);
  };

  const quickTemplates = [
    { title: 'Quick Focus', duration: 25, icon: IconClock },
    { title: 'Deep Work', duration: 120, icon: IconTarget },
    { title: 'Review Session', duration: 45, icon: IconBook },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white">Loading Schedules...</div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-black p-10 xl:p-40 relative">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Study Schedules</h1>
          <p className="text-white/60">
            Plan your study sessions and stay organized
          </p>
        </div>
        <div className="flex items-center gap-4">
          {/* Button to open the sidebar */}
          <CustomTooltip title="Add new schedule" placement="left">
            <Button
              onClick={() => setIsSidebarOpen(true)}
              sx={{
                minWidth: 'auto',
                p: 1,
                borderRadius: '8px',
                backgroundColor: 'transparent',
                '&:hover': {
                  backgroundColor: '#CEABB1',
                  '& .MuiSvgIcon-root': {
                    color: 'white',
                  },
                },
                transition: 'all 0.2s ease-in-out',
              }}
            >
              <IconPlus size={24} className="text-white" />
            </Button>
          </CustomTooltip>
        </div>
      </div>

      {/* New prominent link to Learning Path */}
      <Link href="/analytics/#learning-path" passHref className="mt-4 mb-8 flex items-center justify-center gap-2 text-white hover:text-pink transition-colors group">
        <IconChartBar size={24} className="text-white group-hover:text-pink transition-colors" />
        <span className="text-lg font-semibold">Visualize Your Learning Path</span>
      </Link>

      <div className="space-y-4">
        {/* Placeholder for displaying schedules */}
        {schedules.length === 0 ? (
          <div className="text-white/60 text-center py-10">
            No schedules added yet. Click the &quot;+&quot; button to add one.
          </div>
        ) : (
          // Map over schedules and display them (we'll add this part later)
          <div className="space-y-4">
            {schedules.map(schedule => (
              <ScheduleItem
                key={schedule.id}
                schedule={schedule}
                topics={allTopics} // Pass all topics down
                onUpdate={handleEditSchedule}
                onDelete={handleDeleteSchedule}
                onStartSession={handleStartSession} // Pass the handleStartSession function
              />
            ))}
          </div>
        )}
      </div>

      {/* ScheduleSidebar component (will be added next) */}
      <ScheduleSidebar
        isOpen={isSidebarOpen}
        onClose={() => { setIsSidebarOpen(false); setEditingSchedule(null); }} // Clear editing state on close
        onSave={handleSaveSchedule}
        editingSchedule={editingSchedule}
        allTopics={allTopics} // Pass all topics down
      />

      <div className="max-w-4xl mx-auto space-y-8 mt-8">
        <div>
          <h1 className="text-2xl font-bold text-white mb-4">Recent Sessions</h1>
          <div className="space-y-4">
            {recentSessions.map((session) => (
              <RecentSession
                key={session.id}
                session={session}
                onClick={() => startSession(session.duration, session.topic_id)}
              />
            ))}
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white mb-4">Your Topics</h1>
          <div className="space-y-4">
            {topics.map((topic) => (
              <TopicCard
                key={topic.id}
                topic={topic}
                onClick={() => startSession(25, topic.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
} 