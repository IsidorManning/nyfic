"use client";
import React, { useState, useEffect } from "react";
import { useAuth } from "@/lib/AuthContext";
import {
  fetchWeeklyStudyTime,
  fetchWeeklyData,
  fetchFocusData,
  fetchStreakData,
  fetchTopicData,
  fetchTopicDistributionData,
  fetchGoalsData,
} from "@/lib/utils/analyticsUtils";
import StudyTrends from "@/components/analytics/StudyTrends";
import WeeklyPatterns from "@/components/analytics/WeeklyPatterns";
import FocusMetrics from "@/components/analytics/FocusMetrics";
import StreakAnalytics from "@/components/analytics/StreakAnalytics";
import TopicDistribution from "@/components/analytics/TopicDistribution";
import GoalAnalytics from "@/components/analytics/GoalAnalytics";

export default function SmartReportPage() {
  const { user } = useAuth();
  const [trendData, setTrendData] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [focusData, setFocusData] = useState([]);
  const [streakData, setStreakData] = useState(null);
  const [topicData, setTopicData] = useState([]);
  const [topicDist, setTopicDist] = useState([]);
  const [goalsData, setGoalsData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const uid = user.id;
        const trends = await fetchWeeklyStudyTime(uid);
        setTrendData(trends);
        const weekly = await fetchWeeklyData(uid);
        setWeeklyData(weekly);
        const focus = await fetchFocusData(uid);
        setFocusData(focus);
        const streak = await fetchStreakData(uid);
        setStreakData(streak);
        const topics = await fetchTopicData(uid);
        setTopicData(topics);
        const dist = await fetchTopicDistributionData(uid, topics);
        setTopicDist(dist);
        const goals = await fetchGoalsData(uid);
        setGoalsData(goals);
      } catch (err) {
        console.error("Error loading smart report:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="p-2 sm:p-8 pt-24">
        <div className="text-white">Loading report...</div>
      </div>
    );
  }

  const totalHours = trendData.reduce((s, d) => s + d.hours, 0).toFixed(1);
  const avgFocus = focusData.length
    ? ((focusData.reduce((s, d) => s + d.avgFocusRatio, 0) / focusData.length) * 100).toFixed(0)
    : 0;
  const topicsCount = topicDist.length;

  return (
    <div className="p-2 sm:p-8 pt-24 min-h-screen bg-black">
      <div className="max-w-7xl mx-auto space-y-8">
        <h1 className="text-4xl font-bold text-white">Weekly Smart Report</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-black-2 p-4 rounded-lg">
            <h4 className="text-white text-sm mb-1">Hours Studied</h4>
            <p className="text-2xl font-bold text-white">{totalHours}</p>
          </div>
          <div className="bg-black-2 p-4 rounded-lg">
            <h4 className="text-white text-sm mb-1">Avg. Focus</h4>
            <p className="text-2xl font-bold text-white">{avgFocus}%</p>
          </div>
          <div className="bg-black-2 p-4 rounded-lg">
            <h4 className="text-white text-sm mb-1">Current Streak</h4>
            <p className="text-2xl font-bold text-white">{streakData?.currentStreak || 0}</p>
          </div>
          <div className="bg-black-2 p-4 rounded-lg">
            <h4 className="text-white text-sm mb-1">Topics Studied</h4>
            <p className="text-2xl font-bold text-white">{topicsCount}</p>
          </div>
        </div>
        <StudyTrends data={trendData} currentMonth={new Date()} onMonthChange={() => {}} />
        <WeeklyPatterns data={weeklyData} />
        <FocusMetrics data={focusData} />
        <TopicDistribution data={topicDist} />
      </div>
    </div>
  );
}