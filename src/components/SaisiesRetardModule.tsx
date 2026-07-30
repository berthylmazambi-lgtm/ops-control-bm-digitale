import React, { useState, useMemo } from 'react';
import { useBusinessState } from './StateContext';
import { motion } from 'motion/react';
import { 
  CalendarClock, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Search, 
  Building2, 
  Users, 
  Plus, 
  History, 
  Check, 
  ArrowRight,
  Sparkles,
  BookOpen,
  Filter,
  CheckCircle,
  FileText,
  AlertCircle
} from 'lucide-react';
import { CommissionairePresenceRecord, PilotageDailyDebt, CounterOperation } from '../types';

export const SaisiesRetardModule: React.FC = () => {
  const { 
    state, 
    addPresenceRecord, 
    addPilotageDailyDebt, 
    addCounterOperation, 
    addAuditLog 
  } = useBusinessState();

  // Retrieve current user details from local storage or fallback to default
  const currentUser = useMemo(() => {
    const saved = localStorage.getItem('ops_user');
    return saved ? JSON.parse(saved) : { email: 'berthyl.mazambi@caratgroupe.cd', name: 'Berthyl Mazambi', role: 'Super Administrateur' };
  }, []);

  // Filter and search states
  const [searchAgency, setSearchAgency] = useState('');
  const [filterModule, setFilterModule] = useState<'all' | 'presence' | 'daily_debt'>('all');
  const [selectedPendingDate, setSelectedPendingDate] = useState('');

  // Selected item to complete retroactively
  const [selectedPendingItem, setSelectedPendingItem] = useState<{
    date: string;
    agencyId: string;
    agencyName: string;
    sector: 'Patrick' | 'Herman';
    module: 'presence' | 'daily_debt';
    moduleLabel: string;
  } | null>(null);

  // Form states for Pointage Présence Terrain
  const [presRealCount, setPresRealCount] = useState<number>(20);
  const [presPresentCount, setPresPresentCount] = useState<number>(15);
  const [presToDeploy, setPresToDeploy] = useState<number>(2);
  const [presToRedeploy, setPresToRedeploy] = useState<number>(1);
  const [presToDeactivate, setPresToDeactivate] = useState<number>(0);
  const [presInactive, setPresInactive] = useState<number>(0);
  const [presLost, setPresLost] = useState<number>(0);
  const [presToActivate, setPresToActivate] = useState<number>(0);
  const [presBroken, setPresBroken] = useState<number>(1);
  const [presLateCount, setPresLateCount] = useState<number>(0);
  const [presComments, setPresComments] = useState<string>('');

  // Form states for Dette Quotidienne de Contrôle
  const [debtAmount, setDebtAmount] = useState<string>('');
  const [debtObservation, setDebtObservation] = useState<string>('');

  // Success and error feedback states
  const [formSuccess, setFormSuccess] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Session-based counter of completed late entries
  const [sessionCompletedCount, setSessionCompletedCount] = useState<number>(0);

  // Helper to format currency in FC
  const formatFC = (amount: number): string => {
    return amount.toLocaleString('fr-FR') + ' FC';
  };

  // Generate list of missing/late entries for the last 15 days (from 2026-07-05 to 2026-07-19)
  const pendingEntriesList = useMemo(() => {
    const list: Array<{
      date: string;
      agencyId: string;
      agencyName: string;
      sector: 'Patrick' | 'Herman';
      module: 'presence' | 'daily_debt';
      moduleLabel: string;
      status: 'En retard';
    }> = [];

    const agencies = state.agencies || [];
    const presences = state.presences || [];
    const dailyDebts = state.pilotageDailyDebts || [];

    // Define the 15-day retrospective window
    const startDate = new Date('2026-07-05');
    const endDate = new Date('2026-07-19');

    const dateStrings: string[] = [];
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      dateStrings.push(d.toISOString().split('T')[0]);
    }
    dateStrings.reverse(); // Show newest missing days first

    dateStrings.forEach(dateStr => {
      agencies.forEach(agency => {
        // 1. Check Pointage Présence Terrain
        const hasPresence = presences.some(p => p.agencyId === agency.id && p.date === dateStr);
        if (!hasPresence) {
          list.push({
            date: dateStr,
            agencyId: agency.id,
            agencyName: agency.name,
            sector: agency.sector as 'Patrick' | 'Herman',
            module: 'presence',
            moduleLabel: 'Présence Terrain',
            status: 'En retard'
          });
        }

        // 2. Check Saisie Quotidienne de la Dette
        const hasDailyDebt = dailyDebts.some(d => d.agencyId === agency.id && d.date === dateStr);
        if (!hasDailyDebt) {
          list.push({
            date: dateStr,
            agencyId: agency.id,
            agencyName: agency.name,
            sector: agency.sector as 'Patrick' | 'Herman',
            module: 'daily_debt',
            moduleLabel: 'En-cours Dette',
            status: 'En retard'
          });
        }
      });
    });

    return list;
  }, [state.agencies, state.presences, state.pilotageDailyDebts]);

  // Filtered pending entries based on user searches
  const filteredPendingEntries = useMemo(() => {
    return pendingEntriesList.filter(entry => {
      const matchAgency = entry.agencyName.toLowerCase().includes(searchAgency.toLowerCase());
      const matchModule = filterModule === 'all' || entry.module === filterModule;
      const matchDate = selectedPendingDate === '' || entry.date === selectedPendingDate;
      return matchAgency && matchModule && matchDate;
    });
  }, [pendingEntriesList, searchAgency, filterModule, selectedPendingDate]);

  // Specific Retroactive Audit Trail Logs
  const retroactiveAuditTrail = useMemo(() => {
    const logs = state.auditLogs || [];
    return logs
      .filter(log => log.action === 'Saisie Rétroactive' || log.details.includes('tardive') || log.details.includes('Rétroactive'))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [state.auditLogs]);

  // Calculate dynamic stats
  const statsOverview = useMemo(() => {
    const totalPending = pendingEntriesList.length;
    const totalPossible = (state.agencies?.length || 0) * 15 * 2; // 15 days, 2 modules
    const completionPercent = totalPossible > 0 ? parseFloat((((totalPossible - totalPending) / totalPossible) * 100).toFixed(1)) : 100;
    
    // Find oldest missing date
    let oldestDate = 'N/A';
    if (pendingEntriesList.length > 0) {
      const sortedDates = [...pendingEntriesList].map(e => e.date).sort();
      oldestDate = sortedDates[0];
    }

    return {
      totalPending,
      completionPercent,
      oldestDate
    };
  }, [pendingEntriesList, state.agencies]);

  // Auto-calculate absences for presence form
  const computedAbsences = useMemo(() => {
    return Math.max(0, presRealCount - presPresentCount - presToDeploy - presToRedeploy - presToDeactivate - presInactive - presLost - presToActivate - presBroken);
  }, [presRealCount, presPresentCount, presToDeploy, presToRedeploy, presToDeactivate, presInactive, presLost, presToActivate, presBroken]);

  // Select an item to fill
  const handleSelectItem = (item: typeof selectedPendingItem) => {
    setSelectedPendingItem(item);
    setFormSuccess('');
    setFormError('');

    // Prepopulate defaults
    if (item?.module === 'presence') {
      setPresRealCount(20);
      setPresPresentCount(15);
      setPresToDeploy(2);
      setPresToRedeploy(1);
      setPresToDeactivate(0);
      setPresInactive(0);
      setPresLost(0);
      setPresToActivate(0);
      setPresBroken(1);
      setPresLateCount(0);
      setPresComments('');
    } else {
      setDebtAmount('');
      setDebtObservation('');
    }
  };

  // Submit retroactive record
  const handleRetroactiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPendingItem) return;

    setFormSuccess('');
    setFormError('');
    setIsSubmitting(true);

    try {
      const dateObj = new Date(selectedPendingItem.date);
      const isJuillet = dateObj.getMonth() === 6;
      const monthName = isJuillet ? 'Juillet 2026' : 'Août 2026';

      if (selectedPendingItem.module === 'presence') {
        const sumAll = presPresentCount + presToDeploy + presToRedeploy + presToDeactivate + presInactive + presLost + presToActivate + presBroken;
        if (sumAll > presRealCount) {
          throw new Error("La somme des commissionnaires affectés dépasse l'effectif logiciel global.");
        }

        const newPresenceRecord: CommissionairePresenceRecord = {
          id: `pres-${selectedPendingItem.agencyId}-${selectedPendingItem.date}`, // Durable ID
          agencyId: selectedPendingItem.agencyId,
          agencyName: selectedPendingItem.agencyName,
          sector: selectedPendingItem.sector,
          date: selectedPendingItem.date,
          realCount: presRealCount,
          presentCount: presPresentCount,
          absentCount: computedAbsences,
          lateCount: presLateCount,
          activeCount: presPresentCount,
          inactiveCount: presInactive,
          comments: presComments.trim() || 'Saisie rétroactive tardive de contrôle',
          manager: state.agencies.find(a => a.id === selectedPendingItem.agencyId)?.manager || 'Gérant',
          createdAt: new Date().toISOString(),
          // Detailed operational fields
          totalSoftware: presRealCount,
          connected: presPresentCount,
          toDeploy: presToDeploy,
          toRedeploy: presToRedeploy,
          toDeactivate: presToDeactivate,
          lost: presLost,
          toActivate: presToActivate,
          broken: presBroken
        };

        await addPresenceRecord(newPresenceRecord);

        // Custom detailed audit log specifically requested by user prompt
        await addAuditLog(
          'Saisie Rétroactive',
          `Saisie tardive du module [Présence Terrain] pour l'agence ${selectedPendingItem.agencyName} (date concernée: ${selectedPendingItem.date}). Complétée par ${currentUser.email}. Résumé: ${presPresentCount} présents / ${computedAbsences} absences.`
        );

        setFormSuccess(`Saisie rétroactive enregistrée avec succès pour ${selectedPendingItem.agencyName} le ${selectedPendingItem.date}.`);
        setSessionCompletedCount(prev => prev + 1);
        setSelectedPendingItem(null);

      } else if (selectedPendingItem.module === 'daily_debt') {
        const amountNum = Number(debtAmount);
        if (isNaN(amountNum) || amountNum < 0) {
          throw new Error("Le montant de l'en-cours doit être un chiffre positif valide.");
        }

        const newDebtRecord: PilotageDailyDebt = {
          id: `p-daily-${selectedPendingItem.agencyId}-${selectedPendingItem.date}-${Date.now()}`,
          date: selectedPendingItem.date,
          month: monthName,
          sector: selectedPendingItem.sector,
          manager: selectedPendingItem.sector === 'Patrick' ? 'Patrick MUBIAYI' : 'Herman NKELA',
          agencyId: selectedPendingItem.agencyId,
          agencyName: selectedPendingItem.agencyName,
          amount: amountNum,
          observation: debtObservation.trim() || 'Saisie rétroactive de contrôle',
          createdAt: new Date().toISOString()
        };

        await addPilotageDailyDebt(newDebtRecord);

        // Custom detailed audit log
        await addAuditLog(
          'Saisie Rétroactive',
          `Saisie tardive du module [En-cours Dette] pour l'agence ${selectedPendingItem.agencyName} (date concernée: ${selectedPendingItem.date}). Complétée par ${currentUser.email}. Montant enregistré: ${formatFC(amountNum)}.`
        );

        setFormSuccess(`Dette en cours retroactive enregistrée avec succès pour ${selectedPendingItem.agencyName} le ${selectedPendingItem.date} (${formatFC(amountNum)}).`);
        setSessionCompletedCount(prev => prev + 1);
        setSelectedPendingItem(null);
      }

    } catch (err: any) {
      setFormError(err.message || String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Premium Onboarding Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-[#111A2E] to-slate-900 border border-slate-800 p-8 shadow-2xl">
        <div className="absolute top-0 right-0 p-6 opacity-10 animate-pulse">
          <CalendarClock className="w-40 h-40 text-cyan-400" />
        </div>
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] font-black uppercase tracking-widest rounded-full">
              Extension Fonctionnelle
            </span>
            <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-black uppercase tracking-widest rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
              Saisies en retard
            </span>
          </div>
          <div>
            <h1 className="font-sans font-black text-2xl text-white tracking-tight leading-none">
              SAISIES EN RETARD
            </h1>
            <p className="text-sm text-slate-400 mt-2 max-w-2xl font-sans">
              Module de contrôle d'intégrité opérationnelle. Permet de compléter rétroactivement les déclarations 
              manquantes du réseau sans modifier la structure des bases de données ni altérer la logique métier existante.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
            Saisies en attente
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-amber-500 font-mono">
              {statsOverview.totalPending}
            </span>
            <span className="text-xs text-slate-400">fiches manquantes</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-sans">Déclenchées sur les 15 derniers jours</p>
        </div>

        <div className="bg-[#111827] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
            Taux de Complétude
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-cyan-400 font-mono">
              {statsOverview.completionPercent}%
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-sans">Couverture d'activité du réseau</p>
        </div>

        <div className="bg-[#111827] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
            Journée Critique la plus ancienne
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-lg font-black text-rose-500 font-mono">
              {statsOverview.oldestDate}
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-sans">Priorité de saisie opérationnelle</p>
        </div>

        <div className="bg-[#111827] border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
            Complétés Cette Session
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-emerald-400 font-mono">
              +{sessionCompletedCount}
            </span>
            <span className="text-xs text-slate-400">sauvegardés</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-2 font-sans">Modifications synchronisées en temps réel</p>
        </div>
      </div>

      {/* Main Core Layout: Table on left, form on right */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        
        {/* Pending Records Table Column */}
        <div className="xl:col-span-3 bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between min-h-[580px]">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-2">
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" />
                  Registre des Déclarations Manquantes
                </h3>
                <p className="text-xs text-slate-400">Sélectionnez une fiche pour régulariser rétroactivement.</p>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Rechercher succursale..."
                  value={searchAgency}
                  onChange={(e) => setSearchAgency(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <select
                  value={filterModule}
                  onChange={(e) => setFilterModule(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  <option value="all">Tous les Modules Manquants</option>
                  <option value="presence">Pointage Présence Terrain</option>
                  <option value="daily_debt">En-cours de Dette</option>
                </select>
              </div>

              <div>
                <input
                  type="date"
                  value={selectedPendingDate}
                  onChange={(e) => setSelectedPendingDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Incomplete Grid List */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Succursale</th>
                    <th className="py-2.5 px-3">Secteur</th>
                    <th className="py-2.5 px-3">Module Manquant</th>
                    <th className="py-2.5 px-3 text-center">Statut</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {filteredPendingEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500 font-semibold font-sans">
                        <CheckCircle className="w-10 h-10 text-emerald-500/20 mx-auto mb-2" />
                        Excellente performance ! Aucune déclaration manquante détectée.
                      </td>
                    </tr>
                  ) : (
                    filteredPendingEntries.slice(0, 7).map((item, idx) => {
                      const isSelected = selectedPendingItem && 
                        selectedPendingItem.agencyId === item.agencyId && 
                        selectedPendingItem.date === item.date && 
                        selectedPendingItem.module === item.module;

                      return (
                        <tr 
                          key={`${item.agencyId}-${item.date}-${item.module}`}
                          className={`hover:bg-slate-900/40 transition-colors ${isSelected ? 'bg-indigo-950/20 border-l-4 border-cyan-500' : ''}`}
                        >
                          <td className="py-3 px-3 font-mono font-bold text-slate-400">{item.date}</td>
                          <td className="py-3 px-3 font-black text-white">{item.agencyName}</td>
                          <td className="py-3 px-3 font-mono text-[10px] text-slate-500 uppercase">Secteur {item.sector}</td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              item.module === 'presence' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-900/30' : 'bg-blue-950/40 text-blue-400 border border-blue-900/30'
                            }`}>
                              {item.moduleLabel}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="inline-flex items-center gap-1 text-[10px] text-amber-400 bg-amber-950/30 border border-amber-900/30 px-2 py-0.5 rounded font-bold uppercase">
                              En retard
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => handleSelectItem(item)}
                              className="px-3 py-1.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black rounded-lg text-[10px] uppercase shadow-sm transition-all"
                            >
                              Compléter
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {filteredPendingEntries.length > 7 && (
            <p className="text-[10px] text-slate-500 font-sans border-t border-slate-800 pt-3 mt-3">
              Affichage des 7 premiers relevés manquants sur un total de {filteredPendingEntries.length}. 
              Affinez votre recherche par date ou par succursale pour isoler des fiches spécifiques.
            </p>
          )}
        </div>

        {/* Retroactive Form Column */}
        <div className="xl:col-span-2 bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between min-h-[580px]">
          {!selectedPendingItem ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500 my-auto">
              <CalendarClock className="w-14 h-14 text-slate-800 mb-3 animate-pulse" />
              <h4 className="text-white font-black text-xs uppercase tracking-wider">Sélectionnez une Fiche en Retard</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                Cliquez sur le bouton "Compléter" dans le tableau de gauche pour charger le formulaire rétroactif.
              </p>
            </div>
          ) : (
            <div className="space-y-4 h-full flex flex-col justify-between">
              <div>
                <div className="border-b border-slate-800 pb-3 mb-4">
                  <span className="text-[9px] font-black text-cyan-400 uppercase tracking-widest font-mono">
                    Formulaire rétroactif verrouillé
                  </span>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2 mt-1">
                    Saisie Rétroactive : {selectedPendingItem.agencyName}
                  </h3>
                  <div className="flex gap-2 mt-2">
                    <span className="px-2 py-0.5 bg-slate-950 text-slate-400 font-mono text-[10px] font-bold rounded">
                      Date : {selectedPendingItem.date}
                    </span>
                    <span className="px-2 py-0.5 bg-slate-950 text-slate-400 font-mono text-[10px] font-bold rounded uppercase">
                      {selectedPendingItem.moduleLabel}
                    </span>
                  </div>
                </div>

                {formError && (
                  <div className="p-3 mb-4 bg-rose-950/40 border border-rose-500/25 rounded-xl text-rose-400 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleRetroactiveSubmit} className="space-y-4">
                  
                  {/* pointage presence terrain form fields */}
                  {selectedPendingItem.module === 'presence' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="flex flex-col gap-1 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                          <label className="text-[9px] font-bold text-slate-400 uppercase font-mono">Total Logiciel</label>
                          <input
                            type="number"
                            value={presRealCount}
                            onChange={(e) => setPresRealCount(Number(e.target.value))}
                            min={1}
                            className="bg-transparent text-white font-bold text-xs focus:outline-none font-mono"
                            required
                          />
                        </div>

                        <div className="flex flex-col gap-1 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                          <label className="text-[9px] font-bold text-slate-400 uppercase font-mono">Connectés (Présents)</label>
                          <input
                            type="number"
                            value={presPresentCount}
                            onChange={(e) => setPresPresentCount(Number(e.target.value))}
                            min={0}
                            className="bg-transparent text-white font-bold text-xs focus:outline-none font-mono"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex flex-col gap-0.5 bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                          <label className="text-[8px] font-bold text-slate-500 uppercase">À Déployer</label>
                          <input
                            type="number"
                            value={presToDeploy}
                            onChange={(e) => setPresToDeploy(Number(e.target.value))}
                            min={0}
                            className="bg-transparent text-white font-semibold text-xs focus:outline-none font-mono"
                          />
                        </div>

                        <div className="flex flex-col gap-0.5 bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                          <label className="text-[8px] font-bold text-slate-500 uppercase">À Redéployer</label>
                          <input
                            type="number"
                            value={presToRedeploy}
                            onChange={(e) => setPresToRedeploy(Number(e.target.value))}
                            min={0}
                            className="bg-transparent text-white font-semibold text-xs focus:outline-none font-mono"
                          />
                        </div>

                        <div className="flex flex-col gap-0.5 bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                          <label className="text-[8px] font-bold text-slate-500 uppercase">À Désactiver</label>
                          <input
                            type="number"
                            value={presToDeactivate}
                            onChange={(e) => setPresToDeactivate(Number(e.target.value))}
                            min={0}
                            className="bg-transparent text-white font-semibold text-xs focus:outline-none font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div className="flex flex-col gap-0.5 bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                          <label className="text-[8px] font-bold text-slate-500 uppercase">Inactifs</label>
                          <input
                            type="number"
                            value={presInactive}
                            onChange={(e) => setPresInactive(Number(e.target.value))}
                            min={0}
                            className="bg-transparent text-white font-semibold text-xs focus:outline-none font-mono"
                          />
                        </div>

                        <div className="flex flex-col gap-0.5 bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                          <label className="text-[8px] font-bold text-slate-500 uppercase">Perdus</label>
                          <input
                            type="number"
                            value={presLost}
                            onChange={(e) => setPresLost(Number(e.target.value))}
                            min={0}
                            className="bg-transparent text-white font-semibold text-xs focus:outline-none font-mono"
                          />
                        </div>

                        <div className="flex flex-col gap-0.5 bg-slate-950 p-2 rounded-xl border border-slate-800/50">
                          <label className="text-[8px] font-bold text-slate-500 uppercase">Pannes</label>
                          <input
                            type="number"
                            value={presBroken}
                            onChange={(e) => setPresBroken(Number(e.target.value))}
                            min={0}
                            className="bg-transparent text-white font-semibold text-xs focus:outline-none font-mono"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                        <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-2.5 flex justify-between items-center">
                          <span className="text-[9px] text-rose-400 font-bold uppercase font-mono">Absences Calculées</span>
                          <span className="bg-rose-500 text-slate-950 font-mono font-extrabold text-xs px-2.5 py-1 rounded">
                            {computedAbsences}
                          </span>
                        </div>

                        <div className="bg-amber-950/20 border border-amber-900/30 rounded-xl p-2 flex items-center justify-between">
                          <span className="text-[9px] text-amber-400 font-bold uppercase font-mono">Retards</span>
                          <input
                            type="number"
                            value={presLateCount}
                            onChange={(e) => setPresLateCount(Number(e.target.value))}
                            min={0}
                            className="w-14 bg-slate-950 text-white font-bold text-xs focus:outline-none font-mono text-center border border-slate-800 rounded py-0.5"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold text-slate-400">Motifs de retard / Justificatif d'absences</label>
                        <textarea
                          value={presComments}
                          onChange={(e) => setPresComments(e.target.value)}
                          placeholder="Expliciter les écarts constatés rétroactivement..."
                          rows={2}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* En-cours de dette sub-form */}
                  {selectedPendingItem.module === 'daily_debt' && (
                    <div className="space-y-4">
                      <div className="flex flex-col gap-1 bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Montant En-cours de Dette (FC)</label>
                        <input
                          type="number"
                          value={debtAmount}
                          onChange={(e) => setDebtAmount(e.target.value)}
                          placeholder="Saisir montant en Franc Congolais"
                          className="bg-transparent text-white font-black text-sm focus:outline-none font-mono mt-1.5"
                          required
                          min={0}
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-slate-400">Justification managériale / Cause d'écart</label>
                        <textarea
                          value={debtObservation}
                          onChange={(e) => setDebtObservation(e.target.value)}
                          placeholder="Relever la raison de cet en-cours rétroactif..."
                          rows={4}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-cyan-500"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => handleSelectItem(null)}
                      className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs uppercase"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-black rounded-xl text-xs uppercase shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      {isSubmitting ? 'Enregistrement...' : 'Enregistrer'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </div>

              <div className="text-[10px] text-slate-500 bg-slate-950/30 p-3 rounded-xl border border-slate-900 leading-relaxed font-sans mt-4">
                L'action rétroactive enregistrera ce relevé d'exploitation à la date d'exercice cible et 
                mettra immédiatement à jour tous les indicateurs d'audit et les scores de performance globale (IGP) du réseau.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Retroactive Audit Logs section */}
      <div className="bg-[#111827] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div>
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            Piste d'Audit des Saisies Rétroactives
          </h3>
          <p className="text-xs text-slate-400">Historique d'administration traçant l'utilisation du module de saisie tardive.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
                <th className="py-2.5 px-3">Date Action</th>
                <th className="py-2.5 px-3">Utilisateur</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Details d'Enregistrement Rétroactif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {retroactiveAuditTrail.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500 font-semibold font-sans">
                    Aucun enregistrement d'audit rétroactif enregistré dans la session active.
                  </td>
                </tr>
              ) : (
                retroactiveAuditTrail.slice(0, 5).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3 px-3 font-mono text-slate-400">{log.timestamp.split('T')[0]} {log.timestamp.split('T')[1]?.substring(0, 5)}</td>
                    <td className="py-3 px-3 font-bold text-white">{log.userName} <span className="text-[10px] text-slate-500 font-normal">({log.role})</span></td>
                    <td className="py-3 px-3">
                      <span className="bg-cyan-950/40 text-cyan-400 border border-cyan-900/30 px-2 py-0.5 rounded text-[10px] font-black uppercase">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-300 font-sans font-medium">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
