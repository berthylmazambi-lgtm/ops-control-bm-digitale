export interface BookAmountHistoryEntry {
  id: string;
  date: string;
  prevAmount: number;
  newAmount: number;
  reason: string;
  author: string;
  observation?: string;
}

export interface Agency {
  id: string;
  name: string;
  city?: string;
  sector: 'Patrick' | 'Herman' | 'Secteur Nord' | 'Secteur Sud' | 'Secteur Est' | 'Secteur Ouest' | 'Secteur Centre' | string;
  manager: string; // Manager 1 (Principal)
  phone: string; // Tél Manager 1
  managerEmail?: string; // Email Manager 1
  managerAdjoint?: string; // Manager 2 (Adjoint)
  phoneAdjoint?: string; // Tél Manager 2
  emailAdjoint?: string; // Email Manager 2
  createdAt: string;
  active: boolean;
  initialBookAmount: number; // Montant du Livre initial
  currentBookAmount: number; // Current Montant du Livre
  bookAmountHistory: BookAmountHistoryEntry[];
  physiqueCompte?: number; // Physique Compté dans le coffre (espèces réelles)
  rotationSchedule?: string; // Planning de rotation (ex: "Semaine A / Semaine B")
  lastModifiedAt?: string;
  lastModifiedBy?: string;
}

export interface LogisticItem {
  id: string;
  name: string;
  sku: string;
  availableStock: number;
  transitStock: number;
  price: number;
  unit: string;
}

export interface LogisticShipment {
  id: string;
  trackingNumber: string;
  productId: string;
  productName: string;
  quantity: number;
  sourceAgencyId: string;
  sourceAgencyName: string;
  destAgencyId: string;
  destAgencyName: string;
  status: 'En transit' | 'Reçu' | 'Rejeté';
  createdAt: string;
}

export interface CounterOperation {
  id: string;
  agencyId: string;
  agencyName: string;
  type: 'Entrée' | 'Sortie';
  category: 'Versement client' | 'Retrait' | 'Dépense de fonctionnement' | 'Transfert de fonds' | 'Autre';
  amount: number;
  description: string;
  status: 'En attente' | 'Validé' | 'Annulé';
  date: string;
  createdAt: string;
}

export interface DebtPayment {
  id: string;
  amount: number;
  date: string;
  note: string;
}

export interface DebtRecord {
  id: string;
  clientName: string;
  phone: string;
  agencyId: string;
  agencyName: string;
  initialAmount: number;
  currentAmount: number;
  category: 'Client' | 'Partenaire' | 'Fournisseur';
  status: 'Actif' | 'Remboursé' | 'En retard';
  createdAt: string;
  payments: DebtPayment[];
}

export interface SpinActivity {
  id: string;
  customerName: string;
  phone: string;
  prizeDescription: string;
  voucherCode: string;
  spinDate: string;
  redeemed: boolean;
}

// Detailed Financial Operation Collections:

