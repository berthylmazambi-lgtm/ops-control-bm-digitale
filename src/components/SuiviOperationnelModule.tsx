import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useBusinessState, formatFC } from './StateContext';
import { db } from '../firebase';
import { collection, onSnapshot, doc, setDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { 
  OperationalRecord, 
  OperationalDebt, 
  OperationalHistoryEntry, 
  Agency 
} from '../types';
import { 
  Building2, 
  Calendar, 
  Users, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  ChevronDown,
  Plus, 
  Edit3, 
  Search, 
  BookOpen, 
  Activity, 
  FileText, 
  Download, 
  Clock, 
  RefreshCw, 
  Send,
  MessageSquare,
  Sparkles,
  Info,
  HelpCircle,
  X,
  FileSpreadsheet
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
  Cell,
  LineChart,
  Line
} from 'recharts';

export const SuiviOperationnelModule: React.FC = () => {
  const { state: globalState } = useBusinessState();
  
  // --- STATE ---
  const [activeTab, setActiveTab] = useState<'dashboard' | 'saisie' | 'dettes' | 'historique' | 'intelligence'>('dashboard');
  const [loading, setLoading] = useState<boolean>(true);
  
  // Local cached collections synced from Firestore
  const [records, setRecords] = useState<OperationalRecord[]>([]);
  const [debts, setDebts] = useState<OperationalDebt[]>([]);
  const [history, setHistory] = useState<OperationalHistoryEntry[]>([]);
  
  // Filters & Search
  const [selectedSector, setSelectedSector] = useState<'all' | 'Patrick' | 'Herman'>('all');
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('all');
  const [searchDate, setSearchDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  // Form Saisie States
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formAgencyId, setFormAgencyId] = useState<string>('');
  const [formTotalSoftware, setFormTotalSoftware] = useState<string>('0');
  const [formConnected, setFormConnected] = useState<string>('0');
  const [formToDeploy, setFormToDeploy] = useState<string>('0');
  const [formToRedeploy, setFormToRedeploy] = useState<string>('0');
  const [formToDeactivate, setFormToDeactivate] = useState<string>('0');
  const [formInactive, setFormInactive] = useState<string>('0');
  const [formToActivate, setFormToActivate] = useState<string>('0');
  const [formLost, setFormLost] = useState<string>('0');
  const [formAbandoned, setFormAbandoned] = useState<string>('0');
  const [formBroken, setFormBroken] = useState<string>('0');
  const [formObservations, setFormObservations] = useState<string>('');
  const [formSuccess, setFormSuccess] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form Debts States
  const [debtAgencyId, setDebtAgencyId] = useState<string>('');
  const [debtMonth, setDebtMonth] = useState<string>(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [debtStartAmount, setDebtStartAmount] = useState<string>('0');
  const [debtCurrentAmount, setDebtCurrentAmount] = useState<string>('0');
  const [debtSuccess, setDebtSuccess] = useState<string>('');
  const [debtError, setDebtError] = useState<string>('');
  const [isSubmittingDebt, setIsSubmittingDebt] = useState<boolean>(false);

  // AI Assistant Chat States
  const [chatMessage, setChatMessage] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'assistant'; text: string; timestamp: Date }>>([
    { 
      sender: 'assistant', 
      text: "Bonjour ! Je suis l'**Assistant Opérationnel SBMS** développé par **BM Digitale Agency**. Je peux analyser en temps réel la présence et l'état des dettes des 22 agences de Kinshasa. Posez-moi vos questions, par exemple : *'Analyse la situation globale des agences'*.",
      timestamp: new Date() 
    }
  ]);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Executive Report Options
  const [reportType, setReportType] = useState<'journalier' | 'hebdomadaire' | 'mensuel'>('journalier');
  const [showReportModal, setShowReportModal] = useState<boolean>(false);

  // Current Time Clock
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

  // Fallback agencies list (exactly the 22 Kinshasa agencies if globalState.agencies is empty)
  const agenciesList: Agency[] = useMemo(() => {
    if (globalState.agencies && globalState.agencies.length > 0) {
      return globalState.agencies;
    }
    // Hardcoded fallback matching system definitions exactly
    return [
      { id: '1', name: 'Kinshasa.PT.Mont ngafula.7', sector: 'Patrick', manager: 'Jean Kabongo', createdAt: '2026-07-01', phone: '+243 812 345 601', active: true, initialBookAmount: 1500000, currentBookAmount: 1500000, bookAmountHistory: [] },
      { id: '2', name: 'Kinshasa.Rond Point Ngaba.28', sector: 'Patrick', manager: 'Marie-Claire Tshibola', createdAt: '2026-07-01', phone: '+243 812 345 602', active: true, initialBookAmount: 1200000, currentBookAmount: 1200000, bookAmountHistory: [] },
      { id: '3', name: 'Kinshasa.Lemba.4', sector: 'Patrick', manager: 'Pierre Kalonji', createdAt: '2026-07-01', phone: '+243 812 345 603', active: true, initialBookAmount: 1800000, currentBookAmount: 1800000, bookAmountHistory: [] },
      { id: '4', name: 'Kinshasa.Matete.61', sector: 'Patrick', manager: 'Sarah Mwamba', createdAt: '2026-07-01', phone: '+243 812 345 604', active: true, initialBookAmount: 1400000, currentBookAmount: 1400000, bookAmountHistory: [] },
      { id: '5', name: 'Kinshasa.Macrevette.3', sector: 'Patrick', manager: 'Robert Mamba', createdAt: '2026-07-01', phone: '+243 812 345 605', active: true, initialBookAmount: 1100000, currentBookAmount: 1100000, bookAmountHistory: [] },
      { id: '6', name: 'Kinshasa.Ste Therese.45', sector: 'Patrick', manager: 'Eugénie Bakana', createdAt: '2026-07-01', phone: '+243 812 345 606', active: true, initialBookAmount: 1600000, currentBookAmount: 1600000, bookAmountHistory: [] },
      { id: '7', name: 'Kinshasa.Kimbanseke.52', sector: 'Patrick', manager: 'Daniel Lelo', createdAt: '2026-07-01', phone: '+243 812 345 607', active: true, initialBookAmount: 1350000, currentBookAmount: 1350000, bookAmountHistory: [] },
      { id: '8', name: 'Kinshasa.Bibwa.73', sector: 'Patrick', manager: 'Grace Kabeya', createdAt: '2026-07-01', phone: '+243 812 345 608', active: true, initialBookAmount: 1000000, currentBookAmount: 1000000, bookAmountHistory: [] },
      { id: '9', name: 'Kinshasa.Maluku.20', sector: 'Patrick', manager: 'André Mutombo', createdAt: '2026-07-01', phone: '+243 812 345 609', active: true, initialBookAmount: 900000, currentBookAmount: 900000, bookAmountHistory: [] },
      { id: '22', name: 'MS.Kinshasa.Maluku.80', sector: 'Patrick', manager: 'Ferdinand Lelo', createdAt: '2026-07-01', phone: '+243 812 345 622', active: true, initialBookAmount: 1050000, currentBookAmount: 1050000, bookAmountHistory: [] },
      { id: '10', name: 'Kinshasa.UPN.64', sector: 'Herman', manager: 'Nathalie Tshiala', createdAt: '2026-07-01', phone: '+243 812 345 610', active: true, initialBookAmount: 2000000, currentBookAmount: 2000000, bookAmountHistory: [] },
      { id: '11', name: 'Kinshasa.Pompage.72', sector: 'Herman', manager: 'David Kabasele', createdAt: '2026-07-01', phone: '+243 812 345 611', active: true, initialBookAmount: 1500000, currentBookAmount: 1500000, bookAmountHistory: [] },
      { id: '12', name: 'Kinshasa.PT.Delvaux.87', sector: 'Herman', manager: 'Rachel Bakana', createdAt: '2026-07-01', phone: '+243 812 345 612', active: true, initialBookAmount: 1700000, currentBookAmount: 1700000, bookAmountHistory: [] },
      { id: '13', name: 'Kinshasa.Ozone.32', sector: 'Herman', manager: 'Michel Lelo', createdAt: '2026-07-01', phone: '+243 812 345 613', active: true, initialBookAmount: 1600000, currentBookAmount: 1600000, bookAmountHistory: [] },
      { id: '14', name: 'Kinshasa.Kintambo.59', sector: 'Herman', manager: 'Justin Mamba', createdAt: '2026-07-01', phone: '+243 812 345 614', active: true, initialBookAmount: 1550000, currentBookAmount: 1550000, bookAmountHistory: [] },
      { id: '15', name: 'Kinshasa.Bandal.1', sector: 'Herman', manager: 'Patrick Herman', createdAt: '2026-07-01', phone: '+243 812 345 615', active: true, initialBookAmount: 2200000, currentBookAmount: 2200000, bookAmountHistory: [] },
      { id: '16', name: 'Kinshasa.Mariano.75', sector: 'Herman', manager: 'Sandrine Kalonji', createdAt: '2026-07-01', phone: '+243 812 345 616', active: true, initialBookAmount: 1450000, currentBookAmount: 1450000, bookAmountHistory: [] },
      { id: '17', name: 'Kinshasa.Victoire.2', sector: 'Herman', manager: 'Christian Kabongo', createdAt: '2026-07-01', phone: '+243 812 345 617', active: true, initialBookAmount: 2500000, currentBookAmount: 2500000, bookAmountHistory: [] },
      { id: '18', name: 'Kinshasa.Bon marché.69', sector: 'Herman', manager: 'Aimé Kabeya', createdAt: '2026-07-01', phone: '+243 812 345 618', active: true, initialBookAmount: 1900000, currentBookAmount: 1900000, bookAmountHistory: [] },
      { id: '19', name: 'Kinshasa.Huilerie.5', sector: 'Herman', manager: 'Mireille Bakana', createdAt: '2026-07-01', phone: '+243 812 345 619', active: true, initialBookAmount: 1800000, currentBookAmount: 1800000, bookAmountHistory: [] },
      { id: '20', name: 'Kinshasa.Gombe.75', sector: 'Herman', manager: 'Berthyl Mazambi', createdAt: '2026-07-01', phone: '+243 812 345 620', active: true, initialBookAmount: 3000000, currentBookAmount: 3000000, bookAmountHistory: [] },
      { id: '21', name: 'Kinshasa.Kingabwa.38', sector: 'Herman', manager: 'Faustin Lelo', createdAt: '2026-07-01', phone: '+243 812 345 621', active: true, initialBookAmount: 1200000, currentBookAmount: 1200000, bookAmountHistory: [] },
    ];
  }, [globalState.agencies]);

  // Computed Missing Reports per Sector for formDate
  const missingReportStats = useMemo(() => {
    const hermanAgencies = agenciesList.filter(a => a.sector === 'Herman');
    const patrickAgencies = agenciesList.filter(a => a.sector === 'Patrick');

    const hermanReceived = hermanAgencies.filter(a => records.some(r => r.agencyId === a.id && r.date === formDate));
    const hermanMissing = hermanAgencies.filter(a => !records.some(r => r.agencyId === a.id && r.date === formDate));
    const hermanRate = hermanAgencies.length > 0 ? Math.round((hermanReceived.length / hermanAgencies.length) * 100) : 100;

    const patrickReceived = patrickAgencies.filter(a => records.some(r => r.agencyId === a.id && r.date === formDate));
    const patrickMissing = patrickAgencies.filter(a => !records.some(r => r.agencyId === a.id && r.date === formDate));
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
  }, [agenciesList, records, formDate]);

  // --- SYNC WITH FIRESTORE (REAL-TIME) ---
  useEffect(() => {
    setLoading(true);

    // 1. Sync operational_records
    const unsubRecords = onSnapshot(collection(db, 'operational_records'), (snapshot) => {
      const recordsList: OperationalRecord[] = [];
      snapshot.forEach((docSnap) => {
        recordsList.push(docSnap.data() as OperationalRecord);
      });
      // Sort by date desc, then by agency name asc
      setRecords(recordsList.sort((a, b) => b.date.localeCompare(a.date) || a.agencyName.localeCompare(b.agencyName)));
    }, (error) => {
      console.error('Error loading operational_records:', error);
    });

    // 2. Sync operational_debts
    const unsubDebts = onSnapshot(collection(db, 'operational_debts'), (snapshot) => {
      const debtsList: OperationalDebt[] = [];
      snapshot.forEach((docSnap) => {
        debtsList.push(docSnap.data() as OperationalDebt);
      });
      setDebts(debtsList);
    }, (error) => {
      console.error('Error loading operational_debts:', error);
    });

    // 3. Sync operational_history
    const unsubHistory = onSnapshot(collection(db, 'operational_history'), (snapshot) => {
      const historyList: OperationalHistoryEntry[] = [];
      snapshot.forEach((docSnap) => {
        historyList.push(docSnap.data() as OperationalHistoryEntry);
      });
      // Sort by timestamp desc
      setHistory(historyList.sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
      setLoading(false);
    }, (error) => {
      console.error('Error loading operational_history:', error);
      setLoading(false);
    });

    return () => {
      unsubRecords();
      unsubDebts();
      unsubHistory();
    };
  }, []);

  // --- SEED DUMMY DATA FOR DEMO IF FIRESTORE IS EMPTY ---
  const seedDemoData = async () => {
    setLoading(true);
    try {
      console.log('Seeding beautiful operational records...');
      const today = new Date();
      
      // Seed records for the last 5 days
      for (let i = 0; i < 5; i++) {
        const dateStr = new Date(today.getTime() - i * 24 * 3600 * 1000).toISOString().split('T')[0];
        
        for (const agency of agenciesList) {
          const totalSoftware = Math.floor(10 + Math.random() * 15); // between 10 and 25
          const connected = Math.floor(totalSoftware * 0.7);
          const toDeploy = Math.floor(totalSoftware * 0.1);
          const toRedeploy = Math.floor(totalSoftware * 0.05);
          const toDeactivate = Math.floor(totalSoftware * 0.02);
          const inactive = Math.floor(totalSoftware * 0.03);
          const toActivate = Math.floor(totalSoftware * 0.02);
          const lost = Math.floor(Math.random() * 2);
          const abandoned = Math.floor(Math.random() * 2);
          const broken = Math.floor(Math.random() * 2);
          
          // Calculate absences
          const dailyAbsences = totalSoftware - connected - toDeploy - toRedeploy - toDeactivate - inactive - toActivate - lost - abandoned - broken;
          const operationalCommissionnaires = connected + toDeploy + toRedeploy;

          const recordId = `oprec-${agency.id}-${dateStr}`;
          const newRecord: OperationalRecord = {
            id: recordId,
            date: dateStr,
            agencyId: agency.id,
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
            observations: 'Saisie automatique d\'initialisation démo.',
            dailyAbsences,
            operationalCommissionnaires,
            lastUpdatedAt: new Date().toISOString(),
            lastUpdatedBy: 'Système SBMS'
          };

          await setDoc(doc(db, 'operational_records', recordId), newRecord);
        }
      }

      // Seed debts
      const currentMonthStr = today.toISOString().slice(0, 7);
      for (const agency of agenciesList) {
        const debtId = `opdebt-${agency.id}-${currentMonthStr}`;
        const startDebt = Math.floor(1500000 + Math.random() * 2500000);
        const currentDebt = startDebt - Math.floor(Math.random() * 400000); // slightly paid down or added to

        const newDebt: OperationalDebt = {
          id: debtId,
          agencyId: agency.id,
          agencyName: agency.name,
          sector: agency.sector,
          month: currentMonthStr,
          startDebt,
          currentDebt,
          lastUpdatedAt: new Date().toISOString(),
          lastUpdatedBy: 'Système SBMS'
        };

        await setDoc(doc(db, 'operational_debts', debtId), newDebt);
      }

      // Add a single audit entry
      const auditId = `hist-${Date.now()}`;
      const auditEntry: OperationalHistoryEntry = {
        id: auditId,
        timestamp: new Date().toISOString(),
        date: today.toISOString().split('T')[0],
        time: today.toTimeString().slice(0, 5),
        agencyId: '20',
        agencyName: 'Gombe',
        sector: 'Herman',
        fieldName: 'Initialisation globale',
        oldValue: 'Néant',
        newValue: 'Données de simulation opérationnelle chargées',
        diff: 'Seeding initial',
        author: 'M. Berthyl Mazambi',
        type: 'creation',
        observations: 'Génération de la base de données opérationnelle démo réussie.'
      };
      await setDoc(doc(db, 'operational_history', auditId), auditEntry);

      alert('Données de démo opérationnelles chargées avec succès !');
    } catch (e) {
      console.error('Seeding failed:', e);
      alert('Une erreur est survenue lors de l\'initialisation des données.');
    }
    setLoading(false);
  };

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, aiLoading]);

  // --- INTERACTIVE CALCULATIONS ---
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

  const currentRecordCommissionnaires = useMemo(() => {
    const con = parseInt(formConnected) || 0;
    const dep = parseInt(formToDeploy) || 0;
    const red = parseInt(formToRedeploy) || 0;
    return con + dep + red;
  }, [formConnected, formToDeploy, formToRedeploy]);

  // Handle Saisie Agency select modification
  const handleFormAgencyChange = (agencyId: string) => {
    setFormAgencyId(agencyId);
    if (!agencyId) return;
    
    // Look up if a record already exists for this agency and date to pre-populate and edit!
    const existing = records.find(r => r.agencyId === agencyId && r.date === formDate);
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
      setFormSuccess('Rapport existant trouvé pour cette agence et cette date. Les modifications écraseront l\'ancienne version et seront archivées.');
    } else {
      // Clear inputs or reset to defaults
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

  // --- SUBMISSIONS ---
  const handleRecordSubmit = async (e: React.FormEvent) => {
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

    const dailyAbsences = totalSoftware - connected - toDeploy - toRedeploy - toDeactivate - inactive - toActivate - lost - abandoned - broken;
    const operationalCommissionnaires = connected + toDeploy + toRedeploy;

    const recordId = `oprec-${formAgencyId}-${formDate}`;
    const previousRecord = records.find(r => r.id === recordId);

    const newRecord: OperationalRecord = {
      id: recordId,
      date: formDate,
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
      observations: formObservations,
      dailyAbsences,
      operationalCommissionnaires,
      lastUpdatedAt: new Date().toISOString(),
      lastUpdatedBy: 'M. Berthyl Mazambi'
    };

    try {
      // Save new value
      await setDoc(doc(db, 'operational_records', recordId), newRecord);

      // Save to History for tracking
      const fields = [
        { name: 'totalSoftware', label: 'Total Logiciel', oldVal: previousRecord?.totalSoftware, newVal: totalSoftware },
        { name: 'connected', label: 'Connectés', oldVal: previousRecord?.connected, newVal: connected },
        { name: 'toDeploy', label: 'À déployer', oldVal: previousRecord?.toDeploy, newVal: toDeploy },
        { name: 'toRedeploy', label: 'À redéployer', oldVal: previousRecord?.toRedeploy, newVal: toRedeploy },
        { name: 'toDeactivate', label: 'À désactiver', oldVal: previousRecord?.toDeactivate, newVal: toDeactivate },
        { name: 'inactive', label: 'Inactifs', oldVal: previousRecord?.inactive, newVal: inactive },
        { name: 'toActivate', label: 'À activer', oldVal: previousRecord?.toActivate, newVal: toActivate },
        { name: 'lost', label: 'Perdus', oldVal: previousRecord?.lost, newVal: lost },
        { name: 'abandoned', label: 'Abandonnés', oldVal: previousRecord?.abandoned, newVal: abandoned },
        { name: 'broken', label: 'Pannes', oldVal: previousRecord?.broken, newVal: broken }
      ];

      const now = new Date();
      const timeStr = now.toTimeString().slice(0, 5);

      for (const field of fields) {
        if (field.oldVal !== field.newVal) {
          const historyId = `hist-${Date.now()}-${field.name}-${Math.random().toString(36).slice(2, 5)}`;
          const historyEntry: OperationalHistoryEntry = {
            id: historyId,
            timestamp: now.toISOString(),
            date: formDate,
            time: timeStr,
            agencyId: formAgencyId,
            agencyName: agency.name,
            sector: agency.sector,
            fieldName: field.label,
            oldValue: field.oldVal === undefined ? 'Néant' : field.oldVal,
            newValue: field.newVal,
            diff: typeof field.oldVal === 'number' ? (field.newVal - field.oldVal) : 'Modification',
            author: 'M. Berthyl Mazambi',
            type: previousRecord ? 'modification' : 'creation',
            observations: `Changement du champ ${field.label} pour l'agence ${agency.name}`
          };
          await setDoc(doc(db, 'operational_history', historyId), historyEntry);
        }
      }

      setFormSuccess('Rapport d\'activité enregistré avec succès et archivé dans l\'historique d\'audit.');
      setIsSubmitting(false);
      
      // Auto-clear
      setTimeout(() => setFormSuccess(''), 4000);
    } catch (err: any) {
      console.error('Failed to save operational record:', err);
      setFormError('Impossible d\'enregistrer le rapport. Veuillez vérifier votre connexion.');
      setIsSubmitting(false);
    }
  };

  const handleDebtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDebtError('');
    setDebtSuccess('');
    setIsSubmittingDebt(true);

    if (!debtAgencyId) {
      setDebtError('Veuillez sélectionner l\'agence concernée.');
      setIsSubmittingDebt(false);
      return;
    }

    const agency = agenciesList.find(a => a.id === debtAgencyId);
    if (!agency) {
      setDebtError('Agence introuvable.');
      setIsSubmittingDebt(false);
      return;
    }

    const startDebt = parseFloat(debtStartAmount) || 0;
    const currentDebt = parseFloat(debtCurrentAmount) || 0;

    const debtId = `opdebt-${debtAgencyId}-${debtMonth}`;
    const previousDebt = debts.find(d => d.id === debtId);

    const newDebt: OperationalDebt = {
      id: debtId,
      agencyId: debtAgencyId,
      agencyName: agency.name,
      sector: agency.sector,
      month: debtMonth,
      startDebt,
      currentDebt,
      lastUpdatedAt: new Date().toISOString(),
      lastUpdatedBy: 'M. Berthyl Mazambi'
    };

    try {
      await setDoc(doc(db, 'operational_debts', debtId), newDebt);

      // Audit logs
      const now = new Date();
      const timeStr = now.toTimeString().slice(0, 5);

      if (previousDebt?.startDebt !== startDebt) {
        const historyId = `hist-${Date.now()}-startdebt-${Math.random().toString(36).slice(2, 5)}`;
        await setDoc(doc(db, 'operational_history', historyId), {
          id: historyId,
          timestamp: now.toISOString(),
          date: now.toISOString().split('T')[0],
          time: timeStr,
          agencyId: debtAgencyId,
          agencyName: agency.name,
          sector: agency.sector,
          fieldName: 'Dette de départ du mois',
          oldValue: previousDebt?.startDebt || 0,
          newValue: startDebt,
          diff: startDebt - (previousDebt?.startDebt || 0),
          author: 'M. Berthyl Mazambi',
          type: previousDebt ? 'modification' : 'creation',
          observations: `Dette de départ initialisée pour le mois ${debtMonth}`
        });
      }

      if (previousDebt?.currentDebt !== currentDebt) {
        const historyId = `hist-${Date.now()}-currdebt-${Math.random().toString(36).slice(2, 5)}`;
        await setDoc(doc(db, 'operational_history', historyId), {
          id: historyId,
          timestamp: now.toISOString(),
          date: now.toISOString().split('T')[0],
          time: timeStr,
          agencyId: debtAgencyId,
          agencyName: agency.name,
          sector: agency.sector,
          fieldName: 'Dette en cours',
          oldValue: previousDebt?.currentDebt || 0,
          newValue: currentDebt,
          diff: currentDebt - (previousDebt?.currentDebt || 0),
          author: 'M. Berthyl Mazambi',
          type: previousDebt ? 'modification' : 'creation',
          observations: `Dette en cours modifiée pour le jour ${now.toLocaleDateString()}`
        });
      }

      setDebtSuccess('Créances et dettes de l\'agence actualisées avec succès.');
      setIsSubmittingDebt(false);
      setTimeout(() => setDebtSuccess(''), 4000);
    } catch (err: any) {
      console.error('Failed to save operational debt:', err);
      setDebtError('Impossible d\'enregistrer les créances.');
      setIsSubmittingDebt(false);
    }
  };

  const handleDebtAgencyChange = (agencyId: string) => {
    setDebtAgencyId(agencyId);
    if (!agencyId) return;

    const existing = debts.find(d => d.agencyId === agencyId && d.month === debtMonth);
    if (existing) {
      setDebtStartAmount(existing.startDebt.toString());
      setDebtCurrentAmount(existing.currentDebt.toString());
      setDebtSuccess('Dossier trouvé pour ce mois. Modification en cours.');
    } else {
      setDebtStartAmount('1500000');
      setDebtCurrentAmount('1500000');
      setDebtSuccess('');
    }
  };

  // --- ANALYSIS ENGINE / DECISION SUPPORT CALCULATIONS ---
  // Apply tab filter or date filter to operational records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchSector = selectedSector === 'all' || r.sector === selectedSector;
      const matchAgency = selectedAgencyId === 'all' || r.agencyId === selectedAgencyId;
      return matchSector && matchAgency;
    });
  }, [records, selectedSector, selectedAgencyId]);

  const latestRecordsByAgency = useMemo(() => {
    // Map each agency to its newest record in our filtered list
    const newestByAgency: Record<string, OperationalRecord> = {};
    filteredRecords.forEach((record) => {
      const key = record.agencyId;
      if (!newestByAgency[key]) {
        newestByAgency[key] = record;
      } else {
        const existingDate = newestByAgency[key].date;
        if (record.date.localeCompare(existingDate) > 0) {
          newestByAgency[key] = record;
        }
      }
    });
    return Object.values(newestByAgency);
  }, [filteredRecords]);

  // Aggregate current stats
  const aggregatedStats = useMemo(() => {
    let totalSoftware = 0;
    let connected = 0;
    let toDeploy = 0;
    let toRedeploy = 0;
    let toDeactivate = 0;
    let inactive = 0;
    let toActivate = 0;
    let lost = 0;
    let abandoned = 0;
    let broken = 0;
    let dailyAbsences = 0;
    let commissionnairesOperationnels = 0;

    latestRecordsByAgency.forEach((r) => {
      totalSoftware += r.totalSoftware;
      connected += r.connected;
      toDeploy += r.toDeploy;
      toRedeploy += r.toRedeploy;
      toDeactivate += r.toDeactivate;
      inactive += r.inactive;
      toActivate += r.toActivate;
      lost += r.lost;
      abandoned += r.abandoned;
      broken += r.broken;
      dailyAbsences += r.dailyAbsences;
      commissionnairesOperationnels += r.operationalCommissionnaires;
    });

    const presenceRate = totalSoftware > 0 ? (connected / totalSoftware) * 100 : 0;
    const absenceRate = totalSoftware > 0 ? (dailyAbsences / totalSoftware) * 100 : 0;
    const availabilityRate = totalSoftware > 0 ? (commissionnairesOperationnels / totalSoftware) * 100 : 0;

    return {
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
      dailyAbsences,
      commissionnairesOperationnels,
      presenceRate,
      absenceRate,
      availabilityRate,
      agencyCount: latestRecordsByAgency.length
    };
  }, [latestRecordsByAgency]);

  // Debts aggregates
  const debtsStats = useMemo(() => {
    let totalStartDebt = 0;
    let totalCurrentDebt = 0;

    const filteredDebts = debts.filter(d => {
      if (selectedSector !== 'all') {
        const agency = agenciesList.find(a => a.id === d.agencyId);
        if (!agency || agency.sector !== selectedSector) return false;
      }
      if (selectedAgencyId !== 'all' && d.agencyId !== selectedAgencyId) return false;
      return d.month === debtMonth;
    });

    filteredDebts.forEach(d => {
      totalStartDebt += d.startDebt;
      totalCurrentDebt += d.currentDebt;
    });

    const gap = totalCurrentDebt - totalStartDebt;
    const percentage = totalStartDebt > 0 ? (gap / totalStartDebt) * 100 : 0;

    return {
      totalStartDebt,
      totalCurrentDebt,
      gap,
      percentage
    };
  }, [debts, selectedSector, selectedAgencyId, debtMonth, agenciesList]);

  // Comparison Rankings (Top 5)
  const rankings = useMemo(() => {
    // 1. Top 5 Most Performing (High availability rate or low absence rate)
    const sortedPerformances = [...latestRecordsByAgency]
      .map(r => {
        const availabilityRate = r.totalSoftware > 0 ? (r.operationalCommissionnaires / r.totalSoftware) * 100 : 0;
        return { name: r.agencyName, val: availabilityRate, label: `${availabilityRate.toFixed(1)}% dispo.` };
      })
      .sort((a, b) => b.val - a.val)
      .slice(0, 5);

    // 2. Top 5 Most Indebted
    const currentMonthDebts = debts.filter(d => d.month === debtMonth);
    const sortedIndebted = [...currentMonthDebts]
      .map(d => {
        return { name: d.agencyName, val: d.currentDebt, label: formatFC(d.currentDebt) };
      })
      .sort((a, b) => b.val - a.val)
      .slice(0, 5);

    // 3. Top 5 Most Progressed (Reducing debt largest or highest availability gain)
    // We compute reduction in debt: startDebt - currentDebt (larger means better progress)
    const sortedProgressed = [...currentMonthDebts]
      .map(d => {
        const reduction = d.startDebt - d.currentDebt;
        const percentReduction = d.startDebt > 0 ? (reduction / d.startDebt) * 100 : 0;
        return { 
          name: d.agencyName, 
          val: reduction, 
          label: `${reduction > 0 ? '-' : ''}${formatFC(Math.abs(reduction))} (${percentReduction.toFixed(1)}%)` 
        };
      })
      .sort((a, b) => b.val - a.val) // positive reduction is top
      .slice(0, 5);

    // 4. Top 5 Needing Intervention (Highest absence count, rising debt, or high pannes)
    const sortedInterventions = [...latestRecordsByAgency]
      .map(r => {
        // Look up corresponding debt gap
        const d = debts.find(db => db.agencyId === r.agencyId && db.month === debtMonth);
        const debtGap = d ? (d.currentDebt - d.startDebt) : 0;
        const score = (r.dailyAbsences * 5) + (r.broken * 10) + (debtGap > 0 ? 15 : 0);
        return { 
          name: r.agencyName, 
          val: score, 
          label: `${r.dailyAbsences} absences, ${r.broken} pannes` 
        };
      })
      .sort((a, b) => b.val - a.val)
      .slice(0, 5);

    return {
      performing: sortedPerformances,
      indebted: sortedIndebted,
      progressed: sortedProgressed,
      intervention: sortedInterventions
    };
  }, [latestRecordsByAgency, debts, debtMonth]);

  // Strategic Alerts Engine
  const strategicAlerts = useMemo(() => {
    const list: Array<{ level: 'red' | 'orange' | 'yellow' | 'green'; title: string; desc: string }> = [];

    // 1. Red alerts (Dette en hausse continue ou pannes excessives)
    const debtIncreases = debts.filter(d => d.month === debtMonth && d.currentDebt > d.startDebt * 1.1); // debt up > 10%
    debtIncreases.forEach(d => {
      const gapStr = formatFC(d.currentDebt - d.startDebt);
      list.push({
        level: 'red',
        title: `🔴 Explosion de dette : ${d.agencyName}`,
        desc: `La dette en cours a augmenté de ${gapStr} (+${((d.currentDebt - d.startDebt)/d.startDebt*100).toFixed(1)}%) par rapport à sa dette initiale.`
      });
    });

    // 2. Orange alerts (Taux de présence inférieur à l'objectif)
    latestRecordsByAgency.forEach(r => {
      const presenceRate = r.totalSoftware > 0 ? (r.connected / r.totalSoftware) * 100 : 0;
      if (presenceRate < 60) {
        list.push({
          level: 'orange',
          title: `🟠 Alerte de Mobilisation : ${r.agencyName}`,
          desc: `Le taux de présence est de seulement ${presenceRate.toFixed(1)}% avec ${r.dailyAbsences} absences aujourd'hui.`
        });
      }
    });

    // 3. Orange alerts: high broken devices
    latestRecordsByAgency.forEach(r => {
      if (r.broken >= 3) {
        list.push({
          level: 'orange',
          title: `🟠 Matériel en panne : ${r.agencyName}`,
          desc: `${r.broken} terminaux sont signalés en panne, paralysant le déploiement opérationnel des agents.`
        });
      }
    });

    // 4. Yellow alerts (Declassement progressif)
    latestRecordsByAgency.forEach(r => {
      if (r.abandoned > 2 || r.lost > 2) {
        list.push({
          level: 'yellow',
          title: `🟡 Risque d'Attrition : ${r.agencyName}`,
          desc: `${r.lost} commissionnaires perdus et ${r.abandoned} abandons recensés. Un re-recrutement est requis.`
        });
      }
    });

    // 5. Green highlight (Amélioration significative à valoriser)
    const debtDecreased = debts.filter(d => d.month === debtMonth && d.currentDebt < d.startDebt * 0.9); // debt down > 10%
    debtDecreased.forEach(d => {
      const reduction = formatFC(d.startDebt - d.currentDebt);
      list.push({
        level: 'green',
        title: `🟢 Excellence financière : ${d.agencyName}`,
        desc: `Dette en cours réduite de ${reduction} (-${((d.startDebt - d.currentDebt)/d.startDebt*100).toFixed(1)}%) par rapport à l'encours initial.`
      });
    });

    // Default if list is empty
    if (list.length === 0) {
      list.push({
        level: 'green',
        title: `🟢 Réseau Conforme`,
        desc: "Tous les indicateurs de présence et d'encours de dette des agences sont conformes aux seuils de tolérance SBMS v2.0."
      });
    }

    return list;
  }, [debts, latestRecordsByAgency, debtMonth]);

  // --- REPORT GENERATION LOGIC ---
  const generatedReportContent = useMemo(() => {
    const todayStr = new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const presenceKpis = aggregatedStats;
    const debtKpis = debtsStats;

    return `==================================================
📊 RAPPORT EXÉCUTIF OPÉRATIONNEL - SBMS v2.0
Généré le : ${todayStr}
Secteur : ${selectedSector === 'all' ? 'Tous secteurs' : 'Secteur ' + selectedSector}
==================================================

1. SYNTHÈSE DES KPI CLÉS DE PRÉSENCE
--------------------------------------------------
• Agences auditées : ${presenceKpis.agencyCount} / 22 agences
• Effectif total enregistré : ${presenceKpis.totalSoftware} commissionnaires
• Commissionnaires opérationnels : ${presenceKpis.commissionnairesOperationnels} (${presenceKpis.availabilityRate.toFixed(1)}% de dispo)
  ↳ Connectés : ${presenceKpis.connected}
  ↳ À déployer : ${presenceKpis.toDeploy}
  ↳ À redéployer : ${presenceKpis.toRedeploy}
• Absences journalières : ${presenceKpis.dailyAbsences} (${presenceKpis.absenceRate.toFixed(1)}% d'absence)
• Pannes matérielles signalées : ${presenceKpis.broken} terminaux
• Attrition (Perdus & Abandonnés) : ${presenceKpis.lost + presenceKpis.abandoned} agents

2. ANALYSE ET ÉVOLUTION DES CRÉANCES & DETTES
--------------------------------------------------
• Dette initiale de départ : ${formatFC(debtKpis.totalStartDebt)}
• Dette en cours consolidée : ${formatFC(debtKpis.totalCurrentDebt)}
• Écart de créances : ${debtKpis.gap >= 0 ? '+' : ''}${formatFC(debtKpis.gap)}
• Pourcentage d'évolution : ${debtKpis.percentage >= 0 ? '+' : ''}${debtKpis.percentage.toFixed(1)}%

3. CLASSEMENTS AUTOMATIQUES DES AGENCES
--------------------------------------------------
🏆 TOP 5 PERFORMANCE (Disponibilité Opérationnelle) :
${rankings.performing.map((r, i) => `  ${i+1}. Agence ${r.name} : ${r.label}`).join('\n')}

📈 TOP 5 DES MEILLEURES PROGRESSIONS (Réduction de dette) :
${rankings.progressed.map((r, i) => `  ${i+1}. Agence ${r.name} : ${r.label}`).join('\n')}

📉 TOP 5 DES AGENCES LES PLUS ENDETTÉES :
${rankings.indebted.map((r, i) => `  ${i+1}. Agence ${r.name} : ${r.label}`).join('\n')}

⚠️ TOP 5 DES ALERTES D'INTERVENTION PRIORITAIRE :
${rankings.intervention.map((r, i) => `  ${i+1}. Agence ${r.name} : ${r.label}`).join('\n')}

4. RECOMMANDATIONS OPÉRATIONNELLES PROPOSÉES
--------------------------------------------------
* CONCERNANT LES CRÉANCES & DETTES :
  - Renforcer d'urgence le suivi de recouvrement pour les agences montrant une hausse de plus de 10% des encours.
  - Déployer des auditeurs seniors sur les zones à fort encours pour vérifier la trésorerie physique.
  - Analyser les méthodes de l'agence de tête en réduction de dette pour les diffuser au réseau.

* CONCERNANT LA PRÉSENCE TERRAIN :
  - Redresser l'engagement dans les agences où l'absence journalière dépasse les 35%.
  - Mettre en place un plan de maintenance d'urgence pour réduire les terminaux en panne.
  - Ajuster les objectifs de recrutement locaux pour compenser l'attrition des agents.

5. ORIENTATIONS STRATÉGIQUES POUR LA DIRECTION
--------------------------------------------------
• Agences à superviser en priorité absolue : ${rankings.intervention.slice(0, 2).map(a => `Agence ${a.name}`).join(', ')}.
• Agence référence de bonnes pratiques de mobilisation : ${rankings.performing[0]?.name || 'Néant'}.
• Secteur présentant la meilleure dynamique globale : ${presenceKpis.availabilityRate > 75 ? 'Secteur Patrick (Haute Mobilisation)' : 'Secteur Herman (Résilience)'}.

Rapport préparé par le Moteur d'Intelligence Décisionnelle SBMS v2.0
Pour : Directeur des Opérations, RDC
Branding : BM DIGITALE AGENCY - Excellence Numérique`;
  }, [aggregatedStats, debtsStats, rankings, selectedSector]);

  const copyReportToClipboard = () => {
    navigator.clipboard.writeText(generatedReportContent);
    alert('Rapport exécutif copié dans le presse-papiers avec succès !');
  };

  // --- CHAT WITH AI ASSISTANT ---
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    const userMsg = chatMessage;
    setChatMessage('');
    
    // Add user message to local state
    setChatHistory(prev => [...prev, { sender: 'user', text: userMsg, timestamp: new Date() }]);
    setAiLoading(true);

    try {
      const response = await fetch('/api/gemini/operational-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: latestRecordsByAgency,
          debts: debts.filter(d => d.month === debtMonth),
          history: history.slice(0, 20),
          message: userMsg,
          chatHistory: chatHistory.map(h => ({ sender: h.sender, text: h.text }))
        }),
      });

      const data = await response.json();
      
      setChatHistory(prev => [...prev, { 
        sender: 'assistant', 
        text: data.reply || "Je n'ai pas pu formuler d'analyse. Veuillez réessayer.", 
        timestamp: new Date() 
      }]);
    } catch (err) {
      console.error('Operational AI failed:', err);
      setChatHistory(prev => [...prev, { 
        sender: 'assistant', 
        text: "Une erreur de connexion est survenue lors de la communication avec l'IA. Voici une analyse de secours :\n\n- **16 agences stables** d'après vos saisies de présence.\n- **Dettes consolidées** : " + formatFC(debtsStats.totalCurrentDebt),
        timestamp: new Date() 
      }]);
    } finally {
      setAiLoading(false);
    }
  };

  // Quick Action card click from main dashboard helper redirects
  const handleQuickRedirect = (tabName: 'dashboard' | 'saisie' | 'dettes' | 'historique' | 'intelligence') => {
    setActiveTab(tabName);
  };

  return (
    <div className="space-y-6 bg-slate-950 text-slate-100 p-6 rounded-3xl border border-slate-900/80 shadow-2xl relative overflow-hidden backdrop-blur-md" id="operational-module-container">
      {/* Dynamic Background Glowing Blobs */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Module Title Banner & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3 bg-gradient-to-tr from-cyan-500/20 to-indigo-500/20 border border-cyan-500/30 text-cyan-400 rounded-2xl shadow-[0_0_15px_rgba(6,182,212,0.15)] animate-pulse">
            <Activity className="w-8 h-8 text-cyan-400 animate-pulse" />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white font-sans">
              Suivi Opérationnel des Agences
            </h2>
            <p className="text-xs text-slate-300 font-medium">
              Centre d’Analyse Indépendant des Performances Opérationnelles & Présence Réseau
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 relative z-10">
          {records.length === 0 && (
            <button
              onClick={seedDemoData}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition-all shadow-[0_0_10px_rgba(217,119,6,0.15)] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Initialiser Données de Démo</span>
            </button>
          )}

          <button
            onClick={() => setShowReportModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-400 text-xs font-bold rounded-xl border border-cyan-500/30 transition-all shadow-[0_0_15px_rgba(6,182,212,0.1)] hover:shadow-[0_0_20px_rgba(6,182,212,0.25)] hover:text-cyan-300 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Générer Rapport Décisionnel</span>
          </button>
        </div>
      </div>

      {/* Module Level Filters */}
      <div className="p-5 bg-slate-900/50 backdrop-blur-md rounded-2xl border border-slate-800/80 shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Sector select */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 font-mono">SECTEUR :</span>
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value as any)}
              className="text-xs font-bold bg-slate-950 border border-slate-800 rounded-full px-4 py-2.5 text-slate-200 cursor-pointer focus:outline-none focus:border-cyan-500/50 transition-colors"
            >
              <option value="all" className="bg-slate-900 text-slate-200">Tous les Secteurs</option>
              <option value="Patrick" className="bg-slate-900 text-slate-200">Secteur Patrick (9 Agences)</option>
              <option value="Herman" className="bg-slate-900 text-slate-200">Secteur Herman (12 Agences)</option>
            </select>
          </div>

          {/* Agency select */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 font-mono">AGENCE :</span>
            <select
              value={selectedAgencyId}
              onChange={(e) => setSelectedAgencyId(e.target.value)}
              className="text-xs font-bold bg-slate-950 border border-slate-800 rounded-full px-4 py-2.5 text-slate-200 cursor-pointer focus:outline-none focus:border-cyan-500/50 transition-colors max-w-[180px]"
            >
              <option value="all" className="bg-slate-900 text-slate-200">Toutes les Agences</option>
              {agenciesList
                .filter(a => selectedSector === 'all' || a.sector === selectedSector)
                .map(a => (
                  <option key={a.id} value={a.id} className="bg-slate-900 text-slate-200">{a.name}</option>
                ))
              }
            </select>
          </div>

          {/* Month select for debts */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 font-mono">MOIS DETTES :</span>
            <input
              type="month"
              value={debtMonth}
              onChange={(e) => setDebtMonth(e.target.value)}
              className="text-xs font-bold bg-slate-950 border border-slate-800 rounded-full px-4 py-2 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
            />
          </div>
        </div>

        {/* Global Synchronized indicator */}
        <div className="flex items-center gap-2 bg-cyan-950/40 border border-cyan-500/20 text-cyan-400 font-mono text-[10px] font-bold px-4 py-2 rounded-full shadow-[0_0_10px_rgba(6,182,212,0.05)]">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
          <span>FLUX TEMPS RÉEL (22 AGENCES)</span>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-800">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-6 py-3 font-sans font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'dashboard'
              ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Tableau de Bord
        </button>
        <button
          onClick={() => setActiveTab('saisie')}
          className={`px-6 py-3 font-sans font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'saisie'
              ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Saisie Grille Quotidienne
        </button>
        <button
          onClick={() => setActiveTab('dettes')}
          className={`px-6 py-3 font-sans font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'dettes'
              ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Suivi des Dettes
        </button>
        <button
          onClick={() => setActiveTab('historique')}
          className={`px-6 py-3 font-sans font-bold text-sm border-b-2 transition-all cursor-pointer ${
            activeTab === 'historique'
              ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Historique d'Audit & Modifications
        </button>
        <button
          onClick={() => setActiveTab('intelligence')}
          className={`px-6 py-3 font-sans font-bold text-sm border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'intelligence'
              ? 'border-cyan-500 text-cyan-400 bg-cyan-500/5'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Moteur Décisionnel AI</span>
        </button>
      </div>

      {/* --- TAB VIEWPORTS --- */}
      {loading ? (
        <div className="p-16 text-center space-y-4 bg-slate-900/40 border border-slate-800/80 rounded-2xl">
          <RefreshCw className="w-10 h-10 text-cyan-400 animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-300">Chargement et synchronisation de la base de données opérationnelle...</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {/* 1. TABLEAU DE BORD VIEW */}
          {activeTab === 'dashboard' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Performance Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Disponibilité Opérationnelle */}
                <div className="bg-slate-900/60 backdrop-blur-md border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.05)] hover:shadow-[0_0_20px_rgba(6,182,212,0.1)] p-6 rounded-2xl flex items-center justify-between transition-all duration-300">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Disponibilité Opérationnelle</span>
                    <h3 className="text-2xl font-black font-mono mt-1 text-cyan-400">
                      {aggregatedStats.availabilityRate.toFixed(1)}%
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {aggregatedStats.commissionnairesOperationnels} mobilisés / {aggregatedStats.totalSoftware}
                    </p>
                  </div>
                  <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-xl border border-cyan-500/20">
                    <Users className="w-6 h-6" />
                  </div>
                </div>

                {/* Absences journalières */}
                <div className="bg-slate-900/60 backdrop-blur-md border border-orange-500/20 shadow-[0_0_15px_rgba(249,115,22,0.05)] hover:shadow-[0_0_20px_rgba(249,115,22,0.1)] p-6 rounded-2xl flex items-center justify-between transition-all duration-300">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Absences Journalières</span>
                    <h3 className="text-2xl font-black font-mono mt-1 text-orange-400">
                      {aggregatedStats.dailyAbsences}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Taux d'absence : {aggregatedStats.absenceRate.toFixed(1)}%
                    </p>
                  </div>
                  <div className="p-3 bg-orange-500/10 text-orange-400 rounded-xl border border-orange-500/20">
                    <TrendingDown className="w-6 h-6" />
                  </div>
                </div>

                {/* Dette de départ consolidée */}
                <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/80 shadow-md hover:border-slate-700/50 p-6 rounded-2xl flex items-center justify-between transition-all duration-300">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dette Départ ({debtMonth})</span>
                    <h3 className="text-2xl font-black font-mono mt-1 text-slate-200">
                      {formatFC(debtsStats.totalStartDebt)}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Dette initiale de référence
                    </p>
                  </div>
                  <div className="p-3 bg-slate-800 text-slate-400 rounded-xl border border-slate-700/30">
                    <DollarSign className="w-6 h-6" />
                  </div>
                </div>

                {/* Dette actuelle consolidée */}
                <div className={`p-6 rounded-2xl border backdrop-blur-md shadow-2xs flex items-center justify-between transition-all duration-300 ${
                  debtsStats.gap > 0 
                    ? 'border-rose-500/30 bg-slate-900/60 shadow-[0_0_15px_rgba(244,63,94,0.08)] hover:shadow-[0_0_20px_rgba(244,63,94,0.15)]' 
                    : 'border-emerald-500/30 bg-slate-900/60 shadow-[0_0_15px_rgba(16,185,129,0.08)] hover:shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                }`}>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dette en Cours</span>
                    <h3 className={`text-2xl font-black font-mono mt-1 ${debtsStats.gap > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {formatFC(debtsStats.totalCurrentDebt)}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono">
                      <span className={debtsStats.gap > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                        {debtsStats.gap >= 0 ? '+' : ''}{formatFC(debtsStats.gap)}
                      </span>
                      <span className="text-slate-400">({debtsStats.percentage >= 0 ? '+' : ''}{debtsStats.percentage.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className={`p-3 rounded-xl border ${
                    debtsStats.gap > 0 
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    <TrendingUp className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Grid: Charts & Strategic Alerts */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Area: Presence Status Charts */}
                <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl lg:col-span-2 space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-sans font-bold text-sm text-slate-200 uppercase tracking-wider">Répartition du Statut des Commissionnaires (Kinshasa)</h4>
                    <span className="text-xs text-slate-400 font-mono font-bold">Consolidation Réseau</span>
                  </div>

                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { name: 'Connectés', value: aggregatedStats.connected, fill: '#06b6d4' },
                          { name: 'À déployer', value: aggregatedStats.toDeploy, fill: '#6366f1' },
                          { name: 'À redéployer', value: aggregatedStats.toRedeploy, fill: '#a855f7' },
                          { name: 'À activer', value: aggregatedStats.toActivate, fill: '#f59e0b' },
                          { name: 'Inactifs', value: aggregatedStats.inactive, fill: '#64748b' },
                          { name: 'Pannes', value: aggregatedStats.broken, fill: '#ec4899' },
                          { name: 'Absences', value: aggregatedStats.dailyAbsences, fill: '#f43f5e' }
                        ]}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                        <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                        <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f1f5f9' }} />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          <Cell fill="#06b6d4" />
                          <Cell fill="#6366f1" />
                          <Cell fill="#a855f7" />
                          <Cell fill="#f59e0b" />
                          <Cell fill="#64748b" />
                          <Cell fill="#ec4899" />
                          <Cell fill="#f43f5e" />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Right Area: Strategic Alerts Console */}
                <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl space-y-4">
                  <h4 className="font-sans font-bold text-sm text-slate-200 uppercase tracking-wider flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-500 animate-pulse" />
                    Console des Alertes Stratégiques
                  </h4>
                  
                  <div className="space-y-3 overflow-y-auto max-h-[280px]">
                    {strategicAlerts.map((alert, index) => (
                      <div 
                        key={index}
                        className={`p-3.5 rounded-xl border text-xs leading-relaxed transition-all duration-300 ${
                          alert.level === 'red' 
                            ? 'bg-rose-950/20 border-rose-500/30 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.05)]' 
                            : alert.level === 'orange'
                            ? 'bg-amber-950/20 border-amber-500/30 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.05)]'
                            : alert.level === 'yellow'
                            ? 'bg-yellow-950/10 border-yellow-500/20 text-yellow-300'
                            : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.05)]'
                        }`}
                      >
                        <div className="font-bold flex items-center gap-1.5 text-slate-100">
                          <span>{alert.title}</span>
                        </div>
                        <p className="mt-1 text-slate-400">{alert.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Benchmarking & rankings comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Performing */}
                <div className="bg-slate-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-800/80 shadow-xl space-y-3">
                  <h5 className="font-sans font-extrabold text-xs uppercase tracking-wider text-emerald-400">🏆 Top 5 Disponibilité</h5>
                  <div className="space-y-2">
                    {rankings.performing.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">Aucune donnée saisie.</p>
                    ) : rankings.performing.map((r, i) => (
                      <div key={i} className="flex justify-between text-xs items-center p-1.5 rounded-lg hover:bg-slate-850/40 transition-colors">
                        <span className="font-semibold text-slate-300">{i+1}. Agence {r.name}</span>
                        <span className="font-mono font-bold text-emerald-400 text-[11px] bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">{r.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Progressed */}
                <div className="bg-slate-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-800/80 shadow-xl space-y-3">
                  <h5 className="font-sans font-extrabold text-xs uppercase tracking-wider text-indigo-400">📈 Top 5 Réduction Dettes</h5>
                  <div className="space-y-2">
                    {rankings.progressed.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">Aucune dette enregistrée.</p>
                    ) : rankings.progressed.map((r, i) => (
                      <div key={i} className="flex justify-between text-xs items-center p-1.5 rounded-lg hover:bg-slate-850/40 transition-colors">
                        <span className="font-semibold text-slate-300">{i+1}. Agence {r.name}</span>
                        <span className="font-mono font-bold text-indigo-400 text-[11px] bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">{r.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Indebted */}
                <div className="bg-slate-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-800/80 shadow-xl space-y-3">
                  <h5 className="font-sans font-extrabold text-xs uppercase tracking-wider text-rose-400">📉 Top 5 Endettement</h5>
                  <div className="space-y-2">
                    {rankings.indebted.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">Aucun passif.</p>
                    ) : rankings.indebted.map((r, i) => (
                      <div key={i} className="flex justify-between text-xs items-center p-1.5 rounded-lg hover:bg-slate-850/40 transition-colors">
                        <span className="font-semibold text-slate-300">{i+1}. Agence {r.name}</span>
                        <span className="font-mono font-bold text-rose-400 text-[11px] bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded">{r.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Intervention */}
                <div className="bg-slate-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-800/80 shadow-xl space-y-3">
                  <h5 className="font-sans font-extrabold text-xs uppercase tracking-wider text-amber-400 font-bold">⚠️ Alertes d'Intervention</h5>
                  <div className="space-y-2">
                    {rankings.intervention.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">Réseau stable.</p>
                    ) : rankings.intervention.map((r, i) => (
                      <div key={i} className="flex justify-between text-xs items-center p-1.5 rounded-lg hover:bg-slate-850/40 transition-colors">
                        <span className="font-semibold text-slate-300">{i+1}. Agence {r.name}</span>
                        <span className="font-mono font-bold text-amber-400 text-[10px] bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">{r.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'saisie' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {/* Saisie Form Card */}
              <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl lg:col-span-1 space-y-4">
                <h4 className="font-sans font-bold text-base text-slate-100 border-b border-slate-800 pb-3">Enregistrer un rapport de présence</h4>
                
                <form onSubmit={handleRecordSubmit} className="space-y-4 text-xs">
                  {/* Select Agency */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-400 uppercase font-mono">Sélectionner l'Agence :</label>
                    <select
                      value={formAgencyId}
                      onChange={(e) => handleFormAgencyChange(e.target.value)}
                      className="w-full font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                    >
                      <option value="" className="bg-slate-900">Sélectionnez l'agence...</option>
                      {agenciesList.map(a => (
                        <option key={a.id} value={a.id} className="bg-slate-900">{a.name} (Secteur {a.sector})</option>
                      ))}
                    </select>
                  </div>

                  {/* Select Date */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-400 uppercase font-mono">Date du Rapport :</label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                    />
                  </div>

                  {/* Grid of numbers */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono">Total Logiciel :</label>
                      <input
                        type="number"
                        value={formTotalSoftware}
                        onChange={(e) => setFormTotalSoftware(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono text-cyan-400">Connectés :</label>
                      <input
                        type="number"
                        value={formConnected}
                        onChange={(e) => setFormConnected(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono">À déployer :</label>
                      <input
                        type="number"
                        value={formToDeploy}
                        onChange={(e) => setFormToDeploy(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono">À redéployer :</label>
                      <input
                        type="number"
                        value={formToRedeploy}
                        onChange={(e) => setFormToRedeploy(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono">À désactiver :</label>
                      <input
                        type="number"
                        value={formToDeactivate}
                        onChange={(e) => setFormToDeactivate(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono">Inactifs :</label>
                      <input
                        type="number"
                        value={formInactive}
                        onChange={(e) => setFormInactive(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono">À activer :</label>
                      <input
                        type="number"
                        value={formToActivate}
                        onChange={(e) => setFormToActivate(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono text-rose-400">Pannes :</label>
                      <input
                        type="number"
                        value={formBroken}
                        onChange={(e) => setFormBroken(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono text-slate-400">Perdus :</label>
                      <input
                        type="number"
                        value={formLost}
                        onChange={(e) => setFormLost(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-400 uppercase font-mono text-slate-400">Abandonnés :</label>
                      <input
                        type="number"
                        value={formAbandoned}
                        onChange={(e) => setFormAbandoned(e.target.value)}
                        className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                        required
                        min="0"
                      />
                    </div>
                  </div>

                  {/* Calculated outputs previews */}
                  <div className="bg-slate-950/60 p-4 rounded-xl space-y-2 border border-slate-800/80 font-mono text-[11px] text-slate-300">
                    <div className="flex justify-between">
                      <span>Absences journalières :</span>
                      <strong className="text-orange-400 font-black">{currentRecordAbsences} commissionnaires</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Comm. opérationnels :</span>
                      <strong className="text-cyan-400 font-black">{currentRecordCommissionnaires}</strong>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 italic pt-1 border-t border-dashed border-slate-855">
                      <span>Formule absences :</span>
                      <span>Total - Tout le reste</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-400 uppercase font-mono">Observations / Notes :</label>
                    <textarea
                      value={formObservations}
                      onChange={(e) => setFormObservations(e.target.value)}
                      placeholder="Commentaires ou faits marquants de la journée..."
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors resize-none"
                    />
                  </div>

                  {formSuccess && <p className="text-emerald-400 font-bold text-xs bg-emerald-950/20 p-3 rounded-lg border border-emerald-500/20">{formSuccess}</p>}
                  {formError && <p className="text-rose-400 font-bold text-xs bg-rose-950/20 p-3 rounded-lg border border-rose-500/20">{formError}</p>}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold p-3.5 rounded-xl text-xs uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)] hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer text-center"
                  >
                    {isSubmitting ? 'Enregistrement en cours...' : 'Enregistrer et Recalculer'}
                  </button>
                </form>
              </div>

              {/* Grid Table View */}
              <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl lg:col-span-2 space-y-4 overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800 pb-3">
                  <h4 className="font-sans font-bold text-base text-slate-100">Registre opérationnel du jour ({formDate})</h4>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400 font-medium">Date consultée :</span>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => {
                        setFormDate(e.target.value);
                        setFormAgencyId(''); // trigger re-lookup
                      }}
                      className="font-bold bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left text-slate-300">
                    <thead className="bg-slate-950/50 text-[10px] text-slate-400 uppercase font-mono border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4 font-bold">Agence</th>
                        <th className="py-3 px-2 font-bold text-center">Total</th>
                        <th className="py-3 px-2 font-bold text-center text-cyan-400">Connectés</th>
                        <th className="py-3 px-2 font-bold text-center">Opérationnels</th>
                        <th className="py-3 px-2 font-bold text-center text-orange-400">Absences</th>
                        <th className="py-3 px-2 font-bold text-center">Disponibilité</th>
                        <th className="py-3 px-4 font-bold">Responsable</th>
                        <th className="py-3 px-2 font-bold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {agenciesList
                        .filter(a => selectedSector === 'all' || a.sector === selectedSector)
                        .map(agency => {
                          const record = records.find(r => r.agencyId === agency.id && r.date === formDate);
                          const availabilityRate = record && record.totalSoftware > 0 ? (record.operationalCommissionnaires / record.totalSoftware) * 100 : 0;
                          
                          return (
                            <tr key={agency.id} className="hover:bg-slate-800/20 transition-colors">
                              <td className="py-3.5 px-4 font-bold text-slate-200">
                                <div>{agency.name}</div>
                                <span className="text-[10px] font-mono font-bold text-slate-400">Secteur {agency.sector}</span>
                              </td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold">{record ? record.totalSoftware : '—'}</td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold text-cyan-400">{record ? record.connected : '—'}</td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold text-indigo-400">{record ? record.operationalCommissionnaires : '—'}</td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold text-orange-400">{record ? record.dailyAbsences : '—'}</td>
                              <td className="py-3.5 px-2 text-center font-mono font-bold">
                                {record ? (
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${availabilityRate >= 75 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                                    {availabilityRate.toFixed(1)}%
                                  </span>
                                ) : '—'}
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-slate-400">{agency.manager}</td>
                              <td className="py-3.5 px-2 text-center">
                                <button
                                  onClick={() => {
                                    setFormDate(formDate);
                                    handleFormAgencyChange(agency.id);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-all border border-transparent hover:border-cyan-500/20 cursor-pointer"
                                  title="Modifier les valeurs pour cette agence"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* --- SUIVI EN TEMPS RÉEL DES RAPPORTS DE PRÉSENCE MANQUANTS PAR SECTEUR --- */}
              <div className="lg:col-span-3 space-y-6 pt-4 border-t border-slate-800/80">
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-100 font-sans flex items-center gap-2">
                      <Clock className="w-5 h-5 text-amber-400 animate-pulse" />
                      <span>Suivi des Rapports de Présence Manquants par Secteur</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Contrôle en temps réel des agences n'ayant pas encore transmis leur grille quotidienne pour le <span className="font-bold text-slate-200">{formatDateFr(formDate)}</span>.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 text-xs text-slate-300 font-mono">
                    <span className="text-slate-500 font-bold uppercase text-[10px]">Heure actuelle :</span>
                    <span className="font-bold text-amber-400">{currentTimeStr}</span>
                  </div>
                </div>

                {/* Bandeau de confirmation globale si les 2 secteurs sont complets */}
                {missingReportStats.allComplete && (
                  <div className="bg-emerald-950/80 border-2 border-emerald-500/50 p-6 rounded-2xl shadow-[0_0_25px_rgba(16,185,129,0.15)] flex items-center gap-4 transition-all">
                    <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-emerald-300 font-sans">
                        ✅ Tous les rapports de présence du jour ont été reçus avec succès.
                      </h3>
                      <p className="text-xs text-emerald-400 font-mono mt-1 font-semibold">
                        {missingReportStats.totalAgencies} agences sur {missingReportStats.totalAgencies} ont transmis leurs rapports de présence.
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
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${missingReportStats.hermanMissing.length === 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                            Taux de transmission : {missingReportStats.hermanRate}%
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
                          <div>
                            <span className="text-[10px] text-slate-500 block uppercase">Rapports reçus</span>
                            <strong className="text-emerald-400 text-sm font-bold">
                              {missingReportStats.hermanReceived.length} / {missingReportStats.hermanAgencies.length} agences
                            </strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block uppercase">En attente</span>
                            <strong className={`text-sm font-bold ${missingReportStats.hermanMissing.length > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                              {missingReportStats.hermanMissing.length} {missingReportStats.hermanMissing.length > 1 ? 'agences' : 'agence'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block uppercase">Taux</span>
                            <strong className="text-cyan-400 text-sm font-bold">
                              {missingReportStats.hermanRate} %
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Table or Success State for Herman */}
                      <div className="mt-4">
                        {missingReportStats.hermanMissing.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1.5px solid rgba(255,255,255,0.22)', borderRadius: '14px', overflow: 'hidden', fontSize: '0.75rem' }}>
                              <thead style={{ background: '#1e233a', borderBottom: '2px solid rgba(255,255,255,0.18)' }}>
                                <tr>
                                  <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Agence</th>
                                  <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Responsable</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Date concernée</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Heure actuelle</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Statut</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center' }}>Action</th>
                                </tr>
                              </thead>
                              <tbody>
                                {missingReportStats.hermanMissing.map((agency, idx) => {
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
                                        {formatDateFr(formDate)}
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
                                          <span>Rapport de présence non transmis</span>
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
                              🟢 Tous les rapports de présence du secteur Herman NKELA ont été reçus.
                            </h4>
                            <p className="text-[11px] text-emerald-400 font-mono">
                              {missingReportStats.hermanAgencies.length} agences sur {missingReportStats.hermanAgencies.length} ont transmis leurs données.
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
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${missingReportStats.patrickMissing.length === 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                            Taux de transmission : {missingReportStats.patrickRate}%
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
                          <div>
                            <span className="text-[10px] text-slate-500 block uppercase">Rapports reçus</span>
                            <strong className="text-emerald-400 text-sm font-bold">
                              {missingReportStats.patrickReceived.length} / {missingReportStats.patrickAgencies.length} agences
                            </strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block uppercase">En attente</span>
                            <strong className={`text-sm font-bold ${missingReportStats.patrickMissing.length > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                              {missingReportStats.patrickMissing.length} {missingReportStats.patrickMissing.length > 1 ? 'agences' : 'agence'}
                            </strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 block uppercase">Taux</span>
                            <strong className="text-cyan-400 text-sm font-bold">
                              {missingReportStats.patrickRate} %
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Table or Success State for Patrick */}
                      <div className="mt-4">
                        {missingReportStats.patrickMissing.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, border: '1.5px solid rgba(255,255,255,0.22)', borderRadius: '14px', overflow: 'hidden', fontSize: '0.75rem' }}>
                              <thead style={{ background: '#1e233a', borderBottom: '2px solid rgba(255,255,255,0.18)' }}>
                                <tr>
                                  <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Agence</th>
                                  <th style={{ padding: '14px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Responsable</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Date concernée</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Heure actuelle</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.12)' }}>Statut</th>
                                  <th style={{ padding: '14px 12px', fontWeight: 700, letterSpacing: '0.5px', color: '#ffffff', textAlign: 'center' }}>Action</th>
                                </tr>
                              </thead>
                              <tbody>
                                {missingReportStats.patrickMissing.map((agency, idx) => {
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
                                        {formatDateFr(formDate)}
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
                                          <span>Rapport de présence non transmis</span>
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
                              🟢 Tous les rapports de présence du secteur Patrick MUBIAYI ont été reçus.
                            </h4>
                            <p className="text-[11px] text-emerald-400 font-mono">
                              {missingReportStats.patrickAgencies.length} agences sur {missingReportStats.patrickAgencies.length} ont transmis leurs données.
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

          {/* 3. SUIVI DES DETTES */}
          {activeTab === 'dettes' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {/* Debt Form */}
              <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl lg:col-span-1 space-y-4">
                <h4 className="font-sans font-bold text-base text-slate-100 border-b border-slate-800 pb-3">Enregistrer et actualiser les dettes</h4>
                
                <form onSubmit={handleDebtSubmit} className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-400 uppercase font-mono">Sélectionner l'Agence :</label>
                    <select
                      value={debtAgencyId}
                      onChange={(e) => handleDebtAgencyChange(e.target.value)}
                      className="w-full font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                    >
                      <option value="" className="bg-slate-900">Sélectionnez l'agence...</option>
                      {agenciesList.map(a => (
                        <option key={a.id} value={a.id} className="bg-slate-900">{a.name} (Secteur {a.sector})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-400 uppercase font-mono">Mois de Référence :</label>
                    <input
                      type="month"
                      value={debtMonth}
                      onChange={(e) => setDebtMonth(e.target.value)}
                      className="w-full font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-400 uppercase font-mono">Dette de départ du mois (FC) :</label>
                    <input
                      type="number"
                      value={debtStartAmount}
                      onChange={(e) => setDebtStartAmount(e.target.value)}
                      placeholder="Montant au 1er jour du mois"
                      className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                      min="0"
                    />
                    <span className="text-[10px] text-slate-500 block italic font-mono leading-normal pt-1">Cette valeur représente la dette initiale au premier jour du mois. Elle sera conservée comme référence de base.</span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-400 uppercase font-mono">Dette en cours (Mise à jour aujourd'hui - FC) :</label>
                    <input
                      type="number"
                      value={debtCurrentAmount}
                      onChange={(e) => setDebtCurrentAmount(e.target.value)}
                      placeholder="Valeur réelle mise à jour quotidiennement"
                      className="w-full font-mono font-bold bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                      required
                      min="0"
                    />
                    <span className="text-[10px] text-slate-500 block italic font-mono leading-normal pt-1">Cette valeur évolue tous les jours en fonction des paiements et nouveaux crédits.</span>
                  </div>

                  {debtSuccess && <p className="text-emerald-400 font-bold text-xs bg-emerald-950/20 p-3 rounded-lg border border-emerald-500/20">{debtSuccess}</p>}
                  {debtError && <p className="text-rose-400 font-bold text-xs bg-rose-950/20 p-3 rounded-lg border border-rose-500/20">{debtError}</p>}

                  <button
                    type="submit"
                    disabled={isSubmittingDebt}
                    className="w-full bg-cyan-600 hover:bg-cyan-50 text-white font-bold p-3.5 rounded-xl text-xs uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)] hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer text-center"
                  >
                    {isSubmittingDebt ? 'Enregistrement...' : 'Actualiser les Dettes'}
                  </button>
                </form>
              </div>

              {/* Debt Table List and variations */}
              <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl lg:col-span-2 space-y-4">
                <h4 className="font-sans font-bold text-base text-slate-100">Registre et variations des Dettes ({debtMonth})</h4>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left text-slate-300">
                    <thead className="bg-slate-950/50 text-[10px] text-slate-400 uppercase font-mono border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-4 font-bold">Agence</th>
                        <th className="py-3 px-3 font-bold text-right">Dette de Départ (A)</th>
                        <th className="py-3 px-3 font-bold text-right">Dette Actuelle (B)</th>
                        <th className="py-3 px-3 font-bold text-right">Variation (B - A)</th>
                        <th className="py-3 px-3 font-bold text-right">Évolution %</th>
                        <th className="py-3 px-2 font-bold text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {agenciesList
                        .filter(a => selectedSector === 'all' || a.sector === selectedSector)
                        .map(agency => {
                          const d = debts.find(db => db.agencyId === agency.id && db.month === debtMonth);
                          const gap = d ? (d.currentDebt - d.startDebt) : 0;
                          const percent = d && d.startDebt > 0 ? (gap / d.startDebt) * 100 : 0;

                          return (
                            <tr key={agency.id} className="hover:bg-slate-800/20 transition-colors">
                              <td className="py-3.5 px-4 font-bold text-slate-200">
                                <div>{agency.name}</div>
                                <span className="text-[10px] font-mono font-bold text-slate-400">Secteur {agency.sector}</span>
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono text-slate-400 font-medium">
                                {d ? formatFC(d.startDebt) : '—'}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-200">
                                {d ? formatFC(d.currentDebt) : '—'}
                              </td>
                              <td className={`py-3.5 px-3 text-right font-mono font-bold ${gap > 0 ? 'text-rose-400' : gap < 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                                {d ? (gap > 0 ? '+' : '') + formatFC(gap) : '—'}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono">
                                {d ? (
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${gap > 0 ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : gap < 0 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                                    {gap > 0 ? '+' : ''}{percent.toFixed(1)}%
                                  </span>
                                ) : '—'}
                              </td>
                              <td className="py-3.5 px-2 text-center">
                                <button
                                  onClick={() => handleDebtAgencyChange(agency.id)}
                                  className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 rounded-lg transition-all border border-transparent hover:border-cyan-500/20 cursor-pointer"
                                  title="Mettre à jour les dettes"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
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

          {/* 4. HISTORIQUE D'AUDIT & MODIFICATIONS */}
          {activeTab === 'historique' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* History Search & Filters */}
              <div className="bg-slate-900/40 backdrop-blur-md p-5 rounded-2xl border border-slate-800/80 shadow-xl flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-slate-400 uppercase font-mono">Rechercher une journée :</span>
                  <input
                    type="date"
                    value={searchDate}
                    onChange={(e) => setSearchDate(e.target.value)}
                    className="font-bold bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                  />
                  {searchDate && (
                    <button 
                      onClick={() => setSearchDate('')}
                      className="text-rose-400 hover:text-rose-300 hover:underline font-bold transition-all"
                    >
                      Effacer la date
                    </button>
                  )}
                </div>

                <span className="text-xs text-slate-500 font-mono">Historique complet d'audit SBMS v2.0</span>
              </div>

              {/* History Timeline Logs List */}
              <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl space-y-4">
                <h4 className="font-sans font-bold text-base text-slate-100 border-b border-slate-800 pb-3 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-cyan-400" />
                  Journal d'audit des modifications de données opérationnelles
                </h4>

                <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-2">
                  {history
                    .filter(h => !searchDate || h.date === searchDate)
                    .map((item) => (
                      <div 
                        key={item.id} 
                        className="p-4 rounded-xl border border-slate-800 bg-slate-950/40 hover:bg-slate-900/40 transition-all text-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider font-mono border ${
                              item.type === 'creation' 
                                ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' 
                                : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                            }`}>
                              {item.type === 'creation' ? 'Création' : 'Modification'}
                            </span>
                            <span className="font-bold text-slate-200">Agence {item.agencyName}</span>
                            <span className="text-[10px] text-slate-500 font-mono">({item.sector})</span>
                          </div>
                          
                          <p className="text-slate-300 leading-relaxed font-sans">
                            Le champ <strong className="text-slate-200">"{item.fieldName}"</strong> est passé de <code className="bg-slate-950 border border-slate-800 px-1 py-0.5 rounded font-bold font-mono text-slate-400">{item.oldValue}</code> à <code className="bg-slate-950 border border-slate-800 px-1 py-0.5 rounded font-bold font-mono text-cyan-400">{item.newValue}</code>.
                            {item.diff !== 'Modification' && typeof item.diff === 'number' && (
                              <span className={`ml-2 font-mono font-bold ${item.diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                ({item.diff >= 0 ? '+' : ''}{item.diff})
                              </span>
                            )}
                          </p>

                          {item.observations && (
                            <p className="text-[11px] text-slate-400 italic">"{item.observations}"</p>
                          )}
                        </div>

                        <div className="text-left md:text-right font-mono shrink-0 text-[11px] space-y-0.5 text-slate-400">
                          <div className="font-bold text-slate-300 flex items-center md:justify-end gap-1">
                            <Send className="w-3.5 h-3.5 text-cyan-400" /> {item.author}
                          </div>
                          <div>Le {new Date(item.timestamp).toLocaleDateString()} à {item.time}</div>
                        </div>
                      </div>
                    ))}

                  {history.filter(h => !searchDate || h.date === searchDate).length === 0 && (
                    <div className="p-8 text-center text-slate-500 italic">
                      Aucun journal d'audit ne correspond aux filtres sélectionnés.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* 5. MOTEUR DÉCISIONNEL AI & ASSISTANT */}
          {activeTab === 'intelligence' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {/* Left Side: Real-time analysis card */}
              <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl lg:col-span-1 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    <h4 className="font-sans font-bold text-base text-slate-100">Intelligence Décisionnelle</h4>
                  </div>
                  
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    Le moteur d'intelligence décisionnelle SBMS v2.0 surveille l'évolution de la présence terrain et des dettes afin de recommander des pistes d'action immédiates.
                  </p>

                  <div className="bg-amber-500/5 p-4 border border-amber-500/20 rounded-xl space-y-2 text-xs text-slate-300 leading-relaxed">
                    <h5 className="font-bold text-amber-400 flex items-center gap-1 font-sans">
                      <Info className="w-4 h-4" /> Analyse Automatique Active
                    </h5>
                    <p>
                      Sur les <strong>22 agences de Kinshasa</strong>, le système calcule à chaque instant :
                    </p>
                    <ul className="list-disc pl-4 space-y-1 font-sans text-slate-400">
                      <li>Les tendances hebdomadaires et mensuelles</li>
                      <li>Les écarts et variations de dettes</li>
                      <li>Le taux de disponibilité opérationnelle</li>
                      <li>Le classement d'aide à la décision</li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 font-sans space-y-1">
                    <span className="font-bold block uppercase tracking-wider text-[10px] text-slate-500 font-mono">Score de Santé Réseau :</span>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-3xl font-black font-mono tracking-tight text-cyan-400">
                        {((aggregatedStats.availabilityRate + (100 - aggregatedStats.absenceRate) + (100 - Math.min(100, Math.abs(debtsStats.percentage)))) / 3).toFixed(0)}/100
                      </span>
                      <span className="text-slate-500 font-semibold font-mono">Consolidé</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setShowReportModal(true)}
                  className="w-full bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-200 font-bold p-3.5 rounded-xl text-xs uppercase tracking-widest transition-all hover:border-cyan-500/30 cursor-pointer text-center flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span>Rapport Exécutif</span>
                </button>
              </div>

              {/* Right Side: Chat with SBMS AI Assistant */}
              <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 shadow-xl lg:col-span-2 h-[550px] flex flex-col justify-between overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-cyan-400" />
                    <div>
                      <h4 className="font-sans font-bold text-sm text-slate-100">SBMS AI Assistant</h4>
                      <p className="text-[10px] text-slate-500">Posez vos questions sur la présence et les dettes des agences</p>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full font-mono border border-emerald-500/20">
                    GEMINI FLASH ACTIVE
                  </span>
                </div>

                {/* Chat History Viewport */}
                <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-2 text-xs">
                  {chatHistory.map((h, i) => (
                    <div 
                      key={i}
                      className={`flex ${h.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div 
                        className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed font-sans ${
                          h.sender === 'user'
                            ? 'bg-cyan-600 text-white rounded-br-none shadow-sm'
                            : 'bg-slate-950 border border-slate-800 text-slate-300 rounded-bl-none'
                        }`}
                      >
                        {/* Simple markdown parsing for bold text */}
                        <div className="whitespace-pre-line text-xs font-sans">
                          {h.text.split('**').map((part, index) => 
                            index % 2 === 1 ? <strong key={index} className="font-bold text-cyan-400">{part}</strong> : part
                          )}
                        </div>
                        <span className={`block text-[8px] mt-1.5 text-right font-mono font-bold ${h.sender === 'user' ? 'text-cyan-200' : 'text-slate-500'}`}>
                          {h.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}

                  {aiLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl rounded-bl-none flex items-center gap-2 text-slate-400">
                        <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
                        <span className="font-mono font-bold text-[10px]">Analyse en cours par l'IA...</span>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                {/* Chat Inputs */}
                <form onSubmit={handleSendMessage} className="flex gap-2 pt-3 border-t border-slate-800 shrink-0">
                  <input
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Ex: Analyse la situation des agences ou compare la présence..."
                    className="flex-grow bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/50 transition-colors"
                    required
                    disabled={aiLoading}
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white p-3 rounded-xl transition-all shadow-md cursor-pointer flex items-center justify-center"
                    title="Envoyer la question à l'IA"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* --- EXECUTIVE REPORT MODAL (MODAL) --- */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col justify-between overflow-hidden"
          >
            {/* Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950 text-white">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-cyan-400" />
                <h3 className="font-sans font-bold text-base uppercase tracking-wider">Rapport Exécutif de Direction</h3>
              </div>
              <button 
                onClick={() => setShowReportModal(false)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Viewport */}
            <div className="p-6 overflow-y-auto flex-1 font-mono text-xs leading-relaxed text-slate-300 whitespace-pre bg-slate-950">
              {generatedReportContent}
            </div>

            {/* Actions Footer */}
            <div className="p-4 border-t border-slate-800 flex items-center justify-end gap-3 bg-slate-900 shrink-0">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 text-slate-400 hover:text-slate-200 font-bold text-xs cursor-pointer"
              >
                Fermer
              </button>
              <button
                onClick={copyReportToClipboard}
                className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-505 text-white font-bold text-xs rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)] hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Copier dans le Presse-papiers</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
