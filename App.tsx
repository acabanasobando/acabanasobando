
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ViewState, Vehicle, MaintenanceLog, FuelLog, VehicleDocument, DocumentCategory } from './types';
import { INITIAL_VEHICLES, MOCK_MAINTENANCE, MOCK_FUEL } from './constants';
import { 
  onAuthStateChanged, 
  signOut, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  setDoc, 
  doc, 
  writeBatch,
  serverTimestamp,
  deleteDoc
} from 'firebase/firestore';
import { Auth } from './Auth';
import { auth, db, handleFirestoreError, OperationType } from './services/firebase';
import { 
  LayoutGrid, 
  Car, 
  Wrench, 
  Fuel, 
  BarChart3, 
  Plus, 
  Bell, 
  Settings,
  ArrowLeft,
  ChevronRight,
  Info,
  Save,
  CheckCircle2,
  X,
  Edit2,
  Trash2,
  FileSpreadsheet,
  Download,
  Calendar,
  Filter,
  FileText,
  Camera,
  Image as ImageIcon,
  AlertCircle,
  TrendingUp,
  Cpu,
  Upload,
  ExternalLink,
  LogOut,
  Cloud,
  RefreshCw,
  History
} from 'lucide-react';
import { analyzeFleet } from './services/geminiService';
import * as XLSX from 'xlsx';

// --- Global UI Components ---

const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={onClose}></div>
      <div className="relative w-full max-w-[430px] bg-white dark:bg-slate-900 rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-500">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <h2 className="text-xl font-black tracking-tight">{title}</h2>
          <button onClick={onClose} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-400">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto no-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};

const Header: React.FC<{ title: string; actions?: React.ReactNode }> = ({ title, actions }) => (
  <header className="sticky top-0 z-40 w-full bg-background-light/80 dark:bg-background-dark/80 ios-blur border-b border-slate-200 dark:border-white/10 px-4 pt-10 pb-4 flex items-center justify-between">
    <div className="flex items-center gap-3">
      <h1 className="text-2xl font-black tracking-tight">{title}</h1>
    </div>
    <div className="flex gap-2">
      {actions || (
        <>
          <button className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 relative">
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 size-2 bg-red-500 rounded-full border-2 border-background-light dark:border-background-dark"></span>
          </button>
          <button className="p-2 rounded-full bg-primary/10 text-primary">
            <Settings size={20} />
          </button>
        </>
      )}
    </div>
  </header>
);

const BottomNav: React.FC<{ current: ViewState; setView: (v: ViewState) => void }> = ({ current, setView }) => {
  const items = [
    { id: 'HOME', label: 'Inicio', icon: LayoutGrid },
    { id: 'INVENTORY', label: 'Inventario', icon: Car },
    { id: 'DOCUMENTS', label: 'Docs', icon: FileText },
    { id: 'MAINTENANCE', label: 'Taller', icon: Wrench },
    { id: 'FUEL', label: 'Carga', icon: Fuel },
    { id: 'REPORTS', label: 'Reportes', icon: BarChart3 },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/90 dark:bg-slate-900/90 ios-blur border-t border-slate-200 dark:border-slate-800 px-4 pb-8 pt-2 shadow-2xl max-w-[430px] mx-auto">
      <div className="flex items-center justify-around">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as ViewState)}
            className={`flex flex-col items-center gap-1 transition-all ${
              current === item.id ? 'text-primary scale-110' : 'text-slate-400'
            }`}
          >
            <item.icon size={20} fill={current === item.id ? 'currentColor' : 'none'} fillOpacity={0.2} />
            <span className="text-[10px] font-bold uppercase tracking-tight">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

// --- View Components ---

