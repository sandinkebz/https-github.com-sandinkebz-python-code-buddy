import React, { useState, useEffect } from 'react';
import { 
  GitPullRequest, 
  GitBranch, 
  GitCommit, 
  Github, 
  CheckCircle2, 
  ExternalLink, 
  Copy, 
  Check, 
  AlertCircle, 
  RefreshCw, 
  Send, 
  Terminal, 
  Lock, 
  Layers, 
  Sparkles, 
  X, 
  ShieldCheck,
  Building2,
  Share2
} from 'lucide-react';

interface GitHubBoshMergeModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLightMode?: boolean;
  merchantsCount?: number;
  productsCount?: number;
}

interface GitStatusData {
  success: boolean;
  repository: string;
  pullRequest: string;
  setupBranch: string;
  targetBranch: string;
  currentBranch: string;
  localBranches: string[];
  latestCommit: string;
  statusClean: boolean;
  remoteUrl: string;
  marketplaceEndpoint?: string;
  marketplaceAlias?: string;
  lastMarketplaceSync?: {
    syncedAt?: string;
    merchantsCount?: number;
    productsCount?: number;
  } | null;
  base44AppId: string;
  boshPortalUrl: string;
  configPresent: boolean;
  error?: string;
}

const DEFAULT_GITHUB_REPO = 'https://github.com/sandinkebz/python-code-buddy.git';

