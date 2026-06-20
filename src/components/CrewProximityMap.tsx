import React, { useState, useEffect } from "react";
import { MapPin, Compass, Shield, Users, Radio, Navigation, RefreshCw, Layers } from "lucide-react";

interface SuburbCentroid {
  postcode: string;
  name: string;
  lat: number;
  lng: number;
}

interface CrewPosition {
  id: string;
  team: string;
  leadCleaner: string;
  lat: number;
  lng: number;
  activity: string;
  vehicleId: string;
}

const METRO_SUBURBS: SuburbCentroid[] = [
  { postcode: "6000", name: "Perth CBD", lat: -31.9505, lng: 115.8605 },
  { postcode: "6008", name: "Subiaco", lat: -31.9482, lng: 115.8239 },
  { postcode: "6014", name: "Wembley", lat: -31.9388, lng: 115.8012 },
  { postcode: "6210", name: "Mandurah", lat: -32.5312, lng: 115.7231 },
  { postcode: "2000", name: "Sydney CBD", lat: -33.8688, lng: 151.2093 }
];

const INITIAL_CREWS: CrewPosition[] = [
  { id: "crew_s1", team: "Perth West Bio-Alpha", leadCleaner: "Liam Vance", lat: -31.9491, lng: 115.8311, activity: "Silica Decontamination", vehicleId: "AA-9082-WA" },
  { id: "crew_s2", team: "St Georges Specialized", leadCleaner: "Niamh O'Connor", lat: -31.9515, lng: 115.8580, activity: "Medical Sterile Handover", vehicleId: "AA-1120-WA" },
  { id: "crew_s3", team: "Mandurah Southern Unit", leadCleaner: "Brodie Marshall", lat: -32.5190, lng: 115.7410, activity: "Heavy Dust Sanding Clean", vehicleId: "AA-7711-WA" },
  { id: "crew_s4", team: "Sydney Metropolitan", leadCleaner: "Aiden Fletcher", lat: -33.8712, lng: 151.2030, activity: "Commercial Office Disinfection", vehicleId: "AA-2010-NSW" }
];

interface CrewProximityMapProps {
  onTriggerLog?: (log: any) => void;
}

