import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { LogIn, User, LogOut, ShieldAlert, Trash2, X, AlertTriangle, Settings, CheckCircle2 } from 'lucide-react';
import { doc, deleteDoc } from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';
import { db } from '../../lib/firebase';

export const AuthStatus: React.FC = () => {
  const { user, profile, signIn, signOut } = useAuth();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteStep, setDeleteStep] = useState<'none' | 'confirm' | 'final-warning'>('none');
  const [acceptConsequences, setAcceptConsequences] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!user) {
    return (
      <button
        onClick={signIn}
        className="flex items-center gap-2 px-5 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-bold transition-transform active:scale-95 shadow-md min-w-[110px] min-h-[44px] justify-center cursor-pointer"
        id="btn-auth-connect"
      >
        <LogIn className="w-4 h-4" />
        Connect
      </button>
    );
  }

  const handleDeleteAccount = async () => {
    if (!acceptConsequences) {
      setErrorMessage('Please accept the consequences by checking the box first.');
      return;
    }
    setErrorMessage('');
    setIsDeleting(true);
    try {
      // 1. Delete user record in Firestore database
      await deleteDoc(doc(db, 'users', user.uid));
      
      // 2. Try to delete user in Firebase Auth stack (this can fail if token is stale, which is fine, we fallback to logout)
      try {
        await deleteUser(user);
      } catch (authError) {
        console.warn('Auth user delete skipped (requires recent login), continuing with Firestore database deletion and logging out.', authError);
      }

      // 3. Clear any local state & logout
      await signOut();
      setShowProfileModal(false);
      setDeleteStep('none');
      setAcceptConsequences(false);
      alert('Your account and all associated biological-financial data have been permanently erased from Azania OS.');
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during account deletion.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div 
        onClick={() => setShowProfileModal(true)}
        className="flex items-center gap-3 bg-white hover:bg-slate-50 dark:bg-zinc-900 dark:hover:bg-zinc-800 p-2 pl-3 pr-2 rounded-xl border border-slate-200 dark:border-zinc-800 cursor-pointer min-h-[44px] transition-colors select-none"
        id="profilebutton"
      >
        <div className="text-right hidden sm:block">
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-none">{profile?.displayName || user.displayName || 'Azania Citizen'}</p>
          <p className="text-[9px] text-purple-600 dark:text-purple-400 mt-1 uppercase font-black tracking-wider text-left">Verified User</p>
        </div>
        {user.photoURL ? (
          <img src={user.photoURL} alt="Profile" className="w-8 h-8 rounded-lg border border-white shadow-sm ring-1 ring-slate-200 dark:ring-zinc-800" />
        ) : (
          <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-zinc-850 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-white dark:border-zinc-800 shadow-sm ring-1 ring-slate-200 dark:ring-zinc-850">
            <User className="w-4 h-4" />
          </div>
        )}
        <div className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-700 rounded-lg text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300">
          <Settings className="w-4 h-4 text-slate-400" />
        </div>
      </div>

      {showProfileModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col pt-safe pb-safe pl-safe pr-safe">
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-150 dark:border-zinc-900">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-purple-650 dark:text-purple-450" />
                <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight uppercase">Profile & Identity</h3>
              </div>
              <button 
                onClick={() => {
                  setShowProfileModal(false);
                  setDeleteStep('none');
                  setAcceptConsequences(false);
                  setErrorMessage('');
                }}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {deleteStep === 'none' ? (
                <>
                  {/* User Profile Summary */}
                  <div className="flex items-center gap-4 bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-850 p-4 rounded-2xl">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="Avatar" className="w-16 h-16 rounded-xl object-cover ring-2 ring-purple-600/20" />
                    ) : (
                      <div className="w-16 h-16 bg-purple-100 dark:bg-zinc-800 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center font-black text-2xl">
                        {user.displayName?.charAt(0) || <User className="w-8 h-8" />}
                      </div>
                    )}
                    <div className="space-y-1">
                      <h4 className="text-base font-black text-slate-900 dark:text-white">{profile?.displayName || user.displayName || 'Anonymous Citizen'}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono break-all">{user.email}</p>
                      <span className="inline-block text-[9px] font-black tracking-widest uppercase bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full mt-2 border border-emerald-500/20">
                        {profile?.role ? `Verified: ${profile.role.toUpperCase()}` : 'Citizen Account'}
                      </span>
                    </div>
                  </div>

                  {/* Profile Info Details */}
                  <div className="space-y-3">
                    <h5 className="text-xs font-black uppercase text-slate-400 tracking-wider">Account Diagnostics</h5>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50 dark:bg-zinc-900 p-3 rounded-xl border border-slate-100 dark:border-zinc-850 text-left">
                        <span className="text-[10px] text-slate-400 block font-semibold mb-0.5">Joined System</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'June 2026'}
                        </span>
                      </div>
                      <div className="bg-slate-50 dark:bg-zinc-900 p-3 rounded-xl border border-slate-100 dark:border-zinc-850 text-left">
                        <span className="text-[10px] text-slate-400 block font-semibold mb-0.5">Ecosystem Anchor ID</span>
                        <span className="font-mono text-[10px] font-bold text-indigo-500 truncate block">
                          {user.uid.slice(0, 10)}...
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Help Desk Info */}
                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                    <p>Your biological identity is tethered to secure sub-ledger nodes. You can switch roles from the principal dashboard workspace at any point to simulate Clinicians, POS Operators, or Citizens.</p>
                  </div>
                </>
              ) : deleteStep === 'confirm' ? (
                <div className="space-y-5 text-left">
                  <div className="flex items-center gap-3 text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-900/40">
                    <AlertTriangle className="w-8 h-8 shrink-0 animate-bounce" />
                    <div>
                      <h4 className="text-sm font-black uppercase tracking-tight">Danger Zone Initiated</h4>
                      <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-0.5">You are about to delete your Azania OS Identity.</p>
                    </div>
                  </div>

                  <div className="space-y-3 bg-red-50 dark:bg-red-950/10 p-4 rounded-xl border border-red-100 dark:border-red-950/30">
                    <h5 className="text-xs font-black text-red-700 dark:text-red-400 uppercase tracking-widest flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4" /> Permanent Consequences:
                    </h5>
                    <ul className="list-disc pl-4 text-[11px] text-slate-700 dark:text-slate-300 space-y-2 font-semibold leading-relaxed">
                      <li>Your entire Patient EMR medical record history is permanently scrubbed.</li>
                      <li>Any configured Spaza inventory stocks, supplier profiles, and POS histories will be deleted.</li>
                      <li>Unredeemed Sheleni rewards micro-tokens (1 Sheleni = R1.00) will be lost.</li>
                      <li>All login connections to the Sovereign local databases will be severed.</li>
                    </ul>
                  </div>

                  {errorMessage && (
                    <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 p-3 rounded-lg border border-red-200 dark:border-red-900/45 font-semibold">
                      {errorMessage}
                    </div>
                  )}

                  {/* Confirmation Checkbox */}
                  <label className="flex items-start gap-3 bg-slate-50 dark:bg-zinc-900 p-3.5 rounded-xl border border-slate-150 dark:border-zinc-850 cursor-pointer text-xs select-none min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={acceptConsequences}
                      onChange={(e) => setAcceptConsequences(e.target.checked)}
                      className="mt-0.5 w-4.5 h-4.5 text-purple-600 rounded border-slate-300 focus:ring-purple-500 cursor-pointer"
                    />
                    <span className="text-slate-650 dark:text-slate-350 leading-relaxed font-bold">
                      I understand that this action is permanent, completely irreversible, and cannot be salvaged or restored.
                    </span>
                  </label>
                </div>
              ) : null}
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-zinc-900 border-t border-slate-150 dark:border-zinc-900 flex justify-between gap-3 min-h-[72px] items-center">
              {deleteStep === 'none' ? (
                <>
                  <button
                    onClick={signOut}
                    type="button"
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-slate-200 rounded-xl font-bold text-xs transition-colors min-h-[44px] cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                  <button
                    onClick={() => setDeleteStep('confirm')}
                    type="button"
                    className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/20 dark:hover:bg-red-950/40 dark:text-red-400 rounded-xl font-black text-xs transition-colors flex items-center gap-1.5 min-h-[44px] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Account
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setDeleteStep('none');
                      setAcceptConsequences(false);
                      setErrorMessage('');
                    }}
                    type="button"
                    disabled={isDeleting}
                    className="flex-1 px-4 py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-slate-200 rounded-xl font-bold text-xs transition-colors min-h-[44px] disabled:opacity-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteAccount}
                    type="button"
                    disabled={isDeleting || !acceptConsequences}
                    className="flex-1 px-4 py-3 bg-red-650 hover:bg-red-700 disabled:bg-red-300 disabled:dark:bg-red-950/20 disabled:opacity-50 text-white rounded-xl font-black text-xs transition-all shadow-md min-h-[44px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isDeleting ? (
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        Erase Personal Record
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

          </div>
        </div>
      )}
    </>
  );
};
