import React, { useState, useMemo } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { 
  Building2, 
  Wallet, 
  Receipt, 
  AlertTriangle, 
  Coins, 
  Search, 
  ArrowUpRight, 
  Plus, 
  Check, 
  SlidersHorizontal,
  MapPin,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Sliders,
  HelpCircle,
  FileText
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
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { OfficialDebt, CurrentDebt, BadBill, SpinWinOperation, Agency } from '../types';

export const AgencyDashboard: React.FC = () => {
  const { 
    state, 
    currentRole,
    getFilteredAgencies,
    isReadOnly,
    addOfficialDebt,
    addCurrentDebt,
    addBadBill,
    addSpinWin,
    updateAgencyBookAmount,
    updateAgencyPhysicalCounted
  } = useBusinessState();

  const filteredAgencies = useMemo(() => getFilteredAgencies(), [state.agencies, getFilteredAgencies]);

  // Search & Filtering States
  const [selectedSector, setSelectedSector] = useState<'all' | 'Patrick' | 'Herman'>('all');
  const [selectedAgencyFilter, setSelectedAgencyFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showFormulaHelp, setShowFormulaHelp] = useState<boolean>(false);
  const [gridSortField, setGridSortField] = useState<string>('name');
  const [gridSortAsc, setGridSortAsc] = useState<boolean>(true);

  // Active Agency for Quick Entry Modal
  const [activeModalAgency, setActiveModalAgency] = useState<Agency | null>(null);

  // Saisie Form States inside Modal
  const [saisieType, setSaisieType] = useState<'book' | 'official' | 'current' | 'bad' | 'spin' | 'physical'>('book');
  const [saisieAmount, setSaisieAmount] = useState<string>('');
  const [saisieMotif, setSaisieMotif] = useState<string>('');
  const [saisieObservation, setSaisieObservation] = useState<string>('');
  const [saisieDate, setSaisieDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [saisieTime, setSaisieTime] = useState<string>(new Date().toTimeString().slice(0, 5));
  const [saisieManagerName, setSaisieManagerName] = useState<string>('M. Berthyl Mazambi');
  const [saisieBadBillValue, setSaisieBadBillValue] = useState<number>(10000);
  const [saisieBadBillQty, setSaisieBadBillQty] = useState<number>(1);
  const [saisieBadBillOrigin, setSaisieBadBillOrigin] = useState<string>('Guichet d\'exploitation');
  const [saisieSpinReference, setSaisieSpinReference] = useState<string>('');
  
  const [saisieSuccess, setSaisieSuccess] = useState<string>('');
  const [saisieError, setSaisieError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Helper for Individual Agency Financials
  const getAgencyFinancials = useMemo(() => {
    return (agency: Agency) => {
      const book = agency.currentBookAmount || 0;
      
      const officialDebts = (state.officialDebts || [])
        .filter(d => d.agencyId === agency.id)
        .reduce((acc, d) => acc + d.amount, 0);
        
      const currentDebts = (state.currentDebts || [])
        .filter(d => d.agencyId === agency.id && d.status !== 'Soldée')
        .reduce((acc, d) => acc + d.amount, 0);
        
      const badBills = (state.badBills || [])
        .filter(b => b.agencyId === agency.id)
        .reduce((acc, b) => acc + b.totalAmount, 0);
        
      const spinWins = (state.spinWins || [])
        .filter(s => s.agencyId === agency.id)
        .reduce((acc, s) => acc + s.amount, 0);
        
      const physiqueReelDuLivre = book - officialDebts - currentDebts - badBills + spinWins;
      const physiqueCompte = agency.physiqueCompte !== undefined ? agency.physiqueCompte : physiqueReelDuLivre;
      const ecart = physiqueCompte - physiqueReelDuLivre;
      
      return {
        book,
        officialDebts,
        currentDebts,
        badBills,
        spinWins,
        physiqueReelDuLivre,
        physiqueCompte,
        ecart
      };
    };
  }, [state.officialDebts, state.currentDebts, state.badBills, state.spinWins]);

  // Consolidated Global Financial KPI aggregations
  const globalFinances = useMemo(() => {
    let agenciesToSum = filteredAgencies || [];
    if (selectedSector !== 'all') {
      agenciesToSum = agenciesToSum.filter(a => a.sector === selectedSector);
    }
    if (selectedAgencyFilter !== 'all') {
      agenciesToSum = agenciesToSum.filter(a => a.id === selectedAgencyFilter);
    }

    let book = 0;
    let officialDebts = 0;
    let currentDebts = 0;
    let badBills = 0;
    let spinWins = 0;
    let physiqueReelDuLivre = 0;
    let physiqueCompte = 0;
    let ecart = 0;
    let alertCount = 0;

    agenciesToSum.forEach((agency) => {
      const fin = getAgencyFinancials(agency);
      book += fin.book;
      officialDebts += fin.officialDebts;
      currentDebts += fin.currentDebts;
      badBills += fin.badBills;
      spinWins += fin.spinWins;
      physiqueReelDuLivre += fin.physiqueReelDuLivre;
      physiqueCompte += fin.physiqueCompte;
      ecart += fin.ecart;
      
      // Mark warning/alerts
      if (fin.physiqueReelDuLivre < 0 || fin.badBills >= 100000 || fin.currentDebts >= 500000 || fin.ecart !== 0) {
        alertCount++;
      }
    });

    return {
      book,
      officialDebts,
      currentDebts,
      badBills,
      spinWins,
      physiqueReelDuLivre,
      physiqueCompte,
      ecart,
      alertCount,
      totalCount: agenciesToSum.length,
      activeCount: agenciesToSum.filter(a => a.active).length
    };
  }, [filteredAgencies, selectedSector, selectedAgencyFilter, getAgencyFinancials]);

  // Sector Breakdown
  const sectorsFinances = useMemo(() => {
    const patrickAgencies = (filteredAgencies || []).filter(a => a.sector === 'Patrick' || a.sector === 'KIN EST');
    const hermanAgencies = (filteredAgencies || []).filter(a => a.sector === 'Herman' || a.sector === 'KIN OUEST');

    const sumSec = (agenciesList: Agency[]) => {
      let book = 0, off = 0, cur = 0, bad = 0, spin = 0, phys = 0;
      agenciesList.forEach((a) => {
        const fin = getAgencyFinancials(a);
        book += fin.book;
        off += fin.officialDebts;
        cur += fin.currentDebts;
        bad += fin.badBills;
        spin += fin.spinWins;
        phys += fin.physiqueReelDuLivre;
      });
      return { book, off, cur, bad, spin, phys, count: agenciesList.length };
    };

    return {
      Patrick: sumSec(patrickAgencies),
      Herman: sumSec(hermanAgencies)
    };
  }, [filteredAgencies, getAgencyFinancials]);

  // Chart Data Sector Comparison
  const chartDataSectors = useMemo(() => {
    return [
      {
        name: 'Secteur Patrick',
        'Physique Réel': sectorsFinances.Patrick.phys,
        'Montant Livre': sectorsFinances.Patrick.book,
        'Dettes Totales': sectorsFinances.Patrick.off + sectorsFinances.Patrick.cur,
        'Mauvais Billets': sectorsFinances.Patrick.bad,
        'Spin & Win': sectorsFinances.Patrick.spin,
      },
      {
        name: 'Secteur Herman',
        'Physique Réel': sectorsFinances.Herman.phys,
        'Montant Livre': sectorsFinances.Herman.book,
        'Dettes Totales': sectorsFinances.Herman.off + sectorsFinances.Herman.cur,
        'Mauvais Billets': sectorsFinances.Herman.bad,
        'Spin & Win': sectorsFinances.Herman.spin,
      }
    ];
  }, [sectorsFinances]);

  // Chart Liability split
  const chartDataLiabilitySplit = useMemo(() => {
    return [
      { name: 'Dettes Officielles', value: globalFinances.officialDebts, color: '#F43F5E' },
      { name: 'Dettes en Cours', value: globalFinances.currentDebts, color: '#F59E0B' },
      { name: 'Mauvais Billets', value: globalFinances.badBills, color: '#EF4444' }
    ];
  }, [globalFinances]);

  // Chart Top Agencies by computed cash
  const chartDataAgencies = useMemo(() => {
    return [...(filteredAgencies || [])]
      .map(agency => {
        const fin = getAgencyFinancials(agency);
        return {
          name: agency.name.replace('Kinshasa.', ''),
          'Physique Réel': fin.physiqueReelDuLivre,
          'Livre': fin.book,
        };
      })
      .sort((a, b) => b['Physique Réel'] - a['Physique Réel'])
      .slice(0, 10);
  }, [filteredAgencies, getAgencyFinancials]);

  // Table sorting & searching
  const processedAgencies = useMemo(() => {
    let result = [...(filteredAgencies || [])];
    
    // Sector filter
    if (selectedSector !== 'all') {
      result = result.filter(a => a.sector === selectedSector);
    }
    // Agency filter
    if (selectedAgencyFilter !== 'all') {
      result = result.filter(a => a.id === selectedAgencyFilter);
    }
    // Search query (name or manager)
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(a => 
        a.name.toLowerCase().includes(q) || 
        a.manager.toLowerCase().includes(q)
      );
    }

    // Grid sorting
    result.sort((a, b) => {
      let valA: any = a[gridSortField as keyof Agency];
      let valB: any = b[gridSortField as keyof Agency];

      if (gridSortField === 'physiqueReel') {
        valA = getAgencyFinancials(a).physiqueReelDuLivre;
        valB = getAgencyFinancials(b).physiqueReelDuLivre;
      } else if (gridSortField === 'book') {
        valA = getAgencyFinancials(a).book;
        valB = getAgencyFinancials(b).book;
      } else if (gridSortField === 'ecart') {
        valA = getAgencyFinancials(a).ecart;
        valB = getAgencyFinancials(b).ecart;
      } else if (gridSortField === 'dettes') {
        const fA = getAgencyFinancials(a);
        const fB = getAgencyFinancials(b);
        valA = fA.officialDebts + fA.currentDebts;
        valB = fB.officialDebts + fB.currentDebts;
      }

      if (typeof valA === 'string') {
        return gridSortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      } else {
        return gridSortAsc ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
      }
    });

    return result;
  }, [state.agencies, selectedSector, selectedAgencyFilter, searchQuery, gridSortField, gridSortAsc, getAgencyFinancials]);

  // Saisie submission handler inside Modal
  const handleSaisieSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaisieError('');
    setSaisieSuccess('');
    setIsSubmitting(true);

    if (!activeModalAgency) {
      setSaisieError('Aucune agence sélectionnée.');
      setIsSubmitting(false);
      return;
    }

    try {
      const amountNum = Number(saisieAmount);
      const combinedObservation = `[Heure: ${saisieTime}] - Saisi par le manager: ${saisieManagerName}\n${saisieObservation}`;

      if (saisieType === 'book') {
        if (amountNum <= 0) {
          setSaisieError('Le montant du livre doit être supérieur à 0.');
          setIsSubmitting(false);
          return;
        }
        await updateAgencyBookAmount(
          activeModalAgency.id,
          amountNum,
          saisieMotif || "Ajustement quotidien",
          saisieManagerName,
          combinedObservation
        );
        setSaisieSuccess(`Le montant du livre pour l'agence ${activeModalAgency.name} a été ajusté avec succès à ${formatFC(amountNum)}.`);
      } 
      else if (saisieType === 'official') {
        if (amountNum <= 0 || !saisieMotif) {
          setSaisieError('Veuillez spécifier un montant valide et un motif obligatoire.');
          setIsSubmitting(false);
          return;
        }
        const debt: OfficialDebt = {
          id: `off-${Date.now()}`,
          date: saisieDate,
          amount: amountNum,
          motif: saisieMotif,
          observation: combinedObservation,
          agencyId: activeModalAgency.id,
          agencyName: activeModalAgency.name,
          userId: 'usr-saisie',
          userName: saisieManagerName,
          createdAt: new Date().toISOString()
        };
        await addOfficialDebt(debt);
        setSaisieSuccess(`Dette officielle de ${formatFC(amountNum)} enregistrée pour ${activeModalAgency.name}.`);
      } 
      else if (saisieType === 'current') {
        if (amountNum <= 0 || !saisieMotif) {
          setSaisieError('Veuillez spécifier un montant valide et un motif obligatoire.');
          setIsSubmitting(false);
          return;
        }
        const debt: CurrentDebt = {
          id: `cur-${Date.now()}`,
          date: saisieDate,
          amount: amountNum,
          motif: saisieMotif,
          observation: combinedObservation,
          status: 'En cours',
          agencyId: activeModalAgency.id,
          agencyName: activeModalAgency.name,
          userId: 'usr-saisie',
          userName: saisieManagerName,
          createdAt: new Date().toISOString()
        };
        await addCurrentDebt(debt);
        setSaisieSuccess(`Dette d'exploitation en cours de ${formatFC(amountNum)} enregistrée pour ${activeModalAgency.name}.`);
      } 
      else if (saisieType === 'bad') {
        const totalBadAmount = saisieBadBillValue * saisieBadBillQty;
        if (totalBadAmount <= 0 || !saisieBadBillOrigin) {
          setSaisieError('La provenance est obligatoire et la valeur totale doit dépasser 0.');
          setIsSubmitting(false);
          return;
        }
        const bill: BadBill = {
          id: `bad-${Date.now()}`,
          date: saisieDate,
          billValue: saisieBadBillValue,
          quantity: saisieBadBillQty,
          totalAmount: totalBadAmount,
          origin: saisieBadBillOrigin,
          motif: saisieMotif || 'Incident comptage caisse',
          observation: combinedObservation,
          agencyId: activeModalAgency.id,
          agencyName: activeModalAgency.name,
          userId: 'usr-saisie',
          userName: saisieManagerName,
          createdAt: new Date().toISOString()
        };
        await addBadBill(bill);
        setSaisieSuccess(`Rapport de mauvais billets enregistré (${saisieBadBillQty}x ${formatFC(saisieBadBillValue)}) pour ${activeModalAgency.name}.`);
      } 
      else if (saisieType === 'spin') {
        if (amountNum <= 0 || !saisieSpinReference) {
          setSaisieError('La référence et le montant sont obligatoires.');
          setIsSubmitting(false);
          return;
        }
        const op: SpinWinOperation = {
          id: `spinw-${Date.now()}`,
          date: saisieDate,
          amount: amountNum,
          reference: saisieSpinReference,
          motif: 'Prestation Spin & Win',
          observation: combinedObservation,
          agencyId: activeModalAgency.id,
          agencyName: activeModalAgency.name,
          userId: 'usr-saisie',
          userName: saisieManagerName,
          createdAt: new Date().toISOString()
        };
        await addSpinWin(op);
        setSaisieSuccess(`Opération Spin & Win Cash de ${formatFC(amountNum)} créditée pour ${activeModalAgency.name}.`);
      } 
      else if (saisieType === 'physical') {
        if (amountNum < 0) {
          setSaisieError('Veuillez introduire un montant physique compté valide (supérieur ou égal à 0).');
          setIsSubmitting(false);
          return;
        }
        await updateAgencyPhysicalCounted(activeModalAgency.id, amountNum, saisieManagerName, combinedObservation);
        setSaisieSuccess(`Déclaration du physique compté enregistrée à ${formatFC(amountNum)} pour ${activeModalAgency.name}.`);
      }

      // Reset specific values
      setSaisieAmount('');
      setSaisieMotif('');
      setSaisieObservation('');
      setSaisieSpinReference('');
    } catch (err) {
      console.error(err);
      setSaisieError('Une erreur est survenue lors de l\'enregistrement dans la base de données.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSort = (field: string) => {
    if (gridSortField === field) {
      setGridSortAsc(!gridSortAsc);
    } else {
      setGridSortField(field);
      setGridSortAsc(true);
    }
  };

  return (
    <div className="space-y-6" id="agency-dashboard-panel">
      {/* Premium BI Title Banner */}
      <div className="bg-gradient-to-r from-[#111827] via-[#1E293B] to-[#1E1B4B] border border-slate-800 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] bg-cyan-500/20 text-[#00C2FF] border border-cyan-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                Performance Dashboard #1
              </span>
              <span className="text-[9px] bg-slate-800 text-slate-300 font-bold px-2 py-0.5 rounded-full uppercase font-mono">
                Consolidation Réseau
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mt-1.5 font-sans">
              Fonctionnement Interne des Agences
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl font-medium">
              Pilotage financier unifié et contrôle des écarts de caisse en temps réel (Livre vs Trésorerie Physique) pour les 22 agences de Kinshasa.
            </p>
          </div>

          <button
            onClick={() => setShowFormulaHelp(!showFormulaHelp)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm shrink-0"
          >
            <HelpCircle className="w-4 h-4 text-[#00C2FF]" />
            <span>Formule de Caisse</span>
          </button>
        </div>
      </div>

      {/* Formula helper accordion banner */}
      <AnimatePresence>
        {showFormulaHelp && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-5 bg-indigo-950/40 border border-indigo-500/20 rounded-2xl text-slate-300 space-y-3 text-xs leading-relaxed">
              <p className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Équation Financière Globale SBMS v2.0 :
              </p>
              <div className="font-mono bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 text-cyan-300 overflow-x-auto text-sm">
                Physique Réel = Montant du Livre - Dette Officielle - Dette en Cours - Mauvais Billets + Spin & Win Cash
              </div>
              <ul className="list-disc list-inside space-y-1.5 pl-2 text-slate-400">
                <li><strong className="text-slate-300">Montant du Livre :</strong> Trésorerie logique de référence de l'agence.</li>
                <li><strong className="text-slate-300">Dette Officielle & en Cours :</strong> Somme totale des créances temporaires accordées.</li>
                <li><strong className="text-slate-300">Mauvais Billets :</strong> Pertes d'exploitation matérielles déclarées.</li>
                <li><strong className="text-slate-300">Spin & Win Cash :</strong> Valeur ajoutée de caisse issue des produits virtuels.</li>
                <li><strong className="text-slate-300">Écart :</strong> Physique Compté par l'auditeur - Physique Réel du livre. Un écart différent de 0 déclenche une alerte de caisse.</li>
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter and Quick Settings Line */}
      <div className="flex flex-col lg:flex-row gap-4 items-stretch justify-between bg-[#111827] p-4 rounded-2xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          {/* Sector filter selection */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1.5">
            <span className="text-[10px] font-bold font-mono text-slate-500 px-1.5 uppercase">SECTEUR :</span>
            <button
              onClick={() => { setSelectedSector('all'); setSelectedAgencyFilter('all'); }}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${selectedSector === 'all' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Tous
            </button>
            <button
              onClick={() => { setSelectedSector('Patrick'); setSelectedAgencyFilter('all'); }}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${selectedSector === 'Patrick' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Secteur Patrick
            </button>
            <button
              onClick={() => { setSelectedSector('Herman'); setSelectedAgencyFilter('all'); }}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${selectedSector === 'Herman' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Secteur Herman
            </button>
          </div>

          {/* Quick Agency select filter */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-2">
            <span className="text-[10px] font-bold font-mono text-slate-500 uppercase">AGENCE :</span>
            <select
              value={selectedAgencyFilter}
              onChange={(e) => setSelectedAgencyFilter(e.target.value)}
              className="text-xs font-bold text-white bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-white">Toutes (22 agences)</option>
              {state.agencies
                .filter(a => selectedSector === 'all' || a.sector === selectedSector)
                .map(a => (
                  <option key={a.id} value={a.id} className="bg-slate-900 text-white">{a.name}</option>
                ))}
            </select>
          </div>
        </div>

        {/* Live Search input */}
        <div className="relative flex-1 lg:max-w-xs">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher agence, manager..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-white focus:outline-none focus:border-[#00C2FF] placeholder-slate-500 transition-all"
          />
        </div>
      </div>

      {/* Strategic Consolidated KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Livre Logical */}
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md relative overflow-hidden">
          <div className="absolute top-2 right-2 w-10 h-10 bg-indigo-500/5 rounded-full flex items-center justify-center">
            <Building2 className="w-5 h-5 text-indigo-400" />
          </div>
          <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block">Total Livre ERP</span>
          <h3 className="text-xl font-black text-white mt-1">{formatFC(globalFinances.book)}</h3>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-[9px] text-slate-400 font-semibold font-sans">{globalFinances.totalCount} agences suivies</span>
          </div>
        </div>

        {/* Combined Debts (Official + Current) */}
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md relative overflow-hidden">
          <div className="absolute top-2 right-2 w-10 h-10 bg-amber-500/5 rounded-full flex items-center justify-center">
            <Receipt className="w-5 h-5 text-amber-400" />
          </div>
          <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block">Créances Logiques</span>
          <h3 className="text-xl font-black text-white mt-1">{formatFC(globalFinances.officialDebts + globalFinances.currentDebts)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[9px] text-slate-400">
            <span className="text-rose-400 font-bold">{formatFC(globalFinances.officialDebts)}</span> Off. | 
            <span className="text-amber-400 font-bold">{formatFC(globalFinances.currentDebts)}</span> En Cours
          </div>
        </div>

        {/* Total Mauvais Billets */}
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md relative overflow-hidden">
          <div className="absolute top-2 right-2 w-10 h-10 bg-rose-500/5 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
          </div>
          <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block">Mauvais Billets</span>
          <h3 className="text-xl font-black text-rose-400 mt-1">{formatFC(globalFinances.badBills)}</h3>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-[9px] text-slate-400 font-medium font-sans">Pertes sèches comptabilisées</span>
          </div>
        </div>

        {/* Total Spin & Win Operation Gain */}
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-4 shadow-md relative overflow-hidden">
          <div className="absolute top-2 right-2 w-10 h-10 bg-emerald-500/5 rounded-full flex items-center justify-center">
            <Coins className="w-5 h-5 text-emerald-400" />
          </div>
          <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block">Spin & Win Cash</span>
          <h3 className="text-xl font-black text-emerald-400 mt-1">+{formatFC(globalFinances.spinWins)}</h3>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-[9px] text-slate-400 font-medium font-sans">Total crédits d'opérations</span>
          </div>
        </div>

        {/* Computed Physique Réel */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-4 shadow-md relative overflow-hidden ring-1 ring-cyan-500/20">
          <div className="absolute top-2 right-2 w-10 h-10 bg-[#00C2FF]/10 rounded-full flex items-center justify-center">
            <Wallet className="w-5 h-5 text-[#00C2FF]" />
          </div>
          <span className="text-[10px] font-bold font-mono text-cyan-400 uppercase tracking-wider block">Caisse Physique Réel</span>
          <h3 className="text-xl font-black text-white mt-1">{formatFC(globalFinances.physiqueReelDuLivre)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[9px]">
            {globalFinances.ecart !== 0 ? (
              <span className="text-rose-400 font-bold flex items-center gap-0.5">⚠️ Écart Consolidé: {formatFC(globalFinances.ecart)}</span>
            ) : (
              <span className="text-emerald-400 font-bold">✓ Aucune anomalie d'écart</span>
            )}
          </div>
        </div>
      </div>

      {/* Advanced Recharts Plots Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sector Comparison Bar Chart */}
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest mb-4">Dynamique par Secteur</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartDataSectors} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: 12 }}
                  itemStyle={{ fontSize: 11, color: '#F1F5F9' }}
                  labelStyle={{ fontSize: 10, fontWeight: 'bold', color: '#94A3B8' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 10, color: '#94A3B8' }} />
                <Bar dataKey="Physique Réel" fill="#00C2FF" name="Physique Réel" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Montant Livre" fill="#4F46E5" name="Montant Livre" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Dettes Totales" fill="#F59E0B" name="Dettes" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 10 Agencies Bar Chart */}
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest mb-4">Top 10 Agences (Trésorerie Réelle)</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartDataAgencies} margin={{ top: 5, right: 5, left: -5, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorPhysique" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00C2FF" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#00C2FF" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={9} interval={0} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={9} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: 12 }}
                  itemStyle={{ fontSize: 11, color: '#F1F5F9' }}
                  labelStyle={{ fontSize: 10, color: '#94A3B8' }}
                />
                <Area type="monotone" dataKey="Physique Réel" stroke="#00C2FF" strokeWidth={2.5} fillOpacity={1} fill="url(#colorPhysique)" name="Caisse Physique" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Liabilities Composition Pie Chart */}
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 shadow-xs">
          <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest mb-4">Structure des Déclassements</h4>
          <div className="h-56 relative flex items-center justify-center">
            {globalFinances.officialDebts + globalFinances.currentDebts + globalFinances.badBills === 0 ? (
              <span className="text-xs font-bold text-slate-500 uppercase font-mono">Aucun déclassement enregistré</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartDataLiabilitySplit.filter(d => d.value > 0)}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {chartDataLiabilitySplit.filter(d => d.value > 0).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1E293B', borderColor: '#334155', borderRadius: 12 }}
                    itemStyle={{ fontSize: 11, color: '#F1F5F9' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 9 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Main interactive grid of the 22 agencies */}
      <div className="bg-[#111827] border border-slate-800 rounded-3xl shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/50">
          <div>
            <h3 className="text-base font-black text-white font-sans">Registres Détaillés du Réseau</h3>
            <p className="text-[11px] text-slate-500 font-medium font-sans mt-0.5">Cliquez sur les titres de colonnes pour trier, et sur Saisir pour modifier ou auditer.</p>
          </div>
          <span className="text-[11px] font-mono bg-indigo-950 text-indigo-400 font-bold px-3 py-1 rounded-full border border-indigo-900/40">
            {processedAgencies.length} agences visibles
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest bg-slate-900/30">
                <th className="py-4 px-6 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('name')}>
                  <div className="flex items-center gap-1">
                    <span>Agence / Manager</span>
                    {gridSortField === 'name' && (gridSortAsc ? <ChevronUp className="w-3.5 h-3.5 text-[#00C2FF]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#00C2FF]" />)}
                  </div>
                </th>
                <th className="py-4 px-4 cursor-pointer hover:text-white transition-colors text-right" onClick={() => handleSort('book')}>
                  <div className="flex items-center gap-1 justify-end">
                    <span>Livre</span>
                    {gridSortField === 'book' && (gridSortAsc ? <ChevronUp className="w-3.5 h-3.5 text-[#00C2FF]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#00C2FF]" />)}
                  </div>
                </th>
                <th className="py-4 px-4 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('dettes')}>
                  <div className="flex items-center gap-1 justify-end">
                    <span>Dettes Totales</span>
                    {gridSortField === 'dettes' && (gridSortAsc ? <ChevronUp className="w-3.5 h-3.5 text-[#00C2FF]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#00C2FF]" />)}
                  </div>
                </th>
                <th className="py-4 px-4 text-right">Mauvais Billets</th>
                <th className="py-4 px-4 text-right">Spin & Win</th>
                <th className="py-4 px-4 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('physiqueReel')}>
                  <div className="flex items-center gap-1 justify-end">
                    <span>Physique Réel</span>
                    {gridSortField === 'physiqueReel' && (gridSortAsc ? <ChevronUp className="w-3.5 h-3.5 text-[#00C2FF]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#00C2FF]" />)}
                  </div>
                </th>
                <th className="py-4 px-4 text-right">Physique Compté</th>
                <th className="py-4 px-4 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('ecart')}>
                  <div className="flex items-center gap-1 justify-end">
                    <span>Écart</span>
                    {gridSortField === 'ecart' && (gridSortAsc ? <ChevronUp className="w-3.5 h-3.5 text-[#00C2FF]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#00C2FF]" />)}
                  </div>
                </th>
                <th className="py-4 px-6 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {processedAgencies.map((agency) => {
                const fin = getAgencyFinancials(agency);
                const hasEcart = fin.ecart !== 0;
                
                return (
                  <tr key={agency.id} className="hover:bg-slate-900/40 transition-colors text-xs font-medium text-slate-300">
                    {/* Agency Identity Column */}
                    <td className="py-3 px-6">
                      <div className="flex flex-col">
                        <span className="font-sans font-bold text-white text-xs">{agency.name}</span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[10px] bg-slate-800 text-slate-400 font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wide font-mono">
                            {agency.sector}
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold">{agency.manager}</span>
                        </div>
                      </div>
                    </td>

                    {/* Book Logical amount */}
                    <td className="py-3 px-4 text-right font-mono text-white font-bold">
                      {formatFC(fin.book)}
                    </td>

                    {/* Dettes (official + current) */}
                    <td className="py-3 px-4 text-right font-mono">
                      <div className="flex flex-col items-end">
                        <span className="text-white font-bold">{formatFC(fin.officialDebts + fin.currentDebts)}</span>
                        {(fin.officialDebts > 0 || fin.currentDebts > 0) && (
                          <span className="text-[9px] text-slate-500">
                            (Off: {formatFC(fin.officialDebts)} | Cour: {formatFC(fin.currentDebts)})
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Mauvais billets */}
                    <td className="py-3 px-4 text-right font-mono text-rose-400">
                      {fin.badBills > 0 ? formatFC(fin.badBills) : '-'}
                    </td>

                    {/* Spin & Win operations */}
                    <td className="py-3 px-4 text-right font-mono text-emerald-400">
                      {fin.spinWins > 0 ? `+${formatFC(fin.spinWins)}` : '-'}
                    </td>

                    {/* Physique Réel computed cash */}
                    <td className="py-3 px-4 text-right font-mono text-[#00C2FF] font-bold">
                      {formatFC(fin.physiqueReelDuLivre)}
                    </td>

                    {/* Physique compté */}
                    <td className="py-3 px-4 text-right font-mono text-slate-300">
                      {formatFC(fin.physiqueCompte)}
                    </td>

                    {/* Ecart logic */}
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {hasEcart ? (
                        <span className={fin.ecart < 0 ? "text-rose-400 font-extrabold" : "text-amber-400 font-extrabold"}>
                          {fin.ecart > 0 ? '+' : ''}{formatFC(fin.ecart)}
                        </span>
                      ) : (
                        <span className="text-emerald-500 font-bold">✓ 0</span>
                      )}
                    </td>

                    {/* Edit Saisie audit button */}
                    <td className="py-3 px-6 text-center">
                      <button
                        onClick={() => {
                          setActiveModalAgency(agency);
                          setSaisieSuccess('');
                          setSaisieError('');
                        }}
                        className="px-3.5 py-1.5 bg-slate-800 hover:bg-[#00C2FF] hover:text-slate-950 font-extrabold rounded-lg text-[10px] uppercase tracking-wide cursor-pointer text-slate-300 transition-all flex items-center gap-1.5 mx-auto"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Saisir</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Saisie Transactional Modal Slide-over (Replacing whole-page form for premium feel) */}
      <AnimatePresence>
        {activeModalAgency && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/75 backdrop-blur-xs">
            <motion.div
              initial={{ x: '100%', opacity: 0.9 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full max-w-lg h-full bg-[#111827] border-l border-slate-800 shadow-2xl p-6 overflow-y-auto flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
                <div>
                  <div className="flex items-center gap-1.5 text-[#00C2FF] text-[10px] font-mono font-bold uppercase">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Saisie transactionnelle</span>
                  </div>
                  <h3 className="text-lg font-black text-white font-sans mt-1">{activeModalAgency.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{activeModalAgency.manager} ({activeModalAgency.sector})</p>
                </div>
                <button
                  onClick={() => setActiveModalAgency(null)}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="font-extrabold text-sm px-2 font-mono">X</span>
                </button>
              </div>

              {/* Saisie Type selector tabs */}
              <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 mb-6 shrink-0">
                <button
                  onClick={() => setSaisieType('book')}
                  className={`py-2 px-1 text-[10px] font-extrabold uppercase rounded-lg transition-all ${saisieType === 'book' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                  Livre
                </button>
                <button
                  onClick={() => setSaisieType('official')}
                  className={`py-2 px-1 text-[10px] font-extrabold uppercase rounded-lg transition-all ${saisieType === 'official' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                  Dette Off.
                </button>
                <button
                  onClick={() => setSaisieType('current')}
                  className={`py-2 px-1 text-[10px] font-extrabold uppercase rounded-lg transition-all ${saisieType === 'current' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                  Dette Cour.
                </button>
                <button
                  onClick={() => setSaisieType('bad')}
                  className={`py-2 px-1 text-[10px] font-extrabold uppercase rounded-lg transition-all ${saisieType === 'bad' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                  Billet
                </button>
                <button
                  onClick={() => setSaisieType('spin')}
                  className={`py-2 px-1 text-[10px] font-extrabold uppercase rounded-lg transition-all ${saisieType === 'spin' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                  Spin Op.
                </button>
                <button
                  onClick={() => setSaisieType('physical')}
                  className={`py-2 px-1 text-[10px] font-extrabold uppercase rounded-lg transition-all ${saisieType === 'physical' ? 'bg-[#00C2FF] text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'}`}
                >
                  Phys. Compté
                </button>
              </div>

              {/* Feedbacks */}
              {saisieSuccess && (
                <div className="p-3.5 mb-5 bg-emerald-950/40 border border-emerald-500/25 rounded-xl text-emerald-400 text-xs font-semibold">
                  {saisieSuccess}
                </div>
              )}
              {saisieError && (
                <div className="p-3.5 mb-5 bg-rose-950/40 border border-rose-500/25 rounded-xl text-rose-400 text-xs font-semibold">
                  {saisieError}
                </div>
              )}

              {/* Dynamic Form Area */}
              <form onSubmit={handleSaisieSubmit} className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Context-aware Saisie Inputs */}
                  {saisieType !== 'bad' ? (
                    <div>
                      <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">
                        {saisieType === 'book' && "Ajustement Montant du Livre (FC)"}
                        {saisieType === 'official' && "Montant Dette Officielle (FC)"}
                        {saisieType === 'current' && "Montant Dette en Cours (FC)"}
                        {saisieType === 'spin' && "Montant Opération Spin & Win Cash (FC)"}
                        {saisieType === 'physical' && "Montant Physique Compté (FC)"}
                      </label>
                      <input
                        type="number"
                        required
                        value={saisieAmount}
                        onChange={(e) => setSaisieAmount(e.target.value)}
                        placeholder="Ex: 1500000"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold font-mono text-white focus:outline-none focus:border-[#00C2FF]"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 bg-slate-950/50 p-3.5 border border-slate-800 rounded-xl">
                      <div>
                        <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Billet (FC)</label>
                        <select
                          value={saisieBadBillValue}
                          onChange={(e) => setSaisieBadBillValue(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none"
                        >
                          <option value={20000}>20 000 FC</option>
                          <option value={10000}>10 000 FC</option>
                          <option value={5000}>5 000 FC</option>
                          <option value={1000}>1 000 FC</option>
                          <option value={500}>500 FC</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Quantité</label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={saisieBadBillQty}
                          onChange={(e) => setSaisieBadBillQty(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white font-mono focus:outline-none"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Provenance Billet</label>
                        <input
                          type="text"
                          required
                          value={saisieBadBillOrigin}
                          onChange={(e) => setSaisieBadBillOrigin(e.target.value)}
                          placeholder="Ex: Guichet d'exploitation"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-white focus:outline-none"
                        />
                      </div>
                      <div className="col-span-2 text-right">
                        <span className="text-[11px] font-bold text-slate-400">Total Préjudice : <strong className="text-rose-400 font-mono">{formatFC(saisieBadBillValue * saisieBadBillQty)}</strong></span>
                      </div>
                    </div>
                  )}

                  {saisieType === 'spin' && (
                    <div>
                      <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">
                        Référence de l'Opération
                      </label>
                      <input
                        type="text"
                        required
                        value={saisieSpinReference}
                        onChange={(e) => setSaisieSpinReference(e.target.value)}
                        placeholder="Ex: OP-REF-99120"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF]"
                      />
                    </div>
                  )}

                  {/* Date and Time selectors */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Date d'Opération</label>
                      <input
                        type="date"
                        required
                        value={saisieDate}
                        onChange={(e) => setSaisieDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold font-mono text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Heure</label>
                      <input
                        type="time"
                        required
                        value={saisieTime}
                        onChange={(e) => setSaisieTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold font-mono text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {saisieType !== 'physical' && (
                    <div>
                      <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Motif / Justification</label>
                      <input
                        type="text"
                        required={saisieType === 'official' || saisieType === 'current'}
                        value={saisieMotif}
                        onChange={(e) => setSaisieMotif(e.target.value)}
                        placeholder={saisieType === 'book' ? "Ajustement de fin de journée" : "Spécifier le motif obligatoire"}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Manager Déclarant</label>
                    <input
                      type="text"
                      required
                      value={saisieManagerName}
                      onChange={(e) => setSaisieManagerName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-1.5">Observations Additionnelles (Facultatif)</label>
                    <textarea
                      value={saisieObservation}
                      onChange={(e) => setSaisieObservation(e.target.value)}
                      placeholder="Commentaire, numéro de justificatif physique..."
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF]"
                    />
                  </div>
                </div>

                {/* Submission CTA */}
                <div className="pt-6 border-t border-slate-800 mt-6 shrink-0 space-y-2">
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
                        <span>Enregistrer l'opération</span>
                      </>
                    )}
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setActiveModalAgency(null)}
                    className="w-full py-2.5 bg-transparent border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900 font-extrabold rounded-xl text-xs uppercase transition-all"
                  >
                    Fermer
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
