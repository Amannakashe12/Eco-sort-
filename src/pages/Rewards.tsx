import React from 'react';
import { ShoppingBag, Star, Tag, Gift, Award, ChevronRight, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';

export function Rewards() {
  const { profile } = useAuth();

  const rewards = [
    { id: '1', title: 'Coffee Discount', description: '20% off at Green Beans Cafe', cost: 200, type: 'coupon', icon: Tag, color: 'bg-amber-100 text-amber-600' },
    { id: '2', title: 'Amazon Gift Card', description: '$5 Digital Gift Card', cost: 500, type: 'giftcard', icon: Gift, color: 'bg-blue-100 text-blue-600' },
    { id: '3', title: 'Eco Warrior Badge', description: 'Exclusive profile badge', cost: 100, type: 'badge', icon: Award, color: 'bg-emerald-100 text-emerald-600' },
    { id: '4', title: 'Supermarket Voucher', description: '$10 off your groceries', cost: 800, type: 'coupon', icon: ShoppingBag, color: 'bg-purple-100 text-purple-600' },
    { id: '5', title: 'Tree Planting', description: 'We plant a tree in your name', cost: 1000, type: 'badge', icon: Award, color: 'bg-green-100 text-green-600' },
    { id: '6', title: 'Starbucks Voucher', description: 'Free tall latte', cost: 400, type: 'coupon', icon: Tag, color: 'bg-green-100 text-green-800' },
    { id: '7', title: 'Netflix Subscription', description: '1 Month Basic Plan', cost: 1500, type: 'giftcard', icon: Gift, color: 'bg-red-100 text-red-600' },
    { id: '8', title: 'Public Transport Pass', description: '1 Day Unlimited Travel', cost: 300, type: 'coupon', icon: Tag, color: 'bg-blue-100 text-blue-800' },
  ];

  return (
    <div className="space-y-8">
      <section className="bg-emerald-600 rounded-3xl p-6 text-white shadow-lg shadow-emerald-200">
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-emerald-100 text-sm font-medium mb-1">Available Balance</p>
            <div className="flex items-center gap-2">
              <Star className="text-amber-300 fill-amber-300" size={24} />
              <span className="text-4xl font-bold">{profile?.points || 0}</span>
            </div>
          </div>
          <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
            <Zap size={24} />
          </div>
        </div>
        <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm">
          <p className="text-xs text-emerald-50 leading-relaxed">
            Recycle more items to earn points and unlock exclusive rewards!
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">Reward Store</h3>
          <button className="text-emerald-600 text-sm font-bold">View All</button>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {rewards.map((reward, index) => (
            <motion.div
              key={reward.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <div className={`${reward.color} p-4 rounded-2xl`}>
                  <reward.icon size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">{reward.title}</h4>
                  <p className="text-xs text-gray-500">{reward.description}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Star size={12} className="text-amber-500 fill-amber-500" />
                    <span className="text-xs font-bold text-amber-600">{reward.cost} pts</span>
                  </div>
                </div>
              </div>
              <button 
                disabled={(profile?.points || 0) < reward.cost}
                className={`p-2 rounded-xl transition-colors ${
                  (profile?.points || 0) >= reward.cost 
                  ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' 
                  : 'bg-gray-50 text-gray-300 cursor-not-allowed'
                }`}
              >
                <ChevronRight size={20} />
              </button>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="bg-amber-50 border border-amber-100 rounded-3xl p-6">
        <h4 className="font-bold text-amber-900 mb-2">Pro Tip</h4>
        <p className="text-amber-800 text-sm">
          Metal items like aluminum cans give the most points (15 pts each). Focus on those to reach your goals faster!
        </p>
      </section>
    </div>
  );
}
