import React from 'react';
import { Trophy, Medal, Star, ArrowUp, User } from 'lucide-react';
import { motion } from 'motion/react';

export function Leaderboard() {
  const topUsers = [
    { rank: 1, name: 'EcoQueen', points: 4520, recycled: 342, trend: 'up' },
    { rank: 2, name: 'GreenWarrior', points: 4100, recycled: 289, trend: 'up' },
    { rank: 3, name: 'PlanetSaver', points: 3850, recycled: 275, trend: 'down' },
    { rank: 4, name: 'RecycleKing', points: 3200, recycled: 210, trend: 'up' },
    { rank: 5, name: 'NatureLover', points: 2950, recycled: 195, trend: 'up' },
    { rank: 6, name: 'EarthFriend', points: 2700, recycled: 180, trend: 'down' },
    { rank: 7, name: 'ZeroWaste', points: 2450, recycled: 165, trend: 'up' },
  ];

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Medal className="text-amber-400" size={24} />;
      case 2: return <Medal className="text-gray-400" size={24} />;
      case 3: return <Medal className="text-amber-700" size={24} />;
      default: return <span className="text-gray-400 font-bold">{rank}</span>;
    }
  };

  return (
    <div className="space-y-8">
      <section className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-2xl mb-4">
          <Trophy className="text-purple-600" size={32} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Leaderboard</h2>
        <p className="text-gray-500">Top Eco-Warriors of the month</p>
      </section>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center text-xs font-bold text-gray-500 uppercase tracking-wider">
          <span className="w-12 text-center">Rank</span>
          <span className="flex-1 ml-4">User</span>
          <span className="w-20 text-right">Points</span>
        </div>

        <div className="divide-y divide-gray-50">
          {topUsers.map((user, index) => (
            <motion.div
              key={user.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 flex items-center hover:bg-gray-50 transition-colors"
            >
              <div className="w-12 flex justify-center">
                {getRankIcon(user.rank)}
              </div>
              <div className="flex-1 ml-4 flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                  <User size={20} className="text-emerald-600" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">{user.name}</h4>
                  <p className="text-[10px] text-gray-500 font-medium uppercase">{user.recycled} items recycled</p>
                </div>
              </div>
              <div className="w-20 text-right">
                <span className="font-bold text-emerald-600">{user.points.toLocaleString()}</span>
                {user.trend === 'up' && <ArrowUp size={12} className="text-emerald-500 inline ml-1" />}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <section className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 text-center">
        <p className="text-emerald-800 text-sm font-medium">
          You are currently ranked <span className="font-bold">#1,245</span>
        </p>
        <p className="text-emerald-600 text-xs mt-1">Recycle 5 more items to break into top 1,000!</p>
      </section>
    </div>
  );
}
