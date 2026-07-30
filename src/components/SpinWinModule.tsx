import React, { useState, useMemo } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { SpinSale, SpinMonthlyClosure, Agency } from '../types';
import { 
  Sparkles, 
  Building2, 
  User, 
  Calendar, 
  Plus, 
  Check, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  HelpCircle,
  Clock,
  History,
  Archive,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Minus,
  Edit2,
  Trash2,
  Eye,
  Lock,
  Unlock,
  FileText,
  ChevronRight,
  BarChart3,
  PieChart as PieIcon,
  RefreshCw,
  X,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart, 
  Pie, 
  Legend 
} from 'recharts';

const MONTHS_ORDER = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

export const SpinWinModule: React.FC = () => {
  const { state, addSpinSale, deleteSpinSale, addSpinMonthlyClosure, currentRole } = useBusinessState();

  // Active Tab: dashboard (strategic board), liste (track list), saisie (monthly form), cloture (archive admin)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'liste' | 'saisie' | 'cloture'>('dashboard');

  // Active Filter for Strategic Dashboard
  const [selectedMonth, setSelectedMonth] = useState<string>('Juillet 2026');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [activeSector, setActiveSector] = useState<'All' | 'Patrick' | 'Herman'>('All');

  // Form State (Mode Create or Edit)
  const [formMonth, setFormMonth] = useState<string>('Juillet');
  const [formYear, setFormYear] = useState<number>(2026);
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formAmount, setFormAmount] = useState<string>('');
  const [formObservation, setFormObservation] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [formSuccess, setFormSuccess] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [editingRecord, setEditingRecord] = useState<SpinSale | null>(null);

  // Search filter for Monthly Tracking List
  const [listSearch, setListSearch] = useState<string>('');
  const [listSector, setListSector] = useState<'All' | 'Patrick' | 'Herman'>('All');

  // Interactive UI state for iframe-safe overlays
  const [viewingRecord, setViewingRecord] = useState<SpinSale | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<SpinSale | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  
  // Archiving feedback
  const [archiveSuccess, setArchiveSuccess] = useState<string>('');
  const [archiveError, setArchiveError] = useState<string>('');
  const [isArchiving, setIsArchiving] = useState<boolean>(false);

  // Fallback 22 agencies map for complete robustness
  const fallbackAgencies = useMemo(() => {
    return [
      { name: 'Kinshasa.PT.Mont ngafula.7', sector: 'Patrick' as const, manager: 'Jean Kabongo', id: '1' },
      { name: 'Kinshasa.Rond Point Ngaba.28', sector: 'Patrick' as const, manager: 'Marie-Claire Tshibola', id: '2' },
      { name: 'Kinshasa.Lemba.4', sector: 'Patrick' as const, manager: 'Pierre Kalonji', id: '3' },
      { name: 'Kinshasa.Matete.61', sector: 'Patrick' as const, manager: 'Sarah Mwamba', id: '4' },
      { name: 'Kinshasa.Macrevette.3', sector: 'Patrick' as const, manager: 'Robert Mamba', id: '5' },
      { name: 'Kinshasa.Ste Therese.45', sector: 'Patrick' as const, manager: 'Eugénie Bakana', id: '6' },
      { name: 'Kinshasa.Kimbanseke.52', sector: 'Patrick' as const, manager: 'Daniel Lelo', id: '7' },
      { name: 'Kinshasa.Bibwa.73', sector: 'Patrick' as const, manager: 'Grace Kabeya', id: '8' },
      { name: 'Kinshasa.Maluku.20', sector: 'Patrick' as const, manager: 'André Mutombo', id: '9' },
      { name: 'MS.Kinshasa.Maluku.80', sector: 'Patrick' as const, manager: 'Ferdinand Lelo', id: '22' },
      { name: 'Kinshasa.UPN.64', sector: 'Herman' as const, manager: 'Nathalie Tshiala', id: '10' },
      { name: 'Kinshasa.Pompage.72', sector: 'Herman' as const, manager: 'David Kabasele', id: '11' },
      { name: 'Kinshasa.PT.Delvaux.87', sector: 'Herman' as const, manager: 'Rachel Bakana', id: '12' },
      { name: 'Kinshasa.Ozone.32', sector: 'Herman' as const, manager: 'Michel Lelo', id: '13' },
      { name: 'Kinshasa.Kintambo.59', sector: 'Herman' as const, manager: 'Justin Mamba', id: '14' },
      { name: 'Kinshasa.Bandal.1', sector: 'Herman' as const, manager: 'Patrick Herman', id: '15' },
      { name: 'Kinshasa.Mariano.75', sector: 'Herman' as const, manager: 'Sandrine Kalonji', id: '16' },
      { name: 'Kinshasa.Victoire.2', sector: 'Herman' as const, manager: 'Christian Kabongo', id: '17' },
      { name: 'Kinshasa.Bon marché.69', sector: 'Herman' as const, manager: 'Aimé Kabeya', id: '18' },
      { name: 'Kinshasa.Huilerie.5', sector: 'Herman' as const, manager: 'Mireille Bakana', id: '19' },
      { name: 'Kinshasa.Gombe.75', sector: 'Herman' as const, manager: 'Berthyl Mazambi', id: '20' },
      { name: 'Kinshasa.Kingabwa.38', sector: 'Herman' as const, manager: 'Faustin Lelo', id: '21' }
    ];
  }, []);

  const agenciesList = useMemo(() => {
    const list = state.agencies || [];
    return list.length > 0 ? list : fallbackAgencies;
  }, [state.agencies, fallbackAgencies]);

  // Selected agency in Saisie Form
  const selectedFormAgency = useMemo(() => {
    return agenciesList.find(a => a.id === formAgencyId);
  }, [formAgencyId, agenciesList]);

  // Helpers to calculate previous month string
  const getPreviousMonthString = (monthStr: string) => {
    const parts = monthStr.split(' ');
    if (parts.length < 2) return null;
    const monthName = parts[0];
    const year = parseInt(parts[1], 10);
    const index = MONTHS_ORDER.indexOf(monthName);
    if (index === -1) return null;
    if (index === 0) {
      return `Décembre ${year - 1}`;
    } else {
      return `${MONTHS_ORDER[index - 1]} ${year}`;
    }
  };

  // Check if a specific record is archived and locked
  const isLocked = (record: SpinSale) => {
    const closures = state.spinMonthlyClosures || [];
    return closures.some(c => c.agencyId === record.agencyId && c.month === record.month);
  };

  // Helper to dynamically resolve the official live manager from state.agencies
  const getLiveManager = (agencyId?: string, agencyName?: string, savedManager?: string) => {
    const ag = (state.agencies || []).find(
      a => (agencyId && a.id === agencyId) || (agencyName && a.name === agencyName)
    );
    if (ag && ag.manager) return ag.manager;
    const fallback = fallbackAgencies.find(
      f => (agencyId && f.id === agencyId) || (agencyName && f.name === agencyName)
    );
    return fallback?.manager || savedManager || 'Non spécifié';
  };

  // Check if a user role can bypass the archive lock (only Super Administrateur)
  const canBypassLock = () => {
    return currentRole === 'Super Administrateur';
  };

  // Helper to find MoM change statistics for a specific record
  const getRecordMoMStats = useMemo(() => {
    return (record: SpinSale) => {
      const prevMonthName = getPreviousMonthString(record.month);
      if (!prevMonthName) return { diff: 0, pct: 0, type: 'first' };

      const prevRecord = (state.spinSales || []).find(
        s => s.agencyId === record.agencyId && s.month === prevMonthName
      );

      if (!prevRecord) return { diff: 0, pct: 0, type: 'first' };

      const diff = record.montant - prevRecord.montant;
      const pct = prevRecord.montant > 0 ? (diff / prevRecord.montant) * 100 : 0;
      return {
        diff,
        pct,
        type: diff > 0 ? 'up' : diff < 0 ? 'down' : 'stable'
      };
    };
  }, [state.spinSales]);

  // --- STATS FOR THE SELECTED STRATEGIC MONTH ---
  const strategicMonthStr = `${selectedMonth} ${selectedYear}`;

  const currentMonthSales = useMemo(() => {
    let sales = (state.spinSales || []).filter(s => s.month === strategicMonthStr);
    if (activeSector !== 'All') {
      sales = sales.filter(s => s.sector === activeSector);
    }
    return sales;
  }, [state.spinSales, strategicMonthStr, activeSector]);

  const prevMonthStr = getPreviousMonthString(strategicMonthStr);

  const prevMonthSales = useMemo(() => {
    if (!prevMonthStr) return [];
    let sales = (state.spinSales || []).filter(s => s.month === prevMonthStr);
    if (activeSector !== 'All') {
      sales = sales.filter(s => s.sector === activeSector);
    }
    return sales;
  }, [state.spinSales, prevMonthStr, activeSector]);

  // Aggregate Metrics
  const metrics = useMemo(() => {
    const totalCA = currentMonthSales.reduce((acc, s) => acc + s.montant, 0);
    const totalPrevCA = prevMonthSales.reduce((acc, s) => acc + s.montant, 0);
    const diffCA = totalCA - totalPrevCA;
    const growthPercent = totalPrevCA > 0 ? (diffCA / totalPrevCA) * 100 : 0;

    const sectorAgenciesCount = agenciesList.filter(a => activeSector === 'All' || a.sector === activeSector).length;
    const declaredAgenciesCount = currentMonthSales.length;
    const declaredPercentage = sectorAgenciesCount > 0 ? (declaredAgenciesCount / sectorAgenciesCount) * 100 : 0;

    const bestRecord = currentMonthSales.length > 0 
      ? [...currentMonthSales].sort((a, b) => b.montant - a.montant)[0] 
      : null;

    const averageSale = declaredAgenciesCount > 0 ? totalCA / declaredAgenciesCount : 0;

    // Sector specific breakdown
    const patrickCA = currentMonthSales.filter(s => s.sector === 'Patrick').reduce((acc, s) => acc + s.montant, 0);
    const hermanCA = currentMonthSales.filter(s => s.sector === 'Herman').reduce((acc, s) => acc + s.montant, 0);
    const bestSector = patrickCA > hermanCA ? 'Secteur Patrick' : hermanCA > patrickCA ? 'Secteur Herman' : 'Égalité';

    return {
      totalCA,
      totalPrevCA,
      diffCA,
      growthPercent,
      declaredAgenciesCount,
      totalAgenciesCount: sectorAgenciesCount,
      declaredPercentage,
      bestRecord,
      averageSale,
      patrickCA,
      hermanCA,
      bestSector
    };
  }, [currentMonthSales, prevMonthSales, agenciesList, activeSector]);

  // Sorted Months keys for Evolution Curve (chronological ordering)
  const sortedMonthKeys = useMemo(() => {
    const allSales = state.spinSales || [];
    const uniqueMonths = Array.from(new Set(allSales.map(s => s.month)));
    
    return uniqueMonths.sort((a, b) => {
      const aParts = a.split(' ');
      const bParts = b.split(' ');
      if (aParts.length < 2 || bParts.length < 2) return 0;
      const aYear = parseInt(aParts[1], 10);
      const bYear = parseInt(bParts[1], 10);
      if (aYear !== bYear) return aYear - bYear;
      const aMonthIdx = MONTHS_ORDER.indexOf(aParts[0]);
      const bMonthIdx = MONTHS_ORDER.indexOf(bParts[0]);
      return aMonthIdx - bMonthIdx;
    });
  }, [state.spinSales]);

  // Chronological Curve Data
  const curveData = useMemo(() => {
    return sortedMonthKeys.map(m => {
      let sales = (state.spinSales || []).filter(s => s.month === m);
      if (activeSector !== 'All') {
        sales = sales.filter(s => s.sector === activeSector);
      }
      const total = sales.reduce((acc, s) => acc + s.montant, 0);
      return {
        month: m,
        "Chiffre d'Affaires": total,
        "CA (FC)": total
      };
    });
  }, [sortedMonthKeys, state.spinSales, activeSector]);

  // Agency Performance Bar Chart Data
  const agencyBarData = useMemo(() => {
    return currentMonthSales
      .map(s => ({
        name: s.agencyName.replace('Kinshasa.', '').replace('MS.Kinshasa.', ''),
        "Montant (FC)": s.montant,
        montant: s.montant,
        sector: s.sector
      }))
      .sort((a, b) => b.montant - a.montant)
      .slice(0, 10); // Top 10 for bar chart clarity
  }, [currentMonthSales]);

  // Rankings lists (Top and Flop)
  const topAgencies = useMemo(() => {
    return [...currentMonthSales]
      .sort((a, b) => b.montant - a.montant)
      .slice(0, 10);
  }, [currentMonthSales]);

  const flopAgencies = useMemo(() => {
    return [...currentMonthSales]
      .sort((a, b) => a.montant - b.montant)
      .slice(0, 10);
  }, [currentMonthSales]);

  // List search and filter
  const filteredListSales = useMemo(() => {
    let list = state.spinSales || [];
    
    if (listSector !== 'All') {
      list = list.filter(s => s.sector === listSector);
    }

    if (listSearch.trim() !== '') {
      const q = listSearch.toLowerCase();
      list = list.filter(s => 
        s.agencyName.toLowerCase().includes(q) ||
        s.manager.toLowerCase().includes(q) ||
        s.month.toLowerCase().includes(q)
      );
    }

    // Sort by chronological key descending by default
    return list.sort((a, b) => {
      const aParts = a.month.split(' ');
      const bParts = b.month.split(' ');
      if (aParts.length < 2 || bParts.length < 2) return b.createdAt.localeCompare(a.createdAt);
      const aYear = parseInt(aParts[1], 10);
      const bYear = parseInt(bParts[1], 10);
      if (aYear !== bYear) return bYear - aYear;
      const aMonthIdx = MONTHS_ORDER.indexOf(aParts[0]);
      const bMonthIdx = MONTHS_ORDER.indexOf(bParts[0]);
      return bMonthIdx - aMonthIdx;
    });
  }, [state.spinSales, listSearch, listSector]);

  // Sector Pie Chart Data
  const sectorPieData = useMemo(() => {
    return [
      { name: 'Secteur Patrick', value: metrics.patrickCA, color: '#00C2FF' },
      { name: 'Secteur Herman', value: metrics.hermanCA, color: '#a855f7' }
    ].filter(s => s.value > 0);
  }, [metrics]);

  // --- SUBMIT MONTHLY RECORD HANDLER ---
  const handleMonthlySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSuccess('');
    setFormError('');
    setIsSaving(true);

    if (!formAgencyId) {
      setFormError("Veuillez sélectionner l'agence.");
      setIsSaving(false);
      return;
    }

    if (!selectedFormAgency) {
      setFormError("Agence invalide.");
      setIsSaving(false);
      return;
    }

    const amtNum = Number(formAmount);
    if (amtNum <= 0) {
      setFormError("Le montant total des ventes doit être supérieur à 0 FC.");
      setIsSaving(false);
      return;
    }

    const combinedMonthStr = `${formMonth} ${formYear}`;
    
    // Check if duplicate exists for this agency and month
    const duplicate = (state.spinSales || []).find(
      s => s.agencyId === formAgencyId && s.month === combinedMonthStr
    );

    // If duplicate exists and we are not in edit mode of THAT record
    if (duplicate && (!editingRecord || editingRecord.id !== duplicate.id)) {
      setFormError(`La vente Spin & Win du mois de ${combinedMonthStr} est déjà enregistrée pour cette agence. Veuillez modifier l'enregistrement existant au lieu d'en créer un nouveau.`);
      setIsSaving(false);
      return;
    }

    // If the record exists and is closed, only Super Admin can overwrite
    if (duplicate && isLocked(duplicate) && !canBypassLock()) {
      setFormError("Cette période est clôturée. Seul un Super Administrateur peut modifier ces données.");
      setIsSaving(false);
      return;
    }

    try {
      const recordId = editingRecord?.id || `sale-monthly-${formAgencyId}-${combinedMonthStr.replace(/\s+/g, '')}`;
      
      const saleRecord: SpinSale = {
        id: recordId,
        date: `${formYear}-${String(MONTHS_ORDER.indexOf(formMonth) + 1).padStart(2, '0')}-01`,
        month: combinedMonthStr,
        year: formYear,
        sector: selectedFormAgency.sector,
        agencyId: selectedFormAgency.id,
        agencyName: selectedFormAgency.name,
        manager: selectedFormAgency.manager,
        produit: 'Spin & Win',
        montant: amtNum,
        observation: formObservation || undefined,
        createdAt: editingRecord?.createdAt || new Date().toISOString()
      };

      await addSpinSale(saleRecord);
      setFormSuccess(
        editingRecord 
          ? `L'enregistrement de ${selectedFormAgency.name} pour ${combinedMonthStr} a été modifié avec succès !`
          : `L'enregistrement unique de ${selectedFormAgency.name} pour ${combinedMonthStr} a été créé avec succès !`
      );

      // Clear Form state
      if (!editingRecord) {
        setFormAmount('');
        setFormObservation('');
        setFormAgencyId('');
      } else {
        // Exit editing mode
        setEditingRecord(null);
        setTimeout(() => setActiveTab('liste'), 1500);
      }
    } catch (err) {
      console.error(err);
      setFormError("Une erreur technique s'est produite lors de la sauvegarde.");
    } finally {
      setIsSaving(false);
    }
  };

  // Trigger editing mode
  const startEdit = (record: SpinSale) => {
    // Check lock
    if (isLocked(record) && !canBypassLock()) {
      setFormError(`Cette période est clôturée. Seul un Super Administrateur peut modifier ces données.`);
      return;
    }
    
    const parts = record.month.split(' ');
    setFormMonth(parts[0]);
    setFormYear(record.year);
    setFormAgencyId(record.agencyId);
    setFormAmount(String(record.montant));
    setFormObservation(record.observation || '');
    setEditingRecord(record);
    setFormError('');
    setFormSuccess('');
    setActiveTab('saisie');
  };

  // Secure deletion handler (triggered after overlay confirmation)
  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    setIsDeleting(true);
    try {
      await deleteSpinSale(recordToDelete.id);
      setRecordToDelete(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  // --- AUTOMATIC MONTHLY CLOSURE INTEGRATION ---
  const activeClosurePreviewList = useMemo(() => {
    const monthKey = `${selectedMonth} ${selectedYear}`;
    return agenciesList.map(ag => {
      const sale = (state.spinSales || []).find(s => s.agencyId === ag.id && s.month === monthKey);
      const closure = (state.spinMonthlyClosures || []).find(c => c.agencyId === ag.id && c.month === monthKey);
      return {
        agency: ag,
        sale,
        closure,
        isSaisi: !!sale,
        isArchived: !!closure
      };
    });
  }, [agenciesList, state.spinSales, state.spinMonthlyClosures, selectedMonth, selectedYear]);

  const canExecuteClosure = useMemo(() => {
    return activeClosurePreviewList.some(item => item.isSaisi && !item.isArchived);
  }, [activeClosurePreviewList]);

  const handleExecuteArchive = async () => {
    setArchiveSuccess('');
    setArchiveError('');
    setIsArchiving(true);

    const monthKey = `${selectedMonth} ${selectedYear}`;
    let count = 0;

    try {
      for (const item of activeClosurePreviewList) {
        if (item.isSaisi && !item.isArchived && item.sale) {
          const closureRecord: SpinMonthlyClosure = {
            id: `closure-${item.agency.id}-${monthKey.replace(/\s+/g, '')}`,
            month: monthKey,
            year: selectedYear,
            agencyId: item.agency.id,
            agencyName: item.agency.name,
            sector: item.agency.sector,
            manager: item.agency.manager,
            totalSales: item.sale.montant,
            closedAt: new Date().toISOString(),
            closedBy: 'Administrateur SBMS'
          };
          await addSpinMonthlyClosure(closureRecord);
          count++;
        }
      }

      if (count > 0) {
        setArchiveSuccess(`Clôture effectuée avec succès ! ${count} fiches mensuelles ont été archivées et verrouillées pour la période ${monthKey}.`);
      } else {
        setArchiveError("Aucun nouvel enregistrement éligible n'a été trouvé pour la clôture.");
      }
    } catch (err) {
      console.error(err);
      setArchiveError("Erreur technique lors de la clôture périodique.");
    } finally {
      setIsArchiving(false);
    }
  };

  return (
    <div className="bg-[#030712] bg-gradient-to-br from-[#020617] via-[#0b0f19] to-indigo-950/20 min-h-screen text-slate-100 p-4 md:p-6 space-y-6" id="spin-win-strategic-portal">
      
      {/* Dynamic Upper Header Banner */}
      <div className="bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-3xl -mr-24 -mt-24 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-cyan-500/10 text-[#00C2FF] border border-[#00C2FF]/20 font-black px-3 py-1 rounded-full uppercase tracking-widest font-mono">
                Pilotage Stratégique
              </span>
              <span className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/25 font-black px-3 py-1 rounded-full uppercase tracking-widest font-mono">
                Spin & Win ERP
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white font-sans flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-[#00C2FF]" />
              <span>Évolution Spin & Win</span>
            </h1>
            <p className="text-xs md:text-sm text-slate-400 max-w-3xl font-medium leading-relaxed">
              Centre de pilotage consolidé et suivi mensuel des chiffres d'affaires des produits virtuels. Enregistrement unique, analyses comparatives de croissance, classification de performance et archivage sécurisé des périodes.
            </p>
          </div>

          {/* ERP Tab Navigation Selector */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800/80 shrink-0 self-start xl:self-center">
            <button
              onClick={() => { setActiveTab('dashboard'); setFormError(''); setFormSuccess(''); }}
              className={`px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Pilotage</span>
            </button>
            <button
              onClick={() => { setActiveTab('liste'); setFormError(''); setFormSuccess(''); }}
              className={`px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer flex items-center gap-2 ${activeTab === 'liste' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              <FileText className="w-4 h-4" />
              <span>Suivi Mensuel</span>
            </button>
            <button
              onClick={() => { setActiveTab('saisie'); setFormError(''); setFormSuccess(''); }}
              className={`px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer flex items-center gap-2 ${activeTab === 'saisie' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              <Plus className="w-4 h-4" />
              <span>Saisie Unique</span>
            </button>
            <button
              onClick={() => { setActiveTab('cloture'); setFormError(''); setFormSuccess(''); }}
              className={`px-4 py-2.5 rounded-xl text-xs font-black tracking-wide transition-all duration-200 cursor-pointer flex items-center gap-2 ${activeTab === 'cloture' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              <Archive className="w-4 h-4" />
              <span>Gestion Périodes</span>
            </button>
          </div>
        </div>
      </div>

      {/* GLOBAL STRATEGIC PERIOD FILTERS (Used across dashboard and closure previews) */}
      {(activeTab === 'dashboard' || activeTab === 'cloture') && (
        <div className="bg-[#0f172a]/40 border border-slate-800/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Select Strategic Month */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-3">
              <Calendar className="w-4 h-4 text-[#00C2FF]" />
              <span className="text-[10px] font-black font-mono text-slate-500 uppercase">Mois d'Analyse:</span>
              <select
                value={selectedMonth}
                onChange={(e) => { setSelectedMonth(e.target.value); setArchiveSuccess(''); setArchiveError(''); }}
                className="text-xs font-bold text-white bg-transparent focus:outline-none cursor-pointer"
              >
                {MONTHS_ORDER.map(m => (
                  <option key={m} value={m} className="bg-slate-950">{m}</option>
                ))}
              </select>
            </div>

            {/* Select Strategic Year */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-3">
              <span className="text-[10px] font-black font-mono text-slate-500 uppercase">Année:</span>
              <select
                value={selectedYear}
                onChange={(e) => { setSelectedYear(Number(e.target.value)); setArchiveSuccess(''); setArchiveError(''); }}
                className="text-xs font-bold text-white bg-transparent focus:outline-none cursor-pointer font-mono"
              >
                <option value={2026} className="bg-slate-950">2026</option>
                <option value={2027} className="bg-slate-950">2027</option>
              </select>
            </div>

            {/* Sector Quick Switcher (only for Dashboard Pilotage) */}
            {activeTab === 'dashboard' && (
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-850 p-1 rounded-xl">
                <button
                  onClick={() => setActiveSector('All')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase font-mono tracking-wider transition-all duration-150 ${activeSector === 'All' ? 'bg-slate-800 text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Tous Secteurs
                </button>
                <button
                  onClick={() => setActiveSector('Patrick')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase font-mono tracking-wider transition-all duration-150 ${activeSector === 'Patrick' ? 'bg-[#00C2FF]/10 text-[#00C2FF]' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Patrick
                </button>
                <button
                  onClick={() => setActiveSector('Herman')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase font-mono tracking-wider transition-all duration-150 ${activeSector === 'Herman' ? 'bg-purple-500/10 text-purple-400' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  Herman
                </button>
              </div>
            )}
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono text-slate-500 font-extrabold uppercase tracking-widest block">Période Active</span>
            <span className="text-sm font-black text-white">{strategicMonthStr}</span>
          </div>
        </div>
      )}

      {/* --- TAB 1: STRATEGIC PILOTAGE DASHBOARD --- */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          
          {/* KPI CARDS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* KPI 1: CONSOLIDATED MONTHLY CA */}
            <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 shadow-xl hover:border-[#00C2FF]/20 transition-all duration-300 space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-[10px] font-black font-mono uppercase tracking-widest">Chiffre d'Affaires</span>
                <span className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-0.5">
                <h3 className="text-2xl font-black font-mono text-emerald-400">
                  {formatFC(metrics.totalCA)}
                </h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wide">
                  CA consolidé Spin & Win
                </p>
              </div>
              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-bold">
                <span className="text-slate-500">Mois préc. ({prevMonthStr})</span>
                <span className={`font-mono flex items-center gap-1 ${metrics.diffCA >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {metrics.diffCA >= 0 ? '+' : ''}{metrics.growthPercent.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* KPI 2: ACTIVE DECLARANT RATE */}
            <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 shadow-xl hover:border-[#00C2FF]/20 transition-all duration-300 space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-[10px] font-black font-mono uppercase tracking-widest">Taux de Déclaration</span>
                <span className="p-1.5 bg-cyan-500/10 rounded-lg text-[#00C2FF]">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-0.5">
                <h3 className="text-2xl font-black font-mono text-white">
                  {metrics.declaredAgenciesCount} <span className="text-sm text-slate-500">/ {metrics.totalAgenciesCount}</span>
                </h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wide">
                  Agences déclarées ({metrics.declaredPercentage.toFixed(0)}%)
                </p>
              </div>
              {/* Progress bar */}
              <div className="pt-2 border-t border-slate-800/60 space-y-1">
                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-[#00C2FF] h-full rounded-full transition-all duration-500"
                    style={{ width: `${metrics.declaredPercentage}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* KPI 3: BEST AGENCY */}
            <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 shadow-xl hover:border-[#00C2FF]/20 transition-all duration-300 space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-[10px] font-black font-mono uppercase tracking-widest">Top Performance</span>
                <span className="p-1.5 bg-yellow-500/10 rounded-lg text-yellow-500 animate-pulse">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              {metrics.bestRecord ? (
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-white truncate">
                    {metrics.bestRecord.agencyName.replace('Kinshasa.', '')}
                  </h3>
                  <p className="text-lg font-black font-mono text-yellow-400">
                    {formatFC(metrics.bestRecord.montant)}
                  </p>
                  <p className="text-[9px] text-slate-500 uppercase font-bold truncate">
                    Manager: {getLiveManager(metrics.bestRecord.agencyId, metrics.bestRecord.agencyName, metrics.bestRecord.manager)}
                  </p>
                </div>
              ) : (
                <div className="py-2 text-xs text-slate-500 font-bold uppercase tracking-wider font-mono">Aucune donnée</div>
              )}
              <div className="pt-2 border-t border-slate-800/60 flex justify-between text-[10px] font-mono font-bold text-slate-500 uppercase">
                <span>Part CA:</span>
                <span>{metrics.bestRecord && metrics.totalCA > 0 ? ((metrics.bestRecord.montant / metrics.totalCA) * 100).toFixed(1) : 0}%</span>
              </div>
            </div>

            {/* KPI 4: MOYENNE PAR AGENCE */}
            <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-5 shadow-xl hover:border-[#00C2FF]/20 transition-all duration-300 space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-[10px] font-black font-mono uppercase tracking-widest">Moyenne Agence</span>
                <span className="p-1.5 bg-purple-500/10 rounded-lg text-purple-400">
                  <HelpCircle className="w-4 h-4" />
                </span>
              </div>
              <div className="space-y-0.5">
                <h3 className="text-2xl font-black font-mono text-purple-400">
                  {formatFC(metrics.averageSale)}
                </h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wide">
                  Montant moyen par déclaration
                </p>
              </div>
              <div className="pt-2 border-t border-slate-800/60 flex justify-between text-[10px] text-slate-500 font-bold uppercase">
                <span>Secteur Leader:</span>
                <span className="text-purple-400 font-extrabold">{metrics.bestSector}</span>
              </div>
            </div>
          </div>

          {/* DYNAMIC VISUAL GRAPHS SECTION */}
          {currentMonthSales.length === 0 ? (
            <div className="bg-[#0f172a]/40 border border-slate-800/80 rounded-2xl p-12 text-center flex flex-col items-center justify-center space-y-3">
              <AlertCircle className="w-10 h-10 text-slate-600" />
              <p className="text-sm font-black text-slate-400 uppercase tracking-widest font-mono">Aucune donnée disponible pour {strategicMonthStr}</p>
              <p className="text-xs text-slate-500">Veuillez d'abord enregistrer une vente mensuelle unique pour vos agences dans l'onglet de Saisie.</p>
              <button 
                onClick={() => setActiveTab('saisie')} 
                className="mt-2 px-4 py-2 bg-[#00C2FF] hover:bg-cyan-400 text-slate-950 font-black rounded-lg text-xs uppercase tracking-wider transition-all duration-150"
              >
                Saisir une Vente Unique
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Evolution Curve - Chronological analysis */}
              <div className="lg:col-span-2 bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-5 shadow-2xl flex flex-col space-y-4">
                <div>
                  <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest">Évolution Chronologique des CA</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Analyse fluide des ventes cumulées Spin & Win d'un mois à l'autre.</p>
                </div>
                <div className="relative w-full h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={curveData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorCA" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00C2FF" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#00C2FF" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" stroke="#64748b" fontSize={10} fontWeight={700} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} fontWeight={700} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', fontSize: '11px', color: '#fff' }}
                        formatter={(value: any) => [`${value.toLocaleString('fr-FR')} FC`, "Chiffre d'Affaires"]}
                      />
                      <Area type="monotone" dataKey="Chiffre d'Affaires" stroke="#00C2FF" strokeWidth={3} fillOpacity={1} fill="url(#colorCA)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Sector Market Share Pie */}
              <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-5 shadow-2xl flex flex-col justify-between space-y-4">
                <div>
                  <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest">Part de Marché par Secteur</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Comparatif de contribution globale du réseau ({selectedMonth}).</p>
                </div>
                <div className="relative w-full h-56 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sectorPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {sectorPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', fontSize: '11px' }}
                        formatter={(value: any) => [`${value.toLocaleString('fr-FR')} FC`, 'CA']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center percentage summary */}
                  <div className="absolute text-center flex flex-col justify-center">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest font-mono">Consolidé</span>
                    <span className="text-xs font-black font-mono text-emerald-400">{(metrics.totalCA/1000000).toFixed(1)}M FC</span>
                  </div>
                </div>

                {/* Legend list */}
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/60 text-xs">
                  <div className="flex flex-col space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00C2FF] shrink-0"></span>
                      <span className="text-white">Patrick</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 pl-4">{formatFC(metrics.patrickCA)}</span>
                  </div>
                  <div className="flex flex-col space-y-0.5">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0"></span>
                      <span className="text-white">Herman</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 pl-4">{formatFC(metrics.hermanCA)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DUAL RANKINGS GRID: TOP AND FLOP AGENCES */}
          {currentMonthSales.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* TOP PERFORMERS CARD */}
              <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-5 shadow-2xl space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-black font-mono text-emerald-400 uppercase tracking-widest">Top Performance Réseau</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">Agences phares aux chiffres d'affaires les plus élevés.</p>
                  </div>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>

                <div className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1">
                  {topAgencies.map((rec, index) => {
                    const ratio = metrics.bestRecord ? (rec.montant / metrics.bestRecord.montant) * 100 : 0;
                    return (
                      <div key={rec.id} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-black text-slate-500 text-[10px] w-4">
                              #{index + 1}
                            </span>
                            <div className="flex flex-col">
                              <span className="font-bold text-white">
                                {rec.agencyName.replace('Kinshasa.', '').replace('MS.Kinshasa.', '')}
                              </span>
                              <span className="text-[9px] text-slate-500 font-semibold uppercase">
                                {getLiveManager(rec.agencyId, rec.agencyName, rec.manager)} ({rec.sector})
                              </span>
                            </div>
                          </div>
                          <span className="font-mono font-black text-emerald-400">{formatFC(rec.montant)}</span>
                        </div>
                        {/* Custom progress bar */}
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-emerald-400 h-full rounded-full" 
                            style={{ width: `${ratio}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* FLOP PERFORMERS CARD */}
              <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-5 shadow-2xl space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-black font-mono text-rose-400 uppercase tracking-widest">Zones de Vigilance (Flop CA)</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">Agences nécessitant un accompagnement stratégique.</p>
                  </div>
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                </div>

                <div className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1">
                  {flopAgencies.map((rec, index) => {
                    const ratio = metrics.bestRecord ? (rec.montant / metrics.bestRecord.montant) * 100 : 0;
                    return (
                      <div key={rec.id} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-black text-slate-500 text-[10px] w-4">
                              #{index + 1}
                            </span>
                            <div className="flex flex-col">
                              <span className="font-bold text-white">
                                {rec.agencyName.replace('Kinshasa.', '').replace('MS.Kinshasa.', '')}
                              </span>
                              <span className="text-[9px] text-slate-500 font-semibold uppercase">
                                {getLiveManager(rec.agencyId, rec.agencyName, rec.manager)} ({rec.sector})
                              </span>
                            </div>
                          </div>
                          <span className="font-mono font-black text-rose-400">{formatFC(rec.montant)}</span>
                        </div>
                        {/* Custom progress bar */}
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-rose-500 h-full rounded-full" 
                            style={{ width: `${ratio}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 2: MONTHLY TRACKING LIST --- */}
      {activeTab === 'liste' && (
        <div className="space-y-4">
          
          {/* Controls Bar */}
          <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              {/* Search input */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher par agence, mois..."
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#00C2FF]"
                />
              </div>

              {/* Sector selector */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 flex items-center gap-2">
                <span className="text-[10px] font-black font-mono text-slate-500 uppercase">Secteur:</span>
                <select
                  value={listSector}
                  onChange={(e) => setListSector(e.target.value as any)}
                  className="text-xs font-bold text-white bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="All" className="bg-slate-950">Tous</option>
                  <option value="Patrick" className="bg-slate-950">Patrick</option>
                  <option value="Herman" className="bg-slate-950">Herman</option>
                </select>
              </div>
            </div>

            <div className="text-right text-[11px] font-mono font-bold text-slate-400 shrink-0">
              {filteredListSales.length} fiches de ventes mensuelles trouvées
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-900/30">
                    <th className="py-4 px-6">Période</th>
                    <th className="py-4 px-4">Agence / Responsable</th>
                    <th className="py-4 px-4">Secteur</th>
                    <th className="py-4 px-4 text-right">CA Spin & Win (FC)</th>
                    <th className="py-4 px-4 text-center">Évolution Mensuelle</th>
                    <th className="py-4 px-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredListSales.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500 uppercase font-mono text-xs tracking-wider">
                        Aucun enregistrement trouvé dans l'historique
                      </td>
                    </tr>
                  ) : (
                    filteredListSales.map((r) => {
                      const mom = getRecordMoMStats(r);
                      const isArchived = isLocked(r);
                      return (
                        <tr key={r.id} className="hover:bg-slate-900/40 transition-all duration-150 text-xs font-medium text-slate-300">
                          {/* Period */}
                          <td className="py-3.5 px-6 font-mono font-black text-white uppercase flex items-center gap-2">
                            {r.month}
                            {isArchived && (
                              <span className="p-0.5 bg-emerald-500/10 rounded border border-emerald-500/20 text-emerald-400" title="Période clôturée et archivée">
                                <Lock className="w-3 h-3" />
                              </span>
                            )}
                          </td>
                          {/* Agency */}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col">
                              <span className="font-extrabold text-white text-xs">
                                {r.agencyName.replace('Kinshasa.', '').replace('MS.Kinshasa.', '')}
                              </span>
                              <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                                {getLiveManager(r.agencyId, r.agencyName, r.manager)}
                              </span>
                            </div>
                          </td>
                          {/* Sector */}
                          <td className="py-3.5 px-4">
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider font-mono border ${r.sector === 'Patrick' ? 'bg-[#00C2FF]/5 text-[#00C2FF] border-[#00C2FF]/10' : 'bg-purple-500/5 text-purple-400 border-purple-500/10'}`}>
                              {r.sector}
                            </span>
                          </td>
                          {/* Sales Amount */}
                          <td className="py-3.5 px-4 text-right font-mono font-black text-emerald-400">
                            {formatFC(r.montant)}
                          </td>
                          {/* MoM Evolution */}
                          <td className="py-3.5 px-4 text-center font-bold">
                            {mom.type === 'first' ? (
                              <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wide">Début suivi</span>
                            ) : (
                              <div className="inline-flex items-center gap-1 font-mono text-[11px]">
                                {mom.type === 'up' && (
                                  <>
                                    <span className="text-emerald-400 flex items-center gap-0.5">
                                      <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                                      +{mom.pct.toFixed(1)}%
                                    </span>
                                    <span className="text-slate-500 font-normal">({(mom.diff/1000).toFixed(0)}k)</span>
                                  </>
                                )}
                                {mom.type === 'down' && (
                                  <>
                                    <span className="text-rose-400 flex items-center gap-0.5">
                                      <TrendingDown className="w-3.5 h-3.5 shrink-0" />
                                      {mom.pct.toFixed(1)}%
                                    </span>
                                    <span className="text-slate-500 font-normal">({(mom.diff/1000).toFixed(0)}k)</span>
                                  </>
                                )}
                                {mom.type === 'stable' && (
                                  <span className="text-slate-400 flex items-center gap-0.5">
                                    <Minus className="w-3.5 h-3.5 shrink-0" /> Stable
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          {/* Action triggers */}
                          <td className="py-3.5 px-6">
                            <div className="flex items-center justify-center gap-2">
                              {/* View Details */}
                              <button
                                onClick={() => setViewingRecord(r)}
                                className="p-1.5 bg-slate-800/80 text-slate-300 hover:text-white rounded-lg border border-slate-700/50 cursor-pointer transition-colors"
                                title="Consulter les détails"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              
                              {/* Edit record */}
                              <button
                                onClick={() => startEdit(r)}
                                disabled={isArchived && !canBypassLock()}
                                className={`p-1.5 rounded-lg border cursor-pointer transition-all ${isArchived && !canBypassLock() ? 'bg-slate-900/40 text-slate-600 border-slate-950 cursor-not-allowed' : 'bg-slate-800/80 text-[#00C2FF] hover:bg-[#00C2FF]/10 border-slate-700/50'}`}
                                title={isArchived && !canBypassLock() ? "Archivé (Super Administrateur uniquement)" : "Modifier la fiche"}
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete record */}
                              <button
                                onClick={() => setRecordToDelete(r)}
                                disabled={(isArchived && !canBypassLock()) || (currentRole !== 'Super Administrateur' && currentRole !== 'Administrateur SBMS')}
                                className={`p-1.5 rounded-lg border cursor-pointer transition-all ${(isArchived && !canBypassLock()) || (currentRole !== 'Super Administrateur' && currentRole !== 'Administrateur SBMS') ? 'bg-slate-900/40 text-slate-600 border-slate-950 cursor-not-allowed' : 'bg-rose-950/20 text-rose-400 hover:bg-rose-950/50 border-rose-900/30'}`}
                                title={isArchived && !canBypassLock() ? "Archivé (Super Administrateur uniquement)" : "Supprimer la fiche"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 3: UNIQUE MONTHLY ENTRY FORM --- */}
      {activeTab === 'saisie' && (
        <div className="max-w-3xl mx-auto">
          <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
            
            {/* Form Title & Indicator */}
            <div className="border-b border-slate-800 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#00C2FF]/10 rounded-xl border border-[#00C2FF]/20 text-[#00C2FF]">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider font-sans">
                    {editingRecord ? "Modification de l'Enregistrement Unique" : "Saisie Unique de Vente Mensuelle"}
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {editingRecord ? "Modifiez les données financières d'une fiche mensuelle existante." : "Enregistrez un montant consolidé unique pour une agence pour le mois."}
                  </p>
                </div>
              </div>
              
              {editingRecord && (
                <button
                  onClick={() => {
                    setEditingRecord(null);
                    setFormAmount('');
                    setFormObservation('');
                    setFormAgencyId('');
                    setActiveTab('liste');
                  }}
                  className="px-3 py-1.5 bg-slate-800 text-slate-400 hover:text-white rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer"
                >
                  Annuler la modification
                </button>
              )}
            </div>

            {/* Notifications */}
            {formSuccess && (
              <div className="p-4 bg-emerald-950/40 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}
            {formError && (
              <div className="p-4 bg-rose-950/40 border border-rose-500/20 rounded-xl text-rose-400 text-xs font-bold flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span className="leading-relaxed">{formError}</span>
              </div>
            )}

            {/* Saisie Form */}
            <form onSubmit={handleMonthlySubmit} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                
                {/* Month Dropdown */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-2">
                    Mois de Prestation
                  </label>
                  <select
                    value={formMonth}
                    onChange={(e) => { setFormMonth(e.target.value); setFormSuccess(''); setFormError(''); }}
                    disabled={!!editingRecord}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF] cursor-pointer disabled:bg-slate-900/60 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    {MONTHS_ORDER.map(m => (
                      <option key={m} value={m} className="bg-slate-950">{m}</option>
                    ))}
                  </select>
                </div>

                {/* Year Dropdown */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-2">
                    Année
                  </label>
                  <select
                    value={formYear}
                    onChange={(e) => { setFormYear(Number(e.target.value)); setFormSuccess(''); setFormError(''); }}
                    disabled={!!editingRecord}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF] cursor-pointer disabled:bg-slate-900/60 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <option value={2026} className="bg-slate-950 font-mono">2026</option>
                    <option value={2027} className="bg-slate-950 font-mono">2027</option>
                  </select>
                </div>

                {/* Agency Selection */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-2">
                    Agence Concernée
                  </label>
                  <select
                    value={formAgencyId}
                    onChange={(e) => { setFormAgencyId(e.target.value); setFormSuccess(''); setFormError(''); }}
                    disabled={!!editingRecord}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-[#00C2FF] cursor-pointer disabled:bg-slate-900/60 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <option value="">-- Sélectionner l'agence (22 agences) --</option>
                    {agenciesList.map(a => (
                      <option key={a.id} value={a.id} className="bg-slate-950 text-white">
                        {a.name.replace('Kinshasa.', '')}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Pre-filled manager & sector */}
                <div>
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-2">
                    Responsable & Secteur (Auto-complété)
                  </label>
                  <div className="w-full bg-slate-900/50 border border-slate-800/80 rounded-xl px-4 py-3.5 text-xs font-bold text-slate-400 font-sans">
                    {selectedFormAgency ? (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-200">{selectedFormAgency.manager}</span>
                        <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                          {selectedFormAgency.sector}
                        </span>
                      </div>
                    ) : (
                      <span className="text-slate-500 font-medium">Sélectionnez d'abord une agence...</span>
                    )}
                  </div>
                </div>

                {/* Total monthly Spin & Win Sales Amount in FC */}
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-2">
                    Montant total mensuel vendu (FC)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      value={formAmount}
                      onChange={(e) => { setFormAmount(e.target.value); setFormSuccess(''); setFormError(''); }}
                      placeholder="Exemple: 12500000"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-sm font-black font-mono text-white focus:outline-none focus:border-[#00C2FF]"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black font-mono text-slate-500">
                      FC
                    </span>
                  </div>
                </div>
              </div>

              {/* Optional Observation notes */}
              <div>
                <label className="block text-[10px] font-black font-mono text-slate-400 uppercase tracking-widest mb-2">
                  Observations / Notes (Optionnel)
                </label>
                <textarea
                  value={formObservation}
                  onChange={(e) => setFormObservation(e.target.value)}
                  placeholder="Notez d'éventuelles anomalies constatées par rapport à l'activité, retards de déclaration..."
                  rows={4}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs font-bold text-white focus:outline-none"
                />
              </div>

              {/* Submit trigger */}
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-4 bg-[#00C2FF] hover:bg-cyan-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-widest transition-all duration-200 cursor-pointer flex items-center justify-center gap-2.5 shadow-lg shadow-cyan-500/10"
              >
                {isSaving ? (
                  <span>Sauvegarde en cours...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>
                      {editingRecord ? "Mettre à jour l'enregistrement" : "Enregistrer la Vente Unique"}
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- TAB 4: PERIOD MANAGEMENT & CLOSURES --- */}
      {activeTab === 'cloture' && (
        <div className="space-y-6">
          
          {/* Action Box to perform consolidation */}
          <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl p-6 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-emerald-500/5 rounded-full blur-2xl -mr-12 -mt-12 pointer-events-none"></div>
            <div className="space-y-1.5 z-10">
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-3 py-1 rounded-full uppercase tracking-wider font-mono">
                Consolidation & Lock
              </span>
              <h3 className="text-base font-black text-white font-sans mt-2">
                Clôturer & Verrouiller la Période {strategicMonthStr}
              </h3>
              <p className="text-xs text-slate-400 max-w-2xl font-medium">
                La clôture mensuelle génère l'archive définitive de la période d'analyse et bloque toute modification ultérieure par les managers opérationnels. Seuls les Super Administrateurs pourront déverrouiller la période.
              </p>
            </div>

            <button
              onClick={handleExecuteArchive}
              disabled={isArchiving || !canExecuteClosure || (currentRole !== 'Super Administrateur' && currentRole !== 'Administrateur SBMS')}
              className={`px-6 py-3.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-200 shadow-md flex items-center gap-2 shrink-0 ${isArchiving || !canExecuteClosure || (currentRole !== 'Super Administrateur' && currentRole !== 'Administrateur SBMS') ? 'bg-slate-900 border border-slate-950 text-slate-500 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer shadow-emerald-500/10'}`}
              title={currentRole !== 'Super Administrateur' && currentRole !== 'Administrateur SBMS' ? "Droits administratifs requis" : ""}
            >
              <Archive className="w-4 h-4" />
              <span>{isArchiving ? "Clôture en cours..." : "Lancer l'Archivage Définitif"}</span>
            </button>
          </div>

          {/* Feedback messages */}
          {archiveSuccess && (
            <div className="p-4 bg-emerald-950/40 border border-emerald-500/20 rounded-2xl text-emerald-400 text-xs font-bold">
              {archiveSuccess}
            </div>
          )}
          {archiveError && (
            <div className="p-4 bg-rose-950/40 border border-rose-500/20 rounded-2xl text-rose-400 text-xs font-bold">
              {archiveError}
            </div>
          )}

          {/* Table representing all 22 agencies for selected period */}
          <div className="bg-[#0f172a]/60 backdrop-blur-md border border-slate-800/80 rounded-3xl shadow-xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
              <div>
                <h4 className="text-xs font-black font-mono text-slate-400 uppercase tracking-widest">Matrice de Clôture des Agences ({strategicMonthStr})</h4>
                <p className="text-[10px] text-slate-500 mt-0.5">Vérifiez l'état de saisie et d'archivage de chaque point de vente.</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-500 font-mono block">CA Consolider</span>
                <span className="text-sm font-black text-emerald-400 font-mono">{formatFC(metrics.totalCA)}</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-900/30">
                    <th className="py-4 px-6">Agence</th>
                    <th className="py-4 px-4">Responsable</th>
                    <th className="py-4 px-4 text-center">Secteur</th>
                    <th className="py-4 px-4 text-center">Saisie Vente</th>
                    <th className="py-4 px-4 text-right">Montant (FC)</th>
                    <th className="py-4 px-6 text-center">État Période</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {activeClosurePreviewList.map((item) => (
                    <tr key={item.agency.id} className="hover:bg-slate-900/40 transition-colors text-xs font-medium text-slate-300">
                      <td className="py-3 px-6 font-bold text-white">
                        {item.agency.name.replace('Kinshasa.', '')}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{getLiveManager(item.agency.id, item.agency.name, item.agency.manager)}</td>
                      <td className="py-3 px-4 text-center font-mono text-[10px]">
                        <span className={`px-2 py-0.5 rounded font-bold border uppercase tracking-wider ${item.agency.sector === 'Patrick' ? 'bg-[#00C2FF]/5 border-[#00C2FF]/10 text-[#00C2FF]' : 'bg-purple-500/5 border-purple-500/10 text-purple-400'}`}>
                          {item.agency.sector}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {item.isSaisi ? (
                          <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black px-2.5 py-0.5 rounded-full uppercase">
                            Saisi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 font-black px-2.5 py-0.5 rounded-full uppercase">
                            En Attente
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-200">
                        {item.sale ? formatFC(item.sale.montant) : '—'}
                      </td>
                      <td className="py-3 px-6 text-center">
                        {item.isArchived ? (
                          <span className="inline-flex items-center gap-1.5 text-[10px] text-emerald-400 font-extrabold font-mono">
                            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>VERROUILLÉ</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[10px] text-yellow-500 font-extrabold font-mono">
                            <Unlock className="w-3.5 h-3.5 text-yellow-500 shrink-0" />
                            <span>OUVERT</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- OVERLAY MODALS (IFRAME-SAFE INTERACTION PORTALS) --- */}
      <AnimatePresence>
        
        {/* MODAL 1: CONSULTATION OF DETAILS */}
        {viewingRecord && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative space-y-5"
            >
              <button 
                onClick={() => setViewingRecord(null)}
                className="absolute top-4 right-4 p-1.5 bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1.5 border-b border-slate-800 pb-3">
                <span className="text-[9px] bg-cyan-500/10 text-[#00C2FF] font-black px-2.5 py-0.5 rounded uppercase font-mono tracking-wider">
                  Détail Fiche Mensuelle
                </span>
                <h3 className="text-base font-black text-white font-sans mt-1">
                  {viewingRecord.agencyName.replace('Kinshasa.', '')}
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs font-bold">
                <div className="bg-slate-950 p-3 rounded-xl space-y-0.5">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wide">Période</span>
                  <p className="text-white uppercase text-sm font-black">{viewingRecord.month}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl space-y-0.5">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wide">Montant Déclaré</span>
                  <p className="text-emerald-400 text-sm font-black font-mono">{formatFC(viewingRecord.montant)}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl space-y-0.5">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wide">Manager Principal</span>
                  <p className="text-slate-200">{getLiveManager(viewingRecord.agencyId, viewingRecord.agencyName, viewingRecord.manager)}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl space-y-0.5">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wide">Secteur</span>
                  <p className="text-[#00C2FF] uppercase font-mono">{viewingRecord.sector}</p>
                </div>
                <div className="col-span-2 bg-slate-950 p-3 rounded-xl space-y-0.5">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wide">Date Saisie</span>
                  <p className="text-slate-400 font-mono text-[11px]">
                    {new Date(viewingRecord.createdAt).toLocaleDateString('fr-FR', {
                      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 bg-slate-950/40 p-4 rounded-xl border border-slate-800/60">
                <span className="text-[9px] text-slate-500 uppercase tracking-widest font-mono font-black">Observation / Notes :</span>
                <p className="text-xs text-slate-300 leading-relaxed italic font-medium">
                  {viewingRecord.observation || "Aucune note ou observation enregistrée pour cette fiche."}
                </p>
              </div>

              <button
                onClick={() => setViewingRecord(null)}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-colors cursor-pointer"
              >
                Fermer
              </button>
            </motion.div>
          </div>
        )}

        {/* MODAL 2: SECURE DELETE CONFIRMATION */}
        {recordToDelete && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-rose-950 rounded-3xl w-full max-w-md p-6 shadow-2xl relative space-y-5"
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 bg-rose-500/10 rounded-full border border-rose-500/20 text-rose-500">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-black text-white font-sans">
                    Confirmer la Suppression
                  </h3>
                  <p className="text-xs text-slate-400 max-w-xs leading-relaxed font-medium">
                    Êtes-vous absolument sûr de vouloir supprimer l'enregistrement mensuel de Spin & Win pour l'agence:
                  </p>
                  <p className="text-xs font-black text-rose-400 mt-2">
                    {recordToDelete.agencyName.replace('Kinshasa.', '')} ({recordToDelete.month})
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 font-extrabold uppercase mt-1">
                    Montant: {formatFC(recordToDelete.montant)}
                  </p>
                </div>
              </div>

              {isLocked(recordToDelete) && (
                <div className="p-3.5 bg-rose-950/40 border border-rose-500/20 rounded-xl text-rose-400 text-[11px] font-bold text-center leading-relaxed">
                  ⚠️ Période Clôturée. Cette action écrira un journal d'audit stratégique pour violation de verrou administratif.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => setRecordToDelete(null)}
                  disabled={isDeleting}
                  className="py-3 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="py-3 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-colors cursor-pointer flex items-center justify-center gap-1 disabled:opacity-50"
                >
                  {isDeleting ? "Suppression..." : "Confirmer"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
