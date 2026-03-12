
import { Vehicle, MaintenanceLog, FuelLog } from './types';

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: '1',
    make: 'Toyota',
    model: 'Hilux',
    year: 2023,
    vin: 'TYT882736152431',
    licensePlate: 'ABC 123',
    type: 'Pick-up',
    color: 'Blanco Glaciar',
    imageUrl: 'https://images.unsplash.com/photo-1618197797202-f2a1d383b494?q=80&w=400&auto=format&fit=crop',
    status: 'En Operación',
  },
  {
    id: '2',
    make: 'Tesla',
    model: 'Model 3',
    year: 2024,
    vin: 'TSL119283746552',
    licensePlate: 'EV-2024',
    type: 'Eléctrico',
    color: 'Gris Plata',
    imageUrl: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?q=80&w=400&auto=format&fit=crop',
    status: 'En Operación',
  },
  {
    id: '3',
    make: 'Ford',
    model: 'F-150',
    year: 2022,
    vin: 'FRD009218374621',
    licensePlate: 'XYZ-9876',
    type: 'Pick-up',
    color: 'Rojo Metálico',
    imageUrl: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?q=80&w=400&auto=format&fit=crop',
    status: 'Mantenimiento',
  }
];

export const MOCK_MAINTENANCE: MaintenanceLog[] = [
  {
    id: 'm1',
    vehicleId: '1',
    date: '2023-10-05',
    task: 'Cambio de Aceite',
    cost: 120,
    mileage: 45000,
    provider: 'Taller Central',
    priority: 'Media',
  },
  {
    id: 'm2',
    vehicleId: '2',
    date: '2023-10-15',
    task: 'Rotación de Neumáticos',
    cost: 45.50,
    mileage: 12000,
    provider: 'AutoZone',
    priority: 'Crítico',
  }
];

export const MOCK_FUEL: FuelLog[] = [
  {
    id: 'f1',
    vehicleId: '1',
    date: '2023-10-27T14:30',
    liters: 45.5,
    totalCost: 84.20,
    odometer: 45230,
    station: 'Shell Express',
  },
  {
    id: 'f2',
    vehicleId: '1',
    date: '2023-10-18T09:15',
    liters: 38.0,
    totalCost: 72.50,
    odometer: 44800,
    station: 'Mobil San Jose',
  }
];
