import React, { useState, useEffect } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import RegistrationForm from './components/RegistrationForm';
import VoterIdCard from './components/VoterIdCard';
import VoterLookupModal from './components/VoterLookupModal';
import VotingBallot from './components/VotingBallot';
import { ShieldCheck, CheckCircle2, RefreshCw, Sun, Moon, ExternalLink, Copy, Check, Smartphone, Download } from 'lucide-react';
import { DASHBOARD_URL, API_BASE_URL } from './config';

const MOCK_VOTER = {
  id: 'voter-demo-001',
  nin: '10293847561',
  fullName: 'Chidubem Alexander Okonkwo',
  dob: '1998-05-22',
  gender: 'Male',
  state: 'Lagos',
  photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
  voterCardNo: 'VIN-784920',
  token: 'SEC-K3PV-5S7Z-K9ZU-0IXG',
  isApproved: true,
  hasVoted: false
};

const MOCK_RECEIPT = {
  voteId: 'SEC-VOTE-98472-89231',
  candidate: 'NDC (National Democratic Congress)',
  votedAt: new Date().toISOString()
};

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const [voter, setVoter] = useState(null);
  const [token, setToken] = useState(null);
  const [voteReceipt, setVoteReceipt] = useState(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [isSunlightMode, setIsSunlightMode] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [offlineVotesCount, setOfflineVotesCount] = useState(0);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Register PWA Service Worker & Handle Install Prompt
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => console.log('[PWA Service Worker] Registered:', reg.scope))
        .catch((err) => console.warn('[PWA Service Worker Warning]:', err));
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Auto-Sync Offline Votes and Voter Registry on Network Reconnection / App Visibility
    const handleOnlineStatus = () => {
      console.log('[PWA Network Status] Device is online! Flushing offline vote queue & syncing registry...');
      flushOfflineVotes();
      syncRegisteredVoters();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        console.log('[PWA Visibility] App brought to foreground. Checking offline queue...');
        flushOfflineVotes();
        syncRegisteredVoters();
      }
    };

    window.addEventListener('online', handleOnlineStatus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Initial sync & queue check
    checkOfflineQueue();
    if (navigator.onLine) {
      flushOfflineVotes();
      syncRegisteredVoters();
    }

    // Periodic 5-second background sync interval
    const syncInterval = setInterval(() => {
      if (navigator.onLine) {
        flushOfflineVotes();
      }
    }, 5000);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('online', handleOnlineStatus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(syncInterval);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) {
      alert('To install Nigeria SecureVote App on your phone: Tap your browser menu (⋮ or Share) and select "Add to Home Screen".');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('[PWA Install] User accepted the PWA installation');
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  const syncRegisteredVoters = async () => {
    if (!navigator.onLine) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/voter/all-registered`);
      if (res.ok) {
        const data = await res.json();
        if (data.voters) {
          localStorage.setItem('cached_voters', JSON.stringify(data.voters));
          console.log(`[PWA Voter Sync] Synced ${data.voters.length} registered voter(s) to offline storage.`);
        }
      }
    } catch (err) {
      console.warn('[PWA Voter Sync Warning] Could not fetch voters for offline cache:', err.message);
    }
  };

  const checkOfflineQueue = () => {
    try {
      const queue = JSON.parse(localStorage.getItem('offline_vote_queue') || '[]');
      setOfflineVotesCount(queue.length);
    } catch (e) {
      console.error('Error checking offline queue:', e);
    }
  };

  const flushOfflineVotes = async () => {
    try {
      const queue = JSON.parse(localStorage.getItem('offline_vote_queue') || '[]');
      if (queue.length === 0) return;

      console.log(`[PWA Auto-Sync] Attempting to sync ${queue.length} offline vote(s)...`);
      const remainingQueue = [];
      let syncedAny = false;

      for (const item of queue) {
        try {
          const res = await fetch(`${API_BASE_URL}/api/voter/vote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              voterId: item.voterId,
              nin: item.nin,
              candidateId: item.candidateId
            })
          });
          const resData = await res.json().catch(() => ({}));
          
          if (res.ok || res.status === 409) { // 409 means already voted on server
            console.log(`[PWA Auto-Sync SUCCESS] Synced vote for voter NIN: ${item.nin || item.voterId}`);
            syncedAny = true;

            // Mark voter as hasVoted: true in local cached_voters
            try {
              const cached = JSON.parse(localStorage.getItem('cached_voters') || '[]');
              const updatedCache = cached.map(v => {
                if ((item.nin && v.nin === item.nin) || (item.voterId && v.id === item.voterId)) {
                  return { ...v, hasVoted: true };
                }
                return v;
              });
              localStorage.setItem('cached_voters', JSON.stringify(updatedCache));
            } catch (cacheErr) {
              console.error('Error updating local cached voters on sync:', cacheErr);
            }
          } else {
            console.warn(`[PWA Auto-Sync Warning] Vote sync returned status ${res.status}: ${resData.error || 'Failed'}`);
            remainingQueue.push(item);
          }
        } catch (err) {
          console.warn(`[PWA Auto-Sync Warning] Server unreachable during sync: ${err.message}`);
          remainingQueue.push(item);
        }
      }

      localStorage.setItem('offline_vote_queue', JSON.stringify(remainingQueue));
      setOfflineVotesCount(remainingQueue.length);

      if (syncedAny) {
        syncRegisteredVoters();
      }
    } catch (e) {
      console.error('Error syncing offline votes:', e);
    }
  };

  const handleSelectRegister = () => {
    navigateTo('/register');
  };

  const handleSelectVote = () => {
    navigateTo('/lookup');
  };

  const handleRegistered = (voterData, issuedToken) => {
    setVoter(voterData);
    setToken(issuedToken);
    navigateTo('/card');
  };

  const handleVoterFoundInLookup = (voterData) => {
    setVoter(voterData);
    navigateTo('/ballot');
  };

  const handleVoteSuccess = (receiptData) => {
    setVoteReceipt(receiptData);
    setVoter(prev => ({ ...prev, hasVoted: true }));
    navigateTo('/receipt');
  };

  const handleReset = () => {
    navigateTo('/');
  };

  const copyReceiptHash = () => {
    if (voteReceipt?.voteId) {
      navigator.clipboard.writeText(voteReceipt.voteId);
      setCopiedReceipt(true);
      setTimeout(() => setCopiedReceipt(false), 2000);
    }
  };

  // Determine active component based on URL Path
  const getActiveView = () => {
    switch (currentPath) {
      case '/register':
        return (
          <RegistrationForm
            onRegistered={handleRegistered}
            onBack={() => navigateTo('/')}
            isSunlightMode={isSunlightMode}
          />
        );
      case '/card':
      case '/voter-card':
        if (!voter) {
          return (
            <VoterLookupModal
              onVoterFound={handleVoterFoundInLookup}
              onBack={() => navigateTo('/')}
              isSunlightMode={isSunlightMode}
            />
          );
        }
        return (
          <VoterIdCard
            voter={voter}
            token={token || voter.token}
            onReturnHome={() => navigateTo('/')}
            isSunlightMode={isSunlightMode}
          />
        );
      case '/lookup':
        return (
          <VoterLookupModal
            onVoterFound={handleVoterFoundInLookup}
            onBack={() => navigateTo('/')}
            isSunlightMode={isSunlightMode}
          />
        );
      case '/ballot':
        if (!voter) {
          return (
            <VoterLookupModal
              onVoterFound={handleVoterFoundInLookup}
              onBack={() => navigateTo('/')}
              isSunlightMode={isSunlightMode}
            />
          );
        }
        return (
          <VotingBallot
            voter={voter}
            onVoteSuccess={handleVoteSuccess}
            onBack={() => navigateTo('/')}
            isSunlightMode={isSunlightMode}
          />
        );
      case '/receipt':
        return (
          <div className={`w-full max-w-md mx-auto rounded-3xl p-6 sm:p-8 border-2 text-center space-y-6 shadow-2xl animate-fade-in ${
            isSunlightMode
              ? 'bg-white border-emerald-600 text-slate-900'
              : 'vivid-card-dark border-emerald-500/40 bg-slate-900 text-white'
          }`}>
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-500/20 border-4 border-emerald-500 rounded-full flex items-center justify-center mx-auto text-emerald-500 animate-bounce shadow-xl">
              <CheckCircle2 className="w-10 h-10 sm:w-12 sm:h-12" />
            </div>

            <div>
              <h2 className={`text-xl sm:text-2xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
                Vote Cast & Verified!
              </h2>
              <p className={`text-xs mt-1 font-semibold ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                Your Vote Has Been Recorded & Verified
              </p>
            </div>

            <div className={`p-4 rounded-2xl border-2 text-left space-y-2 text-xs font-mono ${
              isSunlightMode ? 'bg-slate-50 border-slate-200 text-slate-900' : 'bg-slate-950 border-slate-800 text-white'
            }`}>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans font-bold">VOTER VIN:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{(voter || MOCK_VOTER).voterCardNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans font-bold">CITIZEN NIN:</span>
                <span className="font-bold">{(voter || MOCK_VOTER).nin}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans font-bold">CANDIDATE:</span>
                <span className="font-black text-emerald-700 dark:text-emerald-300">{(voteReceipt || MOCK_RECEIPT).candidate}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-sans font-bold">RECEIPT ID:</span>
                <button
                  onClick={copyReceiptHash}
                  className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>{(voteReceipt || MOCK_RECEIPT).voteId?.substring(0, 12)}...</span>
                  {copiedReceipt ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans font-bold">STATUS:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-black">SECURE & COUNTED</span>
              </div>
            </div>

            <a
              href={DASHBOARD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Live Audit Dashboard</span>
            </a>

            <button
              onClick={() => navigateTo('/')}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer ${
                isSunlightMode ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              <RefreshCw className="w-4 h-4" />
              <span>Return to Portal Home</span>
            </button>
          </div>
        );
      case '/':
      default:
        return (
          <WelcomeScreen
            onSelectRegister={handleSelectRegister}
            onSelectVote={handleSelectVote}
            isSunlightMode={isSunlightMode}
          />
        );
    }
  };

  return (
    <div className={`min-h-screen flex flex-col justify-between p-3 sm:p-6 md:p-8 font-sans transition-colors duration-300 ${
      isSunlightMode ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'
    }`}>
      {/* Top Navigation Header */}
      <header className="max-w-4xl w-full mx-auto py-3 mb-6 border-b transition-colors border-emerald-500/20">
        <div className="flex items-center justify-between">
          <button
            onClick={handleReset}
            className="flex items-center gap-2.5 text-left focus:outline-none cursor-pointer group"
          >
            <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center border-2 transition-transform group-hover:scale-105 shadow-md overflow-hidden ${
              isSunlightMode
                ? 'bg-emerald-600 border-emerald-700 text-white'
                : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-400'
            }`}>
              <img src="/logo.png" alt="Nigeria SecureVote Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <h1 className={`text-base sm:text-xl font-black tracking-tight ${
                isSunlightMode ? 'text-slate-900' : 'text-white'
              }`}>
                Nigeria SecureVote
              </h1>
              <p className={`text-[10px] sm:text-xs font-semibold ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                INEC Central E-Voting Ingestion Portal 2026
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {/* PWA Install Button */}
            <button
              onClick={handleInstallApp}
              className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl font-black text-[11px] sm:text-xs flex items-center gap-1.5 border shadow-xs cursor-pointer transition ${
                isSunlightMode
                  ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                  : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
              }`}
              title="Install Nigeria SecureVote App on your phone"
            >
              <Smartphone className="w-4 h-4 text-emerald-300" />
              <span className="hidden sm:inline">Install App</span>
            </button>

            {/* Theme Switcher */}
            <button
              onClick={() => setIsSunlightMode(!isSunlightMode)}
              className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl font-black text-[11px] sm:text-xs flex items-center gap-1.5 border shadow-xs cursor-pointer transition ${
                isSunlightMode
                  ? 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
                  : 'bg-slate-900 border-slate-700 text-amber-400 hover:bg-slate-800'
              }`}
              title="Toggle Sunlight vs Night Mode"
            >
              {isSunlightMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-600" />
                  <span className="hidden sm:inline">Sunlight</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-cyan-400" />
                  <span className="hidden sm:inline">Cyber Night</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Offline Votes Pending Sync Banner */}
        {offlineVotesCount > 0 && (
          <div className="mt-3 p-2.5 px-4 rounded-2xl bg-amber-500/15 border-2 border-amber-500/40 text-amber-900 dark:text-amber-300 flex items-center justify-between gap-2 text-xs font-bold animate-pulse shadow-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping"></span>
              <span>Offline Queue: <span className="font-mono font-black text-amber-600 dark:text-amber-400">{offlineVotesCount}</span> vote(s) pending database sync</span>
            </div>
            <button
              onClick={flushOfflineVotes}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[11px] font-black uppercase tracking-wider transition cursor-pointer shrink-0 shadow-xs"
            >
              Sync Now ⚡
            </button>
          </div>
        )}
      </header>

      {/* Main Content View Container */}
      <main className="max-w-4xl w-full mx-auto my-auto py-2 sm:py-4">
        {getActiveView()}
      </main>

      {/* Footer */}
      <footer className={`max-w-4xl w-full mx-auto py-3 text-center text-[11px] sm:text-xs font-bold border-t mt-4 ${
        isSunlightMode ? 'border-slate-200 text-slate-500' : 'border-slate-900 text-slate-500'
      }`}>
        Nigeria SecureVote &copy; 2026 INEC Hybrid Election Protocol. Cryptographic E-Voting Architecture.
      </footer>
    </div>
  );
}