export const GitHubBoshMergeModal: React.FC<GitHubBoshMergeModalProps> = ({
  isOpen,
  onClose,
  isLightMode = false,
  merchantsCount,
  productsCount,
}) => {
  const [activeTab, setActiveTab] = useState<'quick_merge' | 'token_push' | 'terminal_cli'>('quick_merge');
  const [gitStatus, setGitStatus] = useState<GitStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState<string>(DEFAULT_GITHUB_REPO);
  
  // Token push state
  const [githubToken, setGithubToken] = useState('');
  const [isPushing, setIsPushing] = useState(false);
  const [pushResponse, setPushResponse] = useState<any>(null);
  const [pushError, setPushError] = useState<string | null>(null);

  // Local commit & marketplace manifest state
  const [commitMessage, setCommitMessage] = useState('feat(marketplace-sync): sync Famub.online/marketplace with sandinkebz/python-code-buddy');
  const [isCommitting, setIsCommitting] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState<string | null>(null);

  const fetchStatus = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/git/github-bosh-status');
      if (res.ok) {
        const data = await res.json();
        setGitStatus(data);
        if (data.remoteUrl) {
          setRepoUrl(data.remoteUrl);
        }
      }
    } catch (err) {
      console.error('Failed to fetch git status:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    setTimeout(() => setCopiedCmd(null), 2500);
  };

  const handleSyncPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubToken.trim()) return;

    setIsPushing(true);
    setPushError(null);
    setPushResponse(null);

    try {
      const res = await fetch('/api/git/sync-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          githubToken: githubToken.trim(),
          repoUrl: repoUrl.trim() || DEFAULT_GITHUB_REPO,
          branch: 'main',
          createSetupBranch: true,
          merchantsCount,
          productsCount,
          marketplaceDomain: 'https://famhub.online/marketplace',
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Push failed. Please verify your token has "repo" scope.');
      }

      setPushResponse(data);
      fetchStatus();
    } catch (err: any) {
      setPushError(err.message || 'Push failed');
    } finally {
      setIsPushing(false);
    }
  };

  const handleCommitLocal = async () => {
    setIsCommitting(true);
    setCommitSuccess(null);
    try {
      const res = await fetch('/api/git/sync-marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoUrl: repoUrl.trim() || DEFAULT_GITHUB_REPO,
          branch: 'main',
          merchantsCount,
          productsCount,
          marketplaceDomain: 'https://famhub.online/marketplace',
          message: commitMessage,
        })
      });
      const data = await res.json();
      if (data.success) {
        setCommitSuccess(`${data.message}${data.latestCommit ? ` (${data.latestCommit})` : ''}`);
        fetchStatus();
      }
    } catch (err) {
      console.error('Commit failed:', err);
    } finally {
      setIsCommitting(false);
    }
  };

  const activeRepoSlug = gitStatus?.repository || 'sandinkebz/python-code-buddy';
  const activeRepoUrl = repoUrl.trim() || DEFAULT_GITHUB_REPO;

  const cliSnippet = `# 1. Configure GitHub remote for Famub.online/marketplace sync
git remote set-url origin ${activeRepoUrl} || git remote add origin ${activeRepoUrl}

# 2. Fetch and checkout the Base44 setup branch
git fetch origin
git checkout -b base44/setup-c22ba722 origin/base44/setup-c22ba722

# 3. Merge FAM HUB Marketplace (main) into Base44 setup
git merge main --allow-unrelated-histories -m "Merge FAM HUB Marketplace with Base44 BOS/H setup-c22ba722"

# 4. Push synced marketplace build to GitHub
git push -u origin main
git push origin base44/setup-c22ba722`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div 
        className={`relative w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden transition-all my-8 ${
          isLightMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#0f1117] border-zinc-800 text-white'
        }`}
      >
        {/* Header */}
        <div className="p-6 border-b border-zinc-800/80 bg-gradient-to-r from-purple-900/30 via-zinc-900/40 to-emerald-950/20 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-600/20 border border-purple-500/30 rounded-xl text-purple-400">
              <GitPullRequest className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black tracking-tight">GitHub & AZANIA BOS/H Merge Bridge</h3>
                <span className="px-2 py-0.5 text-[10px] font-black rounded-full uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  PR #1 Ready
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Merge FAM HUB Marketplace build with Base44 Setup <code className="text-purple-300 font-mono">base44/setup-c22ba722</code>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-zinc-800/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PR Summary Bar */}
        <div className="px-6 py-3 border-b border-zinc-800/60 bg-zinc-950/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-mono">
            <Github className="w-4 h-4 text-slate-400" />
            <span className="text-slate-300 font-bold">{activeRepoSlug}</span>
            <span className="text-slate-500">⇄</span>
            <span className="text-emerald-400 font-semibold">famhub.online/marketplace</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">Branch:</span>
            <span className="px-2 py-0.5 rounded bg-purple-950/60 text-purple-300 border border-purple-800/60 font-mono text-[11px]">
              base44/setup-c22ba722
            </span>
            <span className="text-slate-500">➔</span>
            <span className="px-2 py-0.5 rounded bg-zinc-800 text-slate-300 font-mono text-[11px]">
              {gitStatus?.currentBranch || 'main'}
            </span>
          </div>

          <a
            href={`https://github.com/${activeRepoSlug}/pull/1`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[11px] font-bold transition-all shadow-sm cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open PR #1 on GitHub
          </a>
        </div>

        {/* Configured Repository Target Bar */}
        <div className="px-6 py-2.5 border-b border-zinc-800/60 bg-zinc-900/40 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0">
            GitHub Remote URL:
          </span>
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            className="flex-1 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-emerald-300 font-mono text-[11px] focus:outline-none focus:border-purple-500"
            placeholder={DEFAULT_GITHUB_REPO}
          />
          {gitStatus?.lastMarketplaceSync?.syncedAt && (
            <span className="text-[10px] font-mono text-slate-400 shrink-0">
              Last Sync: {new Date(gitStatus.lastMarketplaceSync.syncedAt).toLocaleTimeString()}
            </span>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-zinc-800/80 px-6 pt-3 gap-2 bg-zinc-900/30">
          <button
            onClick={() => setActiveTab('quick_merge')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'quick_merge'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitPullRequest className="w-4 h-4" /> 1. GitHub Web Merge (Recommended)
          </button>
          <button
            onClick={() => setActiveTab('token_push')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'token_push'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-4 h-4" /> 2. Direct PAT Push & Sync
          </button>
          <button
            onClick={() => setActiveTab('terminal_cli')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'terminal_cli'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" /> 3. Local CLI Commands
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-6">
          {/* TAB 1: QUICK MERGE VIA GITHUB */}
          {activeTab === 'quick_merge' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-800/40 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold text-purple-300">
                  <CheckCircle2 className="w-4 h-4 text-purple-400" />
                  Fastest & Safest Merge Procedure
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Base44 opened Pull Request #1 to setup the AZANIA BOS/H business operating system. You can merge it directly in GitHub's web interface:
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 text-slate-300 font-medium">
                  <li>
                    Click the button below to open <strong className="text-white">Pull Request #1</strong> on GitHub.
                  </li>
                  <li>
                    Review the changed files (Base44 configuration & setup files).
                  </li>
                  <li>
                    Click <strong className="text-emerald-400">"Merge pull request"</strong> (or choose <em>"Squash and merge"</em>) and confirm the merge.
                  </li>
                  <li>
                    In AI Studio Build, click the <strong className="text-white">Settings</strong> menu (top right) ➔ select <strong className="text-purple-300">"Export to GitHub"</strong> to push the FAM HUB Marketplace & CommerceOS files directly into your repository.
                  </li>
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <a
                  href="https://github.com/sandinkebz/python-code-buddy/pull/1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl bg-gradient-to-br from-purple-700 to-indigo-800 hover:from-purple-600 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-between group transition-all shadow-lg cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Github className="w-5 h-5" />
                    <div>
                      <div>Merge PR #1 on GitHub</div>
                      <div className="text-[10px] text-purple-200 font-normal">base44/setup-c22ba722 ➔ main</div>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </a>

                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Share2 className="w-5 h-5 text-emerald-400" />
                    <div>
                      <div className="font-bold text-slate-200">AI Studio GitHub Export</div>
                      <div className="text-[10px] text-slate-400">Export via Settings ➔ Export to GitHub</div>
                    </div>
                  </div>
                  <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded text-[10px] font-bold">
                    Built-in
                  </span>
                </div>
              </div>

              {/* Local Commit Card */}
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                    <GitCommit className="w-4 h-4 text-purple-400" />
                    Local Workspace Git Commit
                  </div>
                  {gitStatus?.latestCommit && (
                    <span className="text-[10px] font-mono text-slate-400 truncate max-w-xs">
                      {gitStatus.latestCommit}
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    className="flex-1 text-xs px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-mono focus:outline-none focus:border-purple-500"
                    placeholder="Commit message..."
                  />
                  <button
                    onClick={handleCommitLocal}
                    disabled={isCommitting}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0 transition-colors"
                  >
                    {isCommitting ? 'Committing...' : 'Commit Workspace'}
                  </button>
                </div>
                {commitSuccess && (
                  <p className="text-[11px] text-emerald-400 font-mono">{commitSuccess}</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: TOKEN DIRECT PUSH */}
          {activeTab === 'token_push' && (
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-800/40 text-amber-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <div className="space-y-1">
                  <div className="font-bold">Private Repository Authentication</div>
                  <p className="text-[11px] text-amber-200/90 leading-relaxed">
                    Because <code className="font-mono text-white">sandinkebz/python-code-buddy</code> is a private GitHub repository, git requires a GitHub Personal Access Token (PAT) with <code className="font-mono text-white">repo</code> permissions to push directly from the server.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSyncPush} className="space-y-3 p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                <label className="block text-xs font-bold text-slate-300">
                  GitHub Personal Access Token (PAT):
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx or github_pat_xxxx"
                    className="flex-1 text-xs px-3 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-mono focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="submit"
                    disabled={isPushing || !githubToken.trim()}
                    className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold rounded-lg flex items-center gap-2 cursor-pointer transition-all shadow-md shrink-0"
                  >
                    {isPushing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Pushing...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" /> Push to GitHub
                      </>
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Pushes both <code className="text-purple-300">main</code> and <code className="text-purple-300">base44/setup-c22ba722</code> branches.</span>
                  <a
                    href="https://github.com/settings/tokens/new?scopes=repo&description=AZANIA_BOSH_Merge"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-400 hover:underline flex items-center gap-1"
                  >
                    Generate token on GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </form>

              {pushResponse && (
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-800/50 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    {pushResponse.message}
                  </div>
                  <pre className="p-2 bg-black/40 rounded text-[10px] font-mono text-slate-300 overflow-x-auto">
                    {JSON.stringify(pushResponse.pushResults, null, 2)}
                  </pre>
                </div>
              )}

              {pushError && (
                <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-800/50 flex items-start gap-2 text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <div>
                    <div className="font-bold">Push failed:</div>
                    <div className="text-[11px]">{pushError}</div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TERMINAL CLI COMMANDS */}
          {activeTab === 'terminal_cli' && (
            <div className="space-y-3 text-xs">
              <p className="text-slate-300">
                If you prefer running the merge on your local computer or terminal, copy and run these Git commands:
              </p>
              
              <div className="relative rounded-xl bg-black/80 border border-zinc-800 p-4 font-mono text-[11px] text-purple-200 space-y-1 overflow-x-auto">
                <button
                  onClick={() => copyToClipboard(cliSnippet, 'cli')}
                  className="absolute top-3 right-3 px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-white rounded text-[10px] font-sans font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {copiedCmd === 'cli' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedCmd === 'cli' ? 'Copied' : 'Copy Commands'}
                </button>
                <pre className="leading-relaxed">{cliSnippet}</pre>
              </div>

              <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800/80 text-[11px] text-slate-400">
                💡 <strong className="text-slate-300">Pro Tip:</strong> Base44 configuration is stored in <code className="text-purple-300">base44/config.jsonc</code> with App ID <code className="text-purple-300">69cf2a2bb1c251e1ee731876</code>. This file has already been generated and committed to the local tree!
              </div>
            </div>
          )}

          {/* Integration Status Checklist */}
          <div className="pt-4 border-t border-zinc-800/80">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
              AZANIA BOS/H & Marketplace Integration State
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold text-slate-200">Base44 SDK</div>
                  <div className="text-[10px] text-slate-500">App 69cf2a2bb1c251e1ee731876</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold text-slate-200">BOSH Portal Sync</div>
                  <div className="text-[10px] text-slate-500">azania-health-link.base44.app</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold text-slate-200">FAM HUB Marketplace</div>
                  <div className="text-[10px] text-slate-500">Checkout & POS Connected</div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800/80 bg-zinc-950/80 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Git local branch: <code className="text-purple-400 font-mono">{gitStatus?.currentBranch || 'main'}</code>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
          >
            Close Window
          </button>
        </div>

      </div>
    </div>
  );
};
