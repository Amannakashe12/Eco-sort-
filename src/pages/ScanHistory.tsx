import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { Recycle, Clock, CheckCircle2, XCircle, AlertCircle, ChevronRight, Calendar } from 'lucide-react';
import { WasteScan } from '../types';

export function ScanHistory() {
  const { user } = useAuth();
  const [scans, setScans] = useState<WasteScan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'wasteScans'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const scanData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as WasteScan[];
      setScans(scanData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching scan history:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified': return <CheckCircle2 className="text-emerald-500" size={18} />;
      case 'rejected': return <XCircle className="text-red-500" size={18} />;
      default: return <Clock className="text-amber-500" size={18} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'rejected': return 'bg-red-50 text-red-700 border-red-100';
      default: return 'bg-amber-50 text-amber-700 border-amber-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Scan History</h1>
        <p className="text-gray-500">Track your recycling journey and impact.</p>
      </header>

      {scans.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm"
        >
          <div className="bg-emerald-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Recycle className="text-emerald-600" size={32} />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">No scans yet</h3>
          <p className="text-gray-500 mb-6">Start scanning your waste to earn points and save the planet!</p>
          <button className="bg-emerald-600 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-emerald-200">
            Scan My First Item
          </button>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {scans.map((scan, index) => (
            <motion.div
              key={scan.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4"
            >
              <div className="bg-gray-50 p-3 rounded-2xl">
                <Recycle className="text-emerald-600" size={24} />
              </div>
              
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-bold text-gray-900 capitalize">{scan.wasteType}</h4>
                  <span className="text-emerald-600 font-bold text-sm">+{scan.pointsEarned || 0} pts</span>
                </div>
                
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                    <Calendar size={12} />
                    {new Date(scan.timestamp).toLocaleDateString()}
                  </div>
                  <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full border ${getStatusColor(scan.status)}`}>
                    {getStatusIcon(scan.status)}
                    <span className="capitalize">{scan.status}</span>
                  </div>
                </div>
              </div>
              
              <ChevronRight className="text-gray-300" size={20} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
