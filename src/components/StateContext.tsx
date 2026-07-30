import React, { createContext, useContext, useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, onSnapshot, setDoc, collection, deleteDoc } from 'firebase/firestore';
import { 
  BusinessState, 
  Agency, 
  LogisticItem, 
  LogisticShipment, 
  CounterOperation, 
  DebtRecord, 
  DebtPayment, 
  SpinActivity, 
  UserAccount, 
  AuditLog,
  OfficialDebt,
  CurrentDebt,
  BadBill,
  SpinWinOperation,
  BookAmountHistoryEntry,
  UnifiedDebt,
  CommissionairePresenceRecord,
  PilotageStartDebt,
  PilotageDailyDebt,
  SectorConfig,
  SpinSale,
  SpinMonthlyClosure,
  DailyLogisticReport,
  StaffAbsence
} from '../types';

import { ALL_MODULE_IDS } from '../utils/auth';

interface StateContextType {
  state: BusinessState;
  loading: boolean;
  currentRole: string;
  setCurrentRole: (role: string) => void;
  currentUser: { email: string; name: string; role: string; agencyId: string; username?: string; assignedSector?: string; allowedModules?: string[] } | null;
  setCurrentUser: (user: any) => void;
  isReadOnly: boolean;
  getFilteredAgencies: (overrideAgencies?: Agency[]) => Agency[];
  getFilteredItems: <T extends { sector?: string; agencyId?: string }>(items: T[]) => T[];
  updateState: (newState: BusinessState) => Promise<void>;
  updateSectorConfig: (sectorId: 'Patrick' | 'Herman', managerName: string, phone: string) => Promise<void>;
  addShipment: (shipment: LogisticShipment) => Promise<void>;
  addCounterOperation: (operation: CounterOperation) => Promise<void>;
  updateCounterStatus: (id: string, status: 'Validé' | 'Annulé') => Promise<void>;
  addDebtRecord: (record: DebtRecord) => Promise<void>;
  addDebtPayment: (debtId: string, payment: DebtPayment) => Promise<void>;
  addSpinActivity: (activity: SpinActivity) => Promise<void>;
  addAgency: (agency: Agency) => Promise<void>;
  updateAgency: (agency: Agency) => Promise<void>;
  deleteAgency: (id: string) => Promise<void>;
  addLogisticItem: (item: LogisticItem) => Promise<void>;
  addUser: (user: UserAccount) => Promise<void>;
  updateUser: (user: UserAccount) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  addAuditLog: (action: string, details: string, customState?: BusinessState) => Promise<void>;
  resetToDefault: () => Promise<void>;
  
  // New specific financial operations
  addOfficialDebt: (debt: OfficialDebt) => Promise<void>;
  addCurrentDebt: (debt: CurrentDebt) => Promise<void>;
  addBadBill: (bill: BadBill) => Promise<void>;
  addSpinWin: (operation: SpinWinOperation) => Promise<void>;
  updateAgencyBookAmount: (
    agencyId: string, 
    newAmount: number, 
    reason: string, 
    author: string, 
    observation?: string
  ) => Promise<void>;
  updateAgencyPhysicalCounted: (
    agencyId: string,
    amount: number,
    author: string,
    observation?: string
  ) => Promise<void>;

  // v2.0 Enterprise operations
  addUnifiedDebt: (debt: UnifiedDebt) => Promise<void>;
  addPresenceRecord: (presence: CommissionairePresenceRecord) => Promise<void>;
  addPilotageStartDebt: (record: PilotageStartDebt) => Promise<void>;
  addPilotageDailyDebt: (record: PilotageDailyDebt) => Promise<void>;
  addSpinSale: (record: SpinSale) => Promise<void>;
  deleteSpinSale: (id: string) => Promise<void>;
  addSpinMonthlyClosure: (record: SpinMonthlyClosure) => Promise<void>;
  addDailyLogisticReport: (report: DailyLogisticReport) => Promise<void>;
  addStaffAbsence: (absence: StaffAbsence) => Promise<void>;
  updateStaffAbsence: (absence: StaffAbsence) => Promise<void>;
  deleteStaffAbsence: (id: string) => Promise<void>;

  // PWA and Sync indications
  saveStatus: { show: boolean; type: 'success' | 'error' | 'syncing'; message: string } | null;
  setSaveStatus: React.Dispatch<React.SetStateAction<{ show: boolean; type: 'success' | 'error' | 'syncing'; message: string } | null>>;
  isOnline: boolean;
}

const StateContext = createContext<StateContextType | undefined>(undefined);

const initialEmptyState: BusinessState = {
  agencies: [],
  logisticItems: [],
  logisticShipments: [],
  counterOperations: [],
  debtRecords: [],
  spinActivities: [],
  officialDebts: [],
  currentDebts: [],
  badBills: [],
  spinWins: [],
  users: [],
  auditLogs: [],
  debts: [],
  presences: [],
  pilotageStartDebts: [],
  pilotageDailyDebts: [],
  sectorConfigs: [],
  spinSales: [],
  spinMonthlyClosures: [],
  dailyLogisticReports: [],
  staffAbsences: []
};

const defaultUsers: UserAccount[] = [
  { 
    id: 'usr-1', 
    name: 'Berthyl MANZAMBI MALOBA', 
    email: 'berthyl.mazambi@caratgroupe.cd', 
    username: 'bm_super_admin', 
    role: 'Super Administrateur', 
    agencyId: '20', 
    assignedSector: 'Tous', 
    active: true,
    allowedModules: ALL_MODULE_IDS
  }
];

const defaultLogs: AuditLog[] = [
  { id: 'log-1', userId: 'usr-1', userName: 'Berthyl MANZAMBI MALOBA', role: 'Super Administrateur', action: 'Initialisation Système', details: 'Démarrage initial du système d\'information intégré OPS CONTROL.', timestamp: new Date(Date.now() - 3600000 * 24).toISOString() },
  { id: 'log-2', userId: 'usr-2', userName: 'Michel MATSHINGOY', role: 'Directeur des Opérations', action: 'Consultation Rapports', details: 'Consultation du tableau de bord de synthèse opérationnelle.', timestamp: new Date(Date.now() - 3600000 * 12).toISOString() },
];

// Sector mapping and Shop Maluku definition
export const MAP_SECTEUR_CORRIGE: Record<string, 'KIN EST' | 'KIN OUEST'> = {
  // KIN EST - Patrick MUBIAYI = 10 AGENCES
  'Kinshasa.Bibwa73': 'KIN EST',
  'Kinshasa.Bibwa.73': 'KIN EST',
  'Kinshasa.Kimbanseke.52': 'KIN EST',
  'Kinshasa.Lemba.4': 'KIN EST',
  'Kinshasa.Macrevette.3': 'KIN EST',
  'Kinshasa.Maluku.20': 'KIN EST',
  'Kinshasa.Matete.61': 'KIN EST',
  'Kinshasa.Pt.Mont ngafula.7': 'KIN EST',
  'Kinshasa.PT.Mont ngafula.7': 'KIN EST',
  'Kinshasa.Rond Point Ngaba.28': 'KIN EST',
  'Kinshasa.Ste. Therese.45': 'KIN EST',
  'Kinshasa.Ste Therese.45': 'KIN EST',
  'M.S.K Maluku.80': 'KIN EST',
  'MS.Kinshasa.Maluku.80': 'KIN EST',

  // KIN OUEST - Herman NKELA = 12 AGENCES (CORRIGÉ)
  'Kinshasa.bandal.1': 'KIN OUEST',
  'Kinshasa.Bandal.1': 'KIN OUEST',
  'Kinshasa.Bonmarché.69': 'KIN OUEST',
  'Kinshasa.Bon marché.69': 'KIN OUEST',
  'Kinshasa.Huillerie.5': 'KIN OUEST',
  'Kinshasa.Huilerie.5': 'KIN OUEST',
  'Kinshasa.kingabwa.38': 'KIN OUEST',
  'Kinshasa.Kingabwa.38': 'KIN OUEST',
  'Kinshasa.Kitambo.59': 'KIN OUEST',
  'Kinshasa.Kintambo.59': 'KIN OUEST',
  'Kinshasa.Ozone.32': 'KIN OUEST',
  'Kinshasa.PT.Delvaux.87': 'KIN OUEST',
  'Kinshasa.Pompage.72': 'KIN OUEST',
  'Kinshasa.UPN.64': 'KIN OUEST',
  'Kinshasa.Victoire.2': 'KIN OUEST',
  'Kinshasa.Gombe.75': 'KIN OUEST',
  'Kinshasa.Mariano.75': 'KIN OUEST'
};

export const SHOP_MALUKU = {
  parent: 'Kinshasa.Maluku.20',
  nom: 'Shop Maluku',
  id: 'Maluku.Shop',
  secteur: 'KIN EST'
};

// Helper to format currency in FC
export const formatFC = (amount: number): string => {
  return amount.toLocaleString('fr-FR') + ' FC';
};

