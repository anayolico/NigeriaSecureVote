import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Search, ChevronDown, Check, X, Building2, Landmark } from 'lucide-react';

export const NIGERIAN_STATES = [
  'All Nigeria',
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara'
];

export default function StateSelectorDropdown({ selectedState, onSelectState, isSunlightMode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredStates = NIGERIAN_STATES.filter(st =>
    st.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (st) => {
    onSelectState(st);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center justify-between gap-3 border-2 shadow-md transition-all cursor-pointer ${
          isOpen
            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
            : isSunlightMode
            ? 'bg-white hover:bg-slate-50 border-slate-300 text-slate-900 shadow-slate-200/60'
            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-100 shadow-slate-950/60'
        }`}
      >
        <div className="flex items-center gap-2">
          {selectedState === 'FCT Abuja' ? (
            <Landmark className="w-4 h-4 text-amber-500" />
          ) : (
            <Building2 className="w-4 h-4 text-emerald-500" />
          )}
          <span className="font-extrabold font-mono tracking-tight text-sm">
            {selectedState === 'All Nigeria' ? 'All Nigeria (36 States + FCT)' : `${selectedState} State`}
          </span>
        </div>

        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-emerald-500' : ''}`} />
      </button>

      {/* Popover Dropdown Panel */}
      {isOpen && (
        <div className={`absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border-2 shadow-2xl z-50 p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150 ${
          isSunlightMode
            ? 'bg-white border-slate-200 text-slate-900 shadow-slate-300/60'
            : 'bg-slate-900 border-slate-800 text-slate-100 shadow-black/80'
        }`}>
          {/* Search Input Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search state (e.g. Lagos, Rivers)..."
              autoFocus
              className={`w-full pl-9 pr-8 py-2 rounded-xl text-xs font-bold border focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                isSunlightMode
                  ? 'bg-slate-100 border-slate-300 text-slate-900 placeholder:text-slate-400'
                  : 'bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-500'
              }`}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Scrollable State List */}
          <div className="max-h-60 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
            {filteredStates.map((st) => {
              const isSelected = selectedState === st;
              return (
                <button
                  key={st}
                  onClick={() => handleSelect(st)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-black flex items-center justify-between transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-md'
                      : isSunlightMode
                      ? 'hover:bg-emerald-50 text-slate-800 hover:text-emerald-900'
                      : 'hover:bg-slate-800 text-slate-200 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-emerald-500'}`} />
                    <span>{st === 'All Nigeria' ? 'All Nigeria (National Audit)' : st}</span>
                  </div>

                  {isSelected && <Check className="w-4 h-4 text-white font-black" />}
                </button>
              );
            })}

            {filteredStates.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400 font-bold">
                No matching state found for "{searchTerm}"
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
