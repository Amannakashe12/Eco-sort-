import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Leaf, Wind, Cloud, TreeDeciduous, Info, ArrowLeft, TrendingUp, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';

export function CarbonImpact() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const carbonSaved = profile?.totalCarbonSaved || 0;

  // Equivalencies
  const treesEquiv = (carbonSaved / 20).toFixed(1); // 1 tree absorbs ~20kg CO2/year
  const carMilesEquiv = (carbonSaved * 2.5).toFixed(1); // ~0.4kg CO2 per mile, so 1kg = 2.5 miles
  const phoneChargesEquiv = (carbonSaved * 120).toFixed(0); // ~8g CO2 per charge

  const impactCards = [
    { label: 'Trees Planted', value: treesEquiv, icon: TreeDeciduous, color: 'text-emerald-600', bg: 'bg-emerald-100', desc: 'Equivalent to the annual CO2 absorption of this many trees.' },
    { label: 'Car Miles Saved', value: carMilesEquiv, icon: Wind, color: 'text-blue-600', bg: 'bg-blue-100', desc: 'Equivalent to not driving this many miles in an average car.' },
    { label: 'Phone Charges', value: phoneChargesEquiv, icon: Zap, color: 'text-amber-600', bg: 'bg-amber-100', desc: 'Equivalent to the energy used to charge a smartphone this many times.' },
  ];

  return (
    <div className="space-y-8 pb-20">
      <header className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Carbon Impact</h2>
          <p className="text-gray-500 text-sm">Your contribution to a greener earth</p>
        </div>
      </header>

      <section className="bg-emerald-600 rounded-[2.5rem] p-8 text-white text-center relative overflow-hidden shadow-2xl shadow-emerald-200">
        <div className="relative z-10">
          <Cloud className="mx-auto mb-4 opacity-80" size={48} />
          <h3 className="text-sm font-medium uppercase tracking-widest opacity-80 mb-2">Total CO2 Saved</h3>
          <div className="flex items-baseline justify-center gap-2">
            <span className="text-6xl font-black tracking-tighter">{carbonSaved.toFixed(1)}</span>
            <span className="text-2xl font-bold opacity-80">kg</span>
          </div>
          <p className="mt-4 text-emerald-100 text-sm max-w-xs mx-auto">
            You've prevented this much carbon dioxide from entering the atmosphere!
          </p>
        </div>
        <Globe className="absolute -right-8 -bottom-8 text-emerald-500 w-48 h-48 opacity-20" />
      </section>

      <section className="space-y-4">
        <h4 className="font-bold text-gray-900 px-2 flex items-center gap-2">
          <TrendingUp size={18} className="text-emerald-600" />
          What does this mean?
        </h4>
        <div className="grid gap-4">
          {impactCards.map((card, index) => (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex gap-5 items-start"
            >
              <div className={`${card.bg} ${card.color} p-4 rounded-2xl`}>
                <card.icon size={28} />
              </div>
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-gray-900">{card.value}</span>
                  <span className="text-sm font-medium text-gray-500">{card.label}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">{card.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="bg-blue-50 p-6 rounded-3xl border border-blue-100">
        <div className="flex gap-3">
          <Info className="text-blue-600 flex-shrink-0" size={20} />
          <div>
            <h5 className="font-bold text-blue-900 text-sm mb-1">How we calculate this?</h5>
            <p className="text-blue-800 text-xs leading-relaxed">
              We use industry-standard averages for carbon savings per material recycled. 
              These estimates include energy saved in manufacturing and reduced landfill emissions.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

const Zap = ({ size, className }: { size?: number, className?: string }) => (
  <svg 
    width={size || 24} 
    height={size || 24} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);