export const generateDefaultStaffAbsences = (): StaffAbsence[] => [
  {
    id: 'abs-seed-1',
    registrationDate: '2026-06-22',
    absenceDate: '2026-06-22',
    employeeName: 'Trésor Mukendi',
    position: 'Opératrice / Opérateur',
    sector: 'Patrick',
    agencyId: '1',
    agencyName: 'Kinshasa.PT.Mont ngafula.7',
    agencyManager: 'Jean Kabongo',
    reason: 'Fièvre typhoïde',
    isJustified: true,
    observation: 'Billet de sortie de la clinique partenaire fourni.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-06-22T08:30:00.000Z'
  },
  {
    id: 'abs-seed-2',
    registrationDate: '2026-06-25',
    absenceDate: '2026-06-25',
    employeeName: 'Alain Tshimanga',
    position: 'Agent de Terrain',
    sector: 'Patrick',
    agencyId: '2',
    agencyName: 'Kinshasa.Rond Point Ngaba.28',
    agencyManager: 'Marie-Claire Tshibola',
    reason: 'Non communiqué',
    isJustified: false,
    observation: 'Absence non signalée au préalable sur WhatsApp.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-06-25T09:15:00.000Z'
  },
  {
    id: 'abs-seed-3',
    registrationDate: '2026-06-28',
    absenceDate: '2026-06-28',
    employeeName: 'Nathalie Bondo',
    position: 'Manager d\'Agence',
    sector: 'Herman',
    agencyId: '10',
    agencyName: 'Kinshasa.UPN.64',
    agencyManager: 'Nathalie Tshiala',
    reason: 'Rendez-vous médical',
    isJustified: true,
    observation: 'Justificatif médical transmis par le manager.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-06-28T10:00:00.000Z'
  },
  {
    id: 'abs-seed-4',
    registrationDate: '2026-07-02',
    absenceDate: '2026-07-02',
    employeeName: 'Patrick Ngalula',
    position: 'Opératrice / Opérateur',
    sector: 'Herman',
    agencyId: '15',
    agencyName: 'Kinshasa.Bandal.1',
    agencyManager: 'Patrick Herman',
    reason: 'Panne de véhicule / Pluie battante',
    isJustified: false,
    observation: 'Retard transformé en absence sans justificatif.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-07-02T08:00:00.000Z'
  },
  {
    id: 'abs-seed-5',
    registrationDate: '2026-07-05',
    absenceDate: '2026-07-05',
    employeeName: 'Chantal Malu',
    position: 'Agent Commercial',
    sector: 'Patrick',
    agencyId: '4',
    agencyName: 'Kinshasa.Matete.61',
    agencyManager: 'Sarah Mwamba',
    reason: 'Cas de deuil familial',
    isJustified: true,
    observation: 'Faire-part fourni et accordé par la direction.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-07-05T07:45:00.000Z'
  },
  {
    id: 'abs-seed-6',
    registrationDate: '2026-07-10',
    absenceDate: '2026-07-10',
    employeeName: 'Joseph Bukasa',
    position: 'Public Relation (PR)',
    sector: 'Herman',
    agencyId: '12',
    agencyName: 'Kinshasa.PT.Delvaux.87',
    agencyManager: 'Rachel Bakana',
    reason: 'Problème personnel',
    isJustified: false,
    observation: 'Aucune justification écrite parvenue.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-07-10T11:20:00.000Z'
  },
  {
    id: 'abs-seed-7',
    registrationDate: '2026-07-12',
    absenceDate: '2026-07-12',
    employeeName: 'Eric Kanku',
    position: 'Opératrice / Opérateur',
    sector: 'Patrick',
    agencyId: '6',
    agencyName: 'Kinshasa.Ste Therese.45',
    agencyManager: 'Eugénie Bakana',
    reason: 'Maladie subite',
    isJustified: true,
    observation: 'Ordonnance médicale scannée.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-07-12T09:00:00.000Z'
  },
  {
    id: 'abs-seed-8',
    registrationDate: '2026-07-15',
    absenceDate: '2026-07-15',
    employeeName: 'Alain Tshimanga',
    position: 'Agent de Terrain',
    sector: 'Patrick',
    agencyId: '2',
    agencyName: 'Kinshasa.Rond Point Ngaba.28',
    agencyManager: 'Marie-Claire Tshibola',
    reason: 'Récidive sans motif',
    isJustified: false,
    observation: 'Deuxième absence non justifiée du mois pour l\'agent.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-07-15T08:15:00.000Z'
  },
  {
    id: 'abs-seed-9',
    registrationDate: '2026-07-18',
    absenceDate: '2026-07-18',
    employeeName: 'Grâce Mpoy',
    position: 'Agent Commercial',
    sector: 'Herman',
    agencyId: '18',
    agencyName: 'Kinshasa.Bon marché.69',
    agencyManager: 'Aimé Kabeya',
    reason: 'Formation agréée',
    isJustified: true,
    observation: 'Convocation de la direction générale.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-07-18T08:30:00.000Z'
  },
  {
    id: 'abs-seed-10',
    registrationDate: '2026-07-22',
    absenceDate: '2026-07-22',
    employeeName: 'Samuel Luambo',
    position: 'Cleaner',
    sector: 'Herman',
    agencyId: '20',
    agencyName: 'Kinshasa.Gombe.75',
    agencyManager: 'Berthyl Mazambi',
    reason: 'Non motivé',
    isJustified: false,
    observation: 'Signalé par l\'administration sur WhatsApp.',
    createdBy: 'Berthyl Mazambi',
    createdAt: '2026-07-22T08:00:00.000Z'
  }
];

