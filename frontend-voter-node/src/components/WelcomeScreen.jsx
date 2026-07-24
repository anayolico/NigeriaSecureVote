import React from 'react';
import { UserPlus, Vote, ShieldCheck, CheckCircle2, Lock, ArrowRight, Sparkles, Award, Zap } from 'lucide-react';

export default function WelcomeScreen({ onSelectRegister, onSelectVote, isSunlightMode }) {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 animate-fade-in">
      {/* Hero Welcome Banner */}
      <div className={`rounded-3xl p-8 md:p-12 text-center relative overflow-hidden transition-all duration-300 ${
        isSunlightMode 
          ? 'bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 text-white shadow-2xl border-2 border-emerald-500' 
          : 'vivid-card-dark border border-emerald-500/30 bg-slate-900/90 shadow-2xl'
      }`}>
        {/* Glow ambient spots */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-emerald-400/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-teal-400/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* INEC Official Emblem Badge */}
        <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 text-xs font-extrabold uppercase tracking-widest mb-6 backdrop-blur-md shadow-inner">
          <ShieldCheck className="w-4 h-4 text-emerald-300" />
          <span>INEC Secure Digital Voting Portal 2026</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-6xl font-black tracking-tight leading-tight">
          Federal Republic of Nigeria <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-300 drop-shadow-sm">
            E-Voting Ingestion Portal
          </span>
        </h1>

        <p className={`text-sm md:text-base max-w-2xl mx-auto mt-4 leading-relaxed font-medium ${
          isSunlightMode ? 'text-slate-100' : 'text-slate-300'
        }`}>
          Welcome to the official digital voting portal. Easily register your voter card, verify your NIN details, and cast your vote securely.
        </p>
      </div>

      {/* Action Choice Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Register Voter Card */}
        <button
          onClick={onSelectRegister}
          className={`group text-left p-6 md:p-8 rounded-3xl transition-all duration-300 flex flex-col justify-between cursor-pointer border-2 relative overflow-hidden ${
            isSunlightMode
              ? 'bg-white border-emerald-600 shadow-xl hover:shadow-2xl hover:border-emerald-700 hover:-translate-y-1'
              : 'vivid-card-dark border-emerald-500/30 hover:border-emerald-400 hover:shadow-emerald-500/20 hover:-translate-y-1'
          }`}
        >
          <div>
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-md ${
              isSunlightMode
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-400'
            }`}>
              <UserPlus className="w-8 h-8" />
            </div>

            <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider mb-2 ${
              isSunlightMode ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              First Time Registration
            </span>

            <h2 className={`text-2xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
              Register Voter Card
            </h2>

            <p className={`text-xs md:text-sm mt-3 leading-relaxed font-medium ${
              isSunlightMode ? 'text-slate-600' : 'text-slate-300'
            }`}>
              Enter your 11-digit National Identification Number (NIN) to verify your identity details and generate your official Digital Voter Card.
            </p>
          </div>

          <div className={`mt-8 pt-4 border-t flex items-center justify-between text-xs font-black uppercase tracking-wider ${
            isSunlightMode
              ? 'border-slate-200 text-emerald-700'
              : 'border-slate-800 text-emerald-400'
          }`}>
            <span>Instant NIN Verification</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform text-emerald-500" />
          </div>
        </button>

        {/* Card 2: Cast Your Vote */}
        <button
          onClick={onSelectVote}
          className={`group text-left p-6 md:p-8 rounded-3xl transition-all duration-300 flex flex-col justify-between cursor-pointer border-2 relative overflow-hidden ${
            isSunlightMode
              ? 'bg-white border-cyan-600 shadow-xl hover:shadow-2xl hover:border-cyan-700 hover:-translate-y-1'
              : 'vivid-card-dark border-cyan-500/30 hover:border-cyan-400 hover:shadow-cyan-500/20 hover:-translate-y-1'
          }`}
        >
          <div>
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-md ${
              isSunlightMode
                ? 'bg-cyan-600 text-white'
                : 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-400'
            }`}>
              <Vote className="w-8 h-8" />
            </div>

            <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider mb-2 ${
              isSunlightMode ? 'bg-cyan-100 text-cyan-800' : 'bg-cyan-500/20 text-cyan-300'
            }`}>
              Already Registered
            </span>

            <h2 className={`text-2xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
              Cast Your Vote
            </h2>

            <p className={`text-xs md:text-sm mt-3 leading-relaxed font-medium ${
              isSunlightMode ? 'text-slate-600' : 'text-slate-300'
            }`}>
              Already registered? Enter your NIN or Registered Phone Number for an instant cryptographic handshake and proceed to cast your vote on the digital ballot.
            </p>
          </div>

          <div className={`mt-8 pt-4 border-t flex items-center justify-between text-xs font-black uppercase tracking-wider ${
            isSunlightMode
              ? 'border-slate-200 text-cyan-700'
              : 'border-slate-800 text-cyan-400'
          }`}>
            <span>NIN Security Handshake</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform text-cyan-500" />
          </div>
        </button>
      </div>
    </div>
  );
}
