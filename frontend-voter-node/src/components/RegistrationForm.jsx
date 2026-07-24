import React, { useState } from 'react';
import { Search, ShieldCheck, CheckCircle2, AlertCircle, ArrowLeft, Loader2, Mail, Phone, User, Calendar, MapPin, Sparkles, UserCheck } from 'lucide-react';
import { API_BASE_URL } from '../config';

export default function RegistrationForm({ onRegistered, onBack, isSunlightMode }) {
  const [nin, setNin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [nimcData, setNimcData] = useState(null);
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Fetch credentials from NIMC Database API
  const handleFetchNIN = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanNin = nin.trim();
    if (!cleanNin || cleanNin.length !== 11 || !/^\d+$/.test(cleanNin)) {
      setError('Please enter a valid 11-digit National Identification Number (NIN).');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/voter/fetch-nin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nin: cleanNin })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to retrieve records for this NIN. Please check the number and try again.');
      }

      setNimcData(data.nimcData);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Confirm profile & Register
  const handleConfirmAndRegister = async (e) => {
    e.preventDefault();
    if (!nimcData) return;

    setError(null);

    const trimmedEmail = email.trim();
    const trimmedPhone = phoneNumber.trim();

    // 1. Email format validation
    if (trimmedEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        setError('Please enter a valid email address format (e.g. voter@example.com).');
        return;
      }
    }

    // 2. Phone number format validation (must be 10 or 11 digits)
    if (trimmedPhone) {
      if (!/^\d{10,11}$/.test(trimmedPhone)) {
        setError('Please enter a valid 10 or 11-digit phone number containing only numbers (e.g. 08031234567).');
        return;
      }
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/voter/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nin: nimcData.nin,
          fullName: nimcData.fullName,
          dob: nimcData.dob,
          gender: nimcData.gender,
          state: nimcData.state,
          photoUrl: nimcData.photoUrl,
          email: trimmedEmail || undefined,
          phoneNumber: trimmedPhone || undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Voter card registration could not be completed. Please try again.');
      }

      onRegistered(data.voter, data.token);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`w-full max-w-xl mx-auto rounded-3xl p-6 md:p-10 transition-all duration-300 border-2 shadow-2xl space-y-6 ${
      isSunlightMode
        ? 'bg-white border-emerald-600 shadow-2xl text-slate-900'
        : 'vivid-card-dark border-emerald-500/30 bg-slate-900/90 text-white'
    }`}>
      {/* Top Header Navigation & Stepper */}
      <div className={`flex items-center justify-between gap-2 border-b pb-4 ${
        isSunlightMode ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <button
          onClick={onBack}
          className={`flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-extrabold transition cursor-pointer px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-xl shrink-0 ${
            isSunlightMode
              ? 'text-slate-700 bg-slate-100 hover:bg-slate-200 hover:text-slate-900'
              : 'text-slate-300 bg-slate-800/80 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Back to Main</span>
        </button>

        <div className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-black px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full border shrink-0 ${
          isSunlightMode
            ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
            : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
        }`}>
          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
          <span>{!nimcData ? 'Step 1: Enter NIN' : 'Step 2: Confirm Profile'}</span>
        </div>
      </div>

      {error && (
        <div className="p-3.5 sm:p-4 bg-rose-500/10 border-2 border-rose-500/40 rounded-2xl flex items-start gap-2.5 text-rose-600 text-xs animate-shake">
          <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-rose-500 mt-0.5" />
          <div>
            <p className="font-extrabold text-rose-600 text-xs">Verification Alert</p>
            <p className="mt-0.5 font-medium text-[11px] sm:text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* STEP 1: Enter NIN Form */}
      {!nimcData ? (
        <form onSubmit={handleFetchNIN} className="space-y-6">
          <div className="text-center space-y-1">
            <h2 className={`text-xl sm:text-2xl md:text-3xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
              Enter Your 11-Digit NIN
            </h2>
          </div>

          <div className="space-y-2">
            <label className={`text-xs font-black uppercase tracking-wider block ${
              isSunlightMode ? 'text-slate-800' : 'text-slate-200'
            }`}>
              National Identification Number (NIN)
            </label>

            <div className="relative">
              <input
                type="text"
                maxLength={11}
                value={nin}
                onChange={(e) => setNin(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 74829103849"
                required
                className={`w-full px-4 sm:px-5 py-3.5 sm:py-4 rounded-2xl text-center tracking-widest font-mono text-lg sm:text-xl font-bold transition border-2 focus:outline-none ${
                  isSunlightMode
                    ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white shadow-inner'
                    : 'bg-slate-950 border-slate-700 text-white placeholder-slate-600 focus:border-emerald-400'
                }`}
              />
            </div>

            <p className={`text-[10px] sm:text-[11px] text-center font-medium ${
              isSunlightMode ? 'text-slate-500' : 'text-slate-400'
            }`}>
              Securely verified against the official National Identity Management Commission (NIMC).
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || nin.length !== 11}
            className="w-full py-3.5 sm:py-4 px-5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition duration-200 flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-white" />
                <span>Searching Identity Registry...</span>
              </>
            ) : (
              <span>VERIFY NIN & CONTINUE</span>
            )}
          </button>
        </form>
      ) : (
        /* STEP 2: NIMC Profile Preview & Confirm */
        <form onSubmit={handleConfirmAndRegister} className="space-y-5 sm:space-y-6">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-[11px] sm:text-xs font-black rounded-full border border-emerald-500/30">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Identity Record Match Found</span>
            </div>
            <h2 className={`text-lg sm:text-xl font-black mt-1.5 ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
              Confirm Your Details
            </h2>
            <p className={`text-[11px] sm:text-xs ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Please review your official citizen details fetched from the database below.
            </p>
          </div>

          {/* NIMC Profile Card Preview */}
          <div className={`p-4 sm:p-5 rounded-2xl border-2 space-y-3 ${
            isSunlightMode
              ? 'bg-slate-50 border-emerald-200 text-slate-900 shadow-sm'
              : 'bg-slate-950/90 border-slate-800 text-white'
          }`}>
            <div className="flex items-center gap-3.5 sm:gap-4">
              <img
                src={nimcData.photoUrl}
                alt={nimcData.fullName}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-emerald-500 shadow-lg shrink-0"
              />
              <div className="space-y-1 min-w-0 flex-1">
                <p className="text-base sm:text-lg font-black truncate">{nimcData.fullName}</p>
                <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                  <span>NIN: {nimcData.nin}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] sm:text-[11px] font-bold pt-1">
                  <span className={`px-2 py-0.5 rounded-md border ${
                    isSunlightMode ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}>{nimcData.gender}</span>
                  <span className={`px-2 py-0.5 rounded-md border ${
                    isSunlightMode ? 'bg-white border-slate-300 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}>DOB: {nimcData.dob}</span>
                  <span className={`px-2 py-0.5 rounded-md border ${
                    isSunlightMode ? 'bg-emerald-100 border-emerald-300 text-emerald-800' : 'bg-emerald-950 border-emerald-800 text-emerald-300'
                  }`}>{nimcData.state} State</span>
                </div>
              </div>
            </div>
          </div>

          {/* Optional Contact Inputs */}
          <div className="space-y-3 pt-1">
            <div>
              <label className={`text-[11px] sm:text-xs font-bold mb-1 flex items-center gap-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                <Mail className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Email Address (For Digital Receipts & Updates)</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. voter@example.com"
                className={`w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl text-xs font-medium border-2 focus:outline-none transition ${
                  isSunlightMode
                    ? 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
                    : 'bg-slate-950 border-slate-800 text-white focus:border-emerald-400'
                }`}
              />
            </div>

            <div>
              <label className={`text-[11px] sm:text-xs font-bold mb-1 flex items-center gap-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Phone Number</span>
              </label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 08031234567"
                className={`w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl text-xs font-medium border-2 focus:outline-none transition ${
                  isSunlightMode
                    ? 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
                    : 'bg-slate-950 border-slate-800 text-white focus:border-emerald-400'
                }`}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2.5 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={() => setNimcData(null)}
              className={`w-full sm:w-1/3 py-3 sm:py-3.5 px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider transition cursor-pointer ${
                isSunlightMode
                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              Re-enter NIN
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-2/3 py-3.5 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-50 cursor-pointer text-center whitespace-nowrap"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
                  <span>Generating Voter Card...</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>Confirm & Generate Voter Card</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
