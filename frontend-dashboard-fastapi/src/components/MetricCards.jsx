import React from 'react';
import { Users, Vote, Percent, Activity, ShieldCheck, Zap, Clock } from 'lucide-react';

export default function MetricCards({ data, wsConnected, isSunlightMode }) {
  const accredited = data?.totalAccreditedVoters || 0;
  const votesCast = data?.totalVotesCast || 0;
  const turnout = data?.turnoutPercentage || (accredited > 0 ? ((votesCast / accredited) * 100).toFixed(1) : 0.0);
  const pending = data?.pendingVoters !== undefined ? data.pendingVoters : Math.max(accredited - votesCast, 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Accredited Voters */}
      <div className={`rounded-2xl p-6 border-2 transition-all duration-300 flex items-center justify-between shadow-xl ${
        isSunlightMode
          ? 'bg-white border-slate-200 text-slate-900 shadow-slate-200/50'
          : 'vivid-card-dark border-slate-800 text-white'
      }`}>
        <div>
          <span className={`text-xs uppercase font-black tracking-wider block ${
            isSunlightMode ? 'text-slate-500' : 'text-slate-400'
          }`}>
            Accredited Voters
          </span>
          <h3 className="text-3xl font-black mt-1 font-mono tracking-tight">
            {accredited.toLocaleString()}
          </h3>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-extrabold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Citizen Registry</span>
          </p>
        </div>

        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 shrink-0 shadow-md ${
          isSunlightMode ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
        }`}>
          <Users className="w-7 h-7" />
        </div>
      </div>

      {/* 2. Total Votes Cast */}
      <div className={`rounded-2xl p-6 border-2 transition-all duration-300 flex items-center justify-between shadow-xl ${
        isSunlightMode
          ? 'bg-white border-emerald-500 text-slate-900 shadow-emerald-500/10'
          : 'vivid-card-dark border-emerald-500/40 text-white'
      }`}>
        <div>
          <span className={`text-xs uppercase font-black tracking-wider block ${
            isSunlightMode ? 'text-slate-500' : 'text-slate-400'
          }`}>
            Total Votes Cast
          </span>
          <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono tracking-tight">
            {votesCast.toLocaleString()}
          </h3>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-extrabold flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" />
            <span>Official Votes Counted</span>
          </p>
        </div>

        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 shrink-0 shadow-md ${
          isSunlightMode ? 'bg-emerald-600 border-emerald-700 text-white' : 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
        }`}>
          <Vote className="w-7 h-7" />
        </div>
      </div>

      {/* 3. Turnout Percentage */}
      <div className={`rounded-2xl p-6 border-2 transition-all duration-300 flex items-center justify-between shadow-xl ${
        isSunlightMode
          ? 'bg-white border-cyan-500 text-slate-900 shadow-cyan-500/10'
          : 'vivid-card-dark border-cyan-500/40 text-white'
      }`}>
        <div>
          <span className={`text-xs uppercase font-black tracking-wider block ${
            isSunlightMode ? 'text-slate-500' : 'text-slate-400'
          }`}>
            Voter Turnout %
          </span>
          <h3 className="text-3xl font-black text-cyan-600 dark:text-cyan-400 mt-1 font-mono tracking-tight">
            {turnout}%
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-bold flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>{pending.toLocaleString()} Voters Pending</span>
          </p>
        </div>

        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 shrink-0 shadow-md ${
          isSunlightMode ? 'bg-cyan-600 border-cyan-700 text-white' : 'bg-cyan-500/20 border-cyan-400 text-cyan-400'
        }`}>
          <Percent className="w-7 h-7" />
        </div>
      </div>

      {/* 4. Live Audit Engine Status */}
      <div className={`rounded-2xl p-6 border-2 transition-all duration-300 flex items-center justify-between shadow-xl ${
        isSunlightMode
          ? 'bg-white border-slate-200 text-slate-900'
          : 'vivid-card-dark border-slate-800 text-white'
      }`}>
        <div>
          <span className={`text-xs uppercase font-black tracking-wider block ${
            isSunlightMode ? 'text-slate-500' : 'text-slate-400'
          }`}>
            Live Audit Engine
          </span>
          <div className="flex items-center gap-2 mt-2">
            <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/50" />
            <h4 className="text-sm font-black font-mono">
              {wsConnected ? 'LIVE STREAM ACTIVE' : 'DIRECT SYNC ACTIVE'}
            </h4>
          </div>
          <p className={`text-[11px] font-bold mt-1 ${isSunlightMode ? 'text-slate-500' : 'text-slate-400'}`}>
            Automated Real-Time Audit
          </p>
        </div>

        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 shrink-0 shadow-md ${
          isSunlightMode ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
        }`}>
          <Activity className="w-7 h-7" />
        </div>
      </div>
    </div>
  );
}
