import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  Folder, 
  FileSpreadsheet, 
  FileText, 
  RefreshCw, 
  Search, 
  Eye, 
  ExternalLink, 
  Plus, 
  Check, 
  AlertCircle, 
  ChevronRight, 
  Database,
  Grid,
  Send,
  Loader2,
  Lock,
  Compass,
  ArrowRight,
  GitPullRequest
} from 'lucide-react';
import { User } from 'firebase/auth';
import { GitHubBoshMergeModal } from './GitHubBoshMergeModal';
import { 
  subscribeToWorkspaceAuth, 
  authorizeWorkspaceServices, 
  disconnectWorkspaceServices, 
  fetchDriveFiles, 
  readGoogleSheetRows, 
  appendRowsToGoogleSheet, 
  DriveFileItem 
} from '../../services/googleWorkspace';

interface WorkspaceExplorerTabProps {
  isLightMode?: boolean;
}

export const WorkspaceExplorerTab: React.FC<WorkspaceExplorerTabProps> = ({ isLightMode = false }) => {
  // Authentication status
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  // Drive state
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Spreadsheet for verification
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState<string>('');
  const [selectedSpreadsheetName, setSelectedSpreadsheetName] = useState<string>('');
  const [sheetRange, setSheetRange] = useState('Sheet1!A1:G50');
  const [sheetRows, setSheetRows] = useState<any[][]>([]);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);

  // Append new row state
  const [isAppending, setIsAppending] = useState(false);
  const [appendValues, setAppendValues] = useState<string>('');
  const [isMergeModalOpen, setIsMergeModalOpen] = useState(false);

  // Subscribe to Workspace OAuth real-time credentials
  useEffect(() => {
    const unsubscribe = subscribeToWorkspaceAuth((usr, tkn) => {
      setUser(usr);
      setToken(tkn);
    });
    return unsubscribe;
  }, []);

  // Fetch Drive catalog when token becomes available
  useEffect(() => {
    if (token) {
      loadDriveData();
    } else {
      setDriveFiles([]);
      setSheetRows([]);
      setSelectedSpreadsheetId('');
      setSelectedSpreadsheetName('');
    }
  }, [token]);

  const loadDriveData = async () => {
    setIsLoadingDrive(true);
    setDriveError(null);
    try {
      const files = await fetchDriveFiles(25);
      setDriveFiles(files);
      // Auto-select first spreadsheet if available for verification
      const firstSheet = files.find(f => f.mimeType === 'application/vnd.google-apps.spreadsheet');
      if (firstSheet && !selectedSpreadsheetId) {
        setSelectedSpreadsheetId(firstSheet.id);
        setSelectedSpreadsheetName(firstSheet.name);
        loadSheetRows(firstSheet.id, sheetRange);
      }
    } catch (err: any) {
      setDriveError(err.message || 'Failed to list Google Drive files.');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const loadSheetRows = async (spreadsheetId: string, range: string) => {
    setIsLoadingSheet(true);
    setSheetError(null);
    try {
      const rows = await readGoogleSheetRows(spreadsheetId, range);
      setSheetRows(rows);
    } catch (err: any) {
      setSheetError(err.message || 'Failed to load spreadsheet rows.');
      setSheetRows([]);
    } finally {
      setIsLoadingSheet(false);
    }
  };

  const handleSelectSpreadsheet = (file: DriveFileItem) => {
    setSelectedSpreadsheetId(file.id);
    setSelectedSpreadsheetName(file.name);
    loadSheetRows(file.id, sheetRange);
  };

  const handleRefreshSheet = () => {
    if (selectedSpreadsheetId) {
      loadSheetRows(selectedSpreadsheetId, sheetRange);
    }
  };

  const handleAuthorize = async () => {
    setIsAuthorizing(true);
    try {
      const result = await authorizeWorkspaceServices();
      if (!result) {
        console.info('Google Workspace authorization was cancelled or closed.');
      }
    } catch (err: any) {
      alert(`Authorization failed: ${err.message || err}`);
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleDisconnect = async () => {
    if (window.confirm('Revoke access and disconnect Google Workspace hub?')) {
      setIsDisconnecting(true);
      try {
        await disconnectWorkspaceServices();
      } catch (err: any) {
        alert(err.message || err);
      } finally {
        setIsDisconnecting(false);
      }
    }
  };

  const handleAppendRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpreadsheetId || !appendValues.trim()) return;
    
    setIsAppending(true);
    try {
      // Split comma separated list into clean cells
      const cells = appendValues.split(',').map(v => v.trim());
      await appendRowsToGoogleSheet(selectedSpreadsheetId, 'Sheet1!A1', [cells]);
      setAppendValues('');
      alert('Successfully appended row to Google Sheet verification grid!');
      // Reload rows to reflect the append operation
      await loadSheetRows(selectedSpreadsheetId, sheetRange);
    } catch (err: any) {
      alert(`Append failure: ${err.message || err}`);
    } finally {
      setIsAppending(false);
    }
  };

  // Filter Drive Files
  const filteredFiles = driveFiles.filter(file => 
    file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    file.mimeType.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto font-sans select-none pb-12">
      {/* Tab Header Banner */}
      <div className={`p-5 rounded-2xl border flex flex-col sm:flex-row justify-between sm:items-center gap-4 ${
        isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
      }`}>
        <div>
          <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#7B2FF7]" /> Google Workspace Cloud Hub
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Browse live Google Drive files, query and read connected Google Sheets rows in real-time, and verify fully active synchronization endpoints.
          </p>
        </div>

        {/* Global Connection Badges */}
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[10px] font-extrabold transition-all ${
            token 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
          }`}>
            <span className="flex h-1.5 w-1.5 relative">
              <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${token ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${token ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            </span>
            <span>{token ? 'CLOUD REPLICAS LINKED' : 'STANDBY - SIGN IN REQUIRED'}</span>
          </div>
        </div>
      </div>

      {/* GitHub & Base44 BOS/H Setup-c22ba722 Merge Bridge */}
      <div className={`p-4 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
        isLightMode 
          ? 'bg-gradient-to-r from-purple-50 via-white to-emerald-50 border-purple-200' 
          : 'bg-gradient-to-r from-purple-950/30 via-zinc-900/50 to-emerald-950/20 border-purple-900/40'
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-600/20 border border-purple-500/30 rounded-xl text-purple-400 shrink-0">
            <GitPullRequest className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-200">
                GitHub & AZANIA BOS/H Merge Bridge
              </h4>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                PR #1 (base44/setup-c22ba722)
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Target: <code className="font-mono text-purple-300">sandinkebz/python-code-buddy</code> ➔ Connect FAM HUB Marketplace with Base44 Business & Healthcare operating system.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsMergeModalOpen(true)}
          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md cursor-pointer shrink-0"
        >
          <GitPullRequest className="w-3.5 h-3.5" /> Merge BOS/H & Marketplace
        </button>
      </div>

      {!token ? (
        /* PROMPT SIGN-IN CARD */
        <div className={`p-10 border rounded-3xl text-center space-y-6 ${
          isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-950 border-zinc-900'
        }`}>
          <div className="mx-auto w-16 h-16 bg-[#7B2FF7]/10 rounded-2xl flex items-center justify-center text-3xl text-[#7B2FF7]">
            ☁️
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <h4 className="font-extrabold text-white text-base uppercase tracking-wider">Authorize Workspace Explorer</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Azania Commerce Care Community (Azania CCC) uses Google Workspace connectors to keep spreadsheets synchronised and medical files securely backed up. Connect your Google account using our high-security OAuth popup to verify the integration.
            </p>
          </div>

          <div className="flex justify-center">
            <button
              onClick={handleAuthorize}
              disabled={isAuthorizing}
              className="px-6 py-3 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-500/15 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              {isAuthorizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
              {isAuthorizing ? 'Opening Google Secure Prompt...' : 'Authorize Workspace Google Hub'}
            </button>
          </div>
        </div>
      ) : (
        /* TWO COLUMNS INTERACTIVE EXPLORER */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* COLUMN 1: GOOGLE DRIVE FILE BROWSER */}
          <div className={`lg:col-span-5 p-5 rounded-3xl border flex flex-col space-y-4 ${
            isLightMode ? 'bg-white border-slate-150' : 'bg-zinc-900/40 border-zinc-900'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black uppercase text-slate-300 tracking-wider">Drive File Directory</h4>
                <p className="text-[10px] text-slate-500 mt-0.5">Showing active items found in connected cloud storage</p>
              </div>
              <button
                onClick={loadDriveData}
                disabled={isLoadingDrive}
                className="p-1.5 hover:bg-zinc-900 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Refresh Drive Listing"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Search filter input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search file name or file type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full text-xs pl-9 pr-3 py-2 border rounded-xl focus:outline-none focus:ring-1 focus:ring-[#7B2FF7] ${
                  isLightMode 
                    ? 'bg-slate-50 border-slate-200 text-slate-900' 
                    : 'bg-zinc-950 border-zinc-850 text-white'
                }`}
              />
            </div>

            {/* Drive list files container */}
            <div className="flex-1 overflow-y-auto max-h-[450px] min-h-[300px] space-y-2 pr-1">
              {isLoadingDrive ? (
                <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
                  <span>Scanning Google Drive files...</span>
                </div>
              ) : driveError ? (
                <div className="p-4 border border-rose-500/10 bg-rose-500/5 rounded-xl text-xs text-rose-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{driveError}</span>
                </div>
              ) : filteredFiles.length === 0 ? (
                <div className="py-20 text-center text-slate-500 italic text-xs">
                  No files detected in your Drive library.
                </div>
              ) : (
                filteredFiles.map(file => {
                  const isSpreadsheet = file.mimeType === 'application/vnd.google-apps.spreadsheet';
                  const isSelected = selectedSpreadsheetId === file.id;

                  return (
                    <div 
                      key={file.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs transition-all ${
                        isSelected
                          ? 'bg-purple-950/20 border-[#7B2FF7]'
                          : isLightMode
                            ? 'bg-slate-50 border-slate-150 hover:bg-slate-100'
                            : 'bg-zinc-950 border-zinc-900 hover:bg-zinc-900/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`p-2 rounded-lg shrink-0 ${
                          isSpreadsheet 
                            ? 'bg-[#0F9D58]/10 text-[#0F9D58]' 
                            : 'bg-[#4285F4]/10 text-[#4285F4]'
                        }`}>
                          {isSpreadsheet ? <FileSpreadsheet className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-extrabold text-white truncate max-w-[180px]">{file.name}</h5>
                          <p className="text-[9px] text-slate-500 truncate font-mono mt-0.5">{file.id.substring(0, 16)}...</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isSpreadsheet && (
                          <button
                            onClick={() => handleSelectSpreadsheet(file)}
                            className={`px-2 py-1 text-[9px] font-black uppercase rounded-lg cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-[#7B2FF7] text-white'
                                : 'bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 text-slate-300'
                            }`}
                          >
                            Read Cells
                          </button>
                        )}
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 hover:bg-zinc-800 rounded-lg text-slate-400 hover:text-white transition-colors"
                            title="Open in Google"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Account logout option */}
            <div className="pt-4 border-t border-zinc-900 flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Account: <strong className="text-slate-300 font-bold">{user?.email}</strong></span>
              <button
                onClick={handleDisconnect}
                disabled={isDisconnecting}
                className="text-rose-400 hover:underline cursor-pointer font-black uppercase text-[10px]"
              >
                Disconnect
              </button>
            </div>
          </div>

          {/* COLUMN 2: GOOGLE SHEETS LIVE DATA INSPECTOR & APPEND FORM */}
          <div className="lg:col-span-7 space-y-6 flex flex-col justify-between">
            
            {/* Sheet Rows Inspector Card */}
            <div className={`p-5 rounded-3xl border flex-1 flex flex-col justify-between space-y-4 ${
              isLightMode ? 'bg-white border-slate-150 shadow-sm' : 'bg-zinc-900/40 border-zinc-900'
            }`}>
              
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                      <Grid className="w-4 h-4 text-[#0F9D58]" /> Spreadsheet Row Inspector
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {selectedSpreadsheetId ? `Reading database cells from spreadsheet: "${selectedSpreadsheetName}"` : 'Select a Google Spreadsheet file from the left panel'}
                    </p>
                  </div>

                  {selectedSpreadsheetId && (
                    <button
                      onClick={handleRefreshSheet}
                      disabled={isLoadingSheet}
                      className="px-2.5 py-1 bg-zinc-950 hover:bg-zinc-900 border border-zinc-900 text-slate-300 rounded-lg text-[9px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${isLoadingSheet ? 'animate-spin' : ''}`} />
                      Refresh Rows
                    </button>
                  )}
                </div>

                {/* Range config bar */}
                {selectedSpreadsheetId && (
                  <div className="flex gap-2 items-center bg-zinc-950 p-1.5 rounded-xl border border-zinc-900">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 pl-2">Range Filter:</span>
                    <input
                      type="text"
                      value={sheetRange}
                      onChange={(e) => setSheetRange(e.target.value)}
                      placeholder="Sheet1!A1:G50"
                      className="bg-zinc-900 border border-zinc-805 text-xs text-white px-2.5 py-1 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#7B2FF7] font-mono shrink-0"
                    />
                    <button
                      onClick={() => loadSheetRows(selectedSpreadsheetId, sheetRange)}
                      className="px-3 py-1 bg-[#7B2FF7] hover:bg-purple-600 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer font-mono"
                    >
                      Load Range
                    </button>
                  </div>
                )}
              </div>

              {/* Rows Data Table */}
              <div className="flex-1 overflow-auto max-h-[300px] min-h-[180px] border border-zinc-900/60 rounded-xl bg-black/40 pr-1 p-2">
                {!selectedSpreadsheetId ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 italic text-xs py-12 gap-3">
                    <FileSpreadsheet className="w-10 h-10 text-emerald-400 opacity-30" />
                    <div>
                      <p className="font-extrabold text-slate-300 uppercase tracking-wider text-[11px]">No Spreadsheet Selected</p>
                      <p className="text-[10px] text-slate-500 mt-1 max-w-xs leading-relaxed">Select any sheet or click "Export e-Prescriptions" in Settings to generate an active verification grid.</p>
                    </div>
                  </div>
                ) : isLoadingSheet ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 text-xs py-12 gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                    <span>Querying live Sheets grid records...</span>
                  </div>
                ) : sheetError ? (
                  <div className="p-3 bg-rose-500/5 border border-rose-500/15 rounded-xl text-[10.5px] text-rose-400 flex items-center gap-2">
                    <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                    <span>{sheetError}</span>
                  </div>
                ) : sheetRows.length === 0 ? (
                  <p className="text-center text-slate-500 italic text-xs py-12">Spreadsheet exists but has empty row blocks.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-900 font-extrabold text-slate-400 uppercase tracking-widest text-[9px]">
                          {sheetRows[0]?.map((cell, idx) => (
                            <th key={idx} className="pb-2.5 pr-4 pl-1">{cell?.toString() || `Cell ${idx + 1}`}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900/50">
                        {sheetRows.slice(1).map((row, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-zinc-900/20">
                            {row.map((cell, cellIdx) => (
                              <td key={cellIdx} className="py-2.5 pr-4 pl-1 text-slate-300 truncate max-w-[160px] font-medium font-mono text-[10.5px]">
                                {cell?.toString() || '-'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>

            {/* Live Sheets Append Row Form Verification */}
            {selectedSpreadsheetId && (
              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-900 space-y-3">
                <div>
                  <h5 className="text-xs font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-emerald-400" /> Append Test Rows Verification
                  </h5>
                  <p className="text-[10px] text-slate-500">Append cell values directly to verify real-time writing capabilities to this Google Spreadsheet</p>
                </div>

                <form onSubmit={handleAppendRow} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Cell values (comma separated list)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={appendValues}
                        onChange={(e) => setAppendValues(e.target.value)}
                        placeholder="e.g. TX-908, Mandla Mandela, Dr. Sarah, issued, 2026-07-19, 120.00, Panado"
                        className={`flex-1 text-xs px-3 py-2 border rounded-xl focus:outline-none focus:ring-1 focus:ring-[#7B2FF7] font-mono ${
                          isLightMode 
                            ? 'bg-white border-slate-200 text-slate-950' 
                            : 'bg-[#09090c] border-zinc-900 text-white'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={isAppending || !appendValues.trim()}
                        className="px-4 py-2 bg-[#0F9D58] hover:bg-[#0d8c4e] text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {isAppending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        {isAppending ? 'Appending...' : 'Append Cell Row'}
                      </button>
                    </div>
                  </div>
                  <p className="text-[9px] text-slate-500 leading-normal">
                    This form appends a clean row to the selected spreadsheet table in real-time. Verify the result using the Row Inspector above or open your spreadsheet in a new Google tab!
                  </p>
                </form>
              </div>
            )}

          </div>

        </div>
      )}

      {/* GitHub & Base44 BOS/H Merge Modal */}
      <GitHubBoshMergeModal
        isOpen={isMergeModalOpen}
        onClose={() => setIsMergeModalOpen(false)}
        isLightMode={isLightMode}
      />

    </div>
  );
};
