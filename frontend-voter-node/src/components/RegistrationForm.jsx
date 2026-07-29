import React, { useState } from 'react';
import { 
  ShieldCheck, AlertCircle, ArrowLeft, ArrowRight, Loader2, Phone, 
  User, Calendar, MapPin, Camera, CheckCircle2, UserCheck, Sparkles, Building2, Check, X
} from 'lucide-react';
import { API_BASE_URL } from '../config';

const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT Abuja', 'Gombe', 
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 
  'Taraba', 'Yobe', 'Zamfara'
];

export default function RegistrationForm({ onRegistered, onBack, isSunlightMode }) {
  // Step State (1, 2, or 3)
  const [step, setStep] = useState(1);

  // Stage 1: Personal Bio Data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState('Male');
  const [dob, setDob] = useState('1998-05-22');

  // Stage 2: Residential & Location Details
  const [address, setAddress] = useState('');
  const [state, setState] = useState('Lagos');
  const [lga, setLga] = useState('');

  // Stage 3: Identity & Passport Upload
  const [nin, setNin] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null);

  // UI State
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // --- Real-time Validation Rules ---
  const isFirstNameValid = firstName.trim().length >= 2 && /^[a-zA-Z\s'-]+$/.test(firstName.trim());
  const isFirstNameInvalid = firstName.length > 0 && !isFirstNameValid;

  const isLastNameValid = lastName.trim().length >= 2 && /^[a-zA-Z\s'-]+$/.test(lastName.trim());
  const isLastNameInvalid = lastName.length > 0 && !isLastNameValid;

  const isAddressValid = address.trim().length >= 5;
  const isAddressInvalid = address.length > 0 && !isAddressValid;

  const isLgaValid = lga.trim().length >= 3;
  const isLgaInvalid = lga.length > 0 && !isLgaValid;

  const isNinValid = nin.trim().length === 11 && /^\d+$/.test(nin.trim());
  const isNinInvalid = nin.length > 0 && (!/^\d+$/.test(nin.trim()) || nin.trim().length !== 11);

  const isPhoneValid = /^\d{10,11}$/.test(phoneNumber.trim());
  const isPhoneInvalid = phoneNumber.length > 0 && !isPhoneValid;

  // Helper to compress uploaded images via HTML5 Canvas (reduces 8MB photos down to ~20KB)
  const compressImage = (file, maxWidth = 350, maxHeight = 350, quality = 0.75) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => resolve(event.target.result);
      };
      reader.onerror = () => resolve(null);
    });
  };

  // Handle Image File Upload (Gallery / Camera)
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError(null);
    try {
      const compressedDataUrl = await compressImage(file);
      if (compressedDataUrl) {
        setPhotoUrl(compressedDataUrl);
        setPhotoPreview(compressedDataUrl);
      }
    } catch (err) {
      console.warn('Image compression fallback:', err);
    }
  };

  // Step 1 Validation -> Proceed to Step 2
  const handleStep1Next = (e) => {
    e.preventDefault();
    setError(null);

    if (!isFirstNameValid) {
      setError('First Name must contain only letters and be at least 2 characters long.');
      return;
    }
    if (!isLastNameValid) {
      setError('Surname / Last Name must contain only letters and be at least 2 characters long.');
      return;
    }
    if (!dob) {
      setError('Please select your Date of Birth.');
      return;
    }

    setStep(2);
  };

  // Step 2 Validation -> Proceed to Step 3
  const handleStep2Next = (e) => {
    e.preventDefault();
    setError(null);

    if (!isAddressValid) {
      setError('Please enter a valid residential address (at least 5 characters).');
      return;
    }
    if (!state) {
      setError('Please select your State of Origin.');
      return;
    }
    if (!isLgaValid) {
      setError('Please enter your Local Government Area (LGA, at least 3 characters).');
      return;
    }

    setStep(3);
  };

  // Final Registration Submission (Step 3)
  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const cleanNin = nin.trim();
    const cleanPhone = phoneNumber.trim();

    if (!isNinValid) {
      setError('Please enter a valid 11-digit National Identification Number (NIN).');
      return;
    }

    if (!isPhoneValid) {
      setError('Please enter a valid 10 or 11-digit phone number (e.g. 08031234567).');
      return;
    }

    if (!photoUrl) {
      setError('Passport photograph is mandatory. Please tap the upload box to select your passport photo from your phone gallery or camera.');
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const finalPhoto = photoUrl;

    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/voter/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nin: cleanNin,
          fullName,
          dob,
          gender,
          state: `${state} (${lga.trim()})`,
          photoUrl: finalPhoto,
          phoneNumber: cleanPhone
        })
      });

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (jsonErr) {
        throw new Error(`Server status ${response.status}: Registration response could not be parsed.`);
      }

      if (!response.ok) {
        throw new Error(data.error || `Registration failed with status ${response.status}`);
      }

      // Save newly registered voter to local offline cached_voters list
      try {
        const cached = JSON.parse(localStorage.getItem('cached_voters') || '[]');
        const updatedCache = [data.voter, ...cached.filter(v => v.nin !== data.voter.nin)];
        localStorage.setItem('cached_voters', JSON.stringify(updatedCache));
      } catch (cacheErr) {
        console.error('Error caching registered voter locally:', cacheErr);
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
    <div className={`w-full max-w-xl mx-auto rounded-3xl p-6 md:p-9 transition-all duration-300 border-2 shadow-2xl space-y-6 ${
      isSunlightMode
        ? 'bg-white border-emerald-600 shadow-2xl text-slate-900'
        : 'vivid-card-dark border-emerald-500/30 bg-slate-900/90 text-white'
    }`}>
      {/* Top Header & Navigation */}
      <div className={`flex items-center justify-between gap-2 border-b pb-4 ${
        isSunlightMode ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <button
          type="button"
          onClick={step > 1 ? () => { setError(null); setStep(step - 1); } : onBack}
          className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold transition cursor-pointer px-3 py-1.5 rounded-xl shrink-0 ${
            isSunlightMode
              ? 'text-slate-700 bg-slate-100 hover:bg-slate-200 hover:text-slate-900'
              : 'text-slate-300 bg-slate-800/80 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>{step > 1 ? 'Previous Step' : 'Back to Portal'}</span>
        </button>

        <div className={`flex items-center gap-1.5 text-[11px] sm:text-xs font-black px-3.5 py-1.5 rounded-full border shrink-0 ${
          isSunlightMode
            ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
            : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
        }`}>
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Step {step} of 3</span>
        </div>
      </div>

      {/* Visual Stepper Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-[11px] font-black uppercase tracking-wider text-slate-500">
          <span className={step >= 1 ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : ''}>1. Bio Data</span>
          <span className={step >= 2 ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : ''}>2. Location</span>
          <span className={step >= 3 ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : ''}>3. NIN & Photo</span>
        </div>
        <div className={`w-full h-2 rounded-full overflow-hidden ${isSunlightMode ? 'bg-slate-200' : 'bg-slate-800'}`}>
          <div
            className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 sm:p-4 bg-rose-500/10 border-2 border-rose-500/40 rounded-2xl flex items-start gap-2.5 text-rose-600 text-xs animate-shake">
          <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-rose-500 mt-0.5" />
          <div>
            <p className="font-extrabold text-rose-600 text-xs">Validation Notice</p>
            <p className="mt-0.5 font-medium text-[11px] sm:text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* STEP 1: Personal Bio Data */}
      {step === 1 && (
        <form onSubmit={handleStep1Next} className="space-y-5 animate-fade-in">
          <div className="text-center space-y-1">
            <h2 className={`text-xl sm:text-2xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
              Personal Bio-Data
            </h2>
            <p className={`text-xs font-medium ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Enter your official citizen names and personal identification details.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* First Name Input */}
            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                First Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Chidubem"
                  required
                  className={`w-full px-4 py-3 rounded-xl text-sm font-bold border-2 transition focus:outline-none pr-10 ${
                    isFirstNameInvalid
                      ? isSunlightMode ? 'bg-rose-50 border-rose-500 text-rose-900 focus:border-rose-600 animate-shake' : 'bg-rose-950/80 border-rose-500 text-rose-100 focus:border-rose-400 animate-shake'
                      : isFirstNameValid
                      ? isSunlightMode ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-black focus:border-emerald-700' : 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-black focus:border-emerald-400'
                      : isSunlightMode ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white' : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-400'
                  }`}
                />
                {isFirstNameValid && (
                  <Check className="w-4 h-4 text-emerald-600 absolute right-3 top-3.5 font-bold" />
                )}
                {isFirstNameInvalid && (
                  <X className="w-4 h-4 text-rose-600 absolute right-3 top-3.5 font-bold" />
                )}
              </div>
              {isFirstNameInvalid && (
                <p className="text-[10px] font-bold text-rose-500 mt-1">Must contain letters only (at least 2 chars)</p>
              )}
            </div>

            {/* Surname / Last Name Input */}
            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                Surname / Last Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g. Okonkwo"
                  required
                  className={`w-full px-4 py-3 rounded-xl text-sm font-bold border-2 transition focus:outline-none pr-10 ${
                    isLastNameInvalid
                      ? isSunlightMode ? 'bg-rose-50 border-rose-500 text-rose-900 focus:border-rose-600 animate-shake' : 'bg-rose-950/80 border-rose-500 text-rose-100 focus:border-rose-400 animate-shake'
                      : isLastNameValid
                      ? isSunlightMode ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-black focus:border-emerald-700' : 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-black focus:border-emerald-400'
                      : isSunlightMode ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white' : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-400'
                  }`}
                />
                {isLastNameValid && (
                  <Check className="w-4 h-4 text-emerald-600 absolute right-3 top-3.5 font-bold" />
                )}
                {isLastNameInvalid && (
                  <X className="w-4 h-4 text-rose-600 absolute right-3 top-3.5 font-bold" />
                )}
              </div>
              {isLastNameInvalid && (
                <p className="text-[10px] font-bold text-rose-500 mt-1">Must contain letters only (at least 2 chars)</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold border-2 focus:outline-none transition ${
                  isSunlightMode
                    ? 'bg-slate-50 border-emerald-500 text-slate-900 focus:border-emerald-600'
                    : 'bg-slate-950 border-emerald-500/60 text-white focus:border-emerald-400'
                }`}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                Date of Birth
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold border-2 focus:outline-none transition ${
                  isSunlightMode
                    ? 'bg-slate-50 border-emerald-500 text-slate-900 focus:border-emerald-600'
                    : 'bg-slate-950 border-emerald-500/60 text-white focus:border-emerald-400'
                }`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!isFirstNameValid || !isLastNameValid}
            className="w-full py-4 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition duration-200 flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 cursor-pointer disabled:opacity-50 mt-4"
          >
            <span>Proceed to Location (Step 2)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* STEP 2: Residential & Location Details */}
      {step === 2 && (
        <form onSubmit={handleStep2Next} className="space-y-5 animate-fade-in">
          <div className="text-center space-y-1">
            <h2 className={`text-xl sm:text-2xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
              Location & Jurisdiction
            </h2>
            <p className={`text-xs font-medium ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Enter your residential address and INEC electoral voting catchment area.
            </p>
          </div>

          <div>
            <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
              isSunlightMode ? 'text-slate-800' : 'text-slate-200'
            }`}>
              Residential Address
            </label>
            <div className="relative">
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 14 Ahmadu Bello Way, Victoria Island"
                required
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold border-2 transition focus:outline-none pr-10 ${
                  isAddressInvalid
                    ? isSunlightMode ? 'bg-rose-50 border-rose-500 text-rose-900 focus:border-rose-600 animate-shake' : 'bg-rose-950/80 border-rose-500 text-rose-100 focus:border-rose-400 animate-shake'
                    : isAddressValid
                    ? isSunlightMode ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-black focus:border-emerald-700' : 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-black focus:border-emerald-400'
                    : isSunlightMode ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white' : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-400'
                }`}
              />
              {isAddressValid && (
                <Check className="w-4 h-4 text-emerald-600 absolute right-3 top-3.5 font-bold" />
              )}
              {isAddressInvalid && (
                <X className="w-4 h-4 text-rose-600 absolute right-3 top-3.5 font-bold" />
              )}
            </div>
            {isAddressInvalid && (
              <p className="text-[10px] font-bold text-rose-500 mt-1">Address must be at least 5 characters long</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                State of Origin
              </label>
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold border-2 focus:outline-none transition ${
                  isSunlightMode
                    ? 'bg-slate-50 border-emerald-500 text-slate-900 focus:border-emerald-600'
                    : 'bg-slate-950 border-emerald-500/60 text-white focus:border-emerald-400'
                }`}
              >
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s} State</option>
                ))}
              </select>
            </div>

            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                Local Government (LGA)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={lga}
                  onChange={(e) => setLga(e.target.value)}
                  placeholder="e.g. Eti-Osa LGA"
                  required
                  className={`w-full px-4 py-3 rounded-xl text-sm font-bold border-2 transition focus:outline-none pr-10 ${
                    isLgaInvalid
                      ? isSunlightMode ? 'bg-rose-50 border-rose-500 text-rose-900 focus:border-rose-600 animate-shake' : 'bg-rose-950/80 border-rose-500 text-rose-100 focus:border-rose-400 animate-shake'
                      : isLgaValid
                      ? isSunlightMode ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-black focus:border-emerald-700' : 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-black focus:border-emerald-400'
                      : isSunlightMode ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white' : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-400'
                  }`}
                />
                {isLgaValid && (
                  <Check className="w-4 h-4 text-emerald-600 absolute right-3 top-3.5 font-bold" />
                )}
                {isLgaInvalid && (
                  <X className="w-4 h-4 text-rose-600 absolute right-3 top-3.5 font-bold" />
                )}
              </div>
              {isLgaInvalid && (
                <p className="text-[10px] font-bold text-rose-500 mt-1">LGA must be at least 3 characters long</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={!isAddressValid || !isLgaValid}
            className="w-full py-4 px-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition duration-200 flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 cursor-pointer disabled:opacity-50 mt-4"
          >
            <span>Proceed to NIN & Photo (Step 3)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* STEP 3: NIN & Passport Photo Upload */}
      {step === 3 && (
        <form onSubmit={handleFinalSubmit} className="space-y-5 animate-fade-in">
          <div className="text-center space-y-1">
            <h2 className={`text-xl sm:text-2xl font-black ${isSunlightMode ? 'text-slate-900' : 'text-white'}`}>
              NIN & Passport Photo Upload
            </h2>
            <p className={`text-xs font-medium ${isSunlightMode ? 'text-slate-600' : 'text-slate-400'}`}>
              Provide your 11-digit NIN and upload your official passport photograph.
            </p>
          </div>

          {/* Passport Upload Box */}
          <div>
            <label className={`text-xs font-black uppercase tracking-wider block mb-2 ${
              isSunlightMode ? 'text-slate-800' : 'text-slate-200'
            }`}>
              Passport Photograph
            </label>

            <div className="flex items-center gap-4">
              <label className={`flex-1 border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                photoPreview
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                  : isSunlightMode
                  ? 'bg-slate-50 border-slate-300 hover:border-emerald-600 hover:bg-emerald-50/40 text-slate-700'
                  : 'bg-slate-950/80 border-slate-700 hover:border-emerald-500 hover:bg-slate-900 text-slate-300'
              }`}>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    {photoPreview ? 'Change Passport Photo' : 'Click to Upload Passport Photo'}
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium">Pick from phone gallery or take photo</p>
                </div>
              </label>

              {photoPreview && (
                <div className="relative shrink-0">
                  <img
                    src={photoPreview}
                    alt="Passport Preview"
                    className="w-20 h-20 rounded-2xl object-cover border-4 border-emerald-500 shadow-lg"
                  />
                  <span className="absolute -top-1 -right-1 bg-emerald-500 text-white rounded-full p-1 shadow-md">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* NIN Input */}
            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                11-Digit NIN
              </label>
              <div className="relative">
                <input
                  type="text"
                  maxLength={11}
                  value={nin}
                  onChange={(e) => setNin(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 74829103849"
                  required
                  className={`w-full px-4 py-3 rounded-xl text-center tracking-widest font-mono text-base font-bold border-2 transition focus:outline-none pr-10 ${
                    isNinInvalid
                      ? isSunlightMode ? 'bg-rose-50 border-rose-500 text-rose-900 focus:border-rose-600 animate-shake' : 'bg-rose-950/80 border-rose-500 text-rose-100 focus:border-rose-400 animate-shake'
                      : isNinValid
                      ? isSunlightMode ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-black focus:border-emerald-700' : 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-black focus:border-emerald-400'
                      : isSunlightMode ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white' : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-400'
                  }`}
                />
                {isNinValid && (
                  <Check className="w-4 h-4 text-emerald-600 absolute right-3 top-3.5 font-bold" />
                )}
                {isNinInvalid && (
                  <X className="w-4 h-4 text-rose-600 absolute right-3 top-3.5 font-bold" />
                )}
              </div>
              {isNinInvalid && (
                <p className="text-[10px] font-bold text-rose-500 mt-1">NIN must be exactly 11 numeric digits</p>
              )}
            </div>

            {/* Phone Input */}
            <div>
              <label className={`text-xs font-black uppercase tracking-wider block mb-1.5 ${
                isSunlightMode ? 'text-slate-800' : 'text-slate-200'
              }`}>
                Phone Number
              </label>
              <div className="relative">
                <input
                  type="tel"
                  maxLength={11}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 08031234567"
                  required
                  className={`w-full px-4 py-3 rounded-xl text-center tracking-wider font-mono text-sm font-bold border-2 transition focus:outline-none pr-10 ${
                    isPhoneInvalid
                      ? isSunlightMode ? 'bg-rose-50 border-rose-500 text-rose-900 focus:border-rose-600 animate-shake' : 'bg-rose-950/80 border-rose-500 text-rose-100 focus:border-rose-400 animate-shake'
                      : isPhoneValid
                      ? isSunlightMode ? 'bg-emerald-50 border-emerald-600 text-emerald-950 font-black focus:border-emerald-700' : 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-black focus:border-emerald-400'
                      : isSunlightMode ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white' : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-400'
                  }`}
                />
                {isPhoneValid && (
                  <Check className="w-4 h-4 text-emerald-600 absolute right-3 top-3.5 font-bold" />
                )}
                {isPhoneInvalid && (
                  <X className="w-4 h-4 text-rose-600 absolute right-3 top-3.5 font-bold" />
                )}
              </div>
              {isPhoneInvalid && (
                <p className="text-[10px] font-bold text-rose-500 mt-1">Phone number must be 10 or 11 digits</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !isNinValid || !isPhoneValid}
            className="w-full py-4 px-5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition duration-200 flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 disabled:opacity-50 cursor-pointer mt-4"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-white" />
                <span>Generating Digital Voter Card...</span>
              </>
            ) : (
              <>
                <UserCheck className="w-5 h-5 text-amber-300" />
                <span>GENERATE OFFICIAL DIGITAL VOTER CARD</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
