
export type VehicleType = 'Sedán' | 'SUV' | 'Pick-up' | 'Hatchback' | 'Van' | 'Eléctrico';

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  vin: string; // Número de Serie
  licensePlate: string; // Placas
  type: VehicleType;
  color: string;
  imageUrl: string;
  status: 'En Operación' | 'Mantenimiento' | 'Inactivo';
}

export type DocumentCategory = 'Factura' | 'Tarjeta de Circulación' | 'Derecho Vehicular' | 'Verificación' | 'Póliza de Seguro';

export interface VehicleDocument {
  id: string;
  vehicleId: string;
  category: DocumentCategory;
  imageUrl: string;
  uploadDate: string;
  expiryDate?: string;
}

export interface MaintenanceLog {
  id: string;
  vehicleId: string;
  date: string;
  task: string;
  cost: number;
  mileage: number;
  provider: string;
  notes?: string;
  priority: 'Baja' | 'Media' | 'Alta' | 'Crítico';
}

export interface FuelLog {
  id: string;
  vehicleId: string;
  date: string;
  liters: number;
  totalCost: number;
  odometer: number;
  station: string;
  notes?: string;
}

export type ViewState = 'HOME' | 'INVENTORY' | 'MAINTENANCE' | 'FUEL' | 'REPORTS' | 'DOCUMENTS' | 'PREMIUM';
