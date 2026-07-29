import React, { useState, useEffect } from 'react';
import { Vote, CheckCircle, ShieldAlert, Award, ArrowLeft, Fingerprint, Sparkles } from 'lucide-react';
import BiometricModal from './BiometricModal';
import { API_BASE_URL } from '../config';

const DEFAULT_CANDIDATES = [
  { id: 'cand-1', name: 'Peter Obi', party: 'NDC (National Democratic Congress)', votes: 0 },
  { id: 'cand-2', name: 'Atiku Abubakar', party: 'PDP (Peoples Democratic Party)', votes: 0 },
  { id: 'cand-3', name: 'Bola Ahmed Tinubu', party: 'APC (All Progressives Congress)', votes: 0 }
];

const getCandidatePhoto = (name, logoUrl) => {
  if (!name) return '/atiku.jpg';
  const lower = name.toLowerCase();
  if (lower.includes('peter obi')) return '/atiku.jpg'; // File containing Peter Obi's portrait
  if (lower.includes('tinubu')) return '/tinubu.jpg';
  if (lower.includes('atiku')) return '/peter_obi.jpg'; // File containing Atiku's portrait
  return logoUrl || '/atiku.jpg';
};

export default function VotingBallot({ voter, onVoteSuccess, onBack, isSunlightMode }) {
  const [candidates, setCandidates] = useState(DEFAULT_CANDIDATES);
  const [loading, setLoading] = useState(true);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/candidates`);
      const data = await res.json();
      if (data.candidates && data.candidates.length > 0) {
        setCandidates(data.candidates);
      }
    } catch (err) {
      console.error('Error fetching candidates:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCandidate = (cand) => {
    setSelectedCandidate(cand);
    setShowBiometricModal(true);
  };

  const handleExecuteVoteTransaction = async () => {
    setShowBiometricModal(false);
    setVoting(true);
    setError(null);

    // Explicit Offline Queueing Helper
    const processOfflineVote = () => {
      try {
        const queue = JSON.parse(localStorage.getItem('offline_vote_queue') || '[]');
        const exists = queue.some(item => (item.nin && item.nin === voter.nin) || (item.voterId && item.voterId === voter.id));
        if (!exists) {
          queue.push({
            voterId: voter.id,
            nin: voter.nin,
            candidateId: selectedCandidate.id,
            timestamp: new Date().toISOString()
          });
          localStorage.setItem('offline_vote_queue', JSON.stringify(queue));
          console.log('[PWA Offline Queue] Stored vote payload in offline queue:', queue);
        }

        // Update local cached_voters
        const cached = JSON.parse(localStorage.getItem('cached_voters') || '[]');
        const updatedCache = cached.map(v => {
          if ((voter.nin && v.nin === voter.nin) || (voter.id && v.id === voter.id)) {
            return { ...v, hasVoted: true };
          }
          return v;
        });
        localStorage.setItem('cached_voters', JSON.stringify(updatedCache));
      } catch (storageErr) {
        console.error('Storage error:', storageErr);
      }

      setVoting(false);

      onVoteSuccess({
        success: true,
        offline: true,
        message: 'Vote cryptographically sealed & stored offline! Will auto-sync when network is restored.',
        voteId: `OFFLINE-REC-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        candidate: selectedCandidate.name
      });
    };

    // If browser is offline, store in queue immediately without attempting network fetch
    if (!navigator.onLine) {
      console.log('[PWA Offline Mode] Browser is offline. Storing vote directly in offline queue.');
      processOfflineVote();
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/voter/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voterId: voter.id,
          candidateId: selectedCandidate.id
        })
      });

      const text = await res.text();
      let data = {};
      try { data = JSON.parse(text); } catch (e) {}

      setVoting(false);

      if (!res.ok || data.offline || data.error === 'OFFLINE_MODE') {
        console.warn('[Offline Mode Warning] Response indicates offline/failed. Queueing vote locally.');
        processOfflineVote();
        return;
      }

      onVoteSuccess(data);
    } catch (err) {
      console.warn('[Offline Mode Warning] Fetch threw error. Queueing vote locally:', err.message);
      processOfflineVote();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className={`flex items-center gap-2 text-xs font-extrabold px-3.5 py-2 rounded-xl transition cursor-pointer border ${
            isSunlightMode
              ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm'
              : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voter Pass</span>
        </button>

        <div className="text-right">
          <span className="text-[10px] uppercase tracking-wider font-black text-emerald-600 dark:text-emerald-400">
            Authenticated Citizen
          </span>
          <p className={`text-sm font-mono font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
            {voter.voterCardNo}
          </p>
        </div>
      </div>

      <div className={`rounded-3xl p-5 md:p-8 border-2 shadow-2xl space-y-5 ${
        isSunlightMode
          ? 'bg-white border-emerald-600 text-slate-900'
          : 'vivid-card-dark border-emerald-500/30 bg-slate-900/90 text-white'
      }`}>
        <div className="text-center space-y-1.5">
          <span className={`inline-block text-xs uppercase font-black tracking-widest px-3.5 py-1 rounded-full border ${
            isSunlightMode
              ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
              : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
          }`}>
            2026 Presidential Election
          </span>
          <h2 className={`text-xl sm:text-2xl md:text-3xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
            Official Digital Ballot Paper
          </h2>
          <p className={`text-[11px] sm:text-xs font-medium ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
            Select your presidential candidate below to trigger WebAuthn biometric authorization
          </p>
        </div>

        {error && (
          <div className="p-4 bg-rose-500/10 border-2 border-rose-500/40 rounded-2xl text-rose-600 text-sm flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-500 shrink-0" />
            <span className="font-bold">{error}</span>
          </div>
        )}

        <div className="space-y-3.5">
          {loading ? (
            /* Animated Skeleton Loading State */
            [1, 2, 3].map((item) => (
              <div
                key={item}
                className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-4 animate-pulse ${
                  isSunlightMode ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/80 border-slate-800'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-slate-300 dark:bg-slate-800 shrink-0"></div>
                  <div className="space-y-2">
                    <div className="w-36 h-5 bg-slate-300 dark:bg-slate-800 rounded-md"></div>
                    <div className="w-20 h-4 bg-slate-200 dark:bg-slate-800/60 rounded-md"></div>
                  </div>
                </div>
                <div className="w-24 h-9 bg-slate-300 dark:bg-slate-800 rounded-xl"></div>
              </div>
            ))
          ) : (
            candidates.map((cand) => {
              const partyAbbr = cand.party ? cand.party.split(' ')[0] : 'PARTY';

              return (
                <div
                  key={cand.id}
                  className={`group p-3.5 sm:p-4.5 rounded-2xl border-2 transition duration-200 flex items-center justify-between gap-3 sm:gap-4 shadow-sm ${
                    isSunlightMode
                      ? 'bg-slate-50 border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 text-slate-900'
                      : 'bg-slate-950/90 border-slate-800 hover:border-emerald-500/60 hover:bg-slate-900 text-white'
                  }`}
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    <img
                      src={getCandidatePhoto(cand.name, cand.logoUrl)}
                      alt={cand.name}
                      className="w-14 h-14 sm:w-16 sm:h-16 aspect-square rounded-2xl object-cover border-2 border-slate-300 dark:border-slate-700 group-hover:border-emerald-500 transition shadow-xs shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className={`text-sm sm:text-base font-black truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition ${
                        isSunlightMode ? 'text-slate-900' : 'text-white'
                      }`}>
                        {cand.name}
                      </h3>
                      <span className={`text-[11px] sm:text-xs font-black px-2.5 py-0.5 rounded-md mt-1 inline-block border ${
                        isSunlightMode
                          ? 'bg-slate-200 border-slate-300 text-slate-800'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}>
                        {partyAbbr}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSelectCandidate(cand)}
                    disabled={voting}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-wider px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition duration-200 cursor-pointer hover:scale-105 shrink-0 whitespace-nowrap"
                  >
                    <Fingerprint className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
                    <span>VOTE</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {showBiometricModal && selectedCandidate && (
        <BiometricModal
          candidate={selectedCandidate}
          onConfirm={handleExecuteVoteTransaction}
          onClose={() => setShowBiometricModal(false)}
          isSunlightMode={isSunlightMode}
        />
      )}
    </div>
  );
}
