import React, { useState, useMemo } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { 
  Receipt, 
  Plus, 
  Search, 
  TrendingUp, 
  AlertTriangle,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  Users,
  Activity,
  CheckCircle2,
  FileText,
  UserCheck,
  UserMinus,
  Clock,
  Briefcase,
  ChevronRight,
  Filter,
  Phone,
  PhoneCall,
  BarChart3,
  GitCompare,
  Percent,
  Upload,
  User,
  ShieldAlert,
  ArrowDownRight,
  ArrowUpRight,
  Trophy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SectorComparisonModule } from './SectorComparisonModule';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart, 
  Pie 
} from 'recharts';
import { UnifiedDebt, CommissionairePresenceRecord, PilotageStartDebt, PilotageDailyDebt } from '../types';
import { PilotageTableauDeBord, PilotageReference, PilotageSuiviQuotidien, PilotageComparateur } from './PilotageDebtSubTabs';

export const PilotageModule: React.FC = () => {
  const { 
    state, 
    addUnifiedDebt, 
    addPresenceRecord,
    addPilotageStartDebt,
    addPilotageDailyDebt,
    addAgency,
    currentRole,
    getFilteredAgencies,
    getFilteredItems,
    isReadOnly: globalReadOnly
  } = useBusinessState();

  const isSuperAdmin = currentRole === 'Super Administrateur' && !globalReadOnly;
  const isReadOnly = globalReadOnly || !isSuperAdmin;
  const isAdmin = !isReadOnly;

  const agencies = useMemo(() => getFilteredAgencies(), [state.agencies, getFilteredAgencies]);
  const debts = useMemo(() => getFilteredItems(state.debts || []), [state.debts, getFilteredItems]);
  const presences = useMemo(() => getFilteredItems(state.presences || []), [state.presences, getFilteredItems]);
  const pilotageStartDebts = useMemo(() => getFilteredItems(state.pilotageStartDebts || []), [state.pilotageStartDebts, getFilteredItems]);
  const pilotageDailyDebts = useMemo(() => getFilteredItems(state.pilotageDailyDebts || []), [state.pilotageDailyDebts, getFilteredItems]);

  const [activeTab, setActiveTab] = useState<'dettes' | 'presences' | 'gérants'>('dettes');

  // Sub-navigation for Dettes
  const [debtSubTab, setDebtSubTab] = useState<'reference' | 'suivi_quotidien' | 'tableau_de_bord' | 'comparateur' | 'comparatif_secteurs'>('tableau_de_bord');
  // Sub-navigation for Presences
  const [presenceSubTab, setPresenceSubTab] = useState<'saisie' | 'evolution' | 'igp' | 'classement' | 'comparatif_secteurs'>('saisie');

  // Common Search and Filters
  const [selectedAgencyFilter, setSelectedAgencyFilter] = useState<string>('all');
  const [selectedSectorFilter, setSelectedSectorFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Saisie Debt Form State
  const [debtAgencyId, setDebtAgencyId] = useState('');
  const [debtAmount, setDebtAmount] = useState<number>(0);
  const [debtCategory, setDebtCategory] = useState<'Dette officielle' | 'Dette en cours' | 'Mauvais billet' | 'Autre'>('Dette en cours');
  const [debtOrigin, setDebtOrigin] = useState<'Caisse d\'exploitation' | 'Autre'>('Caisse d\'exploitation');
  const [debtMotif, setDebtMotif] = useState('');
  const [debtObservations, setDebtObservations] = useState('');
  const [debtFileLabel, setDebtFileLabel] = useState('');
  const [debtFileSimulating, setDebtFileSimulating] = useState(false);
  const [debtFormSuccess, setDebtFormSuccess] = useState('');
  const [debtFormError, setDebtFormError] = useState('');

  // Reference (Départ du Mois) Form State
  const [refMonth, setRefMonth] = useState('Juillet 2026');
  const [refAgencyId, setRefAgencyId] = useState('');
  const [refAmount, setRefAmount] = useState<number>(0);
  const [refObservation, setRefObservation] = useState('');
  const [refSuccess, setRefSuccess] = useState('');
  const [refError, setRefError] = useState('');

  // Daily (Suivi Journalier) Form State
  const [dailyDate, setDailyDate] = useState<string>('2026-07-17');
  const [dailyMonth, setDailyMonth] = useState('Juillet 2026');
  const [dailyAgencyId, setDailyAgencyId] = useState('');
  const [dailyAmount, setDailyAmount] = useState<number>(0);
  const [dailyObservation, setDailyObservation] = useState('');
  const [dailySuccess, setDailySuccess] = useState('');
  const [dailyError, setDailyError] = useState('');

  // Selected agency computed info
  const selectedRefAgencyObj = useMemo(() => agencies.find(a => a.id === refAgencyId), [refAgencyId, agencies]);
  const selectedDailyAgencyObj = useMemo(() => agencies.find(a => a.id === dailyAgencyId), [dailyAgencyId, agencies]);

  // Selected Month for Pilotage BI analysis
  const [selectedMonth, setSelectedMonth] = useState<string>('Juillet 2026');

  // Compute summary stats for the selected month
  const pilotageStats = useMemo(() => {
    // Starting debts for selected month
    const monthStarts = pilotageStartDebts.filter(d => d.month === selectedMonth);
    const totalStartDebt = monthStarts.reduce((sum, d) => sum + d.amount, 0);

    // Get latest daily entry for each agency in this month
    const latestDailyMap: { [agencyId: string]: PilotageDailyDebt } = {};
    pilotageDailyDebts
      .filter(d => d.month === selectedMonth)
      .forEach(entry => {
        const existing = latestDailyMap[entry.agencyId];
        if (!existing || entry.date > existing.date || (entry.date === existing.date && new Date(entry.createdAt || '').getTime() > new Date(existing.createdAt || '').getTime())) {
          latestDailyMap[entry.agencyId] = entry;
        }
      });

    const latestDailyList = Object.values(latestDailyMap);
    const totalCurrentDebt = latestDailyList.reduce((sum, d) => sum + d.amount, 0);

    // Evolution percent
    let globalVariation = 0;
    if (totalStartDebt > 0) {
      globalVariation = ((totalCurrentDebt - totalStartDebt) / totalStartDebt) * 100;
    }

    // Sectors overview
    const sectorStats = {
      Patrick: { start: 0, current: 0 },
      Herman: { start: 0, current: 0 }
    };

    monthStarts.forEach(s => {
      const sec = s.sector === 'Patrick' ? 'Patrick' : 'Herman';
      sectorStats[sec].start += s.amount;
    });

    latestDailyList.forEach(c => {
      const sec = c.sector === 'Patrick' ? 'Patrick' : 'Herman';
      sectorStats[sec].current += c.amount;
    });

    // Alert counters: agencies with current > start (degradation)
    const alertAgencies: Array<{ agencyName: string; manager: string; sector: string; start: number; current: number; percent: number }> = [];
    const improvedAgencies: Array<{ agencyName: string; manager: string; sector: string; start: number; current: number; percent: number }> = [];

    // Detailed agency stats
    const detailedList = agencies.map(agency => {
      const startRecord = monthStarts.find(s => s.agencyId === agency.id);
      const startAmt = startRecord ? startRecord.amount : 0;
      const currentRecord = latestDailyMap[agency.id];
      const currentAmt = currentRecord ? currentRecord.amount : 0;

      let variation = 0;
      if (startAmt > 0) {
        variation = ((currentAmt - startAmt) / startAmt) * 100;
      }

      const item = {
        agencyId: agency.id,
        agencyName: agency.name,
        sector: agency.sector,
        manager: agency.manager,
        startAmount: startAmt,
        currentAmount: currentAmt,
        variation: parseFloat(variation.toFixed(1))
      };

      if (startAmt > 0) {
        if (variation > 0) {
          alertAgencies.push({
            agencyName: agency.name,
            manager: agency.manager,
            sector: agency.sector,
            start: startAmt,
            current: currentAmt,
            percent: parseFloat(variation.toFixed(1))
          });
        } else if (variation < 0) {
          improvedAgencies.push({
            agencyName: agency.name,
            manager: agency.manager,
            sector: agency.sector,
            start: startAmt,
            current: currentAmt,
            percent: parseFloat(variation.toFixed(1))
          });
        }
      }

      return item;
    });

    // Sort rankings
    const rankings = [...detailedList].filter(d => d.startAmount > 0).sort((a, b) => a.variation - b.variation);
    const topPerformers = rankings.slice(0, 5); // biggest decreases
    const worstPerformers = [...rankings].reverse().slice(0, 5); // biggest increases or smallest decreases

    return {
      totalStartDebt,
      totalCurrentDebt,
      globalVariation: parseFloat(globalVariation.toFixed(1)),
      sectorStats,
      alertAgencies: alertAgencies.sort((a, b) => b.percent - a.percent),
      improvedAgencies: improvedAgencies.sort((a, b) => a.percent - b.percent),
      detailedList,
      topPerformers,
      worstPerformers
    };
  }, [pilotageStartDebts, pilotageDailyDebts, selectedMonth, agencies]);

  // Saisie Presence Form State
  const [presAgencyId, setPresAgencyId] = useState('');
  const [presDate, setPresDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [presRealCount, setPresRealCount] = useState<number>(10);
  const [presPresentCount, setPresPresentCount] = useState<number>(10);
  const [presAbsentCount, setPresAbsentCount] = useState<number>(0);
  const [presLateCount, setPresLateCount] = useState<number>(0);
  const [presComments, setPresComments] = useState('');
  const [presFormSuccess, setPresFormSuccess] = useState('');
  const [presFormError, setPresFormError] = useState('');

  // New specific operational variables for absolute alignment with Suivi
  const [presToDeploy, setPresToDeploy] = useState<number>(0);
  const [presToRedeploy, setPresToRedeploy] = useState<number>(0);
  const [presToDeactivate, setPresToDeactivate] = useState<number>(0);
  const [presInactive, setPresInactive] = useState<number>(0);
  const [presLost, setPresLost] = useState<number>(0);
  const [presToActivate, setPresToActivate] = useState<number>(0);
  const [presBroken, setPresBroken] = useState<number>(0);

  // Comparateur state
  const [compAgencyIdA, setCompAgencyIdA] = useState('1'); // Mont Ngafula default
  const [compAgencyIdB, setCompAgencyIdB] = useState('10'); // UPN default

  // Agency Gérants Management & Planning State
  const [editingAgency, setEditingAgency] = useState<any | null>(null);
  const [editingPrincipal, setEditingPrincipal] = useState('');
  const [editingPhonePrincipal, setEditingPhonePrincipal] = useState('');
  const [editingAdjoint, setEditingAdjoint] = useState('');
  const [editingPhoneAdjoint, setEditingPhoneAdjoint] = useState('');
  const [editingRotation, setEditingRotation] = useState('');

  // Computed fields when selecting an agency in Debt Form
  const selectedDebtAgencyObj = useMemo(() => {
    return agencies.find(a => a.id === debtAgencyId);
  }, [debtAgencyId, agencies]);

  // Computed fields when selecting an agency in Presence Form
  const selectedPresAgencyObj = useMemo(() => {
    return agencies.find(a => a.id === presAgencyId);
  }, [presAgencyId, agencies]);

  // Auto-calculate absents dynamically using the 9-field formula:
  // Absences journalières = Total Logiciel − Connectés − À Déployer − À Redéployer − À Désactiver − Inactifs − Perdus − À Activer − Pannes
  const computedAbsents = useMemo(() => {
    return Math.max(0, presRealCount - presPresentCount - presToDeploy - presToRedeploy - presToDeactivate - presInactive - presLost - presToActivate - presBroken);
  }, [presRealCount, presPresentCount, presToDeploy, presToRedeploy, presToDeactivate, presInactive, presLost, presToActivate, presBroken]);

  const handleRealCountChange = (val: number) => {
    setPresRealCount(val);
    if (presPresentCount > val) setPresPresentCount(val);
  };

  const handlePresentCountChange = (val: number) => {
    if (val > presRealCount) val = presRealCount;
    setPresPresentCount(val);
  };

  // Simulated File Upload
  const handleSimulateUpload = () => {
    setDebtFileSimulating(true);
    setTimeout(() => {
      const randomId = Math.floor(1000 + Math.random() * 9000);
      setDebtFileLabel(`justificatif_dette_${randomId}.pdf`);
      setDebtFileSimulating(false);
    }, 1200);
  };

  // Submit Unified Debt Form
  const handleDebtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDebtFormSuccess('');
    setDebtFormError('');

    if (isReadOnly) {
      setDebtFormError("Accès restreint : vous êtes en mode Auditeur.");
      return;
    }

    if (!debtAgencyId) {
      setDebtFormError("Veuillez sélectionner une agence.");
      return;
    }

    if (debtAmount <= 0) {
      setDebtFormError("Le montant doit être strictement supérieur à 0 FC.");
      return;
    }

    if (!debtMotif.trim()) {
      setDebtFormError("Le motif précis de la dette est obligatoire.");
      return;
    }

    const targetAgency = agencies.find(a => a.id === debtAgencyId);
    if (!targetAgency) {
      setDebtFormError("Agence inconnue.");
      return;
    }

    const newDebt: UnifiedDebt = {
      id: `debt-u-${Date.now()}`,
      agencyId: targetAgency.id,
      agencyName: targetAgency.name,
      sector: targetAgency.sector,
      manager: targetAgency.manager,
      date: new Date().toISOString().split('T')[0],
      hour: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      amount: debtAmount,
      category: debtCategory,
      origin: debtOrigin,
      motif: debtMotif.trim(),
      observations: debtObservations.trim(),
      attachmentUrl: debtFileLabel ? `/uploads/${debtFileLabel}` : undefined,
      author: "Berthyl Mazambi (Admin)",
      createdAt: new Date().toISOString()
    };

    try {
      await addUnifiedDebt(newDebt);
      setDebtFormSuccess(`La dette de ${formatFC(debtAmount)} a été enregistrée de manière définitive.`);
      // Reset form fields
      setDebtAgencyId('');
      setDebtAmount(0);
      setDebtCategory('Dette en cours');
      setDebtOrigin('Caisse d\'exploitation');
      setDebtMotif('');
      setDebtObservations('');
      setDebtFileLabel('');
    } catch (err) {
      setDebtFormError("Erreur lors de la sauvegarde : " + String(err));
    }
  };

  // Submit Reference Starting Debt Form
  const handleRefSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRefSuccess('');
    setRefError('');

    if (isReadOnly) {
      setRefError("Accès restreint : vous êtes en mode Auditeur.");
      return;
    }

    if (!refAgencyId) {
      setRefError("Veuillez sélectionner une agence.");
      return;
    }

    if (refAmount < 0) {
      setRefError("Le montant ne peut pas être négatif.");
      return;
    }

    const agency = agencies.find(a => a.id === refAgencyId);
    if (!agency) {
      setRefError("Agence introuvable.");
      return;
    }

    const sector: 'Patrick' | 'Herman' = agency.sector as any;
    const managerProvincial = sector === 'Patrick' ? 'Patrick MUBIAYI' : 'Herman NKELA';

    const newRecord: PilotageStartDebt = {
      id: `ref-${refAgencyId}-${refMonth.replace(' ', '-')}-${Date.now()}`,
      month: refMonth,
      sector,
      manager: managerProvincial,
      agencyId: refAgencyId,
      agencyName: agency.name,
      amount: refAmount,
      registrationDate: new Date().toISOString().split('T')[0],
      observation: refObservation.trim(),
      createdAt: new Date().toISOString()
    };

    try {
      await addPilotageStartDebt(newRecord);
      setRefSuccess(`Dette départ du mois enregistrée avec succès pour ${agency.name} (${formatFC(refAmount)}).`);
      setRefAgencyId('');
      setRefAmount(0);
      setRefObservation('');
    } catch (err) {
      setRefError(`Erreur d'enregistrement : ${String(err)}`);
    }
  };

  // Submit Daily Tracker Debt Form
  const handleDailySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDailySuccess('');
    setDailyError('');

    if (isReadOnly) {
      setDailyError("Accès restreint : vous êtes en mode Auditeur.");
      return;
    }

    if (!dailyAgencyId) {
      setDailyError("Veuillez sélectionner une agence.");
      return;
    }

    if (dailyAmount < 0) {
      setDailyError("Le montant ne peut pas être négatif.");
      return;
    }

    const agency = agencies.find(a => a.id === dailyAgencyId);
    if (!agency) {
      setDailyError("Agence introuvable.");
      return;
    }

    const sector: 'Patrick' | 'Herman' = agency.sector as any;
    const managerProvincial = sector === 'Patrick' ? 'Patrick MUBIAYI' : 'Herman NKELA';

    const newRecord: PilotageDailyDebt = {
      id: `p-daily-${dailyAgencyId}-${dailyDate}-${Date.now()}`,
      date: dailyDate,
      month: dailyMonth,
      sector,
      manager: managerProvincial,
      agencyId: dailyAgencyId,
      agencyName: agency.name,
      amount: dailyAmount,
      observation: dailyObservation.trim(),
      createdAt: new Date().toISOString()
    };

    try {
      await addPilotageDailyDebt(newRecord);
      setDailySuccess(`Dette en cours journalière enregistrée avec succès pour ${agency.name} (${formatFC(dailyAmount)}).`);
      setDailyAgencyId('');
      setDailyAmount(0);
      setDailyObservation('');
    } catch (err) {
      setDailyError(`Erreur d'enregistrement : ${String(err)}`);
    }
  };

  // Submit Presence Form
  const handlePresenceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPresFormSuccess('');
    setPresFormError('');

    if (isReadOnly) {
      setPresFormError("Accès restreint : vous êtes en mode Auditeur.");
      return;
    }

    if (!presAgencyId) {
      setPresFormError("Veuillez sélectionner une agence.");
      return;
    }

    if (presRealCount <= 0) {
      setPresFormError("L'effectif réel doit être supérieur à 0.");
      return;
    }

    const sumAll = presPresentCount + presToDeploy + presToRedeploy + presToDeactivate + presInactive + presLost + presToActivate + presBroken;
    if (sumAll > presRealCount) {
      setPresFormError("La somme des commissionnaires affectés (Connectés + Déployer + ...) dépasse le Total Logiciel.");
      return;
    }

    const targetAgency = agencies.find(a => a.id === presAgencyId);
    if (!targetAgency) {
      setPresFormError("Agence inconnue.");
      return;
    }

    const newPresence: CommissionairePresenceRecord = {
      id: `pres-${Date.now()}`,
      agencyId: targetAgency.id,
      agencyName: targetAgency.name,
      sector: targetAgency.sector,
      date: presDate,
      realCount: presRealCount,
      presentCount: presPresentCount,
      absentCount: computedAbsents,
      lateCount: presLateCount,
      activeCount: presPresentCount,
      inactiveCount: presInactive,
      comments: presComments.trim(),
      manager: targetAgency.manager,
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

    try {
      await addPresenceRecord(newPresence);
      setPresFormSuccess(`Rapport de présence enregistré pour l'agence ${targetAgency.name} ! (Absences journalières calculées : ${computedAbsents})`);
      setPresAgencyId('');
      setPresComments('');
      setPresLateCount(0);
      setPresToDeploy(0);
      setPresToRedeploy(0);
      setPresToDeactivate(0);
      setPresInactive(0);
      setPresLost(0);
      setPresToActivate(0);
      setPresBroken(0);
    } catch (err) {
      setPresFormError("Erreur de sauvegarde : " + String(err));
    }
  };

  const handleSaveAgencyInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgency) return;
    
    const updatedAgency = {
      ...editingAgency,
      manager: editingPrincipal.trim(),
      phone: editingPhonePrincipal.trim(),
      managerAdjoint: editingAdjoint.trim(),
      phoneAdjoint: editingPhoneAdjoint.trim(),
      rotationSchedule: editingRotation.trim()
    };

    try {
      await addAgency(updatedAgency);
      setEditingAgency(null);
    } catch (err) {
      console.error("Save agency info error", err);
    }
  };

  // Computed Filters for list
  const filteredDebts = useMemo(() => {
    return debts.filter(d => {
      const matchAgency = selectedAgencyFilter === 'all' || d.agencyId === selectedAgencyFilter;
      const matchSector = selectedSectorFilter === 'all' || d.sector.toLowerCase() === selectedSectorFilter.toLowerCase();
      const matchSearch = searchTerm === '' || 
        d.agencyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.motif.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (d.observations && d.observations.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchAgency && matchSector && matchSearch;
    });
  }, [debts, selectedAgencyFilter, selectedSectorFilter, searchTerm]);

  const filteredPresences = useMemo(() => {
    return presences.filter(p => {
      const matchAgency = selectedAgencyFilter === 'all' || p.agencyId === selectedAgencyFilter;
      const matchSector = selectedSectorFilter === 'all' || p.sector.toLowerCase() === selectedSectorFilter.toLowerCase();
      const matchSearch = searchTerm === '' || 
        p.agencyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.comments && p.comments.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchAgency && matchSector && matchSearch;
    });
  }, [presences, selectedAgencyFilter, selectedSectorFilter, searchTerm]);

  // Aggregate stats for Debt Evolution
  const debtEvolutionData = useMemo(() => {
    // Group debts by date
    const groups: { [date: string]: number } = {};
    // Seed with last 7 days to avoid empty chart
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      groups[dateStr] = 0;
    }

    filteredDebts.forEach(d => {
      if (groups[d.date] !== undefined) {
        groups[d.date] += d.amount;
      } else {
        groups[d.date] = d.amount;
      }
    });

    return Object.keys(groups).sort().map(key => ({
      date: key.substring(5), // MM-DD
      "Montant Dette": groups[key]
    }));
  }, [filteredDebts]);

  // Rank Agencies by total debt (Top 5 & Flop 5) - Module 3
  const agencyDebtRankings = useMemo(() => {
    const map: { [id: string]: { name: string; sector: string; amount: number } } = {};
    agencies.forEach(a => {
      map[a.id] = { name: a.name, sector: a.sector, amount: 0 };
    });

    debts.forEach(d => {
      if (map[d.agencyId]) {
        map[d.agencyId].amount += d.amount;
      }
    });

    return Object.keys(map).map(id => ({
      id,
      ...map[id]
    })).sort((a, b) => b.amount - a.amount);
  }, [debts, agencies]);

  const top5Debts = useMemo(() => agencyDebtRankings.slice(0, 5), [agencyDebtRankings]);
  const flop5Debts = useMemo(() => {
    // Filters out agencies with 0 debt if we want actual flops, or just return lowest
    return [...agencyDebtRankings].reverse().slice(0, 5);
  }, [agencyDebtRankings]);

  // Rank Agencies by attendance rate - Module 7
  const agencyPresenceRankings = useMemo(() => {
    const map: { [id: string]: { name: string; sector: string; totalReal: number; totalPresent: number; totalLate: number; count: number } } = {};
    agencies.forEach(a => {
      map[a.id] = { name: a.name, sector: a.sector, totalReal: 0, totalPresent: 0, totalLate: 0, count: 0 };
    });

    presences.forEach(p => {
      if (map[p.agencyId]) {
        map[p.agencyId].totalReal += p.realCount;
        map[p.agencyId].totalPresent += p.presentCount;
        map[p.agencyId].totalLate += p.lateCount;
        map[p.agencyId].count += 1;
      }
    });

    return Object.keys(map).map(id => {
      const data = map[id];
      const rate = data.totalReal > 0 ? (data.totalPresent / data.totalReal) * 100 : 100;
      return {
        id,
        name: data.name,
        sector: data.sector,
        presentRate: parseFloat(rate.toFixed(1)),
        avgLate: data.count > 0 ? parseFloat((data.totalLate / data.count).toFixed(1)) : 0,
        submissionsCount: data.count
      };
    }).sort((a, b) => b.presentRate - a.presentRate);
  }, [presences, agencies]);

  const top5Presences = useMemo(() => agencyPresenceRankings.slice(0, 5), [agencyPresenceRankings]);
  const flop5Presences = useMemo(() => [...agencyPresenceRankings].reverse().slice(0, 5), [agencyPresenceRankings]);

  // Comparative data between two chosen agencies (Module 4)
  const comparatorData = useMemo(() => {
    const agencyA = agencies.find(a => a.id === compAgencyIdA);
    const agencyB = agencies.find(a => a.id === compAgencyIdB);

    if (!agencyA || !agencyB) return null;

    const getAgencyStats = (id: string) => {
      const agencyDebts = debts.filter(d => d.agencyId === id);
      const totalDebt = agencyDebts.reduce((sum, d) => sum + d.amount, 0);
      const officialDebt = agencyDebts.filter(d => d.category === 'Dette officielle').reduce((sum, d) => sum + d.amount, 0);
      const currentDebt = agencyDebts.filter(d => d.category === 'Dette en cours').reduce((sum, d) => sum + d.amount, 0);
      const badBillsVal = agencyDebts.filter(d => d.category === 'Mauvais billet').reduce((sum, d) => sum + d.amount, 0);

      const agencyPresences = presences.filter(p => p.agencyId === id);
      const totalReal = agencyPresences.reduce((sum, p) => sum + p.realCount, 0);
      const totalPresent = agencyPresences.reduce((sum, p) => sum + p.presentCount, 0);
      const presenceRate = totalReal > 0 ? (totalPresent / totalReal) * 100 : 100;

      return {
        totalDebt,
        officialDebt,
        currentDebt,
        badBillsVal,
        presenceRate: parseFloat(presenceRate.toFixed(1)),
        countSubmissions: agencyPresences.length
      };
    };

    return {
      agencyA: {
        name: agencyA.name,
        sector: agencyA.sector,
        manager: agencyA.manager,
        ...getAgencyStats(compAgencyIdA)
      },
      agencyB: {
        name: agencyB.name,
        sector: agencyB.sector,
        manager: agencyB.manager,
        ...getAgencyStats(compAgencyIdB)
      }
    };
  }, [compAgencyIdA, compAgencyIdB, debts, presences, agencies]);

  // Presence evolution stats for chart (Module 6)
  const presenceEvolutionData = useMemo(() => {
    // Group presence rate by date
    const dateGroups: { [date: string]: { present: number; real: number } } = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dateGroups[dateStr] = { present: 0, real: 0 };
    }

    filteredPresences.forEach(p => {
      if (dateGroups[p.date] !== undefined) {
        dateGroups[p.date].present += p.presentCount;
        dateGroups[p.date].real += p.realCount;
      } else {
        dateGroups[p.date] = { present: p.presentCount, real: p.realCount };
      }
    });

    return Object.keys(dateGroups).sort().map(key => {
      const item = dateGroups[key];
      const rate = item.real > 0 ? (item.present / item.real) * 100 : 100;
      return {
        date: key.substring(5),
        "Taux de Présence (%)": parseFloat(rate.toFixed(1))
      };
    });
  }, [filteredPresences]);

  // IGP (Indice Global de Performance) Dashboard 3 Computations
  const agencyIgpData = useMemo(() => {
    const monthStarts = pilotageStartDebts.filter(d => d.month === selectedMonth);
    const latestDailyMap: { [agencyId: string]: number } = {};
    
    pilotageDailyDebts
      .filter(d => d.month === selectedMonth)
      .forEach(entry => {
        latestDailyMap[entry.agencyId] = entry.amount;
      });

    return agencies.map(agency => {
      // 1. Debt score calculation
      const startRecord = monthStarts.find(s => s.agencyId === agency.id);
      const startAmt = startRecord ? startRecord.amount : 0;
      const currentAmt = latestDailyMap[agency.id] !== undefined ? latestDailyMap[agency.id] : 0;
      
      let debtScore = 100;
      if (startAmt > 0) {
        const debtReductionPercent = (startAmt - currentAmt) / startAmt;
        debtScore = Math.max(0, Math.min(100, 100 + (debtReductionPercent * 100)));
      } else if (currentAmt > 0) {
        debtScore = 50;
      }

      // 2. Presence score calculation
      const presenceRecord = agencyPresenceRankings.find(p => p.id === agency.id);
      const presenceScore = presenceRecord ? presenceRecord.presentRate : 100;

      // 3. IGP calculation (Weighted: 50% Debt, 50% Presence)
      const igp = parseFloat(((debtScore * 0.5) + (presenceScore * 0.5)).toFixed(1));

      return {
        id: agency.id,
        name: agency.name,
        sector: agency.sector,
        manager: agency.manager,
        debtScore: parseFloat(debtScore.toFixed(1)),
        presenceScore: parseFloat(presenceScore.toFixed(1)),
        igp,
        startAmt,
        currentAmt
      };
    });
  }, [agencies, pilotageStartDebts, pilotageDailyDebts, selectedMonth, agencyPresenceRankings]);

  const globalIgpAvg = useMemo(() => {
    if (agencyIgpData.length === 0) return 0;
    const sum = agencyIgpData.reduce((acc, val) => acc + val.igp, 0);
    return parseFloat((sum / agencyIgpData.length).toFixed(1));
  }, [agencyIgpData]);

  const top5Igp = useMemo(() => {
    return [...agencyIgpData].sort((a, b) => b.igp - a.igp).slice(0, 5);
  }, [agencyIgpData]);

  const flop5Igp = useMemo(() => {
    return [...agencyIgpData].sort((a, b) => a.igp - b.igp).slice(0, 5);
  }, [agencyIgpData]);

  return (
    <div className="space-y-6" id="pilotage-wrapper">
      {/* Module Title Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-bold px-3 py-1 rounded-full uppercase tracking-widest font-mono">
              Enterprise Control
            </span>
            <h1 className="font-sans font-extrabold text-3xl text-white tracking-tight mt-3">
              Pilotage Opérationnel
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-xl font-sans">
              Enregistrement et monitoring stratégique en temps réel des engagements financiers et de la présence des commissionnaires sur les 22 succursales.
            </p>
          </div>
          
          {/* Main Tabs */}
          <div className="flex bg-slate-950/60 p-1.5 rounded-2xl border border-slate-800 self-start md:self-auto shrink-0 flex-wrap gap-1">
            <button
              onClick={() => setActiveTab('dettes')}
              className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'dettes' 
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-lg' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Analyse des Dettes</span>
            </button>
            <button
              onClick={() => setActiveTab('presences')}
              className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'presences' 
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-lg' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Présences Commissionnaires</span>
            </button>
            <button
              onClick={() => setActiveTab('gérants')}
              className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'gérants' 
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-lg' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Management des Agences</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Context Section */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Navigation Sidebar panel for current active tab */}
        <div className="lg:col-span-1 space-y-3">
          <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block mb-3 px-3">
              Sections de Pilotage
            </span>
            {activeTab === 'dettes' ? (
              <>
                <button
                  onClick={() => setDebtSubTab('tableau_de_bord')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    debtSubTab === 'tableau_de_bord' 
                      ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><BarChart3 className="w-4 h-4 text-amber-500" /> Tableau de Bord BI</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDebtSubTab('reference')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    debtSubTab === 'reference' 
                      ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><Calendar className="w-4 h-4 text-amber-500" /> Départ du Mois (Réf.)</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDebtSubTab('suivi_quotidien')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    debtSubTab === 'suivi_quotidien' 
                      ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><Plus className="w-4 h-4 text-amber-500" /> Suivi Quotidien</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDebtSubTab('comparateur')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    debtSubTab === 'comparateur' 
                      ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><GitCompare className="w-4 h-4 text-amber-500" /> Comparateur Inter-Agences</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDebtSubTab('comparatif_secteurs')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    debtSubTab === 'comparatif_secteurs' 
                      ? 'bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-500" /> Palmarès de Secteurs</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : activeTab === 'presences' ? (
              <>
                <button
                  onClick={() => setPresenceSubTab('saisie')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    presenceSubTab === 'saisie' 
                      ? 'bg-slate-950 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><Plus className="w-4 h-4 text-indigo-500" /> Saisie Présences</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPresenceSubTab('evolution')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    presenceSubTab === 'evolution' 
                      ? 'bg-slate-950 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-indigo-500" /> Courbes d'Assiduité</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPresenceSubTab('igp')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    presenceSubTab === 'igp' 
                      ? 'bg-slate-950 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><Activity className="w-4 h-4 text-indigo-500" /> Indice Global (IGP)</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPresenceSubTab('classement')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    presenceSubTab === 'classement' 
                      ? 'bg-slate-950 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><BarChart3 className="w-4 h-4 text-indigo-500" /> Classement Présences</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPresenceSubTab('comparatif_secteurs')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${
                    presenceSubTab === 'comparatif_secteurs' 
                      ? 'bg-slate-950 text-white shadow-md' 
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2"><Trophy className="w-4 h-4 text-indigo-500" /> Palmarès de Secteurs</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <button
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-900 to-indigo-950 text-white shadow-md transition-all"
                >
                  <span className="flex items-center gap-2"><Building2 className="w-4 h-4 text-cyan-400" /> Liste des Gérants</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {/* Quick Statistics Summary Card */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-md border border-slate-800">
            <span className="text-[10px] font-mono font-bold text-cyan-400 tracking-wider uppercase">Résumé Global</span>
            {activeTab === 'dettes' ? (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-slate-400 text-[11px]">Dettes Cumulées</p>
                  <p className="text-xl font-bold font-mono tracking-tight text-white">
                    {formatFC(debts.reduce((sum, d) => sum + d.amount, 0))}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-[11px]">Nombre d'enregistrements</p>
                  <p className="text-lg font-bold text-white">{debts.length}</p>
                </div>
                <div className="bg-slate-800/40 rounded-xl p-3 border border-slate-800 flex items-center gap-2 text-xs text-slate-300">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Seuils critiques d'exploitation surveillés.</span>
                </div>
              </div>
            ) : activeTab === 'presences' ? (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-slate-400 text-[11px]">Submissions Présences</p>
                  <p className="text-lg font-bold font-mono text-white">{presences.length}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[11px]">Moyenne Taux Présence</p>
                  <p className="text-2xl font-black text-emerald-400">
                    {useMemo(() => {
                      const totalReal = presences.reduce((sum, p) => sum + p.realCount, 0);
                      const totalPres = presences.reduce((sum, p) => sum + p.presentCount, 0);
                      return totalReal > 0 ? ((totalPres / totalReal) * 100).toFixed(1) + '%' : '100%';
                    }, [presences])}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-slate-400 text-[11px]">Total Succursales</p>
                  <p className="text-2xl font-black text-cyan-400">22 Agences</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[11px]">Managers Actifs</p>
                  <p className="text-base font-bold text-white">44 Gérants Configurés</p>
                  <span className="text-[10px] text-slate-400 block mt-1">(22 Principaux, 22 Adjoints)</span>
                </div>
                <div className="border-t border-slate-800 pt-3 mt-3 space-y-2 text-[11px] text-slate-300">
                  <div className="flex justify-between">
                    <span>Secteur 1 (Patrick) :</span>
                    <span className="font-bold text-cyan-400">10 Agences</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Secteur 2 (Herman) :</span>
                    <span className="font-bold text-indigo-400">12 Agences</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Inner Tab Content Panel */}
        <div className="lg:col-span-3 space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === 'dettes' && (
              <motion.div
                key="dettes-wrapper"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                {debtSubTab === 'tableau_de_bord' && (
                  <PilotageTableauDeBord 
                    selectedMonth={selectedMonth}
                    setSelectedMonth={setSelectedMonth}
                    pilotageStats={pilotageStats}
                  />
                )}

                {debtSubTab === 'reference' && (
                  <PilotageReference 
                    refMonth={refMonth}
                    setRefMonth={setRefMonth}
                    refAgencyId={refAgencyId}
                    setRefAgencyId={setRefAgencyId}
                    refAmount={refAmount}
                    setRefAmount={setRefAmount}
                    refObservation={refObservation}
                    setRefObservation={setRefObservation}
                    refSuccess={refSuccess}
                    refError={refError}
                    handleRefSubmit={handleRefSubmit}
                    selectedMonth={selectedMonth}
                    isReadOnly={isReadOnly}
                    agencies={agencies}
                    pilotageStartDebts={pilotageStartDebts}
                    selectedRefAgencyObj={selectedRefAgencyObj}
                  />
                )}

                {debtSubTab === 'suivi_quotidien' && (
                  <PilotageSuiviQuotidien 
                    dailyDate={dailyDate}
                    setDailyDate={setDailyDate}
                    dailyMonth={dailyMonth}
                    setDailyMonth={setDailyMonth}
                    dailyAgencyId={dailyAgencyId}
                    setDailyAgencyId={setDailyAgencyId}
                    dailyAmount={dailyAmount}
                    setDailyAmount={setDailyAmount}
                    dailyObservation={dailyObservation}
                    setDailyObservation={setDailyObservation}
                    dailySuccess={dailySuccess}
                    dailyError={dailyError}
                    handleDailySubmit={handleDailySubmit}
                    selectedMonth={selectedMonth}
                    isReadOnly={isReadOnly}
                    agencies={agencies}
                    pilotageDailyDebts={pilotageDailyDebts}
                    pilotageStartDebts={pilotageStartDebts}
                    selectedDailyAgencyObj={selectedDailyAgencyObj}
                  />
                )}

                {debtSubTab === 'comparateur' && (
                  <PilotageComparateur 
                    compAgencyIdA={compAgencyIdA}
                    setCompAgencyIdA={setCompAgencyIdA}
                    compAgencyIdB={compAgencyIdB}
                    setCompAgencyIdB={setCompAgencyIdB}
                    agencies={agencies}
                    pilotageStats={pilotageStats}
                  />
                )}

                {debtSubTab === 'comparatif_secteurs' && (
                  <SectorComparisonModule type="dettes" />
                )}

                {/* SUB TAB 1: SAISIE DETTE */}
                {debtSubTab === ( 'saisie' as any ) && (
                  <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                    {/* Form panel */}
                    <div className="xl:col-span-3 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
                        <div className="p-2.5 bg-cyan-50 text-cyan-600 rounded-xl">
                          <Plus className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="font-sans font-bold text-base text-slate-900">Nouvel Enregistrement de Dette</h2>
                          <p className="text-xs text-slate-400">Enregistrement définitif sécurisé lié à l'agence et historisé.</p>
                        </div>
                      </div>

                      {debtFormSuccess && (
                        <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          <span>{debtFormSuccess}</span>
                        </div>
                      )}

                      {debtFormError && (
                        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
                          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                          <span>{debtFormError}</span>
                        </div>
                      )}

                      <form onSubmit={handleDebtSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Agency selection */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500">Agence Concernée <span className="text-red-500">*</span></label>
                            <select
                              value={debtAgencyId}
                              onChange={(e) => setDebtAgencyId(e.target.value)}
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-cyan-500 transition-colors"
                            >
                              <option value="">-- Choisir une agence --</option>
                              {agencies.map(a => (
                                <option key={a.id} value={a.id}>{a.name}</option>
                              ))}
                            </select>
                          </div>

                          {/* Computed Sector / Manager info */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-400">Secteur / Gérant d'agence (Auto)</label>
                            <div className="bg-slate-100/60 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-500 font-mono flex flex-col justify-center h-[42px]">
                              {selectedDebtAgencyObj ? (
                                <div className="flex justify-between">
                                  <span>Secteur: <strong className="text-slate-700">{selectedDebtAgencyObj.sector}</strong></span>
                                  <span>Gérant: <strong className="text-slate-700">{selectedDebtAgencyObj.manager}</strong></span>
                                </div>
                              ) : (
                                <span className="italic">Sélectionnez une agence...</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Amount */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500">Montant de la Dette (FC) <span className="text-red-500">*</span></label>
                            <input
                              type="number"
                              value={debtAmount || ''}
                              onChange={(e) => setDebtAmount(Number(e.target.value))}
                              placeholder="Entrez le montant en FC"
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold font-mono text-slate-700 focus:outline-none focus:border-cyan-500"
                            />
                          </div>

                          {/* Category selection */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500">Catégorie de dette <span className="text-red-500">*</span></label>
                            <select
                              value={debtCategory}
                              onChange={(e) => setDebtCategory(e.target.value as any)}
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-cyan-500"
                            >
                              <option value="Dette officielle">Dette officielle</option>
                              <option value="Dette en cours">Dette en cours</option>
                              <option value="Mauvais billet">Mauvais billet</option>
                              <option value="Autre">Autre</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Origin selection */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500">Origine de la dette <span className="text-red-500">*</span></label>
                            <select
                              value={debtOrigin}
                              onChange={(e) => setDebtOrigin(e.target.value as any)}
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-cyan-500"
                            >
                              <option value="Caisse d'exploitation">Caisse d'exploitation</option>
                              <option value="Autre">Autre</option>
                            </select>
                          </div>

                          {/* Motifs */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500">Motif précis de la dette <span className="text-red-500">*</span></label>
                            <input
                              type="text"
                              value={debtMotif}
                              onChange={(e) => setDebtMotif(e.target.value)}
                              placeholder="Achat non-autorisé, écart de caisse, faux billets..."
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                        </div>

                        {/* Detailed Observations */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-bold text-slate-500">Observations / Explications détaillées</label>
                          <textarea
                            value={debtObservations}
                            onChange={(e) => setDebtObservations(e.target.value)}
                            placeholder="Veuillez détailler les circonstances de la dette ou les modalités de remboursement fixées..."
                            rows={3}
                            className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 focus:outline-none focus:border-cyan-500"
                          />
                        </div>

                        {/* Simulated attachment */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-bold text-slate-500">Pièce jointe (Justificatif)</label>
                          <div className="border border-dashed border-slate-200 bg-slate-50 rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2">
                            {debtFileSimulating ? (
                              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                                <span className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
                                <span>Génération du justificatif...</span>
                              </div>
                            ) : debtFileLabel ? (
                              <div className="flex items-center gap-2.5 bg-indigo-50 text-indigo-700 py-1.5 px-3.5 rounded-xl text-xs font-semibold border border-indigo-100">
                                <FileText className="w-4 h-4 text-indigo-600" />
                                <span>{debtFileLabel}</span>
                                <button type="button" onClick={() => setDebtFileLabel('')} className="text-red-500 hover:text-red-700 ml-1 font-bold">×</button>
                              </div>
                            ) : (
                              <>
                                <Upload className="w-5 h-5 text-slate-400" />
                                <p className="text-[11px] text-slate-400">Sélectionnez ou déposez votre fichier justificatif</p>
                                <button
                                  type="button"
                                  onClick={handleSimulateUpload}
                                  className="text-[10px] font-bold bg-slate-900 text-white rounded-lg px-3 py-1.5 hover:bg-slate-800 cursor-pointer"
                                >
                                  Simuler Attachement PDF
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-gradient-to-r from-slate-900 to-indigo-950 text-white font-bold text-xs uppercase tracking-wider py-3.5 rounded-xl hover:from-slate-800 hover:to-indigo-900 transition-all cursor-pointer shadow-md"
                        >
                          Enregistrer la Dette
                        </button>
                      </form>
                    </div>

                    {/* Historical List Panel */}
                    <div className="xl:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-[650px]">
                      <div className="border-b border-slate-100 pb-3 mb-4 shrink-0">
                        <h3 className="font-sans font-bold text-sm text-slate-900">Historique des Saisies</h3>
                        <p className="text-[11px] text-slate-400">Dernières d'engagements enregistrées</p>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
                        {debts.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                            <Receipt className="w-10 h-10 text-slate-200 mb-2" />
                            <p className="text-xs">Aucune dette dans la base unifiée.</p>
                          </div>
                        ) : (
                          debts.map(d => (
                            <div key={d.id} className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-all space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{d.agencyName}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{d.sector} • {d.manager}</p>
                                </div>
                                <span className="font-mono text-xs font-bold text-slate-900 text-right">{formatFC(d.amount)}</span>
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 font-sans border-t border-slate-100 pt-2">
                                <span className="bg-slate-100 px-2 py-0.5 rounded-full font-semibold">{d.category}</span>
                                <span className="font-mono">{d.date} {d.hour}</span>
                              </div>
                              <p className="text-[11px] text-slate-600 line-clamp-1 italic">"{d.motif}"</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB TAB 2: EVOLUTION */}
                {debtSubTab === ( 'evolution' as any ) && (
                  <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-6">
                    <div>
                      <h2 className="font-sans font-bold text-base text-slate-900">Analyse Graphique de l'Évolution des Dettes</h2>
                      <p className="text-xs text-slate-400">Analyse journalière et tendances des nouveaux engagements financiers.</p>
                    </div>

                    <div className="h-[350px] w-full bg-slate-50 rounded-2xl p-4 border border-slate-100">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={debtEvolutionData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} />
                          <Tooltip formatter={(value) => [formatFC(value as number), "Dette"]} />
                          <Line type="monotone" dataKey="Montant Dette" stroke="#06b6d4" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Filter and Table list */}
                    <div className="space-y-4">
                      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
                        <div className="flex gap-2 items-center bg-slate-100 p-1 rounded-xl w-full md:w-auto">
                          <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-transparent border-none text-xs focus:outline-none px-3 py-1.5 w-full md:w-64 font-sans font-medium"
                          />
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                            <Filter className="w-4 h-4" />
                            <span>Secteur:</span>
                          </div>
                          <select
                            value={selectedSectorFilter}
                            onChange={(e) => setSelectedSectorFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-600 focus:outline-none font-sans"
                          >
                            <option value="all">Tous les secteurs</option>
                            <option value="Patrick">Secteur Patrick</option>
                            <option value="Herman">Secteur Herman</option>
                          </select>
                        </div>
                      </div>

                      {/* Unified Debt List table */}
                      <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 font-mono">
                              <th className="p-4">Date / Heure</th>
                              <th className="p-4">Agence</th>
                              <th className="p-4">Secteur</th>
                              <th className="p-4">Catégorie</th>
                              <th className="p-4">Motif Précis</th>
                              <th className="p-4">Pièce Jointe</th>
                              <th className="p-4 text-right">Montant</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50 text-xs text-slate-600 font-sans">
                            {filteredDebts.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="p-8 text-center text-slate-400 font-medium">Aucune dette trouvée.</td>
                              </tr>
                            ) : (
                              filteredDebts.map(d => (
                                <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="p-4 font-mono text-[11px] whitespace-nowrap">{d.date} {d.hour}</td>
                                  <td className="p-4 font-bold text-slate-900">{d.agencyName}</td>
                                  <td className="p-4 uppercase font-semibold text-slate-400 text-[10px]">{d.sector}</td>
                                  <td className="p-4">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      d.category === 'Dette officielle' ? 'bg-red-50 text-red-600 border border-red-100' :
                                      d.category === 'Dette en cours' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                                      d.category === 'Mauvais billet' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                                      'bg-slate-100 text-slate-600'
                                    }`}>
                                      {d.category}
                                    </span>
                                  </td>
                                  <td className="p-4 italic text-slate-500 max-w-xs truncate" title={d.motif}>"{d.motif}"</td>
                                  <td className="p-4">
                                    {d.attachmentUrl ? (
                                      <span className="inline-flex items-center gap-1 bg-cyan-50 text-cyan-700 py-0.5 px-2 rounded-md text-[10px] font-bold border border-cyan-100">
                                        <FileText className="w-3 h-3" /> Justificatif
                                      </span>
                                    ) : <span className="text-slate-300 italic text-[10px]">Aucune</span>}
                                  </td>
                                  <td className="p-4 text-right font-bold font-mono text-slate-900">{formatFC(d.amount)}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB TAB 3: CLASSEMENT */}
                {debtSubTab === ( 'classement' as any ) && (
                  <div className="space-y-6">
                    {/* Top 5 / Flop 5 layout */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Top 5 highest debt exposures */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-4">
                          <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                            <ShieldAlert className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900">TOP 5 - Expositions Critiques</h3>
                            <p className="text-[11px] text-slate-400">Agences avec le plus de dettes cumulées</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {top5Debts.map((item, idx) => (
                            <div key={item.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50/50 rounded-xl">
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{item.sector}</p>
                                </div>
                              </div>
                              <span className="font-mono text-xs font-black text-rose-600">{formatFC(item.amount)}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Lowest debt exposures */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-4">
                          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900 font-sans">FLOP 5 - Sûreté Opérationnelle</h3>
                            <p className="text-[11px] text-slate-400">Agences avec l'exposition minimale aux dettes</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {flop5Debts.map((item, idx) => (
                            <div key={item.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50/50 rounded-xl">
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 font-mono text-xs font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{item.sector}</p>
                                </div>
                              </div>
                              <span className="font-mono text-xs font-black text-emerald-600">{formatFC(item.amount)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Full Rankings Chart List */}
                    <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                      <h3 className="font-sans font-bold text-sm text-slate-900 mb-4">Distribution Globale des Dettes par Succursale</h3>
                      <div className="h-[400px] w-full bg-slate-50 rounded-2xl p-4 border border-slate-100">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={agencyDebtRankings} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                            <XAxis type="number" stroke="#94a3b8" fontSize={10} tickFormatter={(v) => `${v / 1000000}M`} />
                            <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={9} width={90} />
                            <Tooltip formatter={(value) => [formatFC(value as number), "Encours"]} />
                            <Bar dataKey="amount" fill="#6366f1" radius={[0, 4, 4, 0]}>
                              {agencyDebtRankings.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.amount > 1000000 ? '#f43f5e' : entry.amount > 500000 ? '#f59e0b' : '#3b82f6'} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB TAB 4: COMPARATEUR */}
                {debtSubTab === 'comparateur' && (
                  <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-6">
                    <div>
                      <h2 className="font-sans font-bold text-base text-slate-900">Comparateur Dynamique Inter-Agences</h2>
                      <p className="text-xs text-slate-400">Sélectionnez deux succursales pour comparer leurs indicateurs financiers et de présence.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      {/* Selection A */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-500">Succursale A</label>
                        <select
                          value={compAgencyIdA}
                          onChange={(e) => setCompAgencyIdA(e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
                        >
                          {agencies.map(a => (
                            <option key={a.id} value={a.id}>{a.name} ({a.sector})</option>
                          ))}
                        </select>
                      </div>

                      {/* Selection B */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-bold text-slate-500">Succursale B</label>
                        <select
                          value={compAgencyIdB}
                          onChange={(e) => setCompAgencyIdB(e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 focus:outline-none"
                        >
                          {agencies.map(a => (
                            <option key={a.id} value={a.id}>{a.name} ({a.sector})</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {comparatorData ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                        {/* Column A */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 flex flex-col gap-4 text-center">
                          <span className="text-[10px] bg-cyan-100 text-cyan-800 font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider self-center">
                            {comparatorData.agencyA.sector}
                          </span>
                          <div>
                            <h4 className="font-sans font-black text-lg text-slate-900 leading-tight">{comparatorData.agencyA.name}</h4>
                            <p className="text-[11px] text-slate-400 mt-1">Gérant: {comparatorData.agencyA.manager}</p>
                          </div>
                          
                          <div className="border-t border-slate-200/60 pt-4 space-y-3.5">
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase">Encours Total Dettes</p>
                              <p className="font-mono text-base font-black text-slate-900 mt-0.5">{formatFC(comparatorData.agencyA.totalDebt)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase">Dette Officielle</p>
                              <p className="font-mono text-sm font-semibold text-slate-700 mt-0.5">{formatFC(comparatorData.agencyA.officialDebt)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase">Dette en cours</p>
                              <p className="font-mono text-sm font-semibold text-slate-700 mt-0.5">{formatFC(comparatorData.agencyA.currentDebt)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase">Mauvais billets</p>
                              <p className="font-mono text-sm font-semibold text-slate-700 mt-0.5">{formatFC(comparatorData.agencyA.badBillsVal)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase">Présence Commissionnaires</p>
                              <p className="font-bold text-lg text-emerald-500 mt-0.5">{comparatorData.agencyA.presenceRate}%</p>
                            </div>
                          </div>
                        </div>

                        {/* Mid Indicator Labels */}
                        <div className="hidden md:flex flex-col justify-center gap-14 text-center font-mono text-[10px] font-bold text-slate-400 uppercase py-6 pt-16">
                          <div>Agence / Gérant</div>
                          <div>Encours de dettes cumulé</div>
                          <div>Dette Officielle Enregistrée</div>
                          <div>Dette d'exploitation courante</div>
                          <div>Mauvais billets rejetés</div>
                          <div>Présence des commissionnaires</div>
                        </div>

                        {/* Column B */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 flex flex-col gap-4 text-center">
                          <span className="text-[10px] bg-indigo-100 text-indigo-800 font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider self-center">
                            {comparatorData.agencyB.sector}
                          </span>
                          <div>
                            <h4 className="font-sans font-black text-lg text-slate-900 leading-tight">{comparatorData.agencyB.name}</h4>
                            <p className="text-[11px] text-slate-400 mt-1">Gérant: {comparatorData.agencyB.manager}</p>
                          </div>
                          
                          <div className="border-t border-slate-200/60 pt-4 space-y-3.5">
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase md:hidden">Encours Total Dettes</p>
                              <p className="font-mono text-base font-black text-slate-900 mt-0.5">{formatFC(comparatorData.agencyB.totalDebt)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase md:hidden">Dette Officielle</p>
                              <p className="font-mono text-sm font-semibold text-slate-700 mt-0.5">{formatFC(comparatorData.agencyB.officialDebt)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase md:hidden">Dette en cours</p>
                              <p className="font-mono text-sm font-semibold text-slate-700 mt-0.5">{formatFC(comparatorData.agencyB.currentDebt)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase md:hidden">Mauvais billets</p>
                              <p className="font-mono text-sm font-semibold text-slate-700 mt-0.5">{formatFC(comparatorData.agencyB.badBillsVal)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-slate-400 font-bold uppercase md:hidden">Présence Commissionnaires</p>
                              <p className="font-bold text-lg text-emerald-500 mt-0.5">{comparatorData.agencyB.presenceRate}%</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-8 text-center text-slate-400 font-medium">Sélections incorrectes pour le comparateur.</div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'presences' && (
              <motion.div
                key="presences-wrapper"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-6"
              >
                {/* SUB TAB 1: SAISIE PRESENCE */}
                {presenceSubTab === 'saisie' && (
                  <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                    {/* Input form */}
                    <div className="xl:col-span-3 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                      <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
                        <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="font-sans font-bold text-base text-slate-900">Rapport journalier de Présences</h2>
                          <p className="text-xs text-slate-400">Enregistrement de la feuille d'appel des commissionnaires.</p>
                        </div>
                      </div>

                      {presFormSuccess && (
                        <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          <span>{presFormSuccess}</span>
                        </div>
                      )}

                      {presFormError && (
                        <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2.5">
                          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                          <span>{presFormError}</span>
                        </div>
                      )}

                      <form onSubmit={handlePresenceSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Agency */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500">Agence Ciblée <span className="text-red-500">*</span></label>
                            <select
                              value={presAgencyId}
                              onChange={(e) => setPresAgencyId(e.target.value)}
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                            >
                              <option value="">-- Choisir l'agence --</option>
                              {agencies.map(a => (
                                <option key={a.id} value={a.id}>{a.name}</option>
                              ))}
                            </select>
                          </div>

                          {/* Date of Report */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500">Date du Rapport <span className="text-red-500">*</span></label>
                            <input
                              type="date"
                              value={presDate}
                              onChange={(e) => setPresDate(e.target.value)}
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Manager / Sector read-only display */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-400">Gérant d'agence (Auto)</label>
                            <div className="bg-slate-100/60 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-500 font-mono flex flex-col justify-center h-[42px]">
                              {selectedPresAgencyObj ? (
                                <span>Gérant: <strong className="text-slate-700">{selectedPresAgencyObj.manager}</strong></span>
                              ) : <span className="italic">Sélectionnez une agence...</span>}
                            </div>
                          </div>

                          {/* Sector read-only display */}
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-400">Secteur (Auto)</label>
                            <div className="bg-slate-100/60 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-500 font-mono flex flex-col justify-center h-[42px]">
                              {selectedPresAgencyObj ? (
                                <span>Secteur: <strong className="text-slate-700">{selectedPresAgencyObj.sector}</strong></span>
                              ) : <span className="italic">Sélectionnez une agence...</span>}
                            </div>
                          </div>
                        </div>

                        {/* COUNTERS */}
                        {/* ADVANCED 9-FIELD COUNTERS */}
                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                          <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest font-mono block">
                            Détail de la répartition opérationnelle
                          </span>
                          
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {/* Total Logiciel */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Total Logiciel</label>
                              <input
                                type="number"
                                value={presRealCount || 0}
                                onChange={(e) => handleRealCountChange(Number(e.target.value))}
                                min={1}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* Connectés */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Connectés</label>
                              <input
                                type="number"
                                value={presPresentCount || 0}
                                onChange={(e) => handlePresentCountChange(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* À Déployer */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">À Déployer</label>
                              <input
                                type="number"
                                value={presToDeploy || 0}
                                onChange={(e) => setPresToDeploy(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* À Redéployer */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">À Redéployer</label>
                              <input
                                type="number"
                                value={presToRedeploy || 0}
                                onChange={(e) => setPresToRedeploy(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* À Désactiver */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">À Désactiver</label>
                              <input
                                type="number"
                                value={presToDeactivate || 0}
                                onChange={(e) => setPresToDeactivate(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* Inactifs */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Inactifs</label>
                              <input
                                type="number"
                                value={presInactive || 0}
                                onChange={(e) => setPresInactive(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* Perdus */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Perdus</label>
                              <input
                                type="number"
                                value={presLost || 0}
                                onChange={(e) => setPresLost(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* À Activer */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">À Activer</label>
                              <input
                                type="number"
                                value={presToActivate || 0}
                                onChange={(e) => setPresToActivate(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>

                            {/* Pannes */}
                            <div className="flex flex-col gap-1 bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                              <label className="text-[10px] font-bold text-slate-400 uppercase">Pannes</label>
                              <input
                                type="number"
                                value={presBroken || 0}
                                onChange={(e) => setPresBroken(Number(e.target.value))}
                                min={0}
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                              />
                            </div>
                          </div>

                          {/* Computed Outputs */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200/60 pt-4">
                            {/* Calculated Absents */}
                            <div className="bg-rose-50/60 border border-rose-100 rounded-xl p-3 flex justify-between items-center">
                              <div>
                                <span className="text-[10px] text-rose-500 font-bold uppercase block">Absences Journalières</span>
                                <span className="text-[9px] text-slate-400">Total Logiciel - Somme des affectations</span>
                              </div>
                              <div className="bg-rose-500 text-white font-mono font-extrabold text-sm px-3.5 py-1.5 rounded-lg shadow-sm">
                                {computedAbsents}
                              </div>
                            </div>

                            {/* Lates Input */}
                            <div className="bg-amber-50/40 border border-amber-100/60 rounded-xl p-3 flex justify-between items-center">
                              <span className="text-[10px] text-amber-600 font-bold uppercase shrink-0">Retards</span>
                              <input
                                type="number"
                                value={presLateCount || 0}
                                onChange={(e) => setPresLateCount(Number(e.target.value))}
                                min={0}
                                className="w-20 bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs font-bold font-mono text-slate-700 focus:outline-none focus:border-amber-500 text-center"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Comments */}
                        <div className="flex flex-col gap-1.5">
                          <label className="text-xs font-bold text-slate-500">Motifs de retard / Justificatifs d'absence</label>
                          <textarea
                            value={presComments}
                            onChange={(e) => setPresComments(e.target.value)}
                            placeholder="Explicitez les motifs : maladie d'un commissionnaire, problème de transport, etc."
                            rows={3}
                            className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-indigo-600 text-white font-bold text-xs uppercase tracking-wider py-3.5 rounded-xl hover:bg-indigo-700 transition-all cursor-pointer shadow-md"
                        >
                          Enregistrer l'Appel Opérationnel
                        </button>
                      </form>
                    </div>

                    {/* Quick logs panel */}
                    <div className="xl:col-span-2 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-[520px]">
                      <div className="border-b border-slate-100 pb-3 mb-4 shrink-0">
                        <h3 className="font-sans font-bold text-sm text-slate-900">Rapports du jour</h3>
                        <p className="text-[11px] text-slate-400">Présences déclarées récemment</p>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
                        {presences.length === 0 ? (
                          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                            <Users className="w-10 h-10 text-slate-200 mb-2" />
                            <p className="text-xs">Aucun pointage aujourd'hui.</p>
                          </div>
                        ) : (
                          presences.map(p => (
                            <div key={p.id} className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-all space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{p.agencyName}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{p.sector} • Gérant: {p.manager}</p>
                                </div>
                                <div className="text-right">
                                  <span className="text-xs font-bold text-slate-900 font-mono">
                                    {p.presentCount}/{p.realCount}
                                  </span>
                                  <p className="text-[10px] text-emerald-500 font-bold">
                                    {((p.presentCount / p.realCount) * 100).toFixed(0)}% Présents
                                  </p>
                                </div>
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono pt-2 border-t border-slate-100">
                                <span>Retards : <strong className="text-rose-500">{p.lateCount || 0}</strong></span>
                                <span>{p.date}</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB TAB 2: EVOLUTION PRESENCE */}
                {presenceSubTab === 'evolution' && (
                  <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-6">
                    <div>
                      <h2 className="font-sans font-bold text-base text-slate-900">Courbes d'Assiduité des Commissionnaires</h2>
                      <p className="text-xs text-slate-400">Analyse de la fréquentation opérationnelle globale.</p>
                    </div>

                    <div className="h-[350px] w-full bg-slate-50 rounded-2xl p-4 border border-slate-100">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={presenceEvolutionData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={[0, 100]} />
                          <Tooltip formatter={(value) => [`${value}%`, "Taux"]} />
                          <Line type="monotone" dataKey="Taux de Présence (%)" stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Search and Filters */}
                    <div className="space-y-4">
                      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
                        <div className="flex gap-2 items-center bg-slate-100 p-1 rounded-xl w-full md:w-auto">
                          <input
                            type="text"
                            placeholder="Rechercher..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="bg-transparent border-none text-xs focus:outline-none px-3 py-1.5 w-full md:w-64 font-sans font-medium"
                          />
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                            <Filter className="w-4 h-4" />
                            <span>Secteur:</span>
                          </div>
                          <select
                            value={selectedSectorFilter}
                            onChange={(e) => setSelectedSectorFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-600 focus:outline-none font-sans"
                          >
                            <option value="all">Tous les secteurs</option>
                            <option value="Patrick">Secteur Patrick</option>
                            <option value="Herman">Secteur Herman</option>
                          </select>
                        </div>
                      </div>

                      {/* Presence reports list table */}
                      <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 font-mono">
                              <th className="p-4">Date</th>
                              <th className="p-4">Agence</th>
                              <th className="p-4">Secteur</th>
                              <th className="p-4 text-center">Effectif Réel</th>
                              <th className="p-4 text-center">Présents</th>
                              <th className="p-4 text-center">Absents</th>
                              <th className="p-4 text-center">Retards</th>
                              <th className="p-4 text-right">Taux</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50 text-xs text-slate-600 font-sans">
                            {filteredPresences.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="p-8 text-center text-slate-400 font-medium">Aucun rapport trouvé.</td>
                              </tr>
                            ) : (
                              filteredPresences.map(p => (
                                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="p-4 font-mono text-[11px] whitespace-nowrap">{p.date}</td>
                                  <td className="p-4 font-bold text-slate-900">{p.agencyName}</td>
                                  <td className="p-4 uppercase font-semibold text-slate-400 text-[10px]">{p.sector}</td>
                                  <td className="p-4 text-center font-bold font-mono">{p.realCount}</td>
                                  <td className="p-4 text-center text-emerald-600 font-bold font-mono">{p.presentCount}</td>
                                  <td className="p-4 text-center text-rose-500 font-bold font-mono">{p.absentCount}</td>
                                  <td className="p-4 text-center text-amber-500 font-bold font-mono">{p.lateCount || 0}</td>
                                  <td className="p-4 text-right font-black text-slate-900 font-mono">
                                    {((p.presentCount / p.realCount) * 100).toFixed(0)}%
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB TAB: INDICE GLOBAL DE PERFORMANCE (IGP) */}
                {presenceSubTab === 'igp' && (
                  <div className="space-y-6">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-3 py-1 rounded-full uppercase tracking-widest font-bold">
                            Dashboard Stratégique
                          </span>
                        </div>
                        <h2 className="font-sans font-black text-2xl text-white tracking-tight">Performance Opérationnelle Globale (IGP)</h2>
                        <p className="text-xs text-slate-300 max-w-xl">
                          L'Indice Global de Performance (IGP) est calculé sur une pondération équitable de 50% sur l'assainissement de la dette (Score Dette) et 50% sur la présence sur le terrain (Score Présence).
                        </p>
                      </div>

                      <div className="flex items-center gap-4 bg-slate-950/40 p-4 rounded-2xl border border-slate-800 shrink-0">
                        <div className="w-16 h-16 rounded-full border-4 border-indigo-500/30 flex items-center justify-center bg-indigo-500/10 shadow-lg shadow-indigo-500/10">
                          <span className="text-xl font-mono font-black text-indigo-400">{globalIgpAvg}%</span>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">IGP Réseau Moyen</p>
                          <p className="text-xs text-slate-300 mt-0.5 font-sans font-semibold font-semibold">22 Succursales</p>
                        </div>
                      </div>
                    </div>

                    {/* Sector Highlights & Top KPIs */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Patrick's Sector */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900">Secteur Patrick</h3>
                            <p className="text-[10px] text-slate-400">Superviseur: Patrick MUBIAYI</p>
                          </div>
                          <span className="text-xs font-mono font-extrabold bg-cyan-50 text-cyan-600 px-3 py-1 rounded-full border border-cyan-100">
                            {(() => {
                              const items = agencyIgpData.filter(item => item.sector === 'Patrick' || item.id === '22');
                              return items.length > 0 ? (items.reduce((sum, i) => sum + i.igp, 0) / items.length).toFixed(1) + '%' : '0%';
                            })()}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs text-slate-500">
                            <span>Score Dette moyen :</span>
                            <span className="font-bold text-slate-700 font-mono">
                              {(() => {
                                const items = agencyIgpData.filter(item => item.sector === 'Patrick' || item.id === '22');
                                return items.length > 0 ? (items.reduce((sum, i) => sum + i.debtScore, 0) / items.length).toFixed(1) + '%' : '0%';
                              })()}
                            </span>
                          </div>
                          <div className="flex justify-between text-xs text-slate-500">
                            <span>Score Présence moyen :</span>
                            <span className="font-bold text-slate-700 font-mono">
                              {(() => {
                                const items = agencyIgpData.filter(item => item.sector === 'Patrick' || item.id === '22');
                                return items.length > 0 ? (items.reduce((sum, i) => sum + i.presenceScore, 0) / items.length).toFixed(1) + '%' : '0%';
                              })()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Herman's Sector */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900">Secteur Herman</h3>
                            <p className="text-[10px] text-slate-400">Superviseur: Herman NKELA</p>
                          </div>
                          <span className="text-xs font-mono font-extrabold bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full border border-indigo-100">
                            {(() => {
                              const items = agencyIgpData.filter(item => item.sector === 'Herman' && item.id !== '22');
                              return items.length > 0 ? (items.reduce((sum, i) => sum + i.igp, 0) / items.length).toFixed(1) + '%' : '0%';
                            })()}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs text-slate-500">
                            <span>Score Dette moyen :</span>
                            <span className="font-bold text-slate-700 font-mono">
                              {(() => {
                                const items = agencyIgpData.filter(item => item.sector === 'Herman' && item.id !== '22');
                                return items.length > 0 ? (items.reduce((sum, i) => sum + i.debtScore, 0) / items.length).toFixed(1) + '%' : '0%';
                              })()}
                            </span>
                          </div>
                          <div className="flex justify-between text-xs text-slate-500">
                            <span>Score Présence moyen :</span>
                            <span className="font-bold text-slate-700 font-mono">
                              {(() => {
                                const items = agencyIgpData.filter(item => item.sector === 'Herman' && item.id !== '22');
                                return items.length > 0 ? (items.reduce((sum, i) => sum + i.presenceScore, 0) / items.length).toFixed(1) + '%' : '0%';
                              })()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Highest & Lowest IGP records */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <Sparkles className="w-4 h-4 text-indigo-500" />
                          <span>Extrêmes d'Exploitation</span>
                        </div>
                        <div className="space-y-2 mt-2">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400 font-medium">Meilleure performance :</span>
                            <span className="font-extrabold text-emerald-600">
                              {top5Igp[0]?.name.split('.')[2] || ''} ({top5Igp[0]?.igp}%)
                            </span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400 font-medium">Plus forte alerte :</span>
                            <span className="font-extrabold text-rose-600">
                              {flop5Igp[0]?.name.split('.')[2] || ''} ({flop5Igp[0]?.igp}%)
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Top 5 and Flop 5 IGP */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Top 5 IGP */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-4">
                          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900">TOP 5 IGP - Succursales Modèles</h3>
                            <p className="text-[11px] text-slate-400">Performances opérationnelles optimales combinées</p>
                          </div>
                        </div>
                        <div className="space-y-3">
                          {top5Igp.map((item, idx) => (
                            <div key={item.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50/50 rounded-xl">
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{item.sector} • Gérant: {item.manager}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="font-mono text-xs font-black text-emerald-600 block">{item.igp}%</span>
                                <span className="text-[9px] text-slate-400 font-mono block">Dette: {item.debtScore}% | Présence: {item.presenceScore}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Flop 5 IGP */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-4">
                          <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                            <AlertTriangle className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900">FLOP 5 IGP - Succursales Critiques</h3>
                            <p className="text-[11px] text-slate-400">Alertes sur la performance opérationnelle réseau</p>
                          </div>
                        </div>
                        <div className="space-y-3">
                          {flop5Igp.map((item, idx) => (
                            <div key={item.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50/50 rounded-xl">
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 font-mono text-xs font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{item.sector} • Gérant: {item.manager}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <span className="font-mono text-xs font-black text-rose-600 block">{item.igp}%</span>
                                <span className="text-[9px] text-slate-400 font-mono block">Dette: {item.debtScore}% | Présence: {item.presenceScore}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* IGP chart of all 22 agencies */}
                    <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                      <h3 className="font-sans font-bold text-sm text-slate-900 mb-4">Distribution Globale de l'Indice Global de Performance (IGP)</h3>
                      <div className="h-[400px] w-full bg-slate-50 rounded-2xl p-4 border border-slate-100">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={agencyIgpData} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                            <XAxis type="number" stroke="#94a3b8" fontSize={10} domain={[0, 100]} />
                            <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={9} width={90} />
                            <Tooltip formatter={(value) => [`${value}%`, "IGP"]} />
                            <Bar dataKey="igp" fill="#4f46e5" radius={[0, 4, 4, 0]}>
                              {agencyIgpData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.igp > 85 ? '#10b981' : entry.igp > 65 ? '#6366f1' : '#f43f5e'} fillOpacity={0.85} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                {/* SUB TAB 3: CLASSEMENT PRESENCE */}
                {presenceSubTab === 'classement' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Top 5 attendance */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-4">
                          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                            <UserCheck className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900">TOP 5 - Présences Optimales</h3>
                            <p className="text-[11px] text-slate-400">Agences avec le meilleur taux d'assiduité</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {top5Presences.map((item, idx) => (
                            <div key={item.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50/50 rounded-xl">
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{item.sector}</p>
                                </div>
                              </div>
                              <span className="font-mono text-xs font-black text-emerald-600">{item.presentRate}%</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Flop 5 attendance */}
                      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 mb-4">
                          <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                            <UserMinus className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900">FLOP 5 - Alertes d'Absentéisme</h3>
                            <p className="text-[11px] text-slate-400">Agences nécessitant un contrôle de présence</p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {flop5Presences.map((item, idx) => (
                            <div key={item.id} className="flex items-center justify-between p-3 border border-slate-100 bg-slate-50/50 rounded-xl">
                              <div className="flex items-center gap-3">
                                <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 font-mono text-xs font-bold flex items-center justify-center">
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="font-sans font-bold text-xs text-slate-800">{item.name}</h4>
                                  <p className="text-[10px] text-slate-400 font-mono uppercase">{item.sector}</p>
                                </div>
                              </div>
                              <span className="font-mono text-xs font-black text-rose-600">{item.presentRate}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Attendance chart list */}
                    <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                      <h3 className="font-sans font-bold text-sm text-slate-900 mb-4">Distribution Globale d'Assiduité par Succursale</h3>
                      <div className="h-[400px] w-full bg-slate-50 rounded-2xl p-4 border border-slate-100">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={agencyPresenceRankings} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                            <XAxis type="number" stroke="#94a3b8" fontSize={10} domain={[0, 100]} />
                            <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={9} width={90} />
                            <Tooltip formatter={(value) => [`${value}%`, "Présences"]} />
                            <Bar dataKey="presentRate" fill="#4f46e5" radius={[0, 4, 4, 0]}>
                              {agencyPresenceRankings.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.presentRate > 90 ? '#10b981' : entry.presentRate > 75 ? '#6366f1' : '#f43f5e'} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}

                {presenceSubTab === 'comparatif_secteurs' && (
                  <SectorComparisonModule type="presences" />
                )}
              </motion.div>
            )}

            {activeTab === 'gérants' && (
              <motion.div
                key="gérants-wrapper"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-6"
              >
                {/* Intro Banner */}
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-sans font-bold text-base text-slate-900">Management et Planification des Agences</h2>
                    <p className="text-xs text-slate-400">Associez les gérants principaux/adjoints, planifiez leurs rotations et mettez à jour les coordonnées téléphoniques de chaque succursale.</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-3 rounded-2xl flex items-center gap-2.5 shrink-0">
                    <Building2 className="w-5 h-5 text-indigo-500" />
                    <span className="font-mono text-xs font-bold text-slate-700">22 Agences Actives</span>
                  </div>
                </div>

                {/* Grid of 22 Agencies */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {agencies.map(agency => (
                    <div key={agency.id} className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs hover:border-indigo-100 hover:shadow-md transition-all flex flex-col justify-between">
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between border-b border-slate-50 pb-3">
                          <div>
                            <h3 className="font-sans font-black text-sm text-slate-900 leading-tight">{agency.name}</h3>
                            <span className="text-[9px] uppercase font-mono font-bold text-slate-400 mt-1 block">
                              ID: {agency.id} • Secteur : {agency.sector}
                            </span>
                          </div>
                          <span className={`text-[9px] px-2.5 py-1 rounded-full font-mono font-bold uppercase tracking-wider ${
                            agency.sector === 'Patrick' 
                              ? 'bg-cyan-50 text-cyan-700 border border-cyan-100' 
                              : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                          }`}>
                            {agency.sector === 'Patrick' ? 'Patrick M.' : 'Herman N.'}
                          </span>
                        </div>

                        {/* Contacts Section */}
                        <div className="space-y-3">
                          {/* Principal Manager */}
                          <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/60">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Gérant Principal</span>
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-800">{agency.manager || 'Non assigné'}</span>
                              {agency.phone && (
                                <a href={`tel:${agency.phone}`} className="flex items-center gap-1 text-[10px] text-indigo-600 hover:underline font-mono bg-white border border-indigo-50/50 px-2 py-0.5 rounded-md">
                                  <PhoneCall className="w-2.5 h-2.5 text-indigo-500" />
                                  <span>{agency.phone}</span>
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Deputy Manager */}
                          <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100/60">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Gérant Adjoint</span>
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-700">{agency.managerAdjoint || 'Non assigné'}</span>
                              {agency.phoneAdjoint && (
                                <a href={`tel:${agency.phoneAdjoint}`} className="flex items-center gap-1 text-[10px] text-indigo-600 hover:underline font-mono bg-white border border-indigo-50/50 px-2 py-0.5 rounded-md">
                                  <Phone className="w-2.5 h-2.5 text-indigo-500" />
                                  <span>{agency.phoneAdjoint}</span>
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Rotation Schedule */}
                          <div className="bg-amber-50/20 p-3 rounded-xl border border-amber-100/20 text-xs">
                            <span className="text-[9px] font-bold text-amber-600 uppercase tracking-widest block mb-1">Planning de Rotation</span>
                            <p className="text-slate-600 italic font-medium">
                              {agency.rotationSchedule || 'Rotation standard du lundi au samedi.'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <button
                        onClick={() => {
                          setEditingAgency(agency);
                          setEditingPrincipal(agency.manager || '');
                          setEditingPhonePrincipal(agency.phone || '');
                          setEditingAdjoint(agency.managerAdjoint || '');
                          setEditingPhoneAdjoint(agency.phoneAdjoint || '');
                          setEditingRotation(agency.rotationSchedule || '');
                        }}
                        className="w-full mt-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[10px] uppercase tracking-wider py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Briefcase className="w-3 h-3 text-cyan-400" />
                        <span>Planifier / Modifier</span>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Overlay modal for editing */}
                {editingAgency && (
                  <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-white rounded-3xl border border-slate-100 max-w-lg w-full p-6 shadow-2xl space-y-4"
                    >
                      <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                        <div>
                          <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider">
                            Planification d'agence
                          </span>
                          <h3 className="font-sans font-black text-base text-slate-900 mt-1">{editingAgency.name}</h3>
                        </div>
                        <button
                          onClick={() => setEditingAgency(null)}
                          className="text-slate-400 hover:text-slate-600 text-sm font-black p-1"
                        >
                          ✕
                        </button>
                      </div>

                      <form onSubmit={handleSaveAgencyInfo} className="space-y-4 text-xs text-slate-700">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Gérant Principal */}
                          <div className="flex flex-col gap-1.5">
                            <label className="font-bold text-slate-500">Gérant Principal</label>
                            <input
                              type="text"
                              value={editingPrincipal}
                              onChange={(e) => setEditingPrincipal(e.target.value)}
                              placeholder="Nom complet"
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                            />
                          </div>

                          {/* Téléphone Principal */}
                          <div className="flex flex-col gap-1.5">
                            <label className="font-bold text-slate-500">Téléphone Principal</label>
                            <input
                              type="text"
                              value={editingPhonePrincipal}
                              onChange={(e) => setEditingPhonePrincipal(e.target.value)}
                              placeholder="+243..."
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 font-mono"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Gérant Adjoint */}
                          <div className="flex flex-col gap-1.5">
                            <label className="font-bold text-slate-500">Gérant Adjoint</label>
                            <input
                              type="text"
                              value={editingAdjoint}
                              onChange={(e) => setEditingAdjoint(e.target.value)}
                              placeholder="Nom complet"
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                            />
                          </div>

                          {/* Téléphone Adjoint */}
                          <div className="flex flex-col gap-1.5">
                            <label className="font-bold text-slate-500">Téléphone Adjoint</label>
                            <input
                              type="text"
                              value={editingPhoneAdjoint}
                              onChange={(e) => setEditingPhoneAdjoint(e.target.value)}
                              placeholder="+243..."
                              className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500 font-mono"
                            />
                          </div>
                        </div>

                        {/* Planning / Rotation */}
                        <div className="flex flex-col gap-1.5">
                          <label className="font-bold text-slate-500">Planning de Rotation & Observations</label>
                          <textarea
                            value={editingRotation}
                            onChange={(e) => setEditingRotation(e.target.value)}
                            placeholder="Ex: Rotation hebdomadaire (Lun-Mer-Ven pour le principal, Mar-Jeu-Sam pour l'adjoint)"
                            rows={3}
                            className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="flex gap-3 justify-end pt-2">
                          <button
                            type="button"
                            onClick={() => setEditingAgency(null)}
                            className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-bold"
                          >
                            Annuler
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-bold shadow-md shadow-indigo-600/10"
                          >
                            Enregistrer
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
};