export interface OfficialDebt {
  id: string;
  date: string;
  amount: number;
  motif: string;
  observation: string;
  attachmentUrl?: string;
  agencyId: string;
  agencyName: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface CurrentDebt {
  id: string;
  date: string;
  amount: number;
  motif: string;
  observation: string;
  status: 'En cours' | 'Partiellement réglée' | 'Soldée';
  agencyId: string;
  agencyName: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface BadBill {
  id: string;
  date: string;
  billValue: number;
  quantity: number;
  totalAmount: number;
  origin: string;
  motif: string;
  observation: string;
  attachmentUrl?: string;
  agencyId: string;
  agencyName: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface SpinWinOperation {
  id: string;
  date: string;
  amount: number;
  reference: string;
  motif: string;
  observation: string;
  agencyId: string;
  agencyName: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface UnifiedDebt {
  id: string;
  agencyId: string;
  agencyName: string;
  sector: 'Patrick' | 'Herman' | string;
  manager: string; // Responsable de l'agence
  date: string; // YYYY-MM-DD
  hour: string; // HH:MM
  amount: number;
  category: 'Dette officielle' | 'Dette en cours' | 'Mauvais billet' | 'Autre';
  origin: string;
  motif: string;
  observations: string;
  attachmentUrl?: string;
  author: string; // Auteur de l'enregistrement
  createdAt: string;
}

export interface PilotageStartDebt {
  id: string;
  month: string; // e.g. "Juillet 2026"
  sector: 'Patrick' | 'Herman' | string;
  manager: string; // e.g. "Patrick MUBIAYI" or "Herman NKELA"
  agencyId: string;
  agencyName: string;
  amount: number;
  registrationDate: string;
  observation: string;
  createdAt: string;
}

export interface PilotageDailyDebt {
  id: string;
  date: string; // YYYY-MM-DD
  month: string; // e.g. "Juillet 2026"
  sector: 'Patrick' | 'Herman' | string;
  manager: string; // e.g. "Patrick MUBIAYI" or "Herman NKELA"
  agencyId: string;
  agencyName: string;
  amount: number;
  observation: string;
  createdAt: string;
}

export interface CommissionairePresenceRecord {
  id: string;
  agencyId: string;
  agencyName: string;
  sector: 'Patrick' | 'Herman' | string;
  date: string; // YYYY-MM-DD
  realCount: number; // Nombre réel
  presentCount: number; // Nombre présents
  absentCount: number; // Nombre absents
  lateCount: number; // Nombre retardataires
  activeCount: number; // Nombre actifs
  inactiveCount: number; // Nombre inactifs
  comments: string;
  manager: string; // Responsable
  createdAt: string;
  totalSoftware?: number;
  connected?: number;
  toDeploy?: number;
  toRedeploy?: number;
  toDeactivate?: number;
  lost?: number;
  toActivate?: number;
  broken?: number;
}

export interface SectorConfig {
  id: string; // 'sector_patrick' | 'sector_herman'
  sectorId: 'Patrick' | 'Herman' | string;
  managerName: string;
  phone: string;
}

export interface DailyLogisticReport {
  id: string;
  date: string; // YYYY-MM-DD
  sector: 'Patrick' | 'Herman' | string;
  agencyId: string;
  agencyName: string;
  manager: string;
  a4Cartons: number;
  a4Rames: number;
  raPieces: number;
  rcPieces: number;
  observation: string;
  sentAt: string; // HH:MM
  createdAt: string; // ISO string
}

export interface StaffAbsence {
  id: string;
  registrationDate: string; // YYYY-MM-DD (Date d'enregistrement)
  absenceDate: string; // YYYY-MM-DD (Jour de l'absence)
  employeeName: string; // Nom complet de l'agent
  position: string; // Fonction (e.g. Gérant, Caissier, Guichetier, etc.)
  sector: 'Patrick' | 'Herman' | string;
  agencyId: string;
  agencyName: string;
  agencyManager: string; // Manager de l'agence
  reason?: string; // Motif de l'absence (facultatif)
  isJustified: boolean; // Absence justifiée : Oui / Non
  observation?: string; // Observation
  createdBy: string;
  createdAt: string; // ISO string
}

export interface BusinessState {
  agencies: Agency[];
  logisticItems: LogisticItem[];
  logisticShipments: LogisticShipment[];
  counterOperations: CounterOperation[];
  debtRecords: DebtRecord[];
  spinActivities: SpinActivity[];
  dailyLogisticReports?: DailyLogisticReport[];
  staffAbsences?: StaffAbsence[];
  
  // Detailed financial operations
  officialDebts: OfficialDebt[];
  currentDebts: CurrentDebt[];
  badBills: BadBill[];
  spinWins: SpinWinOperation[];
  
  // v2.0 Enterprise collections
  debts?: UnifiedDebt[];
  presences?: CommissionairePresenceRecord[];
  pilotageStartDebts?: PilotageStartDebt[];
  pilotageDailyDebts?: PilotageDailyDebt[];
  
  users?: UserAccount[];
  auditLogs?: AuditLog[];

  // Suivi Opérationnel des Agences (Module Indépendant)
  operationalRecords?: OperationalRecord[];
  operationalDebts?: OperationalDebt[];
  operationalHistory?: OperationalHistoryEntry[];
  sectorConfigs?: SectorConfig[];
  spinSales?: SpinSale[];
  spinMonthlyClosures?: SpinMonthlyClosure[];
}

export interface SpinMonthlyClosure {
  id: string; // documentID
  month: string; // e.g. "Juillet 2026"
  year: number; // e.g. 2026
  agencyId: string;
  agencyName: string;
  sector: 'Herman' | 'Patrick' | string;
  manager: string;
  totalSales: number;
  closedAt: string; // ISO string
  closedBy: string; // User Name
}

export interface SpinSale {
  id: string; // documentID
  date: string; // YYYY-MM-DD
  month: string; // e.g. "Juillet 2026" or "07" or "Juillet"
  year: number; // e.g. 2026
  sector: 'Herman' | 'Patrick' | string;
  agencyId: string;
  agencyName: string;
  manager: string;
  produit: string; // e.g. "Spin & Win"
  montant: number; // Montant de la vente du jour (FC)
  observation?: string;
  createdAt: string; // ISO string
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  username: string;
  passwordHash?: string;
  role: string;
  agencyId: string;
  assignedSector?: string; // 'Tous', 'Patrick' (KIN EST), 'Herman' (KIN OUEST)
  active: boolean;
  allowedModules?: string[];
  lastLogin?: string;
  loginAttempts?: number;
  lockedUntil?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  role: string;
  action: string;
  details: string;
  timestamp: string;
}

// Interfaces pour le Centre d'Analyse des Performances Opérationnelles (Module Indépendant)
export interface OperationalRecord {
  id: string;
  date: string; // YYYY-MM-DD
  agencyId: string;
  agencyName: string;
  sector: 'Patrick' | 'Herman' | string;
  manager: string;
  totalSoftware: number;
  connected: number;
  toDeploy: number;
  toRedeploy: number;
  toDeactivate: number;
  inactive: number;
  toActivate: number;
  lost: number;
  abandoned: number;
  broken: number;
  observations: string;
  dailyAbsences: number; // calculé automatiquement
  operationalCommissionnaires: number; // calculé automatiquement
  lastUpdatedAt: string;
  lastUpdatedBy: string;
}

export interface OperationalDebt {
  id: string;
  agencyId: string;
  agencyName: string;
  sector: 'Patrick' | 'Herman' | string;
  month: string; // YYYY-MM
  startDebt: number; // Dette de départ du mois
  currentDebt: number; // Dette en cours
  lastUpdatedAt: string;
  lastUpdatedBy: string;
}

export interface OperationalHistoryEntry {
  id: string;
  timestamp: string; // ISO string
  date: string; // YYYY-MM-DD de l'opération
  time: string; // HH:MM de l'opération
  agencyId: string;
  agencyName: string;
  sector: 'Patrick' | 'Herman' | string;
  fieldName: string;
  oldValue: any;
  newValue: any;
  diff: any;
  author: string;
  type: 'creation' | 'modification' | 'correction' | 'deletion';
  observations?: string;
}
