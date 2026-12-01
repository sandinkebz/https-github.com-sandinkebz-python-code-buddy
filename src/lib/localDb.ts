import Dexie, { type Table } from 'dexie';

export interface LocalPrescription {
  id: string;
  patientName: string;
  doctorName: string;
  clinicName?: string;
  medications: string[];
  status: 'issued' | 'dispensed' | 'cancelled';
  date: string;
  amount: number;
  dispensedAt?: string;
  dosageInstructions?: string;
  consultationNotes?: string;
  category?: string;
}

export interface LocalMerchantStore {
  id: string;
  merchant_id: string;
  store_name: string;
  owner_name?: string;
  category?: string;
  address?: string;
  phone?: string;
  email?: string;
  services?: string[];
  status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface LocalAppointment {
  id: string;
  patientName: string;
  doctorName: string;
  clinicName?: string;
  date: string;
  time: string;
  specialty?: string;
  status: 'pending' | 'success' | 'cancelled';
  createdAt?: string;
}

export interface LocalTodo {
  id: string;
  text: string;
  completed: boolean;
  createdAt?: string;
}

export interface LocalLoyaltyPoints {
  email: string;
  points: number;
  vouchers: any[];
  tier: string;
  updatedAt: string;
}

class AzaniaLocalDatabase extends Dexie {
  prescriptions!: Table<LocalPrescription, string>;
  merchant_stores!: Table<LocalMerchantStore, string>;
  appointments!: Table<LocalAppointment, string>;
  todos!: Table<LocalTodo, string>;
  loyalty_points!: Table<LocalLoyaltyPoints, string>;

  constructor() {
    super('AzaniaLocalDatabase');
    this.version(1).stores({
      prescriptions: 'id, patientName, doctorName, status, &date',
      merchant_stores: 'id, merchant_id, store_name, category',
      appointments: 'id, patientName, doctorName, date, status',
      todos: 'id, text, completed'
    });
    this.version(2).stores({
      loyalty_points: '&email, points, tier'
    });
  }
}

export const localDb = new AzaniaLocalDatabase();

/**
 * Sync logic: Populates IndexedDB from existing localStorage backups for a smooth upgrade path.
 */
export async function initializeLocalDbSync() {
  try {
    // 1. Sync prescriptions
    const cachedScripts = localStorage.getItem('azania_e_prescriptions');
    if (cachedScripts) {
      const list: LocalPrescription[] = JSON.parse(cachedScripts);
      const count = await localDb.prescriptions.count();
      if (count === 0 && list.length > 0) {
        await localDb.prescriptions.bulkPut(list);
        console.log(`[localDb] Successfully migrated ${list.length} prescriptions to Dexie`);
      }
    }

    // 2. Sync appointments
    const pendingApps = localStorage.getItem('azania_pending_appointments');
    const successApps = localStorage.getItem('azania_successful_appointments');
    const appsCount = await localDb.appointments.count();
    if (appsCount === 0) {
      const allApps: LocalAppointment[] = [];
      if (pendingApps) {
        const list = JSON.parse(pendingApps);
        list.forEach((a: any) => {
          allApps.push({
            id: a.id || `app-${Math.random().toString(36).substr(2, 9)}`,
            patientName: a.patientName || 'Thabo Mbeki',
            doctorName: a.doctorName || 'Dr. Sarah Khumalo',
            clinicName: a.clinicName,
            date: a.date,
            time: a.time,
            specialty: a.specialty || 'General Practitioner',
            status: 'pending',
            createdAt: a.createdAt || new Date().toISOString()
          });
        });
      }
      if (successApps) {
        const list = JSON.parse(successApps);
        list.forEach((a: any) => {
          allApps.push({
            id: a.id || `app-${Math.random().toString(36).substr(2, 9)}`,
            patientName: a.patientName || 'Thabo Mbeki',
            doctorName: a.doctorName || 'Dr. Sarah Khumalo',
            clinicName: a.clinicName,
            date: a.date,
            time: a.time,
            specialty: a.specialty || 'General Practitioner',
            status: 'success',
            createdAt: a.createdAt || new Date().toISOString()
          });
        });
      }
      if (allApps.length > 0) {
        await localDb.appointments.bulkPut(allApps);
        console.log(`[localDb] Successfully migrated ${allApps.length} appointments to Dexie`);
      }
    }

    // 3. Sync todos
    const cachedTodos = localStorage.getItem('azania_citizen_todos');
    if (cachedTodos) {
      const list = JSON.parse(cachedTodos);
      const count = await localDb.todos.count();
      if (count === 0 && list.length > 0) {
        await localDb.todos.bulkPut(list);
        console.log(`[localDb] Successfully migrated ${list.length} todos to Dexie`);
      }
    }
  } catch (error) {
    console.error('[localDb] Sync Migration Error:', error);
  }
}
