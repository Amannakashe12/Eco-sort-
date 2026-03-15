import React from 'react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { useNavigate, Link } from 'react-router-dom';
import { User, Mail, Calendar, Award, LogOut, ChevronRight, Settings, Shield, Bell, Sparkles, Loader2, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, arrayUnion, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { useState } from 'react';

export function Profile() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [claiming, setClaiming] = useState(false);

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const handleClaimBonus = async () => {
    if (!profile) return;
    setClaiming(true);
    try {
      const userRef = doc(db, 'users', profile.uid);
      await updateDoc(userRef, {
        points: increment(500),
        recycledItems: increment(10),
        ecoScore: increment(50),
        totalCarbonSaved: increment(2.5),
        achievements: arrayUnion('Early Adopter', 'Eco Starter')
      });
    } catch (err) {
      console.error(err);
    } finally {
      setClaiming(false);
    }
  };

  const menuItems = [
    { icon: Clock, label: 'Scan History', color: 'text-indigo-600', path: '/history' },
    { icon: Settings, label: 'Settings', color: 'text-gray-600' },
    { icon: Bell, label: 'Notifications', color: 'text-blue-600' },
    { icon: Shield, label: 'Privacy', color: 'text-emerald-600' },
  ];

  return (
    <div className="space-y-8">
      <section className="flex flex-col items-center text-center">
        <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mb-4 border-4 border-white shadow-lg">
          <User size={48} className="text-emerald-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">{profile?.name}</h2>
        <p className="text-gray-500 mb-4">{profile?.email}</p>
        
        {profile && profile.points === 0 && (
          <button
            onClick={handleClaimBonus}
            disabled={claiming}
            className="bg-amber-500 text-white px-6 py-2 rounded-full font-bold text-sm flex items-center gap-2 shadow-lg shadow-amber-100 hover:bg-amber-600 transition-all disabled:opacity-50"
          >
            {claiming ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
            Claim Welcome Bonus (500 pts)
          </button>
        )}
      </section>

      <section className="grid grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 text-center">
          <span className="text-gray-500 text-[10px] font-medium uppercase block mb-1">Points</span>
          <span className="text-xl font-bold text-emerald-600">{profile?.points}</span>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 text-center">
          <span className="text-gray-500 text-[10px] font-medium uppercase block mb-1">Recycled</span>
          <span className="text-xl font-bold text-blue-600">{profile?.recycledItems}</span>
        </div>
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 text-center">
          <span className="text-gray-500 text-[10px] font-medium uppercase block mb-1">CO2 Saved</span>
          <span className="text-xl font-bold text-amber-600">{profile?.totalCarbonSaved?.toFixed(1)}kg</span>
        </div>
      </section>

      <section className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-50">
          <h3 className="font-bold text-gray-900">Achievements</h3>
        </div>
        <div className="p-4">
          {profile?.achievements && profile.achievements.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {profile.achievements.map((achievement, i) => (
                <div key={i} className="flex-shrink-0 w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center">
                  <Award className="text-emerald-600" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm text-center py-4">No achievements yet. Start recycling!</p>
          )}
        </div>
      </section>

      <section className="space-y-3">
        {menuItems.map((item) => (
          item.path ? (
            <Link
              key={item.label}
              to={item.path}
              className="w-full bg-white p-4 rounded-2xl flex items-center justify-between shadow-sm border border-gray-50 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <item.icon className={item.color} size={20} />
                <span className="font-medium text-gray-700">{item.label}</span>
              </div>
              <ChevronRight size={18} className="text-gray-300" />
            </Link>
          ) : (
            <button
              key={item.label}
              className="w-full bg-white p-4 rounded-2xl flex items-center justify-between shadow-sm border border-gray-50 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <item.icon className={item.color} size={20} />
                <span className="font-medium text-gray-700">{item.label}</span>
              </div>
              <ChevronRight size={18} className="text-gray-300" />
            </button>
          )
        ))}
        
        <button
          onClick={handleLogout}
          className="w-full bg-red-50 p-4 rounded-2xl flex items-center justify-between text-red-600 hover:bg-red-100 transition-colors mt-4"
        >
          <div className="flex items-center gap-3">
            <LogOut size={20} />
            <span className="font-bold">Logout</span>
          </div>
        </button>
      </section>
    </div>
  );
}
