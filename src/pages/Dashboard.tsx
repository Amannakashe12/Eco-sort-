import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Camera, MapPin, ShoppingBag, Trophy, User, ArrowRight, Recycle, Star, Zap, Cloud, CheckCircle2, Award, Clock, Calendar } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { getOrInitializeChallenge } from '../services/challengeService';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { WasteScan } from '../types';

export function Dashboard() {
  const { profile, user } = useAuth();
  const location = useLocation();
  const [message, setMessage] = useState<string | null>(null);
  const [recentScans, setRecentScans] = useState<WasteScan[]>([]);

  useEffect(() => {
    if (profile) {
      getOrInitializeChallenge(profile).catch(console.error);
    }
  }, [profile]);

  useEffect(() => {
    if (location.state?.message) {
      setMessage(location.state.message);
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [location.state]);

  useEffect(() => {
    if (!user) return;
    
    const q = query(
      collection(db, 'wasteScans'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc'),
      limit(3)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const scans = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as WasteScan[];
      setRecentScans(scans);
    });

    return () => unsubscribe();
  }, [user]);

  const stats = [
    { label: 'Points', value: profile?.points || 0, icon: Star, color: 'text-amber-500', bg: 'bg-amber-50' },
    { label: 'Recycled', value: profile?.recycledItems || 0, icon: Recycle, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { label: 'CO2 Saved', value: `${(profile?.totalCarbonSaved || 0).toFixed(1)}kg`, icon: Cloud, color: 'text-blue-500', bg: 'bg-blue-50' },
  ];

  const actions = [
    { label: 'Scan Waste', icon: Camera, path: '/scan', color: 'bg-emerald-600' },
    { label: 'Find Bins', icon: MapPin, path: '/map', color: 'bg-blue-600' },
    { label: 'History', icon: Clock, path: '/history', color: 'bg-indigo-600' },
    { label: 'Rewards', icon: ShoppingBag, path: '/rewards', color: 'bg-amber-600' },
  ];

  const challenge = profile?.dailyChallenge;
  const progress = challenge ? (challenge.current / challenge.target) * 100 : 0;

  return (
    <div className="space-y-8">
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-6 right-6 z-50 bg-emerald-600 text-white p-4 rounded-2xl shadow-xl flex items-center gap-3"
          >
            <CheckCircle2 size={24} />
            <p className="font-bold">{message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.section
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Hello, {profile?.name || 'Eco Warrior'}!</h2>
        <p className="text-gray-500">Ready to save the planet today?</p>
      </motion.section>

      <section className="grid grid-cols-3 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ 
              duration: 0.5, 
              delay: index * 0.1,
              type: "spring",
              stiffness: 100 
            }}
            className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center"
          >
            <div className={`${stat.bg} p-3 rounded-2xl mb-3`}>
              <stat.icon className={`${stat.color} w-6 h-6`} />
            </div>
            <span className="text-xl font-bold text-gray-900">{stat.value}</span>
            <span className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">{stat.label}</span>
          </motion.div>
        ))}
      </section>

      <section className="grid grid-cols-2 gap-4">
        {actions.map((action, index) => (
          <Link key={action.label} to={action.path}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              whileTap={{ scale: 0.98 }}
              className={`${action.color} p-6 rounded-3xl text-white shadow-lg flex flex-col justify-between h-40`}
            >
              <action.icon size={32} />
              <div className="flex items-center justify-between">
                <span className="font-bold text-lg">{action.label}</span>
                <ArrowRight size={20} />
              </div>
            </motion.div>
          </Link>
        ))}
      </section>

      <motion.section 
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="bg-emerald-900 rounded-3xl p-6 text-white relative overflow-hidden"
      >
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <Trophy className="text-amber-400" size={20} />
            <h3 className="text-xl font-bold">Daily Challenge</h3>
          </div>
          
          {challenge ? (
            <>
              <p className="text-emerald-100 text-sm mb-4">
                Recycle {challenge.target} {challenge.type} items today to earn 50 bonus points!
              </p>
              <div className="flex justify-between text-xs mb-1">
                <span>Progress</span>
                <span>{challenge.current} / {challenge.target}</span>
              </div>
              <div className="w-full bg-emerald-800 rounded-full h-2 mb-4">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="bg-emerald-400 h-2 rounded-full"
                ></motion.div>
              </div>
              {challenge.completed ? (
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 size={16} />
                  Challenge Completed! +50 pts earned
                </div>
              ) : (
                <Link to="/scan" className="inline-block bg-white text-emerald-900 px-4 py-2 rounded-xl text-sm font-bold">
                  Go to Scan
                </Link>
              )}
            </>
          ) : (
            <p className="text-emerald-100 text-sm">Loading your challenge...</p>
          )}
        </div>
        <Recycle className="absolute -right-4 -bottom-4 text-emerald-800 w-32 h-32 opacity-50" />
      </motion.section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">Recent Activity</h3>
          <Link to="/history" className="text-emerald-600 font-bold text-sm flex items-center gap-1">
            View All <ArrowRight size={16} />
          </Link>
        </div>
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          {recentScans.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {recentScans.map((scan) => (
                <div key={scan.id} className="p-4 flex items-center gap-3">
                  <div className="bg-emerald-50 p-2 rounded-xl">
                    <Recycle className="text-emerald-600" size={18} />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <span className="font-bold text-gray-900 capitalize text-sm">{scan.wasteType}</span>
                      <span className="text-emerald-600 font-bold text-xs">+{scan.pointsEarned || 0} pts</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-gray-500">
                      <Calendar size={10} />
                      {new Date(scan.timestamp).toLocaleDateString()}
                      <span className={`px-1.5 py-0.5 rounded-full border ${
                        scan.status === 'verified' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                        scan.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-100' :
                        'bg-amber-50 text-amber-700 border-amber-100'
                      }`}>
                        {scan.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500 text-sm">
              No recent activity. Start recycling to see your progress here!
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
