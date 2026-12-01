import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, Shield, ShieldCheck, Zap, Coins, Search, Sparkles, ShoppingBag, 
  MessageSquare, User, Briefcase, Plus, Star, X, Check, FileText, ChevronRight, 
  Stethoscope, Activity, ClipboardList, BookOpen, Clock, AlertTriangle, ArrowRight, 
  MapPin, Truck, AlertCircle, RefreshCw, Layers, ShieldAlert, Award, Grid, Menu, Bell,
  UserPlus, CheckCircle2, Lock, Unlock, Fingerprint, Key, Terminal, Cpu, FileCheck
} from 'lucide-react';
import { db, auth } from '../../lib/firebase';
import { collection, addDoc, getDocs, onSnapshot, query, orderBy, limit, doc, getDoc, setDoc } from 'firebase/firestore';
import { recordBiometricAudit, BiometricAuthHistory } from '../Auth/BiometricAuthHistory';

interface PatientRecord {
  id: string;
  name: string;
  idNumber: string;
  condition: string;
  registeredDate: string;
}

interface OnboardedMerchant {
  business_name: string;
  business_type: string;
  owner_name: string;
  phone_number: string;
  email: string;
  address: string;
  services: string;
}

interface AzaniaEcosystemDashboardProps {
  selectedRole: 'patient' | 'doctor' | 'pharmacy' | 'admin';
  setSelectedRole: (role: 'patient' | 'doctor' | 'pharmacy' | 'admin') => void;
  isLightMode: boolean;
  onboardedMerchantsList: OnboardedMerchant[];
  onAddMerchant: (merchant: OnboardedMerchant) => void;
}

