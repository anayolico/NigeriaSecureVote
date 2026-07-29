import React, { useState } from 'react';
import { Search, ShieldCheck, CheckCircle2, AlertCircle, ArrowLeft, Loader2, Vote, Lock, UserX, ArrowRight, KeyRound } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function VoterLookupModal({ onVoterFound, onBack, isSunlightMode }) {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [voter, setVoter] = useState(null);

  const handleLookup = async (e) => {
    e.preventDefault();
    setError(null);
    setVoter(null);

    const cleanInput = identifier.trim();
    if (!cleanInput) {
      setError('Please enter your 11-digit NIN, Phone Number, or Voter VIN.');
      return;
    }

    setLoading(true);

    let foundVoter = null;
    let fetchError = null;

    try {
      const response = await fetch(`${API_BASE_URL}/api/voter/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanInput })
      });

      const data = await response.json();
      if (response.ok && data.voter) {
        foundVoter = data.voter;
      } else {
        fetchError = data.error;
      }
    } catch (err) {
      console.warn('[Offline Mode Warning] Network lookup failed, checking local offline voter cache:', err.message);
    }

    // Fallback to local offline cached_voters if server is offline
    if (!foundVoter) {
      try {
        const cached = JSON.parse(localStorage.getItem('cached_voters') || '[]');
        const matched = cached.find(v =>
          (v.nin && v.nin === cleanInput) ||
          (v.voterCardNo && v.voterCardNo === cleanInput) ||
          (v.phoneNumber && v.phoneNumber === cleanInput)
        );

        if (matched) {
          foundVoter = { ...matched };

          // Cross-reference offline_vote_queue to check if an offline vote is pending for this voter
          const queue = JSON.parse(localStorage.getItem('offline_vote_queue') || '[]');
          const pendingVote = queue.find(item => item.nin === matched.nin || item.voterId === matched.id);
          if (pendingVote) {
            foundVoter.hasVoted = true;
          }
        }
      } catch (cacheErr) {
        console.error('Error querying local cached voters:', cacheErr);
      }
    }

    setLoading(false);

    if (foundVoter) {
      setVoter(foundVoter);
    } else {
      setError(fetchError || 'No registered Voter Card was found matching your details. Please check and try again.');
    }
  };

  return (
    <div className={`w-full max-w-lg mx-auto rounded-3xl p-6 md:p-8 border-2 shadow-2xl space-y-6 animate-fade-in ${
      isSunlightMode
        ? 'bg-white border-cyan-600 text-slate-900'
        : 'vivid-card-dark border-cyan-500/30 bg-slate-900/90 text-white'
    }`}>
      {/* Top Bar */}
      <div className={`flex items-center justify-between gap-2 border-b pb-4 ${
        isSunlightMode ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold transition cursor-pointer px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl shrink-0 ${
            isSunlightMode
              ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
              : 'text-slate-300 bg-slate-800/80 hover:bg-slate-800'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Back to Main</span>
        </button>

        <div className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-black px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-full border shrink-0 ${
          isSunlightMode
            ? 'bg-cyan-100 border-cyan-300 text-cyan-800'
            : 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300'
        }`}>
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500 shrink-0" />
          <span>Voter Verification</span>
        </div>
      </div>

      <div className="text-center space-y-2">
        <h2 className={`text-2xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
          Voter Identity Verification
        </h2>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border-2 border-rose-500/40 rounded-2xl flex items-start gap-3 text-rose-600 text-xs">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
          <div>
            <p className="font-extrabold text-rose-600">Verification Alert</p>
            <p className="mt-0.5 font-medium">{error}</p>
          </div>
        </div>
      )}

      {/* Input Form */}
      {!voter ? (
        <form onSubmit={handleLookup} className="space-y-6">
          <div className="space-y-2">
            <label className={`text-xs font-black uppercase tracking-wider block ${
              isSunlightMode ? 'text-slate-800' : 'text-slate-200'
            }`}>
              Enter Your NIN, Phone Number, or VIN
            </label>
            <div className="relative">
              <input
                type="text"
                maxLength={20}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value.replace(/[^0-9a-zA-Z-]/g, ''))}
                placeholder="e.g. 74829103849, 08031234567, or VIN-784920"
                required
                className={`w-full px-5 py-4 rounded-2xl text-center tracking-wider font-mono text-base font-bold transition border-2 focus:outline-none pr-12 ${
                  identifier.trim().length > 0 && identifier.trim().length < 6
                    ? isSunlightMode ? 'bg-rose-50 border-rose-500 text-rose-900 focus:border-rose-600 animate-shake' : 'bg-rose-950/80 border-rose-500 text-rose-100 focus:border-rose-400 animate-shake'
                    : identifier.trim().length >= 6
                    ? isSunlightMode ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-black focus:border-emerald-700' : 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-black focus:border-emerald-400'
                    : isSunlightMode
                    ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-cyan-600 focus:bg-white shadow-inner'
                    : 'bg-slate-950 border-slate-700 text-white placeholder-slate-600 focus:border-cyan-400'
                }`}
              />
              {identifier.trim().length >= 6 && (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 absolute right-4 top-4 shrink-0" />
              )}
              {identifier.trim().length > 0 && identifier.trim().length < 6 && (
                <AlertCircle className="w-5 h-5 text-rose-500 absolute right-4 top-4 shrink-0" />
              )}
            </div>
            {identifier.trim().length > 0 && identifier.trim().length < 6 && (
              <p className="text-[10px] font-bold text-rose-500 text-center mt-1">
                Must be an 11-digit NIN, 10/11-digit Phone, or VIN (at least 6 characters)
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !identifier.trim()}
            className="w-full py-4 px-6 bg-gradient-to-r from-cyan-600 via-teal-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition duration-200 flex items-center justify-center gap-2 shadow-xl shadow-cyan-600/30 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-white" />
                <span>Verifying Your Details...</span>
              </>
            ) : (
              <>
                <span>Verify Identity & Continue</span>
              </>
            )}
          </button>
        </form>
      ) : (
        /* Voter Profile Confirmation */
        <div className="space-y-6">
          <div className={`p-4 rounded-2xl border-2 space-y-4 ${
            isSunlightMode ? 'bg-slate-50 border-cyan-200 text-slate-900' : 'bg-slate-950 border-slate-800 text-white'
          }`}>
            <div className="flex items-center gap-4">
              <img
                src={voter.photoUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80'}
                alt={voter.fullName}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-cyan-500 shrink-0 shadow-md"
              />
              <div className="space-y-1">
                <p className="text-lg font-black">{voter.fullName}</p>
                <p className="text-xs font-mono font-extrabold text-cyan-600 dark:text-cyan-400">VIN: {voter.voterCardNo}</p>
                <p className="text-xs font-medium opacity-80">NIN: {voter.nin} • {voter.state} State</p>
              </div>
            </div>
          </div>

          {/* Condition 1: Already Voted -> Block */}
          {voter.hasVoted ? (
            <div className="p-5 bg-rose-500/10 border-2 border-rose-500/50 rounded-2xl text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-inner">
                <UserX className="w-7 h-7" />
              </div>
              <h4 className="text-lg font-black text-rose-600 dark:text-rose-300">Vote Already Recorded!</h4>
              <p className={`text-xs leading-relaxed font-medium ${
                isSunlightMode ? 'text-slate-700' : 'text-slate-300'
              }`}>
                A vote has already been submitted for NIN <span className="font-mono font-bold text-rose-600 dark:text-rose-400">{voter.nin}</span>. To ensure fair elections, each registered citizen is allowed to vote exactly once.
              </p>
              <button
                onClick={() => setVoter(null)}
                className={`mt-2 px-5 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                  isSunlightMode ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                Try Another NIN Lookup
              </button>
            </div>
          ) : !voter.isApproved ? (
            /* Condition 2: Not Approved -> Block */
            <div className="p-5 bg-amber-500/10 border-2 border-amber-500/50 rounded-2xl text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-inner">
                <Lock className="w-7 h-7" />
              </div>
              <h4 className="text-lg font-black text-amber-700 dark:text-amber-300">Verification Pending</h4>
              <p className={`text-xs font-medium ${isSunlightMode ? 'text-slate-700' : 'text-slate-300'}`}>
                Your Voter Card is currently being verified by the election system. Please wait a few moments and try again.
              </p>
            </div>
          ) : (
            /* Condition 3: Approved & Not Voted -> Proceed to Ballot */
            <div className="space-y-4">
              <div className="p-3.5 bg-emerald-500/15 border-2 border-emerald-500/40 rounded-xl text-center text-xs text-emerald-800 dark:text-emerald-300 font-extrabold">
                ✓ Identity Verified: You are eligible to vote
              </div>

              <button
                onClick={() => onVoterFound(voter)}
                className="w-full py-4 px-6 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition duration-200 flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 cursor-pointer"
              >
                <Vote className="w-5 h-5 text-amber-300" />
                <span>Proceed to Candidate Ballot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
