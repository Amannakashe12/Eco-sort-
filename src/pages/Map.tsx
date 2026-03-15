import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, Navigation, Info, Search, Filter, Compass, Recycle, Plus, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WasteType, Bin } from '../types';
import { collection, addDoc, onSnapshot, query } from 'firebase/firestore';
import { db } from '../firebase';
import { findNearbyBins } from '../services/geminiService';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix for default marker icons in Leaflet
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Custom icon for recycling bins
const createBinIcon = (color: string) => L.divIcon({
  className: 'custom-div-icon',
  html: `<div style="background-color: ${color}; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.2); display: flex; items-center; justify-content: center; color: white;">
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10H7z"/><path d="M7 11h10"/><path d="M11 7v10"/></svg>
  </div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
});

function MapRecenter({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

export function MapPage() {
  const location = useLocation();
  const initialFilter = location.state?.filter as WasteType | undefined;
  const [filter, setFilter] = useState<WasteType | 'all'>(initialFilter || 'all');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isDefaultLocation, setIsDefaultLocation] = useState(false);
  const [bins, setBins] = useState<Bin[]>([]);
  const [aiBins, setAiBins] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [newBin, setNewBin] = useState<{ type: WasteType; address: string }>({ type: 'plastic', address: '' });

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setIsDefaultLocation(false);
        },
        (err) => {
          console.error(err);
          // Default to India if GPS fails
          setUserLocation({ lat: 20.5937, lng: 78.9629 });
          setIsDefaultLocation(true);
        }
      );
    } else {
      setUserLocation({ lat: 20.5937, lng: 78.9629 });
      setIsDefaultLocation(true);
    }

    const q = query(collection(db, 'bins'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const binsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Bin));
      setBins(binsData);
    });

    return () => unsubscribe();
  }, []);

  const handleSearchNearby = async () => {
    if (!userLocation) return;
    setIsSearching(true);
    try {
      const results = await findNearbyBins(userLocation.lat, userLocation.lng, filter);
      setAiBins(results);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddBin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userLocation) return;
    try {
      await addDoc(collection(db, 'bins'), {
        ...newBin,
        lat: userLocation.lat,
        lng: userLocation.lng,
        createdAt: new Date().toISOString()
      });
      setIsAdding(false);
      setNewBin({ type: 'plastic', address: '' });
    } catch (err) {
      console.error(err);
    }
  };

  const binColors = {
    plastic: '#3b82f6', // blue-500
    paper: '#f59e0b',   // amber-500
    glass: '#10b981',   // emerald-500
    metal: '#6b7280',   // gray-500
    organic: '#f97316', // orange-500
  };

  const binColorsTailwind = {
    plastic: 'bg-blue-500',
    paper: 'bg-amber-500',
    glass: 'bg-emerald-500',
    metal: 'bg-gray-500',
    organic: 'bg-orange-500',
  };

  const allVisibleBins = [
    ...bins.filter(b => filter === 'all' || b.type === filter),
    ...aiBins.map((b, i) => ({ id: `ai-${i}`, ...b }))
  ];

  return (
    <div className="space-y-6">
      <section className="relative">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Find Bins</h2>
          <div className="flex gap-2">
            <button 
              onClick={() => setIsAdding(true)}
              className="bg-emerald-600 text-white p-2 rounded-xl shadow-sm hover:bg-emerald-700 transition-colors"
            >
              <Plus size={20} />
            </button>
            <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100">
              <Compass className="text-emerald-600 animate-pulse" size={20} />
            </div>
          </div>
        </div>

        <div className="relative bg-gray-100 rounded-3xl h-80 overflow-hidden border-4 border-white shadow-lg mb-6 z-0">
          {userLocation ? (
            <MapContainer 
              center={[userLocation.lat, userLocation.lng]} 
              zoom={isDefaultLocation ? 5 : 14} 
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapRecenter 
                center={[userLocation.lat, userLocation.lng]} 
                zoom={isDefaultLocation ? 5 : 14} 
              />
              
              {/* User Marker */}
              <Marker position={[userLocation.lat, userLocation.lng]}>
                <Popup>You are here</Popup>
              </Marker>

              {/* Bin Markers */}
              {allVisibleBins.map((bin) => (
                bin.lat && bin.lng && (
                  <Marker 
                    key={bin.id} 
                    position={[bin.lat, bin.lng]}
                    icon={createBinIcon(binColors[bin.type as WasteType] || '#10b981')}
                  >
                    <Popup>
                      <div className="p-1">
                        <h4 className="font-bold text-gray-900">{bin.name || `${bin.type} Bin`}</h4>
                        <p className="text-xs text-gray-500">{bin.address || 'User contributed'}</p>
                      </div>
                    </Popup>
                  </Marker>
                )
              ))}
            </MapContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              <Loader2 className="animate-spin text-emerald-600" size={32} />
              <p className="text-gray-500 font-medium">Loading map...</p>
            </div>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              filter === 'all' ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 border border-gray-100'
            }`}
          >
            All Bins
          </button>
          {(['plastic', 'paper', 'glass', 'metal', 'organic'] as WasteType[]).map(t => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap capitalize transition-all ${
                filter === t ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 border border-gray-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      <div className="flex gap-3">
        <button 
          onClick={handleSearchNearby}
          disabled={isSearching || !userLocation}
          className="flex-1 bg-white border-2 border-emerald-600 text-emerald-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-emerald-50 transition-all disabled:opacity-50"
        >
          {isSearching ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
          Search Real-world Bins
        </button>
      </div>

      <section className="space-y-4">
        <h3 className="font-bold text-gray-900 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Navigation size={18} className="text-emerald-600" />
            Nearby Locations
          </span>
          <span className="text-xs text-gray-400 font-normal">{allVisibleBins.length} found</span>
        </h3>
        
        {allVisibleBins.length === 0 && !isSearching && (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
            <Info className="mx-auto text-gray-300 mb-2" size={32} />
            <p className="text-gray-400 text-sm">No bins found nearby. Try searching or add one!</p>
          </div>
        )}

        {allVisibleBins.map((bin) => (
          <motion.div
            key={bin.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <div className={`${binColorsTailwind[bin.type as WasteType] || 'bg-emerald-500'} p-3 rounded-2xl text-white`}>
                <Recycle size={24} />
              </div>
              <div>
                <h4 className="font-bold text-gray-900">{bin.name || `${bin.type} Bin`}</h4>
                <p className="text-xs text-gray-500 truncate max-w-[180px]">{bin.address || 'User contributed location'}</p>
              </div>
            </div>
            <a 
              href={bin.uri || `https://www.google.com/maps/dir/?api=1&destination=${bin.lat},${bin.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-50 text-emerald-600 p-3 rounded-2xl hover:bg-emerald-100 transition-colors"
            >
              <Navigation size={20} />
            </a>
          </motion.div>
        ))}
      </section>

      <AnimatePresence>
        {isAdding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] p-8 space-y-6 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-bold text-gray-900">Add New Bin</h3>
                <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleAddBin} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Waste Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['plastic', 'paper', 'glass', 'metal', 'organic'] as WasteType[]).map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setNewBin({ ...newBin, type: t })}
                        className={`py-2 rounded-xl text-xs font-bold capitalize border-2 transition-all ${
                          newBin.type === t ? 'border-emerald-600 bg-emerald-50 text-emerald-600' : 'border-gray-100 text-gray-500'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Address / Description</label>
                  <input
                    type="text"
                    required
                    value={newBin.address}
                    onChange={e => setNewBin({ ...newBin, address: e.target.value })}
                    placeholder="e.g. Near the park entrance"
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-4 py-3 focus:border-emerald-500 outline-none transition-all"
                  />
                </div>

                <div className="bg-blue-50 p-4 rounded-2xl flex gap-3 text-blue-700 text-sm">
                  <MapPin size={20} className="flex-shrink-0" />
                  <p>This will use your current GPS location to mark the bin.</p>
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all"
                >
                  Confirm Bin Location
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
