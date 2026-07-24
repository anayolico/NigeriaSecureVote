import React, { useState, useEffect, useRef } from 'react';
import MetricCards from './components/MetricCards';
import LeaderboardChart from './components/LeaderboardChart';
import TickerFeed from './components/TickerFeed';
import { ShieldCheck, Radio, RefreshCw, Sun, Moon } from 'lucide-react';
import { FASTAPI_BASE_URL, WS_BASE_URL, NODE_API_BASE_URL } from './config';

export default function App() {
  const [data, setData] = useState({
    status: 'CONNECTING',
    totalAccreditedVoters: 0,
    totalVotesCast: 0,
    turnoutPercentage: 0.0,
    pendingVoters: 0,
    candidates: [],
    recentReceipts: []
  });
  const [wsConnected, setWsConnected] = useState(false);
  const [isSunlightMode, setIsSunlightMode] = useState(true);
  const [selectedStateFilter, setSelectedStateFilter] = useState('All Nigeria');
  const selectedStateFilterRef = useRef(selectedStateFilter);
  const wsRef = useRef(null);

  useEffect(() => {
    selectedStateFilterRef.current = selectedStateFilter;
  }, [selectedStateFilter]);

  useEffect(() => {
    if (isSunlightMode) {
      document.body.classList.add('sunlight-mode');
      document.body.classList.remove('dark-mode');
    } else {
      document.body.classList.add('dark-mode');
      document.body.classList.remove('sunlight-mode');
    }
  }, [isSunlightMode]);

  // Initial fetch from REST API when state filter changes to guarantee immediate rendering from database
  useEffect(() => {
    fetchSnapshotFallback(selectedStateFilter);
  }, [selectedStateFilter]);

  // WebSocket Connection Lifecycle & Automatic Reconnect
  useEffect(() => {
    connectWebSocket();

    // Fallback polling every 2s to ensure data is always fresh
    const interval = setInterval(() => {
      fetchSnapshotFallback(selectedStateFilterRef.current);
    }, 2000);

    return () => {
      clearInterval(interval);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [justRefreshed, setJustRefreshed] = useState(false);

  const fetchSnapshotFallback = async (overrideState) => {
    try {
      const stateToFetch = overrideState !== undefined ? overrideState : selectedStateFilterRef.current;
      const stateParam = stateToFetch && stateToFetch !== 'All Nigeria' ? `?state=${encodeURIComponent(stateToFetch)}` : '';
      const cacheBust = stateParam ? `${stateParam}&t=${Date.now()}` : `?t=${Date.now()}`;
      
      // 1. Try FastAPI endpoint first
      let res = await fetch(`${FASTAPI_BASE_URL}/api/live-snapshot${cacheBust}`).catch(() => null);
      
      // 2. If FastAPI is offline, fallback to Node API
      if (!res || !res.ok) {
        res = await fetch(`${NODE_API_BASE_URL}/api/candidates${cacheBust}`).catch(() => null);
      }

      if (res && res.ok) {
        const json = await res.json();
        if (json.candidates) {
          setData(json);
        }
      }
    } catch (err) {
      console.warn('[Snapshot Fallback Notice]:', err.message);
    }
  };

  const connectWebSocket = () => {
    try {
      console.log(`[WebSocket Audit Stream] Connecting to ${WS_BASE_URL}...`);
      const ws = new WebSocket(WS_BASE_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WebSocket Audit Stream] Connected.');
        setWsConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          const currentState = selectedStateFilterRef.current;
          // Only accept incoming broadcast if user is in 'All Nigeria' mode,
          // OR if the broadcast explicitly matches the currently selected state.
          if (currentState === 'All Nigeria' || (parsed.selectedState && parsed.selectedState === currentState)) {
            if (parsed.candidates) {
              setData(parsed);
            }
          }
        } catch (err) {
          console.error('[WebSocket Message Error]:', err);
        }
      };

      ws.onerror = (error) => {
        console.warn('[WebSocket Stream Notice]:', error);
        setWsConnected(false);
      };

      ws.onclose = () => {
        console.log('[WebSocket Stream] Connection closed. Retrying in 3s...');
        setWsConnected(false);
        setTimeout(() => {
          connectWebSocket();
        }, 3000);
      };
    } catch (err) {
      console.warn('[WebSocket Exception]:', err);
      setWsConnected(false);
    }
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchSnapshotFallback(selectedStateFilterRef.current);
    
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send('ping');
      } catch (e) {}
    } else {
      connectWebSocket();
    }

    setTimeout(() => {
      setIsRefreshing(false);
      setJustRefreshed(true);
      setTimeout(() => setJustRefreshed(false), 1500);
    }, 500);
  };

  // Filter receipts by selected state if active
  const filteredReceipts = (selectedStateFilter && selectedStateFilter !== 'All Nigeria')
    ? (data.recentReceipts || []).filter(r => r.state === selectedStateFilter)
    : (data.recentReceipts || []);

  return (
    <div className={`min-h-screen flex flex-col justify-between p-4 md:p-8 font-sans transition-colors duration-300 ${
      isSunlightMode ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'
    }`}>
      <div className="max-w-7xl w-full mx-auto space-y-6">
        {/* Header */}
        <header className={`py-4 border-b transition-colors space-y-4 md:space-y-0 md:flex md:items-center md:justify-between gap-4 ${
          isSunlightMode ? 'border-emerald-200' : 'border-emerald-500/20'
        }`}>
          {/* Left Brand Title */}
          <div className="flex items-start sm:items-center gap-3">
            <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center border-2 shadow-md overflow-hidden shrink-0 ${
              isSunlightMode ? 'bg-emerald-600 border-emerald-700 text-white' : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-400'
            }`}>
              <img src="/logo.png" alt="Nigeria SecureVote Logo" className="w-full h-full object-cover" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center flex-wrap gap-2">
                <h1 className={`text-lg sm:text-2xl md:text-3xl font-black tracking-tight ${
                  isSunlightMode ? 'text-slate-900' : 'text-white'
                }`}>
                  Nigeria SecureVote
                </h1>
                <span className="text-[10px] sm:text-xs bg-emerald-600 text-white font-extrabold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full shadow-sm">
                  Live Audit Dashboard
                </span>
              </div>
              <p className={`text-[11px] sm:text-xs font-semibold ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
                Real-Time Election Audit Feed & Verified National Results Tracker
              </p>
            </div>
          </div>

          {/* Right Action & Status Bar - Mobile: 3-col Grid, Desktop: Compact Right-Aligned Row */}
          <div className="grid grid-cols-3 md:flex md:items-center gap-1.5 sm:gap-3 w-full md:w-auto shrink-0">
            {/* 1. Refresh Button */}
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className={`w-full md:w-auto px-2.5 sm:px-4 py-2 rounded-2xl text-[11px] sm:text-xs font-black flex items-center justify-center gap-1.5 border shadow-sm transition cursor-pointer shrink-0 ${
                justRefreshed
                  ? 'bg-emerald-600 border-emerald-700 text-white'
                  : isSunlightMode
                  ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 active:scale-95'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 active:scale-95'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${justRefreshed ? 'text-white' : 'text-emerald-500'} ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="truncate">{justRefreshed ? 'Updated!' : isRefreshing ? 'Refreshing...' : 'Refresh Results'}</span>
            </button>

            {/* 2. Sunlight / Cyber Night Theme Toggle */}
            <button
              onClick={() => setIsSunlightMode(!isSunlightMode)}
              className={`w-full md:w-auto px-2.5 sm:px-3.5 py-2 rounded-2xl font-black text-[11px] sm:text-xs flex items-center justify-center gap-1.5 border shadow-sm cursor-pointer transition shrink-0 ${
                isSunlightMode
                  ? 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
                  : 'bg-slate-900 border-slate-700 text-amber-400 hover:bg-slate-800'
              }`}
              title={isSunlightMode ? 'Switch to Cyber Night Mode' : 'Switch to Sunlight Mode'}
            >
              {isSunlightMode ? (
                <>
                  <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 animate-spin-slow shrink-0" />
                  <span className="truncate">Sunlight Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 shrink-0" />
                  <span className="truncate">Cyber Night</span>
                </>
              )}
            </button>

            {/* 3. Status Badge */}
            <div className={`w-full md:w-auto px-2.5 sm:px-4 py-2 rounded-2xl border font-mono font-bold text-[10px] sm:text-xs shadow-sm flex items-center justify-center gap-1.5 shrink-0 ${
              wsConnected
                ? isSunlightMode ? 'bg-emerald-100 border-emerald-300 text-emerald-900' : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
                : isSunlightMode ? 'bg-cyan-100 border-cyan-300 text-cyan-900' : 'bg-cyan-500/20 border-cyan-500/30 text-cyan-300'
            }`}>
              <Radio className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 animate-pulse shrink-0" />
              <span className="truncate">
                {wsConnected ? 'LIVE FEED ACTIVE' : 'DIRECT SYNC ACTIVE'}
              </span>
            </div>
          </div>
        </header>

        {/* Metric Cards Top Row */}
        <MetricCards data={data} wsConnected={wsConnected} isSunlightMode={isSunlightMode} />

        {/* Leaderboard Chart Row with All 36 States Filter */}
        <LeaderboardChart
          candidates={data.candidates}
          isSunlightMode={isSunlightMode}
          selectedStateFilter={selectedStateFilter}
          setSelectedStateFilter={setSelectedStateFilter}
        />

        {/* Ticker Feed Bottom Row */}
        <TickerFeed receipts={filteredReceipts} isSunlightMode={isSunlightMode} />
      </div>

      {/* Footer */}
      <footer className={`max-w-7xl w-full mx-auto py-6 text-center text-xs font-bold border-t mt-8 ${
        isSunlightMode ? 'border-slate-200 text-slate-500' : 'border-slate-900 text-slate-500'
      }`}>
        Nigeria SecureVote Election Audit Protocol &copy; 2026. Cryptographically Verified Real-Time National Stream.
      </footer>
    </div>
  );
}
