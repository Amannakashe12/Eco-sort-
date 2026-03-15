import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, RefreshCw, CheckCircle2, AlertCircle, ArrowRight, Info, MapPin, X, Navigation } from 'lucide-react';
import { identifyWaste } from '../services/geminiService';
import { useAuth } from '../context/AuthContext';
import { WasteType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, addDoc, collection, increment, getDocs, query } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { OperationType, Bin } from '../types';
import { findNearbyBins } from '../services/geminiService';
import { updateChallengeProgress } from '../services/challengeService';

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function ScanWaste() {
  const [image, setImage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<{ type: WasteType; confidence: number; description: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'scan' | 'verify'>('scan');
  const [verifying, setVerifying] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isNearBin, setIsNearBin] = useState<boolean | null>(null);
  const [checkingLocation, setCheckingLocation] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError('Could not access camera. Please ensure permissions are granted.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const captureImage = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      
      if (video.readyState < 2) {
        setError('Camera is still warming up. Please wait a moment.');
        return;
      }

      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        // Add a slight flash effect in UI
        const flash = document.createElement('div');
        flash.className = 'absolute inset-0 bg-white z-50 animate-pulse';
        video.parentElement?.appendChild(flash);
        setTimeout(() => flash.remove(), 100);

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setImage(dataUrl);
        stopCamera();
        handleScan(dataUrl);
      }
    }
  };

  const [showManual, setShowManual] = useState(false);

  const handleManualSelect = (type: WasteType) => {
    setResult({
      type,
      confidence: 1,
      description: `Manually selected as ${type} waste.`
    });
    setStep('verify');
    setShowManual(false);
    stopCamera();
    setImage('https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&q=80&w=400'); // Placeholder for manual selection
  };

  const handleScan = async (imageData: string) => {
    setScanning(true);
    setError(null);
    try {
      const identification = await identifyWaste(imageData);
      setResult(identification);
      setStep('verify');
    } catch (err) {
      console.error(err);
      setError('AI could not identify the item. Please try again or select manually.');
    } finally {
      setScanning(false);
    }
  };

  const resetScan = () => {
    setImage(null);
    setResult(null);
    setStep('scan');
    setError(null);
    setIsNearBin(null);
    startCamera();
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // metres
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // in metres
  };

  const checkProximity = async () => {
    if (!result) return;
    setCheckingLocation(true);
    setError(null);

    try {
      // 1. Get current location
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true });
      });
      
      const currentLat = pos.coords.latitude;
      const currentLng = pos.coords.longitude;
      setUserLocation({ lat: currentLat, lng: currentLng });

      // 2. Fetch bins of this type
      const binsQ = query(collection(db, 'bins'));
      const querySnapshot = await getDocs(binsQ);
      const bins = querySnapshot.docs.map(doc => doc.data() as Bin);
      
      // Also check AI bins if needed, but let's stick to verified/user-added bins for now
      // or we can search AI bins on the fly
      let allBins = bins.filter(b => b.type === result.type);
      
      if (allBins.length === 0) {
        // Fallback: search AI bins if no local bins found
        const aiResults = await findNearbyBins(currentLat, currentLng, result.type);
        allBins = aiResults.map(b => ({ lat: b.lat, lng: b.lng, type: result.type }));
      }

      // 3. Check if any bin is within 50 meters
      const near = allBins.some(bin => {
        if (!bin.lat || !bin.lng) return false;
        const dist = calculateDistance(currentLat, currentLng, bin.lat, bin.lng);
        return dist <= 100; // 100 meters tolerance
      });

      setIsNearBin(near);
      if (!near) {
        setError("You are not near a bin. Please go to the nearest bin to claim your reward.");
      }
    } catch (err) {
      console.error(err);
      setError("Could not verify your location. Please ensure GPS is enabled.");
    } finally {
      setCheckingLocation(false);
    }
  };

  const handleVerifyDisposal = async () => {
    if (!result || !profile) return;
    setVerifying(true);
    setError(null);
    try {
      const pointsMap = { plastic: 10, paper: 8, glass: 12, metal: 15, organic: 5 };
      const carbonMap = { plastic: 0.5, paper: 0.3, glass: 0.2, metal: 1.0, organic: 0.1 };
      
      const earned = pointsMap[result.type];
      const carbonSaved = carbonMap[result.type];
      
      const userPath = `users/${profile.uid}`;
      const userRef = doc(db, 'users', profile.uid);
      
      try {
        await updateDoc(userRef, {
          points: increment(earned),
          recycledItems: increment(1),
          ecoScore: increment(5),
          totalCarbonSaved: increment(carbonSaved)
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }

      const scanPath = 'wasteScans';
      try {
        await addDoc(collection(db, scanPath), {
          userId: profile.uid,
          wasteType: result.type,
          timestamp: new Date().toISOString(),
          status: 'verified',
          pointsEarned: earned
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, scanPath);
      }

      await refreshProfile();
      
      // Update Daily Challenge
      const challengeCompleted = await updateChallengeProgress(profile, result.type);
      
      navigate('/', { 
        state: { 
          message: `Successfully recycled! Earned ${earned} points.${challengeCompleted ? ' Daily Challenge Completed! +50 bonus pts!' : ''}` 
        } 
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to verify disposal.');
    } finally {
      setVerifying(false);
    }
  };

  const binColors = {
    plastic: 'bg-blue-500',
    paper: 'bg-amber-500',
    glass: 'bg-emerald-500',
    metal: 'bg-gray-500',
    organic: 'bg-orange-500',
  };

  return (
    <div className="space-y-6">
      <section className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">Scan Waste</h2>
        <p className="text-gray-500">Point your camera at the item</p>
      </section>

      <div className="relative aspect-square bg-gray-900 rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
        {!image ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <img src={image} alt="Captured waste" className="w-full h-full object-cover" />
        )}

        <canvas ref={canvasRef} className="hidden" />

        {/* Scanning Animation Overlay */}
        {!image && stream && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.5)] animate-[scan_2s_ease-in-out_infinite]"></div>
            <div className="absolute inset-0 border-2 border-emerald-500/20 m-8 rounded-2xl"></div>
          </div>
        )}

        {scanning && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-white backdrop-blur-sm">
            <RefreshCw size={48} className="animate-spin mb-4 text-emerald-400" />
            <p className="font-bold text-lg">Analyzing waste...</p>
            <p className="text-emerald-100/60 text-sm">Gemini AI is identifying the material</p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {!image ? (
          <>
            <button
              onClick={captureImage}
              disabled={!stream}
              className="w-full bg-emerald-600 text-white font-bold py-5 rounded-2xl flex items-center justify-center gap-3 hover:bg-emerald-700 shadow-xl shadow-emerald-200 transition-all active:scale-95 disabled:opacity-50"
            >
              <div className="w-4 h-4 bg-white rounded-full animate-pulse"></div>
              Scan Item
            </button>
            <button
              onClick={() => setShowManual(true)}
              className="w-full bg-white border-2 border-gray-200 text-gray-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
            >
              Select Manually
            </button>
          </>
        ) : (
          <button
            onClick={resetScan}
            className="w-full bg-white border-2 border-gray-200 text-gray-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <X size={20} />
            Cancel / Retake
          </button>
        )}
      </div>

      <AnimatePresence>
        {showManual && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
          >
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-bold text-gray-900">Select Waste Type</h3>
                <button onClick={() => setShowManual(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={24} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {(['plastic', 'paper', 'glass', 'metal', 'organic'] as WasteType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => handleManualSelect(type)}
                    className="flex flex-col items-center gap-3 p-6 rounded-3xl border-2 border-gray-100 hover:border-emerald-500 hover:bg-emerald-50 transition-all group"
                  >
                    <div className={`${binColors[type]} p-3 rounded-2xl text-white shadow-lg group-hover:scale-110 transition-transform`}>
                      <CheckCircle2 size={24} />
                    </div>
                    <span className="font-bold capitalize text-gray-700">{type}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes scan {
          0% { top: 0%; }
          50% { top: 100%; }
          100% { top: 0%; }
        }
      `}</style>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-6 rounded-3xl shadow-xl border border-gray-100"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className={`${binColors[result.type]} p-3 rounded-2xl text-white shadow-lg`}>
                <CheckCircle2 size={32} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 capitalize">{result.type} Waste</h3>
                <p className="text-sm text-gray-500">Confidence: {(result.confidence * 100).toFixed(0)}%</p>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-2xl mb-6">
              <div className="flex gap-2 mb-2">
                <Info size={16} className="text-emerald-600 flex-shrink-0 mt-1" />
                <p className="text-sm text-gray-700 leading-relaxed">{result.description}</p>
              </div>
            </div>

            <div className="space-y-3">
              {!isNearBin ? (
                <>
                  <button
                    onClick={() => navigate('/map', { state: { filter: result.type } })}
                    className="w-full bg-white border-2 border-emerald-600 text-emerald-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-emerald-50 transition-all"
                  >
                    Find {result.type} Bin
                    <MapPin size={20} />
                  </button>

                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100"></div></div>
                    <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-emerald-600 font-bold">At the bin?</span></div>
                  </div>

                  <button
                    onClick={checkProximity}
                    disabled={checkingLocation}
                    className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-50 shadow-lg shadow-blue-100"
                  >
                    {checkingLocation ? (
                      <>
                        <RefreshCw size={20} className="animate-spin" />
                        Verifying Location...
                      </>
                    ) : (
                      <>
                        <Navigation size={20} />
                        I'm at the Bin
                      </>
                    )}
                  </button>
                </>
              ) : (
                <button
                  onClick={handleVerifyDisposal}
                  disabled={verifying}
                  className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all disabled:opacity-50 shadow-lg shadow-emerald-100 animate-bounce"
                >
                  {verifying ? 'Processing...' : 'Claim Reward & Points'}
                  <CheckCircle2 size={20} />
                </button>
              )}
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-red-50 p-4 rounded-2xl flex items-center gap-3 text-red-600"
          >
            <AlertCircle size={20} />
            <p className="text-sm font-medium">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="bg-blue-50 p-6 rounded-3xl border border-blue-100">
        <h4 className="font-bold text-blue-900 mb-2 flex items-center gap-2">
          <Info size={18} />
          Recycling Tip
        </h4>
        <p className="text-blue-800 text-sm leading-relaxed">
          Always rinse plastic and glass containers before recycling to prevent contamination of other materials.
        </p>
      </section>
    </div>
  );
}
