import React, { useState, useMemo, useEffect } from 'react';
import { useBusinessState } from './StateContext';
import { DailyLogisticReport, Agency } from '../types';
import { 
  Package, 
  ClipboardList, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  Download, 
  Printer, 
  Search, 
  Calendar, 
  History, 
  User, 
  PlusCircle, 
  Layers,
  ArrowUpDown,
  Building2,
  AlertCircle,
  FileSpreadsheet,
  Clock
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
  LineChart,
  Line
} from 'recharts';

export const LogistiqueModule: React.FC = () => {
  const { state, addDailyLogisticReport, currentRole, getFilteredAgencies, getFilteredItems, isReadOnly: globalReadOnly } = useBusinessState();
  const isReadOnly = globalReadOnly || ['Comptable', 'Auditeur'].includes(currentRole);

  const filteredAgencies = useMemo(() => getFilteredAgencies(), [state.agencies, getFilteredAgencies]);

  // Active sub-tab: 'dashboard' (tableau de bord), 'saisie' (saisie quotidienne), 'stocks' (état des stocks), 'historique' (historique des saisies)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'saisie' | 'stocks' | 'historique'>('dashboard');

  // Core Filtering States
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0]; // Format YYYY-MM-DD
  });
  const [selectedSector, setSelectedSector] = useState<'all' | 'Patrick' | 'Herman'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [historyDateFilter, setHistoryDateFilter] = useState<string>('');

  // Daily Form States
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formA4Cartons, setFormA4Cartons] = useState<string>('0');
  const [formA4Rames, setFormA4Rames] = useState<string>('0');
  const [formRaPieces, setFormRaPieces] = useState<string>('0');
  const [formRcPieces, setFormRcPieces] = useState<string>('0');
  const [formObservation, setFormObservation] = useState<string>('RAS');
  const [formSuccess, setFormSuccess] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Sorting
  const [sortField, setSortField] = useState<'name' | 'a4' | 'ra' | 'rc'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // 1. Gather all agencies from central State
  const agenciesList = useMemo(() => filteredAgencies || [], [filteredAgencies]);

  // 2. Map of all reports
  const allReports = useMemo(() => getFilteredItems(state.dailyLogisticReports || []), [state.dailyLogisticReports, getFilteredItems]);

  // 3. Compute current stock status (latest known report per agency)
  const latestStocks = useMemo(() => {
    const stockMap: Record<string, DailyLogisticReport> = {};
    // Sort chronological first so latest overwrites older
    const sortedReports = [...allReports].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    
    sortedReports.forEach(report => {
      stockMap[report.agencyId] = report;
    });

    return stockMap;
  }, [allReports]);

  // 4. Compute status of each agency for the selected date
  const selectedDateReports = useMemo(() => {
    return allReports.filter(r => r.date === selectedDate);
  }, [allReports, selectedDate]);

  const selectedDateReportsMap = useMemo(() => {
    const map: Record<string, DailyLogisticReport> = {};
    selectedDateReports.forEach(r => {
      map[r.agencyId] = r;
    });
    return map;
  }, [selectedDateReports]);

  // Current Time Clock for real-time missing report status
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatDateFr = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
  };

  const formatFullDateFr = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      const dateObj = new Date(year, month, day);
      const formatted = dateObj.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      return formatted.replace(/(^\w|\s\w)/g, m => m.toUpperCase());
    } catch (e) {
      return dateStr;
    }
  };

  // Computed Missing Daily Logistics Reports per Sector for selectedDate
  const missingLogisticsStats = useMemo(() => {
    const hermanAgencies = agenciesList.filter(a => a.sector === 'Herman');
    const patrickAgencies = agenciesList.filter(a => a.sector === 'Patrick');

    const hermanReceived = hermanAgencies.filter(a => selectedDateReportsMap[a.id]);
    const hermanMissing = hermanAgencies.filter(a => !selectedDateReportsMap[a.id]);
    const hermanRate = hermanAgencies.length > 0 ? Math.round((hermanReceived.length / hermanAgencies.length) * 100) : 100;

    const patrickReceived = patrickAgencies.filter(a => selectedDateReportsMap[a.id]);
    const patrickMissing = patrickAgencies.filter(a => !selectedDateReportsMap[a.id]);
    const patrickRate = patrickAgencies.length > 0 ? Math.round((patrickReceived.length / patrickAgencies.length) * 100) : 100;

    const totalAgencies = agenciesList.length;
    const totalReceived = hermanReceived.length + patrickReceived.length;
    const allComplete = totalAgencies > 0 && hermanMissing.length === 0 && patrickMissing.length === 0;

    return {
      hermanAgencies,
      hermanReceived,
      hermanMissing,
      hermanRate,
      patrickAgencies,
      patrickReceived,
      patrickMissing,
      patrickRate,
      totalAgencies,
      totalReceived,
      allComplete
    };
  }, [agenciesList, selectedDateReportsMap]);

  // 5. Categorize agencies based on their stock levels (Latest known stock)
  const stockCategorizedAgencies = useMemo(() => {
    return agenciesList.map(agency => {
      const latestReport = latestStocks[agency.id];
      
      let status: 'rupture' | 'critique' | 'normal' = 'normal';
      let reason: string[] = [];

      if (!latestReport) {
        return {
          agency,
          latestReport: null,
          status: 'rupture' as const,
          reason: ['Aucune donnée enregistrée (Rupture par défaut)']
        };
      }

      const totalA4Rames = latestReport.a4Cartons * 5 + latestReport.a4Rames;
      const ra = latestReport.raPieces;
      const rc = latestReport.rcPieces;

      // Check Ruptures (0 stock)
      if (totalA4Rames === 0 || ra === 0 || rc === 0) {
        status = 'rupture';
        if (totalA4Rames === 0) reason.push('Papier A4 épuisé (0 rames)');
        if (ra === 0) reason.push('Rouleaux Agence épuisés (0 pcs)');
        if (rc === 0) reason.push('Rouleaux Commissionnaires épuisés (0 pcs)');
      } 
      // Check Critical stock
      else if (totalA4Rames <= 5 || ra < 5 || rc < 10) {
        status = 'critique';
        if (totalA4Rames <= 5) reason.push(`A4 Critique: ${latestReport.a4Cartons}C + ${latestReport.a4Rames}R (≤ 1 carton)`);
        if (ra < 5) reason.push(`RA Critique: ${ra} pcs (< 5)`);
        if (rc < 10) reason.push(`RC Critique: ${rc} pcs (< 10)`);
      }

      return {
        agency,
        latestReport,
        status,
        reason: reason.length > 0 ? reason : ['Niveaux de stock satisfaisants']
      };
    });
  }, [agenciesList, latestStocks]);

  // 6. Analytics Indicators
  const indicators = useMemo(() => {
    const totalAgenciesCount = agenciesList.length;
    const declaredTodayCount = agenciesList.filter(a => !!selectedDateReportsMap[a.id]).length;
    const missingTodayCount = totalAgenciesCount - declaredTodayCount;

    const currentRuptures = stockCategorizedAgencies.filter(item => item.status === 'rupture').length;
    const currentCriticals = stockCategorizedAgencies.filter(item => item.status === 'critique').length;

    return {
      totalAgenciesCount,
      declaredTodayCount,
      missingTodayCount,
      currentRuptures,
      currentCriticals
    };
  }, [agenciesList, selectedDateReportsMap, stockCategorizedAgencies]);

  // 7. Filtered historical logs
  const filteredHistory = useMemo(() => {
    let list = [...allReports];

    if (selectedSector !== 'all') {
      list = list.filter(r => r.sector === selectedSector);
    }

    if (historyDateFilter) {
      list = list.filter(r => r.date === historyDateFilter);
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      list = list.filter(r => {
        const fullDate = formatFullDateFr(r.date).toLowerCase();
        return (
          r.agencyName.toLowerCase().includes(q) ||
          r.manager.toLowerCase().includes(q) ||
          r.observation.toLowerCase().includes(q) ||
          r.date.includes(q) ||
          fullDate.includes(q)
        );
      });
    }

    return list.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [allReports, selectedSector, historyDateFilter, searchQuery]);

  // 7b. Grouped historical logs by date
  const groupedHistoryByDate = useMemo(() => {
    const map = new Map<string, DailyLogisticReport[]>();

    filteredHistory.forEach(report => {
      const d = report.date;
      if (!map.has(d)) {
        map.set(d, []);
      }
      map.get(d)!.push(report);
    });

    const sortedDates = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));

    return sortedDates.map(dateKey => {
      const reports = map.get(dateKey)!;
      const totalA4 = reports.reduce((sum, r) => sum + (r.a4Cartons * 5 + r.a4Rames), 0);
      const totalRA = reports.reduce((sum, r) => sum + r.raPieces, 0);
      const totalRC = reports.reduce((sum, r) => sum + r.rcPieces, 0);

      return {
        dateKey,
        dateFormatted: formatFullDateFr(dateKey),
        reports,
        totalA4,
        totalRA,
        totalRC,
        agenciesCount: reports.length
      };
    });
  }, [filteredHistory]);

  // 8. Sorting logic for current stocks grid
  const sortedCurrentStocks = useMemo(() => {
    const list = [...stockCategorizedAgencies];

    if (selectedSector !== 'all') {
      return list.filter(item => item.agency.sector === selectedSector);
    }

    list.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';

      if (sortField === 'name') {
        valA = a.agency.name;
        valB = b.agency.name;
      } else if (sortField === 'a4') {
        valA = a.latestReport ? (a.latestReport.a4Cartons * 5 + a.latestReport.a4Rames) : -1;
        valB = b.latestReport ? (b.latestReport.a4Cartons * 5 + b.latestReport.a4Rames) : -1;
      } else if (sortField === 'ra') {
        valA = a.latestReport ? a.latestReport.raPieces : -1;
        valB = b.latestReport ? b.latestReport.raPieces : -1;
      } else if (sortField === 'rc') {
        valA = a.latestReport ? a.latestReport.rcPieces : -1;
        valB = b.latestReport ? b.latestReport.rcPieces : -1;
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [stockCategorizedAgencies, selectedSector, sortField, sortDirection]);

  // --- RECHARTS EVOLUTION DATA ---
  const chartData = useMemo(() => {
    // Group reports by date for the last 15 days
    const dateGroups: Record<string, { date: string; a4: number; ra: number; rc: number; count: number }> = {};
    
    allReports.forEach(r => {
      if (!dateGroups[r.date]) {
        dateGroups[r.date] = { date: r.date, a4: 0, ra: 0, rc: 0, count: 0 };
      }
      const group = dateGroups[r.date];
      group.a4 += (r.a4Cartons * 5 + r.a4Rames);
      group.ra += r.raPieces;
      group.rc += r.rcPieces;
      group.count += 1;
    });

    return Object.values(dateGroups)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-15) // Keep last 15 days
      .map(g => ({
        date: g.date.split('-').slice(1).reverse().join('/'), // DD/MM format
        'Papier A4 (Rames)': Math.round(g.a4 / (g.count || 1)),
        'Rouleaux Agence': Math.round(g.ra / (g.count || 1)),
        'Rouleaux Comm.': Math.round(g.rc / (g.count || 1))
      }));
  }, [allReports]);

  // Sector Comparison Chart Data
  const sectorComparisonData = useMemo(() => {
    let patrick = { count: 0, a4: 0, ra: 0, rc: 0 };
    let herman = { count: 0, a4: 0, ra: 0, rc: 0 };

    agenciesList.forEach(agency => {
      const latest = latestStocks[agency.id];
      if (latest) {
        const totalA4 = latest.a4Cartons * 5 + latest.a4Rames;
        if (agency.sector === 'Patrick') {
          patrick.count++;
          patrick.a4 += totalA4;
          patrick.ra += latest.raPieces;
          patrick.rc += latest.rcPieces;
        } else {
          herman.count++;
          herman.a4 += totalA4;
          herman.ra += latest.raPieces;
          herman.rc += latest.rcPieces;
        }
      }
    });

    return [
      {
        name: 'Secteur Patrick',
        'Moyenne Papier A4 (Rames)': patrick.count ? Math.round(patrick.a4 / patrick.count) : 0,
        'Moyenne Rouleaux Agence': patrick.count ? Math.round(patrick.ra / patrick.count) : 0,
        'Moyenne Rouleaux Comm.': patrick.count ? Math.round(patrick.rc / patrick.count) : 0
      },
      {
        name: 'Secteur Herman',
        'Moyenne Papier A4 (Rames)': herman.count ? Math.round(herman.a4 / herman.count) : 0,
        'Moyenne Rouleaux Agence': herman.count ? Math.round(herman.ra / herman.count) : 0,
        'Moyenne Rouleaux Comm.': herman.count ? Math.round(herman.rc / herman.count) : 0
      }
    ];
  }, [agenciesList, latestStocks]);

  // --- SUBMIT FORM HANDLER ---
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSuccess('');
    setFormError('');

    if (!formAgencyId) {
      setFormError("Veuillez sélectionner une agence.");
      return;
    }

    const agency = agenciesList.find(a => a.id === formAgencyId);
    if (!agency) {
      setFormError("Agence introuvable.");
      return;
    }

    setIsSubmitting(true);

    const cartons = parseInt(formA4Cartons) || 0;
    const rames = parseInt(formA4Rames) || 0;
    const ra = parseInt(formRaPieces) || 0;
    const rc = parseInt(formRcPieces) || 0;

    if (cartons < 0 || rames < 0 || ra < 0 || rc < 0) {
      setFormError("Les stocks ne peuvent pas être négatifs.");
      setIsSubmitting(false);
      return;
    }

    // A4 Conversion Logic: 1 carton = 5 rames
    const totalRames = cartons * 5 + rames;
    const convertedCartons = Math.floor(totalRames / 5);
    const convertedRames = totalRames % 5;

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const sentTime = `${hours}:${minutes}`;

    const reportId = `logreport-${formAgencyId}-${selectedDate}`;

    const report: DailyLogisticReport = {
      id: reportId,
      date: selectedDate,
      sector: agency.sector,
      agencyId: formAgencyId,
      agencyName: agency.name,
      manager: agency.manager,
      a4Cartons: convertedCartons,
      a4Rames: convertedRames,
      raPieces: ra,
      rcPieces: rc,
      observation: formObservation || 'RAS',
      sentAt: sentTime,
      createdAt: now.toISOString()
    };

    try {
      await addDailyLogisticReport(report);
      setFormSuccess(`Saisie logistique validée pour ${agency.name} ! ${cartons} cartons et ${rames} rames de papier A4 convertis automatiquement en ${convertedCartons} cartons et ${convertedRames} rames.`);
      
      // Reset input fields
      setFormA4Cartons('0');
      setFormA4Rames('0');
      setFormRaPieces('0');
      setFormRcPieces('0');
      setFormObservation('RAS');
    } catch (err) {
      console.error(err);
      setFormError("Impossible de soumettre le rapport.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- EXPORT TO EXCEL (CSV) ---
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    // Header
    csvContent += "Date;Secteur;Agence;Manager;A4 Cartons;A4 Rames;Rouleaux Agence;Rouleaux Commissionnaires;Observation;Heure d'envoi\n";
    
    filteredHistory.forEach(r => {
      const row = [
        r.date,
        r.sector,
        r.agencyName.replace(/;/g, ','),
        r.manager.replace(/;/g, ','),
        r.a4Cartons,
        r.a4Rames,
        r.raPieces,
        r.rcPieces,
        r.observation.replace(/;/g, ','),
        r.sentAt
      ].join(";");
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Suivi_Logistique_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- PRINT WINDOW ---
  const handlePrint = () => {
    window.print();
  };

  const toggleSort = (field: 'name' | 'a4' | 'ra' | 'rc') => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // 9. Detect if past 12:00 PM (12h00) for late tracking
  const isPastNoon = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    if (selectedDate !== todayStr) return false;
    const now = new Date();
    return now.getHours() >= 12;
  }, [selectedDate]);

  return (
    <div className="space-y-6" id="logistics-module-root">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-[#0e1629] border border-slate-800 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[250px] h-[250px] bg-cyan-500/10 rounded-full blur-3xl -mr-10 -mt-10"></div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] bg-[#00C2FF]/20 text-[#00C2FF] border border-cyan-500/30 font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                OPS Control Premium
              </span>
              <span className="text-[9px] bg-slate-800 text-slate-300 font-bold px-2 py-0.5 rounded-full uppercase font-mono">
                Consommables Critiques
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mt-1.5 font-sans">
              Situation Logistique & Consommables
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl font-medium">
              Contrôle automatique de l'approvisionnement des agences en papier duplicateur A4, rouleaux thermiques d'agence (RA) et rouleaux commissionnaires (RC).
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/95 p-1 rounded-xl border border-slate-800/80 shrink-0">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'dashboard' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              Tableau de bord
            </button>
            <button
              onClick={() => setActiveTab('saisie')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'saisie' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              Saisie quotidienne
            </button>
            <button
              onClick={() => setActiveTab('stocks')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'stocks' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              État des stocks
            </button>
            <button
              onClick={() => setActiveTab('historique')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'historique' ? 'bg-[#00C2FF] text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'}`}
            >
              Historique
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Rapport de déclarations du jour */}
        <div className="bg-slate-900/50 backdrop-blur-md p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold">Déclarations Reçues</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-white">{indicators.declaredTodayCount}</span>
              <span className="text-xs text-slate-500 font-bold">/ {indicators.totalAgenciesCount} agences</span>
            </div>
            <p className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold">
              <CheckCircle2 className="w-3 h-3" />
              {Math.round((indicators.declaredTodayCount / indicators.totalAgenciesCount) * 100)}% de taux de saisie
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-400">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Agences en attente */}
        <div className="bg-slate-900/50 backdrop-blur-md p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold">Agences en attente</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-amber-500">{indicators.missingTodayCount}</span>
              <span className="text-xs text-slate-500 font-bold">restantes</span>
            </div>
            {isPastNoon ? (
              <p className="text-[10px] text-red-400 flex items-center gap-1 font-bold animate-pulse">
                <AlertTriangle className="w-3 h-3 animate-bounce" />
                Dépassement limite de 12:00 !
              </p>
            ) : (
              <p className="text-[10px] text-slate-400 flex items-center gap-1 font-semibold">
                <Calendar className="w-3 h-3" />
                Date sélectionnée : {selectedDate.split('-').reverse().join('/')}
              </p>
            )}
          </div>
          <div className={`p-3 rounded-xl border ${isPastNoon ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-500'}`}>
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Ruptures de stock */}
        <div className="bg-slate-900/50 backdrop-blur-md p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold">Ruptures de stock</p>
            <div className="flex items-baseline gap-1">
              <span className={`text-2xl font-black ${indicators.currentRuptures > 0 ? 'text-red-500' : 'text-white'}`}>{indicators.currentRuptures}</span>
              <span className="text-xs text-slate-500 font-bold">agences affectées</span>
            </div>
            <p className="text-[10px] text-slate-400 font-semibold">
              Rupture = au moins un stock à 0
            </p>
          </div>
          <div className={`p-3 rounded-xl border ${indicators.currentRuptures > 0 ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Stocks critiques */}
        <div className="bg-slate-900/50 backdrop-blur-md p-5 rounded-2xl border border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold">Stocks Critiques</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-amber-400">{indicators.currentCriticals}</span>
              <span className="text-xs text-slate-500 font-bold">agences sous les seuils</span>
            </div>
            <p className="text-[10px] text-slate-400 font-semibold">
              A4 ≤ 1 cart, RA &lt; 5, RC &lt; 10
            </p>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400">
            <Layers className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* MAIN VIEW CONTROLLER */}
      <AnimatePresence mode="wait">
        
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <motion.div
            key="dashboard-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Control Strip */}
            <div className="flex flex-col md:flex-row items-stretch justify-between gap-4 bg-[#111827] p-4 rounded-2xl border border-slate-800 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 shrink-0">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <span className="text-[10px] font-bold font-mono text-slate-500">Date d'analyse :</span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-transparent border-none text-xs font-bold text-white focus:outline-none focus:ring-0 cursor-pointer"
                  />
                </div>
              </div>

              <div className="text-xs text-slate-400 flex items-center gap-2 font-medium">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                Seuils : Papier A4 (Alerte si ≤ 1 Carton / 5 rames) | Rouleaux Agence (Alerte si &lt; 5 pcs) | Rouleaux Commissionnaires (Alerte si &lt; 10 pcs)
              </div>
            </div>

            {/* Main Dashboard Layout: Left - Alerts & Missing, Right - Visual Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Side: Pending (Missing reports for selected Date) and active Ruptures */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* 1. TABLEAU DES AGENCES EN ATTENTE (Non-déclarées) */}
                <div className="bg-[#111827] border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
                  <div className="bg-gradient-to-r from-slate-900 to-slate-950 p-4 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                      </span>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white font-mono">
                        Agences en attente de déclaration ({indicators.missingTodayCount})
                      </h3>
                    </div>
                    {isPastNoon && (
                      <span className="text-[9px] font-bold text-red-400 border border-red-500/20 bg-red-500/10 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                        Limite 12h Dépassée
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    {indicators.missingTodayCount === 0 ? (
                      <div className="p-6 text-center space-y-2">
                        <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-emerald-400">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <h4 className="text-xs font-bold text-white">Toutes les agences ont déclaré !</h4>
                        <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                          Félicitations aux managers d'agence, l'ensemble des 22 rapports de consommables de la journée ont été correctement reçus.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
                        {agenciesList
                          .filter(agency => !selectedDateReportsMap[agency.id])
                          .map(agency => (
                            <div 
                              key={agency.id}
                              className="bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 p-3 rounded-xl flex items-center justify-between transition-colors"
                            >
                              <div className="space-y-0.5">
                                <h4 className="text-xs font-bold text-white truncate max-w-[180px]">{agency.name}</h4>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  Gérant : <span className="text-slate-200 font-semibold">{agency.manager || 'Non assigné'}</span>
                                </div>
                                {agency.managerAdjoint && (
                                  <div className="text-[9px] text-slate-500 font-mono">
                                    Adjoint : {agency.managerAdjoint}
                                  </div>
                                )}
                              </div>
                              <div className="text-right">
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider font-mono ${isPastNoon ? 'bg-red-500/15 text-red-400 border border-red-500/10' : 'bg-amber-500/15 text-amber-500 border border-amber-500/10'}`}>
                                  {isPastNoon ? 'Retard' : 'En attente'}
                                </span>
                                <div className="text-[9px] text-slate-500 font-mono mt-1">{agency.phone || 'Pas de numéro'}</div>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. LIVE STOCK ALERTS: RUPTURES ET STOCKS CRITIQUES */}
                <div className="bg-[#111827] border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
                  <div className="bg-gradient-to-r from-slate-900 to-slate-950 p-4 border-b border-slate-800">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white font-mono flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                      Alerte Approvisionnement Active ({indicators.currentRuptures + indicators.currentCriticals} alertes)
                    </h3>
                  </div>

                  <div className="p-4 space-y-3 max-h-[350px] overflow-y-auto">
                    {stockCategorizedAgencies.filter(x => x.status !== 'normal').length === 0 ? (
                      <div className="p-6 text-center space-y-2">
                        <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-emerald-400">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <h4 className="text-xs font-bold text-white">Aucune alerte de stock en cours !</h4>
                        <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                          Toutes les succursales possèdent des stocks restants confortables ou au-dessus des seuils de criticité définis.
                        </p>
                      </div>
                    ) : (
                      stockCategorizedAgencies
                        .filter(x => x.status !== 'normal')
                        .sort((a, b) => {
                          // Ruptures first
                          if (a.status === 'rupture' && b.status !== 'rupture') return -1;
                          if (a.status !== 'rupture' && b.status === 'rupture') return 1;
                          return a.agency.name.localeCompare(b.agency.name);
                        })
                        .map(({ agency, latestReport, status, reason }) => (
                          <div 
                            key={agency.id}
                            className={`p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${status === 'rupture' ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'}`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className={`w-2 h-2 rounded-full ${status === 'rupture' ? 'bg-red-500 animate-pulse' : 'bg-amber-400'}`}></span>
                                <h4 className="text-xs font-black text-white">{agency.name}</h4>
                                <span className={`text-[8px] font-extrabold px-2 py-0.5 rounded-full uppercase font-mono border ${status === 'rupture' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                                  {status === 'rupture' ? 'Rupture Totale' : 'Stock Critique'}
                                </span>
                              </div>
                              <ul className="text-[10px] text-slate-400 space-y-0.5 pl-3 list-disc">
                                {reason.map((r, idx) => (
                                  <li key={idx} className="font-medium text-slate-300">{r}</li>
                                ))}
                              </ul>
                            </div>

                            <div className="md:text-right shrink-0">
                              <div className="text-[10px] text-slate-400 font-mono font-medium">
                                Dernier rapport : <span className="text-white font-bold">{latestReport ? latestReport.date.split('-').reverse().join('/') : 'Jamais'}</span>
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                Gérant : <span className="text-slate-300 font-bold">{agency.manager}</span>
                              </div>
                              <div className="text-[9px] text-slate-500 font-mono mt-0.5">{agency.phone}</div>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>

              </div>

              {/* Right Side: Visual charts & rankings */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* 3. CHART: STOCK LEVELS TREND */}
                <div className="bg-[#111827] border border-slate-800 rounded-2xl shadow-xl overflow-hidden p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-cyan-400" />
                    Évolution moyenne des stocks (15j)
                  </h3>
                  
                  {chartData.length === 0 ? (
                    <div className="h-[200px] flex items-center justify-center text-slate-500 text-xs font-medium">
                      Pas assez d'historique pour générer le graphique.
                    </div>
                  ) : (
                    <div className="h-[200px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis dataKey="date" stroke="#9ca3af" fontSize={9} />
                          <YAxis stroke="#9ca3af" fontSize={9} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                            labelStyle={{ color: '#ffffff', fontWeight: 'bold', fontSize: 10 }}
                            itemStyle={{ fontSize: 10 }}
                          />
                          <Legend wrapperStyle={{ fontSize: 9, marginTop: 10 }} />
                          <Line type="monotone" dataKey="Papier A4 (Rames)" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2 }} />
                          <Line type="monotone" dataKey="Rouleaux Agence" stroke="#06b6d4" strokeWidth={2} dot={{ r: 2 }} />
                          <Line type="monotone" dataKey="Rouleaux Comm." stroke="#f59e0b" strokeWidth={2} dot={{ r: 2 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* 4. CHART: COMPARISON BY SECTOR */}
                <div className="bg-[#111827] border border-slate-800 rounded-2xl shadow-xl overflow-hidden p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono mb-4 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-cyan-400" />
                    Comparatif Moyen par Secteur
                  </h3>
                  
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sectorComparisonData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                        <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} fontWeight="bold" />
                        <YAxis stroke="#9ca3af" fontSize={9} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', borderRadius: '8px' }}
                          labelStyle={{ color: '#ffffff', fontWeight: 'bold', fontSize: 10 }}
                          itemStyle={{ fontSize: 10 }}
                        />
                        <Legend wrapperStyle={{ fontSize: 9 }} />
                        <Bar dataKey="Moyenne Papier A4 (Rames)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Moyenne Rouleaux Agence" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Moyenne Rouleaux Comm." fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>

            </div>
          </motion.div>
        )}

        {/* TAB 2: SAISIE QUOTIDIENNE (Daily Form) */}
        {activeTab === 'saisie' && (
          <motion.div
            key="saisie-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="max-w-6xl mx-auto space-y-8"
          >
            <div className="bg-[#111827] border border-slate-800 rounded-2xl shadow-xl overflow-hidden max-w-2xl mx-auto">
              <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-indigo-950/40 p-5 border-b border-slate-800">
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <PlusCircle className="w-5 h-5 text-[#00C2FF]" />
                  Formulaire de Saisie Quotidienne de Stock
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Enregistrez le stock restant de consommables pour votre agence. La logique de conversion automatique convertit les rames excédentaires (1 carton = 5 rames).
                </p>
              </div>

              <form onSubmit={handleFormSubmit} className="p-6 space-y-5">
                
                {/* Form Notification Messages */}
                {formSuccess && (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-medium space-y-1">
                    <p className="font-bold flex items-center gap-1.5 text-white">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Succès d'enregistrement !
                    </p>
                    <p>{formSuccess}</p>
                  </div>
                )}

                {formError && (
                  <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {isReadOnly && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-xl text-xs font-semibold">
                    Note : Votre rôle actuel ({currentRole}) est en lecture seule. Vous pouvez simuler des saisies mais elles ne modifieront pas la base de production.
                  </div>
                )}

                {/* Date & Agency Select */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider font-mono text-slate-400">Date d'évaluation</label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input 
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white font-bold focus:border-[#00C2FF] focus:outline-none transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider font-mono text-slate-400">Sélection de l'agence</label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <select
                        value={formAgencyId}
                        onChange={(e) => {
                          setFormAgencyId(e.target.value);
                          // Prefill last known stock if possible, to aid user typing
                          const latestReport = latestStocks[e.target.value];
                          if (latestReport) {
                            setFormA4Cartons(String(latestReport.a4Cartons));
                            setFormA4Rames(String(latestReport.a4Rames));
                            setFormRaPieces(String(latestReport.raPieces));
                            setFormRcPieces(String(latestReport.rcPieces));
                          } else {
                            setFormA4Cartons('0');
                            setFormA4Rames('0');
                            setFormRaPieces('0');
                            setFormRcPieces('0');
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white font-bold focus:border-[#00C2FF] focus:outline-none transition-colors appearance-none cursor-pointer"
                        required
                      >
                        <option value="">-- Choisir une agence --</option>
                        {agenciesList.map(a => (
                          <option key={a.id} value={a.id}>{a.name} ({a.sector})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Manager info block (read-only context) */}
                {formAgencyId && (() => {
                  const selectedAgency = agenciesList.find(a => a.id === formAgencyId);
                  if (!selectedAgency) return null;
                  return (
                    <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-xl text-xs space-y-1.5 font-medium text-slate-300">
                      <div className="text-[10px] uppercase font-mono font-bold text-cyan-400">Gérants de la Succursale</div>
                      <div className="flex flex-col sm:flex-row justify-between gap-2">
                        <div>
                          <span className="text-slate-400">Manager Principal :</span> <span className="text-white font-bold">{selectedAgency.manager}</span>
                        </div>
                        {selectedAgency.managerAdjoint && (
                          <div>
                            <span className="text-slate-400">Manager Adjoint :</span> <span className="text-white font-bold">{selectedAgency.managerAdjoint}</span>
                          </div>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        Téléphones : {selectedAgency.phone} {selectedAgency.phoneAdjoint ? `/ ${selectedAgency.phoneAdjoint}` : ''}
                      </div>
                    </div>
                  );
                })()}

                {/* Consumable 1: Papier A4 Duplicateur */}
                <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                      1. Papier duplicateur A4
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono font-bold bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                      Unité : Cartons + Rames (1 Cart. = 5 Ram.)
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-bold font-mono uppercase">Cartons restant</label>
                      <input 
                        type="number"
                        min="0"
                        value={formA4Cartons}
                        onChange={(e) => setFormA4Cartons(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-white focus:border-[#00C2FF] focus:outline-none"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-bold font-mono uppercase">Rames restantes</label>
                      <input 
                        type="number"
                        min="0"
                        value={formA4Rames}
                        onChange={(e) => setFormA4Rames(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-white focus:border-[#00C2FF] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  {/* Smart normalization preview helper */}
                  {(() => {
                    const c = parseInt(formA4Cartons) || 0;
                    const r = parseInt(formA4Rames) || 0;
                    if (c === 0 && r === 0) return null;
                    const totalRames = c * 5 + r;
                    const finalC = Math.floor(totalRames / 5);
                    const finalR = totalRames % 5;
                    if (r >= 5) {
                      return (
                        <div className="text-[10px] text-cyan-400 font-semibold bg-[#00C2FF]/5 border border-cyan-500/25 p-2 rounded-lg flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Conversion automatique active : {c} cartons + {r} rames deviendront {finalC} cartons + {finalR} rames (Total de {totalRames} rames).
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>

                {/* Consumable 2: Rouleaux Agence (RA) & Consumable 3: Rouleaux Commissionnaires (RC) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Rouleaux Agence */}
                  <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-500"></span>
                        2. Rouleaux Agence (RA)
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono font-bold bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                        Pcs
                      </span>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-bold font-mono uppercase">Pièces restantes</label>
                      <input 
                        type="number"
                        min="0"
                        value={formRaPieces}
                        onChange={(e) => setFormRaPieces(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-white focus:border-[#00C2FF] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  {/* Rouleaux Commissionnaires */}
                  <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        3. Rouleaux Comm. (RC)
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono font-bold bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                        Pcs
                      </span>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-bold font-mono uppercase">Pièces restantes</label>
                      <input 
                        type="number"
                        min="0"
                        value={formRcPieces}
                        onChange={(e) => setFormRcPieces(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-bold text-white focus:border-[#00C2FF] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                </div>

                {/* Observation Field */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider font-mono text-slate-400">Observations / Remarques</label>
                  <textarea
                    rows={2}
                    value={formObservation}
                    onChange={(e) => setFormObservation(e.target.value)}
                    placeholder="Saisir d'éventuelles observations (ex: RAS, besoin de réapprovisionnement urgent...)"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white font-bold focus:border-[#00C2FF] focus:outline-none transition-colors"
                  />
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting || isReadOnly}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs uppercase py-3 rounded-xl cursor-pointer shadow-lg shadow-cyan-500/10 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Validation en cours...' : 'Soumettre la saisie quotidien'}
                </button>

              </form>
            </div>

            {/* --- SUIVI EN TEMPS RÉEL DES SITUATIONS LOGISTIQUES MANQUANTES PAR SECTEUR --- */}
            <div className="space-y-6 pt-4 border-t border-slate-800/80">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-100 font-sans flex items-center gap-2">
                    <Clock className="w-5 h-5 text-amber-400 animate-pulse" />
                    <span>Suivi des Situations Logistiques Manquantes par Secteur</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Contrôle en temps réel des agences n'ayant pas encore transmis leur situation logistique pour le <span className="font-bold text-slate-200">{formatDateFr(selectedDate)}</span>.
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-300 font-mono">
                  <span className="text-slate-500 font-bold uppercase text-[10px]">Heure actuelle :</span>
                  <span className="font-bold text-amber-400">{currentTimeStr}</span>
                </div>
              </div>

              {/* Bandeau de confirmation globale si les 2 secteurs sont complets */}
              {missingLogisticsStats.allComplete && (
                <div className="bg-emerald-950/80 border-2 border-emerald-500/50 p-6 rounded-2xl shadow-[0_0_25px_rgba(16,185,129,0.15)] flex items-center gap-4 transition-all">
                  <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-emerald-300 font-sans">
                      ✅ Toutes les situations logistiques du jour ont été reçues avec succès.
                    </h3>
                    <p className="text-xs text-emerald-400 font-mono mt-1 font-semibold">
                      {missingLogisticsStats.totalAgencies} agences sur {missingLogisticsStats.totalAgencies} ont transmis leur situation logistique.
                    </p>
                  </div>
                </div>
              )}

              {/* Grid displaying Tableau n°1 (Herman) and Tableau n°2 (Patrick) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* TABLEAU N°1: SECTEUR HERMAN NKELA */}
                <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl space-y-4 flex flex-col justify-between">
                  <div>
                    {/* Header Stats for Herman */}
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-purple-400" />
                          <span>Secteur Herman NKELA</span>
                        </h4>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${missingLogisticsStats.hermanMissing.length === 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                          Taux de transmission : {missingLogisticsStats.hermanRate}%
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Rapports reçus</span>
                          <strong className="text-emerald-400 text-sm font-bold">
                            {missingLogisticsStats.hermanReceived.length} / {missingLogisticsStats.hermanAgencies.length} agences
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">En attente</span>
                          <strong className={`text-sm font-bold ${missingLogisticsStats.hermanMissing.length > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                            {missingLogisticsStats.hermanMissing.length} {missingLogisticsStats.hermanMissing.length > 1 ? 'agences' : 'agence'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Taux</span>
                          <strong className="text-cyan-400 text-sm font-bold">
                            {missingLogisticsStats.hermanRate} %
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Table or Success State for Herman */}
                    <div className="mt-4">
                      {missingLogisticsStats.hermanMissing.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1.5px solid rgba(255,255,255,0.22)', borderRadius: '14px', overflow: 'hidden', fontSize: '0.75rem' }}>
                            <thead style={{ background: '#1e233a', borderBottom: '2px solid rgba(255,255,255,0.18)' }}>
                              <tr>
                                <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Agence</th>
                                <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Responsable</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Date</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Heure actuelle</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Statut</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center' }}>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {missingLogisticsStats.hermanMissing.map((agency, idx) => {
                                const isOdd = idx % 2 === 0;
                                const rowBg = isOdd ? '#1a2040' : '#151a2d';
                                return (
                                  <tr
                                    key={agency.id}
                                    style={{ background: rowBg, borderBottom: '1px solid rgba(255,255,255,0.10)', transition: 'all 0.2s ease' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = '#242b4d'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = rowBg; }}
                                  >
                                    <td style={{ padding: '14px 12px', fontWeight: 700, color: '#f8fafc', borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {agency.name}
                                    </td>
                                    <td style={{ padding: '14px 12px', color: '#94a3b8', fontWeight: 500, borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {agency.manager || 'Responsable'}
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center', fontFamily: 'monospace', color: '#cbd5e1', borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {formatDateFr(selectedDate)}
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center', fontFamily: 'monospace', color: '#fbbf24', fontWeight: 600, borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {currentTimeStr}
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      <span
                                        className="inline-flex items-center justify-center gap-1.5 transition-all cursor-default"
                                        style={{
                                          whiteSpace: 'normal',
                                          lineHeight: '1.4',
                                          padding: '8px 14px',
                                          minWidth: '230px',
                                          borderRadius: '9999px',
                                          background: '#3d1215',
                                          border: '1px solid #ff4d5a',
                                          color: '#ffffff',
                                          fontWeight: 600,
                                          fontSize: '11px'
                                        }}
                                        onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 0 12px rgba(255,77,90,0.4)'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
                                      >
                                        <span>⚠️</span>
                                        <span>Situation logistique non transmise</span>
                                      </span>
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                                      <button
                                        onClick={() => {
                                          setFormAgencyId(agency.id);
                                          window.scrollTo({ top: 300, behavior: 'smooth' });
                                        }}
                                        className="px-3 py-1.5 bg-cyan-600/30 hover:bg-cyan-500/50 text-cyan-200 font-bold rounded-lg text-xs border border-cyan-400/40 transition-all cursor-pointer shadow-sm"
                                      >
                                        Saisir
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="bg-emerald-950/30 border border-emerald-500/25 p-6 rounded-xl text-center space-y-2 shadow-md">
                          <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-xs text-emerald-300 font-sans">
                            🟢 Toutes les situations logistiques du secteur Herman NKELA ont été reçues.
                          </h4>
                          <p className="text-[11px] text-emerald-400 font-mono">
                            {missingLogisticsStats.hermanAgencies.length} agences sur {missingLogisticsStats.hermanAgencies.length} ont transmis leurs données.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* TABLEAU N°2: SECTEUR PATRICK MUBIAYI */}
                <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl space-y-4 flex flex-col justify-between">
                  <div>
                    {/* Header Stats for Patrick */}
                    <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-cyan-400" />
                          <span>Secteur Patrick MUBIAYI</span>
                        </h4>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${missingLogisticsStats.patrickMissing.length === 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                          Taux de transmission : {missingLogisticsStats.patrickRate}%
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Rapports reçus</span>
                          <strong className="text-emerald-400 text-sm font-bold">
                            {missingLogisticsStats.patrickReceived.length} / {missingLogisticsStats.patrickAgencies.length} agences
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">En attente</span>
                          <strong className={`text-sm font-bold ${missingLogisticsStats.patrickMissing.length > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                            {missingLogisticsStats.patrickMissing.length} {missingLogisticsStats.patrickMissing.length > 1 ? 'agences' : 'agence'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-500 block uppercase">Taux</span>
                          <strong className="text-cyan-400 text-sm font-bold">
                            {missingLogisticsStats.patrickRate} %
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Table or Success State for Patrick */}
                    <div className="mt-4">
                      {missingLogisticsStats.patrickMissing.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1.5px solid rgba(255,255,255,0.22)', borderRadius: '14px', overflow: 'hidden', fontSize: '0.75rem' }}>
                            <thead style={{ background: '#1e233a', borderBottom: '2px solid rgba(255,255,255,0.18)' }}>
                              <tr>
                                <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Agence</th>
                                <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Responsable</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Date</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Heure actuelle</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Statut</th>
                                <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center' }}>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {missingLogisticsStats.patrickMissing.map((agency, idx) => {
                                const isOdd = idx % 2 === 0;
                                const rowBg = isOdd ? '#1a2040' : '#151a2d';
                                return (
                                  <tr
                                    key={agency.id}
                                    style={{ background: rowBg, borderBottom: '1px solid rgba(255,255,255,0.10)', transition: 'all 0.2s ease' }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = '#242b4d'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = rowBg; }}
                                  >
                                    <td style={{ padding: '14px 12px', fontWeight: 700, color: '#f8fafc', borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {agency.name}
                                    </td>
                                    <td style={{ padding: '14px 12px', color: '#94a3b8', fontWeight: 500, borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {agency.manager || 'Responsable'}
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center', fontFamily: 'monospace', color: '#cbd5e1', borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {formatDateFr(selectedDate)}
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center', fontFamily: 'monospace', color: '#fbbf24', fontWeight: 600, borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      {currentTimeStr}
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>
                                      <span
                                        className="inline-flex items-center justify-center gap-1.5 transition-all cursor-default"
                                        style={{
                                          whiteSpace: 'normal',
                                          lineHeight: '1.4',
                                          padding: '8px 14px',
                                          minWidth: '230px',
                                          borderRadius: '9999px',
                                          background: '#3d1215',
                                          border: '1px solid #ff4d5a',
                                          color: '#ffffff',
                                          fontWeight: 600,
                                          fontSize: '11px'
                                        }}
                                        onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 0 12px rgba(255,77,90,0.4)'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
                                      >
                                        <span>⚠️</span>
                                        <span>Situation logistique non transmise</span>
                                      </span>
                                    </td>
                                    <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                                      <button
                                        onClick={() => {
                                          setFormAgencyId(agency.id);
                                          window.scrollTo({ top: 300, behavior: 'smooth' });
                                        }}
                                        className="px-3 py-1.5 bg-cyan-600/30 hover:bg-cyan-500/50 text-cyan-200 font-bold rounded-lg text-xs border border-cyan-400/40 transition-all cursor-pointer shadow-sm"
                                      >
                                        Saisir
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="bg-emerald-950/30 border border-emerald-500/25 p-6 rounded-xl text-center space-y-2 shadow-md">
                          <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-xs text-emerald-300 font-sans">
                            🟢 Toutes les situations logistiques du secteur Patrick MUBIAYI ont été reçues.
                          </h4>
                          <p className="text-[11px] text-emerald-400 font-mono">
                            {missingLogisticsStats.patrickAgencies.length} agences sur {missingLogisticsStats.patrickAgencies.length} ont transmis leurs données.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 3: CURRENT STOCKS PAR AGENCE (État des stocks) */}
        {activeTab === 'stocks' && (
          <motion.div
            key="stocks-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {/* Filter Actions */}
            <div className="flex flex-col md:flex-row items-stretch justify-between gap-4 bg-[#111827] p-4 rounded-2xl border border-slate-800">
              <div className="flex flex-wrap items-center gap-3">
                
                {/* Sector filter */}
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
                  <span className="text-[10px] font-bold font-mono text-slate-500 uppercase">Secteur :</span>
                  <select
                    value={selectedSector}
                    onChange={(e) => setSelectedSector(e.target.value as any)}
                    className="bg-transparent border-none text-xs font-bold text-white focus:outline-none cursor-pointer focus:ring-0"
                  >
                    <option value="all">Tous les secteurs</option>
                    <option value="Patrick">Secteur Patrick</option>
                    <option value="Herman">Secteur Herman</option>
                  </select>
                </div>

                <div className="text-xs text-slate-400 font-medium">
                  Affichage du dernier stock connu déclaré par chaque agence.
                </div>
              </div>

              {/* Excel Download button for Stocks state */}
              <button
                onClick={handlePrint}
                className="bg-slate-800 hover:bg-slate-750 text-white border border-slate-700 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors self-start md:self-auto"
              >
                <Printer className="w-4 h-4 text-cyan-400" />
                Imprimer l'état des stocks
              </button>
            </div>

            {/* Stocks Grid Table */}
            <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-slate-900 to-slate-950 border-b border-slate-800">
                      <th 
                        className="p-4 text-[10px] uppercase tracking-wider font-mono text-slate-400 font-extrabold cursor-pointer hover:text-white transition-colors"
                        onClick={() => toggleSort('name')}
                      >
                        <div className="flex items-center gap-1">
                          Agence / Secteur
                          <ArrowUpDown className="w-3 h-3 text-cyan-500" />
                        </div>
                      </th>
                      <th className="p-4 text-[10px] uppercase tracking-wider font-mono text-slate-400 font-extrabold">Manager</th>
                      <th 
                        className="p-4 text-[10px] uppercase tracking-wider font-mono text-[#3b82f6] font-extrabold cursor-pointer hover:text-white transition-colors"
                        onClick={() => toggleSort('a4')}
                      >
                        <div className="flex items-center gap-1">
                          Papier duplicateur A4 (Normalisé)
                          <ArrowUpDown className="w-3 h-3 text-blue-500" />
                        </div>
                      </th>
                      <th 
                        className="p-4 text-[10px] uppercase tracking-wider font-mono text-[#06b6d4] font-extrabold cursor-pointer hover:text-white transition-colors"
                        onClick={() => toggleSort('ra')}
                      >
                        <div className="flex items-center gap-1">
                          Rouleaux Agence (RA)
                          <ArrowUpDown className="w-3 h-3 text-cyan-500" />
                        </div>
                      </th>
                      <th 
                        className="p-4 text-[10px] uppercase tracking-wider font-mono text-[#f59e0b] font-extrabold cursor-pointer hover:text-white transition-colors"
                        onClick={() => toggleSort('rc')}
                      >
                        <div className="flex items-center gap-1">
                          Rouleaux Comm. (RC)
                          <ArrowUpDown className="w-3 h-3 text-amber-500" />
                        </div>
                      </th>
                      <th className="p-4 text-[10px] uppercase tracking-wider font-mono text-slate-400 font-extrabold">Statut Alertes</th>
                      <th className="p-4 text-[10px] uppercase tracking-wider font-mono text-slate-400 font-extrabold text-right">Dernière déclaration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium text-xs">
                    {sortedCurrentStocks.map(({ agency, latestReport, status, reason }) => {
                      const totalRames = latestReport ? (latestReport.a4Cartons * 5 + latestReport.a4Rames) : 0;
                      return (
                        <tr key={agency.id} className="hover:bg-slate-900/40 transition-colors">
                          <td className="p-4">
                            <div className="font-black text-white">{agency.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">Secteur : {agency.sector}</div>
                          </td>
                          <td className="p-4 text-slate-300">
                            <div>{agency.manager}</div>
                            {agency.managerAdjoint && (
                              <div className="text-[9px] text-slate-500 mt-0.5">Adjoint : {agency.managerAdjoint}</div>
                            )}
                          </td>
                          
                          {/* Papier A4 Stock */}
                          <td className="p-4">
                            {latestReport ? (
                              <div className="space-y-0.5">
                                <div className="text-white font-bold flex items-center gap-1">
                                  <span>{latestReport.a4Cartons} carton{latestReport.a4Cartons > 1 ? 's' : ''}</span>
                                  <span className="text-slate-500">+</span>
                                  <span>{latestReport.a4Rames} rame{latestReport.a4Rames > 1 ? 's' : ''}</span>
                                </div>
                                <div className="text-[9px] text-slate-400 font-mono">
                                  Equivalent : {totalRames} rame{totalRames > 1 ? 's' : ''}
                                </div>
                              </div>
                            ) : (
                              <span className="text-red-500 font-bold font-mono">Aucun rapport (Rupture)</span>
                            )}
                          </td>

                          {/* Rouleaux Agence Stock */}
                          <td className="p-4">
                            {latestReport ? (
                              <span className={`font-black font-mono text-sm ${latestReport.raPieces < 5 ? 'text-red-400 font-black' : 'text-cyan-400'}`}>
                                {latestReport.raPieces} pcs
                              </span>
                            ) : (
                              <span className="text-red-500 font-bold font-mono">Aucun rapport (Rupture)</span>
                            )}
                          </td>

                          {/* Rouleaux Commissionnaires Stock */}
                          <td className="p-4">
                            {latestReport ? (
                              <span className={`font-black font-mono text-sm ${latestReport.rcPieces < 10 ? 'text-red-400 font-black' : 'text-amber-400'}`}>
                                {latestReport.rcPieces} pcs
                              </span>
                            ) : (
                              <span className="text-red-500 font-bold font-mono">Aucun rapport (Rupture)</span>
                            )}
                          </td>

                          {/* Alerts Badges */}
                          <td className="p-4">
                            <span className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono border ${status === 'rupture' ? 'bg-red-500/10 text-red-400 border-red-500/20' : status === 'critique' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
                              {status === 'rupture' ? 'Rupture' : status === 'critique' ? 'Critique' : 'Confortable'}
                            </span>
                          </td>

                          {/* Last declared dates */}
                          <td className="p-4 text-right">
                            {latestReport ? (
                              <div className="space-y-0.5">
                                <div className="text-white font-mono font-bold">{latestReport.date.split('-').reverse().join('/')}</div>
                                <div className="text-[10px] text-slate-500 font-mono">{latestReport.sentAt}</div>
                              </div>
                            ) : (
                              <span className="text-slate-500 font-mono">Jamais</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 4: HISTORIQUE COMPLET (Historical Logs Grouped by Date) */}
        {activeTab === 'historique' && (
          <motion.div
            key="historique-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Historical Controls Bar */}
            <div className="flex flex-col lg:flex-row gap-4 items-stretch justify-between bg-[#111827] p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-xl">
              <div className="flex flex-wrap items-center gap-3">
                
                {/* Search Input */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Rechercher agence, gérant, date..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 font-semibold focus:outline-none focus:border-[#00C2FF] max-w-xs"
                  />
                </div>

                {/* Date Picker Selector */}
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
                  <Calendar className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="text-[10px] font-bold font-mono text-slate-400 uppercase">Sélecteur de date :</span>
                  <input
                    type="date"
                    value={historyDateFilter}
                    onChange={(e) => setHistoryDateFilter(e.target.value)}
                    className="bg-transparent border-none text-xs font-bold text-white focus:outline-none cursor-pointer focus:ring-0 font-mono"
                  />
                  {historyDateFilter && (
                    <button
                      onClick={() => setHistoryDateFilter('')}
                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-2 py-0.5 rounded cursor-pointer transition-colors"
                      title="Afficher toutes les dates"
                    >
                      Toutes les dates
                    </button>
                  )}
                </div>

                {/* Sector Filter */}
                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
                  <span className="text-[10px] font-bold font-mono text-slate-400 uppercase">Secteur :</span>
                  <select
                    value={selectedSector}
                    onChange={(e) => setSelectedSector(e.target.value as any)}
                    className="bg-transparent border-none text-xs font-bold text-white focus:outline-none cursor-pointer focus:ring-0"
                  >
                    <option value="all">Tous les secteurs</option>
                    <option value="Patrick">Secteur Patrick</option>
                    <option value="Herman">Secteur Herman</option>
                  </select>
                </div>
              </div>

              {/* Excel Download button for Logs history */}
              <button
                onClick={handleExportCSV}
                className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer flex items-center gap-1.5 transition-colors self-start lg:self-auto shadow-md"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Exporter en CSV (Excel)
              </button>
            </div>

            {/* Subtitle Info Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400 px-1">
              <div className="font-medium">
                Historique des états de stocks regroupés automatiquement par date d'enregistrement (du plus récent au plus ancien).
              </div>
              <div className="font-mono font-bold text-cyan-400 shrink-0">
                {groupedHistoryByDate.length} journée{groupedHistoryByDate.length > 1 ? 's' : ''} ({filteredHistory.length} déclaration{filteredHistory.length > 1 ? 's' : ''})
              </div>
            </div>

            {/* List of Day Sections */}
            {groupedHistoryByDate.length === 0 ? (
              <div className="bg-[#111827] border border-slate-800 rounded-2xl p-12 text-center space-y-3 shadow-xl">
                <div className="w-12 h-12 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center mx-auto text-slate-500">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-300">Aucun état de stock trouvé</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Aucun enregistrement ne correspond aux critères sélectionnés. Essayez de modifier la date ou d'effacer la recherche.
                </p>
                {(historyDateFilter || searchQuery || selectedSector !== 'all') && (
                  <button
                    onClick={() => {
                      setHistoryDateFilter('');
                      setSearchQuery('');
                      setSelectedSector('all');
                    }}
                    className="px-4 py-2 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 font-bold rounded-xl text-xs border border-cyan-500/30 transition-all cursor-pointer"
                  >
                    Réinitialiser tous les filtres
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {groupedHistoryByDate.map((group) => (
                  <div key={group.dateKey} className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                    
                    {/* Day Header Panel */}
                    <div className="bg-gradient-to-r from-slate-900 via-[#161d33] to-slate-900 border-b border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      
                      {/* Left: Formatted Date Title & Badges */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0 shadow-inner">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2 font-sans">
                              📅 {group.dateFormatted}
                            </h3>
                            <span className="text-[11px] bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-extrabold px-3 py-0.5 rounded-full font-mono">
                              {group.agenciesCount} agence{group.agenciesCount > 1 ? 's' : ''} déclarée{group.agenciesCount > 1 ? 's' : ''}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                            État de stock du jour — Toutes les opérations et consommables enregistrés durant cette journée.
                          </p>
                        </div>
                      </div>

                      {/* Right: Daily Cumul Badges */}
                      <div className="flex flex-wrap items-center gap-2.5 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 shrink-0">
                        <div className="text-[10px] font-mono text-slate-400 uppercase font-bold px-1">
                          Cumul du jour :
                        </div>
                        <div className="flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 rounded-lg text-xs font-bold text-blue-300">
                          <span className="text-[10px] text-slate-400">Papier A4:</span>
                          <span className="font-mono">{group.totalA4} rames</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-lg text-xs font-bold text-cyan-300">
                          <span className="text-[10px] text-slate-400">RA:</span>
                          <span className="font-mono">{group.totalRA} pcs</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg text-xs font-bold text-amber-300">
                          <span className="text-[10px] text-slate-400">RC:</span>
                          <span className="font-mono">{group.totalRC} pcs</span>
                        </div>
                      </div>

                    </div>

                    {/* Day Operations Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-950/60 text-[10px] uppercase tracking-wider font-mono text-slate-400 border-b border-slate-800">
                            <th className="p-3.5 pl-5 font-bold">Agence / Secteur</th>
                            <th className="p-3.5 font-bold">Responsable / Manager</th>
                            <th className="p-3.5 font-bold text-[#3b82f6]">Papier duplicateur (A4)</th>
                            <th className="p-3.5 font-bold text-[#06b6d4]">Rouleaux Agence (RA)</th>
                            <th className="p-3.5 font-bold text-[#f59e0b]">Rouleaux Comm. (RC)</th>
                            <th className="p-3.5 font-bold">Observations</th>
                            <th className="p-3.5 pr-5 font-bold text-right">Heure d'envoi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50 font-medium text-xs">
                          {group.reports.map((report, idx) => {
                            const totalRames = report.a4Cartons * 5 + report.a4Rames;
                            const isOdd = idx % 2 === 0;
                            return (
                              <tr key={report.id} className={`${isOdd ? 'bg-slate-900/30' : 'bg-slate-950/20'} hover:bg-slate-800/40 transition-colors`}>
                                <td className="p-3.5 pl-5">
                                  <div className="font-black text-white">{report.agencyName}</div>
                                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">Secteur : {report.sector}</div>
                                </td>
                                <td className="p-3.5 text-slate-300 font-medium">{report.manager}</td>
                                <td className="p-3.5 text-white font-bold font-mono">
                                  <div>
                                    {report.a4Cartons} Carton{report.a4Cartons > 1 ? 's' : ''} + {report.a4Rames} Rame{report.a4Rames > 1 ? 's' : ''}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-normal">
                                    ({totalRames} rames au total)
                                  </div>
                                </td>
                                <td className="p-3.5 font-bold font-mono">
                                  <span className={report.raPieces < 5 ? 'text-rose-400 font-black' : 'text-cyan-400'}>
                                    {report.raPieces} pcs
                                  </span>
                                </td>
                                <td className="p-3.5 font-bold font-mono">
                                  <span className={report.rcPieces < 10 ? 'text-rose-400 font-black' : 'text-amber-400'}>
                                    {report.rcPieces} pcs
                                  </span>
                                </td>
                                <td className="p-3.5 text-slate-400 italic font-normal max-w-xs truncate" title={report.observation}>
                                  {report.observation || 'RAS'}
                                </td>
                                <td className="p-3.5 pr-5 text-right text-slate-300 font-mono font-bold">
                                  {report.sentAt || 'N/A'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

      </AnimatePresence>

      {/* PRINT-OPTIMIZED CSS */}
      <style>{`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }
          #sidebar, .no-print, button, form, select, input, #navbar, .relative, header, footer {
            display: none !important;
          }
          #logistics-module-root {
            margin: 0 !important;
            padding: 0 !important;
          }
          table {
            border: 1px solid #ddd !important;
            color: black !important;
          }
          th, td {
            border-bottom: 1px solid #ddd !important;
            color: black !important;
            padding: 8px !important;
          }
          h2, h3 {
            color: black !important;
          }
        }
      `}</style>

    </div>
  );
};
