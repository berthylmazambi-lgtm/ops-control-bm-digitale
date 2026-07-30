import React, { useState, useMemo } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { 
  Trophy, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Calendar, 
  Search, 
  Sliders, 
  ArrowUp, 
  ArrowDown, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle,
  Clock,
  User,
  Zap,
  Building2,
  CalendarDays
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PilotageDailyDebt, PilotageStartDebt, CommissionairePresenceRecord, Agency } from '../types';

interface SectorComparisonProps {
  type: 'dettes' | 'presences';
  defaultDate?: string;
  defaultSector?: 'Patrick' | 'Herman';
}

interface UnifiedRankingItem {
  agencyId: string;
  agencyName: string;
  manager: string;
  rank: number;
  prevRank: number;
  rankChange: number;
  performanceGap: number;
  currentVal?: number;
  absences?: number;
  presents?: number;
  prevVal?: number;
  rawDiff: number;
  percentDiff?: number;
  trend: 'up' | 'down' | 'stable';
  performanceMention?: 'Excellent' | 'Modéré' | 'Critique';
}

export const SectorComparisonModule: React.FC<SectorComparisonProps> = ({ 
  type, 
  defaultDate = '2026-07-17',
  defaultSector = 'Patrick'
}) => {
  const { state } = useBusinessState();
  const agencies = useMemo(() => state.agencies || [], [state.agencies]);
  const dailyDebts = useMemo(() => state.pilotageDailyDebts || [], [state.pilotageDailyDebts]);
  const startDebts = useMemo(() => state.pilotageStartDebts || [], [state.pilotageStartDebts]);
  const presences = useMemo(() => state.presences || [], [state.presences]);

  // Selections
  const [selectedDate, setSelectedDate] = useState<string>(defaultDate);
  const [selectedSector, setSelectedSector] = useState<'Patrick' | 'Herman'>(defaultSector);
  const [selectedPeriod, setSelectedPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sector Manager Name
  const sectorManagerName = selectedSector === 'Patrick' ? 'Patrick MUBIAYI' : 'Herman NKELA';

  // Sector Filtered Agencies
  const sectorAgencies = useMemo(() => {
    return agencies.filter(a => a.sector === selectedSector);
  }, [agencies, selectedSector]);

  // Date Helpers
  const getDaysArray = (endDateStr: string, numDays: number) => {
    const dates: string[] = [];
    const d = new Date(endDateStr);
    for (let i = 0; i < numDays; i++) {
      dates.push(d.toISOString().split('T')[0]);
      d.setDate(d.getDate() - 1);
    }
    return dates;
  };

  const getPreviousPeriodDates = (endDateStr: string, numDays: number) => {
    const d = new Date(endDateStr);
    d.setDate(d.getDate() - numDays);
    const dates: string[] = [];
    for (let i = 0; i < numDays; i++) {
      dates.push(d.toISOString().split('T')[0]);
      d.setDate(d.getDate() - 1);
    }
    return dates;
  };

  // ----------------------------------------------------
  // COMPUTATIONS: DEBTS COMPARATIVE CLASSMENTS
  // ----------------------------------------------------
  const debtComparison = useMemo(() => {
    if (type !== 'dettes') return null;

    const prevDateStr = (() => {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - 1);
      return d.toISOString().split('T')[0];
    })();

    const prevPrevDateStr = (() => {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - 2);
      return d.toISOString().split('T')[0];
    })();

    const currentWeekDates = getDaysArray(selectedDate, 7);
    const prevWeekDates = getPreviousPeriodDates(selectedDate, 7);

    const monthStr = "Juillet 2026";

    // 1. Compute for each agency
    const computeAgencyData = (targetAgencies: Agency[], datesList: string[], prevDatesList: string[], isMonthly = false) => {
      return targetAgencies.map(agency => {
        // Starting Debt Reference
        const startRecord = startDebts.find(d => d.agencyId === agency.id && d.month === monthStr);
        const startAmount = startRecord ? startRecord.amount : 1500000;

        let currentVal = 0;
        let prevVal = 0;

        if (isMonthly) {
          // Monthly: latest recorded debt in selectedMonth vs starting debt
          const monthEntries = dailyDebts.filter(d => d.agencyId === agency.id && d.month === monthStr);
          const latestEntry = monthEntries.length > 0 
            ? [...monthEntries].sort((a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime())[0]
            : null;
          
          currentVal = latestEntry ? latestEntry.amount : startAmount;
          prevVal = startAmount; // Compare with start of month
        } else if (selectedPeriod === 'weekly') {
          // Weekly: Average of 7 days vs Average of previous 7 days
          const currentEntries = dailyDebts.filter(d => d.agencyId === agency.id && datesList.includes(d.date));
          const prevEntries = dailyDebts.filter(d => d.agencyId === agency.id && prevDatesList.includes(d.date));

          currentVal = currentEntries.length > 0
            ? currentEntries.reduce((sum, d) => sum + d.amount, 0) / currentEntries.length
            : startAmount;

          prevVal = prevEntries.length > 0
            ? prevEntries.reduce((sum, d) => sum + d.amount, 0) / prevEntries.length
            : startAmount;
        } else {
          // Daily: selectedDate vs prevDate
          const currentEntry = dailyDebts.filter(d => d.agencyId === agency.id && d.date === selectedDate)
            .sort((a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime())[0];
          
          const prevEntry = dailyDebts.filter(d => d.agencyId === agency.id && d.date === prevDateStr)
            .sort((a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime())[0];

          currentVal = currentEntry ? currentEntry.amount : startAmount;
          prevVal = prevEntry ? prevEntry.amount : startAmount;
        }

        const rawDiff = currentVal - prevVal;
        const percentDiff = prevVal > 0 ? (rawDiff / prevVal) * 100 : 0;

        let trend: 'up' | 'down' | 'stable' = 'stable';
        if (rawDiff > 0) trend = 'up'; // Degradation for debt
        else if (rawDiff < 0) trend = 'down'; // Improvement for debt

        return {
          agencyId: agency.id,
          agencyName: agency.name,
          manager: agency.manager,
          currentVal,
          prevVal,
          rawDiff,
          percentDiff,
          trend
        };
      });
    };

    // Calculate current rankings
    const isMonthlyMode = selectedPeriod === 'monthly';
    const activeDates = selectedPeriod === 'weekly' ? currentWeekDates : [selectedDate];
    const prevDates = selectedPeriod === 'weekly' ? prevWeekDates : [prevDateStr];

    const currentRaw = computeAgencyData(sectorAgencies, activeDates, prevDates, isMonthlyMode);
    
    // Sort HIGHEST debt to LOWEST debt automatically
    const sortedCurrent = [...currentRaw].sort((a, b) => b.currentVal - a.currentVal);

    // Calculate previous rankings for Rank Evolution calculation
    let sortedPrevious: typeof sortedCurrent = [];
    if (selectedPeriod === 'daily') {
      const prevRaw = computeAgencyData(sectorAgencies, [prevDateStr], [prevPrevDateStr], false);
      sortedPrevious = [...prevRaw].sort((a, b) => b.currentVal - a.currentVal);
    } else if (selectedPeriod === 'weekly') {
      const prevRaw = computeAgencyData(sectorAgencies, prevWeekDates, getPreviousPeriodDates(prevDateStr, 7), false);
      sortedPrevious = [...prevRaw].sort((a, b) => b.currentVal - a.currentVal);
    } else {
      // Monthly previous: start amount sorted
      const prevRaw = sectorAgencies.map(agency => {
        const startRecord = startDebts.find(d => d.agencyId === agency.id && d.month === monthStr);
        const startAmount = startRecord ? startRecord.amount : 1500000;
        return {
          agencyId: agency.id,
          agencyName: agency.name,
          manager: agency.manager,
          currentVal: startAmount,
          prevVal: startAmount,
          rawDiff: 0,
          percentDiff: 0,
          trend: 'stable' as const
        };
      });
      sortedPrevious = [...prevRaw].sort((a, b) => b.currentVal - a.currentVal);
    }

    const finalRankings = sortedCurrent.map((item, index) => {
      const currentRank = index + 1;
      const prevRankIndex = sortedPrevious.findIndex(p => p.agencyId === item.agencyId);
      const prevRank = prevRankIndex !== -1 ? prevRankIndex + 1 : currentRank;
      const rankChange = prevRank - currentRank; // positive is improvement/climbing, negative is falling

      // Performance gap from the top performer (Rank 1 has gap of 0, others show how much more/less they have)
      const topDebt = sortedCurrent[0]?.currentVal || 0;
      const performanceGap = item.currentVal - topDebt;

      return {
        ...item,
        rank: currentRank,
        prevRank,
        rankChange,
        performanceGap
      };
    });

    return finalRankings;
  }, [type, selectedSector, selectedPeriod, selectedDate, sectorAgencies, dailyDebts, startDebts]);

  // ----------------------------------------------------
  // COMPUTATIONS: PRESENCES COMPARATIVE CLASSMENTS
  // ----------------------------------------------------
  const presenceComparison = useMemo(() => {
    if (type !== 'presences') return null;

    const prevDateStr = (() => {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - 1);
      return d.toISOString().split('T')[0];
    })();

    const prevPrevDateStr = (() => {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() - 2);
      return d.toISOString().split('T')[0];
    })();

    const currentWeekDates = getDaysArray(selectedDate, 7);
    const prevWeekDates = getPreviousPeriodDates(selectedDate, 7);

    const monthStr = "Juillet 2026";

    const computeAgencyPresence = (targetAgencies: Agency[], datesList: string[], prevDatesList: string[], isMonthly = false) => {
      return targetAgencies.map(agency => {
        let totalAbsences = 0;
        let totalPresents = 0;
        let daysCount = 0;

        let prevAbsences = 0;

        if (isMonthly) {
          // Monthly sum of absences in Selected Month
          const monthRecords = presences.filter(p => p.agencyId === agency.id && p.date.startsWith('2026-07'));
          totalAbsences = monthRecords.reduce((sum, r) => sum + (r.absentCount || 0), 0);
          totalPresents = monthRecords.reduce((sum, r) => sum + (r.presentCount || 0), 0);
          daysCount = monthRecords.length;

          // For comparison, get previous month starting or let's assume average or half of entries
          prevAbsences = Math.round(totalAbsences * 0.9); // mock prior month variation for layout
        } else if (selectedPeriod === 'weekly') {
          // Weekly: Sum of absences in last 7 days
          const currentRecords = presences.filter(p => p.agencyId === agency.id && datesList.includes(p.date));
          totalAbsences = currentRecords.reduce((sum, r) => sum + (r.absentCount || 0), 0);
          totalPresents = currentRecords.reduce((sum, r) => sum + (r.presentCount || 0), 0);
          daysCount = currentRecords.length;

          const prevRecords = presences.filter(p => p.agencyId === agency.id && prevDatesList.includes(p.date));
          prevAbsences = prevRecords.reduce((sum, r) => sum + (r.absentCount || 0), 0);
        } else {
          // Daily: selectedDate
          const currentRecord = presences.find(p => p.agencyId === agency.id && p.date === selectedDate);
          totalAbsences = currentRecord ? (currentRecord.absentCount || 0) : 0;
          totalPresents = currentRecord ? (currentRecord.presentCount || 0) : 0;
          daysCount = currentRecord ? 1 : 0;

          const prevRecord = presences.find(p => p.agencyId === agency.id && p.date === prevDateStr);
          prevAbsences = prevRecord ? (prevRecord.absentCount || 0) : 0;
        }

        const rawDiff = totalAbsences - prevAbsences;
        let trend: 'up' | 'down' | 'stable' = 'stable';
        if (rawDiff > 0) trend = 'up'; // more absences = degradation
        else if (rawDiff < 0) trend = 'down'; // fewer absences = improvement

        // Performance mention
        let performanceMention: 'Excellent' | 'Modéré' | 'Critique' = 'Excellent';
        if (totalAbsences > 18) {
          performanceMention = 'Critique';
        } else if (totalAbsences >= 8) {
          performanceMention = 'Modéré';
        }

        return {
          agencyId: agency.id,
          agencyName: agency.name,
          manager: agency.manager,
          absences: totalAbsences,
          presents: totalPresents,
          prevAbsences,
          rawDiff,
          trend,
          performanceMention,
          daysCount
        };
      });
    };

    const isMonthlyMode = selectedPeriod === 'monthly';
    const activeDates = selectedPeriod === 'weekly' ? currentWeekDates : [selectedDate];
    const prevDates = selectedPeriod === 'weekly' ? prevWeekDates : [prevDateStr];

    const currentRaw = computeAgencyPresence(sectorAgencies, activeDates, prevDates, isMonthlyMode);
    
    // Sort FEWER absences to MORE absences automatically (LESS absences = better performance)
    const sortedCurrent = [...currentRaw].sort((a, b) => a.absences - b.absences);

    // Calculate previous rankings
    let sortedPrevious: typeof sortedCurrent = [];
    if (selectedPeriod === 'daily') {
      const prevRaw = computeAgencyPresence(sectorAgencies, [prevDateStr], [prevPrevDateStr], false);
      sortedPrevious = [...prevRaw].sort((a, b) => a.absences - b.absences);
    } else if (selectedPeriod === 'weekly') {
      const prevRaw = computeAgencyPresence(sectorAgencies, prevWeekDates, getPreviousPeriodDates(prevDateStr, 7), false);
      sortedPrevious = [...prevRaw].sort((a, b) => a.absences - b.absences);
    } else {
      // Monthly previous
      const prevRaw = computeAgencyPresence(sectorAgencies, getPreviousPeriodDates(selectedDate, 30), [], false);
      sortedPrevious = [...prevRaw].sort((a, b) => a.absences - b.absences);
    }

    const finalRankings = sortedCurrent.map((item, index) => {
      const currentRank = index + 1;
      const prevRankIndex = sortedPrevious.findIndex(p => p.agencyId === item.agencyId);
      const prevRank = prevRankIndex !== -1 ? prevRankIndex + 1 : currentRank;
      const rankChange = prevRank - currentRank; // positive is climbing, negative is falling

      // Gap from top performer (Rank 1 has lowest absences, gap is how many more absences others have)
      const topAbsences = sortedCurrent[0]?.absences || 0;
      const performanceGap = item.absences - topAbsences;

      return {
        ...item,
        rank: currentRank,
        prevRank,
        rankChange,
        performanceGap
      };
    });

    return finalRankings;
  }, [type, selectedSector, selectedPeriod, selectedDate, sectorAgencies, presences]);

  // Unified list of computed items
  const rankings = useMemo<UnifiedRankingItem[]>(() => {
    return (type === 'dettes' ? debtComparison : presenceComparison) as any[] as UnifiedRankingItem[];
  }, [type, debtComparison, presenceComparison]);

  // Filter rankings by search query
  const filteredRankings = useMemo(() => {
    if (!rankings) return [];
    if (searchQuery.trim() === '') return rankings;
    const q = searchQuery.toLowerCase();
    return rankings.filter(r => 
      r.agencyName.toLowerCase().includes(q) ||
      r.manager.toLowerCase().includes(q)
    );
  }, [rankings, searchQuery]);

  // Highlighting performers
  const topPerformers = useMemo(() => {
    if (!rankings || rankings.length === 0) return null;
    return {
      first: rankings[0],
      second: rankings[1],
      third: rankings[2],
      worst: rankings[rankings.length - 1]
    };
  }, [rankings]);

  // Automatic interpretations text
  const autoInterpretations = useMemo(() => {
    if (!rankings || rankings.length === 0) return [];
    const texts: string[] = [];

    if (type === 'dettes') {
      const worstObj = rankings[0]; // Highest debt
      const bestObj = rankings[rankings.length - 1]; // Lowest debt

      texts.push(`L'agence ${worstObj.agencyName} présente actuellement le niveau de dette le plus élevé du secteur (${formatFC(worstObj.currentVal ?? 0)}).`);
      
      // Find agency with best improvements (biggest drop in debt / most negative rawDiff)
      const sortedByImprovement = [...rankings].sort((a, b) => a.rawDiff - b.rawDiff);
      const biggestImprover = sortedByImprovement[0];
      if (biggestImprover && biggestImprover.rawDiff < 0) {
        texts.push(`L'agence ${biggestImprover.agencyName} affiche la meilleure amélioration de la période avec une baisse de ${formatFC(Math.abs(biggestImprover.rawDiff))} (${(biggestImprover.percentDiff ?? 0).toFixed(1)}%).`);
      }

      // Find agency with worst degradation (biggest increase in debt)
      const biggestDegrader = sortedByImprovement[sortedByImprovement.length - 1];
      if (biggestDegrader && biggestDegrader.rawDiff > 0) {
        texts.push(`L'agence ${biggestDegrader.agencyName} connaît une dégradation de +${formatFC(biggestDegrader.rawDiff)} nécessitant une attention managériale particulière.`);
      }
    } else {
      // Presences (absences based)
      const bestObj = rankings[0]; // Lowest absences
      const worstObj = rankings[rankings.length - 1]; // Highest absences

      texts.push(`L'agence ${bestObj.agencyName} se distingue par l'assiduité la plus élevée avec seulement ${bestObj.absences ?? 0} absences déclarées.`);
      
      if ((worstObj.absences ?? 0) > 18) {
        texts.push(`L'agence ${worstObj.agencyName} enregistre un taux d'absentéisme critique (${worstObj.absences ?? 0} absences). Une intervention terrain est recommandée.`);
      } else {
        texts.push(`L'agence ${worstObj.agencyName} présente le niveau d'absences le plus élevé du secteur (${worstObj.absences ?? 0} absences).`);
      }

      // Find agency with biggest improvement in attendance (biggest rawDiff drop in absences)
      const sortedByAttendanceImp = [...rankings].sort((a, b) => a.rawDiff - b.rawDiff);
      const biggestAttendanceImprover = sortedByAttendanceImp[0];
      if (biggestAttendanceImprover && biggestAttendanceImprover.rawDiff < 0) {
        texts.push(`L'agence ${biggestAttendanceImprover.agencyName} enregistre la plus forte progression d'assiduité avec ${Math.abs(biggestAttendanceImprover.rawDiff)} absences en moins.`);
      }
    }

    return texts;
  }, [type, rankings]);

  return (
    <div className="space-y-6" id={`sector-comparison-${type}`}>
      {/* 1. Header Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-100 rounded-3xl p-5 shadow-xs">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase font-mono bg-indigo-50 text-indigo-700">
            <Zap className="w-3 h-3" /> Pilotage Opérationnel {type === 'dettes' ? 'Dettes' : 'Présences'}
          </span>
          <h2 className="font-sans font-black text-xl text-slate-900 tracking-tight">
            Analyses Comparatives par Secteur
          </h2>
          <p className="text-xs text-slate-400">
            Palmarès et rapports d'évaluation sectoriels (Patrick MUBIAYI vs Herman NKELA).
          </p>
        </div>

        {/* Filters Panel */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Sector Selector Tabs */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              onClick={() => setSelectedSector('Patrick')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedSector === 'Patrick'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:bg-white/50'
              }`}
            >
              <User className="w-3.5 h-3.5" /> Secteur Patrick M.
            </button>
            <button
              onClick={() => setSelectedSector('Herman')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedSector === 'Herman'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:bg-white/50'
              }`}
            >
              <User className="w-3.5 h-3.5" /> Secteur Herman N.
            </button>
          </div>

          {/* Date Selector */}
          <div className="relative">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          </div>
        </div>
      </div>

      {/* 2. Period Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
        <button
          onClick={() => setSelectedPeriod('daily')}
          className={`px-4 py-2.5 text-xs font-black tracking-wider uppercase border-b-2 transition-all ${
            selectedPeriod === 'daily'
              ? 'border-indigo-600 text-indigo-600 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-950 hover:border-slate-300'
          }`}
        >
          <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Classement Quotidien</span>
        </button>
        <button
          onClick={() => setSelectedPeriod('weekly')}
          className={`px-4 py-2.5 text-xs font-black tracking-wider uppercase border-b-2 transition-all ${
            selectedPeriod === 'weekly'
              ? 'border-indigo-600 text-indigo-600 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-950 hover:border-slate-300'
          }`}
        >
          <span className="flex items-center gap-1.5"><CalendarDays className="w-3.5 h-3.5" /> Classement Hebdomadaire</span>
        </button>
        <button
          onClick={() => setSelectedPeriod('monthly')}
          className={`px-4 py-2.5 text-xs font-black tracking-wider uppercase border-b-2 transition-all ${
            selectedPeriod === 'monthly'
              ? 'border-indigo-600 text-indigo-600 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-950 hover:border-slate-300'
          }`}
        >
          <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Classement Mensuel</span>
        </button>
      </div>

      {/* 3. Automatic Highlights & Podiums */}
      {topPerformers && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Gold */}
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-3xl p-5 relative overflow-hidden shadow-xs">
            <div className="absolute right-3 top-3 w-12 h-12 bg-amber-100/50 rounded-full flex items-center justify-center text-xl font-black text-amber-600">🥇</div>
            <p className="text-[10px] font-bold text-amber-700 tracking-wider uppercase font-mono mb-1">1er de la Période</p>
            <h4 className="font-bold text-sm text-slate-900 truncate">{topPerformers.first?.agencyName}</h4>
            <p className="text-xs text-slate-500 mt-1">{topPerformers.first?.manager}</p>
            <div className="mt-3 text-xs font-bold text-amber-800">
              {type === 'dettes' 
                ? `${formatFC(topPerformers.first?.currentVal ?? 0)}` 
                : `${topPerformers.first?.absences ?? 0} absences`
              }
            </div>
            <p className="text-[10px] text-amber-600 mt-1">Niveau le plus performant</p>
          </div>

          {/* Silver */}
          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 relative overflow-hidden shadow-xs">
            <div className="absolute right-3 top-3 w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-xl font-black text-slate-500">🥈</div>
            <p className="text-[10px] font-bold text-slate-600 tracking-wider uppercase font-mono mb-1">2ème de la Période</p>
            <h4 className="font-bold text-sm text-slate-900 truncate">{topPerformers.second?.agencyName}</h4>
            <p className="text-xs text-slate-500 mt-1">{topPerformers.second?.manager}</p>
            <div className="mt-3 text-xs font-bold text-slate-800">
              {type === 'dettes' 
                ? `${formatFC(topPerformers.second?.currentVal ?? 0)}` 
                : `${topPerformers.second?.absences ?? 0} absences`
              }
            </div>
          </div>

          {/* Bronze */}
          <div className="bg-orange-50/30 border border-orange-100 rounded-3xl p-5 relative overflow-hidden shadow-xs">
            <div className="absolute right-3 top-3 w-12 h-12 bg-orange-100/50 rounded-full flex items-center justify-center text-xl font-black text-orange-600">🥉</div>
            <p className="text-[10px] font-bold text-orange-700 tracking-wider uppercase font-mono mb-1">3ème de la Période</p>
            <h4 className="font-bold text-sm text-slate-900 truncate">{topPerformers.third?.agencyName}</h4>
            <p className="text-xs text-slate-500 mt-1">{topPerformers.third?.manager}</p>
            <div className="mt-3 text-xs font-bold text-orange-800">
              {type === 'dettes' 
                ? `${formatFC(topPerformers.third?.currentVal ?? 0)}` 
                : `${topPerformers.third?.absences ?? 0} absences`
              }
            </div>
          </div>

          {/* Last */}
          <div className="bg-rose-50/50 border border-rose-100 rounded-3xl p-5 relative overflow-hidden shadow-xs">
            <div className="absolute right-3 top-3 w-12 h-12 bg-rose-100/30 rounded-full flex items-center justify-center text-xl font-black text-rose-600">⚠️</div>
            <p className="text-[10px] font-bold text-rose-700 tracking-wider uppercase font-mono mb-1">Dernier du Secteur</p>
            <h4 className="font-bold text-sm text-slate-900 truncate">{topPerformers.worst?.agencyName}</h4>
            <p className="text-xs text-slate-500 mt-1">{topPerformers.worst?.manager}</p>
            <div className="mt-3 text-xs font-bold text-rose-800">
              {type === 'dettes' 
                ? `${formatFC(topPerformers.worst?.currentVal ?? 0)}` 
                : `${topPerformers.worst?.absences ?? 0} absences`
              }
            </div>
            <p className="text-[10px] text-rose-600 mt-1">Indice le moins favorable</p>
          </div>
        </div>
      )}

      {/* 4. Interpretations Section */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-5 h-5 text-indigo-400" />
          <h3 className="font-sans font-bold text-sm">Synthèse et Analyses Automatiques du Secteur</h3>
        </div>
        <div className="space-y-2.5">
          {autoInterpretations.map((text, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-indigo-100/90 leading-relaxed">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
              <span>{text}</span>
            </div>
          ))}
          {autoInterpretations.length === 0 && (
            <p className="text-xs text-slate-300">Aucune anomalie significative détectée sur cette période.</p>
          )}
        </div>
      </div>

      {/* 5. Main Rankings Table */}
      <div className="bg-white border border-slate-100 rounded-3xl shadow-xs overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
          <h3 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-slate-400" /> 
            {type === 'dettes' ? 'Dettes Opérationnelles' : 'Présences sur le Terrain'} : Secteur {sectorManagerName}
          </h3>
          <div className="relative w-full md:w-64">
            <input
              type="text"
              placeholder="Rechercher une agence..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700"
            />
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          </div>
        </div>

        {/* Table Element */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/30">
                <th className="py-3 px-4 text-center w-12">Rang</th>
                <th className="py-3 px-4">Agence</th>
                <th className="py-3 px-4">Gérant</th>
                <th className="py-3 px-4 text-right">
                  {type === 'dettes' ? 'Dette Actuelle' : 'Absences Cumulées'}
                </th>
                <th className="py-3 px-4 text-right">Performance / Écart</th>
                <th className="py-3 px-4 text-center">Évolution Rang</th>
                <th className="py-3 px-4 text-center">Tendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {filteredRankings.map((item, index) => {
                const isTop3 = item.rank <= 3;
                
                return (
                  <tr 
                    key={item.agencyId} 
                    className={`hover:bg-slate-50/50 transition-all ${
                      isTop3 ? 'bg-indigo-50/10' : ''
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-[11px] font-black ${
                        item.rank === 1 ? 'bg-amber-100 text-amber-700' :
                        item.rank === 2 ? 'bg-slate-100 text-slate-600' :
                        item.rank === 3 ? 'bg-orange-100 text-orange-700' :
                        'bg-slate-50 text-slate-500 border border-slate-200/50'
                      }`}>
                        {item.rank}
                      </span>
                    </td>

                    {/* Agency */}
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {item.agencyName}
                    </td>

                    {/* Manager */}
                    <td className="py-3 px-4 text-slate-500 font-medium">
                      {item.manager}
                    </td>

                    {/* Current Value */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {type === 'dettes' 
                        ? formatFC(item.currentVal ?? 0) 
                        : `${item.absences ?? 0} absences`
                      }
                    </td>

                    {/* Performance Gap / Mention */}
                    <td className="py-3 px-4 text-right">
                      {type === 'dettes' ? (
                        <span className="text-[11px] font-medium text-slate-400">
                          {item.performanceGap === 0 
                            ? 'Top Secteur' 
                            : `+${formatFC(item.performanceGap)}`
                          }
                        </span>
                      ) : (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          (item as any).performanceMention === 'Excellent' ? 'bg-emerald-50 text-emerald-700' :
                          (item as any).performanceMention === 'Modéré' ? 'bg-amber-50 text-amber-700' :
                          'bg-rose-50 text-rose-700'
                        }`}>
                          {(item as any).performanceMention}
                        </span>
                      )}
                    </td>

                    {/* Rank Change */}
                    <td className="py-3 px-4 text-center">
                      {item.rankChange > 0 ? (
                        <span className="inline-flex items-center gap-0.5 text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                          <ArrowUp className="w-3 h-3" /> +{item.rankChange}
                        </span>
                      ) : item.rankChange < 0 ? (
                        <span className="inline-flex items-center gap-0.5 text-xs font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                          <ArrowDown className="w-3 h-3" /> {item.rankChange}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md">
                          <Minus className="w-3 h-3" /> Stable
                        </span>
                      )}
                    </td>

                    {/* Trend */}
                    <td className="py-3 px-4 text-center">
                      {item.trend === 'down' ? (
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase ${
                          type === 'dettes' ? 'text-emerald-600' : 'text-emerald-600'
                        }`}>
                          <TrendingDown className="w-4 h-4 shrink-0" /> {type === 'dettes' ? 'Amélioration' : 'Amélioration'}
                        </span>
                      ) : item.trend === 'up' ? (
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase ${
                          type === 'dettes' ? 'text-rose-600' : 'text-rose-600'
                        }`}>
                          <TrendingUp className="w-4 h-4 shrink-0" /> {type === 'dettes' ? 'Dégradation' : 'Dégradation'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                          <Minus className="w-4 h-4 shrink-0" /> Stable
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredRankings.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-medium">
                    Aucune succursale trouvée pour cette recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
