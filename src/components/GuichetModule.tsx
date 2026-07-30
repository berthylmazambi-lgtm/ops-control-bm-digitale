import React, { useState, useMemo } from 'react';
import { useBusinessState } from './StateContext';
import { StaffAbsence } from '../types';
import { 
  Users, 
  Plus, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Filter, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  Search, 
  UserX, 
  Lock, 
  Building2, 
  ShieldCheck, 
  TrendingDown, 
  Award,
  Edit2,
  Trash2,
  X,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Helper function to format date FR
const formatDateFR = (dateStr: string) => {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

// Official job positions for BM Digitale Agency
const OFFICIAL_POSITIONS = [
  'Opératrice / Opérateur',
  'Manager d\'Agence',
  'Agent de Terrain',
  'Agent Commercial',
  'Public Relation (PR)',
  'Cleaner'
];

export const GuichetModule: React.FC = () => {
  const { state, addStaffAbsence, updateStaffAbsence, deleteStaffAbsence, currentRole, getFilteredAgencies, getFilteredItems, isReadOnly: globalReadOnly } = useBusinessState();
  const isSuperAdmin = currentRole === 'Super Administrateur' && !globalReadOnly;
  const isReadOnly = globalReadOnly;

  const agencies = useMemo(() => getFilteredAgencies(), [state.agencies, getFilteredAgencies]);

  // Selected period management (20th to 20th cycle)
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-06-21_2026-07-20');
  const [sectorFilter, setSectorFilter] = useState<'all' | 'Patrick' | 'Herman'>('all');
  const [agencyFilter, setAgencyFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'justified' | 'unjustified'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'suivi' | 'historique' | 'rapport'>('suivi');

  // Form State for new absence
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingAbsence, setEditingAbsence] = useState<StaffAbsence | null>(null);

  // Deletion Modal State (Super Admin Only)
  const [absenceToDelete, setAbsenceToDelete] = useState<StaffAbsence | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const [formData, setFormData] = useState({
    registrationDate: new Date().toISOString().split('T')[0],
    absenceDate: new Date().toISOString().split('T')[0],
    employeeName: '',
    position: 'Opératrice / Opérateur',
    agencyId: '',
    reason: '',
    isJustified: false,
    observation: ''
  });
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Available 20-to-20 periods options
  const periodsList = [
    { key: '2026-06-21_2026-07-20', label: '21 Juin 2026 au 20 Juillet 2026 (Paie Juillet 2026)', start: '2026-06-21', end: '2026-07-20' },
    { key: '2026-07-21_2026-08-20', label: '21 Juillet 2026 au 20 Août 2026 (Paie Août 2026)', start: '2026-07-21', end: '2026-08-20' },
    { key: '2026-05-21_2026-06-20', label: '21 Mai 2026 au 20 Juin 2026 (Paie Juin 2026)', start: '2026-05-21', end: '2026-06-20' },
    { key: 'all', label: 'Toutes les périodes (Historique Global)', start: '2000-01-01', end: '2099-12-31' },
  ];

  const currentPeriodObj = periodsList.find(p => p.key === selectedPeriod) || periodsList[0];

  // All filtered absences
  const allAbsences = useMemo(() => getFilteredItems(state.staffAbsences || []), [state.staffAbsences, getFilteredItems]);

  // Filtered absences by period and filters
  const filteredAbsences = useMemo(() => {
    return allAbsences.filter((abs) => {
      // Period filter
      if (selectedPeriod !== 'all') {
        if (abs.absenceDate < currentPeriodObj.start || abs.absenceDate > currentPeriodObj.end) {
          return false;
        }
      }

      // Sector filter
      if (sectorFilter !== 'all' && abs.sector !== sectorFilter) {
        return false;
      }

      // Agency filter
      if (agencyFilter !== 'all' && abs.agencyId !== agencyFilter) {
        return false;
      }

      // Status filter
      if (statusFilter === 'justified' && !abs.isJustified) return false;
      if (statusFilter === 'unjustified' && abs.isJustified) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = abs.employeeName.toLowerCase().includes(q);
        const posMatch = abs.position.toLowerCase().includes(q);
        const agencyMatch = abs.agencyName.toLowerCase().includes(q);
        const reasonMatch = (abs.reason || '').toLowerCase().includes(q);
        if (!nameMatch && !posMatch && !agencyMatch && !reasonMatch) return false;
      }

      return true;
    });
  }, [allAbsences, selectedPeriod, currentPeriodObj, sectorFilter, agencyFilter, statusFilter, searchQuery]);

  // Dashboard Stats Calculations for the selected period
  const stats = useMemo(() => {
    const periodAbsences = allAbsences.filter(abs => {
      if (selectedPeriod === 'all') return true;
      return abs.absenceDate >= currentPeriodObj.start && abs.absenceDate <= currentPeriodObj.end;
    });

    const totalAbsences = periodAbsences.length;
    const justifiedCount = periodAbsences.filter(a => a.isJustified).length;
    const unjustifiedCount = periodAbsences.filter(a => !a.isJustified).length;
    
    // Distinct absent agents
    const uniqueAgents = new Set(periodAbsences.map(a => a.employeeName.trim().toLowerCase())).size;

    // Sector breakdown
    const patrickAbsences = periodAbsences.filter(a => a.sector === 'Patrick').length;
    const hermanAbsences = periodAbsences.filter(a => a.sector === 'Herman').length;

    // Agency breakdown ranking
    const agencyMap: { [id: string]: { id: string; name: string; sector: string; total: number; justified: number; unjustified: number } } = {};
    periodAbsences.forEach(a => {
      if (!agencyMap[a.agencyId]) {
        agencyMap[a.agencyId] = {
          id: a.agencyId,
          name: a.agencyName,
          sector: a.sector,
          total: 0,
          justified: 0,
          unjustified: 0
        };
      }
      agencyMap[a.agencyId].total += 1;
      if (a.isJustified) agencyMap[a.agencyId].justified += 1;
      else agencyMap[a.agencyId].unjustified += 1;
    });

    const rankedAgencies = Object.values(agencyMap).sort((a, b) => b.total - a.total);

    // Position breakdown
    const positionMap: { [pos: string]: number } = {};
    periodAbsences.forEach(a => {
      positionMap[a.position] = (positionMap[a.position] || 0) + 1;
    });

    const rankedPositions = Object.entries(positionMap)
      .map(([position, count]) => ({ position, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalAbsences,
      justifiedCount,
      unjustifiedCount,
      uniqueAgents,
      patrickAbsences,
      hermanAbsences,
      rankedAgencies,
      rankedPositions
    };
  }, [allAbsences, selectedPeriod, currentPeriodObj]);

  // Consolidated Agent Summary for Monthly Report
  const consolidatedReport = useMemo(() => {
    const periodAbsences = allAbsences.filter(abs => {
      if (selectedPeriod === 'all') return true;
      return abs.absenceDate >= currentPeriodObj.start && abs.absenceDate <= currentPeriodObj.end;
    });

    const agentMap: { [key: string]: {
      employeeName: string;
      position: string;
      sector: string;
      agencyName: string;
      totalAbsences: number;
      justifiedCount: number;
      unjustifiedCount: number;
      datesList: string[];
      observations: string[];
    } } = {};

    periodAbsences.forEach(a => {
      const key = `${a.employeeName.trim().toLowerCase()}_${a.agencyId}`;
      if (!agentMap[key]) {
        agentMap[key] = {
          employeeName: a.employeeName,
          position: a.position,
          sector: a.sector,
          agencyName: a.agencyName,
          totalAbsences: 0,
          justifiedCount: 0,
          unjustifiedCount: 0,
          datesList: [],
          observations: []
        };
      }
      agentMap[key].totalAbsences += 1;
      if (a.isJustified) agentMap[key].justifiedCount += 1;
      else agentMap[key].unjustifiedCount += 1;
      agentMap[key].datesList.push(formatDateFR(a.absenceDate));
      if (a.observation || a.reason) {
        agentMap[key].observations.push(`${formatDateFR(a.absenceDate)}: ${a.reason || ''} ${a.observation ? `(${a.observation})` : ''}`.trim());
      }
    });

    return Object.values(agentMap).sort((a, b) => b.totalAbsences - a.totalAbsences);
  }, [allAbsences, selectedPeriod, currentPeriodObj]);

  // Handle Form Submission
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;

    const { registrationDate, absenceDate, employeeName, position, agencyId, reason, isJustified, observation } = formData;

    if (!employeeName.trim() || !position.trim() || !agencyId || !absenceDate || !registrationDate) {
      setFormError('Veuillez remplir correctement tous les champs obligatoires (*).');
      return;
    }

    const selectedAgencyObj = state.agencies.find(a => a.id === agencyId);
    if (!selectedAgencyObj) {
      setFormError('Agence sélectionnée introuvable.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      if (editingAbsence) {
        const updatedRecord: StaffAbsence = {
          ...editingAbsence,
          registrationDate,
          absenceDate,
          employeeName: employeeName.trim(),
          position: position.trim(),
          sector: selectedAgencyObj.sector,
          agencyId: selectedAgencyObj.id,
          agencyName: selectedAgencyObj.name,
          agencyManager: selectedAgencyObj.manager,
          reason: reason.trim(),
          isJustified,
          observation: observation.trim()
        };
        await updateStaffAbsence(updatedRecord);
      } else {
        const newRecord: StaffAbsence = {
          id: `abs-${Date.now()}`,
          registrationDate,
          absenceDate,
          employeeName: employeeName.trim(),
          position: position.trim(),
          sector: selectedAgencyObj.sector,
          agencyId: selectedAgencyObj.id,
          agencyName: selectedAgencyObj.name,
          agencyManager: selectedAgencyObj.manager,
          reason: reason.trim(),
          isJustified,
          observation: observation.trim(),
          createdBy: 'Berthyl Mazambi',
          createdAt: new Date().toISOString()
        };
        await addStaffAbsence(newRecord);
      }

      setShowAddModal(false);
      setEditingAbsence(null);
      setFormData({
        registrationDate: new Date().toISOString().split('T')[0],
        absenceDate: new Date().toISOString().split('T')[0],
        employeeName: '',
        position: 'Opératrice / Opérateur',
        agencyId: '',
        reason: '',
        isJustified: false,
        observation: ''
      });
    } catch (err) {
      console.error(err);
      setFormError('Une erreur est survenue lors de l\'enregistrement.');
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (abs: StaffAbsence) => {
    if (!isSuperAdmin) return;
    setEditingAbsence(abs);
    setFormData({
      registrationDate: abs.registrationDate,
      absenceDate: abs.absenceDate,
      employeeName: abs.employeeName,
      position: OFFICIAL_POSITIONS.includes(abs.position) ? abs.position : OFFICIAL_POSITIONS[0],
      agencyId: abs.agencyId,
      reason: abs.reason || '',
      isJustified: abs.isJustified,
      observation: abs.observation || ''
    });
    setFormError('');
    setShowAddModal(true);
  };

  // Delete Absence Trigger (Super Admin Only)
  const handleDeleteRequest = (abs: StaffAbsence) => {
    if (!isSuperAdmin) return;
    setAbsenceToDelete(abs);
  };

  // Confirm Deletion in Firestore
  const handleConfirmDelete = async () => {
    if (!absenceToDelete || !isSuperAdmin) return;
    setIsDeleting(true);
    try {
      await deleteStaffAbsence(absenceToDelete.id);
      setAbsenceToDelete(null);
    } catch (e) {
      console.error('Erreur lors de la suppression du dossier d\'absence:', e);
    } finally {
      setIsDeleting(false);
    }
  };

  // Export Excel Function
  const exportToExcel = () => {
    const dataToExport = consolidatedReport.map(r => ({
      "Nom de l'Agent": r.employeeName,
      "Fonction": r.position,
      "Secteur": r.sector,
      "Agence": r.agencyName,
      "Total Absences": r.totalAbsences,
      "Absences Non Justifiées": r.unjustifiedCount,
      "Absences Justifiées": r.justifiedCount,
      "Dates d'Absence": r.datesList.join(', '),
      "Observations": r.observations.join(' | ')
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Absences Personnel");
    
    // Auto column widths
    const max_width = dataToExport.reduce((w, r) => Math.max(w, r["Nom de l'Agent"].length), 10);
    worksheet['!cols'] = [
      { wch: max_width + 5 },
      { wch: 18 },
      { wch: 12 },
      { wch: 30 },
      { wch: 15 },
      { wch: 22 },
      { wch: 18 },
      { wch: 30 },
      { wch: 40 },
    ];

    const cleanPeriodStr = currentPeriodObj.label.replace(/[^a-zA-Z0-9]/g, '_');
    XLSX.writeFile(workbook, `Rapport_Absences_Personnel_${cleanPeriodStr}.xlsx`);
  };

  // Export PDF Function
  const exportToPDF = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // Brand Banner Header
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 297, 24, 'F');

    doc.setFontSize(16);
    doc.setTextColor(245, 158, 11); // amber-500
    doc.setFont("helvetica", "bold");
    doc.text("OPS CONTROL", 14, 12);

    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text("BM DIGITALE AGENCY – SUIVI DU PERSONNEL", 14, 18);

    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("Rapport Mensuel des Absences du Personnel", 14, 32);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Période : ${currentPeriodObj.label} | Document officiel généré le ${new Date().toLocaleDateString('fr-FR')} par le Super Administrateur`, 14, 38);

    // Summary KPI mini block
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, 42, 269, 14, 2, 2, 'F');
    
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(`Agents Absents: ${stats.uniqueAgents}   |   Total Absences: ${stats.totalAbsences}   |   Non Justifiées: ${stats.unjustifiedCount}   |   Justifiées: ${stats.justifiedCount}`, 20, 51);

    const tableRows = consolidatedReport.map(r => [
      r.employeeName,
      r.position,
      r.sector,
      r.agencyName,
      r.totalAbsences.toString(),
      r.unjustifiedCount.toString(),
      r.justifiedCount.toString(),
      r.datesList.join(', '),
      r.observations.slice(0, 2).join(' | ') || '-'
    ]);

    autoTable(doc, {
      startY: 60,
      head: [['Nom de l\'Agent', 'Fonction', 'Secteur', 'Agence', 'Total', 'Non Justifiées', 'Justifiées', 'Dates d\'Absence', 'Observations']],
      body: tableRows,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 35 },
        1: { cellWidth: 25 },
        2: { cellWidth: 18 },
        3: { cellWidth: 40 },
        4: { halign: 'center', cellWidth: 14 },
        5: { halign: 'center', textColor: [225, 29, 72], fontStyle: 'bold', cellWidth: 22 },
        6: { halign: 'center', textColor: [16, 185, 129], fontStyle: 'bold', cellWidth: 18 },
        7: { cellWidth: 40 },
        8: { cellWidth: 57 }
      }
    });

    const cleanPeriodStr = currentPeriodObj.label.replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`Rapport_Absences_Personnel_${cleanPeriodStr}.pdf`);
  };

  return (
    <div className="space-y-8" id="mouvement-personnel-module">
      {/* Upper Executive Header & Context */}
      <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <Users className="w-6 h-6" />
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold tracking-widest uppercase bg-amber-500/10 text-amber-400 px-3 py-1 rounded-full border border-amber-500/20">
                  RESSOURCES HUMAINES & PRÉSENCE
                </span>
                {isSuperAdmin ? (
                  <span className="text-[10px] font-mono font-bold tracking-widest uppercase bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Mode Édition Super Admin
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold tracking-widest uppercase bg-slate-800 text-slate-400 px-3 py-1 rounded-full border border-slate-700 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Accès Lecture Seule
                  </span>
                )}
              </div>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-white font-sans tracking-tight">
              Mouvement du Personnel
            </h1>
            <p className="text-xs md:text-sm text-slate-400 mt-1 max-w-3xl leading-relaxed">
              Suivi centralisé des absences des agents en agences (remontées du groupe WhatsApp Administration). Calculs automatisés et rapports de paie du 21 au 20 de chaque mois.
            </p>
          </div>

          {/* Action & Period Controls */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Period Selector Dropdown */}
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-1.5 flex items-center gap-2 shadow-inner">
              <Calendar className="w-4 h-4 text-amber-400 ml-2" />
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-200 pr-4 py-1.5 focus:outline-none cursor-pointer"
              >
                {periodsList.map(p => (
                  <option key={p.key} value={p.key} className="bg-slate-900 text-white">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Add Absence Button (Super Admin Only) */}
            {isSuperAdmin && (
              <button
                onClick={() => {
                  setEditingAbsence(null);
                  setFormData({
                    registrationDate: new Date().toISOString().split('T')[0],
                    absenceDate: new Date().toISOString().split('T')[0],
                    employeeName: '',
                    position: 'Opératrice / Opérateur',
                    agencyId: '',
                    reason: '',
                    isJustified: false,
                    observation: ''
                  });
                  setFormError('');
                  setShowAddModal(true);
                }}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-extrabold text-xs tracking-wide shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-all flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                Enregistrer une Absence
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Role Restriction Banner if Read-Only */}
      {!isSuperAdmin && (
        <div className="bg-amber-950/20 border border-amber-500/20 rounded-2xl p-4 flex items-center gap-3 text-amber-300 text-xs font-medium">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Mode <strong>Accès en Lecture Seule</strong> activé pour le profil <strong>{currentRole}</strong>. Vous pouvez consulter les tableaux, filtres et exporter les rapports. Seul le <strong>Super Administrateur</strong> possède le droit d'enregistrer, corriger ou supprimer des absences.
          </span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('suivi')}
          className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'suivi'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
              : 'bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Award className="w-4 h-4" />
          Tableau de Bord & Synthèse
        </button>

        <button
          onClick={() => setActiveTab('historique')}
          className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'historique'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
              : 'bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Historique des Saisies ({filteredAbsences.length})
        </button>

        <button
          onClick={() => setActiveTab('rapport')}
          className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'rapport'
              ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
              : 'bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Rapport Mensuel & Exports
        </button>
      </div>

      {/* TAB 1: TABLEAU DE BORD & SYNTHÈSE */}
      {activeTab === 'suivi' && (
        <div className="space-y-8">
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* KPI 1: Unique Agents Absent */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">AGENTS ABSENTS</span>
                <span className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                  <UserX className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-white tracking-tight font-mono">
                {stats.uniqueAgents}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Agent(s) distinct(s) absent(s) sur la période
              </p>
            </div>

            {/* KPI 2: Total Absences */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs font-semibold text-slate-400 font-mono uppercase tracking-wider">TOTAL ABSENCES</span>
                <span className="p-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
                  <Calendar className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-amber-400 tracking-tight font-mono">
                {stats.totalAbsences}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Total des journées d'absences comptabilisées
              </p>
            </div>

            {/* KPI 3: Absences Non Justifiées */}
            <div className="bg-slate-900/90 border border-rose-950/40 rounded-2xl p-5 shadow-xl relative overflow-hidden">
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs font-semibold text-rose-400 font-mono uppercase tracking-wider">NON JUSTIFIÉES</span>
                <span className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl">
                  <XCircle className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-rose-500 tracking-tight font-mono">
                {stats.unjustifiedCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Sans motif ou justificatif approuvé
              </p>
            </div>

            {/* KPI 4: Absences Justifiées */}
            <div className="bg-slate-900/90 border border-emerald-950/40 rounded-2xl p-5 shadow-xl relative overflow-hidden">
              <div className="flex justify-between items-start mb-3">
                <span className="text-xs font-semibold text-emerald-400 font-mono uppercase tracking-wider">JUSTIFIÉES</span>
                <span className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-emerald-400 tracking-tight font-mono">
                {stats.justifiedCount}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Justificatifs médicaux ou autorisations fournies
              </p>
            </div>
          </div>

          {/* Detailed Analytics Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Column 1: Classement des Agences */}
            <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-bold text-white font-sans flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-amber-400" />
                    Classement des Agences par Taux d'Absence
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Agences ayant enregistré le plus grand nombre d'absences du personnel
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-400 bg-slate-800 px-3 py-1 rounded-full">
                  {stats.rankedAgencies.length} Agence(s) impactée(s)
                </span>
              </div>

              {stats.rankedAgencies.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs font-mono">
                  Aucune absence enregistrée pour la période sélectionnée.
                </div>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                  {stats.rankedAgencies.map((agency, idx) => {
                    const pct = Math.round((agency.total / stats.totalAbsences) * 100);
                    return (
                      <div key={agency.id} className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-700 transition-all">
                        <div className="flex items-center gap-3">
                          <span className={`w-7 h-7 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 ${
                            idx === 0 ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                            idx === 1 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            #{idx + 1}
                          </span>
                          <div>
                            <h4 className="text-xs font-bold text-slate-100 font-sans">{agency.name}</h4>
                            <p className="text-[11px] text-slate-400 font-mono">Secteur : {agency.sector}</p>
                          </div>
                        </div>

                        {/* Progress visual bar */}
                        <div className="flex items-center gap-4 min-w-[220px]">
                          <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden flex">
                            <div 
                              style={{ width: `${(agency.unjustified / (agency.total || 1)) * 100}%` }} 
                              className="bg-rose-500 h-full"
                              title={`Non justifiées: ${agency.unjustified}`}
                            />
                            <div 
                              style={{ width: `${(agency.justified / (agency.total || 1)) * 100}%` }} 
                              className="bg-emerald-500 h-full"
                              title={`Justifiées: ${agency.justified}`}
                            />
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-extrabold text-white font-mono">{agency.total} abs.</span>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              ({agency.unjustified} non-just. / {agency.justified} just.)
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Column 2: Secteurs & Fonctions */}
            <div className="space-y-6">
              {/* Comparatif des Secteurs */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-white font-sans flex items-center gap-2 pb-3 border-b border-slate-800">
                  <Award className="w-4 h-4 text-amber-400" />
                  Comparatif par Secteur
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl text-center space-y-1">
                    <span className="text-[10px] font-mono font-bold text-cyan-400 uppercase">Secteur Patrick</span>
                    <div className="text-2xl font-black text-white font-mono">{stats.patrickAbsences}</div>
                    <span className="text-[10px] text-slate-400 block">Absences cumulées</span>
                  </div>

                  <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl text-center space-y-1">
                    <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase">Secteur Herman</span>
                    <div className="text-2xl font-black text-white font-mono">{stats.hermanAbsences}</div>
                    <span className="text-[10px] text-slate-400 block">Absences cumulées</span>
                  </div>
                </div>
              </div>

              {/* Répartition par Fonction */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="text-sm font-bold text-white font-sans flex items-center gap-2 pb-3 border-b border-slate-800">
                  <Users className="w-4 h-4 text-amber-400" />
                  Répartition par Fonction
                </h3>

                {stats.rankedPositions.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Aucune donnée disponible.</p>
                ) : (
                  <div className="space-y-3">
                    {stats.rankedPositions.map((p) => {
                      const pct = Math.round((p.count / (stats.totalAbsences || 1)) * 100);
                      return (
                        <div key={p.position} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold text-slate-300">
                            <span>{p.position}</span>
                            <span className="font-mono text-amber-400">{p.count} abs. ({pct}%)</span>
                          </div>
                          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${pct}%` }} 
                              className="bg-amber-500 h-full rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HISTORIQUE DES SAISIES & RECHERCHE */}
      {activeTab === 'historique' && (
        <div className="space-y-6">
          {/* Filters Bar */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher un agent, une fonction ou un motif..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Sector Filter */}
                <select
                  value={sectorFilter}
                  onChange={(e) => setSectorFilter(e.target.value as any)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 focus:outline-none focus:border-amber-500"
                >
                  <option value="all">Tous les Secteurs</option>
                  <option value="Patrick">Secteur Patrick</option>
                  <option value="Herman">Secteur Herman</option>
                </select>

                {/* Agency Filter */}
                <select
                  value={agencyFilter}
                  onChange={(e) => setAgencyFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 focus:outline-none focus:border-amber-500 max-w-[200px]"
                >
                  <option value="all">Toutes les Agences</option>
                  {state.agencies.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 focus:outline-none focus:border-amber-500"
                >
                  <option value="all">Tous les Statuts</option>
                  <option value="justified">Absences Justifiées</option>
                  <option value="unjustified">Absences Non Justifiées</option>
                </select>
              </div>
            </div>
          </div>

          {/* Absences Table */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
              <h3 className="text-xs font-bold text-slate-300 uppercase font-mono tracking-wider">
                Saisies d'Absences ({filteredAbsences.length} fiche(s))
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                Filtrées pour la période : {currentPeriodObj.label}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-mono text-slate-400 uppercase">
                    <th className="p-4">Jour d'absence</th>
                    <th className="p-4">Saisie le</th>
                    <th className="p-4">Agent & Fonction</th>
                    <th className="p-4">Secteur & Agence</th>
                    <th className="p-4">Motif</th>
                    <th className="p-4 text-center">Statut</th>
                    <th className="p-4">Observation</th>
                    {isSuperAdmin && <th className="p-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {filteredAbsences.length === 0 ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 8 : 7} className="p-8 text-center text-slate-500 font-mono">
                        Aucun enregistrement trouvé correspondant à vos critères.
                      </td>
                    </tr>
                  ) : (
                    filteredAbsences.map((abs) => (
                      <tr key={abs.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                          {formatDateFR(abs.absenceDate)}
                        </td>
                        <td className="p-4 font-mono text-slate-400 whitespace-nowrap">
                          {formatDateFR(abs.registrationDate)}
                        </td>
                        <td className="p-4">
                          <div className="font-extrabold text-white font-sans">{abs.employeeName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{abs.position}</div>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-slate-200">{abs.agencyName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">Secteur {abs.sector} • Manager: {abs.agencyManager}</div>
                        </td>
                        <td className="p-4 text-slate-300 max-w-[180px] truncate">
                          {abs.reason || <span className="text-slate-600 font-mono">Non précisé</span>}
                        </td>
                        <td className="p-4 text-center whitespace-nowrap">
                          {abs.isJustified ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-extrabold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Justifiée
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[11px] font-extrabold">
                              <XCircle className="w-3.5 h-3.5" /> Non Justifiée
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-slate-400 max-w-[220px] text-[11px]">
                          {abs.observation || '-'}
                        </td>
                        {isSuperAdmin && (
                          <td className="p-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleOpenEdit(abs)}
                                title="Modifier cette fiche"
                                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all text-xs font-semibold flex items-center gap-1.5 border border-slate-700/50 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span>Modifier</span>
                              </button>
                              <button
                                onClick={() => handleDeleteRequest(abs)}
                                title="Supprimer définitivement ce dossier"
                                className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-rose-200 rounded-lg transition-all border border-rose-800/40 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                                <span>Supprimer le dossier</span>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RAPPORT MENSUEL & EXPORTS */}
      {activeTab === 'rapport' && (
        <div className="space-y-6">
          {/* Export Action Card */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl">
            <div>
              <h3 className="text-base font-bold text-white font-sans flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                Rapport Mensuel Consolidé des Absences
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Synthèse nominative par agent pour la paie et la gestion RH ({currentPeriodObj.label}). Exportation haute définition aux formats Excel (.xlsx) et PDF.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={exportToExcel}
                className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Exporter en Excel (.xlsx)
              </button>

              <button
                onClick={exportToPDF}
                className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-rose-600/20 transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                Exporter en PDF
              </button>
            </div>
          </div>

          {/* Consolidated Agent Summary Table */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-300 font-mono uppercase tracking-wider">
                Synthèse Individuelle par Agent ({consolidatedReport.length} agent(s))
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                Période de calcul du 21 au 20
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-mono text-slate-400 uppercase">
                    <th className="p-4">Nom de l'Agent</th>
                    <th className="p-4">Fonction</th>
                    <th className="p-4">Secteur & Agence</th>
                    <th className="p-4 text-center">Total Absences</th>
                    <th className="p-4 text-center">Non Justifiées</th>
                    <th className="p-4 text-center">Justifiées</th>
                    <th className="p-4">Dates d'Absence</th>
                    <th className="p-4">Observations / Remarques</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {consolidatedReport.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500 font-mono">
                        Aucune donnée disponible pour établir le rapport de la période sélectionnée.
                      </td>
                    </tr>
                  ) : (
                    consolidatedReport.map((agent, i) => (
                      <tr key={i} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-4 font-bold text-white font-sans">
                          {agent.employeeName}
                        </td>
                        <td className="p-4 font-mono text-slate-300">
                          {agent.position}
                        </td>
                        <td className="p-4">
                          <div className="text-slate-200 font-semibold">{agent.agencyName}</div>
                          <div className="text-[10px] text-slate-500 font-mono">Secteur {agent.sector}</div>
                        </td>
                        <td className="p-4 text-center font-mono font-extrabold text-amber-400 text-sm">
                          {agent.totalAbsences}
                        </td>
                        <td className="p-4 text-center font-mono font-extrabold text-rose-500 text-sm">
                          {agent.unjustifiedCount}
                        </td>
                        <td className="p-4 text-center font-mono font-extrabold text-emerald-400 text-sm">
                          {agent.justifiedCount}
                        </td>
                        <td className="p-4 font-mono text-[11px] text-slate-300 max-w-[200px]">
                          {agent.datesList.join(', ')}
                        </td>
                        <td className="p-4 text-slate-400 max-w-[240px] text-[11px]">
                          {agent.observations.join(' | ') || '-'}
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

      {/* ADD / EDIT ABSENCE MODAL (Super Admin Only) */}
      <AnimatePresence>
        {showAddModal && isSuperAdmin && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-2xl w-full shadow-2xl relative space-y-6 my-8"
            >
              {/* Modal Header */}
              <div className="flex justify-between items-center border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                    <UserX className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white font-sans">
                      {editingAbsence ? "Modifier la Fiche d'Absence" : "Enregistrer une Nouvelle Absence"}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Formulaire réservé au Super Administrateur (OPS CONTROL)
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSubmitForm} className="space-y-5">
                {formError && (
                  <div className="bg-rose-950/40 border border-rose-800/60 p-3.5 rounded-xl text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Grid row 1: Dates */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 font-mono mb-1.5">
                      Jour de l'absence (*)
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.absenceDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, absenceDate: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 font-mono mb-1.5">
                      Date de la saisie (*)
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.registrationDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, registrationDate: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Grid row 2: Employee Name & Position */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 font-mono mb-1.5">
                      Nom complet de l'agent (*)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Trésor Mukendi"
                      value={formData.employeeName}
                      onChange={(e) => setFormData(prev => ({ ...prev, employeeName: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 font-mono mb-1.5">
                      Fonction de l'agent (*)
                    </label>
                    <select
                      required
                      value={formData.position}
                      onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
                    >
                      {OFFICIAL_POSITIONS.map(pos => (
                        <option key={pos} value={pos}>{pos}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Agency Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 font-mono mb-1.5">
                    Agence (*)
                  </label>
                  <select
                    required
                    value={formData.agencyId}
                    onChange={(e) => setFormData(prev => ({ ...prev, agencyId: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- Sélectionner une agence --</option>
                    {state.agencies.map(a => (
                      <option key={a.id} value={a.id}>
                        {a.name} (Secteur {a.sector} - Manager: {a.manager})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Justification Status Toggle */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 font-mono mb-2">
                    Absence Justifiée ? (*)
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, isJustified: true }))}
                      className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        formData.isJustified
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/10'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Oui (Justifiée)
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, isJustified: false }))}
                      className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        !formData.isJustified
                          ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow-md shadow-rose-500/10'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <XCircle className="w-4 h-4" />
                      Non (Non Justifiée)
                    </button>
                  </div>
                </div>

                {/* Reason (Facultatif) */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 font-mono mb-1.5">
                    Motif de l'absence <span className="text-slate-500 font-normal">(Facultatif)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="ex: Fièvre typhoïde, cas de deuil, problème personnel..."
                    value={formData.reason}
                    onChange={(e) => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Observation */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 font-mono mb-1.5">
                    Observation / Note de contrôle <span className="text-slate-500 font-normal">(Facultatif)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="ex: Billet de sortie de la clinique fourni, absence non signalée sur WhatsApp..."
                    value={formData.observation}
                    onChange={(e) => setFormData(prev => ({ ...prev, observation: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Modal Footer Buttons */}
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
                  >
                    Annuler
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Enregistrement...' : editingAbsence ? 'Mettre à Jour' : 'Valider & Enregistrer'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONFIRMATION MODAL FOR DELETING ABSENCE (Super Admin Only) */}
      <AnimatePresence>
        {absenceToDelete && isSuperAdmin && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative space-y-6"
            >
              {/* Modal Header */}
              <div className="flex items-start gap-4">
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 shrink-0">
                  <Trash2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white font-sans">
                    Confirmer la suppression ?
                  </h3>
                  <p className="text-xs text-rose-400 font-semibold mt-0.5">
                    Seul le Super Administrateur peut exécuter cette action
                  </p>
                </div>
              </div>

              {/* Modal Body / Warning Text */}
              <div className="space-y-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
                <p className="font-medium text-slate-200">
                  Vous êtes sur le point de supprimer définitivement ce dossier d'absence.
                </p>
                <p className="text-rose-400 font-extrabold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Cette opération est irréversible.
                </p>

                {/* Absence Summary Card */}
                <div className="pt-3 mt-1 border-t border-slate-800 text-[11px] font-mono text-slate-400 space-y-1">
                  <div><span className="text-slate-500 font-bold">Agent :</span> <span className="text-white font-bold">{absenceToDelete.employeeName}</span></div>
                  <div><span className="text-slate-500 font-bold">Agence :</span> <span className="text-slate-200">{absenceToDelete.agencyName}</span></div>
                  <div><span className="text-slate-500 font-bold">Jour d'absence :</span> <span className="text-amber-400 font-bold">{formatDateFR(absenceToDelete.absenceDate)}</span></div>
                  <div>
                    <span className="text-slate-500 font-bold">Statut :</span>{' '}
                    <span className={absenceToDelete.isJustified ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {absenceToDelete.isJustified ? 'Justifiée' : 'Non Justifiée'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Actions Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800/60">
                <button
                  type="button"
                  onClick={() => setAbsenceToDelete(null)}
                  disabled={isDeleting}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  Annuler
                </button>

                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-lg shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  {isDeleting ? 'Suppression...' : 'Supprimer définitivement'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
