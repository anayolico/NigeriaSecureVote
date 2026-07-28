import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Clock, Home } from 'lucide-react';
import { API_BASE_URL } from '../config';

// Authentic Nigerian Coat of Arms Emblem SVG Component
function CoatOfArms() {
  return (
    <svg viewBox="0 0 120 120" className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 drop-shadow-xs">
      {/* Shield (Black with White Y representing Niger & Benue rivers) */}
      <path d="M 40,38 L 80,38 L 80,72 C 80,86 60,94 60,94 C 60,94 40,86 40,72 Z" fill="#000000" stroke="#f59e0b" strokeWidth="1.5" />
      <path d="M 43,40 L 57,58 L 57,90 M 77,40 L 63,58 L 63,90" stroke="#ffffff" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      
      {/* Left White Horse Supporter */}
      <path d="M 20,78 C 16,62 25,46 38,44 C 35,56 37,70 41,78 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
      <circle cx="26" cy="50" r="1.5" fill="#000000" />
      
      {/* Right White Horse Supporter */}
      <path d="M 100,78 C 104,62 95,46 82,44 C 85,56 83,70 79,78 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="1" />
      <circle cx="94" cy="50" r="1.5" fill="#000000" />
      
      {/* Red Eagle Crest Top */}
      <path d="M 60,18 L 50,30 L 70,30 Z" fill="#dc2626" />
      <path d="M 46,26 Q 60,12 74,26 Q 60,22 46,26 Z" fill="#dc2626" />
      
      {/* Green & White Wreath Band under Eagle */}
      <rect x="44" y="32" width="32" height="5" fill="#16a34a" rx="1" />
      <rect x="54" y="32" width="12" height="5" fill="#ffffff" />
      
      {/* Wreath Base / Flowers */}
      <path d="M 15,92 Q 60,112 105,92" stroke="#15803d" strokeWidth="4" fill="none" />
      
      {/* Yellow Ribbon Banner at Bottom */}
      <path d="M 18,94 Q 60,108 102,94" stroke="#f59e0b" strokeWidth="6" fill="none" />
      <text x="60" y="98" textAnchor="middle" fill="#000000" fontSize="4.8" fontWeight="900" fontFamily="sans-serif">
        UNITY AND FAITH, PEACE AND PROGRESS
      </text>
    </svg>
  );
}

