import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Award, TrendingUp, Trophy, MapPin, CheckCircle2, ShieldCheck, Landmark } from 'lucide-react';
import StateSelectorDropdown from './StateSelectorDropdown';

const COLORS = ['#059669', '#0284c7', '#d97706', '#7c3aed', '#ec4899'];

const CANDIDATE_PHOTOS = {
  'peter obi': '/peter_obi.jpg',
  'tinubu': '/tinubu.jpg',
  'atiku': '/atiku.jpg'
};

const getCandidatePhoto = (name, logoUrl) => {
  if (!name) return '/peter_obi.jpg';
  const lower = name.toLowerCase();
  if (lower.includes('peter obi')) return '/peter_obi.jpg';
  if (lower.includes('tinubu')) return '/tinubu.jpg';
  if (lower.includes('atiku')) return '/atiku.jpg';
  return logoUrl || '/peter_obi.jpg';
};

export default function LeaderboardChart({ candidates = [], isSunlightMode, selectedStateFilter, setSelectedStateFilter }) {
  const activeState = selectedStateFilter || 'All Nigeria';

  // Guarantee Peter Obi shows NDC on frontend and correct photo mapping
  const processedCandidates = candidates.map(c => {
    if (c.name && c.name.toLowerCase().includes('peter obi')) {
      return {
        ...c,
        party: 'NDC (National Democratic Congress)',
        logoUrl: '/peter_obi.jpg'
      };
    }
    if (c.name && c.name.toLowerCase().includes('tinubu')) {
      return { ...c, logoUrl: '/tinubu.jpg' };
    }
    if (c.name && c.name.toLowerCase().includes('atiku')) {
      return { ...c, logoUrl: '/atiku.jpg' };
    }
    return c;
  });

  const getVotes = (c) => (c.votes !== undefined ? c.votes : (c.voteCount || 0));
  const maxVotes = processedCandidates.length > 0
    ? Math.max(...processedCandidates.map(getVotes))
    : 0;
  const topCandidatesCount = maxVotes > 0
    ? processedCandidates.filter(c => getVotes(c) === maxVotes).length
    : 0;

  const chartData = processedCandidates.map((c, idx) => {
    let partyAbbr = c.party ? c.party.split(' ')[0] : `Party ${idx + 1}`;
    if (c.name && c.name.toLowerCase().includes('peter obi')) {
      partyAbbr = 'NDC';
    }

    return {
      name: partyAbbr,
      fullName: c.name,
      votes: getVotes(c),
      percentage: c.percentage || 0
    };
  });

  return (
    <div className="space-y-6">
      {/* Regional Audit View Header & Custom Dropdown */}
      <div className={`p-4 rounded-3xl border-2 flex items-center justify-between flex-wrap gap-4 shadow-xl ${
        isSunlightMode ? 'bg-white border-slate-200 text-slate-900 shadow-slate-200/50' : 'vivid-card-dark border-slate-800 text-white'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
            isSunlightMode ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
          }`}>
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-black tracking-wider text-slate-500">Regional Audit View:</span>
              <span className="bg-emerald-600 text-white text-[11px] px-2.5 py-0.5 rounded-full font-black shadow-sm">
                {activeState === 'All Nigeria' ? 'National Tally' : activeState}
              </span>
            </div>
            <p className={`text-[11px] font-semibold mt-0.5 ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Select any of Nigeria's 36 States + FCT Abuja to filter real-time election results
            </p>
          </div>
        </div>

        {/* Custom Premium Dropdown Component - Centered */}
        <div className="w-full flex justify-center md:w-auto md:justify-end">
          <StateSelectorDropdown
            selectedState={activeState}
            onSelectState={setSelectedStateFilter}
            isSunlightMode={isSunlightMode}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Candidate Leaderboard List */}
        <div className={`lg:col-span-2 rounded-3xl p-6 md:p-8 border-2 shadow-2xl space-y-6 ${
          isSunlightMode ? 'bg-white border-slate-200 text-slate-900' : 'vivid-card-dark border-slate-800 text-white'
        }`}>
          <div className={`flex items-center justify-between gap-2 border-b pb-4 ${
            isSunlightMode ? 'border-slate-200' : 'border-slate-800'
          }`}>
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              {/* Coat of Arms Badge */}
              <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center border-2 shadow-md p-1 overflow-hidden shrink-0 ${
                isSunlightMode ? 'bg-amber-50 border-amber-300 text-amber-700' : 'bg-amber-950 border-amber-800 text-amber-400'
              }`}>
                <img 
                  src="/coat_of_arms.png" 
                  alt="Nigeria Coat of Arms" 
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-base sm:text-xl font-black truncate">Candidate Standing Leaderboard</h3>
                <p className={`text-[11px] sm:text-xs font-medium truncate ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                  {activeState === 'All Nigeria'
                    ? 'Live national presidential vote count & audited percentage distribution'
                    : `Live presidential vote tally for ${activeState} State`}
                </p>
              </div>
            </div>

            <span className="text-[10px] sm:text-xs bg-emerald-600 text-white px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full font-black tracking-wider flex items-center gap-1 sm:gap-1.5 shadow-sm shrink-0">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />
              <span>LIVE TALLY</span>
            </span>
          </div>

          <div className="space-y-6">
            {processedCandidates.map((cand, idx) => {
              const candVotes = getVotes(cand);
              const isTopCandidate = maxVotes > 0 && candVotes === maxVotes;
              const isSoleLeader = isTopCandidate && topCandidatesCount === 1;
              const isTiedForLead = isTopCandidate && topCandidatesCount > 1;

              return (
                <div key={cand.id || idx} className="space-y-2.5">
                  <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Candidate Photo Avatar - Larger & Clearer */}
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border-2 border-emerald-500/50 shadow-md shrink-0 bg-slate-100 dark:bg-slate-800">
                        <img
                          src={getCandidatePhoto(cand.name, cand.logoUrl)}
                          alt={cand.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-black text-sm sm:text-base md:text-lg flex items-center flex-wrap gap-1.5">
                          <span className="truncate">{cand.name}</span>
                          {isSoleLeader && (
                            <span className="text-[10px] sm:text-xs bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0 shadow-sm">
                              {activeState === 'All Nigeria' ? 'NATIONAL LEADER' : `${activeState.toUpperCase()} LEADER`}
                            </span>
                          )}
                          {isTiedForLead && (
                            <span className="text-[10px] sm:text-xs bg-sky-500 text-white px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0 shadow-sm">
                              {activeState === 'All Nigeria' ? 'TIED FOR LEAD' : `TIED FOR ${activeState.toUpperCase()} LEAD`}
                            </span>
                          )}
                        </div>
                        <span className={`text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded-md inline-block mt-0.5 border max-w-full truncate ${
                          isSunlightMode ? 'bg-slate-100 border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-white'
                        }`}>
                          {cand.party}
                        </span>
                      </div>
                    </div>

                  <div className="text-right font-mono shrink-0 ml-auto flex items-center gap-2">
                    <span className="text-xl sm:text-2xl font-black">{ (cand.votes !== undefined ? cand.votes : cand.voteCount || 0).toLocaleString() }</span>
                    <span className={`text-xs sm:text-sm font-black px-2 py-0.5 rounded-lg border ${
                      isSunlightMode
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                        : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                    }`}>
                      {cand.percentage}%
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className={`w-full h-4 rounded-full overflow-hidden p-0.5 border-2 ${
                  isSunlightMode ? 'bg-slate-100 border-slate-300' : 'bg-slate-950 border-slate-800'
                }`}>
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out shadow-md"
                    style={{
                      width: `${Math.max(cand.percentage, 3)}%`,
                      backgroundColor: COLORS[idx % COLORS.length]
                    }}
                  />
                </div>
              </div>
            );
          })}

            {processedCandidates.length === 0 && (
              <p className="text-center text-sm text-slate-500 py-10">No votes recorded yet for {activeState}.</p>
            )}
          </div>
        </div>

        {/* 2. Visual Bar Chart */}
        <div className={`lg:col-span-1 rounded-3xl p-6 md:p-8 border-2 shadow-2xl flex flex-col justify-between ${
          isSunlightMode ? 'bg-white border-slate-200 text-slate-900' : 'vivid-card-dark border-slate-800 text-white'
        }`}>
          <div>
            <h4 className="text-base uppercase font-black tracking-wider mb-1">Vote Share Breakdown</h4>
            <p className={`text-xs font-medium mb-4 ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Comparative Party Distribution ({activeState})
            </p>
          </div>

          <div className="h-64 w-full my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke={isSunlightMode ? "#334155" : "#94a3b8"} fontSize={12} tickLine={false} />
                <YAxis stroke={isSunlightMode ? "#334155" : "#94a3b8"} fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isSunlightMode ? '#ffffff' : '#0f172a',
                    borderColor: '#10b981',
                    borderRadius: '12px',
                    color: isSunlightMode ? '#0f172a' : '#ffffff',
                    fontWeight: 'bold'
                  }}
                  cursor={{ fill: 'rgba(16, 185, 129, 0.1)' }}
                />
                <Bar dataKey="votes" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className={`pt-4 border-t text-[11px] font-bold text-center flex items-center justify-center gap-1.5 ${
            isSunlightMode ? 'border-slate-200 text-slate-500' : 'border-slate-800 text-slate-400'
          }`}>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>Synchronized Real-Time Audit Stream ({activeState})</span>
          </div>
        </div>
      </div>
    </div>
  );
}
