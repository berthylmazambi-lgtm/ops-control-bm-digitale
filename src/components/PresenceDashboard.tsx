import React, { useState, useEffect, useMemo } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { db } from '../firebase';
import { collection, onSnapshot, doc, setDoc } from 'firebase/firestore';
import { 
  Building2, 
  Users, 
  UserCheck, 
  Activity, 
  Search, 
  Calendar, 
  Plus, 
  Check, 
  AlertTriangle, 
  HelpCircle,
  FileText,
  TrendingDown,
  TrendingUp,
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { OperationalRecord, Agency } from '../types';

export const PresenceDashboard: React.FC = () => {
  const { state: globalState, getFilteredAgencies, isReadOnly } = useBusinessState();

  const agencies = useMemo(() => getFilteredAgencies(), [globalState.agencies, getFilteredAgencies]);

  // --- STATE ---
  const [activeTab, setActiveTab] = useState<'dashboard' | 'saisie'>('dashboard');
  const [records, setRecords] = useState<OperationalRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Selection/Filtering
  const [selectedDate, setSelectedDate] = useState<string>('2026-07-18');
  const [selectedSector, setSelectedSector] = useState<'all' | 'Patrick' | 'Herman'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Saisie Form States
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formTotalSoftware, setFormTotalSoftware] = useState<string>('20');
  const [formConnected, setFormConnected] = useState<string>('12');
  const [formToDeploy, setFormToDeploy] = useState<string>('2');
  const [formToRedeploy, setFormToRedeploy] = useState<string>('1');
  const [formToDeactivate, setFormToDeactivate] = useState<string>('1');
  const [formInactive, setFormInactive] = useState<string>('1');
  const [formToActivate, setFormToActivate] = useState<string>('1');
  const [formLost, setFormLost] = useState<string>('0');
  const [formAbandoned, setFormAbandoned] = useState<string>('1');
  const [formBroken, setFormBroken] = useState<string>('1');
  const [formObservations, setFormObservations] = useState<string>('');
  const [formSuccess, setFormSuccess] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // List of filtered Kinshasa agencies
  const agenciesList = useMemo(() => agencies || [], [agencies]);

  // --- SYNC REAL-TIME OPERATIONAL RECORDS ---
  useEffect(() => {
    setLoading(true);
    const unsub = onSnapshot(collection(db, 'operational_records'), (snapshot) => {
      const recordsList: OperationalRecord[] = [];
      snapshot.forEach((docSnap) => {
        recordsList.push(docSnap.data() as OperationalRecord);
      });
      setRecords(recordsList);
      setLoading(false);
    }, (err) => {
      console.error("Error loading presence operational_records:", err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // --- INTERACTIVE FORM CALCULATIONS ---
  const currentRecordAbsences = useMemo(() => {
    const total = parseInt(formTotalSoftware) || 0;
    const con = parseInt(formConnected) || 0;
    const dep = parseInt(formToDeploy) || 0;
    const red = parseInt(formToRedeploy) || 0;
    const dea = parseInt(formToDeactivate) || 0;
    const ina = parseInt(formInactive) || 0;
    const act = parseInt(formToActivate) || 0;
    const los = parseInt(formLost) || 0;
    const aba = parseInt(formAbandoned) || 0;
    const bro = parseInt(formBroken) || 0;
    return total - con - dep - red - dea - ina - act - los - aba - bro;
  }, [formTotalSoftware, formConnected, formToDeploy, formToRedeploy, formToDeactivate, formInactive, formToActivate, formLost, formAbandoned, formBroken]);

  // Handle Saisie Agency Selection change to preload existing records
  const handleFormAgencyChange = (agencyId: string) => {
    setFormAgencyId(agencyId);
    if (!agencyId) return;

    const existing = records.find(r => r.agencyId === agencyId && r.date === selectedDate);
    if (existing) {
      setFormTotalSoftware(existing.totalSoftware.toString());
      setFormConnected(existing.connected.toString());
      setFormToDeploy(existing.toDeploy.toString());
      setFormToRedeploy(existing.toRedeploy.toString());
      setFormToDeactivate(existing.toDeactivate.toString());
      setFormInactive(existing.inactive.toString());
      setFormToActivate(existing.toActivate.toString());
      setFormLost(existing.lost.toString());
      setFormAbandoned(existing.abandoned.toString());
      setFormBroken(existing.broken.toString());
      setFormObservations(existing.observations);
      setFormSuccess('Rapport existant trouvé. Vos saisies écraseront l\'ancienne version.');
    } else {
      setFormTotalSoftware('20');
      setFormConnected('12');
      setFormToDeploy('2');
      setFormToRedeploy('1');
      setFormToDeactivate('1');
      setFormInactive('1');
      setFormToActivate('1');
      setFormLost('0');
      setFormAbandoned('1');
      setFormBroken('1');
      setFormObservations('');
      setFormSuccess('');
    }
  };

  // --- DYNAMIC DASHBOARD AGGREGATIONS ---
  const presenceMetrics = useMemo(() => {
    let agenciesToSum = agenciesList;
    if (selectedSector !== 'all') {
      agenciesToSum = agenciesToSum.filter(a => a.sector === selectedSector);
    }

    let totalSoftware = 0;
    let totalConnected = 0;
    let totalDeployRedeploy = 0;
    let totalAbsences = 0;
    let totalFaulty = 0;

    const items = agenciesToSum.map(agency => {
      // Find matching operational record
      const r = records.find(rec => rec.agencyId === agency.id && rec.date === selectedDate);
      
      const software = r ? r.totalSoftware : 20;
      const connected = r ? r.connected : 15;
      const toDeploy = r ? r.toDeploy : 2;
      const toRedeploy = r ? r.toRedeploy : 1;
      const toDeactivate = r ? r.toDeactivate : 0;
      const inactive = r ? r.inactive : 0;
      const toActivate = r ? r.toActivate : 0;
      const lost = r ? r.lost : 0;
      const abandoned = r ? r.abandoned : 1;
      const broken = r ? r.broken : 1;

      // Formula: dailyAbsences = software - connected - deploying - redeploying - ...
      const absences = r ? r.dailyAbsences : (software - connected - toDeploy - toRedeploy - toDeactivate - inactive - toActivate - lost - abandoned - broken);
      const assiduiteRate = software > 0 ? ((software - absences) / software) * 100 : 100;

      // Add metrics to totals
      totalSoftware += software;
      totalConnected += connected;
      totalDeployRedeploy += (toDeploy + toRedeploy);
      totalAbsences += absences;
      totalFaulty += (lost + abandoned + broken);

      // Assiduité level mapping
      let level: 'excellent' | 'moderate' | 'alert' = 'excellent';
      if (assiduiteRate >= 90) {
        level = 'excellent';
      } else if (assiduiteRate >= 75) {
        level = 'moderate';
      } else {
        level = 'alert';
      }

      return {
        agencyId: agency.id,
        agencyName: agency.name,
        sector: agency.sector,
        manager: agency.manager,
        software,
        connected,
        absences,
        broken,
        assiduiteRate,
        level,
        rawRecord: r
      };
    });

    const averageAttendanceRate = totalSoftware > 0 ? ((totalSoftware - totalAbsences) / totalSoftware) * 100 : 100;
    const averageConnectionRate = totalSoftware > 0 ? (totalConnected / totalSoftware) * 100 : 100;

    return {
      items,
      totalSoftware,
      totalConnected,
      totalDeployRedeploy,
      totalAbsences,
      totalFaulty,
      averageAttendanceRate,
      averageConnectionRate
    };
  }, [agenciesList, records, selectedDate, selectedSector]);

  // Filtering displayed items
  const displayedItems = useMemo(() => {
    let list = presenceMetrics.items;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      list = list.filter(i => 
        i.agencyName.toLowerCase().includes(q) ||
        i.manager.toLowerCase().includes(q)
      );
    }
    // Sort worst attendance rate first
    return [...list].sort((a, b) => a.assiduiteRate - b.assiduiteRate);
  }, [presenceMetrics.items, searchQuery]);

  // Chart sector comparison data
  const chartSectorData = useMemo(() => {
    const patrickItems = presenceMetrics.items.filter(i => i.sector === 'Patrick');
    const hermanItems = presenceMetrics.items.filter(i => i.sector === 'Herman');

    const sumSec = (list: any[]) => {
      let soft = 0, abs = 0, con = 0;
      list.forEach(i => {
        soft += i.software;
        abs += i.absences;
        con += i.connected;
      });
      return {
        attendanceRate: soft > 0 ? ((soft - abs) / soft) * 100 : 100,
        connectionRate: soft > 0 ? (con / soft) * 100 : 100
      };
    };

    const patResult = sumSec(patrickItems);
    const herResult = sumSec(hermanItems);

    return [
      { name: 'Secteur Patrick', 'Taux de Présence (%)': parseFloat(patResult.attendanceRate.toFixed(1)), 'Taux de Connexion (%)': parseFloat(patResult.connectionRate.toFixed(1)) },
      { name: 'Secteur Herman', 'Taux de Présence (%)': parseFloat(herResult.attendanceRate.toFixed(1)), 'Taux de Connexion (%)': parseFloat(herResult.connectionRate.toFixed(1)) }
    ];
  }, [presenceMetrics.items]);

  // Worst performing agencies chart
  const chartWorstAgencies = useMemo(() => {
    return [...presenceMetrics.items]
      .sort((a, b) => b.absences - a.absences)
      .slice(0, 8)
      .map(i => ({
        name: i.agencyName.replace('Kinshasa.', ''),
        'Nombre d\'Absents': i.absences,
        'Capacité Logicielle': i.software
      }));
  }, [presenceMetrics.items]);

  // --- SUBMISSIONS ---
  const handleSaisieSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setIsSubmitting(true);

    if (!formAgencyId) {
      setFormError('Veuillez sélectionner l\'agence concernée.');
      setIsSubmitting(false);
      return;
    }

    const agency = agenciesList.find(a => a.id === formAgencyId);
    if (!agency) {
      setFormError('Agence introuvable.');
      setIsSubmitting(false);
      return;
    }

    const totalSoftware = parseInt(formTotalSoftware) || 0;
    const connected = parseInt(formConnected) || 0;
    const toDeploy = parseInt(formToDeploy) || 0;
    const toRedeploy = parseInt(formToRedeploy) || 0;
    const toDeactivate = parseInt(formToDeactivate) || 0;
    const inactive = parseInt(formInactive) || 0;
    const toActivate = parseInt(formToActivate) || 0;
    const lost = parseInt(formLost) || 0;
    const abandoned = parseInt(formAbandoned) || 0;
    const broken = parseInt(formBroken) || 0;

    // Strict validation
    const sumAllFields = connected + toDeploy + toRedeploy + toDeactivate + inactive + toActivate + lost + abandoned + broken;
    if (sumAllFields > totalSoftware) {
      setFormError(`Erreur d'incohérence logique : La somme des états (${sumAllFields}) dépasse le total de terminaux enregistrés sur le logiciel (${totalSoftware}).`);
      setIsSubmitting(false);
      return;
    }

    const dailyAbsences = totalSoftware - sumAllFields;
    const operationalCommissionnaires = connected + toDeploy + toRedeploy;
    const recordId = `oprec-${formAgencyId}-${selectedDate}`;

    try {
      const newRecord: OperationalRecord = {
        id: recordId,
        date: selectedDate,
        agencyId: formAgencyId,
        agencyName: agency.name,
        sector: agency.sector,
        manager: agency.manager,
        totalSoftware,
        connected,
        toDeploy,
        toRedeploy,
        toDeactivate,
        inactive,
        toActivate,
        lost,
        abandoned,
        broken,
        observations: formObservations || 'Suivi quotidien de la présence sur terrain.',
        dailyAbsences,
        operationalCommissionnaires,
        lastUpdatedAt: new Date().toISOString(),
        lastUpdatedBy: 'Manager Saisie'
      };

      await setDoc(doc(db, 'operational_records', recordId), newRecord);
      setFormSuccess(`Présence enregistrée pour l'agence ${agency.name} le ${selectedDate}. Absences détectées: ${dailyAbsences}.`);
      
      // Clear values
      setFormObservations('');
    } catch (err) {
      console.error(err);
      setFormError("Une erreur est survenue lors de l'insertion dans Firestore.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6" id="presence-dashboard-panel">
      {/* Visual Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-[#1e1b4b] border border-slate-800 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] bg-[#00C2FF]/20 text-[#00C2FF] border border-cyan-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                Performance Dashboard #3
              </span>
              <span className="text-[9px] bg-slate-800 text-slate-300 font-bold px-2 py-0.5 rounded-full uppercase font-mono">
                Présence sur Terrain
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mt-1.5 font-sans">
              Pilotage Opérationnel – Présence sur Terrain
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl font-medium">
              Mesure en temps réel du taux d'absentéisme et d'assiduité du réseau de commissionnaires. Analyse par secteur et surveillance des pannes logicielles.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'dashboard' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Suivi Assiduité
            </button>
            <button
              onClick={() => setActiveTab('saisie')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'saisie' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Déclaration Absences
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'dashboard' ? (
        <>
          {/* Controls Bar */}
          <div className="flex flex-col lg:flex-row gap-4 items-stretch justify-between bg-[#111827] p-4 rounded-2xl border border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              {/* Date selection */}
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
                <Calendar className="w-4 h-4 text-[#00C2FF]" />
                <span className="text-[10px] font-bold font-mono text-slate-500 uppercase">DATE :</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-xs font-bold text-white bg-transparent focus:outline-none cursor-pointer font-mono"
                />
              </div>

              {/* Sector selection */}
              <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1">
                <span className="text-[10px] font-bold font-mono text-slate-500 px-1 uppercase">Secteur:</span>
                <button
                  onClick={() => setSelectedSector('all')}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${selectedSector === 'all' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400'}`}
                >
                  Tous
                </button>
                <button
                  onClick={() => setSelectedSector('Patrick')}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${selectedSector === 'Patrick' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400'}`}
                >
                  Patrick
                </button>
                <button
                  onClick={() => setSelectedSector('Herman')}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${selectedSector === 'Herman' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400'}`}
                >
                  Herman
                </button>
              </div>
            </div>

            <div className="relative flex-1 lg:max-w-xs">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filtrer agence, manager..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-white focus:outline-none focus:border-[#00C2FF] placeholder-slate-500 transition-all"
              />
            </div>
          </div>

          {/* Premium BI KPI Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Average Attendance Rate */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Taux d'Assiduité Moyen</span>
              <h3 className={`text-xl font-black mt-1 ${presenceMetrics.averageAttendanceRate >= 85 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {presenceMetrics.averageAttendanceRate.toFixed(1)}%
              </h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Commissionnaires actifs sur terrain</p>
            </div>

            {/* Connection rate */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Taux de Connexion</span>
              <h3 className="text-xl font-black text-white mt-1">{presenceMetrics.averageConnectionRate.toFixed(1)}%</h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Synchronisation active sur logiciel</p>
            </div>

            {/* Software terminals capacity */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Total Terminaux Actifs</span>
              <h3 className="text-xl font-black text-white mt-1">{presenceMetrics.totalSoftware}</h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Nombre de logiciels opérationnels</p>
            </div>

            {/* Absences count */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Total Absents Réseau</span>
              <h3 className="text-xl font-black text-rose-400 mt-1">{presenceMetrics.totalAbsences}</h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Perte temporaire de main d'oeuvre</p>
            </div>

            {/* Hardwares in fault */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Terminaux en Panne</span>
              <h3 className="text-xl font-black text-amber-400 mt-1">{presenceMetrics.totalFaulty}</h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Matériel perdu, volé ou défectueux</p>
            </div>
          </div>

          {/* Recharts Plots Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sector Attendance Rates */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 shadow-xs">
              <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest mb-4">Assiduité Comparative par Secteur</h4>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartSectorData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: 12 }}
                      itemStyle={{ fontSize: 11, color: '#F1F5F9' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                    <Bar dataKey="Taux de Présence (%)" fill="#00C2FF" name="Présence (%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Taux de Connexion (%)" fill="#6366f1" name="Connexion (%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Worst performing agencies */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 shadow-xs">
              <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest mb-4">Top 8 Agences par Volume d'Absences</h4>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartWorstAgencies} layout="vertical" margin={{ top: 5, right: 5, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis type="number" stroke="#64748B" fontSize={10} tickLine={false} />
                    <YAxis type="category" dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: 12 }}
                      itemStyle={{ fontSize: 11, color: '#F1F5F9' }}
                    />
                    <Bar dataKey="Nombre d'Absents" fill="#EF4444" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Matrix table list of all agencies presence status */}
          <div className="bg-[#111827] border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
              <div>
                <h3 className="text-sm font-black text-white font-sans">Matrice d'Assiduité Opérationnelle du Terrain</h3>
                <p className="text-[10px] text-slate-500 font-sans mt-0.5">Surveillance des commissionnaires et indicateurs de performance basés sur les absences.</p>
              </div>
              <span className="text-[10px] font-mono bg-indigo-950 border border-indigo-900/40 font-bold px-3 py-1 rounded-full text-indigo-400">
                {displayedItems.length} agences chargées
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest bg-slate-900/30">
                    <th className="py-4 px-6">Agence / Responsable</th>
                    <th className="py-4 px-4 text-center">Logiciels Totaux</th>
                    <th className="py-4 px-4 text-center">Connectés</th>
                    <th className="py-4 px-4 text-center">Pannes / Pertes</th>
                    <th className="py-4 px-4 text-center">Absents (FC)</th>
                    <th className="py-4 px-4 text-right">Taux d'Assiduité</th>
                    <th className="py-4 px-6 text-center">Indicateur de Rendement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {displayedItems.map((item) => (
                    <tr key={item.agencyId} className="hover:bg-slate-900/40 transition-colors text-xs font-medium text-slate-300">
                      {/* Agency Name */}
                      <td className="py-3 px-6">
                        <div className="flex flex-col">
                          <span className="font-bold text-white text-xs">{item.agencyName}</span>
                          <span className="text-[10px] text-slate-500 font-semibold mt-0.5">{item.manager} ({item.sector})</span>
                        </div>
                      </td>

                      {/* Total software */}
                      <td className="py-3 px-4 text-center font-mono font-bold text-white">
                        {item.software}
                      </td>

                      {/* Connected */}
                      <td className="py-3 px-4 text-center font-mono text-slate-300">
                        {item.connected}
                      </td>

                      {/* Broken/losses */}
                      <td className="py-3 px-4 text-center font-mono text-amber-400">
                        {item.broken}
                      </td>

                      {/* Daily Absences */}
                      <td className="py-3 px-4 text-center font-mono text-rose-400 font-bold">
                        {item.absences}
                      </td>

                      {/* Rate */}
                      <td className="py-3 px-4 text-right font-mono font-bold text-white">
                        {item.assiduiteRate.toFixed(1)}%
                      </td>

                      {/* Yield Level tag */}
                      <td className="py-3 px-6 text-center">
                        <div className="flex items-center justify-center">
                          {item.level === 'excellent' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 rounded-md text-[10px] font-black uppercase">
                              Excellent
                            </span>
                          )}
                          {item.level === 'moderate' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-950/40 text-amber-400 border border-amber-900/40 rounded-md text-[10px] font-black uppercase">
                              Modéré
                            </span>
                          )}
                          {item.level === 'alert' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-950/40 text-rose-400 border border-rose-900/40 rounded-md text-[10px] font-black uppercase">
                              Critique
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Daily Saisie Declaration Absence Form */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-sm font-black text-white uppercase tracking-wider mb-4 border-b border-slate-800 pb-3">
              Formulaire de Contrôle des Présences Terrain
            </h3>

            {formSuccess && (
              <div className="p-3.5 mb-5 bg-emerald-950/40 border border-emerald-500/25 rounded-xl text-emerald-400 text-xs font-bold">
                {formSuccess}
              </div>
            )}
            {formError && (
              <div className="p-3.5 mb-5 bg-rose-950/40 border border-rose-500/25 rounded-xl text-rose-400 text-xs font-bold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaisieSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Agency */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Agence inspectée</label>
                  <select
                    value={formAgencyId}
                    onChange={(e) => handleFormAgencyChange(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF] cursor-pointer"
                  >
                    <option value="">-- Choisir une agence --</option>
                    {agenciesList.map(a => (
                      <option key={a.id} value={a.id} className="bg-slate-950 text-white">{a.name}</option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Date de contrôle</label>
                  <input
                    type="date"
                    required
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold font-mono text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-850 rounded-2xl space-y-4">
                <span className="text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest block">Décomposition des États de Connexion (Somme des terminaux)</span>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {/* Total Logiciels */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Capacité Logiciels (Total)</label>
                    <input
                      type="number"
                      required
                      value={formTotalSoftware}
                      onChange={(e) => setFormTotalSoftware(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* Connected */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Connectés (Actifs)</label>
                    <input
                      type="number"
                      required
                      value={formConnected}
                      onChange={(e) => setFormConnected(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* To Deploy */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">À Déployer</label>
                    <input
                      type="number"
                      required
                      value={formToDeploy}
                      onChange={(e) => setFormToDeploy(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* To Redeploy */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">À Redéployer</label>
                    <input
                      type="number"
                      required
                      value={formToRedeploy}
                      onChange={(e) => setFormToRedeploy(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* To Deactivate */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">À Désactiver</label>
                    <input
                      type="number"
                      required
                      value={formToDeactivate}
                      onChange={(e) => setFormToDeactivate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* Inactive */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Inactifs</label>
                    <input
                      type="number"
                      required
                      value={formInactive}
                      onChange={(e) => setFormInactive(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* To Activate */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">À Activer</label>
                    <input
                      type="number"
                      required
                      value={formToActivate}
                      onChange={(e) => setFormToActivate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* Lost */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Terminaux Perdus</label>
                    <input
                      type="number"
                      required
                      value={formLost}
                      onChange={(e) => setFormLost(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* Abandoned */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Abandonnés</label>
                    <input
                      type="number"
                      required
                      value={formAbandoned}
                      onChange={(e) => setFormAbandoned(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>

                  {/* Broken */}
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">En Panne</label>
                    <input
                      type="number"
                      required
                      value={formBroken}
                      onChange={(e) => setFormBroken(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-white font-mono"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-between text-xs font-bold">
                  <span className="text-slate-400">Total états saisis : <strong className="text-white font-mono">{parseInt(formConnected) + parseInt(formToDeploy) + parseInt(formToRedeploy) + parseInt(formToDeactivate) + parseInt(formInactive) + parseInt(formToActivate) + parseInt(formLost) + parseInt(formAbandoned) + parseInt(formBroken)}</strong></span>
                  <span className="text-rose-400">Absences calculées : <strong className="font-mono">{currentRecordAbsences}</strong></span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Observations Opérationnelles</label>
                <textarea
                  value={formObservations}
                  onChange={(e) => setFormObservations(e.target.value)}
                  placeholder="Facteurs d'absence, conditions climatiques, coupures d'électricité..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-[#00C2FF] hover:bg-cyan-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <span>Enregistrement en cours...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Sauvegarder le Rapport Opérationnel</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest">Aide de Contrôle</h4>
            <div className="text-xs text-slate-400 space-y-3 leading-relaxed">
              <p>
                Le <strong className="text-white">Taux d'Assiduité</strong> est l'indicateur clé du pilotage opérationnel basé sur les absences terrain.
              </p>
              <p>
                La formule comptabilise tous les agents n'étant rattachés à aucun état de connexion actif (Connecté, À déployer, À redéployer, Inactif, Panne, etc.) sur la capacité logicielle totale.
              </p>
              <p className="font-bold text-white">Seuils d'Assiduité :</p>
              <ul className="list-disc list-inside space-y-1 pl-1.5 font-bold text-[11px]">
                <li className="text-emerald-400">Excellent : Taux &ge; 90%</li>
                <li className="text-amber-400">Modéré : 75% - 89%</li>
                <li className="text-rose-400">Critique (Alerte) : &lt; 75%</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