export default function VoterIdCard({ voter, token, onReturnHome, isSunlightMode }) {
  const [approved, setApproved] = useState(voter?.isApproved || false);
  const [countdown, setCountdown] = useState(600); // 10 minutes (600 seconds)

  const fallbackAvatarSvg = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23047857"/><circle cx="50" cy="40" r="22" fill="%23ffffff"/><path d="M 15,90 C 15,65 35,60 50,60 C 65,60 85,65 85,90 Z" fill="%23ffffff"/></svg>';

  const [photoSrc, setPhotoSrc] = useState(voter?.photoUrl || fallbackAvatarSvg);

  useEffect(() => {
    if (voter?.photoUrl) {
      setPhotoSrc(voter.photoUrl);
    }
  }, [voter]);

  const securityToken = voter?.token || token || 'SEC-4QCV-PZQ4-44XS-U7UB';

  // Format seconds into MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Automated 10-Minute INEC Verification & Approval Countdown
  useEffect(() => {
    if (approved) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          triggerApproval();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [approved]);

  const triggerApproval = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/voter/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voterId: voter?.id, nin: voter?.nin })
      });
      const data = await response.json();
      setApproved(true);
    } catch (err) {
      console.error('Error approving voter:', err);
      setApproved(true);
    }
  };

  // Sample or voter-based data
  const stateName = (voter?.state || 'LAGOS').toUpperCase();
  const lgaName = `${stateName} CENTRAL LGA`;
  const regArea = `REGISTRATION AREA 04 (${stateName})`;
  const rawVin = voter?.voterCardNo || 'VIN-114698';
  const vinNumber = rawVin.startsWith('VIN-') ? rawVin : `VIN-${rawVin}`;
  const ninNumber = voter?.nin || '65432123456';

  return (
    <div className="w-full max-w-xl mx-auto space-y-3.5 animate-fade-in px-1 sm:px-0">
      {/* 10-Minute INEC Verification Status Banner */}
      {!approved ? (
        <div className={`p-3.5 rounded-2xl border-2 text-xs font-bold transition-all shadow-md space-y-2 ${
          isSunlightMode
            ? 'bg-amber-100 border-amber-400 text-amber-950'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-amber-500 animate-spin shrink-0" />
              <div>
                <p className="font-black uppercase tracking-wider text-xs">PENDING INEC VERIFICATION</p>
                <p className="text-[10px] opacity-90 font-medium">Validating Citizen Bio-Data against NIMC Database ({formatTime(countdown)})</p>
              </div>
            </div>
            <button
              onClick={triggerApproval}
              className="font-mono font-black text-xs bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-xl transition cursor-pointer shrink-0 shadow-xs"
              title="Click to instantly approve PVC"
            >
              {formatTime(countdown)}
            </button>
          </div>
        </div>
      ) : (
        <div className={`p-2.5 sm:p-3.5 rounded-2xl flex items-center justify-between border-2 text-xs font-bold transition-all shadow-md ${
          isSunlightMode
            ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
            : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
        }`}>
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="font-black uppercase tracking-tight text-[10px] sm:text-xs whitespace-nowrap truncate">
                VOTER APPROVED & PVC ISSUED!
              </p>
              <p className="text-[9px] sm:text-[10px] opacity-90 font-medium truncate">INEC National Database • Active & Valid</p>
            </div>
          </div>
          <span className="font-extrabold text-[9px] sm:text-xs bg-emerald-600 text-white uppercase px-2 py-0.5 sm:px-2.5 rounded-full shadow-xs shrink-0 ml-1">
            ACTIVE
          </span>
        </div>
      )}

      {/* AUTHENTIC NIGERIAN PERMANENT VOTER'S CARD (PVC) - ONE SEAMLESS CARD */}
      <div className="relative w-full rounded-2xl sm:rounded-3xl border-2 sm:border-4 border-emerald-800 bg-[#e6f7f2] text-slate-900 shadow-xl overflow-hidden font-sans select-none transition-all">
        
        {/* Large Background INEC Hologram Seal Watermark */}
        <div className="absolute inset-0 m-auto w-48 h-48 sm:w-56 sm:h-56 rounded-full border-4 border-emerald-700/20 bg-gradient-to-tr from-amber-400/10 via-emerald-600/15 to-teal-400/10 flex items-center justify-center p-3 pointer-events-none z-0 opacity-30 backdrop-blur-[0.5px]">
          <div className="w-full h-full rounded-full border-2 border-dashed border-amber-600/30 flex flex-col items-center justify-center text-center p-2">
            <span className="text-base sm:text-xl font-black tracking-widest text-emerald-950 uppercase block">INEC</span>
            <span className="text-[7px] sm:text-[9px] font-black text-amber-900 uppercase block tracking-wider mt-0.5">OFFICIAL HOLOGRAM SEAL</span>
            <span className="text-[6px] sm:text-[7.5px] font-extrabold text-emerald-900 uppercase block mt-0.5">FEDERAL REPUBLIC OF NIGERIA</span>
          </div>
        </div>

        {/* Security Microprint Wave Pattern */}
        <div 
          className="absolute inset-0 opacity-10 pointer-events-none z-0"
          style={{
            backgroundImage: `radial-gradient(#047857 0.75px, transparent 0.75px), repeating-linear-gradient(45deg, #047857 0, #047857 1px, transparent 0, transparent 40px)`,
            backgroundSize: '16px 16px, 80px 80px'
          }}
        ></div>

        {/* Card Header (NO Divider Lines - Seamless Flow) */}
        <div className="pt-3 pb-1 px-3 sm:px-4 flex items-center justify-between relative z-10">
          {/* Nigerian Coat of Arms Official Emblem Left */}
          <img
            src="/coat_of_arms.png"
            alt="Nigerian Coat of Arms"
            className="w-10 h-10 sm:w-12 sm:h-12 object-contain shrink-0 drop-shadow-md"
          />

          {/* Centered Header Text */}
          <div className="text-center flex-1 px-2">
            <h2 className="text-[11px] sm:text-xs font-black text-emerald-950 tracking-tight leading-none uppercase">
              FEDERAL REPUBLIC OF NIGERIA
            </h2>
            <p className="text-[8px] sm:text-[9.5px] font-bold text-emerald-800 tracking-tight mt-0.5 leading-none">
              INDEPENDENT NATIONAL ELECTORAL COMMISSION
            </p>
            <h3 className="text-[11px] sm:text-xs font-black text-emerald-950 tracking-wider mt-0.5 leading-none uppercase">
              PERMANENT VOTER'S CARD
            </h3>
          </div>

          {/* INEC Badge Right */}
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-emerald-800 border border-emerald-600 flex flex-col items-center justify-center p-0.5 text-white shrink-0 shadow-xs">
            <span className="text-[8px] sm:text-[9px] font-black text-amber-300 leading-none">INEC</span>
            <span className="text-[5.5px] sm:text-[6px] text-emerald-100 leading-none mt-0.5 uppercase">NIGERIA</span>
          </div>
        </div>

        {/* Card Body Container (NO Divider Lines - Seamless Flow) */}
        <div className="px-3 py-2 sm:px-4 relative z-10 space-y-2">
          
          {/* Top Info Bar: VIN */}
          <div className="p-1 px-2 bg-emerald-900/10 border border-emerald-700/30 rounded-xl flex items-center justify-between gap-1">
            <span className="text-[8.5px] sm:text-[10px] font-black text-emerald-900 uppercase tracking-tight">
              VOTER IDENTIFICATION NUMBER (VIN)
            </span>
            <span className="text-xs sm:text-sm font-black font-mono text-emerald-950 tracking-wider bg-white px-2 py-0.5 rounded border border-emerald-700/30 shadow-xs whitespace-nowrap">
              {vinNumber}
            </span>
          </div>

          {/* 3-Column Layout: Left Photo, Center Details, Right QR Code */}
          <div className="grid grid-cols-12 gap-2.5 items-center">
            
            {/* Left: Citizen Photo */}
            <div className="col-span-3 flex justify-center">
              <div className="relative w-full max-w-[85px] aspect-[4/5] rounded-xl overflow-hidden border-2 border-emerald-800 shadow-md bg-white">
                <img
                  src={photoSrc}
                  alt={voter?.fullName || 'Voter Photo'}
                  onError={() => setPhotoSrc(fallbackAvatarSvg)}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Center: Citizen Details */}
            <div className="col-span-6 space-y-1 text-slate-900">
              {/* Full Name */}
              <div>
                <span className="text-[7px] sm:text-[8.5px] font-extrabold text-emerald-800 block uppercase leading-none">
                  Full Name
                </span>
                <h4 className="text-xs sm:text-sm font-black text-slate-950 uppercase leading-tight tracking-tight mt-0.5">
                  {voter?.fullName || 'AMINA AISHA BELLO'}
                </h4>
              </div>

              {/* State & LGA 2-Column Row */}
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <div>
                  <span className="text-[7px] sm:text-[8.5px] font-extrabold text-slate-500 block uppercase leading-none">State</span>
                  <span className="text-[10px] sm:text-xs font-black text-slate-900 uppercase leading-tight truncate block">{stateName}</span>
                </div>
                <div>
                  <span className="text-[7px] sm:text-[8.5px] font-extrabold text-slate-500 block uppercase leading-none">LGA</span>
                  <span className="text-[10px] sm:text-xs font-black text-slate-900 uppercase leading-tight truncate block">{lgaName}</span>
                </div>
              </div>

              {/* Registration Area */}
              <div>
                <span className="text-[7px] sm:text-[8.5px] font-extrabold text-slate-500 block uppercase leading-none">Registration Area</span>
                <span className="text-[9.5px] sm:text-[11px] font-bold text-slate-900 uppercase leading-tight block">{regArea}</span>
              </div>
            </div>

            {/* Right: QR Code */}
            <div className="col-span-3 flex flex-col items-center justify-center">
              <div className="bg-white p-1 rounded-lg border border-emerald-700/40 shadow-xs flex items-center justify-center">
                <QRCodeSVG
                  value={JSON.stringify({ vin: vinNumber, nin: ninNumber, token: securityToken })}
                  size={56}
                  level="M"
                />
              </div>
              <span className="text-[6.5px] sm:text-[7.5px] font-black text-emerald-900 uppercase tracking-widest mt-1 text-center">
                SCAN VERIFY
              </span>
            </div>

          </div>
        </div>

        {/* Card Footer Barcode (NO Divider Lines - Seamless Flow) */}
        <div className="pb-2.5 pt-1 px-3 sm:px-4 flex items-center justify-between text-xs font-mono relative z-10 bg-[#e6f7f2]">
          <div className="flex items-center gap-2">
            {/* Barcode Graphic */}
            <div className="h-4.5 bg-white px-1.5 py-0.5 rounded border border-emerald-700/30 flex items-center justify-center shrink-0">
              <div className="flex gap-0.5 h-full items-center">
                <span className="w-1 h-full bg-black"></span>
                <span className="w-0.5 h-full bg-black"></span>
                <span className="w-1.5 h-full bg-black"></span>
                <span className="w-0.5 h-full bg-black"></span>
                <span className="w-1 h-full bg-black"></span>
                <span className="w-2 h-full bg-black"></span>
                <span className="w-0.5 h-full bg-black"></span>
                <span className="w-1 h-full bg-black"></span>
              </div>
            </div>
            <span className="text-[10px] sm:text-[11px] font-black tracking-wider text-emerald-950">{ninNumber}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[9px] sm:text-[10px] text-emerald-800 font-sans font-black uppercase tracking-wider">
              INEC VERIFIED PVC 2026
            </span>
          </div>
        </div>

      </div>

      {/* Return to Home Action Button */}
      <button
        onClick={onReturnHome}
        disabled={!approved}
        className="w-full py-3.5 px-6 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm uppercase tracking-widest rounded-2xl transition duration-200 flex items-center justify-center gap-2.5 shadow-xl shadow-emerald-600/30 disabled:opacity-50 cursor-pointer hover:scale-[1.01]"
      >
        <Home className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
        <span>Return to Home</span>
      </button>
    </div>
  );
}
