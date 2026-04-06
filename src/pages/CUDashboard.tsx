import React, { useState, useEffect } from 'react';
import Layout from '../components/layout/Layout';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Consultant, Feedback, Country } from '../types';
import { Search, Star, Calendar, MessageSquare, User, ArrowRight, CheckCircle2, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import FeedbackFormModal from '../components/dashboard/FeedbackFormModal.tsx';

const CUDashboard: React.FC = () => {
  const { user } = useAuth();

  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedConsultant, setSelectedConsultant] = useState<Consultant | null>(null);
  const [feedbackHistory, setFeedbackHistory] = useState<Feedback[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  // ⭐ NEW
  const [ratingFilter, setRatingFilter] = useState<number | 'ALL'>('ALL');
  const [ratingsMap, setRatingsMap] = useState<Record<number, number>>({});

  // ✅ FETCH TEAM
  useEffect(() => {
    const fetchTeam = async () => {
      setLoading(true);
      try {
        const [team, allCountries] = await Promise.all([
          api.getAssignedConsultants(user!.id),
          api.getCountries()
        ]);

        setConsultants(team);
        setCountries(allCountries);

        if (team.length > 0) {
          handleSelectConsultant(team[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (user) fetchTeam();
  }, [user]);

  // ✅ FETCH RATINGS
  useEffect(() => {
    const fetchRatings = async () => {
      if (!consultants.length) return;

      const ratings: Record<number, number> = {};

      for (let c of consultants) {
        try {
          const feedbacks = await api.getFeedbackHistory(c.id);

          if (feedbacks.length > 0) {
            const avg =
              feedbacks.reduce((sum, f) => sum + f.rating, 0) /
              feedbacks.length;

            ratings[c.id] = Number(avg.toFixed(1));
          } else {
            ratings[c.id] = 0;
          }
        } catch {
          ratings[c.id] = 0;
        }
      }

      setRatingsMap(ratings);
    };

    fetchRatings();
  }, [consultants]);

  const handleSelectConsultant = async (consultant: Consultant) => {
    setSelectedConsultant(consultant);
    setLoadingHistory(true);
    try {
      const history = await api.getFeedbackHistory(consultant.id);
      setFeedbackHistory(history);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleFeedbackAdded = async () => {
    setIsModalOpen(false);
    if (selectedConsultant) {
      handleSelectConsultant(selectedConsultant);
    }
  };

  // ✅ FILTER
  let filteredConsultants = consultants.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (ratingFilter !== 'ALL') {
    filteredConsultants = filteredConsultants.filter(
      c => (ratingsMap[c.id] || 0) >= ratingFilter
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto h-[calc(100vh-10rem)] flex gap-8 px-4">

        {/* LEFT PANEL */}
        <div className="w-80 flex flex-col gap-6">

          <h1 className="text-3xl font-black">My Team</h1>

          {/* SEARCH */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              placeholder="Search team..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 bg-card border border-border rounded-2xl text-sm font-semibold shadow-sm focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none"
            />
          </div>

          {/* FILTER */}
          <select
  value={ratingFilter}
  onChange={(e) =>
    setRatingFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
  }
  className="w-full px-4 py-3.5 bg-card border border-border rounded-2xl"
>
  <option value="ALL">All Ratings</option>
  <option value="1">1 ⭐ & above</option>
  <option value="2">2 ⭐ & above</option>
  <option value="3">3 ⭐ & above</option>
  <option value="4">4 ⭐ & above</option>
  <option value="5">5 ⭐ only</option>
</select>

          {/* CONSULTANTS */}
          <div className="space-y-3 overflow-y-auto">

            {loading ? (
              [1,2,3].map(i => <div key={i} className="animate-pulse bg-card h-24 rounded-[2rem]" />)
            ) : filteredConsultants.map(c => (
              <motion.div
                key={c.id}
                onClick={() => handleSelectConsultant(c)}
                className={`p-5 rounded-[2rem] border cursor-pointer transition-all ${
                  selectedConsultant?.id === c.id
                    ? 'bg-primary text-white shadow-lg'
                    : 'bg-card hover:border-primary/50'
                }`}
              >
                <div className="font-bold">{c.name}</div>
                <div className="text-xs opacity-70">{c.role}</div>

                {/* ⭐ STARS */}
                <div className="flex items-center gap-1 mt-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      className={
                        i < Math.round(ratingsMap[c.id] || 0)
                          ? "text-amber-500 fill-amber-500"
                          : "text-gray-300"
                      }
                    />
                  ))}
                  <span className="text-xs ml-2">
                    ({ratingsMap[c.id] || 0})
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div className="flex-1 bg-card border rounded-3xl p-8">

          {selectedConsultant ? (
            <>
              <h2 className="text-3xl font-bold">{selectedConsultant.name}</h2>

              <button
                onClick={() => setIsModalOpen(true)}
                className="mt-4 flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-2xl"
              >
                <Plus size={18}/> Add Feedback
              </button>

              {/* FEEDBACK */}
              <div className="mt-6 space-y-4">
                {feedbackHistory.map(fb => (
                  <div key={fb.id} className="p-4 border rounded-2xl">
                    <div className="flex justify-between">
                      <span>{fb.rating} ⭐</span>
                      <span>{format(new Date(fb.createdAt), 'MMM d')}</span>
                    </div>
                    <p className="mt-2">{fb.comments}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center">
              <ArrowRight size={40} />
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      <AnimatePresence>
        {isModalOpen && selectedConsultant && (
          <FeedbackFormModal
            consultant={selectedConsultant}
            countryName={countries.find(c => c.id === selectedConsultant.countryId)?.name || ''}
            onClose={handleFeedbackAdded}
          />
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default CUDashboard;