export const generateDefaultSpinSales = (): SpinSale[] => {
  const sales: SpinSale[] = [];
  const agenciesList = [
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

  const monthsData = [
    { name: 'Avril 2026', year: 2026, baseMin: 1200000, baseMax: 2800000 },
    { name: 'Mai 2026', year: 2026, baseMin: 1400000, baseMax: 3000000 },
    { name: 'Juin 2026', year: 2026, baseMin: 1500000, baseMax: 3300000 },
    { name: 'Juillet 2026', year: 2026, baseMin: 1800000, baseMax: 3800000 }
  ];

  monthsData.forEach((m) => {
    agenciesList.forEach((ag) => {
      let multiplier = 1.0;
      if (ag.id === '5') { // Macrevette: rapid growth
        multiplier = m.name === 'Avril 2026' ? 1.0 : m.name === 'Mai 2026' ? 1.25 : m.name === 'Juin 2026' ? 1.5 : 1.9;
      } else if (ag.id === '13') { // Ozone: decline
        multiplier = m.name === 'Avril 2026' ? 1.6 : m.name === 'Mai 2026' ? 1.3 : m.name === 'Juin 2026' ? 1.0 : 0.75;
      } else if (ag.id === '15' || ag.id === '20') { // Bandal, Gombe: stellar
        multiplier = 1.6;
      } else if (ag.id === '9' || ag.id === '8') { // Maluku, Bibwa: lower performing
        multiplier = 0.6;
      }

      const amt = Math.floor((m.baseMin + (parseInt(ag.id, 10) * 37000) % (m.baseMax - m.baseMin)) * multiplier);

      sales.push({
        id: `sale-monthly-seed-${ag.id}-${m.name.replace(/\s+/g, '')}`,
        date: `${m.year}-${m.name.startsWith('Avril') ? '04' : m.name.startsWith('Mai') ? '05' : m.name.startsWith('Juin') ? '06' : '07'}-01`,
        month: m.name,
        year: m.year,
        sector: ag.sector,
        agencyId: ag.id,
        agencyName: ag.name,
        manager: ag.manager,
        produit: 'Spin & Win',
        montant: amt,
        observation: `Données consolidées de performance pour le mois de ${m.name}.`,
        createdAt: new Date().toISOString()
      });
    });
  });

  return sales;
};

export const StateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<BusinessState>(initialEmptyState);
  const [loading, setLoading] = useState(true);
  const [currentRole, setCurrentRole] = useState<string>('Super Administrateur');
  const [currentUser, setCurrentUser] = useState<{ email: string; name: string; role: string; agencyId: string; username?: string; assignedSector?: string; allowedModules?: string[] } | null>(() => {
    const saved = localStorage.getItem('ops_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [saveStatus, setSaveStatus] = useState<{ show: boolean; type: 'success' | 'error' | 'syncing'; message: string } | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Read Only status check (true for all users EXCEPT Super Admin)
  const isReadOnly = !(
    currentUser?.role === 'Super Administrateur' || 
    currentUser?.username === 'bm_super_admin' || 
    currentRole === 'Super Administrateur'
  );

  // Sector-based Agencies Filter helper (Merging without data loss)
  const getFilteredAgencies = (overrideAgencies?: Agency[]): Agency[] => {
    const list = overrideAgencies || state.agencies || [];
    
    // FUSION SANS PERTE DE DONNÉES : tu gardes tout l'objet existant et tu ajoutes/mets à jour seulement le secteur
    const ALL_AGENCIES_MIS_A_JOUR = list.map(agence => {
      const secteurCorrige = MAP_SECTEUR_CORRIGE[agence.name] || MAP_SECTEUR_CORRIGE[agence.id] || (agence.sector === 'Patrick' ? 'KIN EST' : agence.sector === 'Herman' ? 'KIN OUEST' : agence.sector);
      return {
        ...agence, // GARDE TOUT : nom managers, tel, dettes, spin, présence, logistique, etc.
        sector: secteurCorrige || 'KIN EST'
      };
    });

    // Ajoute le Shop Maluku comme sous-structure de Maluku.20 sans effacer Maluku.20
    const agenceMaluku = ALL_AGENCIES_MIS_A_JOUR.find(a => a.name === 'Kinshasa.Maluku.20' || a.id === '9');
    if (agenceMaluku && !(agenceMaluku as any).a_shop) {
      (agenceMaluku as any).a_shop = true;
      (agenceMaluku as any).shop = {
        nom: SHOP_MALUKU.nom,
        id: SHOP_MALUKU.id,
        secteur: SHOP_MALUKU.secteur,
        managers: agenceMaluku.manager
      };
    }

    if (ALL_AGENCIES_MIS_A_JOUR.length > 0) {
      console.log('Sample agency preserved:', ALL_AGENCIES_MIS_A_JOUR[0]);
    }

    if (!currentUser) return ALL_AGENCIES_MIS_A_JOUR;
    
    const role = currentUser.role;
    const username = currentUser.username;
    const sector = currentUser.assignedSector || (role === 'Provincial Kin Est' || username === 'provincial_est' ? 'KIN EST' : role === 'Provincial Kin Ouest' || username === 'provincial_ouest' ? 'KIN OUEST' : 'Tous');

    if (
      role === 'Super Administrateur' || 
      role === 'SUPER_ADMIN' || 
      username === 'bm_super_admin' || 
      role === 'Directeur des Opérations' || 
      role === 'DIR_OPS' || 
      username === 'dir_operations' || 
      sector === 'Tous' || 
      sector === 'ALL'
    ) {
      return ALL_AGENCIES_MIS_A_JOUR;
    }

    if (username === 'provincial_est' || role === 'Provincial Kin Est' || sector === 'Patrick' || sector === 'KIN EST') {
      return ALL_AGENCIES_MIS_A_JOUR.filter(a => a.sector === 'KIN EST' || a.sector === 'Patrick');
    }

    if (username === 'provincial_ouest' || role === 'Provincial Kin Ouest' || sector === 'Herman' || sector === 'KIN OUEST') {
      return ALL_AGENCIES_MIS_A_JOUR.filter(a => a.sector === 'KIN OUEST' || a.sector === 'Herman');
    }

    return [];
  };

  // Sector & Agency-based generic records Filter helper
  const getFilteredItems = <T extends { sector?: string; agencyId?: string }>(items: T[]): T[] => {
    if (!currentUser || !items) return items || [];
    
    const role = currentUser.role;
    const username = currentUser.username;
    const sector = currentUser.assignedSector || (role === 'Provincial Kin Est' ? 'Patrick' : role === 'Provincial Kin Ouest' ? 'Herman' : 'Tous');

    if (role === 'Super Administrateur' || username === 'bm_super_admin' || role === 'Directeur des Opérations' || username === 'dir_operations' || sector === 'Tous' || sector === 'ALL') {
      return items;
    }

    const allowedAgencyIds = new Set(getFilteredAgencies().map(a => a.id));

    return items.filter(item => {
      if (item.sector) {
        if (sector === 'Patrick' || sector === 'KIN EST' || role === 'Provincial Kin Est' || username === 'provincial_est') {
          return item.sector === 'Patrick' || item.sector === 'KIN EST';
        }
        if (sector === 'Herman' || sector === 'KIN OUEST' || role === 'Provincial Kin Ouest' || username === 'provincial_ouest') {
          return item.sector === 'Herman' || item.sector === 'KIN OUEST';
        }
      }
      if (item.agencyId) {
        return allowedAgencyIds.has(item.agencyId);
      }
      return true;
    });
  };

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Seed Firestore if empty
  const seedFirestoreFromLocalBackup = async () => {
    try {
      const res = await fetch('/api/state');
      const backupData = await res.json() as BusinessState;
      const seedData = (backupData && backupData.agencies && backupData.agencies.length > 0) ? backupData : initialEmptyState;
      
      const agenciesToSeed = seedData.agencies || [];
      const itemsToSeed = seedData.logisticItems || [];
      const shipmentsToSeed = seedData.logisticShipments || [];
      const counterOpsToSeed = seedData.counterOperations || [];
      const debtRecordsToSeed = seedData.debtRecords || [];
      const spinActivitiesToSeed = seedData.spinActivities || [];
      const officialDebtsToSeed = seedData.officialDebts || [];
      const currentDebtsToSeed = seedData.currentDebts || [];
      const badBillsToSeed = seedData.badBills || [];
      const spinWinsToSeed = seedData.spinWins || [];
      const usersToSeed = seedData.users && seedData.users.length > 0 ? seedData.users : defaultUsers;
      const logsToSeed = seedData.auditLogs && seedData.auditLogs.length > 0 ? seedData.auditLogs : defaultLogs;

      const pilotageData = generateDefaultPilotageData();
      const startDebtsToSeed = (seedData.pilotageStartDebts && seedData.pilotageStartDebts.length > 0) ? seedData.pilotageStartDebts : pilotageData.startDebts;
      const dailyDebtsToSeed = (seedData.pilotageDailyDebts && seedData.pilotageDailyDebts.length > 0) ? seedData.pilotageDailyDebts : pilotageData.dailyDebts;

      console.log('Seeding initial collections to Firestore...');
      
      for (const a of agenciesToSeed) {
        await setDoc(doc(db, 'agences', a.id), a);
      }
      for (const i of itemsToSeed) {
        await setDoc(doc(db, 'logisticItems', i.id), i);
      }
      for (const s of shipmentsToSeed) {
        await setDoc(doc(db, 'logisticShipments', s.id), s);
      }
      for (const op of counterOpsToSeed) {
        await setDoc(doc(db, 'counterOperations', op.id), op);
      }
      for (const r of debtRecordsToSeed) {
        await setDoc(doc(db, 'debtRecords', r.id), r);
      }
      for (const sa of spinActivitiesToSeed) {
        await setDoc(doc(db, 'spinActivities', sa.id), sa);
      }
      for (const u of usersToSeed) {
        await setDoc(doc(db, 'users', u.id), u);
      }
      for (const l of logsToSeed) {
        await setDoc(doc(db, 'auditLogs', l.id), l);
      }
      
      // Seed operations
      for (const od of officialDebtsToSeed) {
        await setDoc(doc(db, 'operations', od.id), { ...od, type: 'Dette Officielle' });
      }
      for (const cd of currentDebtsToSeed) {
        await setDoc(doc(db, 'operations', cd.id), { ...cd, type: 'Dette en Cours' });
      }
      for (const bb of badBillsToSeed) {
        await setDoc(doc(db, 'operations', bb.id), { ...bb, type: 'Mauvais Billets' });
      }
      for (const sw of spinWinsToSeed) {
        await setDoc(doc(db, 'operations', sw.id), { ...sw, type: 'Spin & Win' });
      }

      for (const sd of startDebtsToSeed) {
        await setDoc(doc(db, 'pilotageStartDebts', sd.id), sd);
      }
      for (const dd of dailyDebtsToSeed) {
        await setDoc(doc(db, 'pilotageDailyDebts', dd.id), dd);
      }
      
      console.log('All collections successfully seeded in Firestore!');
    } catch (err) {
      console.error('Seeding collections failed:', err);
    }
  };

  // Fetch initial state & Listen to Firestore in real-time (multi-collection)
  useEffect(() => {
    setLoading(true);

    if (!db) {
      console.error("Firestore db non disponible. Configuration Firebase manquante.");
      setLoading(false);
      return;
    }

    let agenciesLoaded = false;
    let opsLoaded = false;
    let logItemsLoaded = false;
    let shipmentsLoaded = false;
    let counterOpsLoaded = false;
    let debtRecordsLoaded = false;
    let spinActivitiesLoaded = false;
    let usersLoaded = false;
    let auditLogsLoaded = false;
    let debtsLoaded = false;
    let presencesLoaded = false;
    let pilotageStartDebtsLoaded = false;
    let pilotageDailyDebtsLoaded = false;
    let sectorConfigsLoaded = false;
    let spinSalesLoaded = false;
    let spinMonthlyClosuresLoaded = false;
    let dailyLogisticReportsLoaded = false;

    const checkFinished = () => {
      if (
        agenciesLoaded &&
        opsLoaded &&
        logItemsLoaded &&
        shipmentsLoaded &&
        counterOpsLoaded &&
        debtRecordsLoaded &&
        spinActivitiesLoaded &&
        usersLoaded &&
        auditLogsLoaded &&
        debtsLoaded &&
        presencesLoaded &&
        pilotageStartDebtsLoaded &&
        pilotageDailyDebtsLoaded &&
        sectorConfigsLoaded &&
        spinSalesLoaded &&
        spinMonthlyClosuresLoaded &&
        dailyLogisticReportsLoaded
      ) {
        setLoading(false);
      }
    };

    // 1. Listen to 'agences'
    const unsubAgencies = onSnapshot(collection(db, 'agences'), async (snapshot) => {
      let agenciesList: Agency[] = [];
      snapshot.forEach((docSnap) => {
        agenciesList.push(docSnap.data() as Agency);
      });
      
      if (snapshot.empty && !agenciesLoaded) {
        console.log('agences collection is empty, seeding...');
        await seedFirestoreFromLocalBackup();
        agenciesLoaded = true;
        checkFinished();
        return;
      }

      setState(prev => ({
        ...prev,
        agencies: agenciesList.sort((a, b) => Number(a.id) - Number(b.id))
      }));
      agenciesLoaded = true;
      checkFinished();
    }, (err) => {
      console.error('Failed to listen to agences:', err);
      agenciesLoaded = true;
      checkFinished();
    });

    // 2. Listen to 'operations' (which maps to officialDebts, currentDebts, badBills, spinWins)
    const unsubOps = onSnapshot(collection(db, 'operations'), (snapshot) => {
      const official: OfficialDebt[] = [];
      const current: CurrentDebt[] = [];
      const bad: BadBill[] = [];
      const spin: SpinWinOperation[] = [];

      snapshot.forEach((docSnap) => {
        const op = docSnap.data() as any;
        if (op.type === 'Dette Officielle') {
          official.push(op);
        } else if (op.type === 'Dette en Cours') {
          current.push(op);
        } else if (op.type === 'Mauvais Billets') {
          bad.push(op);
        } else if (op.type === 'Spin & Win') {
          spin.push(op);
        }
      });

      setState(prev => ({
        ...prev,
        officialDebts: official.sort((a, b) => b.id.localeCompare(a.id)),
        currentDebts: current.sort((a, b) => b.id.localeCompare(a.id)),
        badBills: bad.sort((a, b) => b.id.localeCompare(a.id)),
        spinWins: spin.sort((a, b) => b.id.localeCompare(a.id)),
      }));
      opsLoaded = true;
      checkFinished();
    }, (err) => {
      console.error('Failed to listen to operations:', err);
      opsLoaded = true;
      checkFinished();
    });

    // 3. Listen to 'logisticItems'
    const unsubLogItems = onSnapshot(collection(db, 'logisticItems'), (snapshot) => {
      const items: LogisticItem[] = [];
      snapshot.forEach(d => items.push(d.data() as LogisticItem));
      if (items.length > 0) {
        setState(prev => ({ ...prev, logisticItems: items }));
      }
      logItemsLoaded = true;
      checkFinished();
    }, () => { logItemsLoaded = true; checkFinished(); });

    // 4. Listen to 'logisticShipments'
    const unsubShipments = onSnapshot(collection(db, 'logisticShipments'), (snapshot) => {
      const list: LogisticShipment[] = [];
      snapshot.forEach(d => list.push(d.data() as LogisticShipment));
      setState(prev => ({ ...prev, logisticShipments: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      shipmentsLoaded = true;
      checkFinished();
    }, () => { shipmentsLoaded = true; checkFinished(); });

    // 5. Listen to 'counterOperations'
    const unsubCounterOps = onSnapshot(collection(db, 'counterOperations'), (snapshot) => {
      const list: CounterOperation[] = [];
      snapshot.forEach(d => list.push(d.data() as CounterOperation));
      setState(prev => ({ ...prev, counterOperations: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      counterOpsLoaded = true;
      checkFinished();
    }, () => { counterOpsLoaded = true; checkFinished(); });

    // 6. Listen to 'debtRecords'
    const unsubDebtRecords = onSnapshot(collection(db, 'debtRecords'), (snapshot) => {
      const list: DebtRecord[] = [];
      snapshot.forEach(d => list.push(d.data() as DebtRecord));
      setState(prev => ({ ...prev, debtRecords: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      debtRecordsLoaded = true;
      checkFinished();
    }, () => { debtRecordsLoaded = true; checkFinished(); });

    // 7. Listen to 'spinActivities'
    const unsubSpinActivities = onSnapshot(collection(db, 'spinActivities'), (snapshot) => {
      const list: SpinActivity[] = [];
      snapshot.forEach(d => list.push(d.data() as SpinActivity));
      setState(prev => ({ ...prev, spinActivities: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      spinActivitiesLoaded = true;
      checkFinished();
    }, () => { spinActivitiesLoaded = true; checkFinished(); });

    // 8. Listen to 'users'
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const list: UserAccount[] = [];
      const BANNED_NAMES = ['Aimé Kabeya', 'Sarah Tshiala', 'Jean-Luc Lelo', 'Mireille Bakana'];
      snapshot.forEach(d => {
        const u = d.data() as UserAccount;
        if (!BANNED_NAMES.some(bn => u.name?.includes(bn)) && u.username !== 'bm_admin') {
          list.push(u);
        }
      });
      const finalList = list.length > 0 ? list : defaultUsers;
      setState(prev => ({ ...prev, users: finalList }));
      usersLoaded = true;
      checkFinished();
    }, () => { usersLoaded = true; checkFinished(); });

    // 9. Listen to 'auditLogs'
    const unsubAuditLogs = onSnapshot(collection(db, 'auditLogs'), (snapshot) => {
      const list: AuditLog[] = [];
      snapshot.forEach(d => list.push(d.data() as AuditLog));
      setState(prev => ({ ...prev, auditLogs: list.length > 0 ? list.sort((a, b) => b.id.localeCompare(a.id)) : defaultLogs }));
      auditLogsLoaded = true;
      checkFinished();
    }, () => { auditLogsLoaded = true; checkFinished(); });

    // 10. Listen to 'debts'
    const unsubDebts = onSnapshot(collection(db, 'debts'), (snapshot) => {
      const list: UnifiedDebt[] = [];
      snapshot.forEach(d => list.push(d.data() as UnifiedDebt));
      setState(prev => ({ ...prev, debts: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      debtsLoaded = true;
      checkFinished();
    }, () => { debtsLoaded = true; checkFinished(); });

    // 11. Listen to 'presences'
    const unsubPresences = onSnapshot(collection(db, 'presences'), (snapshot) => {
      const list: CommissionairePresenceRecord[] = [];
      snapshot.forEach(d => list.push(d.data() as CommissionairePresenceRecord));
      setState(prev => ({ ...prev, presences: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      presencesLoaded = true;
      checkFinished();
    }, () => { presencesLoaded = true; checkFinished(); });

    // 12. Listen to 'pilotageStartDebts'
    const unsubStartDebts = onSnapshot(collection(db, 'pilotageStartDebts'), (snapshot) => {
      const list: PilotageStartDebt[] = [];
      snapshot.forEach(d => list.push(d.data() as PilotageStartDebt));
      setState(prev => ({ ...prev, pilotageStartDebts: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      pilotageStartDebtsLoaded = true;
      checkFinished();
    }, () => { pilotageStartDebtsLoaded = true; checkFinished(); });

    // 13. Listen to 'pilotageDailyDebts'
    const unsubDailyDebts = onSnapshot(collection(db, 'pilotageDailyDebts'), (snapshot) => {
      const list: PilotageDailyDebt[] = [];
      snapshot.forEach(d => list.push(d.data() as PilotageDailyDebt));
      setState(prev => ({ ...prev, pilotageDailyDebts: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      pilotageDailyDebtsLoaded = true;
      checkFinished();
    }, () => { pilotageDailyDebtsLoaded = true; checkFinished(); });

    // 14. Listen to 'agency_settings'
    const unsubSectorConfigs = onSnapshot(collection(db, 'agency_settings'), (snapshot) => {
      const list: SectorConfig[] = [];
      snapshot.forEach(d => list.push(d.data() as SectorConfig));
      if (list.length > 0) {
        setState(prev => ({ ...prev, sectorConfigs: list }));
      } else {
        // Seed default sector configs dynamically
        const defaults: SectorConfig[] = [
          { id: 'sector_patrick', sectorId: 'Patrick', managerName: 'Patrick MUBIAYI', phone: '+243 812 345 611' },
          { id: 'sector_herman', sectorId: 'Herman', managerName: 'Herman NKELA', phone: '+243 812 345 622' }
        ];
        defaults.forEach(async (item) => {
          await setDoc(doc(db, 'agency_settings', item.id), item);
        });
        setState(prev => ({ ...prev, sectorConfigs: defaults }));
      }
      sectorConfigsLoaded = true;
      checkFinished();
    }, () => {
      // Fallback
      sectorConfigsLoaded = true;
      checkFinished();
    });

    // 15. Listen to 'spin_sales'
    const unsubSpinSales = onSnapshot(collection(db, 'spin_sales'), (snapshot) => {
      const list: SpinSale[] = [];
      snapshot.forEach(d => list.push(d.data() as SpinSale));
      if (list.length > 0) {
        setState(prev => ({ ...prev, spinSales: list.sort((a, b) => b.id.localeCompare(a.id)) }));
        spinSalesLoaded = true;
        checkFinished();
      } else {
        const defaults = generateDefaultSpinSales();
        defaults.forEach(async (item) => {
          await setDoc(doc(db, 'spin_sales', item.id), item);
        });
        setState(prev => ({ ...prev, spinSales: defaults }));
        spinSalesLoaded = true;
        checkFinished();
      }
    }, () => {
      spinSalesLoaded = true;
      checkFinished();
    });

    // 16. Listen to 'spin_monthly_closures'
    const unsubSpinMonthlyClosures = onSnapshot(collection(db, 'spin_monthly_closures'), (snapshot) => {
      const list: SpinMonthlyClosure[] = [];
      snapshot.forEach(d => list.push(d.data() as SpinMonthlyClosure));
      setState(prev => ({ ...prev, spinMonthlyClosures: list.sort((a, b) => b.id.localeCompare(a.id)) }));
      spinMonthlyClosuresLoaded = true;
      checkFinished();
    }, () => {
      spinMonthlyClosuresLoaded = true;
      checkFinished();
    });

    // 17. Listen to 'daily_logistics'
    const unsubDailyLogistics = onSnapshot(collection(db, 'daily_logistics'), (snapshot) => {
      const list: DailyLogisticReport[] = [];
      snapshot.forEach(d => list.push(d.data() as DailyLogisticReport));
      setState(prev => ({ ...prev, dailyLogisticReports: list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }));
      dailyLogisticReportsLoaded = true;
      checkFinished();
    }, () => {
      dailyLogisticReportsLoaded = true;
      checkFinished();
    });

    // 18. Listen to 'staff_absences'
    let staffAbsencesLoaded = false;
    const unsubStaffAbsences = onSnapshot(collection(db, 'staff_absences'), (snapshot) => {
      const list: StaffAbsence[] = [];
      snapshot.forEach(d => list.push(d.data() as StaffAbsence));
      if (list.length > 0) {
        setState(prev => ({ ...prev, staffAbsences: list.sort((a, b) => b.absenceDate.localeCompare(a.absenceDate)) }));
        staffAbsencesLoaded = true;
        checkFinished();
      } else {
        const defaults = generateDefaultStaffAbsences();
        defaults.forEach(async (item) => {
          try {
            await setDoc(doc(db, 'staff_absences', item.id), item);
          } catch (e) {
            console.error(e);
          }
        });
        setState(prev => ({ ...prev, staffAbsences: defaults }));
        staffAbsencesLoaded = true;
        checkFinished();
      }
    }, () => {
      staffAbsencesLoaded = true;
      checkFinished();
    });

    return () => {
      unsubAgencies();
      unsubOps();
      unsubLogItems();
      unsubShipments();
      unsubCounterOps();
      unsubDebtRecords();
      unsubSpinActivities();
      unsubUsers();
      unsubAuditLogs();
      unsubDebts();
      unsubPresences();
      unsubStartDebts();
      unsubDailyDebts();
      unsubSectorConfigs();
      unsubSpinSales();
      unsubSpinMonthlyClosures();
      unsubDailyLogistics();
      unsubStaffAbsences();
    };
  }, []);

  // Save state helper (writes to legacy Firestore doc & backups to REST API)
  const saveStateToServer = async (newState: BusinessState) => {
    setState(newState);
    setSaveStatus({ show: true, type: 'syncing', message: 'Enregistrement dans Firestore...' });
    
    try {
      // 1. Write to legacy doc
      const docRef = doc(db, 'erp', 'state');
      await setDoc(docRef, newState);
      
      // 2. Backup to server REST endpoint
      fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newState),
      }).catch(err => console.warn('Local REST backup failed:', err));

      setSaveStatus({ show: true, type: 'success', message: 'Opération enregistrée avec succès.' });
      setTimeout(() => {
        setSaveStatus(null);
      }, 3000);
    } catch (err) {
      console.error('Failed to save state to Firestore:', err);
      setSaveStatus({ show: true, type: 'error', message: 'Erreur : impossible d\'enregistrer les données.' });
      setTimeout(() => {
        setSaveStatus(null);
      }, 5000);
    }
  };

  const updateState = async (newState: BusinessState) => {
    await saveStateToServer(newState);
  };

  const addAuditLog = async (action: string, details: string, customState?: BusinessState) => {
    const baseState = customState || state;
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      userId: 'usr-current',
      userName: 'M. Berthyl Mazambi',
      role: currentRole,
      action,
      details,
      timestamp: new Date().toISOString(),
    };

    const currentLogs = baseState.auditLogs || [];
    const newState: BusinessState = {
      ...baseState,
      auditLogs: [newLog, ...currentLogs],
    };

    try {
      await setDoc(doc(db, 'auditLogs', newLog.id), newLog);
    } catch (e) {
      console.error('Failed to write log:', e);
    }

    await saveStateToServer(newState);
  };

  const addAgency = async (agency: Agency) => {
    const newState: BusinessState = {
      ...state,
      agencies: [...state.agencies, agency],
    };
    try {
      await setDoc(doc(db, 'agences', agency.id), agency);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Création Agence', `Nouvelle succursale créée: ${agency.name} (Secteur ${agency.sector})`, newState);
  };

  const addLogisticItem = async (item: LogisticItem) => {
    const newState: BusinessState = {
      ...state,
      logisticItems: [...state.logisticItems, item],
    };
    try {
      await setDoc(doc(db, 'logisticItems', item.id), item);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Référencement Stock', `Nouvel équipement référencé: ${item.name} (${item.sku})`, newState);
  };

  const addShipment = async (shipment: LogisticShipment) => {
    const updatedItems = state.logisticItems.map((item) => {
      if (item.id === shipment.productId) {
        return {
          ...item,
          availableStock: Math.max(0, item.availableStock - shipment.quantity),
          transitStock: item.transitStock + shipment.quantity,
        };
      }
      return item;
    });

    const newState: BusinessState = {
      ...state,
      logisticItems: updatedItems,
      logisticShipments: [shipment, ...state.logisticShipments],
    };

    try {
      await setDoc(doc(db, 'logisticShipments', shipment.id), shipment);
      const itemToUpdate = updatedItems.find(i => i.id === shipment.productId);
      if (itemToUpdate) {
        await setDoc(doc(db, 'logisticItems', itemToUpdate.id), itemToUpdate);
      }
    } catch (e) {
      console.error(e);
    }

    await addAuditLog('Transfert Logistique', `Expédition de ${shipment.quantity}x ${shipment.productName} vers ${shipment.destAgencyName}`, newState);
  };

  const addCounterOperation = async (operation: CounterOperation) => {
    const newState: BusinessState = {
      ...state,
      counterOperations: [operation, ...state.counterOperations],
    };
    try {
      await setDoc(doc(db, 'counterOperations', operation.id), operation);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Opération Guichet', `Enregistrement d'un mouvement financier (${operation.type} - ${operation.category}) de ${formatFC(operation.amount)}`, newState);
  };

  const updateCounterStatus = async (id: string, status: 'Validé' | 'Annulé') => {
    const op = state.counterOperations.find(o => o.id === id);
    if (!op) return;
    const updatedOp = { ...op, status };
    const newState: BusinessState = {
      ...state,
      counterOperations: state.counterOperations.map((op) => {
        if (op.id === id) {
          return updatedOp;
        }
        return op;
      }),
    };
    try {
      await setDoc(doc(db, 'counterOperations', id), updatedOp);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Validation Caisse', `Statut de l'opération de caisse du guichet (${op.description}) mis à jour à : ${status}`, newState);
  };

  const addDebtRecord = async (record: DebtRecord) => {
    const newState: BusinessState = {
      ...state,
      debtRecords: [record, ...state.debtRecords],
    };
    try {
      await setDoc(doc(db, 'debtRecords', record.id), record);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Création Créance', `Ouverture dossier de créance pour ${record.clientName} d'un montant de ${formatFC(record.initialAmount)}`, newState);
  };

  const addDebtPayment = async (debtId: string, payment: DebtPayment) => {
    const debt = state.debtRecords.find(d => d.id === debtId);
    if (!debt) return;
    const newCurrentAmount = Math.max(0, debt.currentAmount - payment.amount);
    const isFullyPaid = newCurrentAmount === 0;
    const updatedDebt = {
      ...debt,
      currentAmount: newCurrentAmount,
      status: isFullyPaid ? 'Remboursé' : debt.status,
      payments: [...debt.payments, payment],
    };

    const newState: BusinessState = {
      ...state,
      debtRecords: state.debtRecords.map((d) => {
        if (d.id === debtId) {
          return updatedDebt;
        }
        return d;
      }),
    };
    try {
      await setDoc(doc(db, 'debtRecords', debtId), updatedDebt);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Règlement Créance', `Versement enregistré de ${formatFC(payment.amount)} pour le dossier ${debt.clientName}. Reste dû: ${formatFC(newCurrentAmount)}`, newState);
  };

  const addSpinActivity = async (activity: SpinActivity) => {
    const newState: BusinessState = {
      ...state,
      spinActivities: [activity, ...state.spinActivities],
    };
    try {
      await setDoc(doc(db, 'spinActivities', activity.id), activity);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Spin & Win Marketing', `Nouvelle inscription promotionnelle pour ${activity.customerName}. Gain : ${activity.prizeDescription}`, newState);
  };

  const addUser = async (user: UserAccount) => {
    const currentUsers = state.users || [];
    const newState: BusinessState = {
      ...state,
      users: [...currentUsers, user],
    };
    try {
      await setDoc(doc(db, 'users', user.id), user);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Gestion Utilisateur', `Nouvel utilisateur enregistré : ${user.name} comme ${user.role}`, newState);
  };

  const deleteUser = async (id: string) => {
    const currentUsers = state.users || [];
    const targetUser = currentUsers.find(u => u.id === id);
    const newState: BusinessState = {
      ...state,
      users: currentUsers.filter(u => u.id !== id),
    };
    try {
      await deleteDoc(doc(db, 'users', id));
    } catch (e) {
      console.error(e);
    }
    if (targetUser) {
      await addAuditLog('Gestion Utilisateur', `Utilisateur supprimé de la base active : ${targetUser.name}`, newState);
    } else {
      await saveStateToServer(newState);
    }
  };

  const updateAgency = async (agency: Agency) => {
    const currentAgencies = state.agencies || [];
    const newState: BusinessState = {
      ...state,
      agencies: currentAgencies.map(a => a.id === agency.id ? agency : a),
    };
    try {
      await setDoc(doc(db, 'agences', agency.id), agency);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Modification Agence', `Fiche agence mise à jour: ${agency.name}`, newState);
  };

  const deleteAgency = async (id: string) => {
    const currentAgencies = state.agencies || [];
    const targetAgency = currentAgencies.find(a => a.id === id);
    const newState: BusinessState = {
      ...state,
      agencies: currentAgencies.filter(a => a.id !== id),
    };
    try {
      await deleteDoc(doc(db, 'agences', id));
    } catch (e) {
      console.error(e);
    }
    if (targetAgency) {
      await addAuditLog('Suppression Agence', `Agence supprimée du réseau: ${targetAgency.name}`, newState);
    } else {
      await saveStateToServer(newState);
    }
  };

  const updateUser = async (user: UserAccount) => {
    const currentUsers = state.users || [];
    const newState: BusinessState = {
      ...state,
      users: currentUsers.map(u => u.id === user.id ? user : u),
    };
    try {
      await setDoc(doc(db, 'users', user.id), user);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Gestion Utilisateur', `Compte utilisateur mis à jour: ${user.name} (${user.role})`, newState);
  };

  // Specific Financial Actions (registered inside 'operations' collection)
  const addOfficialDebt = async (debt: OfficialDebt) => {
    const currentList = state.officialDebts || [];
    const newState: BusinessState = {
      ...state,
      officialDebts: [debt, ...currentList]
    };
    try {
      const opDoc = { ...debt, type: 'Dette Officielle' };
      await setDoc(doc(db, 'operations', debt.id), opDoc);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Dette Officielle', `Enregistrement d'une dette officielle de ${formatFC(debt.amount)} pour l'agence ${debt.agencyName}`, newState);
  };

  const addCurrentDebt = async (debt: CurrentDebt) => {
    const currentList = state.currentDebts || [];
    const newState: BusinessState = {
      ...state,
      currentDebts: [debt, ...currentList]
    };
    try {
      const opDoc = { ...debt, type: 'Dette en Cours' };
      await setDoc(doc(db, 'operations', debt.id), opDoc);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Dette en Cours', `Enregistrement d'une dette en cours de ${formatFC(debt.amount)} pour l'agence ${debt.agencyName}`, newState);
  };

  const addBadBill = async (bill: BadBill) => {
    const currentList = state.badBills || [];
    const newState: BusinessState = {
      ...state,
      badBills: [bill, ...currentList]
    };
    try {
      const opDoc = { ...bill, type: 'Mauvais Billets' };
      await setDoc(doc(db, 'operations', bill.id), opDoc);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Mauvais Billets', `Enregistrement de mauvais billets d'une valeur totale de ${formatFC(bill.totalAmount)} à l'agence ${bill.agencyName}`, newState);
  };

  const addSpinWin = async (operation: SpinWinOperation) => {
    const currentList = state.spinWins || [];
    const newState: BusinessState = {
      ...state,
      spinWins: [operation, ...currentList]
    };
    try {
      const opDoc = { ...operation, type: 'Spin & Win' };
      await setDoc(doc(db, 'operations', operation.id), opDoc);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Spin & Win Caisse', `Enregistrement d'un gain Spin & Win de ${formatFC(operation.amount)} à l'agence ${operation.agencyName}`, newState);
  };

  const addUnifiedDebt = async (debt: UnifiedDebt) => {
    const currentList = state.debts || [];
    const newState: BusinessState = {
      ...state,
      debts: [debt, ...currentList]
    };
    try {
      await setDoc(doc(db, 'debts', debt.id), debt);
      
      // Also sync to legacy operations so old UI continues to work flawlessly
      if (debt.category === 'Dette officielle') {
        const legacyOfficial: OfficialDebt = {
          id: debt.id,
          date: debt.date,
          amount: debt.amount,
          motif: debt.motif,
          observation: debt.observations,
          attachmentUrl: debt.attachmentUrl,
          agencyId: debt.agencyId,
          agencyName: debt.agencyName,
          userId: 'usr-current',
          userName: debt.author,
          createdAt: debt.createdAt
        };
        await setDoc(doc(db, 'operations', debt.id), { ...legacyOfficial, type: 'Dette Officielle' });
      } else if (debt.category === 'Dette en cours') {
        const legacyCurrent: CurrentDebt = {
          id: debt.id,
          date: debt.date,
          amount: debt.amount,
          motif: debt.motif,
          observation: debt.observations,
          status: 'En cours',
          agencyId: debt.agencyId,
          agencyName: debt.agencyName,
          userId: 'usr-current',
          userName: debt.author,
          createdAt: debt.createdAt
        };
        await setDoc(doc(db, 'operations', debt.id), { ...legacyCurrent, type: 'Dette en Cours' });
      } else if (debt.category === 'Mauvais billet') {
        const legacyBad: BadBill = {
          id: debt.id,
          date: debt.date,
          billValue: debt.amount,
          quantity: 1,
          totalAmount: debt.amount,
          origin: debt.origin || 'Guichet d\'exploitation',
          motif: debt.motif,
          observation: debt.observations,
          attachmentUrl: debt.attachmentUrl,
          agencyId: debt.agencyId,
          agencyName: debt.agencyName,
          userId: 'usr-current',
          userName: debt.author,
          createdAt: debt.createdAt
        };
        await setDoc(doc(db, 'operations', debt.id), { ...legacyBad, type: 'Mauvais Billets' });
      }
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Dette Enregistrée', `Enregistrement d'une dette de catégorie [${debt.category}] d'un montant de ${formatFC(debt.amount)} à l'agence ${debt.agencyName}`, newState);
  };

  const addPresenceRecord = async (presence: CommissionairePresenceRecord) => {
    const currentList = state.presences || [];
    const newState: BusinessState = {
      ...state,
      presences: [presence, ...currentList]
    };
    try {
      await setDoc(doc(db, 'presences', presence.id), presence);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Rapport de Présence', `Pointage présence commissionnaires enregistré pour l'agence ${presence.agencyName} : ${presence.presentCount} présents / ${presence.realCount}`, newState);
  };

  const addPilotageStartDebt = async (record: PilotageStartDebt) => {
    const currentList = state.pilotageStartDebts || [];
    const newState: BusinessState = {
      ...state,
      pilotageStartDebts: [record, ...currentList]
    };
    try {
      await setDoc(doc(db, 'pilotageStartDebts', record.id), record);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Dette Départ Mois', `Situation de référence enregistrée pour ${record.agencyName} (${record.month}) : ${formatFC(record.amount)}`, newState);
  };

  const addPilotageDailyDebt = async (record: PilotageDailyDebt) => {
    const currentList = state.pilotageDailyDebts || [];
    const newState: BusinessState = {
      ...state,
      pilotageDailyDebts: [record, ...currentList]
    };
    try {
      await setDoc(doc(db, 'pilotageDailyDebts', record.id), record);
    } catch (e) {
      console.error(e);
    }
    await addAuditLog('Dette Quotidienne', `Enregistrement quotidien de la dette pour ${record.agencyName} : ${formatFC(record.amount)}`, newState);
  };

  const updateAgencyBookAmount = async (
    agencyId: string, 
    newAmount: number, 
    reason: string, 
    author: string, 
    observation?: string
  ) => {
    const targetAgency = state.agencies.find(a => a.id === agencyId);
    if (!targetAgency) return;

    const prevAmount = targetAgency.currentBookAmount;
    const historyEntry: BookAmountHistoryEntry = {
      id: `history-${Date.now()}`,
      date: new Date().toISOString(),
      prevAmount,
      newAmount,
      reason,
      author,
      observation
    };

    const updatedAgencies = state.agencies.map((agency) => {
      if (agency.id === agencyId) {
        return {
          ...agency,
          currentBookAmount: newAmount,
          bookAmountHistory: [historyEntry, ...(agency.bookAmountHistory || [])]
        };
      }
      return agency;
    });

    const newState: BusinessState = {
      ...state,
      agencies: updatedAgencies
    };

    // Correctly persist using the unified save function (sets React state and sends local backup)
    await saveStateToServer(newState);

    try {
      const updatedAgency = updatedAgencies.find(a => a.id === agencyId);
      if (updatedAgency) {
        await setDoc(doc(db, 'agences', agencyId), updatedAgency);
      }
    } catch (e) {
      console.error(e);
    }

    await addAuditLog('Montant du Livre', `Montant du Livre modifié pour l'agence ${targetAgency.name} de ${formatFC(prevAmount)} à ${formatFC(newAmount)}. Motif : ${reason}`, newState);
  };

  const updateAgencyPhysicalCounted = async (
    agencyId: string,
    amount: number,
    author: string,
    observation?: string
  ) => {
    const targetAgency = state.agencies.find(a => a.id === agencyId);
    if (!targetAgency) return;

    const prevAmount = targetAgency.physiqueCompte || 0;
    const updatedAgencies = state.agencies.map((agency) => {
      if (agency.id === agencyId) {
        return {
          ...agency,
          physiqueCompte: amount
        };
      }
      return agency;
    });

    const newState: BusinessState = {
      ...state,
      agencies: updatedAgencies
    };

    // Correctly persist using the unified save function (sets React state and sends local backup)
    await saveStateToServer(newState);

    try {
      const updatedAgency = updatedAgencies.find(a => a.id === agencyId);
      if (updatedAgency) {
        await setDoc(doc(db, 'agences', agencyId), updatedAgency);
      }
    } catch (e) {
      console.error(e);
    }

    await addAuditLog('Physique Compté', `Physique compté déclaré pour l'agence ${targetAgency.name} : ${formatFC(amount)} (précédent : ${formatFC(prevAmount)}). Déclarant : ${author}`, newState);
  };

  const generateDefaultPilotageData = () => {
    const startDebts: PilotageStartDebt[] = [];
    const dailyDebts: PilotageDailyDebt[] = [];

    const monthStr = "Juillet 2026";
    const startDebtsMap: { [id: string]: number } = {
      '1': 5000000,  // Kinshasa.PT.Mont ngafula.7
      '2': 3000000,  // Kinshasa.Rond Point Ngaba.28
      '3': 4500000,  // Kinshasa.Lemba.4
      '4': 2500000,  // Kinshasa.Matete.61
      '5': 1800000,  // Kinshasa.Macrevette.3
      '6': 6000000,  // Kinshasa.Ste Therese.45
      '7': 7500000,  // Kinshasa.Kimbanseke.52
      '8': 1200000,  // Kinshasa.Bibwa.73
      '9': 800000,   // Kinshasa.Maluku.20
      '10': 5500000, // Kinshasa.UPN.64
      '11': 2200000, // Kinshasa.Pompage.72
      '12': 3400000, // Kinshasa.PT.Delvaux.87
      '13': 4000000, // Kinshasa.Ozone.32
      '14': 1900000, // Kinshasa.Kintambo.59
      '15': 6500000, // Kinshasa.Bandal.1
      '16': 2100000, // Kinshasa.Mariano.75
      '17': 8000000, // Kinshasa.Victoire.2
      '18': 3200000, // Kinshasa.Bon marché.69
      '19': 4100000, // Kinshasa.Huilerie.5
      '20': 10000000,// Kinshasa.Gombe.75
      '21': 1500000, // Kinshasa.Kingabwa.38
      '22': 1100000  // MS.Kinshasa.Maluku.80
    };

    const agencyNames: { [id: string]: string } = {
      '1': 'Kinshasa.PT.Mont ngafula.7', '2': 'Kinshasa.Rond Point Ngaba.28', '3': 'Kinshasa.Lemba.4', '4': 'Kinshasa.Matete.61', '5': 'Kinshasa.Macrevette.3',
      '6': 'Kinshasa.Ste Therese.45', '7': 'Kinshasa.Kimbanseke.52', '8': 'Kinshasa.Bibwa.73', '9': 'Kinshasa.Maluku.20',
      '10': 'Kinshasa.UPN.64', '11': 'Kinshasa.Pompage.72', '12': 'Kinshasa.PT.Delvaux.87', '13': 'Kinshasa.Ozone.32', '14': 'Kinshasa.Kintambo.59',
      '15': 'Kinshasa.Bandal.1', '16': 'Kinshasa.Mariano.75', '17': 'Kinshasa.Victoire.2', '18': 'Kinshasa.Bon marché.69', '19': 'Kinshasa.Huilerie.5',
      '20': 'Kinshasa.Gombe.75', '21': 'Kinshasa.Kingabwa.38', '22': 'MS.Kinshasa.Maluku.80'
    };

    Object.keys(startDebtsMap).forEach(id => {
      const startVal = startDebtsMap[id];
      const agencyIdNum = Number(id);
      const sector: 'Patrick' | 'Herman' = (agencyIdNum <= 9 || agencyIdNum === 22) ? 'Patrick' : 'Herman';
      const managerProvincial = sector === 'Patrick' ? 'Patrick MUBIAYI' : 'Herman NKELA';

      // Starting debt record
      startDebts.push({
        id: `p-start-${id}-${monthStr.replace(' ', '-')}`,
        month: monthStr,
        sector,
        manager: managerProvincial,
        agencyId: id,
        agencyName: agencyNames[id],
        amount: startVal,
        registrationDate: '2026-07-01',
        observation: `Situation de référence initiale établie par la Direction pour ${monthStr}`,
        createdAt: '2026-07-01T08:00:00Z'
      });

      // Daily records from July 1st to July 17th
      for (let day = 1; day <= 17; day++) {
        const dateStr = `2026-07-${day.toString().padStart(2, '0')}`;
        let currentVal = startVal;

        if (id === '1') {
          // Mont Ngafula: 5,000,000 -> 3,800,000 FC (-24% variation)
          currentVal = Math.round(5000000 - (5000000 - 3800000) * (day - 1) / 16);
        } else if (id === '13') {
          // Ozone: 4,000,000 -> 4,700,000 FC (+17.5% variation)
          currentVal = Math.round(4000000 + (4700000 - 4000000) * (day - 1) / 16);
        } else {
          // Normal agency fluctuating slightly, most improving by 5%-15%
          const fluctuation = Math.sin(agencyIdNum * 3 + day) * 0.03; // small sinusoidal wave
          const baseImprovement = 0.08 * (day - 1) / 16; // average 8% improvement
          currentVal = Math.round(startVal * (1 - baseImprovement + fluctuation));
        }

        dailyDebts.push({
          id: `p-daily-${id}-${dateStr}`,
          date: dateStr,
          month: monthStr,
          sector,
          manager: managerProvincial,
          agencyId: id,
          agencyName: agencyNames[id],
          amount: currentVal,
          observation: `Saisie journalière de contrôle - situation opérationnelle`,
          createdAt: `${dateStr}T17:00:00Z`
        });
      }
    });

    return { startDebts, dailyDebts };
  };

  const resetToDefault = async () => {
    setLoading(true);
    try {
      // Create new default state aligned with 22 agencies and CDF references
      const defaultStateData: BusinessState = {
        agencies: [
          // Secteur Patrick (10 agencies)
          { id: '1', name: 'Kinshasa.PT.Mont ngafula.7', sector: 'Patrick', manager: 'Jean Kabongo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 601', active: true, initialBookAmount: 1500000, currentBookAmount: 1500000, bookAmountHistory: [] },
          { id: '2', name: 'Kinshasa.Rond Point Ngaba.28', sector: 'Patrick', manager: 'Marie-Claire Tshibola', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 602', active: true, initialBookAmount: 1200000, currentBookAmount: 1200000, bookAmountHistory: [] },
          { id: '3', name: 'Kinshasa.Lemba.4', sector: 'Patrick', manager: 'Pierre Kalonji', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 603', active: true, initialBookAmount: 1800000, currentBookAmount: 1800000, bookAmountHistory: [] },
          { id: '4', name: 'Kinshasa.Matete.61', sector: 'Patrick', manager: 'Sarah Mwamba', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 604', active: true, initialBookAmount: 1400000, currentBookAmount: 1400000, bookAmountHistory: [] },
          { id: '5', name: 'Kinshasa.Macrevette.3', sector: 'Patrick', manager: 'Robert Mamba', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 605', active: true, initialBookAmount: 1100000, currentBookAmount: 1100000, bookAmountHistory: [] },
          { id: '6', name: 'Kinshasa.Ste Therese.45', sector: 'Patrick', manager: 'Eugénie Bakana', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 606', active: true, initialBookAmount: 1600000, currentBookAmount: 1600000, bookAmountHistory: [] },
          { id: '7', name: 'Kinshasa.Kimbanseke.52', sector: 'Patrick', manager: 'Daniel Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 607', active: true, initialBookAmount: 1350000, currentBookAmount: 1350000, bookAmountHistory: [] },
          { id: '8', name: 'Kinshasa.Bibwa.73', sector: 'Patrick', manager: 'Grace Kabeya', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 608', active: true, initialBookAmount: 1000000, currentBookAmount: 1000000, bookAmountHistory: [] },
          { id: '9', name: 'Kinshasa.Maluku.20', sector: 'Patrick', manager: 'André Mutombo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 609', active: true, initialBookAmount: 900000, currentBookAmount: 900000, bookAmountHistory: [] },
          { id: '22', name: 'MS.Kinshasa.Maluku.80', sector: 'Patrick', manager: 'Ferdinand Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 622', active: true, initialBookAmount: 1050000, currentBookAmount: 1050000, bookAmountHistory: [] },
          
          // Secteur Herman (12 agencies)
          { id: '10', name: 'Kinshasa.UPN.64', sector: 'Herman', manager: 'Nathalie Tshiala', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 610', active: true, initialBookAmount: 2000000, currentBookAmount: 2000000, bookAmountHistory: [] },
          { id: '11', name: 'Kinshasa.Pompage.72', sector: 'Herman', manager: 'David Kabasele', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 611', active: true, initialBookAmount: 1500000, currentBookAmount: 1500000, bookAmountHistory: [] },
          { id: '12', name: 'Kinshasa.PT.Delvaux.87', sector: 'Herman', manager: 'Rachel Bakana', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 612', active: true, initialBookAmount: 1700000, currentBookAmount: 1700000, bookAmountHistory: [] },
          { id: '13', name: 'Kinshasa.Ozone.32', sector: 'Herman', manager: 'Michel Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 613', active: true, initialBookAmount: 1600000, currentBookAmount: 1600000, bookAmountHistory: [] },
          { id: '14', name: 'Kinshasa.Kintambo.59', sector: 'Herman', manager: 'Justin Mamba', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 614', active: true, initialBookAmount: 1550000, currentBookAmount: 1550000, bookAmountHistory: [] },
          { id: '15', name: 'Kinshasa.Bandal.1', sector: 'Herman', manager: 'Patrick Herman', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 615', active: true, initialBookAmount: 2200000, currentBookAmount: 2200000, bookAmountHistory: [] },
          { id: '16', name: 'Kinshasa.Mariano.75', sector: 'Herman', manager: 'Sandrine Kalonji', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 616', active: true, initialBookAmount: 1450000, currentBookAmount: 1450000, bookAmountHistory: [] },
          { id: '17', name: 'Kinshasa.Victoire.2', sector: 'Herman', manager: 'Christian Kabongo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 617', active: true, initialBookAmount: 2500000, currentBookAmount: 2500000, bookAmountHistory: [] },
          { id: '18', name: 'Kinshasa.Bon marché.69', sector: 'Herman', manager: 'Aimé Kabeya', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 618', active: true, initialBookAmount: 1900000, currentBookAmount: 1900000, bookAmountHistory: [] },
          { id: '19', name: 'Kinshasa.Huilerie.5', sector: 'Herman', manager: 'Mireille Bakana', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 619', active: true, initialBookAmount: 1800000, currentBookAmount: 1800000, bookAmountHistory: [] },
          { id: '20', name: 'Kinshasa.Gombe.75', sector: 'Herman', manager: 'Berthyl Mazambi', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 620', active: true, initialBookAmount: 3000000, currentBookAmount: 3000000, bookAmountHistory: [] },
          { id: '21', name: 'Kinshasa.Kingabwa.38', sector: 'Herman', manager: 'Faustin Lelo', createdAt: '2026-07-01T08:00:00Z', phone: '+243 812 345 621', active: true, initialBookAmount: 1200000, currentBookAmount: 1200000, bookAmountHistory: [] },
        ],
        logisticItems: [
          { id: '1', name: 'Routeur 4G LTE Huawei B535', sku: 'HW-4G-B535', availableStock: 45, transitStock: 10, price: 85, unit: 'pcs' },
          { id: '2', name: 'Laptop HP ProBook 450 G9', sku: 'HP-PB-450G9', availableStock: 18, transitStock: 5, price: 680, unit: 'pcs' },
          { id: '3', name: 'Onduleur APC Back-UPS 1400VA', sku: 'APC-UPS-1400', availableStock: 22, transitStock: 0, price: 175, unit: 'pcs' },
          { id: '4', name: 'Câble Réseau FTP Cat6 305m', sku: 'FTP-CAT6-305', availableStock: 15, transitStock: 2, price: 110, unit: 'bobine' },
        ],
        logisticShipments: [
          { id: 'ship-1', trackingNumber: 'TRK-SBMS-8812', productId: '1', productName: 'Routeur 4G LTE Huawei B535', quantity: 10, sourceAgencyId: '20', sourceAgencyName: 'Gombe', destAgencyId: '1', destAgencyName: 'Mont Ngafula', status: 'En transit', createdAt: '2026-07-10T14:30:00Z' },
          { id: 'ship-2', trackingNumber: 'TRK-SBMS-3490', productId: '2', productName: 'Laptop HP ProBook 450 G9', quantity: 2, sourceAgencyId: '20', sourceAgencyName: 'Gombe', destAgencyId: '10', destAgencyName: 'UPN', status: 'Reçu', createdAt: '2026-07-08T09:15:00Z' },
        ],
        counterOperations: [
          { id: 'op-1', agencyId: '20', agencyName: 'Gombe', type: 'Entrée', category: 'Versement client', amount: 550000, description: 'Paiement facture installation réseau Client Carat Groupe', status: 'Validé', date: '2026-07-11', createdAt: '2026-07-11T10:00:00Z' },
          { id: 'op-2', agencyId: '1', agencyName: 'Mont Ngafula', type: 'Sortie', category: 'Dépense de fonctionnement', amount: 45000, description: 'Achat de carburant pour générateur de secours (90 Litres)', status: 'Validé', date: '2026-07-11', createdAt: '2026-07-11T11:20:00Z' },
          { id: 'op-3', agencyId: '10', agencyName: 'UPN', type: 'Sortie', category: 'Retrait', amount: 120000, description: 'Retrait cash banque pour approvisionnement petite caisse locale', status: 'Validé', date: '2026-07-10', createdAt: '2026-07-10T16:45:00Z' },
          { id: 'op-4', agencyId: '3', agencyName: 'Lemba', type: 'Sortie', category: 'Transfert de fonds', amount: 300000, description: 'Virement interne vers compte principal Gombe', status: 'En attente', date: '2026-07-11', createdAt: '2026-07-11T08:00:00Z' },
        ],
        debtRecords: [
          { id: 'debt-1', clientName: 'Mamba Telecom Sarl', phone: '+243 811 223 344', agencyId: '20', agencyName: 'Gombe', initialAmount: 450000, currentAmount: 300000, category: 'Client', status: 'Actif', createdAt: '2026-06-15T09:00:00Z', payments: [{ id: 'p-1', amount: 150000, date: '2026-07-01', note: 'Premier acompte par chèque rawbank' }] },
          { id: 'debt-2', clientName: 'Kalamu Tech Sprl', phone: '+243 999 554 433', agencyId: '10', agencyName: 'UPN', initialAmount: 1200000, currentAmount: 400000, category: 'Partenaire', status: 'Actif', createdAt: '2026-05-10T11:00:00Z', payments: [{ id: 'p-2', amount: 500000, date: '2026-06-10', note: 'Acompte par virement Ecobank' }, { id: 'p-3', amount: 300000, date: '2026-07-05', note: 'Deuxième tranche en espèces' }] },
          { id: 'debt-3', clientName: 'Ets Kabeya Logistics', phone: '+243 854 321 098', agencyId: '3', agencyName: 'Lemba', initialAmount: 320000, currentAmount: 0, category: 'Fournisseur', status: 'Remboursé', createdAt: '2026-06-20T10:00:00Z', payments: [{ id: 'p-4', amount: 320000, date: '2026-07-09', note: 'Solde total réglé par virement mobile money' }] },
        ],
        spinActivities: [
          { id: 'spin-1', customerName: 'Jean-Pierre Kabamba', phone: '+243 812 345 678', prizeDescription: 'Voucher Réduction 15% - Services cloud', voucherCode: 'SPIN-15-JPK8', spinDate: '2026-07-11T15:20:00Z', redeemed: true },
          { id: 'spin-2', customerName: 'Marie-Claire Tshibola', phone: '+243 899 876 543', prizeDescription: 'Audit Informatique Gratuit (1 Heure)', voucherCode: 'SPIN-AUD-MCT9', spinDate: '2026-07-11T16:05:00Z', redeemed: false },
          { id: 'spin-3', customerName: 'Sarah Mwamba', phone: '+243 821 112 233', prizeDescription: 'Routeur 4G Huawei Offert', voucherCode: 'SPIN-HW4G-SM7', spinDate: '2026-07-10T12:15:00Z', redeemed: false },
        ],
        officialDebts: [
          { id: 'off-1', date: '2026-07-10', amount: 350000, motif: 'Dette officielle matériel réseau', observation: 'Validation souveraine Berthyl', agencyId: '20', agencyName: 'Gombe', userId: 'usr-1', userName: 'Berthyl Mazambi', createdAt: '2026-07-10T10:00:00Z' },
          { id: 'off-2', date: '2026-07-11', amount: 150000, motif: 'Frais de transport inter-agences', observation: 'À régulariser', agencyId: '1', agencyName: 'Mont Ngafula', userId: 'usr-2', userName: 'Aimé Kabeya', createdAt: '2026-07-11T14:30:00Z' }
        ],
        currentDebts: [
          { id: 'cur-1', date: '2026-07-09', amount: 200000, motif: 'Encours routeurs 4G clients', observation: 'Remboursement partiel validé', status: 'En cours', agencyId: '20', agencyName: 'Gombe', userId: 'usr-1', userName: 'Berthyl Mazambi', createdAt: '2026-07-09T09:15:00Z' },
          { id: 'cur-2', date: '2026-07-11', amount: 80000, motif: 'Dépenses urgentes guichet UPN', observation: 'Dossier soldé', status: 'Soldée', agencyId: '10', agencyName: 'UPN', userId: 'usr-4', userName: 'Jean-Luc Lelo', createdAt: '2026-07-11T16:00:00Z' }
        ],
        badBills: [
          { id: 'bad-1', date: '2026-07-11', billValue: 20000, quantity: 5, totalAmount: 100000, origin: 'Caisse Gombe versement', motif: 'Billets mutilés rejetés à la banque', observation: 'Placés sous enveloppe scellée', agencyId: '20', agencyName: 'Gombe', userId: 'usr-2', userName: 'Aimé Kabeya', createdAt: '2026-07-11T11:45:00Z' },
          { id: 'bad-2', date: '2026-07-12', billValue: 10000, quantity: 3, totalAmount: 30000, origin: 'Comptage Guichet UPN', motif: 'Détection faux billets', observation: 'Auditeur notifié', agencyId: '10', agencyName: 'UPN', userId: 'usr-4', userName: 'Jean-Luc Lelo', createdAt: '2026-07-12T10:20:00Z' }
        ],
        spinWins: [
          { id: 'spinw-1', date: '2026-07-11', amount: 50000, reference: 'REF-SPIN-001', motif: 'Gain Promotionnel BM Gombe', observation: 'Crédit accordé', agencyId: '20', agencyName: 'Gombe', userId: 'usr-1', userName: 'Berthyl Mazambi', createdAt: '2026-07-11T12:00:00Z' },
          { id: 'spinw-2', date: '2026-07-12', amount: 20000, reference: 'REF-SPIN-002', motif: 'Crédit d\'accueil Mont Ngafula', observation: 'Campagne de fidélisation', agencyId: '1', agencyName: 'Mont Ngafula', userId: 'usr-2', userName: 'Aimé Kabeya', createdAt: '2026-07-12T15:30:00Z' }
        ],
        users: defaultUsers,
        auditLogs: [
          { id: 'log-reset', userId: 'usr-1', userName: 'Berthyl Mazambi', role: 'Super Administrateur', action: 'Réinitialisation Générale', details: 'Remise à zéro complète de la base de données ERP intégrée avec les 22 succursales en Franc Congolais.', timestamp: new Date().toISOString() },
          ...defaultLogs,
        ],
      };

      const pilotageData = generateDefaultPilotageData();
      defaultStateData.pilotageStartDebts = pilotageData.startDebts;
      defaultStateData.pilotageDailyDebts = pilotageData.dailyDebts;

      const defaultSectors: SectorConfig[] = [
        { id: 'sector_patrick', sectorId: 'Patrick', managerName: 'Patrick MUBIAYI', phone: '+243 812 345 611' },
        { id: 'sector_herman', sectorId: 'Herman', managerName: 'Herman NKELA', phone: '+243 812 345 622' }
      ];
      defaultStateData.sectorConfigs = defaultSectors;

      const defaultSales = generateDefaultSpinSales();
      defaultStateData.spinSales = defaultSales;

      // Write pilotage collections to individual docs in Firestore so listeners are triggered
      for (const sd of pilotageData.startDebts) {
        await setDoc(doc(db, 'pilotageStartDebts', sd.id), sd);
      }
      for (const dd of pilotageData.dailyDebts) {
        await setDoc(doc(db, 'pilotageDailyDebts', dd.id), dd);
      }
      for (const sec of defaultSectors) {
        await setDoc(doc(db, 'agency_settings', sec.id), sec);
      }
      for (const sale of defaultSales) {
        await setDoc(doc(db, 'spin_sales', sale.id), sale);
      }

      await saveStateToServer(defaultStateData);
    } catch (err) {
      console.error('Failed to reset state:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateSectorConfig = async (sectorId: 'Patrick' | 'Herman', managerName: string, phone: string) => {
    const id = sectorId === 'Patrick' ? 'sector_patrick' : 'sector_herman';
    const updated: SectorConfig = { id, sectorId, managerName, phone };
    const currentConfigs = state.sectorConfigs || [];
    const exists = currentConfigs.some(c => c.sectorId === sectorId);
    const newConfigs = exists 
      ? currentConfigs.map(c => c.sectorId === sectorId ? updated : c)
      : [...currentConfigs, updated];

    const newState: BusinessState = {
      ...state,
      sectorConfigs: newConfigs
    };

    try {
      await setDoc(doc(db, 'agency_settings', id), updated);
      await saveStateToServer(newState);
      await addAuditLog('Config Secteur', `Mise à jour du Manager Provincial pour le secteur ${sectorId} : ${managerName} (${phone})`, newState);
    } catch (e) {
      console.error('Failed to update sector config:', e);
    }
  };

  const addSpinSale = async (record: SpinSale) => {
    const currentList = state.spinSales || [];
    const exists = currentList.some(s => s.id === record.id);
    const updatedList = exists 
      ? currentList.map(s => s.id === record.id ? record : s)
      : [record, ...currentList];

    const newState: BusinessState = {
      ...state,
      spinSales: updatedList
    };
    try {
      await setDoc(doc(db, 'spin_sales', record.id), record);
      await saveStateToServer(newState);
      await addAuditLog('Vente Spin & Win', `Saisie mensuelle enregistrée pour l'agence ${record.agencyName} (${record.month}) : ${formatFC(record.montant)}`, newState);
    } catch (e) {
      console.error('Failed to save spin sale:', e);
    }
  };

  const deleteSpinSale = async (id: string) => {
    const currentList = state.spinSales || [];
    const target = currentList.find(s => s.id === id);
    const newState: BusinessState = {
      ...state,
      spinSales: currentList.filter(s => s.id !== id)
    };
    try {
      const { deleteDoc, doc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'spin_sales', id));
      await saveStateToServer(newState);
      if (target) {
        await addAuditLog('Suppression Vente Spin', `Vente Spin & Win de l'agence ${target.agencyName} pour le mois de ${target.month} d'un montant de ${formatFC(target.montant)} supprimée.`, newState);
      }
    } catch (e) {
      console.error('Failed to delete spin sale:', e);
    }
  };

  const addSpinMonthlyClosure = async (record: SpinMonthlyClosure) => {
    const currentList = state.spinMonthlyClosures || [];
    const newState: BusinessState = {
      ...state,
      spinMonthlyClosures: [record, ...currentList]
    };
    try {
      await setDoc(doc(db, 'spin_monthly_closures', record.id), record);
      await saveStateToServer(newState);
      await addAuditLog('Clôture Mensuelle Spin', `Clôture mensuelle enregistrée pour l'agence ${record.agencyName} (${record.month}) : ${formatFC(record.totalSales)}`, newState);
    } catch (e) {
      console.error('Failed to save spin monthly closure:', e);
    }
  };

  const addDailyLogisticReport = async (report: DailyLogisticReport) => {
    const currentList = state.dailyLogisticReports || [];
    const newState: BusinessState = {
      ...state,
      dailyLogisticReports: [report, ...currentList]
    };
    try {
      await setDoc(doc(db, 'daily_logistics', report.id), report);
      await saveStateToServer(newState);
      await addAuditLog('Situation Logistique', `Rapport de consommables soumis pour ${report.agencyName}. A4: ${report.a4Cartons} cartons + ${report.a4Rames} rames, RA: ${report.raPieces} pcs, RC: ${report.rcPieces} pcs.`, newState);
    } catch (e) {
      console.error('Failed to save daily logistic report:', e);
    }
  };

  const addStaffAbsence = async (absence: StaffAbsence) => {
    const currentList = state.staffAbsences || [];
    const newState: BusinessState = {
      ...state,
      staffAbsences: [absence, ...currentList]
    };
    try {
      await setDoc(doc(db, 'staff_absences', absence.id), absence);
      await saveStateToServer(newState);
      await addAuditLog('Mouvement du Personnel', `Absence enregistrée pour ${absence.employeeName} (${absence.agencyName}) - ${absence.isJustified ? 'Justifiée' : 'Non Justifiée'}`, newState);
    } catch (e) {
      console.error('Failed to save staff absence:', e);
    }
  };

  const updateStaffAbsence = async (absence: StaffAbsence) => {
    const currentList = state.staffAbsences || [];
    const updatedList = currentList.map(a => a.id === absence.id ? absence : a);
    const newState: BusinessState = {
      ...state,
      staffAbsences: updatedList
    };
    try {
      await setDoc(doc(db, 'staff_absences', absence.id), absence);
      await saveStateToServer(newState);
      await addAuditLog('Mouvement du Personnel', `Fiche d'absence modifiée pour ${absence.employeeName} (${absence.agencyName})`, newState);
    } catch (e) {
      console.error('Failed to update staff absence:', e);
    }
  };

  const deleteStaffAbsence = async (id: string) => {
    const currentList = state.staffAbsences || [];
    const target = currentList.find(a => a.id === id);
    const updatedList = currentList.filter(a => a.id !== id);
    const newState: BusinessState = {
      ...state,
      staffAbsences: updatedList
    };
    try {
      await deleteDoc(doc(db, 'staff_absences', id));
      await saveStateToServer(newState);
      if (target) {
        await addAuditLog('Mouvement du Personnel', `Fiche d'absence supprimée pour ${target.employeeName} (${target.agencyName})`, newState);
      }
    } catch (e) {
      console.error('Failed to delete staff absence:', e);
    }
  };

  return (
    <StateContext.Provider
      value={{
        state,
        loading,
        currentRole,
        setCurrentRole,
        currentUser,
        setCurrentUser,
        isReadOnly,
        getFilteredAgencies,
        getFilteredItems,
        updateState,
        updateSectorConfig,
        addShipment,
        addCounterOperation,
        updateCounterStatus,
        addDebtRecord,
        addDebtPayment,
        addSpinActivity,
        addAgency,
        updateAgency,
        deleteAgency,
        addLogisticItem,
        addUser,
        updateUser,
        deleteUser,
        addAuditLog,
        resetToDefault,
        
        // New specific financial actions
        addOfficialDebt,
        addCurrentDebt,
        addBadBill,
        addSpinWin,
        updateAgencyBookAmount,
        updateAgencyPhysicalCounted,

        // v2.0 Enterprise actions
        addUnifiedDebt,
        addPresenceRecord,
        addPilotageStartDebt,
        addPilotageDailyDebt,
        addSpinSale,
        deleteSpinSale,
        addSpinMonthlyClosure,
        addDailyLogisticReport,
        addStaffAbsence,
        updateStaffAbsence,
        deleteStaffAbsence,

        // PWA and Sync indications
        saveStatus,
        setSaveStatus,
        isOnline
      }}
    >
      {children}
    </StateContext.Provider>
  );
};

export const useBusinessState = () => {
  const context = useContext(StateContext);
  if (!context) {
    throw new Error('useBusinessState must be used within a StateProvider');
  }
  return context;
};
