import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, Clock, User, Mail, Phone, Stethoscope, 
  FileText, CheckCircle2, X, RefreshCw, Sparkles, AlertCircle,
  WifiOff, Trash2, Download, MessageSquare, Send
} from 'lucide-react';
import { triggerAppointmentWorkflow, AppointmentPayload } from '../../services/workflow';
import { useAuth } from '../../hooks/useAuth';

export interface PendingAppointment extends AppointmentPayload {
  id: string;
  errorMessage?: string;
  retryCount?: number;
}

export const AppointmentBooker = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Dynamic Live State for local schedule demonstration
  const [scheduledCount, setScheduledCount] = useState(0);
  const [lastRequest, setLastRequest] = useState<AppointmentPayload | null>(null);

  // Offline Pending state
  const [pendingRequests, setPendingRequests] = useState<PendingAppointment[]>([]);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [isRetryingAll, setIsRetryingAll] = useState(false);
  
  // High-fidelity persistence for successful requests
  const [successfulAppointments, setSuccessfulAppointments] = useState<AppointmentPayload[]>([]);

  useEffect(() => {
    const loaded = localStorage.getItem('azania_pending_appointments');
    if (loaded) {
      try {
        setPendingRequests(JSON.parse(loaded));
      } catch (e) {
        console.error('Error parsing cached appointments:', e);
      }
    }

    const loadedSuccess = localStorage.getItem('azania_successful_appointments');
    if (loadedSuccess) {
      try {
        setSuccessfulAppointments(JSON.parse(loadedSuccess));
      } catch (e) {
        console.error('Error parsing successful appointments:', e);
      }
    } else {
      // Seed pre-populated successful appointments for demo/test visibility
      const initialSeed: AppointmentPayload[] = [
        {
          patient_name: 'Agnes Nelithindwe',
          patient_email: 'agnes.neli@azania.org',
          patient_phone: '+27 83 999 4444',
          doctor_name: 'Dr. Sarah Khumalo',
          appointment_date: new Date().toISOString().split('T')[0],
          appointment_time: '10:15',
          service_request: 'Chronic Illness Consultation',
          notes: 'Routine clinical checkup and sync with n8n workflow.',
          user_id: user?.uid || 'seed_patient_1',
          timestamp: new Date(Date.now() - 3600000).toISOString()
        },
        {
          patient_name: 'Sipho Zulu',
          patient_email: 'sipho@zulu.co.za',
          patient_phone: '+27 72 123 4567',
          doctor_name: 'Dr. Themba Zulu',
          appointment_date: new Date().toISOString().split('T')[0],
          appointment_time: '11:45',
          service_request: 'General Checkup',
          notes: 'Annual clinical diagnostics screening sync.',
          user_id: user?.uid || 'seed_patient_2',
          timestamp: new Date(Date.now() - 1800000).toISOString()
        }
      ];
      localStorage.setItem('azania_successful_appointments', JSON.stringify(initialSeed));
      setSuccessfulAppointments(initialSeed);
    }
  }, [user]);

  const saveSuccessfulAppointment = (app: AppointmentPayload) => {
    const loaded = localStorage.getItem('azania_successful_appointments');
    let current: AppointmentPayload[] = [];
    if (loaded) {
      try {
        current = JSON.parse(loaded);
      } catch (e) {
        console.error('Error loading succesful appointments:', e);
      }
    }
    const updated = [app, ...current];
    localStorage.setItem('azania_successful_appointments', JSON.stringify(updated));
    setSuccessfulAppointments(updated);
  };

  const exportToCSV = () => {
    if (successfulAppointments.length === 0) {
      alert('No successful appointments have been recorded to export.');
      return;
    }

    const headers = [
      'Patient Name',
      'Patient Email',
      'Patient Phone',
      'Doctor Name',
      'Appointment Date',
      'Appointment Time',
      'Service Request',
      'Notes',
      'User ID',
      'Timestamp'
    ];

    const escapeCSV = (value: any) => {
      if (value === undefined || value === null) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = successfulAppointments.map(app => [
      escapeCSV(app.patient_name),
      escapeCSV(app.patient_email),
      escapeCSV(app.patient_phone || ''),
      escapeCSV(app.doctor_name),
      escapeCSV(app.appointment_date),
      escapeCSV(app.appointment_time),
      escapeCSV(app.service_request || ''),
      escapeCSV(app.notes || ''),
      escapeCSV(app.user_id || ''),
      escapeCSV(app.timestamp)
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `azania_appointments_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Auto-retry background worker (syncs offline requests every 30 seconds when online with a max retry safeguard)
  useEffect(() => {
    const interval = setInterval(async () => {
      // 1. Check if the browser or platform is online
      if (!navigator.onLine) return;

      // 2. Safely read of latest state direct from localStorage to bypass react closure
      const loaded = localStorage.getItem('azania_pending_appointments');
      if (!loaded) return;

      let currentPending: PendingAppointment[] = [];
      try {
        currentPending = JSON.parse(loaded);
      } catch (e) {
        console.error('Auto-sync parsing failure:', e);
        return;
      }

      if (currentPending.length === 0) return;

      console.log(`[Auto-Sync] Background worker polling. Syncing ${currentPending.length} offline request(s)...`);
      
      const remainingPending = [...currentPending];
      let hasUpdates = false;
      const MAX_RETRIES = 5;

      for (const req of currentPending) {
        // Skip requests that have hit or exceeded max retries limit to prevent infinite loops
        const attempts = req.retryCount || 0;
        if (attempts >= MAX_RETRIES) {
          continue;
        }

        try {
          const payload: AppointmentPayload = {
            patient_name: req.patient_name,
            patient_email: req.patient_email,
            patient_phone: req.patient_phone,
            doctor_name: req.doctor_name,
            appointment_date: req.appointment_date,
            appointment_time: req.appointment_time,
            service_request: req.service_request,
            notes: req.notes,
            user_id: req.user_id,
            timestamp: req.timestamp
          };

          const result = await triggerAppointmentWorkflow(payload);
          if (result.status === 'success_fallback') {
            throw new Error('N8N cloud endpoint still unreachable');
          }

          // Success sync! Remove from queue.
          const idx = remainingPending.findIndex(item => item.id === req.id);
          if (idx > -1) {
            remainingPending.splice(idx, 1);
          }
          hasUpdates = true;
          setScheduledCount(prev => prev + 1);
          setLastRequest(payload);
          saveSuccessfulAppointment(payload);
          console.log(`[Auto-Sync] Successful background transmission for ${req.patient_name}`);
        } catch (err: any) {
          console.warn(`[Auto-Sync] Sync failed for pending ID ${req.id}:`, err);
          
          // Increment retry attempt counter on auto-failure
          const idx = remainingPending.findIndex(item => item.id === req.id);
          if (idx > -1) {
            remainingPending[idx] = {
              ...remainingPending[idx],
              retryCount: (remainingPending[idx].retryCount || 0) + 1,
              errorMessage: err?.message || 'Connecting to n8n failed'
            };
            hasUpdates = true;
          }
        }
      }

      if (hasUpdates) {
        localStorage.setItem('azania_pending_appointments', JSON.stringify(remainingPending));
        setPendingRequests(remainingPending);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const [formData, setFormData] = useState({
    patient_name: user?.displayName || '',
    patient_email: user?.email || '',
    patient_phone: '',
    doctor_name: 'Dr. Sarah Khumalo',
    appointment_date: new Date().toISOString().split('T')[0],
    appointment_time: '14:30',
    service_request: 'General Checkup',
    notes: ''
  });

  const doctors = [
    { name: 'Dr. Sarah Khumalo', specialty: 'General Practitioner & Family Health' },
    { name: 'Dr. Agnes Nelithindwe', specialty: 'Pediatric Care & Women\'s Health' },
    { name: 'Dr. Themba Zulu', specialty: 'Cardiovascular & Internal Medicine' },
    { name: 'Sr. Agnes Nelithindwe Nursing Service', specialty: 'Community & Nursing Services' }
  ];

  const services = [
    'General Checkup',
    'Telehealth Consultation',
    'Dentist Checkup',
    'Physiotherapy Session',
    'Pediatric Care',
    'Chronic Illness Consultation'
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleWhatsAppBooking = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();

    const dispatchPhone = '27821234567'; // Azania Dispatch Line
    const patientName = formData.patient_name || user?.displayName || 'Valued Patient / Client';
    const patientContact = formData.patient_phone || formData.patient_email || 'Not specified';
    const doctor = formData.doctor_name || 'Dr. Sarah Khumalo';
    const service = formData.service_request || 'General Checkup';
    const date = formData.appointment_date || new Date().toISOString().split('T')[0];
    const time = formData.appointment_time || '14:30';
    const notesStr = formData.notes ? `\n📝 *Notes/Symptoms:* ${formData.notes}` : '';

    const messageTemplate = 
      `*AZANIA MEDICAL & SERVICE GATE - APPOINTMENT / CALL-OUT QUOTE*\n` +
      `--------------------------------------\n` +
      `👤 *Patient Name:* ${patientName}\n` +
      `📞 *Contact:* ${patientContact}\n` +
      `🩺 *Practitioner:* ${doctor}\n` +
      `🛠️ *Service Requested:* ${service}\n` +
      `📅 *Preferred Date:* ${date} @ ${time}${notesStr}\n` +
      `--------------------------------------\n` +
      `Hello! I would like to request an appointment confirmation or a call-out fee quote for the above service. Please get back to me. Thank you!`;

    const cleanPhone = dispatchPhone.replace(/[^0-9]/g, '');
    const waDeepLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageTemplate)}`;

    window.open(waDeepLink, '_blank');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.patient_name || !formData.patient_email) {
      setErrorMessage('Please fill in required patient fields.');
      setSubmitStatus('error');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');

    const payload: AppointmentPayload = {
      ...formData,
      user_id: user?.uid || 'anonymous_explorer',
      timestamp: new Date().toISOString()
    };

    try {
      const result = await triggerAppointmentWorkflow(payload);
      const isFallback = result.status === 'success_fallback';
      
      const updatedPayload = {
        ...payload,
        isFallback
      };

      setSubmitStatus('success');
      setScheduledCount(prev => prev + 1);
      setLastRequest(updatedPayload);
      saveSuccessfulAppointment(updatedPayload);
      
      if (isFallback) {
        // Since it registered locally, we queue a background job so it auto-syncs when online
        const failedId = 'req_' + Date.now();
        const newPending: PendingAppointment = {
          ...updatedPayload,
          id: failedId,
          errorMessage: 'Offline fallback sync pending',
          retryCount: 0
        };
        const currentPending = [...pendingRequests, newPending];
        localStorage.setItem('azania_pending_appointments', JSON.stringify(currentPending));
        setPendingRequests(currentPending);
      }
      
      // Keep it open to show success state, but auto-reset after delay or let user close
    } catch (err: any) {
      console.error('Failed to submit appointment to n8n:', err);
      
      const failedId = 'req_' + Date.now();
      const newPending: PendingAppointment = {
        ...payload,
        id: failedId,
        errorMessage: err?.message || 'Connecting to n8n failed',
        retryCount: 0
      };

      const currentPending = [...pendingRequests, newPending];
      localStorage.setItem('azania_pending_appointments', JSON.stringify(currentPending));
      setPendingRequests(currentPending);

      setErrorMessage(err?.message || 'Connecting to n8n failed. Request saved locally for retry.');
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryIndividual = async (req: PendingAppointment) => {
    setRetryingId(req.id);
    try {
      const payload: AppointmentPayload = {
        patient_name: req.patient_name,
        patient_email: req.patient_email,
        patient_phone: req.patient_phone,
        doctor_name: req.doctor_name,
        appointment_date: req.appointment_date,
        appointment_time: req.appointment_time,
        service_request: req.service_request,
        notes: req.notes,
        user_id: req.user_id,
        timestamp: req.timestamp
      };

      const result = await triggerAppointmentWorkflow(payload);
      
      if (result.status === 'success_fallback') {
        throw new Error('N8N cloud endpoint still unreachable.');
      }

      const currentPending = pendingRequests.filter(item => item.id !== req.id);
      localStorage.setItem('azania_pending_appointments', JSON.stringify(currentPending));
      setPendingRequests(currentPending);
      
      setScheduledCount(prev => prev + 1);
      setLastRequest(payload);
      saveSuccessfulAppointment(payload);
      alert(`Synchronized appointment for ${req.patient_name} to n8n production queue successfully!`);
    } catch (err: any) {
      console.error('Individual sync retry failed:', err);
      
      // Update the retry count for this item so failing manually increases the count and registers correctly
      const updated = pendingRequests.map(item => {
        if (item.id === req.id) {
          return {
            ...item,
            retryCount: (item.retryCount || 0) + 1,
            errorMessage: err?.message || 'Sync failed manually'
          };
        }
        return item;
      });
      localStorage.setItem('azania_pending_appointments', JSON.stringify(updated));
      setPendingRequests(updated);

      alert(`Sync retry failed: ${err.message || 'Check connection settings.'}`);
    } finally {
      setRetryingId(null);
    }
  };

  const handleDiscardPending = (id: string) => {
    const currentPending = pendingRequests.filter(item => item.id !== id);
    localStorage.setItem('azania_pending_appointments', JSON.stringify(currentPending));
    setPendingRequests(currentPending);
  };

  const handleRetryAll = async () => {
    if (pendingRequests.length === 0) return;
    setIsRetryingAll(true);
    let successCount = 0;
    const finalPending = [...pendingRequests];

    for (const req of pendingRequests) {
      try {
        const payload: AppointmentPayload = {
          patient_name: req.patient_name,
          patient_email: req.patient_email,
          patient_phone: req.patient_phone,
          doctor_name: req.doctor_name,
          appointment_date: req.appointment_date,
          appointment_time: req.appointment_time,
          service_request: req.service_request,
          notes: req.notes,
          user_id: req.user_id,
          timestamp: req.timestamp
        };

        const result = await triggerAppointmentWorkflow(payload);
        if (result.status === 'success_fallback') {
          throw new Error('Fallback response active.');
        }

        const idx = finalPending.findIndex(item => item.id === req.id);
        if (idx > -1) {
          finalPending.splice(idx, 1);
        }
        successCount++;
        setScheduledCount(prev => prev + 1);
        setLastRequest(payload);
        saveSuccessfulAppointment(payload);
      } catch (err: any) {
        console.warn(`Retry all skipped/failed for item ${req.id}:`, err);
        const idx = finalPending.findIndex(item => item.id === req.id);
        if (idx > -1) {
          finalPending[idx] = {
            ...finalPending[idx],
            retryCount: (finalPending[idx].retryCount || 0) + 1,
            errorMessage: err?.message || 'Bulk sync retry failed'
          };
        }
      }
    }

    localStorage.setItem('azania_pending_appointments', JSON.stringify(finalPending));
    setPendingRequests(finalPending);
    setIsRetryingAll(false);

    if (successCount > 0) {
      alert(`Successfully synchronized ${successCount} cached appointment(s) to n8n!`);
    } else {
      alert('Could not synchronize cached appointments. n8n service is currently offline.');
    }
  };

  const resetForm = () => {
    setFormData({
      patient_name: user?.displayName || '',
      patient_email: user?.email || '',
      patient_phone: '',
      doctor_name: 'Dr. Sarah Khumalo',
      appointment_date: new Date().toISOString().split('T')[0],
      appointment_time: '14:30',
      service_request: 'General Checkup',
      notes: ''
    });
    setSubmitStatus('idle');
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
      {/* Visual Accent */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-violet-600" />
      
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Interactive Scheduler</p>
          <h4 className="font-extrabold text-lg text-slate-900 flex items-center gap-1.5">
            <Stethoscope className="w-5 h-5 text-indigo-500" />
            Azania Medical Gate
          </h4>
        </div>
        {scheduledCount > 0 && (
          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-extrabold px-2.5 py-1 rounded-full border border-emerald-150 flex items-center gap-1.5 animate-pulse">
            <Sparkles className="w-3 h-3 text-emerald-500" />
            {scheduledCount} Booked
          </span>
        )}
      </div>

      <p className="text-xs text-slate-500 leading-relaxed mb-5">
         Request diagnostic or preventative consultations. Your booking syncs to the n8n automation engine and clinical scheduler in real-time.
      </p>

      {/* Primary Info Cards */}
      <div className="space-y-3.5">
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-150 flex justify-between items-center text-xs">
          <div>
            <span className="block font-black text-[9px] text-slate-450 uppercase tracking-wider">Default Physician</span>
            <span className="font-bold text-slate-800">Dr. Sarah Khumalo</span>
          </div>
          <span className="bg-indigo-50 text-indigo-700 font-extrabold text-[8px] px-2 py-0.5 rounded uppercase">General Practitioner</span>
        </div>

        {lastRequest && (
          <div className="p-4 bg-indigo-50/45 border border-indigo-100 rounded-xl animate-fade-in text-[11px] leading-relaxed">
            <p className="font-bold text-indigo-950 uppercase text-[8px] tracking-wider mb-2">LAST REQUEST COMMITTED (n8n)</p>
            <p className="mb-0.5"><strong className="text-indigo-900">Patient:</strong> {lastRequest.patient_name}</p>
            <p className="mb-0.5"><strong className="text-indigo-900">Practitioner:</strong> {lastRequest.doctor_name}</p>
            <p className="mb-0.5"><strong className="text-indigo-900">Focus:</strong> {lastRequest.service_request}</p>
            <p><strong className="text-indigo-900">Schedule:</strong> {lastRequest.appointment_date} @ {lastRequest.appointment_time}</p>
          </div>
        )}

        {/* Unsynced Offline Storage Requests */}
        {pendingRequests.length > 0 && (
          <div className="p-3.5 bg-amber-50/40 border border-amber-200 rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-black uppercase text-amber-800 tracking-wider flex items-center gap-1">
                <WifiOff className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                Unsynced Offline Requests ({pendingRequests.length})
              </span>
              <button 
                type="button"
                onClick={handleRetryAll}
                disabled={isRetryingAll}
                className="text-[8px] font-black uppercase text-indigo-650 hover:text-indigo-800 flex items-center gap-1.5 disabled:opacity-55 cursor-pointer bg-white px-2 py-0.5 rounded border border-amber-200 shadow-sm"
              >
                {isRetryingAll ? <RefreshCw className="w-2.5 h-2.5 animate-spin" /> : <RefreshCw className="w-2.5 h-2.5" />}
                Sync All
              </button>
            </div>
            
            <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
              {pendingRequests.map((req) => (
                <div key={req.id} className="p-2 bg-white border border-amber-150 rounded-lg text-[10px] space-y-1 relative">
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-slate-800 truncate block max-w-[120px]">{req.patient_name}</span>
                    <span className="text-[8px] text-slate-400 font-mono shrink-0">{req.appointment_time}</span>
                  </div>
                  <div className="text-slate-500 font-semibold">{req.doctor_name} • <span className="text-slate-400 font-medium">{req.service_request}</span></div>
                  
                  {/* Detailed Retry attempts badge with warning indicator */}
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded border ${
                      (req.retryCount || 0) >= 5 
                        ? 'bg-red-50 text-red-700 border-red-150' 
                        : (req.retryCount || 0) > 0 
                          ? 'bg-amber-50 text-amber-700 border border-amber-150'
                          : 'bg-slate-50 text-slate-550 border-slate-150'
                    }`}>
                      {req.retryCount || 0}/5 Attempts
                    </span>
                    {(req.retryCount || 0) >= 5 && (
                      <span className="text-[8.5px] font-extrabold text-red-600 italic">
                        Auto-retry halted
                      </span>
                    )}
                  </div>

                  {req.errorMessage && (
                    <div className="text-[8px] font-medium text-red-655 truncate italic" title={req.errorMessage}>
                      Reason: {req.errorMessage}
                    </div>
                  )}
                  
                  {/* Row Actions */}
                  <div className="flex justify-between items-center pt-1 border-t border-slate-100 mt-1.5 font-bold">
                    <button
                      type="button"
                      onClick={() => handleDiscardPending(req.id)}
                      className="text-[8px] uppercase text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      Discard
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRetryIndividual(req)}
                      disabled={retryingId === req.id}
                      className="text-[8px] uppercase text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer disabled:opacity-55"
                    >
                      {retryingId === req.id ? <RefreshCw className="w-2.5 h-2.5 animate-spin" /> : 'Retry Sync'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!lastRequest && pendingRequests.length === 0 && (
          <div className="p-3 bg-indigo-50/20 border border-dashed border-indigo-150/40 rounded-xl flex items-center justify-center text-center">
            <p className="text-[10px] text-slate-450 italic">No appointments pending submission to cloud workflows</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mt-2">
          <button
            onClick={() => {
              resetForm();
              setIsOpen(true);
            }}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-wider py-3 rounded-xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            id="trigger_appointment_modal_btn"
          >
            <Calendar className="w-3.5 h-3.5 text-indigo-200" />
            Book Consult
          </button>
          
          <button
            onClick={exportToCSV}
            className="w-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-wider py-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            id="export_appointments_csv_btn"
            title={`Export ${successfulAppointments.length} successful appointments to CSV`}
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export CSV ({successfulAppointments.length})
          </button>
        </div>

        <button
          onClick={handleWhatsAppBooking}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer mt-2.5 border border-emerald-400/30"
          id="whatsapp_booking_direct_btn"
          title="Direct WhatsApp deep-link with pre-filled service appointment request & call-out fee quote"
        >
          <MessageSquare className="w-3.5 h-3.5 fill-current text-white" />
          <span>WhatsApp Booking / Call-Out Fee Quote</span>
        </button>
      </div>

      {/* Appointment Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-200 flex flex-col"
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-xs font-black uppercase tracking-wider">Request Medical Appointment</h3>
                  </div>
                  <p className="text-[10px] text-indigo-200 mt-0.5">Automated workflow orchestration with n8n CRM Integration</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-full hover:bg-white/10 p-1.5 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4 text-slate-300" />
                </button>
              </div>

              {/* Form & Animation Body */}
              <div className="p-6 overflow-y-auto max-h-[75vh]">
                <AnimatePresence mode="wait">
                  {submitStatus === 'success' ? (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-center py-8 space-y-4"
                    >
                      <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mx-auto border border-emerald-100 shadow-sm animate-bounce">
                        <CheckCircle2 className="w-10 h-10" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-black text-slate-950 uppercase text-xs tracking-wider">
                          {lastRequest?.isFallback ? 'Registered to Local Ledger!' : 'Orchestration Complete!'}
                        </h4>
                        <p className="text-xs text-slate-600 max-w-sm mx-auto">
                          {lastRequest?.isFallback 
                            ? 'Your appointment is synchronized on the local ledger. Auto-sync is active!' 
                            : 'The appointment request was beamed successfully to n8n Central Orchestrator!'}
                        </p>
                      </div>

                      <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl text-[11px] text-left space-y-1 mx-auto max-w-sm">
                        <p className="font-extrabold uppercase text-[9px] text-indigo-600 mb-2">Sync Log Response</p>
                        <div><strong className="text-slate-500">Service:</strong> {formData.service_request}</div>
                        <div><strong className="text-slate-500">Physician:</strong> {formData.doctor_name}</div>
                        <div><strong className="text-slate-500">Date/Time:</strong> {formData.appointment_date} @ {formData.appointment_time}</div>
                        <div className="pt-2 border-t border-slate-150 text-[10px] text-indigo-500 font-bold break-all flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                          Endpoint: .../webhook-test/appointment-request
                        </div>
                      </div>

                      <div className="pt-4 flex justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setIsOpen(false)}
                          className="text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-slate-700 border border-slate-200 hover:bg-slate-50 px-5 py-2.5 rounded-xl cursor-pointer"
                        >
                          Close Panel
                        </button>
                        <button
                          type="button"
                          onClick={resetForm}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-50 cursor-pointer"
                        >
                          Book Another
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="form"
                      onSubmit={handleSubmit}
                      className="space-y-4"
                    >
                      {submitStatus === 'error' && (
                        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex gap-2 items-start animate-pulse">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold">Execution Interrupted</p>
                            <p className="text-[10px] opacity-90">{errorMessage}</p>
                          </div>
                        </div>
                      )}

                      {/* Patient Info */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase text-slate-400">Patient Full Name *</label>
                          <div className="relative flex items-center">
                            <User className="absolute left-3 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              name="patient_name"
                              value={formData.patient_name}
                              onChange={handleInputChange}
                              className="w-full text-xs bg-slate-50 text-slate-800 placeholder-slate-400 rounded-xl pl-9 pr-3 py-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-semibold"
                              placeholder="e.g. Agnes Nelithindwe"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase text-slate-400">Patient Email Address *</label>
                          <div className="relative flex items-center">
                            <Mail className="absolute left-3 w-4 h-4 text-slate-400" />
                            <input
                              type="email"
                              name="patient_email"
                              value={formData.patient_email}
                              onChange={handleInputChange}
                              className="w-full text-xs bg-slate-50 text-slate-800 placeholder-slate-400 rounded-xl pl-9 pr-3 py-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-semibold"
                              placeholder="agnes@famhub.app"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      {/* Phone Connection */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400">WhatsApp / Contact Number</label>
                        <div className="relative flex items-center">
                          <Phone className="absolute left-3 w-4 h-4 text-slate-400" />
                          <input
                            type="text"
                            name="patient_phone"
                            value={formData.patient_phone}
                            onChange={handleInputChange}
                            className="w-full text-xs bg-slate-50 text-slate-800 placeholder-slate-400 rounded-xl pl-9 pr-3 py-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-semibold"
                            placeholder="e.g. +27 83 123 4567"
                          />
                        </div>
                      </div>

                      {/* Doctor Choice */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400">Choose Practitioner</label>
                        <select
                          name="doctor_name"
                          value={formData.doctor_name}
                          onChange={handleInputChange}
                          className="w-full text-xs bg-slate-50 text-slate-800 rounded-xl p-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-bold cursor-pointer"
                        >
                          {doctors.map((doc, idx) => (
                            <option key={idx} value={doc.name}>{doc.name} ({doc.specialty})</option>
                          ))}
                        </select>
                      </div>

                      {/* Service request focus */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400">Diagnostic Service Category</label>
                        <select
                          name="service_request"
                          value={formData.service_request}
                          onChange={handleInputChange}
                          className="w-full text-xs bg-slate-50 text-slate-800 rounded-xl p-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-bold cursor-pointer"
                        >
                          {services.map((srv, idx) => (
                            <option key={idx} value={srv}>{srv}</option>
                          ))}
                        </select>
                      </div>

                      {/* Schedule inputs */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase text-slate-400">Preferred Date</label>
                          <div className="relative flex items-center">
                            <Calendar className="absolute left-3 w-4 h-4 text-slate-400" />
                            <input
                              type="date"
                              name="appointment_date"
                              value={formData.appointment_date}
                              onChange={handleInputChange}
                              className="w-full text-xs bg-slate-50 text-slate-800 rounded-xl pl-9 pr-3 py-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-semibold cursor-pointer"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase text-slate-400">Preferred Time</label>
                          <div className="relative flex items-center">
                            <Clock className="absolute left-3 w-4 h-4 text-slate-400" />
                            <input
                              type="time"
                              name="appointment_time"
                              value={formData.appointment_time}
                              onChange={handleInputChange}
                              className="w-full text-xs bg-slate-50 text-slate-800 rounded-xl pl-9 pr-3 py-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-semibold cursor-pointer"
                              required
                            />
                          </div>
                        </div>
                      </div>

                      {/* Remarks */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400">Special Notes & Medical History Summaries</label>
                        <div className="relative">
                          <FileText className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                          <textarea
                            name="notes"
                            value={formData.notes}
                            onChange={handleInputChange}
                            rows={3}
                            className="w-full text-xs bg-slate-50 text-slate-800 placeholder-slate-400 rounded-xl pl-9 pr-3 py-2.5 border border-slate-150 focus:border-indigo-400 focus:bg-white outline-none transition-all font-semibold resize-none"
                            placeholder="State symptoms, allergies, or diagnostic records..."
                          />
                        </div>
                      </div>

                      {/* Footer actions inside the modal */}
                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={handleWhatsAppBooking}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl p-2.5 px-4 shadow-md transition-all flex items-center gap-1.5 cursor-pointer border border-emerald-400/30"
                          id="whatsapp_modal_quote_btn"
                          title="Generate WhatsApp pre-filled appointment request or call-out fee quote"
                        >
                          <MessageSquare className="w-3.5 h-3.5 fill-current" />
                          <span>WhatsApp Quote</span>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="text-[10px] font-black uppercase tracking-wider text-slate-500 hover:text-slate-700 border border-slate-150 hover:bg-slate-50 rounded-xl p-2.5 px-4 transition-all cursor-pointer"
                          >
                            Abort
                          </button>
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 text-[10px] font-black uppercase tracking-wider rounded-xl p-2.5 px-5 shadow-lg shadow-indigo-50 transition-all flex items-center gap-1.5 cursor-pointer"
                            id="submit_appointment_btn"
                          >
                            {isSubmitting ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                                Orchestrating...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                                Submit Request
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