export default function CrewProximityMap({ onTriggerLog }: CrewProximityMapProps) {
  const [selectedSuburb, setSelectedSuburb] = useState<SuburbCentroid>(METRO_SUBURBS[0]);
  const [proximityRadius, setProximityRadius] = useState<number>(10); // in kilometers
  const [crews, setCrews] = useState<CrewPosition[]>(INITIAL_CREWS);
  const [calculating, setCalculating] = useState(false);
  const [notifiedChatwoot, setNotifiedChatwoot] = useState(false);

  // Calculate distance in km from two coordinates (Haversine formula)
  const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of earth
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Find crews currently within the selected radius
  const crewsInPrecinct = crews.filter(crew => {
    const dist = calculateDistanceKm(selectedSuburb.lat, selectedSuburb.lng, crew.lat, crew.lng);
    return dist <= proximityRadius;
  });

  const handleRecalculate = () => {
    setCalculating(true);
    setTimeout(() => {
      // Simulate minor GPS drift for dynamic, high-fidelity response feedback
      setCrews(prev =>
        prev.map(c => ({
          ...c,
          lat: c.lat + (Math.random() - 0.5) * 0.003,
          lng: c.lng + (Math.random() - 0.5) * 0.003
        }))
      );
      setCalculating(false);

      if (onTriggerLog) {
        onTriggerLog({
          id: `proximity_calc_${Date.now()}`,
          type: "system",
          status: "info",
          message: `📡 Recalculated proximity radar relative to Centroid: ${selectedSuburb.name} (${selectedSuburb.postcode}). Found ${crewsInPrecinct.length} crews in limit.`,
          timestamp: new Date().toLocaleTimeString()
        });
      }
    }, 400);
  };

  // Injects the exact crewsInPrecinct attribute into Chatwoot Widget SDK state
  const handlePushAttributeToChatwoot = () => {
    setNotifiedChatwoot(true);
    
    // Injects attribute into window namespace for Chatwoot hooks
    const attributeObject = {
      crewsInPrecinct: crewsInPrecinct.length,
      currentSuburbFocus: selectedSuburb.name,
      postcode: selectedSuburb.postcode,
      radiusKm: proximityRadius,
      activeUnits: crewsInPrecinct.map(c => c.leadCleaner).join(", "),
      synchronizedAt: new Date().toLocaleTimeString()
    };
    
    (window as any).chatwootCrewsInPrecinct = attributeObject;

    // Dispatch custom event which our widget listener catches immediately
    window.dispatchEvent(
      new CustomEvent("aastaclean_chatwoot_sync_attribute", {
        detail: attributeObject
      })
    );

    if (onTriggerLog) {
      onTriggerLog({
        id: `chatwoot_attribute_injection_${Date.now()}`,
        type: "crm",
        status: "success",
        message: `💬 Chatwoot state updated: Injected attribute "crewsInPrecinct" = ${crewsInPrecinct.length} for ${selectedSuburb.name} corridor.`,
        timestamp: new Date().toLocaleTimeString()
      });
    }

    setTimeout(() => setNotifiedChatwoot(false), 2500);
  };

  useEffect(() => {
    handleRecalculate();
  }, [selectedSuburb, proximityRadius]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden font-mono antialiased text-slate-100">
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
      
      {/* Visual Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-800 pb-4 mb-6 gap-4">
        <div>
          <span className="text-[10px] text-amber-500 font-extrabold uppercase tracking-widest flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-amber-500 animate-pulse" /> Live Regional Crew Proximity Radar & Analytics
          </span>
          <h3 className="text-md font-bold text-white mt-1">Sovereign Spatial Dispatching Monitor</h3>
        </div>

        <button
          onClick={handleRecalculate}
          disabled={calculating}
          className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-slate-700/60"
        >
          <RefreshCw className={`w-3 h-3 ${calculating ? "animate-spin text-amber-500" : ""}`} />
          {calculating ? "Syncing GPS..." : "Ping GPS Transponders"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Dynamic Controls Side */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-850 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-900 pb-2">
              <Compass className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-350 font-bold uppercase">Proximity Parameters</span>
            </div>

            {/* Suburb centroid dropdown */}
            <div>
              <label className="block text-[10px] uppercase font-extrabold text-zinc-500 tracking-wider mb-1.5">Centroid Suburb Coverage</label>
              <select
                value={selectedSuburb.postcode}
                onChange={(e) => {
                  const target = METRO_SUBURBS.find(s => s.postcode === e.target.value);
                  if (target) setSelectedSuburb(target);
                }}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 outline-none focus:border-indigo-500"
              >
                {METRO_SUBURBS.map(sub => (
                  <option key={sub.postcode} value={sub.postcode}>
                    {sub.name} ({sub.postcode}) &mdash; {sub.lat.toFixed(4)}S , {sub.lng.toFixed(4)}E
                  </option>
                ))}
              </select>
            </div>

            {/* Radius slider selector */}
            <div>
              <div className="flex justify-between items-center text-[10px] uppercase font-extrabold text-zinc-500 mb-1">
                <span>Maximum Radius Limit</span>
                <span className="text-amber-400 font-bold font-mono">{proximityRadius} Kilometers</span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                step="5"
                value={proximityRadius}
                onChange={(e) => setProximityRadius(Number(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 focus:outline-none"
              />
              <div className="flex justify-between text-[8px] text-zinc-600 font-bold mt-1">
                <span>5 KM</span>
                <span>50 KM</span>
                <span>100 KM</span>
              </div>
            </div>
          </div>

          {/* CRM Widget Connector Hook Trigger */}
          <div className="bg-slate-950/40 p-4 rounded-2xl border border-slate-850/60 text-center space-y-3">
            <p className="text-[10px] text-slate-450 leading-relaxed font-sans font-normal text-left">
              Bridge this real-time spatial lookup directly to Chatwoot dynamic attributes, feeding client support conversations with localized crew proximity counts.
            </p>
            <button
              onClick={handlePushAttributeToChatwoot}
              className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 border ${
                notifiedChatwoot
                  ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-400"
                  : "bg-indigo-600/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-600/20"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              {notifiedChatwoot ? "✓ Synchronization Transmitted!" : "Inject 'crewsInPrecinct' to Chatwoot"}
            </button>
          </div>
        </div>

        {/* Visual Map / List Radar Side */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-950/40 rounded-2xl border border-slate-850 p-4 relative min-h-64 flex flex-col justify-between">
            {/* Proximity Grid Radar Simulation */}
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                <span className="text-[10px] uppercase font-bold text-slate-450 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-slate-400" /> Active Transponder Logs inside {proximityRadius}km Radius ({crewsInPrecinct.length})
                </span>
                <span className="text-[8px] text-zinc-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-850">
                  REFRESH INTERVAL: 15S
                </span>
              </div>

              {crewsInPrecinct.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center h-full">
                  <MapPin className="w-8 h-8 text-rose-500/40 animate-bounce mb-2" />
                  <span className="text-rose-450 font-bold text-xs">NO ACTIVE SERVICE CREWS IN RANGE</span>
                  <p className="text-[10px] text-zinc-550 max-w-sm mt-1 font-sans font-normal leading-normal">
                    Adjust the radial slider scale parameters or check alternate state corridors (e.g. Sydney CBD).
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {crewsInPrecinct.map((crew) => {
                    const distance = calculateDistanceKm(selectedSuburb.lat, selectedSuburb.lng, crew.lat, crew.lng);
                    return (
                      <div
                        key={crew.id}
                        className="p-3 bg-slate-950/85 border border-slate-850 hover:border-slate-800 rounded-xl flex items-start justify-between gap-4 transition-all"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-extrabold text-indigo-400">{crew.team}</span>
                            <span className="text-[8px] font-bold text-slate-450 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 uppercase">
                              {crew.vehicleId}
                            </span>
                          </div>
                          <p className="text-[11px] font-extrabold text-white">Lead: {crew.leadCleaner}</p>
                          <p className="text-[9px] text-amber-500 flex items-center gap-1 font-sans font-normal">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Active Job: {crew.activity}
                          </p>
                        </div>
                        <div className="text-right whitespace-nowrap font-mono">
                          <p className="text-[10px] font-black text-amber-400">{distance.toFixed(2)} Km</p>
                          <span className="text-[8px] text-zinc-650">GPS: {crew.lat.toFixed(4)}S , {crew.lng.toFixed(4)}E</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Radar Coordinates grid decoration at footer */}
            <div className="border-t border-slate-900 pt-3 mt-4 flex justify-between items-center text-[9px] text-zinc-550">
              <span className="flex items-center gap-1">
                <Navigation className="w-3 h-3 text-indigo-500" />
                Origin Hub: {selectedSuburb.name}
              </span>
              <span className="font-bold flex items-center gap-1.5 text-slate-400">
                <Shield className="w-3.5 h-3.5 text-emerald-500" /> SafeWork-Accredited Locators
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
