import React, { useState } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { 
  FileText, 
  Download, 
  Calendar, 
  Layers, 
  Coins, 
  Package, 
  TrendingUp, 
  Sparkles,
  CheckCircle2,
  RefreshCw,
  FileSpreadsheet,
  AlertCircle,
  Building2,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const RapportsModule: React.FC = () => {
  const { state } = useBusinessState();
  const [selectedPeriod, setSelectedPeriod] = useState<'Journalier' | 'Hebdomadaire' | 'Mensuel' | 'Annuel'>('Mensuel');
  const [selectedCategory, setSelectedCategory] = useState<'Finance' | 'Logistique' | 'Dettes' | 'Marketing'>('Finance');
  const [selectedSector, setSelectedSector] = useState<'all' | 'Patrick' | 'Herman'>('all');
  const [selectedAgencyFilter, setSelectedAgencyFilter] = useState<string>('all');
  
  const [exportFormat, setExportFormat] = useState<'PDF' | 'Excel'>('PDF');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [exportStep, setExportStep] = useState('');

  // Filter list of agencies based on sector
  const availableAgencies = selectedSector === 'all'
    ? state.agencies
    : state.agencies.filter(a => a.sector === selectedSector);

  const handleSectorChange = (sector: 'all' | 'Patrick' | 'Herman') => {
    setSelectedSector(sector);
    setSelectedAgencyFilter('all');
  };

  // Compile active report data based on sector/agency filters
  const getReportData = () => {
    const targetAgencies = selectedAgencyFilter !== 'all'
      ? state.agencies.filter(a => a.id === selectedAgencyFilter)
      : availableAgencies;

    const targetAgencyIds = targetAgencies.map(a => a.id);

    return {
      agencies: targetAgencies,
      counterOps: state.counterOperations.filter(op => targetAgencyIds.includes(op.agencyId)),
      officialDebts: (state.officialDebts || []).filter(d => targetAgencyIds.includes(d.agencyId)),
      currentDebts: (state.currentDebts || []).filter(d => targetAgencyIds.includes(d.agencyId)),
      badBills: (state.badBills || []).filter(b => targetAgencyIds.includes(b.agencyId)),
      spinWins: (state.spinWins || []).filter(s => targetAgencyIds.includes(s.agencyId)),
    };
  };

  const reportData = getReportData();

  // 1. Finance Metrics
  const validatedOps = reportData.counterOps.filter(op => op.status === 'Validé');
  const totalIn = validatedOps.filter(op => op.type === 'Entrée').reduce((sum, o) => sum + o.amount, 0);
  const totalOut = validatedOps.filter(op => op.type === 'Sortie').reduce((sum, o) => sum + o.amount, 0);
  const netBalance = totalIn - totalOut;

  // 2. Logistique Metrics (Assume prices converted to FC: 1 USD = 2500 FC)
  const USD_TO_FC_RATE = 2500;
  const totalItems = state.logisticItems.length;
  const totalStockQty = state.logisticItems.reduce((sum, i) => sum + i.availableStock + i.transitStock, 0);
  const totalValueFC = state.logisticItems.reduce((sum, i) => sum + (i.availableStock + i.transitStock) * i.price * USD_TO_FC_RATE, 0);
  const transitCount = state.logisticShipments.filter(s => s.status === 'En transit').length;

  // 3. Dettes Metrics (Combined components for report)
  const totalBookAmount = reportData.agencies.reduce((acc, a) => acc + (a.currentBookAmount || 0), 0);
  const totalOfficialDebts = reportData.officialDebts.reduce((acc, d) => acc + d.amount, 0);
  const totalCurrentDebts = reportData.currentDebts.filter(d => d.status !== 'Soldée').reduce((acc, d) => acc + d.amount, 0);
  const totalBadBills = reportData.badBills.reduce((acc, b) => acc + b.totalAmount, 0);
  const totalSpinWins = reportData.spinWins.reduce((acc, s) => acc + s.amount, 0);
  const physiqueActuelle = totalBookAmount - totalOfficialDebts - totalCurrentDebts - totalBadBills + totalSpinWins;

  // 4. Marketing metrics
  const totalSpins = state.spinActivities.length;
  const redeemedSpins = state.spinActivities.filter(s => s.redeemed).length;
  const conversionRate = totalSpins > 0 ? (redeemedSpins / totalSpins) * 100 : 0;

  // Handle Export Simulation
  const handleExport = async () => {
    setIsExporting(true);
    setExportSuccess(false);
    
    const steps = [
      'Génération du flux de données sectorielles...',
      'Compilation des tables physiques SBMS v1.0...',
      exportFormat === 'PDF' ? 'Calcul de la mise en page PDF certifiée...' : 'Formatage des cellules du tableur Excel...',
      'Génération du condensé de signature électronique...',
      'Document prêt pour archivage !'
    ];

    for (const step of steps) {
      setExportStep(step);
      await new Promise((resolve) => setTimeout(resolve, 600));
    }

    setIsExporting(false);
    setExportSuccess(true);
    
    setTimeout(() => {
      setExportSuccess(false);
    }, 4500);
  };

  return (
    <div className="space-y-8" id="rapports-module">
      
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">
          Centralisation des Rapports & Exports
        </h2>
        <p className="text-sm text-slate-500 font-sans">
          Générez des rapports certifiés de performance financière, d'analyse d'inventaire et d'audit multi-succursales.
        </p>
      </div>

      {/* Control Panel: Filters */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        
        {/* Period Selector */}
        <div className="xl:col-span-3 space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 font-sans">
            <Calendar className="w-4 h-4 text-slate-400" />
            Période du Rapport
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['Journalier', 'Hebdomadaire', 'Mensuel', 'Annuel'] as const).map((period) => (
              <button
                key={period}
                onClick={() => setSelectedPeriod(period)}
                className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer text-center ${
                  selectedPeriod === period
                    ? 'bg-cyan-50 text-cyan-700 border-cyan-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {period}
              </button>
            ))}
          </div>
        </div>

        {/* Category Selector */}
        <div className="xl:col-span-3 space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 font-sans">
            <Layers className="w-4 h-4 text-slate-400" />
            Module Source
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'Finance', label: 'Guichets', icon: Coins },
              { id: 'Logistique', label: 'Stocks', icon: Package },
              { id: 'Dettes', label: 'Trésorerie', icon: TrendingUp },
              { id: 'Marketing', label: 'Campagnes', icon: Sparkles },
            ].map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id as any)}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    selectedCategory === cat.id
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sectors and Agencies filter */}
        <div className="xl:col-span-3 space-y-2">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 font-sans">
            <Building2 className="w-4 h-4 text-slate-400" />
            Secteur & Succursale
          </label>
          <div className="space-y-2">
            <select
              value={selectedSector}
              onChange={(e) => handleSectorChange(e.target.value as any)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-700 font-sans cursor-pointer"
            >
              <option value="all">Tous les secteurs RDC</option>
              <option value="Patrick">Secteur Patrick</option>
              <option value="Herman">Secteur Herman</option>
            </select>

            <select
              value={selectedAgencyFilter}
              onChange={(e) => setSelectedAgencyFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-slate-700 font-sans cursor-pointer"
            >
              <option value="all">
                {selectedSector === 'all' ? 'Toutes les succursales' : `Agences secteur ${selectedSector}`}
              </option>
              {availableAgencies.map((agency) => (
                <option key={agency.id} value={agency.id}>
                  {agency.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Export Action Block */}
        <div className="xl:col-span-3 space-y-3 border-t xl:border-t-0 xl:border-l border-slate-100 pt-4 xl:pt-0 xl:pl-6 flex flex-col justify-between">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 font-sans">
              Format d'exportation
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  checked={exportFormat === 'PDF'}
                  onChange={() => setExportFormat('PDF')}
                  className="accent-cyan-600"
                />
                <span className="flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-rose-500" /> PDF (.pdf)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                <input
                  type="radio"
                  name="format"
                  checked={exportFormat === 'Excel'}
                  onChange={() => setExportFormat('Excel')}
                  className="accent-cyan-600"
                />
                <span className="flex items-center gap-1"><FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" /> Excel (.xlsx)</span>
              </label>
            </div>
          </div>

          <button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all shadow-sm cursor-pointer"
          >
            {isExporting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{isExporting ? 'Compilation...' : 'Télécharger le Rapport'}</span>
          </button>
        </div>
      </div>

      {/* Export Status Feedbacks */}
      <AnimatePresence>
        {isExporting && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-slate-950 text-cyan-200 p-4 rounded-xl border border-cyan-800/50 flex items-center gap-3"
          >
            <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
            <div className="text-xs">
              <p className="font-bold font-sans">Compilation du Rapport ERP active</p>
              <p className="font-mono text-[11px] text-cyan-300 mt-0.5">{exportStep}</p>
            </div>
          </motion.div>
        )}

        {exportSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-emerald-50 text-emerald-700 p-4 rounded-xl border border-emerald-100 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <div className="text-xs font-sans">
                <p className="font-bold">Fichier exporté avec succès !</p>
                <p className="text-emerald-600 mt-0.5">Le rapport de performance {selectedCategory} ({selectedPeriod}) a été modélisé en RDC.</p>
              </div>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-mono font-bold uppercase">{exportFormat} GENERATED</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REPORT CONTENT VIEWPORT */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        
        {/* Document Header */}
        <div className="p-8 border-b border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs bg-slate-900 text-white font-bold font-mono px-2 py-0.5 rounded-sm">ERP SBMS v1.0</span>
                <span className="text-slate-300">•</span>
                <span className="text-xs font-mono font-bold text-cyan-600 uppercase tracking-wide">COMPLIANCE REPORT</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800 font-sans">
                Rapport {selectedPeriod} : Situation {selectedCategory}
              </h3>
              <p className="text-xs text-slate-400 font-sans">
                Portée : <strong className="text-slate-600">{
                  selectedAgencyFilter !== 'all' 
                    ? state.agencies.find(a => a.id === selectedAgencyFilter)?.name 
                    : selectedSector === 'all' 
                    ? 'Toutes les 21 agences RDC' 
                    : `Secteur ${selectedSector} (${reportData.agencies.length} agences)`
                }</strong>
              </p>
              <p className="text-xs text-slate-400 font-sans">
                Généré à Kinshasa, le {new Date().toLocaleDateString('fr-FR')} • Certifié par BM DIGITALE AGENCY
              </p>
            </div>

            <div className="text-right text-slate-400 text-xs font-mono">
              <p className="font-bold text-slate-700">SBMS CONTROL ENGINE</p>
              <p>ID: SBMS-RPT-2026-{(Math.random()*10000).toFixed(0)}</p>
              <p>STATUS: OFFICIEL</p>
            </div>
          </div>
        </div>

        {/* Dynamic content rendering depending on chosen category */}
        <div className="p-8">
          
          {selectedCategory === 'Finance' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="p-4 bg-emerald-50/55 rounded-xl border border-emerald-100/60">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Recettes Validées</p>
                  <p className="text-2xl font-bold font-mono text-emerald-700 mt-1">{formatFC(totalIn)}</p>
                </div>
                <div className="p-4 bg-rose-50/55 rounded-xl border border-rose-100/60">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dépenses Validées</p>
                  <p className="text-2xl font-bold font-mono text-rose-700 mt-1">{formatFC(totalOut)}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Solde Trésorerie Journalière</p>
                  <p className={`text-2xl font-bold font-mono mt-1 ${netBalance >= 0 ? 'text-cyan-700' : 'text-rose-600'}`}>
                    {formatFC(netBalance)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-sans font-bold text-sm text-slate-800 border-b border-slate-100 pb-2">Opérations comptables intégrées au rapport</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead>
                      <tr className="bg-slate-50 font-mono font-bold text-[10px] text-slate-400 uppercase border-b border-slate-100">
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-4">Agence</th>
                        <th className="py-2.5 px-4">Description</th>
                        <th className="py-2.5 px-4">Catégorie</th>
                        <th className="py-2.5 px-4 text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {validatedOps.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-400 italic">Aucune transaction validée sur cette sélection.</td>
                        </tr>
                      ) : (
                        validatedOps.slice(0, 10).map((op) => (
                          <tr key={op.id} className="hover:bg-slate-50/50">
                            <td className="py-3 px-4 font-mono">{op.date}</td>
                            <td className="py-3 px-4 font-semibold">{op.agencyName}</td>
                            <td className="py-3 px-4">{op.description}</td>
                            <td className="py-3 px-4"><span className="bg-slate-100 px-2 py-0.5 rounded text-[10px]">{op.category}</span></td>
                            <td className={`py-3 px-4 text-right font-mono font-bold ${op.type === 'Entrée' ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {op.type === 'Entrée' ? '+' : '-'}{formatFC(op.amount)}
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

          {selectedCategory === 'Logistique' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">Modèles Référencés</p>
                  <p className="text-xl font-bold font-mono text-slate-800 mt-1">{totalItems} fiches</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">Quantité Matériel Totale</p>
                  <p className="text-xl font-bold font-mono text-slate-800 mt-1">{totalStockQty} unités</p>
                </div>
                <div className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100/50">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">Valorisation Patrimoine</p>
                  <p className="text-xl font-bold font-mono text-indigo-700 mt-1">{formatFC(totalValueFC)}</p>
                </div>
                <div className="p-4 bg-amber-50/45 rounded-xl border border-amber-100/50">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">Transferts inter-agences</p>
                  <p className="text-xl font-bold font-mono text-amber-600 mt-1">{transitCount} en transit</p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-sans font-bold text-sm text-slate-800 border-b border-slate-100 pb-2">Inventaire analytique valorisé des équipements Huawei & HP</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead>
                      <tr className="bg-slate-50 font-mono font-bold text-[10px] text-slate-400 uppercase border-b border-slate-100">
                        <th className="py-2.5 px-4">SKU</th>
                        <th className="py-2.5 px-4">Désignation</th>
                        <th className="py-2.5 px-4 text-center">Disponible</th>
                        <th className="py-2.5 px-4 text-center">En transit</th>
                        <th className="py-2.5 px-4 text-right">Unit Price (Est. USD)</th>
                        <th className="py-2.5 px-4 text-right">Valeur Estimée (FC)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {state.logisticItems.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-mono">{item.sku}</td>
                          <td className="py-3 px-4 font-semibold">{item.name}</td>
                          <td className="py-3 px-4 text-center font-mono">{item.availableStock} {item.unit}</td>
                          <td className="py-3 px-4 text-center font-mono text-amber-500">{item.transitStock} {item.unit}</td>
                          <td className="py-3 px-4 text-right font-mono">{item.price} $</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                            {formatFC((item.availableStock + item.transitStock) * item.price * USD_TO_FC_RATE)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {selectedCategory === 'Dettes' && (
            <div className="space-y-6 animate-fade-in">
              {/* Formula overview */}
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                <p className="text-xs font-bold text-slate-700 font-sans">Consolidation du calcul de "Physique Actuelle" (Sélection Courante)</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 text-center text-xs font-mono gap-4 font-bold">
                  <div className="bg-white p-2 rounded border border-slate-100">
                    <p className="text-[9px] text-slate-400 font-sans uppercase">Montant Livre</p>
                    <p className="text-slate-800">{formatFC(totalBookAmount)}</p>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-100">
                    <p className="text-[9px] text-rose-400 font-sans uppercase">- Dette Off</p>
                    <p className="text-rose-600">{formatFC(totalOfficialDebts)}</p>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-100">
                    <p className="text-[9px] text-amber-400 font-sans uppercase">- Dette EC</p>
                    <p className="text-amber-600">{formatFC(totalCurrentDebts)}</p>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-100">
                    <p className="text-[9px] text-red-400 font-sans uppercase">- Mauvais B.</p>
                    <p className="text-red-600">{formatFC(totalBadBills)}</p>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-100">
                    <p className="text-[9px] text-emerald-400 font-sans uppercase">+ Spin Cash</p>
                    <p className="text-emerald-600">{formatFC(totalSpinWins)}</p>
                  </div>
                </div>
                <div className="pt-2 text-right">
                  <span className="text-[10px] font-bold text-slate-400 font-sans">Physique Actuelle Estimée : </span>
                  <strong className="text-sm text-cyan-600 font-mono">{formatFC(physiqueActuelle)}</strong>
                </div>
              </div>

              {/* Lists of components */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                {/* Official Debts */}
                <div className="bg-white rounded-xl border border-slate-100 p-4 space-y-3">
                  <h5 className="font-bold text-slate-800 font-sans">Dettes Officielles ({reportData.officialDebts.length})</h5>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {reportData.officialDebts.length === 0 ? (
                      <p className="text-slate-400 italic">Aucune dette officielle.</p>
                    ) : (
                      reportData.officialDebts.map(d => (
                        <div key={d.id} className="flex justify-between border-b border-slate-50 pb-1.5 font-sans">
                          <span>{d.motif} ({d.agencyName})</span>
                          <span className="font-mono text-rose-600 font-bold">{formatFC(d.amount)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Bad Bills */}
                <div className="bg-white rounded-xl border border-slate-100 p-4 space-y-3">
                  <h5 className="font-bold text-slate-800 font-sans">Pertes Caisse Mauvais Billets ({reportData.badBills.length})</h5>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {reportData.badBills.length === 0 ? (
                      <p className="text-slate-400 italic">Aucune anomalie déclarée.</p>
                    ) : (
                      reportData.badBills.map(b => (
                        <div key={b.id} className="flex justify-between border-b border-slate-50 pb-1.5 font-sans">
                          <span>{b.motif} x{b.quantity} ({b.agencyName})</span>
                          <span className="font-mono text-red-600 font-bold">{formatFC(b.totalAmount)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedCategory === 'Marketing' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">Inscriptions Campagne</p>
                  <p className="text-xl font-bold font-mono text-slate-800 mt-1">{totalSpins} tirages</p>
                </div>
                <div className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100/50">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">Bons Rédimés / Utilisés</p>
                  <p className="text-xl font-bold font-mono text-indigo-700 mt-1">{redeemedSpins} réclamés</p>
                </div>
                <div className="p-4 bg-emerald-50/45 rounded-xl border border-emerald-100/50">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-sans">Taux de Conversion</p>
                  <p className="text-xl font-bold font-mono text-emerald-700 mt-1">{conversionRate.toFixed(1)} %</p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-sans font-bold text-sm text-slate-800 border-b border-slate-100 pb-2">Campagnes de tirages marketing enregistrés</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead>
                      <tr className="bg-slate-50 font-mono font-bold text-[10px] text-slate-400 uppercase border-b border-slate-100">
                        <th className="py-2.5 px-4">Client</th>
                        <th className="py-2.5 px-4">Code Coupon</th>
                        <th className="py-2.5 px-4">Récompense Distribuée</th>
                        <th className="py-2.5 px-4">Date du Spin</th>
                        <th className="py-2.5 px-4 text-center">État</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {state.spinActivities.map((spin) => (
                        <tr key={spin.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 font-bold text-slate-900">{spin.customerName}</td>
                          <td className="py-3 px-4 font-mono text-indigo-600">{spin.voucherCode}</td>
                          <td className="py-3 px-4">{spin.prizeDescription}</td>
                          <td className="py-3 px-4 font-mono text-slate-400">{new Date(spin.spinDate).toLocaleDateString()}</td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${spin.redeemed ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
                              {spin.redeemed ? 'Utilisé' : 'Non Réclamé'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Legal and compliance signature block */}
          <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center text-slate-400 text-[10px] gap-4">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-slate-300" />
              <span>Ce rapport est édité électroniquement et ne requiert pas de signature manuscrite pour valoir ce que de droit.</span>
            </div>
            <p className="font-mono">SBMS INTEGRITY ENGINE V1.0 • AUTO-GEN</p>
          </div>

        </div>

      </div>

    </div>
  );
};
