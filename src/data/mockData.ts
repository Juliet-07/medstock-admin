export type PharmacyStatus = 'pending' | 'approved' | 'rejected';

export interface OnboardingRequest {
  id: string;
  pharmacyName: string;
  address: string;
  phone: string;
  email: string;
  licenseNumber: string;
  proposedManager: {
    name: string;
    email: string;
    phone: string;
  };
  status: PharmacyStatus;
  submittedAt: string;
  reviewedAt?: string;
}

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  licenseNumber: string;
  status: 'active' | 'suspended';
  managersCount: number;
  staffCount: number;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'manager' | 'staff';
  pharmacyName: string;
  pharmacyId: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  unit: string;
  expiryDate: string;
  status: 'in-stock' | 'low-stock' | 'expired';
}

export const mockOnboardingRequests: OnboardingRequest[] = [
  {
    id: 'req-001',
    pharmacyName: 'HealthPlus Pharmacy',
    address: '123 Main Street, Downtown',
    phone: '+1 555-0101',
    email: 'info@healthplus.com',
    licenseNumber: 'PH-2024-001',
    proposedManager: { name: 'Sarah Johnson', email: 'sarah@healthplus.com', phone: '+1 555-0102' },
    status: 'pending',
    submittedAt: '2025-02-20T10:30:00Z',
  },
  {
    id: 'req-002',
    pharmacyName: 'MediCare Express',
    address: '456 Oak Avenue, Midtown',
    phone: '+1 555-0201',
    email: 'contact@medicare-express.com',
    licenseNumber: 'PH-2024-002',
    proposedManager: { name: 'James Chen', email: 'james@medicare-express.com', phone: '+1 555-0202' },
    status: 'pending',
    submittedAt: '2025-02-22T14:15:00Z',
  },
  {
    id: 'req-003',
    pharmacyName: 'WellCare Drugs',
    address: '789 Elm Blvd, Uptown',
    phone: '+1 555-0301',
    email: 'hello@wellcare.com',
    licenseNumber: 'PH-2024-003',
    proposedManager: { name: 'Maria Lopez', email: 'maria@wellcare.com', phone: '+1 555-0302' },
    status: 'approved',
    submittedAt: '2025-02-15T09:00:00Z',
    reviewedAt: '2025-02-17T11:00:00Z',
  },
  {
    id: 'req-004',
    pharmacyName: 'QuickRx',
    address: '321 Pine St, Eastside',
    phone: '+1 555-0401',
    email: 'info@quickrx.com',
    licenseNumber: 'PH-2024-004',
    proposedManager: { name: 'Tom Baker', email: 'tom@quickrx.com', phone: '+1 555-0402' },
    status: 'rejected',
    submittedAt: '2025-02-10T16:45:00Z',
    reviewedAt: '2025-02-12T10:30:00Z',
  },
];

export const mockPharmacies: Pharmacy[] = [
  { id: 'ph-001', name: 'WellCare Drugs', address: '789 Elm Blvd, Uptown', phone: '+1 555-0301', email: 'hello@wellcare.com', licenseNumber: 'PH-2024-003', status: 'active', managersCount: 1, staffCount: 4, createdAt: '2025-02-17T11:00:00Z' },
  { id: 'ph-002', name: 'CityMed Pharmacy', address: '100 Broadway, Central', phone: '+1 555-0501', email: 'info@citymed.com', licenseNumber: 'PH-2023-010', status: 'active', managersCount: 2, staffCount: 8, createdAt: '2024-11-05T09:00:00Z' },
  { id: 'ph-003', name: 'NightOwl Pharmacy', address: '55 River Rd, Westside', phone: '+1 555-0601', email: 'contact@nightowl.com', licenseNumber: 'PH-2023-015', status: 'suspended', managersCount: 1, staffCount: 3, createdAt: '2024-09-20T14:00:00Z' },
];

export const mockUsers: User[] = [
  { id: 'u-001', name: 'Maria Lopez', email: 'maria@wellcare.com', role: 'manager', pharmacyName: 'WellCare Drugs', pharmacyId: 'ph-001', status: 'active', createdAt: '2025-02-17T11:00:00Z' },
  { id: 'u-002', name: 'David Kim', email: 'david@citymed.com', role: 'manager', pharmacyName: 'CityMed Pharmacy', pharmacyId: 'ph-002', status: 'active', createdAt: '2024-11-05T09:00:00Z' },
  { id: 'u-003', name: 'Anna Park', email: 'anna@citymed.com', role: 'manager', pharmacyName: 'CityMed Pharmacy', pharmacyId: 'ph-002', status: 'active', createdAt: '2024-12-01T10:00:00Z' },
  { id: 'u-004', name: 'Luis Torres', email: 'luis@wellcare.com', role: 'staff', pharmacyName: 'WellCare Drugs', pharmacyId: 'ph-001', status: 'active', createdAt: '2025-02-20T09:00:00Z' },
  { id: 'u-005', name: 'Emily White', email: 'emily@nightowl.com', role: 'manager', pharmacyName: 'NightOwl Pharmacy', pharmacyId: 'ph-003', status: 'inactive', createdAt: '2024-09-20T14:00:00Z' },
  { id: 'u-006', name: 'Jake Miller', email: 'jake@citymed.com', role: 'staff', pharmacyName: 'CityMed Pharmacy', pharmacyId: 'ph-002', status: 'active', createdAt: '2025-01-10T08:00:00Z' },
];

export const mockInventory: Record<string, InventoryItem[]> = {
  'ph-001': [
    { id: 'inv-001', name: 'Amoxicillin 500mg', sku: 'AMX-500', category: 'Antibiotics', quantity: 240, unit: 'capsules', expiryDate: '2026-06-15', status: 'in-stock' },
    { id: 'inv-002', name: 'Ibuprofen 200mg', sku: 'IBU-200', category: 'Pain Relief', quantity: 15, unit: 'tablets', expiryDate: '2025-12-01', status: 'low-stock' },
    { id: 'inv-003', name: 'Metformin 850mg', sku: 'MET-850', category: 'Diabetes', quantity: 180, unit: 'tablets', expiryDate: '2026-03-20', status: 'in-stock' },
    { id: 'inv-004', name: 'Aspirin 100mg', sku: 'ASP-100', category: 'Pain Relief', quantity: 0, unit: 'tablets', expiryDate: '2025-01-10', status: 'expired' },
  ],
  'ph-002': [
    { id: 'inv-005', name: 'Lisinopril 10mg', sku: 'LIS-010', category: 'Cardiovascular', quantity: 320, unit: 'tablets', expiryDate: '2026-09-01', status: 'in-stock' },
    { id: 'inv-006', name: 'Omeprazole 20mg', sku: 'OME-020', category: 'Gastrointestinal', quantity: 8, unit: 'capsules', expiryDate: '2025-11-15', status: 'low-stock' },
    { id: 'inv-007', name: 'Cetirizine 10mg', sku: 'CET-010', category: 'Allergy', quantity: 500, unit: 'tablets', expiryDate: '2027-01-01', status: 'in-stock' },
  ],
  'ph-003': [
    { id: 'inv-008', name: 'Paracetamol 500mg', sku: 'PAR-500', category: 'Pain Relief', quantity: 100, unit: 'tablets', expiryDate: '2026-04-10', status: 'in-stock' },
  ],
};
