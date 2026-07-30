import React, { useState, useMemo } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { 
  Building2, 
  Receipt, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Calendar, 
  Plus, 
  Check, 
  Sliders, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  HelpCircle,
  Clock,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  LineChart, 
  Line 
} from 'recharts';
import { PilotageStartDebt, PilotageDailyDebt, Agency } from '../types';

export const DebtDashboard: React.FC = () => {
  const { 
    state, 
    addPilotageStartDebt, 
    addPilotageDailyDebt 
  } = useBusinessState();

  // Selection states
  const [selectedDate, setSelectedDate] = useState<string>('2026-07-17');
  const [selectedSector, setSelectedSector] = useState<'all' | 'Patrick' | 'Herman'>('all');
  const [selectedAgencyFilter, setSelectedAgencyFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'saisie'>('dashboard');

  // Daily Entry Form States
  const [saisieTab, setSaisieTab] = useState<'daily' | 'start'>('daily');
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formMonth, setFormMonth] = useState<string>('Juillet 2026');
  const [formObservation, setFormObservation] = useState<string>('');
  
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Helper lists matching 22 agencies
  const agenciesList = useMemo(() => state.agencies || [], [state.agencies]);

  // Calendar previous day helper
  const getPreviousDayStr = (dateStr: string) => {
    const d = new Date(dateStr);
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  };

  // 1. DYNAMIC CALCULATIONS FOR THE SELECTED DATE
  const dailyDebts = useMemo(() => state.pilotageDailyDebts || [], [state.pilotageDailyDebts]);
  const startDebts = useMemo(() => state.pilotageStartDebts || [], [state.pilotageStartDebts]);

  const debtMetrics = useMemo(() => {
    let agenciesToInspect = agenciesList;
    if (selectedSector !== 'all') {
      agenciesToInspect = agenciesToInspect.filter(a => a.sector === selectedSector);
    }
    if (selectedAgencyFilter !== 'all') {
      agenciesToInspect = agenciesToInspect.filter(a => a.id === selectedAgencyFilter);
    }

    const prevDateStr = getPreviousDayStr(selectedDate);
    
    let totalStartDebt = 0;
    let totalCurrentDebt = 0;
    let totalPrevDebt = 0;
    
    let increaseCount = 0;
    let decreaseCount = 0;
    let stableCount = 0;

    const items = agenciesToInspect.map(agency => {
      // Starting debt for month
      const startObj = startDebts.find(d => d.agencyId === agency.id); // Defaulting to matching month
      const startAmount = startObj ? startObj.amount : 1500000; // default fallback
      
      // Debt on selected date
      const matchedCurrent = dailyDebts.filter(d => d.agencyId === agency.id && d.date === selectedDate);
      const currentObj = matchedCurrent.length > 0 
        ? [...matchedCurrent].sort((a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime())[0]
        : null;
      
      let currentAmount = startAmount;
      if (currentObj) {
        currentAmount = currentObj.amount;
      } else {
        const debtsOnOrBefore = dailyDebts.filter(d => d.agencyId === agency.id && d.date <= selectedDate);
        if (debtsOnOrBefore.length > 0) {
          const sortedOnOrBefore = [...debtsOnOrBefore].sort((a, b) => 
            b.date.localeCompare(a.date) || 
            new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()
          );
          currentAmount = sortedOnOrBefore[0].amount;
        }
      }

      // Debt on previous date (Dette Veille)
      const matchedPrev = dailyDebts.filter(d => d.agencyId === agency.id && d.date === prevDateStr);
      const prevObj = matchedPrev.length > 0
        ? [...matchedPrev].sort((a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime())[0]
        : null;
      
      // Smart Fallback: if no record exists for the exact previous day, find the most recent recorded debt strictly before the selected date
      let prevAmount = startAmount;
      if (prevObj) {
        prevAmount = prevObj.amount;
      } else {
        const debtsBefore = dailyDebts.filter(d => d.agencyId === agency.id && d.date < selectedDate);
        if (debtsBefore.length > 0) {
          const sortedDebtsBefore = [...debtsBefore].sort((a, b) => 
            b.date.localeCompare(a.date) || 
            new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()
          );
          prevAmount = sortedDebtsBefore[0].amount;
        }
      }

      const dailyDiff = currentAmount - prevAmount;
      const monthlyDiff = currentAmount - startAmount;

      // Status indicator
      let status: 'up' | 'down' | 'stable' = 'stable';
      if (dailyDiff > 0) {
        status = 'up';
        increaseCount++;
      } else if (dailyDiff < 0) {
        status = 'down';
        decreaseCount++;
      } else {
        status = 'stable';
        stableCount++;
      }

      totalStartDebt += startAmount;
      totalCurrentDebt += currentAmount;
      totalPrevDebt += prevAmount;

      return {
        agencyId: agency.id,
        agencyName: agency.name,
        sector: agency.sector,
        manager: agency.manager,
        startAmount,
        currentAmount,
        prevAmount,
        dailyDiff,
        monthlyDiff,
        status
      };
    });

    const totalDailyDiff = totalCurrentDebt - totalPrevDebt;
    const totalMonthlyDiff = totalCurrentDebt - totalStartDebt;
    const globalRemboursementRate = totalStartDebt > 0 ? ((totalStartDebt - totalCurrentDebt) / totalStartDebt) * 100 : 0;

    return {
      items,
      totalStartDebt,
      totalCurrentDebt,
      totalPrevDebt,
      totalDailyDiff,
      totalMonthlyDiff,
      globalRemboursementRate,
      increaseCount,
      decreaseCount,
      stableCount
    };
  }, [agenciesList, startDebts, dailyDebts, selectedDate, selectedSector, selectedAgencyFilter]);

  // Filtered list of items for display
  const displayedItems = useMemo(() => {
    let list = debtMetrics.items;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      list = list.filter(item => 
        item.agencyName.toLowerCase().includes(q) ||
        item.manager.toLowerCase().includes(q)
      );
    }
    return list;
  }, [debtMetrics.items, searchQuery]);

  // Evolution chart data for the selected agency or network average
  const chartEvolutionData = useMemo(() => {
    // Generate dates list from July 1st to selected date
    const dates: string[] = [];
    const baseDate = new Date('2026-07-01');
    const selD = new Date(selectedDate);
    
    while (baseDate <= selD) {
      dates.push(baseDate.toISOString().split('T')[0]);
      baseDate.setDate(baseDate.getDate() + 1);
    }

    // If a specific agency is selected
    if (selectedAgencyFilter !== 'all') {
      const agency = agenciesList.find(a => a.id === selectedAgencyFilter);
      if (!agency) return [];
      
      const startObj = startDebts.find(d => d.agencyId === agency.id);
      const startAmount = startObj ? startObj.amount : 1500000;

      return dates.map(dt => {
        const dObj = dailyDebts.find(d => d.agencyId === agency.id && d.date === dt);
        return {
          date: dt.slice(8, 10) + '/07',
          'Dette en Cours': dObj ? dObj.amount : startAmount,
          'Dette Initiale': startAmount
        };
      });
    }

    // Consolidated network average
    return dates.map(dt => {
      let sumCurrent = 0;
      let sumStart = 0;

      agenciesList.forEach(agency => {
        const startObj = startDebts.find(d => d.agencyId === agency.id);
        const startAmount = startObj ? startObj.amount : 1500000;
        const dObj = dailyDebts.find(d => d.agencyId === agency.id && d.date === dt);
        
        sumStart += startAmount;
        sumCurrent += dObj ? dObj.amount : startAmount;
      });

      return {
        date: dt.slice(8, 10) + '/07',
        'Dette en Cours': sumCurrent,
        'Dette Initiale': sumStart
      };
    });
  }, [selectedDate, selectedAgencyFilter, agenciesList, dailyDebts, startDebts]);

  // Saisie submission handler
  const handleSaisieSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setIsSaving(true);

    if (!formAgencyId) {
      setErrorMsg("Veuillez sélectionner l'agence.");
      setIsSaving(false);
      return;
    }

    const agency = agenciesList.find(a => a.id === formAgencyId);
    if (!agency) {
      setErrorMsg("Agence introuvable.");
      setIsSaving(false);
      return;
    }

    const amountNum = Number(formAmount);
    if (amountNum < 0) {
      setErrorMsg("Le montant de la dette ne peut pas être négatif.");
      setIsSaving(false);
      return;
    }

    try {
      if (saisieTab === 'start') {
        // Add Starting Debt Reference
        const startRecord: PilotageStartDebt = {
          id: `p-start-${formAgencyId}-${formMonth.replace(' ', '-')}`,
          month: formMonth,
          sector: agency.sector as 'Patrick' | 'Herman',
          manager: agency.sector === 'Patrick' ? 'Patrick MUBIAYI' : 'Herman NKELA',
          agencyId: formAgencyId,
          agencyName: agency.name,
          amount: amountNum,
          registrationDate: formDate,
          observation: formObservation || 'Situation de référence initiale',
          createdAt: new Date().toISOString()
        };
        await addPilotageStartDebt(startRecord);
        setSuccessMsg(`Situation de référence enregistrée pour ${agency.name} (${formMonth}) : ${formatFC(amountNum)}.`);
      } else {
        // Add Daily Debt Entry
        const dailyRecord: PilotageDailyDebt = {
          id: `p-daily-${formAgencyId}-${formDate}-${Date.now()}`,
          date: formDate,
          month: formMonth,
          sector: agency.sector as 'Patrick' | 'Herman',
          manager: agency.sector === 'Patrick' ? 'Patrick MUBIAYI' : 'Herman NKELA',
          agencyId: formAgencyId,
          agencyName: agency.name,
          amount: amountNum,
          observation: formObservation || 'Saisie de contrôle journalier',
          createdAt: new Date().toISOString()
        };
        await addPilotageDailyDebt(dailyRecord);
        setSelectedDate(formDate);
        setActiveTab('dashboard');
        setSuccessMsg(`Saisie quotidienne enregistrée pour ${agency.name} le ${formDate} : ${formatFC(amountNum)}.`);
      }

      // Reset inputs
      setFormAmount('');
      setFormObservation('');
    } catch (err) {
      console.error(err);
      setErrorMsg("Erreur lors de la persistance de l'opération.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6" id="debt-dashboard-panel">
      {/* Upper Title Block */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-[#1e1b4b] border border-slate-800 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                Performance Dashboard #2
              </span>
              <span className="text-[9px] bg-slate-800 text-slate-300 font-bold px-2 py-0.5 rounded-full uppercase font-mono">
                Suivi des Créances
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mt-1.5 font-sans">
              Pilotage Opérationnel – Évolution des Dettes
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl font-medium">
              Analyse dynamique de l'augmentation ou diminution des encours de caisse. Comparatif quotidien de l'assainissement du portefeuille financier.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'dashboard' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Analyse & Suivi
            </button>
            <button
              onClick={() => setActiveTab('saisie')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'saisie' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Formulaire de Saisie
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'dashboard' ? (
        <>
          {/* Filters Line */}
          <div className="flex flex-col lg:flex-row gap-4 items-stretch justify-between bg-[#111827] p-4 rounded-2xl border border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              {/* Date Selector */}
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

              {/* Sector selector */}
              <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1">
                <span className="text-[10px] font-bold font-mono text-slate-500 px-1 uppercase">Secteur :</span>
                <button
                  onClick={() => { setSelectedSector('all'); setSelectedAgencyFilter('all'); }}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${selectedSector === 'all' ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:text-white'}`}
                >
                  Tous
                </button>
                <button
                  onClick={() => { setSelectedSector('Patrick'); setSelectedAgencyFilter('all'); }}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${selectedSector === 'Patrick' ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:text-white'}`}
                >
                  Patrick
                </button>
                <button
                  onClick={() => { setSelectedSector('Herman'); setSelectedAgencyFilter('all'); }}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${selectedSector === 'Herman' ? 'bg-indigo-500/20 text-indigo-300' : 'text-slate-400 hover:text-white'}`}
                >
                  Herman
                </button>
              </div>

              {/* Agency Quick Filter */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-2">
                <span className="text-[10px] font-bold font-mono text-slate-500 uppercase">Agence:</span>
                <select
                  value={selectedAgencyFilter}
                  onChange={(e) => setSelectedAgencyFilter(e.target.value)}
                  className="text-xs font-bold text-white bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-slate-900 text-white">Toutes (22 agences)</option>
                  {agenciesList
                    .filter(a => selectedSector === 'all' || a.sector === selectedSector)
                    .map(a => (
                      <option key={a.id} value={a.id} className="bg-slate-900 text-white">{a.name}</option>
                    ))}
                </select>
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

          {/* Premium BI KPI Cards row */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Start Debt */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Dette Départ Mois</span>
              <h3 className="text-xl font-black text-white mt-1">{formatFC(debtMetrics.totalStartDebt)}</h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Situation de référence initiale</p>
            </div>

            {/* Current Debt */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Dette en Cours</span>
              <h3 className="text-xl font-black text-white mt-1">{formatFC(debtMetrics.totalCurrentDebt)}</h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Saisie pour le jour sélectionné</p>
            </div>

            {/* Monthly Variation */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Évolution Mensuelle</span>
              <h3 className={`text-xl font-black mt-1 ${debtMetrics.totalMonthlyDiff <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {debtMetrics.totalMonthlyDiff > 0 ? '+' : ''}{formatFC(debtMetrics.totalMonthlyDiff)}
              </h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Variation cumulée du mois</p>
            </div>

            {/* Monthly Repayment rate */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md">
              <span className="text-[10px] font-bold font-mono text-slate-500 uppercase block">Taux d'Apurement</span>
              <h3 className={`text-xl font-black mt-1 ${debtMetrics.globalRemboursementRate >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {debtMetrics.globalRemboursementRate.toFixed(1)}%
              </h3>
              <p className="text-[9px] text-slate-500 mt-1 font-sans">Pourcentage de réduction global</p>
            </div>

            {/* Distribution counts */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-md flex flex-col justify-between">
              <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">État Évolution Réseau</span>
              <div className="flex items-center gap-3.5 mt-2 text-xs font-bold">
                <span className="text-emerald-400 flex items-center gap-1">🟢 {debtMetrics.decreaseCount}</span>
                <span className="text-rose-400 flex items-center gap-1">🔴 {debtMetrics.increaseCount}</span>
                <span className="text-amber-400 flex items-center gap-1">🟡 {debtMetrics.stableCount}</span>
              </div>
            </div>
          </div>

          {/* Beautiful Evolution Plot and Comparative Bars */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Line plot curve of evolution */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 shadow-xs lg:col-span-2">
              <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest mb-4">
                {selectedAgencyFilter === 'all' ? "Courbe d'Évolution Globale des Créances (Kinshasa)" : "Courbe d'Évolution Individuelle de l'Agence"}
              </h4>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartEvolutionData} margin={{ top: 10, right: 10, left: -5, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} />
                    <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: 12 }}
                      itemStyle={{ fontSize: 11, color: '#F1F5F9' }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="Dette en Cours" stroke="#00C2FF" strokeWidth={3} activeDot={{ r: 8 }} name="Encours réel (FC)" />
                    <Line type="monotone" strokeDasharray="5 5" dataKey="Dette Initiale" stroke="#64748B" strokeWidth={1.5} name="Dette Initiale" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Informational Insights Panel */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest mb-3">Diagnostic Financier</h4>
                <div className="space-y-3.5">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Meilleur Assainissement</span>
                    <span className="text-xs font-bold text-emerald-400">
                      {displayedItems.filter(i => i.monthlyDiff < 0).sort((a, b) => a.monthlyDiff - b.monthlyDiff)[0]?.agencyName || 'Aucun'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Hausse de Dette Critique</span>
                    <span className="text-xs font-bold text-rose-400">
                      {displayedItems.filter(i => i.monthlyDiff > 0).sort((a, b) => b.monthlyDiff - a.monthlyDiff)[0]?.agencyName || 'Aucune'}
                    </span>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold block uppercase">Moyenne de créance par Agence</span>
                    <span className="text-xs font-bold text-white font-mono">
                      {formatFC(debtMetrics.totalCurrentDebt / (agenciesList.length || 1))}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-xl text-[11px] text-indigo-300 font-medium">
                La variation quotidienne calcule la différence entre la dette déclarée pour le jour sélectionné et celle déclarée la veille.
              </div>
            </div>
          </div>

          {/* Interactive comparative list showing indicators */}
          <div className="bg-[#111827] border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
              <div>
                <h3 className="text-sm font-black text-white">Évolution Détaillée des Créances Opérationnelles</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Mouvement quotidien des encours et statuts correspondants.</p>
              </div>
              <span className="text-[10px] font-mono bg-indigo-950 border border-indigo-900/30 text-indigo-400 px-3 py-1 rounded-full font-bold">
                {displayedItems.length} agences répertoriées
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest bg-slate-900/30">
                    <th className="py-4 px-6">Agence / Manager</th>
                    <th className="py-4 px-4 text-right">Dette Départ Mois</th>
                    <th className="py-4 px-4 text-right">Dette Veille</th>
                    <th className="py-4 px-4 text-right">Dette du Jour</th>
                    <th className="py-4 px-4 text-center">Statut d'Évolution</th>
                    <th className="py-4 px-4 text-right">Var. Quotidienne</th>
                    <th className="py-4 px-6 text-right">Var. Mensuelle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {displayedItems.map((item) => (
                    <tr key={item.agencyId} className="hover:bg-slate-900/40 transition-colors text-xs font-medium text-slate-300">
                      {/* Identity */}
                      <td className="py-3.5 px-6">
                        <div className="flex flex-col">
                          <span className="font-bold text-white text-xs">{item.agencyName}</span>
                          <span className="text-[10px] text-slate-500 font-semibold mt-0.5">{item.manager} ({item.sector})</span>
                        </div>
                      </td>

                      {/* Monthly start reference */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-400">
                        {formatFC(item.startAmount)}
                      </td>

                      {/* Prev Day debt */}
                      <td className="py-3.5 px-4 text-right font-mono text-slate-400">
                        {formatFC(item.prevAmount)}
                      </td>

                      {/* Today debt */}
                      <td className="py-3.5 px-4 text-right font-mono text-white font-bold">
                        {formatFC(item.currentAmount)}
                      </td>

                      {/* Status Indicator circle color */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center">
                          {item.status === 'down' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 rounded-full text-[10px] font-extrabold uppercase">
                              🟢 Diminution
                            </span>
                          )}
                          {item.status === 'up' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-950/40 text-rose-400 border border-rose-900/40 rounded-full text-[10px] font-extrabold uppercase">
                              🔴 Augmentation
                            </span>
                          )}
                          {item.status === 'stable' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-950/40 text-amber-400 border border-amber-900/40 rounded-full text-[10px] font-extrabold uppercase">
                              🟡 Stable
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Daily variation difference */}
                      <td className={`py-3.5 px-4 text-right font-mono font-bold ${item.dailyDiff < 0 ? 'text-emerald-400' : item.dailyDiff > 0 ? 'text-rose-400' : 'text-amber-400'}`}>
                        {item.dailyDiff > 0 ? '+' : ''}{formatFC(item.dailyDiff)}
                        {item.prevAmount > 0 && item.dailyDiff !== 0 && (
                          <span className="text-[10px] block font-sans text-slate-500 font-semibold mt-0.5">
                            ({item.dailyDiff > 0 ? '+' : ''}{((item.dailyDiff / item.prevAmount) * 100).toFixed(1)}%)
                          </span>
                        )}
                      </td>

                      {/* Monthly cumulative difference */}
                      <td className={`py-3.5 px-6 text-right font-mono font-bold ${item.monthlyDiff < 0 ? 'text-emerald-400' : item.monthlyDiff > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                        {item.monthlyDiff > 0 ? '+' : ''}{formatFC(item.monthlyDiff)}
                        {item.startAmount > 0 && (
                          <span className="text-[10px] block font-sans text-slate-500 font-semibold mt-0.5">
                            ({((item.monthlyDiff / item.startAmount) * 100).toFixed(1)}%)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Pilotage Saisie Form module */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl">
            {/* Form category selection tabs */}
            <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => setSaisieTab('daily')}
                className={`flex-1 py-2.5 text-xs font-black uppercase rounded-lg transition-all cursor-pointer ${saisieTab === 'daily' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                1. Saisie Quotidienne de la Dette
              </button>
              <button
                type="button"
                onClick={() => setSaisieTab('start')}
                className={`flex-1 py-2.5 text-xs font-black uppercase rounded-lg transition-all cursor-pointer ${saisieTab === 'start' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                2. Dette Départ du Mois (Référence)
              </button>
            </div>

            {successMsg && (
              <div className="p-3.5 mb-5 bg-emerald-950/40 border border-emerald-500/25 rounded-xl text-emerald-400 text-xs font-bold">
                {successMsg}
              </div>
            )}
            {errorMsg && (
              <div className="p-3.5 mb-5 bg-rose-950/40 border border-rose-500/25 rounded-xl text-rose-400 text-xs font-bold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSaisieSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Select Agency */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Agence concernée</label>
                  <select
                    value={formAgencyId}
                    onChange={(e) => setFormAgencyId(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF] cursor-pointer"
                  >
                    <option value="">-- Choisir une agence --</option>
                    {agenciesList.map(a => (
                      <option key={a.id} value={a.id} className="bg-slate-950 text-white">{a.name}</option>
                    ))}
                  </select>
                </div>

                {/* Amount entry */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Montant de la créance (FC)</label>
                  <input
                    type="number"
                    required
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    placeholder="Ex: 2300000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm font-semibold font-mono text-white focus:outline-none focus:border-[#00C2FF]"
                  />
                </div>

                {/* Date selection */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Date d'enregistrement</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold font-mono text-white focus:outline-none"
                  />
                </div>

                {/* Target Month */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Mois concerné</label>
                  <select
                    value={formMonth}
                    onChange={(e) => setFormMonth(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:outline-none cursor-pointer"
                  >
                    <option value="Juillet 2026" className="bg-slate-950">Juillet 2026</option>
                    <option value="Août 2026" className="bg-slate-950">Août 2026</option>
                    <option value="Septembre 2026" className="bg-slate-950">Septembre 2026</option>
                  </select>
                </div>
              </div>

              {/* Remarks observations */}
              <div>
                <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Observations / Remarques</label>
                <textarea
                  value={formObservation}
                  onChange={(e) => setFormObservation(e.target.value)}
                  placeholder="Justification, motif de la variation de créance..."
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF]"
                />
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3 bg-[#00C2FF] hover:bg-cyan-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {isSaving ? (
                  <span>Enregistrement en cours...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Sauvegarder dans la base de données</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest">Conseils d'Administration</h4>
            <div className="text-xs text-slate-400 space-y-3 leading-relaxed">
              <p>
                Le <strong className="text-white">Formulaire de Saisie</strong> permet de renseigner d'une part la dette de départ fixe établie au début de chaque mois pour chaque agence, et d'autre part l'encours de dette actualisé jour par jour.
              </p>
              <p>
                Une fois ces deux flux renseignés, le moteur de calcul SBMS v2.0 calcule automatiquement l'évolution mensuelle, l'écart par rapport à la veille et attribue l'indicateur d'évolution visuel :
              </p>
              <ul className="list-disc list-inside space-y-1.5 pl-1.5 font-bold">
                <li className="text-emerald-400">🟢 Diminution : Assainissement financier.</li>
                <li className="text-rose-400">🔴 Augmentation : Alerte d'insolvabilité.</li>
                <li className="text-amber-400">🟡 Stable : Aucune variation d'encours.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