const HomeView: React.FC<{ 
  vehicles: Vehicle[]; 
  maintenance: MaintenanceLog[]; 
  fuel: FuelLog[];
  setView: (v: ViewState) => void;
  onSync: () => void;
  syncing: boolean;
}> = ({ vehicles, maintenance, fuel, setView, onSync, syncing }) => {
  const menuItems = [
    { id: 'INVENTORY', label: 'Inventario', icon: Car, color: 'bg-blue-500', description: 'Gestión de flota' },
    { id: 'DOCUMENTS', label: 'Documentos', icon: FileText, color: 'bg-purple-500', description: 'Pólizas y registros' },
    { id: 'MAINTENANCE', label: 'Taller', icon: Wrench, color: 'bg-amber-500', description: 'Mantenimiento' },
    { id: 'FUEL', label: 'Cargas', icon: Fuel, color: 'bg-emerald-500', description: 'Combustible' },
    { id: 'REPORTS', label: 'Reportes', icon: BarChart3, color: 'bg-indigo-500', description: 'Estadísticas' },
  ];

  return (
    <div className="px-4 py-6 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Accesos Directos</h2>
          <p className="text-[10px] text-slate-400 font-bold">Gestión centralizada en la nube.</p>
        </div>
        <button
          onClick={onSync}
          disabled={syncing}
          className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
            syncing ? 'bg-slate-100 text-slate-400' : 'bg-primary/10 text-primary hover:bg-primary hover:text-white shadow-lg shadow-primary/5'
          }`}
        >
          {syncing ? <RefreshCw size={14} className="animate-spin" /> : <Cloud size={14} />}
          {syncing ? 'Guardando...' : 'Sincronizar'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 pb-20">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as ViewState)}
            className="flex items-center gap-4 p-4 bg-white dark:bg-slate-800/50 rounded-3xl border border-slate-200 dark:border-slate-700/50 shadow-sm active:scale-[0.98] transition-all text-left group"
          >
            <div className={`size-14 ${item.color} rounded-2xl flex items-center justify-center text-white shadow-lg shadow-${item.color.split('-')[1]}-500/20 group-hover:scale-110 transition-transform`}>
              <item.icon size={28} />
            </div>
            <div className="flex-1">
              <h3 className="font-black text-lg tracking-tight">{item.label}</h3>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-tighter">{item.description}</p>
            </div>
            <ChevronRight size={20} className="text-slate-300" />
          </button>
        ))}
      </div>
    </div>
  );
};

const InventoryView: React.FC<{ 
  vehicles: Vehicle[]; 
  onAdd: (v: Vehicle) => void;
  onUpdate: (v: Vehicle) => void;
  onDelete: (id: string) => void;
}> = ({ vehicles, onAdd, onUpdate, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState({
    make: '', model: '', year: '2024', vin: '', licensePlate: '', type: 'Sedán', color: '', imageUrl: ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openAdd = () => {
    setEditingVehicle(null);
    setFormData({ make: '', model: '', year: '2024', vin: '', licensePlate: '', type: 'Sedán', color: '', imageUrl: '' });
    setIsModalOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditingVehicle(v);
    setFormData({
      make: v.make,
      model: v.model,
      year: v.year.toString(),
      vin: v.vin,
      licensePlate: v.licensePlate,
      type: v.type,
      color: v.color,
      imageUrl: v.imageUrl
    });
    setIsModalOpen(true);
  };

  const handlePhotoCapture = () => {
    fileInputRef.current?.click();
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, imageUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const vehicleData: Vehicle = {
      id: editingVehicle ? editingVehicle.id : Math.random().toString(36).substr(2, 9),
      make: formData.make,
      model: formData.model,
      year: parseInt(formData.year),
      vin: formData.vin,
      licensePlate: formData.licensePlate,
      type: formData.type as any,
      color: formData.color,
      imageUrl: formData.imageUrl || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=400&auto=format',
      status: editingVehicle?.status || 'En Operación'
    };

    if (editingVehicle) {
      onUpdate(vehicleData);
    } else {
      onAdd(vehicleData);
    }
    setIsModalOpen(false);
  };

  const confirmDelete = (id: string) => {
    if (confirm("¿Estás seguro de que deseas eliminar este vehículo y TODOS sus registros asociados (mantenimiento, combustible y documentos)?")) {
      onDelete(id);
    }
  };

  return (
    <div className="px-4 py-6 space-y-6 animate-in fade-in duration-300">
      <div className="space-y-4">
        {vehicles.map(v => (
          <div key={v.id} className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-3 group relative shadow-sm">
            <div className="flex items-center gap-4">
              <img src={v.imageUrl} className="size-20 rounded-xl object-cover shadow-sm" alt={v.model} />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <h4 className="text-base font-bold truncate">{v.make} {v.model}</h4>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(v)} className="p-1.5 text-slate-400 hover:text-primary"><Edit2 size={16} /></button>
                    <button onClick={() => confirmDelete(v.id)} className="p-1.5 text-slate-400 hover:text-red-500"><Trash2 size={16} /></button>
                  </div>
                </div>
                <p className="text-xs text-slate-500">{v.year} • {v.type}</p>
                <div className="mt-3 flex items-center gap-2 overflow-hidden">
                   <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <span className="text-[9px] font-black uppercase text-slate-400">Nº SERIE</span>
                      <span className="text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 truncate">{v.vin}</span>
                   </div>
                   <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <span className="text-[9px] font-black uppercase text-slate-400">PLACAS</span>
                      <span className="text-[10px] font-mono font-bold bg-primary/5 dark:bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded truncate">{v.licensePlate}</span>
                   </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button onClick={openAdd} className="fixed bottom-28 right-6 size-14 bg-primary text-white rounded-2xl shadow-xl shadow-primary/30 flex items-center justify-center transition-transform active:scale-95 z-40">
        <Plus size={32} />
      </button>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingVehicle ? "Editar Vehículo" : "Agregar Vehículo"}>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Upload Section */}
          <div className="space-y-2">
             <label className="text-[10px] font-black uppercase text-slate-400">Archivo / Fotografía del Vehículo</label>
             <div 
               onClick={handlePhotoCapture}
               className="relative aspect-video rounded-3xl overflow-hidden border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-all group"
             >
               {formData.imageUrl ? (
                 <>
                   {formData.imageUrl.startsWith('data:image') ? (
                     <img src={formData.imageUrl} className="w-full h-full object-cover" alt="Preview" />
                   ) : (
                     <div className="flex flex-col items-center gap-2 text-primary">
                        <FileText size={40} />
                        <span className="text-[10px] font-black uppercase">Archivo Cargado</span>
                     </div>
                   )}
                   <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Upload className="text-white" size={32} />
                   </div>
                 </>
               ) : (
                 <div className="flex flex-col items-center gap-2 text-slate-400">
                   <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-sm">
                      <Upload size={24} />
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-center px-4">Seleccionar Imagen o Documento</span>
                   <p className="text-[8px] opacity-60">JPG, PNG, PDF, WORD, EXCEL</p>
                 </div>
               )}
             </div>
             <input 
               type="file" 
               accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx" 
               ref={fileInputRef} 
               onChange={onFileChange} 
               className="hidden" 
             />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Marca</label>
              <input required value={formData.make} onChange={e => setFormData({...formData, make: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" placeholder="Toyota" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Modelo</label>
              <input required value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" placeholder="Hilux" />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Número de Serie (VIN)</label>
              <input required value={formData.vin} onChange={e => setFormData({...formData, vin: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-mono font-bold" placeholder="VIN123..." />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Placas</label>
              <input required value={formData.licensePlate} onChange={e => setFormData({...formData, licensePlate: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-mono font-bold" placeholder="ABC-123" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Año</label>
              <input type="number" value={formData.year} onChange={e => setFormData({...formData, year: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Tipo</label>
              <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold">
                {['Sedán', 'SUV', 'Pick-up', 'Hatchback', 'Van', 'Eléctrico'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/20">
            {editingVehicle ? "ACTUALIZAR DATOS" : "GUARDAR VEHÍCULO"}
          </button>
        </form>
      </Modal>
    </div>
  );
};

const MaintenanceView: React.FC<{ maintenance: MaintenanceLog[]; vehicles: Vehicle[]; onAdd: (m: MaintenanceLog) => void }> = ({ maintenance, vehicles, onAdd }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: '', task: '', cost: '', mileage: '', provider: '', priority: 'Media', date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (vehicles.length > 0 && !formData.vehicleId) {
      setFormData(prev => ({ ...prev, vehicleId: vehicles[0].id }));
    }
  }, [vehicles]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vehicleId) return;
    const newLog: MaintenanceLog = {
      id: Math.random().toString(36).substr(2, 9),
      vehicleId: formData.vehicleId,
      date: formData.date,
      task: formData.task,
      cost: parseFloat(formData.cost),
      mileage: parseInt(formData.mileage),
      provider: formData.provider,
      priority: formData.priority as any
    };
    onAdd(newLog);
    setIsModalOpen(false);
    setFormData({ vehicleId: vehicles[0]?.id || '', task: '', cost: '', mileage: '', provider: '', priority: 'Media', date: new Date().toISOString().split('T')[0] });
  };

  return (
    <div className="px-4 py-6 space-y-6 animate-in fade-in duration-300">
      <div className="space-y-4">
        {maintenance.length === 0 && (
          <div className="text-center py-12 opacity-30 italic text-sm">No hay registros de mantenimiento</div>
        )}
        {maintenance.map(m => {
          const vehicle = vehicles.find(v => v.id === m.vehicleId);
          return (
            <div key={m.id} className="bg-white dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center shadow-sm">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <Wrench size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold">{m.task}</p>
                  <p className="text-[10px] text-primary font-black uppercase">
                    {vehicle ? `${vehicle.make} ${vehicle.model} (${vehicle.licensePlate})` : 'Vehículo no encontrado'}
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase">{m.date} • {m.provider}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-black text-primary">${m.cost.toLocaleString('es-MX')}</p>
                <p className="text-[10px] text-slate-500">{m.mileage.toLocaleString()} KM</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pb-32">
        <button 
          onClick={() => {
            if (vehicles.length === 0) {
              alert("Primero debes agregar un vehículo en el Inventario para registrar un mantenimiento.");
              return;
            }
            setIsModalOpen(true);
          }} 
          className="w-full py-4 bg-slate-100 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl flex flex-col items-center gap-2 text-slate-500 hover:text-primary transition-all"
        >
          <Plus size={24} />
          <span className="text-sm font-bold uppercase tracking-widest">Nuevo Registro Taller</span>
        </button>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Registro de Mantenimiento">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-slate-400">Vehículo</label>
            <select value={formData.vehicleId} onChange={e => setFormData({...formData, vehicleId: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold">
              {vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model} ({v.licensePlate})</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase text-slate-400">Tarea / Servicio</label>
            <input required value={formData.task} onChange={e => setFormData({...formData, task: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" placeholder="Ej: Cambio de Aceite" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Costo ($ MXN)</label>
              <input required type="number" value={formData.cost} onChange={e => setFormData({...formData, cost: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Kilometraje</label>
              <input required type="number" value={formData.mileage} onChange={e => setFormData({...formData, mileage: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" placeholder="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Fecha</label>
              <input required type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Proveedor / Taller</label>
              <input required value={formData.provider} onChange={e => setFormData({...formData, provider: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 rounded-xl px-4 border-none text-sm font-bold" placeholder="Nombre del taller" />
            </div>
          </div>
          <button type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-lg">GUARDAR</button>
        </form>
      </Modal>
    </div>
  );
};

const FuelView: React.FC<{ fuel: FuelLog[]; vehicles: Vehicle[]; onAdd: (f: FuelLog) => void }> = ({ fuel, vehicles, onAdd }) => {
  const [formData, setFormData] = useState({
    vehicleId: vehicles[0]?.id || '', liters: '', totalCost: '', odometer: '', station: '', date: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newFuel: FuelLog = {
      id: Math.random().toString(36).substr(2, 9),
      vehicleId: formData.vehicleId,
      date: formData.date,
      liters: parseFloat(formData.liters),
      totalCost: parseFloat(formData.totalCost),
      odometer: parseInt(formData.odometer),
      station: formData.station
    };
    onAdd(newFuel);
    setFormData({ vehicleId: vehicles[0]?.id || '', liters: '', totalCost: '', odometer: '', station: '', date: new Date().toISOString().split('T')[0] });
  };

  return (
    <div className="px-4 py-6 space-y-8 animate-in fade-in duration-300">
      <section className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-6 shadow-sm">
        <h3 className="text-sm font-black uppercase text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-4 tracking-widest">Registrar Carga</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Vehículo</label>
              <select value={formData.vehicleId} onChange={e => setFormData({...formData, vehicleId: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-sm font-bold">
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Kilometraje</label>
              <input required value={formData.odometer} onChange={e => setFormData({...formData, odometer: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-sm font-bold" type="number" placeholder="45000" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Litros</label>
              <input required value={formData.liters} onChange={e => setFormData({...formData, liters: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-sm font-bold" type="number" step="0.01" placeholder="0.00" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Costo ($ MXN)</label>
              <input required value={formData.totalCost} onChange={e => setFormData({...formData, totalCost: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-sm font-bold" type="number" step="0.01" placeholder="0.00" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Fecha</label>
              <input required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-sm font-bold" type="date" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-400">Estación</label>
              <input required value={formData.station} onChange={e => setFormData({...formData, station: e.target.value})} className="w-full h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl px-4 text-sm font-bold" type="text" placeholder="Ej: Pemex" />
            </div>
          </div>
          <button type="submit" className="w-full py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/30 flex items-center justify-center gap-2">
            <Save size={20} /> GUARDAR
          </button>
        </form>
      </section>

      <section className="space-y-4 pb-32">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Historial Reciente</h3>
        {fuel.length === 0 && (
          <div className="text-center py-10 opacity-30 italic text-sm">No hay registros de combustible</div>
        )}
        {[...fuel].sort((a, b) => b.odometer - a.odometer).map((f, idx, sortedArr) => {
          const vehicle = vehicles.find(v => v.id === f.vehicleId);
          
          // Encontrar la carga anterior del mismo vehículo para calcular rendimiento
          const vehicleLogs = sortedArr.filter(log => log.vehicleId === f.vehicleId);
          const currentIdxInVehicleLogs = vehicleLogs.findIndex(log => log.id === f.id);
          const prevLog = vehicleLogs[currentIdxInVehicleLogs + 1];
          
          const efficiency = prevLog ? (f.odometer - prevLog.odometer) / f.liters : null;

          return (
            <div key={f.id} className="bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-between shadow-sm">
               <div className="flex items-center gap-4">
                  <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Fuel size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-black">${f.totalCost.toLocaleString('es-MX')} MXN</p>
                      {efficiency && (
                        <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-500 text-[9px] font-black rounded-full border border-emerald-500/20">
                          {efficiency.toFixed(2)} KM/L
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-primary font-black uppercase">
                      {vehicle ? `${vehicle.make} ${vehicle.model} (${vehicle.licensePlate})` : 'Vehículo no encontrado'}
                    </p>
                    <p className="text-[10px] text-slate-500 uppercase">{f.date} • {f.station} • {f.odometer.toLocaleString()} KM</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase">{f.liters} L</p>
                  {prevLog && (
                    <p className="text-[9px] text-slate-500 font-medium">+{f.odometer - prevLog.odometer} KM recorridos</p>
                  )}
                </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};

const ReportsView: React.FC<{ vehicles: Vehicle[]; maintenance: MaintenanceLog[]; fuel: FuelLog[] }> = ({ vehicles, maintenance, fuel }) => {
  const [reportType, setReportType] = useState<'INVENTORY' | 'MAINTENANCE' | 'FUEL'>('INVENTORY');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('GLOBAL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const filteredData = useMemo(() => {
    let baseData: any[] = [];
    if (reportType === 'MAINTENANCE') {
      baseData = maintenance.filter(m => {
        const vehicleMatch = selectedVehicleId === 'GLOBAL' || m.vehicleId === selectedVehicleId;
        const dateMatch = (!startDate || m.date >= startDate) && (!endDate || m.date <= endDate);
        return vehicleMatch && dateMatch;
      });
    } else if (reportType === 'FUEL') {
      baseData = fuel.filter(f => {
        const vehicleMatch = selectedVehicleId === 'GLOBAL' || f.vehicleId === selectedVehicleId;
        const dateMatch = (!startDate || f.date >= startDate) && (!endDate || f.date <= endDate);
        return vehicleMatch && dateMatch;
      });
    } else {
      baseData = vehicles;
    }
    return baseData;
  }, [reportType, selectedVehicleId, startDate, endDate, vehicles, maintenance, fuel]);

  const stats = useMemo(() => {
    if (reportType === 'MAINTENANCE') {
      const total = filteredData.reduce((acc, curr) => acc + curr.cost, 0);
      return { label: 'Gasto Mantenimiento', value: `$${total.toLocaleString('es-MX')} MXN`, count: `${filteredData.length} Servicios` };
    } else if (reportType === 'FUEL') {
      const totalCost = filteredData.reduce((acc, curr) => acc + curr.totalCost, 0);
      const totalLiters = filteredData.reduce((acc, curr) => acc + curr.liters, 0);
      return { label: 'Gasto Combustible', value: `$${totalCost.toLocaleString('es-MX')} MXN`, count: `${totalLiters.toFixed(2)} Litros` };
    }
    return { label: 'Vehículos en Inventario', value: vehicles.length.toString(), count: 'Activos' };
  }, [reportType, filteredData, vehicles]);

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(filteredData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reporte");
    XLSX.writeFile(wb, `Reporte_${reportType}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="px-4 py-6 space-y-6 animate-in fade-in duration-300">
      <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
        {(['INVENTORY', 'MAINTENANCE', 'FUEL'] as const).map(t => (
          <button 
            key={t}
            onClick={() => setReportType(t)}
            className={`flex-1 py-2 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${reportType === t ? 'bg-white dark:bg-slate-700 text-primary shadow-sm' : 'text-slate-400'}`}
          >
            {t === 'INVENTORY' ? 'Inventario' : t === 'MAINTENANCE' ? 'Taller' : 'Carga'}
          </button>
        ))}
      </div>

      <section className="bg-white dark:bg-slate-900/50 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Filter size={16} className="text-primary" />
          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Filtros de Reporte</h3>
        </div>
        
        <div className="space-y-1">
          <label className="text-[9px] font-black uppercase text-slate-500 ml-1">Vehículo</label>
          <select 
            value={selectedVehicleId} 
            onChange={e => setSelectedVehicleId(e.target.value)}
            className="w-full h-11 bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 text-xs font-bold"
          >
            <option value="GLOBAL">Todos los Vehículos (Global)</option>
            {vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model} - {v.licensePlate}</option>)}
          </select>
        </div>

        {reportType !== 'INVENTORY' && (
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="space-y-1">
              <label className="text-[9px] font-black uppercase text-slate-500 ml-1">Desde</label>
              <input 
                type="date" 
                value={startDate} 
                onChange={e => setStartDate(e.target.value)}
                className="w-full h-11 bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 text-xs font-bold"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[9px] font-black uppercase text-slate-500 ml-1">Hasta</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={e => setEndDate(e.target.value)}
                className="w-full h-11 bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 text-xs font-bold"
              />
            </div>
          </div>
        )}
      </section>

      <div className="bg-primary p-6 rounded-3xl shadow-xl shadow-primary/20 text-white relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">{stats.label}</p>
          <h4 className="text-3xl font-black mb-1">{stats.value}</h4>
          <p className="text-xs font-bold opacity-60 uppercase tracking-tighter">{stats.count}</p>
        </div>
        <div className="absolute -right-4 -bottom-4 opacity-10">
          <BarChart3 size={120} />
        </div>
      </div>

      <button 
        onClick={exportToExcel}
        className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-black shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-3 transition-transform active:scale-[0.98]"
      >
        <FileSpreadsheet size={20} /> EXPORTAR A EXCEL (.XLSX)
      </button>

      <section className="space-y-4 pb-32">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Vista Previa de Datos</h3>
        <div className="space-y-2">
          {filteredData.length === 0 ? (
            <div className="text-center py-10 opacity-30 italic text-sm">No hay datos para los filtros seleccionados</div>
          ) : (
            filteredData.map((item, idx) => (
              <div key={idx} className="bg-white dark:bg-slate-900/50 p-3 border border-slate-200 dark:border-slate-800 rounded-xl flex justify-between items-center shadow-sm">
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">
                    {reportType === 'INVENTORY' ? `${item.make} ${item.model}` : item.task || item.station}
                  </p>
                  <p className="text-[9px] text-slate-500 uppercase">{item.date || item.licensePlate}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-primary">
                    {reportType === 'INVENTORY' ? item.year : `$${(item.cost || item.totalCost).toLocaleString('es-MX')}`}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

const DocumentsView: React.FC<{ 
  vehicles: Vehicle[]; 
  documents: VehicleDocument[]; 
  onAddDoc: (d: VehicleDocument) => void 
}> = ({ vehicles, documents, onAddDoc }) => {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(vehicles[0]?.id || '');
  const [activeCategory, setActiveCategory] = useState<DocumentCategory | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories: DocumentCategory[] = [
    'Factura',
    'Tarjeta de Circulación',
    'Derecho Vehicular',
    'Verificación',
    'Póliza de Seguro'
  ];

  const getDocForCategory = (cat: DocumentCategory) => {
    return documents.find(d => d.vehicleId === selectedVehicleId && d.category === cat);
  };

  const handleCapture = (cat: DocumentCategory) => {
    setActiveCategory(cat);
    fileInputRef.current?.click();
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && activeCategory) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newDoc: VehicleDocument = {
          id: Math.random().toString(36).substr(2, 9),
          vehicleId: selectedVehicleId,
          category: activeCategory,
          imageUrl: reader.result as string,
          uploadDate: new Date().toLocaleDateString('es-MX')
        };
        onAddDoc(newDoc);
        setActiveCategory(null);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="px-4 py-6 space-y-6 animate-in fade-in duration-300">
      <section className="bg-white dark:bg-slate-900/50 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="space-y-1">
          <label className="text-[9px] font-black uppercase text-slate-500 ml-1">Seleccionar Vehículo</label>
          <select 
            value={selectedVehicleId} 
            onChange={e => setSelectedVehicleId(e.target.value)}
            className="w-full h-11 bg-slate-50 dark:bg-slate-800 border-none rounded-xl px-4 text-xs font-bold"
          >
            {vehicles.map(v => <option key={v.id} value={v.id}>{v.make} {v.model} - {v.licensePlate}</option>)}
          </select>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 pb-32">
        {categories.map(cat => {
          const doc = getDocForCategory(cat);
          return (
            <div key={cat} className="bg-white dark:bg-slate-900/50 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col gap-4 group shadow-sm">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className={`size-10 rounded-2xl flex items-center justify-center ${doc ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                    {doc ? <CheckCircle2 size={20} /> : <ImageIcon size={20} />}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold">{cat}</h4>
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-tighter">
                      {doc ? `Cargado el ${doc.uploadDate}` : 'Sin registro'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => handleCapture(cat)}
                  className="p-3 bg-primary/10 text-primary rounded-2xl hover:bg-primary hover:text-white transition-all shadow-lg shadow-primary/5"
                >
                  <Upload size={20} />
                </button>
              </div>

              {doc && (
                <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-center">
                  {doc.imageUrl.startsWith('data:image') ? (
                    <img src={doc.imageUrl} className="w-full h-full object-cover" alt={cat} />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-primary">
                      <FileText size={48} />
                      <span className="text-[10px] font-black uppercase tracking-widest">Documento Digital</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                    <p className="text-[10px] text-white font-black uppercase tracking-widest flex items-center gap-2">
                      <FileText size={12} /> Vista Previa
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <input 
        type="file" 
        accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx" 
        ref={fileInputRef} 
        onChange={onFileChange} 
        className="hidden" 
      />
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [view, setView] = useState<ViewState>('HOME');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setAuthLoading(false);
        // Reset state on logout
        setVehicles(INITIAL_VEHICLES);
        setMaintenance(MOCK_MAINTENANCE);
        setFuel(MOCK_FUEL);
        setDocuments([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    const saved = localStorage.getItem('autocontrol_vehicles');
    return saved ? JSON.parse(saved) : INITIAL_VEHICLES;
  });
  
  const [maintenance, setMaintenance] = useState<MaintenanceLog[]>(() => {
    const saved = localStorage.getItem('autocontrol_maintenance');
    return saved ? JSON.parse(saved) : MOCK_MAINTENANCE;
  });
  
  const [fuel, setFuel] = useState<FuelLog[]>(() => {
    const saved = localStorage.getItem('autocontrol_fuel');
    return saved ? JSON.parse(saved) : MOCK_FUEL;
  });
  
  const [documents, setDocuments] = useState<VehicleDocument[]>(() => {
    const saved = localStorage.getItem('autocontrol_documents');
    return saved ? JSON.parse(saved) : [];
  });

  // Fetch from Cloud on login
  useEffect(() => {
    if (user) {
      const fetchData = async () => {
        setAuthLoading(true);
        try {
          // Fetch Vehicles
          const vQuery = query(collection(db, 'vehicles'), where('uid', '==', user.uid));
          const vSnap = await getDocs(vQuery);
          const vData = vSnap.docs.map(doc => doc.data() as Vehicle);
          setVehicles(vData);

          // Fetch Maintenance
          const mQuery = query(collection(db, 'maintenance'), where('uid', '==', user.uid));
          const mSnap = await getDocs(mQuery);
          const mData = mSnap.docs.map(doc => doc.data() as MaintenanceLog);
          setMaintenance(mData);

          // Fetch Fuel
          const fQuery = query(collection(db, 'fuel'), where('uid', '==', user.uid));
          const fSnap = await getDocs(fQuery);
          const fData = fSnap.docs.map(doc => doc.data() as FuelLog);
          setFuel(fData);

          // Fetch Documents
          const dQuery = query(collection(db, 'documents'), where('uid', '==', user.uid));
          const dSnap = await getDocs(dQuery);
          const dData = dSnap.docs.map(doc => doc.data() as VehicleDocument);
          setDocuments(dData);

        } catch (error) {
          console.error("Error fetching data from cloud:", error);
          handleFirestoreError(error, OperationType.GET, 'all_user_data');
        } finally {
          setAuthLoading(false);
        }
      };
      fetchData();
    }
  }, [user]);

  const handleSyncToCloud = async () => {
    if (!user) return;
    setIsSyncing(true);
    try {
      const batch = writeBatch(db);
      
      // Sync Vehicles
      vehicles.forEach(v => {
        const vRef = doc(db, 'vehicles', v.id);
        batch.set(vRef, { ...v, uid: user.uid }, { merge: true });
      });

      // Sync Maintenance
      maintenance.forEach(m => {
        const mRef = doc(db, 'maintenance', m.id);
        batch.set(mRef, { ...m, uid: user.uid }, { merge: true });
      });

      // Sync Fuel
      fuel.forEach(f => {
        const fRef = doc(db, 'fuel', f.id);
        batch.set(fRef, { ...f, uid: user.uid }, { merge: true });
      });

      // Sync Documents
      documents.forEach(d => {
        const dRef = doc(db, 'documents', d.id);
        batch.set(dRef, { ...d, uid: user.uid }, { merge: true });
      });

      await batch.commit();
      alert("Éxito: Sincronización completa. Todos los cambios están respaldados en la nube.");
    } catch (error) {
      console.error("Error syncing to cloud:", error);
      alert("Error al sincronizar. Por favor, intenta de nuevo.");
      handleFirestoreError(error, OperationType.WRITE, 'sync_all_data');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  // Persistencia en LocalStorage
  useEffect(() => {
    localStorage.setItem('autocontrol_vehicles', JSON.stringify(vehicles));
  }, [vehicles]);

  useEffect(() => {
    localStorage.setItem('autocontrol_maintenance', JSON.stringify(maintenance));
  }, [maintenance]);

  useEffect(() => {
    localStorage.setItem('autocontrol_fuel', JSON.stringify(fuel));
  }, [fuel]);

  useEffect(() => {
    localStorage.setItem('autocontrol_documents', JSON.stringify(documents));
  }, [documents]);

  const handleAddVehicle = async (v: Vehicle) => {
    setVehicles([v, ...vehicles]);
    if (user) {
      try {
        await setDoc(doc(db, 'vehicles', v.id), { ...v, uid: user.uid });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `vehicles/${v.id}`);
      }
    }
  };

  const handleUpdateVehicle = async (v: Vehicle) => {
    setVehicles(vehicles.map(curr => curr.id === v.id ? v : curr));
    if (user) {
      try {
        await setDoc(doc(db, 'vehicles', v.id), { ...v, uid: user.uid }, { merge: true });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `vehicles/${v.id}`);
      }
    }
  };
  
  const handleDeleteVehicle = async (id: string) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
    setMaintenance(prev => prev.filter(m => m.vehicleId !== id));
    setFuel(prev => prev.filter(f => f.vehicleId !== id));
    setDocuments(prev => prev.filter(d => d.vehicleId !== id));

    if (user) {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'vehicles', id));

        // Delete maintenance items for this vehicle in the cloud
        const mQuery = query(collection(db, 'maintenance'), where('vehicleId', '==', id), where('uid', '==', user.uid));
        const mSnap = await getDocs(mQuery);
        mSnap.docs.forEach(docSnap => batch.delete(docSnap.ref));

        // Delete fuel items for this vehicle in the cloud
        const fQuery = query(collection(db, 'fuel'), where('vehicleId', '==', id), where('uid', '==', user.uid));
        const fSnap = await getDocs(fQuery);
        fSnap.docs.forEach(docSnap => batch.delete(docSnap.ref));

        // Delete documents for this vehicle in the cloud
        const dQuery = query(collection(db, 'documents'), where('vehicleId', '==', id), where('uid', '==', user.uid));
        const dSnap = await getDocs(dQuery);
        dSnap.docs.forEach(docSnap => batch.delete(docSnap.ref));

        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `vehicles/${id}`);
      }
    }
  };
  
  const handleAddMaintenance = async (m: MaintenanceLog) => {
    setMaintenance([m, ...maintenance]);
    if (user) {
      try {
        await setDoc(doc(db, 'maintenance', m.id), { ...m, uid: user.uid });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `maintenance/${m.id}`);
      }
    }
  };

  const handleAddFuel = async (f: FuelLog) => {
    setFuel([f, ...fuel]);
    if (user) {
      try {
        await setDoc(doc(db, 'fuel', f.id), { ...f, uid: user.uid });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `fuel/${f.id}`);
      }
    }
  };

  const handleAddDoc = async (d: VehicleDocument) => {
    setDocuments(prev => {
      const filtered = prev.filter(curr => !(curr.vehicleId === d.vehicleId && curr.category === d.category));
      return [d, ...filtered];
    });

    if (user) {
      try {
        // Clear previous matching document in cloud to keep category unique per vehicle
        const dQuery = query(
          collection(db, 'documents'),
          where('vehicleId', '==', d.vehicleId),
          where('category', '==', d.category),
          where('uid', '==', user.uid)
        );
        const dSnap = await getDocs(dQuery);
        const batch = writeBatch(db);
        dSnap.docs.forEach(docSnap => batch.delete(docSnap.ref));

        const dRef = doc(db, 'documents', d.id);
        batch.set(dRef, { ...d, uid: user.uid });
        await batch.commit();
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `documents/${d.id}`);
      }
    }
  };

  const getTitle = () => {
    switch(view) {
      case 'HOME': return 'Inicio';
      case 'INVENTORY': return 'Inventario';
      case 'DOCUMENTS': return 'Documentos';
      case 'MAINTENANCE': return 'Taller';
      case 'FUEL': return 'Cargas';
      case 'REPORTS': return 'Reportes';
      default: return 'Autocontrol';
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="size-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-black text-slate-500 uppercase tracking-widest">Cargando Autocontrol...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen pb-32 max-w-[430px] mx-auto bg-background-light dark:bg-background-dark relative shadow-2xl border-x border-slate-200 dark:border-slate-800">
      <Header 
        title={getTitle()} 
        actions={
          <div className="flex gap-2">
            <button className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 size-2 bg-red-500 rounded-full border-2 border-background-light dark:border-background-dark"></span>
            </button>
            <button 
              onClick={handleLogout}
              className="p-2 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"
              title="Cerrar Sesión"
            >
              <LogOut size={20} />
            </button>
          </div>
        }
      />

      <main>
        {view === 'HOME' && (
          <HomeView 
            vehicles={vehicles} 
            maintenance={maintenance} 
            fuel={fuel} 
            setView={setView} 
            onSync={handleSyncToCloud}
            syncing={isSyncing}
          />
        )}
        {view === 'INVENTORY' && <InventoryView vehicles={vehicles} onAdd={handleAddVehicle} onUpdate={handleUpdateVehicle} onDelete={handleDeleteVehicle} />}
        {view === 'DOCUMENTS' && <DocumentsView vehicles={vehicles} documents={documents} onAddDoc={handleAddDoc} />}
        {view === 'MAINTENANCE' && <MaintenanceView vehicles={vehicles} maintenance={maintenance} onAdd={handleAddMaintenance} />}
        {view === 'FUEL' && <FuelView vehicles={vehicles} fuel={fuel} onAdd={handleAddFuel} />}
        {view === 'REPORTS' && <ReportsView vehicles={vehicles} maintenance={maintenance} fuel={fuel} />}
      </main>

      <BottomNav current={view} setView={setView} />
      
      {/* iOS style indicator */}
      <div className="fixed bottom-1 left-1/2 -translate-x-1/2 w-32 h-1 bg-slate-300 dark:bg-slate-700 rounded-full z-[60] opacity-50"></div>
    </div>
  );
}
