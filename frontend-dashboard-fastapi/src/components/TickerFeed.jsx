import React, { useState } from 'react';
import { ShieldCheck, Radio, Clock, MapPin, Search, Filter } from 'lucide-react';

const toTitleCase = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default function TickerFeed({ receipts = [], isSunlightMode }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredReceipts = receipts.filter(r => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      r.id?.toString().toLowerCase().includes(term) ||
      r.fullName?.toLowerCase().includes(term) ||
      r.state?.toLowerCase().includes(term) ||
      r.party?.toLowerCase().includes(term)
    );
  });

  return (
    <div className={`rounded-3xl p-6 md:p-8 border-2 shadow-2xl space-y-6 ${
      isSunlightMode ? 'bg-white border-slate-200 text-slate-900' : 'vivid-card-dark border-slate-800 text-white'
    }`}>
      {/* Header & Filter Bar */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 ${
        isSunlightMode ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 shadow-md ${
            isSunlightMode ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
          }`}>
            <Radio className="w-7 h-7 animate-pulse text-emerald-500" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-xl font-black truncate">Live Cryptographic Audit Feed</h3>
            <p className={`text-[11px] sm:text-xs font-semibold ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Real-Time Verified Citizen Vote Audit Trail
            </p>
          </div>
        </div>

        {/* Search / Filter box */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search receipt ID, name, state..."
              className={`px-3.5 py-2 pl-9 rounded-xl text-xs font-bold border-2 focus:outline-none transition ${
                isSunlightMode
                  ? 'bg-slate-100 border-slate-300 text-slate-900 focus:border-emerald-600'
                  : 'bg-slate-950 border-slate-800 text-white focus:border-emerald-400'
              }`}
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          <span className={`text-xs font-extrabold px-3 py-2 rounded-xl border shrink-0 ${
            isSunlightMode ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-slate-900 border-slate-800 text-slate-300'
          }`}>
            {filteredReceipts.length} Receipts
          </span>
        </div>
      </div>

      {/* Receipts Stream Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
        {filteredReceipts.map((r, idx) => {
          const formattedName = toTitleCase(r.fullName) || 'Verified Citizen';
          return (
            <div
              key={r.id || idx}
              className={`p-2 px-3 rounded-xl border-2 transition duration-200 flex items-center justify-between gap-2.5 text-xs shadow-xs ${
                isSunlightMode
                  ? 'bg-slate-50 border-slate-200 hover:border-emerald-500 text-slate-900'
                  : 'bg-slate-950/90 border-slate-800 hover:border-emerald-500/40 text-white'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <img
                  src={r.photoUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80'}
                  alt={formattedName}
                  className="w-7 h-7 rounded-full object-cover border-2 border-emerald-500 shrink-0 shadow-xs"
                />
                <div className={`flex items-center gap-1.5 text-[11px] font-bold min-w-0 truncate ${
                  isSunlightMode ? 'text-slate-800' : 'text-slate-200'
                }`}>
                  <span className="font-black truncate max-w-[100px] sm:max-w-[130px]">{formattedName}</span>
                  <span className="text-slate-400 font-normal">•</span>
                  <span className="truncate text-slate-600 dark:text-slate-400 font-semibold">{r.state || 'Lagos'}</span>
                  <span className="text-slate-400 font-normal">•</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-black shrink-0">{r.party || 'APC'}</span>
                </div>
              </div>

              <div className="shrink-0">
                <span className="inline-block px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider shadow-xs">
                  VERIFIED
                </span>
              </div>
            </div>
          );
        })}

        {filteredReceipts.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 font-bold text-sm">
            No votes matching filter recorded yet. Cast a vote on the Voter App to see live stream updates!
          </div>
        )}
      </div>
    </div>
  );
}