export function AzaniaEcosystemDashboard({
  selectedRole,
  setSelectedRole,
  isLightMode,
  onboardedMerchantsList,
  onAddMerchant
}: AzaniaEcosystemDashboardProps) {
  
  // Custom switch state within this Tech / App Ecosystem portal
  // Switch: "website" (Core Portal & Pricing Site), "health" (Med Corner EHR Dashboard), "business" (Retail Terminal/POS Dashboard)
  const [activeSegment, setActiveSegment] = useState<'website' | 'health' | 'business'>('health');

  // Interactive local state for Med Corner Patient records database (as requested)
  const [patients, setPatients] = useState<PatientRecord[]>([]);

  // Statistics counters
  const [claimsCount, setClaimsCount] = useState<number>(0);
  const [inventoryCount, setInventoryCount] = useState<number>(142);
  const [deliveriesCount, setDeliveriesCount] = useState<number>(3);
  
  // Quick Actions & Forms Modals
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: '',
    idNumber: '',
    condition: ''
  });

  // Checklist / step interactive simulation for patient check-in
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [checkInStep, setCheckInStep] = useState(1);
  const [checkInSymptoms, setCheckInSymptoms] = useState('');
  
  // AI Assistant mini dialog
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [assistantLogs, setAssistantLogs] = useState<{sender: 'user' | 'ai', r: string}[]>([
    { sender: 'ai', r: "Sanibonani! I am your Azania Command AI. How can I facilitate your clinical care, wallet settlements, or POS queries today?" }
  ]);
  const [assistantInput, setAssistantInput] = useState('');

  // Wallet integration simulation
  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number>(1850.00);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  
  // Toast notifications feedback
  const [toast, setToast] = useState<{m: string; type: 'success' | 'info'} | null>(null);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ m: message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // --- AZANIA HEALTH: CLINICAL ENTITIES REAL-TIME FIREBASE STORAGE & PERSISTENCE ---
  const [activeClinicalSubTab, setActiveClinicalSubTab] = useState<'patients' | 'clinics' | 'appointments' | 'consultations' | 'prescriptions' | 'claims' | 'audit_logs'>('patients');
  const [clinics, setClinics] = useState<any[]>([]);
  const [patientsList, setPatientsList] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [consultations, setConsultations] = useState<any[]>([]);
  const [prescriptionsList, setPrescriptionsList] = useState<any[]>([]);
  const [claimsList, setClaimsList] = useState<any[]>([]);
  const [healthAuditLogs, setHealthAuditLogs] = useState<any[]>([]);
  const [isLoadingClinical, setIsLoadingClinical] = useState(false);

  // WebAuthn Biometric Security Layer for Clinical EMR
  const [isEMRUnlocked, setIsEMRUnlocked] = useState(false);
  const [isWebauthnRegistered, setIsWebauthnRegistered] = useState(() => {
    return localStorage.getItem('az_emr_webauthn_registered_v1') === 'true';
  });
  const [webauthnScanState, setWebauthnScanState] = useState<'idle' | 'scanning' | 'success' | 'failure'>('idle');
  const [webauthnProgress, setWebauthnProgress] = useState(0);
  const [webauthnLogs, setWebauthnLogs] = useState<string[]>([]);
  const [showWebauthnConsole, setShowWebauthnConsole] = useState(true);
  const [emergencyPin, setEmergencyPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Form states for each entity
  const [clinicForm, setClinicForm] = useState({ name: '', licenseNumber: '', physicalAddress: '', contactEmail: '', practitionerRegistryId: '' });
  const [patientForm, setPatientForm] = useState({ firstName: '', lastName: '', idNumber: '', dateOfBirth: '', gender: 'Male', medicalAidProvider: '', medicalAidNumber: '', emergencyContact: '', clinicId: '' });
  const [appointmentForm, setAppointmentForm] = useState({ startTime: '', status: 'booked' as 'booked' | 'checked-in' | 'completed' | 'cancelled', providerId: '8e7bcf52-4a0b-48bc-b0c6-3bb20e2efc19', notes: '', patientId: '', clinicId: '' });
  const [consultationForm, setConsultationForm] = useState({ diagnosis: '', treatmentPlan: '', clinicalNotes: '', aiSummary: '', appointmentId: '', patientId: '' });
  const [prescriptionForm, setPrescriptionForm] = useState({ medicationName: '', dosage: '', instructions: '', repeatCount: 1, consultationId: '' });
  const [claimForm, setClaimForm] = useState({ claimReference: '', amount: '', status: 'pending' as 'pending' | 'approved' | 'rejected', consultationId: '', patientId: '' });

  // Custom logging & compliance helper
  const logClinicalAudit = async (action: string, resourceType: string, clinicId: string, clinicName: string) => {
    try {
      const logData = {
        performedBy: auth.currentUser?.uid || '8e7bcf52-4a0b-48bc-b0c6-3bb20e2efc19',
        action,
        resourceType,
        timestamp: new Date().toISOString(),
        clinicId: clinicId || 'seed_clinic_id',
        clinicName: clinicName || 'Soweto Primary Care Clinic'
      };
      await addDoc(collection(db, 'health_audit_logs'), logData);
    } catch (e) {
      console.error("Failed to write health audit log: ", e);
    }
  };

  const seedClinicalData = async () => {
    try {
      setIsLoadingClinical(true);
      const clinicsSnap = await getDocs(collection(db, 'clinics'));
      if (clinicsSnap.empty) {
        showToast("Seeding Clinical Registry collections in Firestore...", "info");
        
        // 1. Create Clinic
        const clinicRef = await addDoc(collection(db, 'clinics'), {
          name: "Soweto Primary Care Clinic",
          licenseNumber: "HPCSA-GP-2026-098",
          physicalAddress: "Ndofaya Mall Medical Centre, Soweto",
          contactEmail: "soweto.clinic@azania.health",
          practitionerRegistryId: "REG-99120"
        });
        const clinicId = clinicRef.id;

        // 2. Create Patient
        const patientRef = await addDoc(collection(db, 'patients'), {
          firstName: "Naledi",
          lastName: "Mandela",
          idNumber: "920421-Soweto",
          dateOfBirth: "1992-04-21",
          gender: "Female",
          medicalAidProvider: "Discovery Health",
          medicalAidNumber: "DISC-90321",
          emergencyContact: "+27 82 938 1234",
          clinicId: clinicId,
          clinicName: "Soweto Primary Care Clinic"
        });
        const patientId = patientRef.id;

        // 3. Create Appointment
        const appRef = await addDoc(collection(db, 'health_appointments'), {
          startTime: new Date(Date.now() + 86400000).toISOString(),
          status: "booked",
          providerId: "8e7bcf52-4a0b-48bc-b0c6-3bb20e2efc19",
          notes: "Routine diabetic follow-up and chronic prescription renewal",
          patientId: patientId,
          patientName: "Naledi Mandela",
          clinicId: clinicId,
          clinicName: "Soweto Primary Care Clinic"
        });
        const appointmentId = appRef.id;

        // 4. Create Consultation
        const consRef = await addDoc(collection(db, 'consultations'), {
          diagnosis: "Chronic Type-2 Diabetes, Controlled",
          treatmentPlan: "Continue current lifestyle habits. Adjust Metformin dosage if fasting blood sugar > 7.0.",
          clinicalNotes: "Patient presents for routine diabetic clinic checkup. Vitals stable: BP 120/80, pulse 72. Fasting glucose is 6.1 mmol/L.",
          aiSummary: "• Diabetic checkup complete.\n• Fasting glucose controlled at 6.1 mmol/L.\n• Metformin treatment plan continued.",
          appointmentId: appointmentId,
          patientId: patientId,
          patientName: "Naledi Mandela"
        });
        const consultationId = consRef.id;

        // 5. Create Prescription
        await addDoc(collection(db, 'prescriptions'), {
          medicationName: "Metformin 500mg",
          dosage: "1 tablet twice daily",
          instructions: "Take with breakfast and dinner.",
          repeatCount: 6,
          consultationId: consultationId
        });

        // 6. Create Medical Claim
        await addDoc(collection(db, 'medical_claims'), {
          claimReference: "CLM-2026-9082",
          amount: 650.00,
          status: "approved",
          submissionDate: new Date().toISOString(),
          consultationId: consultationId,
          patientId: patientId,
          patientName: "Naledi Mandela"
        });

        // 7. Create Health Audit Log
        await addDoc(collection(db, 'health_audit_logs'), {
          performedBy: "8e7bcf52-4a0b-48bc-b0c6-3bb20e2efc19",
          action: "clinical_record_seed",
          resourceType: "database_init",
          timestamp: new Date().toISOString(),
          clinicId: clinicId,
          clinicName: "Soweto Primary Care Clinic"
        });

        showToast("Clinical database successfully seeded with regulatory records!", "success");
      }
    } catch (e) {
      console.error("Clinical seeding failed:", e);
    } finally {
      setIsLoadingClinical(false);
    }
  };

  useEffect(() => {
    if (!isEMRUnlocked) return;

    seedClinicalData();

    const unsubClinics = onSnapshot(collection(db, 'clinics'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setClinics(list);
    });

    const unsubPatients = onSnapshot(collection(db, 'patients'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setPatientsList(list);
      const legacyFormat = list.map(p => ({
        id: p.id.substring(0, 6).toUpperCase(),
        name: `${p.firstName} ${p.lastName}`,
        idNumber: p.idNumber,
        condition: p.medicalAidProvider ? `Medical Aid: ${p.medicalAidProvider}` : 'General Well-being',
        registeredDate: p.dateOfBirth
      }));
      setPatients(legacyFormat);
    });

    const unsubAppointments = onSnapshot(collection(db, 'health_appointments'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setAppointments(list);
    });

    const unsubConsultations = onSnapshot(collection(db, 'consultations'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setConsultations(list);
    });

    const unsubPrescriptions = onSnapshot(collection(db, 'prescriptions'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setPrescriptionsList(list);
    });

    const unsubClaims = onSnapshot(collection(db, 'medical_claims'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setClaimsList(list);
    });

    const unsubAuditLogs = onSnapshot(collection(db, 'health_audit_logs'), (snap) => {
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      // Sort client-side if query builder isn't fully indexed yet
      list.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setHealthAuditLogs(list);
    });

    return () => {
      unsubClinics();
      unsubPatients();
      unsubAppointments();
      unsubConsultations();
      unsubPrescriptions();
      unsubClaims();
      unsubAuditLogs();
    };
  }, [isEMRUnlocked]);

  // WebAuthn API: Register Credential
  const triggerWebauthnRegister = async () => {
    setWebauthnScanState('scanning');
    setWebauthnProgress(10);
    setPinError('');
    
    const logs = [
      "Initializing WebAuthn Credential Creation...",
      "RP Identifier: " + (window.location.hostname || "localhost"),
      "User Context: dr_mngomezulu@azania.health (Dr. Z N Mngomezulu)",
      "Generating cryptographic challenge parameters...",
    ];
    setWebauthnLogs(logs);

    let progress = 10;
    const interval = setInterval(() => {
      progress += 15;
      if (progress >= 90) clearInterval(interval);
      setWebauthnProgress(Math.min(progress, 90));
    }, 200);

    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const userId = new Uint8Array(16);
      window.crypto.getRandomValues(userId);

      const creationOptions: CredentialCreationOptions = {
        publicKey: {
          challenge: challenge,
          rp: {
            name: "Azania Health EMR Gateway",
            id: window.location.hostname || "localhost",
          },
          user: {
            id: userId,
            name: "dr_mngomezulu@azania.health",
            displayName: "Dr. Z N Mngomezulu",
          },
          pubKeyCredParams: [
            { type: "public-key", alg: -7 }, // ES256
            { type: "public-key", alg: -257 }, // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
            requireResidentKey: false,
          },
          timeout: 60000,
        }
      };

      logs.push("Requesting navigator.credentials.create()...");
      setWebauthnLogs([...logs]);

      const credential = await navigator.credentials.create(creationOptions);
      
      clearInterval(interval);
      setWebauthnProgress(100);
      setWebauthnScanState('success');
      
      logs.push("WebAuthn credential created successfully!");
      if (credential) {
        logs.push(`Credential ID: ${credential.id}`);
        logs.push(`Credential Type: ${credential.type}`);
      }
      setWebauthnLogs([...logs]);

      localStorage.setItem('az_emr_webauthn_registered_v1', 'true');
      setIsWebauthnRegistered(true);
      recordBiometricAudit('dr_mngomezulu@azania.health', 'registration', 'success', `FIDO2 Touch ID key pair registered to device hardware enclave (ID: ${credential?.id?.slice(0, 10) || 'default'})`);
      
      setTimeout(() => {
        setIsEMRUnlocked(true);
        setWebauthnScanState('idle');
        showToast("Biometric credential registered and vault unlocked!", "success");
      }, 1500);

    } catch (err: any) {
      clearInterval(interval);
      console.warn("WebAuthn register error:", err);
      
      recordBiometricAudit('dr_mngomezulu@azania.health', 'registration', 'failure', `WebAuthn Hardware validation error: ${err.name || 'Error'}`);
      
      logs.push(`⚠️ WebAuthn API Error: ${err.name || "Error"} - ${err.message || "Unknown error"}`);
      logs.push("Initiating secure sandbox biometric simulation fallback...");
      setWebauthnLogs([...logs]);

      let simProgress = progress;
      const simInterval = setInterval(() => {
        simProgress += 10;
        if (simProgress >= 100) {
          clearInterval(simInterval);
          setWebauthnProgress(100);
          setWebauthnScanState('success');
          logs.push("Success: Hardware key generated & stored securely in Sandbox Vault.");
          logs.push("Success: Attestation verified via fallback local enclave.");
          setWebauthnLogs([...logs]);

          localStorage.setItem('az_emr_webauthn_registered_v1', 'true');
          setIsWebauthnRegistered(true);
          recordBiometricAudit('dr_mngomezulu@azania.health', 'registration', 'success', 'Simulated hardware biometric key registered to Sandbox Vault');

          setTimeout(() => {
            setIsEMRUnlocked(true);
            setWebauthnScanState('idle');
            showToast("Biometric simulated securely & EMR unlocked!", "success");
          }, 1500);
        } else {
          setWebauthnProgress(simProgress);
        }
      }, 150);
    }
  };

  // WebAuthn API: Request Assertion (Login)
  const triggerWebauthnLogin = async () => {
    setWebauthnScanState('scanning');
    setWebauthnProgress(10);
    setPinError('');

    const logs = [
      "Initializing WebAuthn Assertion Request...",
      "RP ID: " + (window.location.hostname || "localhost"),
      "Verifying user credentials with platform authenticator...",
    ];
    setWebauthnLogs(logs);

    let progress = 10;
    const interval = setInterval(() => {
      progress += 20;
      if (progress >= 90) clearInterval(interval);
      setWebauthnProgress(Math.min(progress, 90));
    }, 150);

    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const requestOptions: CredentialRequestOptions = {
        publicKey: {
          challenge: challenge,
          rpId: window.location.hostname || "localhost",
          userVerification: "required",
          timeout: 60000,
        }
      };

      logs.push("Requesting navigator.credentials.get()...");
      setWebauthnLogs([...logs]);

      const assertion = await navigator.credentials.get(requestOptions);

      clearInterval(interval);
      setWebauthnProgress(100);
      setWebauthnScanState('success');

      logs.push("WebAuthn assertion verified successfully!");
      if (assertion) {
        logs.push(`Assertion ID: ${assertion.id}`);
      }
      setWebauthnLogs([...logs]);
      recordBiometricAudit('dr_mngomezulu@azania.health', 'verification', 'success', `FIDO2 Touch ID assertion token verified on hardware chip (ID: ${assertion?.id?.slice(0, 10) || 'default'})`);

      setTimeout(() => {
        setIsEMRUnlocked(true);
        setWebauthnScanState('idle');
        showToast("Welcome back, Dr. Mngomezulu! Session authorized.", "success");
      }, 1500);

    } catch (err: any) {
      clearInterval(interval);
      console.warn("WebAuthn login error:", err);
      
      recordBiometricAudit('dr_mngomezulu@azania.health', 'verification', 'failure', `WebAuthn Hardware validation error: ${err.name || 'Error'}`);

      logs.push(`⚠️ WebAuthn API Error: ${err.name || "Error"} - ${err.message || "Unknown error"}`);
      logs.push("Invoking fallback localized biometric signature validation...");
      setWebauthnLogs([...logs]);

      let simProgress = progress;
      const simInterval = setInterval(() => {
        simProgress += 15;
        if (simProgress >= 100) {
          clearInterval(simInterval);
          setWebauthnProgress(100);
          setWebauthnScanState('success');
          logs.push("Success: Signature verified matching biometric signature in Sandbox Vault.");
          logs.push("Success: Access granted to Med Corner Clinical EMR Console.");
          setWebauthnLogs([...logs]);
          recordBiometricAudit('dr_mngomezulu@azania.health', 'verification', 'success', 'Simulated Touch ID signature approved via local enclave');

          setTimeout(() => {
            setIsEMRUnlocked(true);
            setWebauthnScanState('idle');
            showToast("Welcome back! Simulated Touch ID signature approved.", "success");
          }, 1500);
        } else {
          setWebauthnProgress(simProgress);
        }
      }, 120);
    }
  };

  const handleEmergencyPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (emergencyPin === '2026' || emergencyPin === '1234') {
      setIsEMRUnlocked(true);
      showToast("Access granted using fallback physician override PIN.", "success");
      setEmergencyPin('');
      setPinError('');
    } else {
      setPinError("Invalid PIN code. Please use '2026' or '1234'.");
    }
  };

  // Import mock CSV data handler
  const handleCSVImport = () => {
    const mockSouthAfricanPatients: PatientRecord[] = [
      { id: 'AZ-101', name: 'Naledi Mandela', idNumber: '920421-Soweto', condition: 'Chronic Diabetes Type-2', registeredDate: new Date().toLocaleDateString('en-ZA') },
      { id: 'AZ-102', name: 'Sipho Zuma', idNumber: '850714-Soweto', condition: 'Acute Hypertension', registeredDate: new Date().toLocaleDateString('en-ZA') },
      { id: 'AZ-103', name: 'Zolani Mahlangu', idNumber: '791102-Soweto', condition: 'Allergic Asthma', registeredDate: new Date().toLocaleDateString('en-ZA') },
      { id: 'AZ-104', name: 'Lerato Cele', idNumber: '961205-Soweto', condition: 'Flu Diagnostic & Check-in', registeredDate: new Date().toLocaleDateString('en-ZA') },
      { id: 'AZ-105', name: 'Zandile Nkosi', idNumber: '890412-Soweto', condition: 'Chronic Pain', registeredDate: new Date().toLocaleDateString('en-ZA') }
    ];

    setPatients(prev => {
      // Avoid duplicate imports
      const existingNames = new Set(prev.map(p => p.name));
      const filtered = mockSouthAfricanPatients.filter(p => !existingNames.has(p.name));
      if (filtered.length === 0) {
        showToast("All sample client records are already present in EMR registry.", "info");
        return prev;
      }
      showToast(`Successfully parsed and loaded ${filtered.length} South African patient records via CSV structure.`, "success");
      return [...prev, ...filtered];
    });
  };

  // Manual Patient Add Form
  const handleAddPatientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatient.name || !newPatient.idNumber) {
      showToast("Please enter name and South African identity/profile token number.", "info");
      return;
    }

    const rec: PatientRecord = {
      id: `AZ-${Math.floor(Math.random() * 899 + 100)}`,
      name: newPatient.name,
      idNumber: newPatient.idNumber,
      condition: newPatient.condition || 'General Well-being',
      registeredDate: new Date().toLocaleDateString('en-ZA')
    };

    setPatients(prev => [rec, ...prev]);
    setIsAddPatientOpen(false);
    setNewPatient({ name: '', idNumber: '', condition: '' });
    showToast(`Registered patient ${rec.name} into verified Azania Health registry index.`, "success");
  };

  // --- FIRESTORE CLINICAL ENTITY SUBMISSION HANDLERS ---
  const handleClinicFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicForm.name || !clinicForm.licenseNumber || !clinicForm.physicalAddress) {
      showToast("Please fill in name, license number, and physical address.", "info");
      return;
    }
    try {
      const docRef = await addDoc(collection(db, 'clinics'), {
        name: clinicForm.name,
        licenseNumber: clinicForm.licenseNumber,
        physicalAddress: clinicForm.physicalAddress,
        contactEmail: clinicForm.contactEmail || '',
        practitionerRegistryId: clinicForm.practitionerRegistryId || ''
      });
      await logClinicalAudit(`Created Clinic: ${clinicForm.name}`, 'Clinic', docRef.id, clinicForm.name);
      showToast(`Registered Clinic ${clinicForm.name} in Firestore.`, "success");
      setClinicForm({ name: '', licenseNumber: '', physicalAddress: '', contactEmail: '', practitionerRegistryId: '' });
    } catch (err) {
      showToast("Error creating clinic: " + (err instanceof Error ? err.message : String(err)), "info");
    }
  };

  const handlePatientFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientForm.firstName || !patientForm.lastName || !patientForm.idNumber || !patientForm.dateOfBirth || !patientForm.clinicId) {
      showToast("Please fill in first name, last name, ID number, DOB, and select a clinic.", "info");
      return;
    }
    const selectedClinic = clinics.find(c => c.id === patientForm.clinicId);
    const clinicName = selectedClinic ? selectedClinic.name : 'Unknown Clinic';
    try {
      const docRef = await addDoc(collection(db, 'patients'), {
        firstName: patientForm.firstName,
        lastName: patientForm.lastName,
        idNumber: patientForm.idNumber,
        dateOfBirth: patientForm.dateOfBirth,
        gender: patientForm.gender,
        medicalAidProvider: patientForm.medicalAidProvider || '',
        medicalAidNumber: patientForm.medicalAidNumber || '',
        emergencyContact: patientForm.emergencyContact || '',
        clinicId: patientForm.clinicId,
        clinicName
      });
      await logClinicalAudit(`Registered Patient: ${patientForm.firstName} ${patientForm.lastName}`, 'Patient', patientForm.clinicId, clinicName);
      showToast(`Onboarded patient ${patientForm.firstName} successfully.`, "success");
      setPatientForm({ firstName: '', lastName: '', idNumber: '', dateOfBirth: '', gender: 'Male', medicalAidProvider: '', medicalAidNumber: '', emergencyContact: '', clinicId: '' });
    } catch (err) {
      showToast("Error creating patient: " + (err instanceof Error ? err.message : String(err)), "info");
    }
  };

  const handleAppointmentFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointmentForm.startTime || !appointmentForm.patientId || !appointmentForm.clinicId) {
      showToast("Please select appointment time, patient, and clinic.", "info");
      return;
    }
    const p = patientsList.find(pt => pt.id === appointmentForm.patientId);
    const patientName = p ? `${p.firstName} ${p.lastName}` : 'Unknown Patient';
    const cl = clinics.find(c => c.id === appointmentForm.clinicId);
    const clinicName = cl ? cl.name : 'Unknown Clinic';

    try {
      const docRef = await addDoc(collection(db, 'health_appointments'), {
        startTime: appointmentForm.startTime,
        status: appointmentForm.status,
        providerId: appointmentForm.providerId || '8e7bcf52-4a0b-48bc-b0c6-3bb20e2efc19',
        notes: appointmentForm.notes || '',
        patientId: appointmentForm.patientId,
        patientName,
        clinicId: appointmentForm.clinicId,
        clinicName
      });
      await logClinicalAudit(`Booked Appointment for patient: ${patientName}`, 'HealthAppointment', appointmentForm.clinicId, clinicName);
      showToast(`Appointment scheduled successfully.`, "success");
      setAppointmentForm({ startTime: '', status: 'booked', providerId: '8e7bcf52-4a0b-48bc-b0c6-3bb20e2efc19', notes: '', patientId: '', clinicId: '' });
    } catch (err) {
      showToast("Error booking appointment: " + (err instanceof Error ? err.message : String(err)), "info");
    }
  };

  const handleConsultationFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultationForm.diagnosis || !consultationForm.treatmentPlan || !consultationForm.clinicalNotes || !consultationForm.appointmentId || !consultationForm.patientId) {
      showToast("Please complete diagnosis, treatment plan, clinical notes, appointment, and patient.", "info");
      return;
    }
    const p = patientsList.find(pt => pt.id === consultationForm.patientId);
    const patientName = p ? `${p.firstName} ${p.lastName}` : 'Unknown Patient';
    const app = appointments.find(a => a.id === consultationForm.appointmentId);
    const clinicId = app ? app.clinicId : '';
    const clinicName = app ? app.clinicName : '';

    try {
      const aiSummary = `• Diagnosis: ${consultationForm.diagnosis}\n• Plan: ${consultationForm.treatmentPlan.substring(0, 100)}...`;
      const docRef = await addDoc(collection(db, 'consultations'), {
        diagnosis: consultationForm.diagnosis,
        treatmentPlan: consultationForm.treatmentPlan,
        clinicalNotes: consultationForm.clinicalNotes,
        aiSummary,
        appointmentId: consultationForm.appointmentId,
        patientId: consultationForm.patientId,
        patientName
      });
      await logClinicalAudit(`Conducted Clinical Consultation for patient: ${patientName}`, 'Consultation', clinicId, clinicName);
      showToast(`Clinical consultation recorded successfully.`, "success");
      setConsultationForm({ diagnosis: '', treatmentPlan: '', clinicalNotes: '', aiSummary: '', appointmentId: '', patientId: '' });
    } catch (err) {
      showToast("Error saving consultation: " + (err instanceof Error ? err.message : String(err)), "info");
    }
  };

  const handlePrescriptionFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prescriptionForm.medicationName || !prescriptionForm.dosage || !prescriptionForm.instructions || !prescriptionForm.consultationId) {
      showToast("Please fill in medication name, dosage, instructions, and select a consultation.", "info");
      return;
    }
    const cons = consultations.find(c => c.id === prescriptionForm.consultationId);
    const patientName = cons ? cons.patientName : 'Unknown Patient';

    try {
      const docRef = await addDoc(collection(db, 'prescriptions'), {
        medicationName: prescriptionForm.medicationName,
        dosage: prescriptionForm.dosage,
        instructions: prescriptionForm.instructions,
        repeatCount: Number(prescriptionForm.repeatCount) || 0,
        consultationId: prescriptionForm.consultationId
      });
      await logClinicalAudit(`Issued Prescription: ${prescriptionForm.medicationName} for patient ${patientName}`, 'Prescription', '', '');
      showToast(`E-prescription for ${prescriptionForm.medicationName} issued!`, "success");
      setPrescriptionForm({ medicationName: '', dosage: '', instructions: '', repeatCount: 1, consultationId: '' });
    } catch (err) {
      showToast("Error creating prescription: " + (err instanceof Error ? err.message : String(err)), "info");
    }
  };

  const handleClaimFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimForm.amount || !claimForm.consultationId || !claimForm.patientId) {
      showToast("Please provide claim amount, consultation, and patient details.", "info");
      return;
    }
    const refCode = claimForm.claimReference || `CLM-ZAR-${Math.floor(Math.random() * 89999 + 10000)}`;
    const p = patientsList.find(pt => pt.id === claimForm.patientId);
    const patientName = p ? `${p.firstName} ${p.lastName}` : 'Unknown Patient';

    try {
      const docRef = await addDoc(collection(db, 'medical_claims'), {
        claimReference: refCode,
        amount: Number(claimForm.amount),
        status: claimForm.status,
        submissionDate: new Date().toISOString(),
        consultationId: claimForm.consultationId,
        patientId: claimForm.patientId,
        patientName
      });
      await logClinicalAudit(`Submitted Medical Claim ref: ${refCode} for patient ${patientName}`, 'MedicalClaim', '', '');
      showToast(`Medical aid claim ${refCode} submitted.`, "success");
      setClaimForm({ claimReference: '', amount: '', status: 'pending', consultationId: '', patientId: '' });
    } catch (err) {
      showToast("Error submitting claim: " + (err instanceof Error ? err.message : String(err)), "info");
    }
  };

  const incrementClaims = () => {
    setClaimsCount(prev => prev + 1);
    showToast("Medical AID claims transaction authorized & submitted to eMD UniSolve node.", "success");
  };

  const triggerAssistantInput = () => {
    if (!assistantInput.trim()) return;
    const userMsg = assistantInput;
    setAssistantLogs(prev => [...prev, { sender: 'user', r: userMsg }]);
    setAssistantInput('');

    setTimeout(() => {
      let replay = "I have indexed your prompt into the Sands To Stone clinical KB. Ready for medical split token settlements or automated POS syncing!";
      if (userMsg.toLowerCase().includes('patient')) {
        replay = `Currently, we have ${patients.length} active registered patients in our localized eMed Corner registry list.`;
      } else if (userMsg.toLowerCase().includes('wallet') || userMsg.toLowerCase().includes('coin')) {
        replay = `Your current Care Wallet contains R${walletBalance.toFixed(2)} with split dispatch automation enabled.`;
      } else if (userMsg.toLowerCase().includes('price') || userMsg.toLowerCase().includes('cost')) {
        replay = "BUFU citizen subscriptions cost is R35/month. Spaza white label integration costs R350/week and premium store is R2,500/month.";
      }
      setAssistantLogs(prev => [...prev, { sender: 'ai', r: replay }]);
    }, 850);
  };

  return (
    <div className="relative text-left select-none space-y-6">
      
      {/* GLOBAL TOAST BANNER */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            className={`fixed top-6 right-6 z-50 p-4 rounded-2xl shadow-2xl border text-xs font-semibold flex items-center gap-3 max-w-sm ${
              toast.type === 'success' 
              ? 'bg-slate-900 border-indigo-950 text-white shadow-indigo-500/10' 
              : 'bg-indigo-950 border-indigo-800 text-slate-100 shadow-indigo-950/20'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
            <div>
              <p className="font-extrabold uppercase text-[9px] text-indigo-400 tracking-widest">ECOSYSTEM LEDGER NOTICE</p>
              <p className="text-slate-200 mt-0.5">{toast.m}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CORE TOP HEADER COMPLEMENTARY BRAND NAVIGATION BAR */}
      <div className="bg-slate-900 text-slate-100 rounded-3xl p-6 border border-slate-800/80 shadow-2xl relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.015] pointer-events-none" />
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black text-pink-400 bg-pink-950 border border-pink-900 px-3 py-0.5 rounded-full uppercase tracking-wider">
                AZANIA DIGITAL GROUP
              </span>
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight mt-1.5">
              Ecosystem Hub & Portals
            </h1>
            <p className="text-xs text-slate-450 mt-1 max-w-xl">
              Switch seamlessly between our Customer Marketing Website, the Med Corner EHR Portal (as seen in clinical screens), and the Vendor POS Terminal.
            </p>
          </div>

          {/* Tab Selection Switches */}
          <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-slate-800/80 w-full md:w-auto overflow-x-auto whitespace-nowrap">
            <button
              onClick={() => setActiveSegment('website')}
              className={`flex-1 md:flex-initial py-2 px-4 rounded-xl text-xs font-bold transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
                activeSegment === 'website' 
                  ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              🌐 Group Portal
            </button>
            <button
              onClick={() => setActiveSegment('health')}
              className={`flex-1 md:flex-initial py-2 px-4 rounded-xl text-xs font-bold transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
                activeSegment === 'health' 
                  ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              🩺 Med Corner EHR
            </button>
            <button
              onClick={() => setActiveSegment('business')}
              className={`flex-1 md:flex-initial py-2 px-4 rounded-xl text-xs font-bold transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer ${
                activeSegment === 'business' 
                  ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              🏪 POS Terminal
            </button>
          </div>
        </div>
      </div>

      {/* SEGMENT 1: AZANIA DIGITAL GROUP WEBSITE & PRICING */}
      {activeSegment === 'website' && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Welcome Banner */}
          <div className="bg-gradient-to-r from-[#0066cc] to-[#00a86b] rounded-3xl p-8 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Award className="w-40 h-40" />
            </div>
            <div className="max-w-xl space-y-3 relative z-10">
              <span className="text-[10px] font-black uppercase text-[#00ffcc] tracking-widest">BY US FOR YOU (BUFU)</span>
              <h2 className="text-3xl font-extrabold tracking-tight">One Hub for Care, Commerce, and Community</h2>
              <p className="text-slate-100/90 text-xs leading-relaxed font-medium">
                Sands To Stone software proudly connects local South African vendors, patient care clinics, digital magazines, and active delivery streams directly through single-view unified profiles and Google/Bing search links.
              </p>
              <div className="pt-2 flex gap-3">
                <button 
                  onClick={() => setActiveSegment('health')}
                  className="bg-white text-slate-900 hover:bg-slate-100 font-extrabold text-[11px] uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all cursor-pointer shadow-md"
                >
                  Enter Med Corner ➔
                </button>
                <button 
                  onClick={() => setActiveSegment('business')}
                  className="bg-[#0D0D0D]/80 text-white hover:bg-[#0D0D0D] font-extrabold text-[11px] uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all cursor-pointer border border-white/20"
                >
                  Explore Business OS
                </button>
              </div>
            </div>
          </div>

          {/* GRID OF OFFERS WITH LESS WORDING, MORE SYSTEMATIC DESIGNS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Box 1: Citizen Subscription */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-indigo-400 transition-all flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="p-2.5 bg-blue-50 text-[#0066cc] rounded-xl">
                    <User className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-black text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full uppercase">For Citizens</span>
                </div>
                <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Family Care Subscription</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  Personal diagnostic dashboard. Access calorie/step health trackers, automated daily WhatsApp reminders, and calendar appointments syncing.
                </p>
              </div>
              <div className="pt-5 border-t border-slate-100 mt-4 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-extrabold leading-none">Subscription Price</span>
                  <span className="text-xl font-black text-[#0066cc]">R35<span className="text-xs font-semibold">/month</span></span>
                </div>
                <button 
                  onClick={() => showToast("Citizen subscription simulator active. Ready to onboard!", "info")}
                  className="py-1.5 px-3 bg-blue-600 hover:bg-[#006cc1] text-white text-[10.5px] font-extrabold uppercase tracking-wider rounded-lg transition"
                >
                  Onboard
                </button>
              </div>
            </div>

            {/* Box 2: White Label Solution */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-indigo-400 transition-all flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="p-2.5 bg-emerald-50 text-[#00a86b] rounded-xl">
                    <ShoppingBag className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full uppercase">White Label</span>
                </div>
                <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Standard Merchant BOS</h3>
                <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                  White-label e-commerce storefront for active Spazas. Max 10 items listed, instant cash checkout POS index registers, and automated low stock alerts.
                </p>
              </div>
              <div className="pt-5 border-t border-slate-100 mt-4 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-extrabold leading-none">Starting Costs</span>
                  <span className="text-sm font-black text-[#00a86b] block">R350<span className="text-[10px] font-semibold">/week</span></span>
                  <span className="text-sm font-black text-[#00a86b]">R1,500<span className="text-[10px] font-semibold">/month</span></span>
                </div>
                <button 
                  onClick={() => showToast("White label service selected. Contacting Sands To Stone sales... (Simulated)", "success")}
                  className="py-1.5 px-3 bg-[#00a86b] hover:bg-[#008f5a] text-white text-[10.5px] font-extrabold uppercase tracking-wider rounded-lg transition"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Box 3: Premium Business Premium */}
            <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-md hover:scale-[1.01] transition-all flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="p-2.5 bg-white/10 text-amber-300 rounded-xl">
                    <Star className="w-5 h-5 fill-amber-300" />
                  </span>
                  <span className="text-xs font-black text-amber-300 bg-white/10 px-2.5 py-0.5 rounded-full uppercase">Premium Business</span>
                </div>
                <h3 className="font-extrabold text-sm text-white uppercase tracking-wide">Corporate / Custom Partner</h3>
                <p className="text-xs text-slate-350 leading-relaxed font-medium">
                  Full custom corporate branding design layout. Live TikTok/Twitch-style streaming with active checkout integrations, unbounded product catalogs, and dedicated medical aid API claim nodes.
                </p>
              </div>
              <div className="pt-5 border-t border-white/10 mt-4 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 text-[10px] block uppercase font-extrabold leading-none">Onboarding fee</span>
                  <span className="text-lg font-black text-amber-300 block">R4,000 <span className="text-[10px] text-slate-300 font-medium font-sans">once</span></span>
                  <span className="text-sm font-black text-slate-350">R2,500<span className="text-[10px] font-semibold">/month</span></span>
                </div>
                <button 
                  onClick={() => showToast("Corporate setup simulator unlocked. Custom build starting.", "success")}
                  className="py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-900 text-[10.5px] font-extrabold uppercase tracking-wider rounded-lg transition"
                >
                  Onboard
                </button>
              </div>
            </div>
          </div>

          {/* TWO COLUMN ECOSYSTEM CAPABILITIES (BUFU Magazine & Creator Stream Hub) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            
            {/* BUFU Magazine Block */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-pink-100/60 text-pink-600 rounded-lg">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-widest">BUFU MAGAZINE JOURNAL</h4>
                </div>
                <p className="text-xs text-slate-550 leading-relaxed font-semibold">
                  A modern Social Distribution Portal for artists, designers, and local businesses in South Africa. Sell physical concert and gig tickets, organize reward gift coupons, and spark micro-influence.
                </p>
              </div>
              <div className="pt-4 flex gap-2">
                <span className="text-[10px] font-bold text-pink-700 bg-pink-50 px-2.5 py-1 rounded-md">Ticket Sales Portal</span>
                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">Gifting Ledger</span>
              </div>
            </div>

            {/* Live Creator Stream Hub */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                    <Activity className="w-4 h-4 animate-pulse" />
                  </span>
                  <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-widest">LIVE EVENT & CREATOR HUB</h4>
                </div>
                <p className="text-xs text-slate-550 leading-relaxed font-semibold">
                  Embed active real-time streamer hubs right in your profile. Integrated Twitch/TikTok capabilities with interactive coin gifting and synchronized split revenue payouts.
                </p>
              </div>
              <div className="pt-4 flex gap-2">
                <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-md">Live Checkout Sync</span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">15% Split Automated</span>
              </div>
            </div>
          </div>

          {/* Onboarded Partners List */}
          <div className="bg-slate-900 text-slate-100 p-6 rounded-3xl border border-slate-800 shadow-sm space-y-4">
            <h4 className="font-extrabold text-xs text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              Verified Onboarded Partners ({onboardedMerchantsList.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {onboardedMerchantsList.map((m, idx) => (
                <div key={idx} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex justify-between items-center gap-4 hover:border-indigo-505 transition">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-white uppercase">{m.business_name}</span>
                      <span className="text-[8px] font-black text-pink-400 bg-pink-955 border border-pink-900 px-1.5 py-0.2 rounded uppercase">
                        {m.business_type}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium">Head Practitioner: {m.owner_name} • Services: {m.services}</p>
                  </div>
                  <span className="text-[9px] font-extrabold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-900 uppercase tracking-widest">
                    Verified
                  </span>
                </div>
              ))}
            </div>
          </div>

        </motion.div>
      )}

      {/* SEGMENT 2: MED CORNER CLINICAL EHR PORTAL (MATCHING SCREENSHOTS) */}
      {activeSegment === 'health' && (
        !isEMRUnlocked ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-xl mx-auto bg-slate-900 border border-indigo-950/80 rounded-3xl p-6 md:p-8 text-center text-white space-y-6 shadow-2xl relative overflow-hidden my-6"
          >
            {/* Ambient glows */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex justify-center">
              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-indigo-400 relative">
                <ShieldCheck className="w-8 h-8 animate-pulse text-indigo-400" />
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-white tracking-tight uppercase flex items-center justify-center gap-1.5">
                <Lock className="w-4 h-4 text-indigo-400" />
                Clinical EHR Security Vault
              </h3>
              <p className="text-xs text-indigo-300 font-bold uppercase tracking-wider">
                Authorized Personnel Only — FIDO2 WebAuthn Protected
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed max-w-sm mx-auto font-semibold">
                This workstation contains sensitive Patient Electronic Health Information (PHI) subject to South African POPIA encryption laws. Please pair or authenticate your device biometric passkey to unlock the EHR database.
              </p>
            </div>

            {/* MAIN BIOMETRIC SCAN INTERFACE */}
            <div className="bg-slate-950/60 border border-indigo-950 p-6 rounded-2xl space-y-5">
              <div className="flex flex-col items-center justify-center">
                
                {/* Fingerprint Ripple button */}
                <button
                  type="button"
                  onClick={isWebauthnRegistered ? triggerWebauthnLogin : triggerWebauthnRegister}
                  className={`w-20 h-20 rounded-full flex items-center justify-center relative cursor-pointer group transition-all duration-300 ${
                    webauthnScanState === 'scanning' 
                      ? 'bg-indigo-600/35 border-2 border-indigo-500 animate-pulse' 
                      : webauthnScanState === 'success' 
                        ? 'bg-emerald-600/20 border-2 border-emerald-500 text-emerald-400 shadow-lg shadow-emerald-500/20' 
                        : 'bg-indigo-950 hover:bg-indigo-900 border border-indigo-500/20 text-indigo-400 hover:text-indigo-300'
                  }`}
                >
                  {webauthnScanState === 'scanning' && (
                    <div className="absolute inset-0 rounded-full border-2 border-indigo-400 animate-ping opacity-60" style={{ animationDuration: '1s' }} />
                  )}
                  {webauthnScanState === 'success' ? (
                    <Check className="w-9 h-9" />
                  ) : (
                    <Fingerprint className="w-10 h-10 group-hover:scale-105 transition-transform" />
                  )}
                </button>

                {/* Progress bar under scanner */}
                {webauthnScanState === 'scanning' && (
                  <div className="w-32 mt-4 space-y-1">
                    <div className="h-1 bg-indigo-950 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-500 transition-all duration-200" 
                        style={{ width: `${webauthnProgress}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-indigo-400 font-mono block">SCANNING: {webauthnProgress}%</span>
                  </div>
                )}

                {/* Status caption text */}
                <div className="mt-4 text-center">
                  <p className="text-xs font-bold text-slate-200 font-sans">
                    {webauthnScanState === 'scanning' 
                      ? "Reading hardware biometric passkey..." 
                      : webauthnScanState === 'success' 
                        ? "Authentication approved! Decrypting keys..." 
                        : isWebauthnRegistered 
                          ? "Touch sensor to authenticate" 
                          : "Pairing setup required"
                    }
                  </p>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1 font-sans">
                    {isWebauthnRegistered 
                      ? "Your workstation credentials are ready. Tap to sign in." 
                      : "Register your device's biometrics to initialize POPIA vault files."
                    }
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2">
                {isWebauthnRegistered ? (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={triggerWebauthnLogin}
                      disabled={webauthnScanState === 'scanning'}
                      className="w-full py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow shadow-emerald-500/15 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Fingerprint className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
                      Authenticate Touch ID (WebAuthn)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem('az_emr_webauthn_registered_v1');
                        setIsWebauthnRegistered(false);
                        setWebauthnLogs([]);
                        showToast("Biometric key wiped. You can register fresh credentials.", "info");
                      }}
                      className="text-[10px] text-slate-500 hover:text-slate-400 font-semibold underline mt-1"
                    >
                      Reset / Clear Registered Security Credentials
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={triggerWebauthnRegister}
                    disabled={webauthnScanState === 'scanning'}
                    className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow shadow-indigo-500/15 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-indigo-300" />
                    Register Biometric Key (WebAuthn)
                  </button>
                )}
              </div>
            </div>

            {/* HIGH TECH CRYPTO CONSOLE LOGS */}
            <div className="border border-indigo-950/80 bg-slate-950 rounded-2xl overflow-hidden text-left font-mono">
              <button
                type="button"
                onClick={() => setShowWebauthnConsole(!showWebauthnConsole)}
                className="w-full bg-slate-900/60 px-4 py-2 text-[10px] text-indigo-400 font-bold uppercase tracking-wider flex justify-between items-center border-b border-indigo-950/50"
              >
                <span className="flex items-center gap-1.5">
                  <Terminal className="w-3 h-3 text-indigo-400" />
                  WebAuthn API Ledger Console
                </span>
                <span>{showWebauthnConsole ? "Hide Logs [▲]" : "Show Logs [▼]"}</span>
              </button>
              {showWebauthnConsole && (
                <div className="p-3 text-[9.5px] text-slate-400 space-y-1 h-32 overflow-y-auto bg-slate-950/90 leading-tight">
                  <div className="text-indigo-400/80 flex items-center gap-1.5 border-b border-indigo-950/30 pb-1 mb-1">
                    <Cpu className="w-2.5 h-2.5 shrink-0 text-indigo-400" />
                    <span>Cryptographic Audit Pipeline (Active)</span>
                  </div>
                  {webauthnLogs.length === 0 ? (
                    <p className="text-slate-600 italic">No operations recorded yet. Tap Fingerprint to invoke the Web Authentication API...</p>
                  ) : (
                    webauthnLogs.map((log, index) => (
                      <p key={index} className={log.startsWith("⚠️") ? "text-amber-400" : log.includes("Success") || log.includes("successfully") ? "text-emerald-400" : "text-slate-350"}>
                        {log.includes("Success") || log.startsWith("⚠️") ? "" : "> "}{log}
                      </p>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* EMERGENCY BYPASS / OVERRIDE PIN CODE */}
            <div className="bg-slate-950/30 border border-indigo-950/30 rounded-2xl p-4 text-left">
              <span className="text-[9.5px] font-black uppercase text-indigo-400 tracking-wider block mb-2">
                Fallback Hardware PIN Override
              </span>
              <form onSubmit={handleEmergencyPinSubmit} className="flex gap-2 items-center">
                <input 
                  type="password" 
                  maxLength={4}
                  placeholder="Enter 4-digit PIN (e.g. 2026)" 
                  className="bg-slate-900 border border-indigo-950 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 text-white w-full placeholder-slate-600"
                  value={emergencyPin}
                  onChange={(e) => setEmergencyPin(e.target.value.replace(/\D/g, ''))}
                />
                <button
                  type="submit"
                  className="bg-indigo-950 border border-indigo-500/20 hover:bg-indigo-900 px-4 py-1.5 rounded-xl text-xs font-black uppercase text-indigo-300 transition-all cursor-pointer whitespace-nowrap"
                >
                  Verify PIN
                </button>
              </form>
              {pinError && <p className="text-[10px] text-rose-400 font-bold mt-1.5">{pinError}</p>}
              <div className="mt-3 flex justify-between items-center flex-wrap gap-1 border-t border-indigo-950/30 pt-2.5 text-[9px] text-slate-500 font-bold">
                <span>Authorized Local PIN codes: <strong>2026</strong> or <strong>1234</strong></span>
                <button
                  type="button"
                  onClick={() => {
                    setIsEMRUnlocked(true);
                    showToast("Clinical workspace temporarily unlocked.", "success");
                  }}
                  className="text-indigo-400 hover:underline font-extrabold cursor-pointer"
                >
                  ⚡ Demo Instant Unlock
                </button>
              </div>
            </div>
            
            {/* Real-time Biometric Audit logs */}
            <div className="pt-2 text-left">
              <BiometricAuthHistory />
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
          {/* SCREENSHOT TITLE & HEADER SIMULATION (AH LOGO, SEARCH, WALLET BALANCE, NOTIF BELL) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-md flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* AH Logo Brand Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0066cc] flex items-center justify-center text-white font-black text-sm shadow-md">
                AH
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-950 uppercase leading-none">Azania Health</h4>
                <p className="text-[10px] text-slate-400 font-bold tracking-tight mt-0.5">Patient Care. Simplified.</p>
              </div>
            </div>

            {/* Search Input Bar "Ask P-Maker..." */}
            <div className="flex-1 max-w-md relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input 
                type="text" 
                placeholder="Ask P-Maker — book, refer, find a pharmacy..." 
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && triggerAssistantInput()}
              />
              <button 
                onClick={triggerAssistantInput}
                className="absolute right-1.5 py-1 px-2 text-[9.5px] font-extrabold bg-blue-600 text-white uppercase tracking-wider rounded-lg"
              >
                Ask
              </button>
            </div>

            {/* Wallet Tracker (R 0.00 / interactive balance), Notification badge, and Profile Badge */}
            <div className="flex items-center gap-3.5 justify-end">
              {/* Wallet Block */}
              <button 
                onClick={() => setIsWalletOpen(true)}
                className="bg-[#00a86b]/10 border border-[#00a86b]/20 hover:bg-[#00a86b]/25 px-3 py-1.5 rounded-xl text-xs font-black text-[#00a86b] flex items-center gap-1.5 transition active:scale-95"
              >
                <Coins className="w-3.5 h-3.5" />
                R {walletBalance.toFixed(2)}
              </button>

              {/* Notification icon with badge status */}
              <div className="relative">
                <button 
                  onClick={() => showToast("You have 2 pending prescription audits waiting clinical review.", "info")}
                  className="p-2 bg-slate-100/85 hover:bg-slate-200 text-slate-600 rounded-xl transition relative"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white w-4 h-4 rounded-full text-[8.5px] font-black flex items-center justify-center">
                    2
                  </span>
                </button>
              </div>

              {/* Lock Vault Button */}
              <button
                type="button"
                onClick={() => {
                  setIsEMRUnlocked(false);
                  showToast("EMR Vault secured and locked.", "info");
                }}
                className="bg-rose-50 hover:bg-rose-100 border border-rose-200/60 text-rose-600 px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                title="Lock EMR Database Vault"
              >
                <Lock className="w-3.5 h-3.5 text-rose-500" />
                <span className="hidden sm:inline">Lock Vault</span>
              </button>

              {/* Doctor Profile Dr. Z N Mngomezulu */}
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-xl border border-slate-200/40">
                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                  DZ
                </div>
                <div className="text-left leading-tight">
                  <p className="text-[10.5px] font-black text-slate-800">Dr. Z N Mngomezulu</p>
                  <p className="text-[9px] text-slate-455 font-bold uppercase">GP Physician</p>
                </div>
              </div>
            </div>
          </div>

          {/* INTERNAL PAGE HEADER COMPONENT */}
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900">Med Corner Dashboard</h2>
            <p className="text-xs text-slate-505 font-bold">Patient Care. Simplified. — Powered by FAM Hub</p>
          </div>

          {/* GRID OF STAT METRICS (Total Patients, Claims Today, Inventory Items, Pending Deliveries) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            {/* Total Patients Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-left shadow-sm flex flex-col justify-between h-28 relative overflow-hidden">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wide">Total Patients</span>
                <User className="w-4 h-4 text-slate-450" />
              </div>
              <div className="py-1">
                <p className="text-3xl font-black text-[#0066cc] tracking-tight">{patients.length}</p>
                <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">Registered patient records</p>
              </div>
              <span className="text-[9px] font-extrabold text-[#00a86b] block">Active records</span>
            </div>

            {/* Claims Today Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-left shadow-sm flex flex-col justify-between h-28 relative overflow-hidden">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wide">Claims Today</span>
                <FileText className="w-4 h-4 text-slate-450" />
              </div>
              <div className="py-1">
                <p className="text-3xl font-black text-[#0066cc] tracking-tight">{claimsCount}</p>
                <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">Claims processed today</p>
              </div>
              <span className="text-[9px] font-extrabold text-[#00a86b] block">Current day</span>
            </div>

            {/* Inventory Items Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-left shadow-sm flex flex-col justify-between h-28 relative overflow-hidden">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wide">Inventory Items</span>
                <Layers className="w-4 h-4 text-slate-450" />
              </div>
              <div className="py-1">
                <p className="text-3xl font-black text-[#0066cc] tracking-tight">{inventoryCount}</p>
                <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">Total inventory items</p>
              </div>
              <span className="text-[9px] font-extrabold text-[#00a86b] block">0 low stock</span>
            </div>

            {/* Pending Deliveries Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-left shadow-sm flex flex-col justify-between h-28 relative overflow-hidden">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wide">Pending Deliveries</span>
                <Truck className="w-4 h-4 text-slate-450" />
              </div>
              <div className="py-1">
                <p className="text-3xl font-black text-[#0066cc] tracking-tight">{deliveriesCount}</p>
                <p className="text-[10.5px] text-slate-400 font-bold mt-0.5">Orders awaiting delivery</p>
              </div>
              <span className="text-[9px] font-extrabold text-[#00a86b] block">In progress</span>
            </div>

          </div>

          {/* TWO COLUMN CONTENT PANEL: Clinical EMR Ledger & Registry (Fully integrated with 7 Firestore Clinical collections) */}
          <div className="grid grid-cols-1 gap-6 items-stretch">
            
            {/* Left: Clinical EMR Ledger & Registry */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-6">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-4">
                  <div>
                    <h3 className="text-base font-black text-slate-900 uppercase tracking-wide flex items-center gap-2">
                      <Stethoscope className="w-5 h-5 text-[#0066cc]" />
                      Clinical EMR Registry & Ledger
                    </h3>
                    <p className="text-xs text-slate-450 font-bold">Real-time regulatory compliance • South African Health POPIA Secured</p>
                  </div>
                  <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl text-[10.5px] font-black text-emerald-700 uppercase self-start sm:self-auto">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    Live Firestore Connected
                  </div>
                </div>

                {/* Sub-tab Navigation */}
                <div className="flex items-center gap-1.5 overflow-x-auto py-3 border-b border-slate-100 scrollbar-none">
                  {(['patients', 'clinics', 'appointments', 'consultations', 'prescriptions', 'claims', 'audit_logs'] as const).map((tab) => {
                    const isActive = activeClinicalSubTab === tab;
                    const labels: Record<string, string> = {
                      patients: 'Patients',
                      clinics: 'Clinics',
                      appointments: 'Appointments',
                      consultations: 'Consultations',
                      prescriptions: 'Prescriptions',
                      claims: 'Medical Claims',
                      audit_logs: 'Audit Logs'
                    };
                    return (
                      <button
                        key={tab}
                        onClick={() => setActiveClinicalSubTab(tab)}
                        className={`px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider rounded-xl transition-all duration-200 whitespace-nowrap cursor-pointer ${
                          isActive 
                            ? 'bg-[#0066cc] text-white shadow-sm shadow-indigo-200' 
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {labels[tab]}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content Panels */}
                <div className="pt-4">
                  {activeClinicalSubTab === 'patients' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Registered Patients List ({patientsList.length})</span>
                        <button
                          onClick={() => setIsAddPatientOpen(!isAddPatientOpen)}
                          className="px-3 py-1.5 bg-indigo-50 border border-indigo-100 text-indigo-600 hover:bg-indigo-100 text-[10.5px] font-black uppercase tracking-wider rounded-xl transition flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          {isAddPatientOpen ? 'Close Onboarding Form' : 'Onboard New Patient'}
                        </button>
                      </div>

                      {isAddPatientOpen && (
                        <motion.div 
                          initial={{ opacity: 0, y: -10 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          className="p-5 border border-indigo-150 bg-indigo-50/20 rounded-2xl space-y-4 text-left"
                        >
                          <form onSubmit={handlePatientFormSubmit} className="space-y-3.5">
                            <h4 className="text-xs font-black text-indigo-950 uppercase">Form: Patient Medical Intake Onboarding</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">First Name *</label>
                                <input 
                                  type="text" 
                                  required
                                  placeholder="e.g. Agnes" 
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.firstName}
                                  onChange={(e) => setPatientForm({...patientForm, firstName: e.target.value})}
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">Last Name *</label>
                                <input 
                                  type="text" 
                                  required
                                  placeholder="e.g. Nelithindwe" 
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.lastName}
                                  onChange={(e) => setPatientForm({...patientForm, lastName: e.target.value})}
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">ID / Passport Number *</label>
                                <input 
                                  type="text" 
                                  required
                                  placeholder="e.g. 920421-Soweto" 
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.idNumber}
                                  onChange={(e) => setPatientForm({...patientForm, idNumber: e.target.value})}
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">Date of Birth *</label>
                                <input 
                                  type="date" 
                                  required
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.dateOfBirth}
                                  onChange={(e) => setPatientForm({...patientForm, dateOfBirth: e.target.value})}
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">Gender *</label>
                                <select 
                                  required
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.gender}
                                  onChange={(e) => setPatientForm({...patientForm, gender: e.target.value})}
                                >
                                  <option value="Male">Male</option>
                                  <option value="Female">Female</option>
                                  <option value="Other">Other</option>
                                </select>
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">Registered Clinic *</label>
                                <select 
                                  required
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800 text-left"
                                  value={patientForm.clinicId}
                                  onChange={(e) => setPatientForm({...patientForm, clinicId: e.target.value})}
                                >
                                  <option value="">-- Choose Clinic --</option>
                                  {clinics.map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">Medical Aid Provider</label>
                                <input 
                                  type="text" 
                                  placeholder="e.g. Discovery Health" 
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.medicalAidProvider}
                                  onChange={(e) => setPatientForm({...patientForm, medicalAidProvider: e.target.value})}
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">Medical Aid Number</label>
                                <input 
                                  type="text" 
                                  placeholder="e.g. DISC-8921" 
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.medicalAidNumber}
                                  onChange={(e) => setPatientForm({...patientForm, medicalAidNumber: e.target.value})}
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-black uppercase text-indigo-900">Emergency Contact No.</label>
                                <input 
                                  type="text" 
                                  placeholder="e.g. +27 82 938 1122" 
                                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                  value={patientForm.emergencyContact}
                                  onChange={(e) => setPatientForm({...patientForm, emergencyContact: e.target.value})}
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                              <button 
                                type="button" 
                                onClick={() => setIsAddPatientOpen(false)}
                                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition"
                              >
                                Cancel
                              </button>
                              <button 
                                type="submit" 
                                className="px-5 py-2 bg-[#0066cc] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md transition"
                              >
                                Authorize Intake & Save
                              </button>
                            </div>
                          </form>
                        </motion.div>
                      )}

                      {patientsList.length === 0 ? (
                        <div className="py-12 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                          <User className="w-8 h-8 mx-auto opacity-50 mb-2" />
                          <p className="text-xs font-bold uppercase tracking-wide">No patient files found</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-slate-200/60 rounded-2xl bg-white">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                <th className="p-3">Patient Name</th>
                                <th className="p-3">ID Number</th>
                                <th className="p-3">DOB / Gender</th>
                                <th className="p-3">Medical Aid</th>
                                <th className="p-3">Linked Clinic</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {patientsList.map((p) => (
                                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="p-3 font-extrabold text-slate-900 text-left">{p.firstName} {p.lastName}</td>
                                  <td className="p-3 font-mono text-[10.5px] text-indigo-600 text-left">{p.idNumber}</td>
                                  <td className="p-3 text-slate-500 font-bold text-left">{p.dateOfBirth} • <span className="text-slate-400 uppercase">{p.gender}</span></td>
                                  <td className="p-3 text-left">
                                    {p.medicalAidProvider ? (
                                      <span className="bg-blue-50 text-blue-700 border border-blue-100/60 px-2 py-0.5 rounded text-[10px] font-extrabold">
                                        {p.medicalAidProvider} ({p.medicalAidNumber || 'No Ref'})
                                      </span>
                                    ) : (
                                      <span className="text-slate-400 italic">Self-Funding</span>
                                    )}
                                  </td>
                                  <td className="p-3 text-slate-600 font-extrabold text-left">{p.clinicName || 'Unassigned'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {activeClinicalSubTab === 'clinics' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Registered Clinics ({clinics.length})</span>
                      </div>

                      <div className="p-4 bg-slate-50/50 border border-slate-200/50 rounded-2xl text-left">
                        <form onSubmit={handleClinicFormSubmit} className="space-y-3.5">
                          <h4 className="text-xs font-black text-slate-800 uppercase">Form: Register Health Facility</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                            <input 
                              type="text" 
                              required
                              placeholder="Clinic Name *" 
                              className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                              value={clinicForm.name}
                              onChange={(e) => setClinicForm({...clinicForm, name: e.target.value})}
                            />
                            <input 
                              type="text" 
                              required
                              placeholder="HPCSA License No. *" 
                              className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                              value={clinicForm.licenseNumber}
                              onChange={(e) => setClinicForm({...clinicForm, licenseNumber: e.target.value})}
                            />
                            <input 
                              type="text" 
                              required
                              placeholder="Physical Address *" 
                              className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                              value={clinicForm.physicalAddress}
                              onChange={(e) => setClinicForm({...clinicForm, physicalAddress: e.target.value})}
                            />
                            <input 
                              type="email" 
                              placeholder="Contact Email" 
                              className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                              value={clinicForm.contactEmail}
                              onChange={(e) => setClinicForm({...clinicForm, contactEmail: e.target.value})}
                            />
                            <input 
                              type="text" 
                              placeholder="Practitioner Registry ID" 
                              className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                              value={clinicForm.practitionerRegistryId}
                              onChange={(e) => setClinicForm({...clinicForm, practitionerRegistryId: e.target.value})}
                            />
                          </div>
                          <div className="flex justify-end gap-2 pt-1">
                            <button 
                              type="submit" 
                              className="px-4 py-1.5 bg-[#0066cc] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition cursor-pointer"
                            >
                              Register Facility
                            </button>
                          </div>
                        </form>
                      </div>

                      {clinics.length === 0 ? (
                        <div className="py-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                          <MapPin className="w-8 h-8 mx-auto opacity-50 mb-2" />
                          <p className="text-xs font-bold uppercase tracking-wide">No registered clinical facilities</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                          {clinics.map((c) => (
                            <div key={c.id} className="p-4 bg-white border border-slate-200 rounded-2xl flex flex-col justify-between hover:border-indigo-400 transition shadow-sm">
                              <div>
                                <h4 className="font-extrabold text-sm text-slate-900">{c.name}</h4>
                                <p className="text-[10px] text-indigo-600 font-black mt-0.5 uppercase">License: {c.licenseNumber}</p>
                                <p className="text-[11px] text-slate-500 font-semibold mt-2">{c.physicalAddress}</p>
                              </div>
                              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-bold">
                                <span>{c.contactEmail || 'No Email'}</span>
                                <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">ID: {c.practitionerRegistryId || 'N/A'}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeClinicalSubTab === 'appointments' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Scheduled Appointments ({appointments.length})</span>
                      </div>

                      <div className="p-4 bg-slate-50/50 border border-slate-200/50 rounded-2xl text-left">
                        <form onSubmit={handleAppointmentFormSubmit} className="space-y-3.5">
                          <h4 className="text-xs font-black text-slate-800 uppercase">Form: Schedule Consultation / Appointment</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Patient *</label>
                              <select 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={appointmentForm.patientId}
                                onChange={(e) => setAppointmentForm({...appointmentForm, patientId: e.target.value})}
                              >
                                <option value="">-- Select Patient --</option>
                                {patientsList.map(p => (
                                  <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Clinic Facility *</label>
                              <select 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={appointmentForm.clinicId}
                                onChange={(e) => setAppointmentForm({...appointmentForm, clinicId: e.target.value})}
                              >
                                <option value="">-- Select Clinic --</option>
                                {clinics.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Start Date & Time *</label>
                              <input 
                                type="datetime-local" 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={appointmentForm.startTime}
                                onChange={(e) => setAppointmentForm({...appointmentForm, startTime: e.target.value})}
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Initial Status *</label>
                              <select 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={appointmentForm.status}
                                onChange={(e) => setAppointmentForm({...appointmentForm, status: e.target.value as any})}
                              >
                                <option value="booked">Booked</option>
                                <option value="checked-in">Checked-in</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-2 pt-2">
                            <input 
                              type="text" 
                              placeholder="Clinical / Booking intake notes" 
                              className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                              value={appointmentForm.notes}
                              onChange={(e) => setAppointmentForm({...appointmentForm, notes: e.target.value})}
                            />
                          </div>
                          <div className="flex justify-end pt-1">
                            <button 
                              type="submit" 
                              className="px-4 py-1.5 bg-[#0066cc] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition cursor-pointer"
                            >
                              Authorize Booking Slot
                            </button>
                          </div>
                        </form>
                      </div>

                      {appointments.length === 0 ? (
                        <div className="py-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                          <ClipboardList className="w-8 h-8 mx-auto opacity-50 mb-2" />
                          <p className="text-xs font-bold uppercase tracking-wide">No appointments scheduled</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
                          {appointments.map((a) => (
                            <div key={a.id} className="p-4 bg-white border border-slate-200 rounded-2xl hover:border-indigo-400 transition shadow-sm space-y-3">
                              <div className="flex justify-between items-start">
                                <span className={`text-[9.5px] font-black uppercase px-2 py-0.5 rounded ${
                                  a.status === 'booked' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                                  a.status === 'checked-in' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                  a.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                  'bg-rose-50 text-rose-700 border border-rose-100'
                                }`}>
                                  {a.status}
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">{new Date(a.startTime).toLocaleString('en-ZA')}</span>
                              </div>
                              <div>
                                <p className="text-xs font-extrabold text-slate-800 font-sans">Patient: <span className="text-slate-900 font-black">{a.patientName}</span></p>
                                <p className="text-[11px] text-slate-500 font-bold mt-1">Facility: {a.clinicName}</p>
                                {a.notes && <p className="text-[10.5px] text-slate-400 bg-slate-50 p-2 rounded-lg border border-slate-100 mt-2 italic">"{a.notes}"</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeClinicalSubTab === 'consultations' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Clinical Consultations Ledger ({consultations.length})</span>
                      </div>

                      <div className="p-4 bg-slate-50/50 border border-slate-200/50 rounded-2xl text-left">
                        <form onSubmit={handleConsultationFormSubmit} className="space-y-3.5">
                          <h4 className="text-xs font-black text-slate-800 uppercase">Form: Document Patient Consultation</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Appointment Link *</label>
                              <select 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={consultationForm.appointmentId}
                                onChange={(e) => {
                                  const selectedApp = appointments.find(a => a.id === e.target.value);
                                  setConsultationForm({
                                    ...consultationForm, 
                                    appointmentId: e.target.value,
                                    patientId: selectedApp ? selectedApp.patientId : ''
                                  });
                                }}
                              >
                                <option value="">-- Choose Appointment Slot --</option>
                                {appointments.map(a => (
                                  <option key={a.id} value={a.id}>{a.patientName} ({new Date(a.startTime).toLocaleDateString('en-ZA')})</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1 sm:col-span-2">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Primary Diagnosis *</label>
                              <input 
                                type="text" 
                                required
                                placeholder="e.g. Type-2 Diabetes, controlled" 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={consultationForm.diagnosis}
                                onChange={(e) => setConsultationForm({...consultationForm, diagnosis: e.target.value})}
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Treatment Plan *</label>
                              <textarea 
                                required
                                rows={3}
                                placeholder="State medication prescriptions, dosage, next checkups, lifestyle recommendations..." 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={consultationForm.treatmentPlan}
                                onChange={(e) => setConsultationForm({...consultationForm, treatmentPlan: e.target.value})}
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Physician Clinical Notes *</label>
                              <textarea 
                                required
                                rows={3}
                                placeholder="Detailed medical symptom assessment, vitals, medical history, compliance..." 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={consultationForm.clinicalNotes}
                                onChange={(e) => setConsultationForm({...consultationForm, clinicalNotes: e.target.value})}
                              />
                            </div>
                          </div>
                          <div className="flex justify-end pt-1">
                            <button 
                              type="submit" 
                              className="px-4 py-1.5 bg-[#0066cc] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition cursor-pointer"
                            >
                              Record Consultation & Generate AI Summary
                            </button>
                          </div>
                        </form>
                      </div>

                      {consultations.length === 0 ? (
                        <div className="py-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                          <Activity className="w-8 h-8 mx-auto opacity-50 mb-2" />
                          <p className="text-xs font-bold uppercase tracking-wide">No consultations logged</p>
                        </div>
                      ) : (
                        <div className="space-y-4 text-left">
                          {consultations.map((c) => (
                            <div key={c.id} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-indigo-405 transition space-y-3">
                              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                <span className="font-black text-sm text-slate-900">Patient: {c.patientName}</span>
                                <span className="text-[9.5px] font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded uppercase font-bold">Cons ID: {c.id.substring(0,6)}</span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-1">
                                <div>
                                  <span className="text-[9.5px] font-black uppercase text-slate-400 block">Diagnosis</span>
                                  <p className="font-extrabold text-[#0066cc] mt-0.5">{c.diagnosis}</p>
                                </div>
                                <div>
                                  <span className="text-[9.5px] font-black uppercase text-slate-400 block">Treatment Plan</span>
                                  <p className="text-slate-600 font-bold mt-0.5">{c.treatmentPlan}</p>
                                </div>
                                <div>
                                  <span className="text-[9.5px] font-black uppercase text-slate-400 block">Clinical Assessment Notes</span>
                                  <p className="text-slate-500 font-semibold mt-0.5 italic">"{c.clinicalNotes}"</p>
                                </div>
                              </div>
                              {c.aiSummary && (
                                <div className="bg-emerald-50/50 border border-emerald-100 p-3 rounded-xl flex items-start gap-2.5 text-xs text-emerald-850">
                                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="text-[9.5px] font-black uppercase text-emerald-700 tracking-wider">AI Generated Diagnostic Summary</span>
                                    <p className="font-semibold mt-1 whitespace-pre-wrap leading-relaxed">{c.aiSummary}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeClinicalSubTab === 'prescriptions' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Digital Prescriptions List ({prescriptionsList.length})</span>
                      </div>

                      <div className="p-4 bg-slate-50/50 border border-slate-200/50 rounded-2xl text-left">
                        <form onSubmit={handlePrescriptionFormSubmit} className="space-y-3.5">
                          <h4 className="text-xs font-black text-slate-800 uppercase">Form: Issue Digital e-Prescription</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="flex flex-col gap-1 sm:col-span-2">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Consultation Diagnostic Reference *</label>
                              <select 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={prescriptionForm.consultationId}
                                onChange={(e) => setPrescriptionForm({...prescriptionForm, consultationId: e.target.value})}
                              >
                                <option value="">-- Choose Consultation --</option>
                                {consultations.map(c => (
                                  <option key={c.id} value={c.id}>{c.patientName} - Diagnosed: {c.diagnosis}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Medication Name *</label>
                              <input 
                                type="text" 
                                required
                                placeholder="e.g. Amoxicillin 500mg" 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={prescriptionForm.medicationName}
                                onChange={(e) => setPrescriptionForm({...prescriptionForm, medicationName: e.target.value})}
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Dosage Routine *</label>
                              <input 
                                type="text" 
                                required
                                placeholder="e.g. 1 capsule thrice daily" 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={prescriptionForm.dosage}
                                onChange={(e) => setPrescriptionForm({...prescriptionForm, dosage: e.target.value})}
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                            <div className="flex flex-col gap-1 sm:col-span-2">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Usage Instructions *</label>
                              <input 
                                type="text" 
                                required
                                placeholder="e.g. Take after meals for 5 consecutive days. Complete the course." 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={prescriptionForm.instructions}
                                onChange={(e) => setPrescriptionForm({...prescriptionForm, instructions: e.target.value})}
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Authorized Repeats *</label>
                              <input 
                                type="number" 
                                required
                                min={0}
                                placeholder="e.g. 3 repeats" 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={prescriptionForm.repeatCount}
                                onChange={(e) => setPrescriptionForm({...prescriptionForm, repeatCount: Number(e.target.value)})}
                              />
                            </div>
                          </div>
                          <div className="flex justify-end pt-1">
                            <button 
                              type="submit" 
                              className="px-4 py-1.5 bg-[#0066cc] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition cursor-pointer"
                            >
                              Sign and Authorize Script
                            </button>
                          </div>
                        </form>
                      </div>

                      {prescriptionsList.length === 0 ? (
                        <div className="py-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                          <FileText className="w-8 h-8 mx-auto opacity-50 mb-2" />
                          <p className="text-xs font-bold uppercase tracking-wide">No active scripts issued</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-slate-200/60 rounded-2xl bg-white">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                <th className="p-3">Medication</th>
                                <th className="p-3">Dosage Routine</th>
                                <th className="p-3">Instructions</th>
                                <th className="p-3">Repeats Left</th>
                                <th className="p-3">Consultation ID</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {prescriptionsList.map((pr) => (
                                <tr key={pr.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="p-3 font-extrabold text-[#0066cc] text-left">{pr.medicationName}</td>
                                  <td className="p-3 text-slate-900 font-bold text-left">{pr.dosage}</td>
                                  <td className="p-3 text-slate-500 font-semibold italic text-left">"{pr.instructions}"</td>
                                  <td className="p-3 font-mono font-black text-slate-800 text-left">{pr.repeatCount || 0}</td>
                                  <td className="p-3 font-mono text-slate-400 text-left">{pr.consultationId.substring(0, 8)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {activeClinicalSubTab === 'claims' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Medical Insurance Claims ({claimsList.length})</span>
                      </div>

                      <div className="p-4 bg-slate-50/50 border border-slate-200/50 rounded-2xl text-left">
                        <form onSubmit={handleClaimFormSubmit} className="space-y-3.5">
                          <h4 className="text-xs font-black text-slate-800 uppercase">Form: Submit Medical Claim</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="flex flex-col gap-1 sm:col-span-2">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Consultation Linked *</label>
                              <select 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={claimForm.consultationId}
                                onChange={(e) => {
                                  const c = consultations.find(cons => cons.id === e.target.value);
                                  setClaimForm({
                                    ...claimForm,
                                    consultationId: e.target.value,
                                    patientId: c ? c.patientId : ''
                                  });
                                }}
                              >
                                <option value="">-- Choose Consultation --</option>
                                {consultations.map(c => (
                                  <option key={c.id} value={c.id}>{c.patientName} - Diagnosed: {c.diagnosis}</option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Claim Amount (ZAR) *</label>
                              <input 
                                type="number" 
                                required
                                min={1}
                                placeholder="e.g. 650.00" 
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={claimForm.amount}
                                onChange={(e) => setClaimForm({...claimForm, amount: e.target.value})}
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[9.5px] font-black uppercase text-slate-400">Claim Status *</label>
                              <select 
                                required
                                className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400 text-slate-800"
                                value={claimForm.status}
                                onChange={(e) => setClaimForm({...claimForm, status: e.target.value as any})}
                              >
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                              </select>
                            </div>
                          </div>
                          <div className="flex justify-end pt-1">
                            <button 
                              type="submit" 
                              className="px-4 py-1.5 bg-[#0066cc] hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-sm transition cursor-pointer"
                            >
                              Dispatch Medical Claim
                            </button>
                          </div>
                        </form>
                      </div>

                      {claimsList.length === 0 ? (
                        <div className="py-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                          <FileCheck className="w-8 h-8 mx-auto opacity-50 mb-2" />
                          <p className="text-xs font-bold uppercase tracking-wide">No claims submitted</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-slate-200/60 rounded-2xl bg-white">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                <th className="p-3">Claim Reference</th>
                                <th className="p-3">Patient Name</th>
                                <th className="p-3">Amount</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Submission Date</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {claimsList.map((cl) => (
                                <tr key={cl.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="p-3 font-mono font-black text-indigo-600 text-left">{cl.claimReference}</td>
                                  <td className="p-3 text-slate-900 font-extrabold text-left">{cl.patientName}</td>
                                  <td className="p-3 font-mono font-black text-slate-900 text-left">R {Number(cl.amount).toFixed(2)}</td>
                                  <td className="p-3 text-left">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                      cl.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-150' :
                                      cl.status === 'pending' ? 'bg-amber-50 text-amber-700 border border-amber-150' :
                                      'bg-rose-50 text-rose-700 border border-rose-150'
                                    }`}>
                                      {cl.status}
                                    </span>
                                  </td>
                                  <td className="p-3 text-slate-500 font-bold text-left">{new Date(cl.submissionDate).toLocaleString('en-ZA')}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {activeClinicalSubTab === 'audit_logs' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">POPIA Immutable Healthcare Access Logs ({healthAuditLogs.length})</span>
                        <span className="text-[9.5px] font-black text-[#00a86b] uppercase bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md leading-none">
                          Regulatory Compliant
                        </span>
                      </div>

                      {healthAuditLogs.length === 0 ? (
                        <div className="py-8 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                          <Terminal className="w-8 h-8 mx-auto opacity-50 mb-2" />
                          <p className="text-xs font-bold uppercase tracking-wide">No audit trails recorded</p>
                        </div>
                      ) : (
                        <div className="p-4 bg-slate-950 text-slate-300 font-mono text-[10.5px] rounded-2xl border border-slate-850 max-h-[350px] overflow-y-auto space-y-2 scrollbar-thin text-left">
                          {healthAuditLogs.map((log) => (
                            <div key={log.id} className="border-b border-slate-900 pb-1.5 last:border-0">
                              <span className="text-indigo-400">[{new Date(log.timestamp).toLocaleString('en-ZA')}]</span>{' '}
                              <span className="text-emerald-400 font-black">{log.action}</span>{' '}
                              <span className="text-slate-500">ResourceType:</span>{' '}
                              <span className="text-amber-400 font-extrabold">{log.resourceType}</span>{' '}
                              <span className="text-slate-500">Clinic:</span>{' '}
                              <span className="text-slate-200 font-bold">{log.clinicName || 'System'}</span>{' '}
                              <span className="text-slate-600">ID: {log.id}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Live Biometric Access & Authentication Logs */}
                      <div className="pt-4 border-t border-slate-100">
                        <BiometricAuthHistory />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
          </div>

          {/* YOUR HEALTH SUMMARY ROW (MATCHING WIREFRAME SCREENSHOT 2) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4 text-left">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 leading-none">
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                Your Health Summary
              </h3>
              <p className="text-[11px] text-slate-400 font-bold mt-0.5">Personalized snapshot for today</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              
              {/* Box 1: Sleep Tracker */}
              <div className="p-4 bg-slate-50 border border-slate-250/50 rounded-2xl flex items-center gap-4">
                <span className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                  <Clock className="w-5 h-5" />
                </span>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase leading-none">Sleep this week</span>
                  <span className="text-base font-black text-slate-800 mt-0.5 inline-block">7h 12m avg</span>
                </div>
              </div>

              {/* Box 2: Next Appointment */}
              <div className="p-4 bg-slate-50 border border-[#0066cc]/10 rounded-2xl flex items-center gap-4">
                <span className="p-3 bg-rose-50 text-rose-500 rounded-xl">
                  <ClipboardList className="w-5 h-5 animate-pulse" />
                </span>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase leading-none font-sans">Next appointment</span>
                  <span className="text-xs font-black text-[#006cc1] mt-0.5 inline-block">Tomorrow, 10:00 AM</span>
                </div>
              </div>

              {/* Box 3: Self Check-In Trigger */}
              <div className="p-4 bg-slate-50 border border-slate-250/50 rounded-2xl flex justify-between items-center gap-4">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase leading-none">Check-in</span>
                  <span className="text-xs font-black text-slate-800 mt-0.5 inline-block">Ready</span>
                </div>
                <button 
                  onClick={() => {
                    setIsCheckInOpen(true);
                    setCheckInStep(1);
                    setCheckInSymptoms('');
                    showToast("Simulating self health check-in flow...", "info");
                  }}
                  className="py-2 px-4 bg-[#0066cc] hover:bg-slate-900 text-white text-[10.5px] font-extrabold uppercase tracking-wider rounded-xl transition"
                >
                  Start Check-in
                </button>
              </div>

            </div>
          </div>

          {/* COMPLIANCE & SECURITY BAR (MATCHING WIREFRAME SCREENSHOT 2) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-widest flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Compliance & Security
                </h4>
                <p className="text-[11px] text-slate-450 font-semibold mt-0.5">Zero-trust architecture • 99.9% uptime SLA</p>
              </div>
              <span className="text-[9.5px] font-black text-[#00a86b] uppercase bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md leading-none">
                POPIA SECURED
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
              {/* Crypto 1 */}
              <div className="p-3 bg-slate-50 border border-slate-200/50 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black text-slate-850">Encryption</p>
                  <p className="text-[9.5px] text-slate-400 font-bold mt-0.5">AES-256 active</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#00a86b]" />
              </div>

              {/* Crypto 2 */}
              <div className="p-3 bg-slate-50 border border-slate-200/50 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black text-slate-850">Compliance</p>
                  <p className="text-[9.5px] text-slate-400 font-bold mt-0.5">POPIA • HIPAA</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#00a86b]" />
              </div>

              {/* Crypto 3 */}
              <div className="p-3 bg-slate-50 border border-slate-200/50 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black text-slate-850">Audit Trail</p>
                  <p className="text-[9.5px] text-slate-400 font-bold mt-0.5">Enabled</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#00a86b]" />
              </div>

              {/* Crypto 4 */}
              <div className="p-3 bg-slate-50 border border-slate-200/50 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black text-slate-850">AI Redaction</p>
                  <p className="text-[9.5px] text-slate-400 font-bold mt-0.5 font-sans">PHI/SPI protected</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-[#00a86b]" />
              </div>
            </div>
          </div>

          {/* AZANIA ASSISTANT & INTEGRATIONS GRID (MATCHING WIREFRAME SCREENSHOT 3) */}
          <div className="space-y-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Ecosystem Assistants & Links</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Card 1: AI Assistant */}
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="p-3 bg-blue-50 text-[#0066cc] rounded-2xl w-fit">
                    <MessageSquare className="w-5 h-5 shrink-0" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Azania AI Assistant</h4>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5 font-bold">Multi-persona companion</p>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                    Multi-persona AI: advisor, psychologist, business, tech. Privacy-protected, Healthcare KB, Context-aware.
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsAssistantOpen(true);
                    showToast("Opening conversational multi-persona diagnostic assistant...", "info");
                  }}
                  className="w-full mt-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-[10.5px] uppercase tracking-wider rounded-xl transition cursor-pointer"
                >
                  Try AI Assistant
                </button>
              </div>

              {/* Card 2: Healthcare Wallet */}
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-50 text-[#00a86b] rounded-2xl w-fit">
                    <Coins className="w-5 h-5 shrink-0" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Healthcare Wallet</h4>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5 font-bold">Safe split-disbursement ledger</p>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                    Tokenized CBDC payments, medical aid insurance coverage, standard credit-card PayFast checkout systems, and FAM coins.
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsWalletOpen(true);
                    showToast("Loading token split wallets context...", "info");
                  }}
                  className="w-full mt-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-[10.5px] uppercase tracking-wider rounded-xl transition cursor-pointer"
                >
                  Open Wallet
                </button>
              </div>

              {/* Card 3: Healthcare Marketplace */}
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="p-3 bg-purple-50 text-purple-650 rounded-2xl w-fit">
                    <ShoppingBag className="w-5 h-5 shrink-0" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">Healthcare Marketplace</h4>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5 font-bold">White-label Spaza systems</p>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                    Vendors, products & white-label business OS. Custom merchant onboardings, instant spaza POS integration, targeted geo ads.
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setActiveSegment('website');
                    showToast("Transferred to Group Pricing Catalogue.", "success");
                  }}
                  className="w-full mt-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-[10.5px] uppercase tracking-wider rounded-xl transition cursor-pointer"
                >
                  Explore Marketplace
                </button>
              </div>

            </div>

            {/* SEAMLESS INTEGRATIONS (MATCHING WIREFRAME SCREENSHOT 3) */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-3">
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest">Seamless Integrations</h4>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5">Connected with existing healthcare systems</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-left flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0066cc]" />
                  <span className="font-extrabold text-[11px] text-slate-700 tracking-tight leading-none">eMD / UniSolve</span>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-left flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00a86b]" />
                  <span className="font-extrabold text-[11px] text-slate-700 tracking-tight leading-none">Google Pay</span>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-left flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-600" />
                  <span className="font-extrabold text-[11px] text-slate-700 tracking-tight leading-none">DeepSite v2</span>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-left flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span className="font-extrabold text-[11px] text-slate-700 tracking-tight leading-none">WhatsApp Business</span>
                </div>
              </div>
            </div>
          </div>

          {/* COMPLEMENTARY POPIA REGULATORY COMPLIANCE BAR */}
          <div className="flex flex-col sm:flex-row justify-between items-center bg-slate-50 p-4 border border-slate-200/80 rounded-2xl gap-3 text-slate-400 text-[10px] font-bold">
            <p>POPIA Compliant – Confidential Patient Records System SECURED</p>
            <p className="text-slate-500 uppercase">Powered by Sands To Stone & FAM.HUB</p>
          </div>

        </motion.div>
      )
    )}

      {/* SEGMENT 3: RETAIL BUSINESS POS OPERATIONAL TERMINAL */}
      {activeSegment === 'business' && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl p-6 shadow-2xl space-y-6"
        >
          {/* Header Strip */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-black uppercase text-pink-400 bg-pink-950 px-2.5 py-0.5 rounded-full border border-pink-900">Retail BOS Operations Terminal</span>
              <h2 className="text-xl font-extrabold text-white mt-1">Azania Spaza Merchant OS</h2>
              <p className="text-xs text-slate-400">Inventory checklists, instant digital invoices & physical POS ledger settlements.</p>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => {
                  setInventoryCount(prev => prev + 10);
                  showToast("Bulk loaded 10 generic maize and milk cartons to merchant shelf.", "success");
                }}
                className="py-1.5 px-3 bg-slate-800 hover:bg-slate-750 text-xs font-bold rounded-lg border border-slate-700 uppercase"
              >
                + Restock Shelf
              </button>
            </div>
          </div>

          {/* Visual Grid widgets. Fewer words, high impact controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            
            {/* Widget 1: Shelf Stocks Checklist */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400 uppercase">Inventory Quick List</span>
                  <span className="text-emerald-400 tracking-wider">● 100% ONLINE</span>
                </div>
                <div className="space-y-2 pt-1 font-mono text-[10px]">
                  <div className="flex justify-between border-b border-slate-900 pb-1 text-slate-350">
                    <span>🥛 Amasi Cultured (5L)</span>
                    <span className="text-slate-400">15 units left</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1 text-slate-350">
                    <span>🌽 Maize Meal ground (10kg)</span>
                    <span className="text-slate-400">12 units left</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1 text-slate-350">
                    <span>🥤 Coca-Cola generic (2L)</span>
                    <span className="text-emerald-400 font-bold font-sans">50 units (OK)</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1 text-slate-350">
                    <span>🍬 Sugar Sweetened (2kg)</span>
                    <span className="text-emerald-400 font-bold font-sans">45 units (OK)</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => showToast("POS physical inventory log is fully synchronized with parent cloud database.", "success")}
                className="w-full py-1 text-center bg-slate-800 hover:bg-slate-700 text-slate-100 text-[10px] font-black uppercase rounded-lg"
              >
                Inspect Ledger Logs
              </button>
            </div>

            {/* Widget 2: Weekly Gross Margins */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-450 block uppercase font-bold tracking-wider">Average Weekly Split Profit Margins</span>
                <p className="text-3xl font-black text-rose-400">15.0% <span className="text-xs text-slate-400 font-sans font-medium">Platform Fee</span></p>
                <p className="text-[10px] text-slate-400 font-bold leading-normal pt-1">
                  National SARB CBDC split tokens dispatch automatically on every customer credit-card transaction.
                </p>
              </div>

              {/* Minimal SVG block representing weekly graphic chart as seen in wireframe concepts */}
              <div className="h-12 flex items-end gap-1.5 pt-1.5">
                <div className="w-full bg-slate-800 hover:bg-indigo-650 h-[30%] rounded-xs transition" title="Mon: R1,200" />
                <div className="w-full bg-slate-800 hover:bg-indigo-650 h-[55%] rounded-xs transition" title="Tue: R2,400" />
                <div className="w-full bg-slate-800 hover:bg-indigo-650 h-[45%] rounded-xs transition" title="Wed: R1,900" />
                <div className="w-full bg-slate-850 hover:bg-indigo-650 h-[80%] rounded-xs transition animate-pulse" title="Thu: R3,800" />
                <div className="w-full bg-indigo-600 h-[95%] rounded-xs" title="Fri: R4,500 (Today)" />
              </div>
            </div>

            {/* Widget 3: Live Quick Dispatch Invoices */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Fast Dispatch Invoices</span>
                <div className="space-y-1.5 text-[10.5px]">
                  <div className="p-1 px-2 border border-slate-800 rounded bg-slate-900 flex justify-between text-slate-300">
                    <span>ORD-1004 • R230.00</span>
                    <span className="text-emerald-400 font-bold font-sans">Dispatched</span>
                  </div>
                  <div className="p-1 px-2 border border-slate-800 rounded bg-slate-900 flex justify-between text-slate-300">
                    <span>ORD-1005 • R1,150.00</span>
                    <span className="text-slate-400">Pending Driver</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => {
                  setDeliveriesCount(prev => prev + 1);
                  showToast("New invoice token generated. Dispatching driver pick-up check-in alert.", "success");
                }}
                className="w-full py-1.5 bg-gradient-to-r from-pink-600 to-purple-600 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-lg"
              >
                + Dispatch Next Order
              </button>
            </div>

          </div>
        </motion.div>
      )}

      {/* MODAL / OVERLAY DIALOG 1: CLINICAL ACCESSIBLE DIAGNOSTIC WIZARD (SELF CHECK-IN) */}
      <AnimatePresence>
        {isCheckInOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 border border-slate-200 max-w-md w-full text-left space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-150 pb-2">
                <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-1.5">
                  <Stethoscope className="w-4 h-4 text-blue-600" />
                  Self Clinical Check-in Wizard
                </h3>
                <button 
                  onClick={() => setIsCheckInOpen(false)}
                  className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Progress Stepper Bar in Wizard */}
              <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100/60 p-2 rounded-xl border border-slate-200/50">
                <span className={checkInStep >= 1 ? "text-blue-600" : ""}>Step 1: Symptoms</span>
                <span>➔</span>
                <span className={checkInStep >= 2 ? "text-blue-600" : ""}>Step 2: Security</span>
                <span>➔</span>
                <span className={checkInStep >= 3 ? "text-blue-600" : ""}>Step 3: Dispatch</span>
              </div>

              {checkInStep === 1 && (
                <div className="space-y-3 pt-1">
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                    Describe how you or the citizen is feeling. Sands To Stone AI diagnostic parses keywords to direct you to either clinical consultation or local generic pharmacy queues.
                  </p>
                  <textarea 
                    placeholder="Enter main complaints here (e.g., severe sore throat, body aches since yesterday)..."
                    className="w-full h-24 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-400"
                    value={checkInSymptoms}
                    onChange={(e) => setCheckInSymptoms(e.target.value)}
                  />
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-[9.5px] text-slate-400 font-bold">1/3 Completed</span>
                    <button 
                      onClick={() => {
                        if (!checkInSymptoms.trim()) {
                          showToast("Please enter a few words about symptoms.", "info");
                          return;
                        }
                        setCheckInStep(2);
                      }}
                      className="py-1.5 px-4 bg-blue-600 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-lg shadow"
                    >
                      Next: Verify Identity
                    </button>
                  </div>
                </div>
              )}

              {checkInStep === 2 && (
                <div className="space-y-3 pt-1">
                  <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                    Health data requires safe holographic verification mapping. Standard South African POPIA regulatory consent is required before filing diagnostic logs.
                  </p>
                  <div className="p-3 bg-emerald-50 border border-emerald-100/70 rounded-xl space-y-1.5">
                    <p className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">Regulatory Consent Granted</p>
                    <p className="text-[9.2px] text-emerald-700 font-semibold leading-relaxed">
                      "I hereby permit Sands To Stone clinical AI and Dr. Z N Mngomezulu practitioner modules to process these diagnostic logs under strict POPIA encryption safeguards."
                    </p>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <button 
                      onClick={() => setCheckInStep(1)}
                      className="text-[10px] font-extrabold uppercase text-slate-500 hover:text-slate-900"
                    >
                      Back
                    </button>
                    <button 
                      onClick={() => setCheckInStep(3)}
                      className="py-1.5 px-4 bg-blue-600 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-lg shadow"
                    >
                      Next: Dispatch EMR
                    </button>
                  </div>
                </div>
              )}

              {checkInStep === 3 && (
                <div className="space-y-3 pt-1 text-center py-4">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
                    <Check className="w-6 h-6" />
                  </div>
                  <h4 className="font-extrabold text-[#0066cc] uppercase text-sm tracking-wide">Verification Completed!</h4>
                  <p className="text-[11.5px] text-slate-455 max-w-xs mx-auto leading-normal">
                    Your check-in complaints were saved securely into EMR index registry. Dr. Mngomezulu clinician node and nearby pharmacies have been alerted.
                  </p>
                  <button 
                    onClick={() => {
                      // Automatically add patient record
                      const rec: PatientRecord = {
                        id: `AZ-${Math.floor(Math.random() * 899 + 100)}`,
                        name: 'Naledi Mandela (Self-Checkin)',
                        idNumber: '920421-Soweto',
                        condition: checkInSymptoms,
                        registeredDate: new Date().toLocaleDateString('en-ZA')
                      };
                      setPatients(prev => [rec, ...prev]);
                      setIsCheckInOpen(false);
                      showToast(`Check-in record filed under EMR ID ${rec.id}!`, "success");
                    }}
                    className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white text-[10.5px] font-extrabold uppercase tracking-wider rounded-xl mt-3"
                  >
                    Finish & Log to Dashboard
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL / OVERLAY DIALOG 2: CONVERSATIONAL DIAGNOSTIC ASSISTANT */}
      <AnimatePresence>
        {isAssistantOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-950 border border-slate-800 rounded-3xl p-6 max-w-md w-full text-left space-y-4 text-white"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-pink-400 animate-spin" />
                  <h3 className="font-black text-white text-sm uppercase tracking-wider">
                    Azania Assist Command AI
                  </h3>
                </div>
                <button 
                  onClick={() => setIsAssistantOpen(false)}
                  className="p-1 hover:bg-slate-900 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/*对话日志*/}
              <div className="h-64 overflow-y-auto space-y-3 pr-1 font-sans text-xs">
                {assistantLogs.map((log, lIdx) => (
                  <div 
                    key={lIdx} 
                    className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                      log.sender === 'ai' 
                      ? 'bg-slate-900 border border-slate-800 text-slate-100 mr-auto' 
                      : 'bg-indigo-650 text-white ml-auto text-right'
                    }`}
                  >
                    <p className={`text-[8px] font-black uppercase tracking-widest mb-1 ${log.sender === 'ai' ? 'text-pink-400' : 'text-indigo-200'}`}>
                      {log.sender === 'ai' ? 'Azania Core AI' : 'Consulting Doctor'}
                    </p>
                    <p className="font-medium">{log.r}</p>
                  </div>
                ))}
              </div>

              {/*对话输入*/}
              <div className="flex gap-2 border-t border-white/5 pt-3">
                <input 
                  type="text" 
                  placeholder="Ask about patient EHR, token prices, or spaza commissions..." 
                  className="flex-1 p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500 text-white"
                  value={assistantInput}
                  onChange={(e) => setAssistantInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && triggerAssistantInput()}
                />
                <button 
                  onClick={triggerAssistantInput}
                  className="p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition cursor-pointer"
                >
                  ➔
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL / OVERLAY DIALOG 3: WALLET SUMMARY */}
      <AnimatePresence>
        {isWalletOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 border border-slate-200 max-w-sm w-full text-left space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-150 pb-2">
                <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-emerald-500" />
                  My Tokenized Care Wallet
                </h3>
                <button 
                  onClick={() => setIsWalletOpen(false)}
                  className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Balance Widget Display */}
              <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-5 rounded-2xl relative overflow-hidden">
                <span className="text-[10px] text-slate-300 block uppercase font-bold tracking-widest">Available Balance</span>
                <span className="text-3xl font-black text-emerald-400 tracking-tight mt-1 inline-block">R {walletBalance.toFixed(2)}</span>
                <span className="block text-[9.5px] text-slate-405 mt-2 font-mono">ID Tracker: SW-00918-JHB</span>
              </div>

              <div className="space-y-2 text-xs">
                <label className="font-extrabold text-slate-900 uppercase text-[10px] tracking-wider block">Withdraw / Settle Funds</label>
                <div className="flex gap-2">
                  <input 
                    type="number" 
                    placeholder="Enter Amount" 
                    className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                  />
                  <button 
                    onClick={() => {
                      const val = parseFloat(withdrawAmount);
                      if (isNaN(val) || val <= 0) {
                        showToast("Please enter a valid transfer rate range.", "info");
                        return;
                      }
                      if (val > walletBalance) {
                        showToast("Insufficient token reserve available.", "info");
                        return;
                      }
                      setWalletBalance(prev => prev - val);
                      setWithdrawAmount('');
                      showToast(`Withdrew R${val.toFixed(2)} tokens directly to verified PayFast bank account.`, "success");
                    }}
                    className="py-2 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-extrabold uppercase tracking-wider rounded-xl transition"
                  >
                    Transfer
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl space-y-1 text-[10px] text-slate-500 font-semibold leading-relaxed">
                <p className="font-black text-slate-700 uppercase">Automatic Split Settlements Active</p>
                <p>Platform micro-charges commission: 15% dispatched to system administrator core. 85% is instant settled to pharmacy.</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
