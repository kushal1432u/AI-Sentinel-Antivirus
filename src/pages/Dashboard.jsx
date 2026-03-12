import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  ShieldCheck, 
  Scan, 
  FolderOpen,
  Smartphone,
  ChevronRight,
  Minimize2,
  X,
  Minus,
  Wifi,
  WifiOff,
  Bot,
  Activity,
  AlertTriangle,
  Loader2,
  StopCircle
} from 'lucide-react';

const actionCards = [
  { id: 'full', icon: Scan, label: 'Full Scan', color: 'from-purple-500 to-indigo-500', highlight: true },
  { id: 'custom', icon: FolderOpen, label: 'Custom Scan', color: 'from-indigo-500 to-blue-500', highlight: false },
  { id: 'device', icon: Smartphone, label: 'Device Scan', color: 'from-blue-500 to-cyan-500', highlight: false },
];

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" }
  })
};

function Dashboard() {
  const [autopilot, setAutopilot] = useState(true);
  const [vpn, setVpn] = useState(false);
  const [maxMode, setMaxMode] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(null);
  const [scanResults, setScanResults] = useState(null);
  const [currentScanType, setCurrentScanType] = useState('');
  const [stats, setStats] = useState({ protection: 100, filesScanned: 0, threatsBlocked: 0, lastScan: 'Never' });

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      const history = await window.electron?.getScanHistory();
      if (history?.length) {
        const totalFiles = history.reduce((acc, s) => acc + (s.totalFiles || 0), 0);
        const totalThreats = history.reduce((acc, s) => acc + (s.infected || 0) + (s.suspicious || 0), 0);
        setStats(prev => ({ ...prev, filesScanned: totalFiles, threatsBlocked: totalThreats, lastScan: new Date(history[0]?.date).toLocaleDateString() }));
      }
    } catch (err) { console.log('Error:', err); }
  };

  const startScan = async (scanType) => {
    if (isScanning) return;
    
    const checkScan = await window.electron?.isScanning();
    if (checkScan?.isScanning) {
      return;
    }
    
    setIsScanning(true);
    setCurrentScanType(scanType);
    setScanProgress({ totalFiles: 0, currentFile: 'Starting...', suspiciousCount: 0, infectedCount: 0, isScanning: true });
    setScanResults(null);

    try {
      if (window.electron) {
        window.electron.onScanProgress((p) => setScanProgress(p));
      }

      let result = { totalFiles: 0, infectedFiles: [], suspiciousFiles: [], safeFiles: [], cancelled: false };
      
      if (scanType === 'full' || scanType === 'device') {
        result = await window.electron.startFullScan();
      } else if (scanType === 'custom') {
        const folderPath = await window.electron.selectFolder();
        if (folderPath) result = await window.electron.scanFolder(folderPath);
        else { setIsScanning(false); return; }
      }

      if (!result.cancelled) {
        setScanResults(result);
        setStats(prev => ({ ...prev, filesScanned: prev.filesScanned + result.totalFiles, threatsBlocked: prev.threatsBlocked + (result.infectedFiles?.length || 0) + (result.suspiciousFiles?.length || 0), lastScan: new Date().toLocaleDateString() }));
      }
      if (window.electron) window.electron.removeScanProgressListener();
    } catch (err) { console.error('Scan error:', err); }
    setIsScanning(false);
    setCurrentScanType('');
  };

  const stopScan = async () => {
    try {
      if (window.electron) {
        await window.electron.cancelScan();
        await window.electron.removeScanProgressListener();
      }
    } catch (err) { console.error('Cancel error:', err); }
    setIsScanning(false);
    setCurrentScanType('');
    setScanProgress(prev => ({ ...prev, isScanning: false }));
  };

  const formatNumber = (num) => { if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'; if (num >= 1000) return (num / 1000).toFixed(1) + 'K'; return num?.toString() || '0'; };

  return (
    <div className="h-full flex flex-col">
      {/* Top Status Bar */}
      <motion.header initial={{ y: -50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-16 glass-card border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className={`status-dot ${stats.threatsBlocked > 0 ? 'bg-red-500 text-red-500' : 'bg-green-500 text-green-500'}`} />
            <span className="text-white font-medium">MAX Security</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setAutopilot(!autopilot)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm transition-all ${autopilot ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
              <Bot className="w-3.5 h-3.5" />Autopilot {autopilot ? 'ON' : 'OFF'}
            </button>
            <button onClick={() => setVpn(!vpn)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm transition-all ${vpn ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}>
              {vpn ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}VPN {vpn ? 'ON' : 'OFF'}
            </button>
            <button onClick={() => setMaxMode(!maxMode)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm transition-all ${maxMode ? 'bg-pink-500/20 text-pink-400 border border-pink-500/30' : 'bg-slate-700/50 text-slate-400 border border-slate-600'}`}>
              <ShieldCheck className="w-3.5 h-3.5" />MAX Mode {maxMode ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2 window-no-drag">
          <button className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"><Minus className="w-4 h-4 text-slate-400" /></button>
          <button className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"><Minimize2 className="w-4 h-4 text-slate-400" /></button>
          <button className="w-8 h-8 rounded-lg bg-red-500/20 hover:bg-red-500/40 flex items-center justify-center transition-colors"><X className="w-4 h-4 text-red-400" /></button>
        </div>
      </motion.header>

      {/* Content */}
      <div className="flex-1 overflow-auto p-8">
        {/* Hero */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} className="glass-card rounded-3xl p-8 mb-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-transparent" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl" />
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <motion.h2 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="text-5xl font-bold text-white mb-4">
                {isScanning ? <span className="flex items-center gap-3"><Loader2 className="w-10 h-10 animate-spin text-pink-500" />Scanning...</span> : scanResults?.cancelled ? <span className="text-amber-500">SCAN CANCELLED</span> : scanResults?.infectedFiles?.length > 0 ? <span className="text-red-500">THREAT FOUND</span> : scanResults ? <span className="gradient-text">SCAN COMPLETE</span> : <>YOU ARE <span className="gradient-text">SAFE</span></>}
              </motion.h2>
              <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-slate-400 text-lg max-w-md">
                {isScanning ? `Scanning: ${scanProgress?.currentFile || 'Starting...'}` : scanResults ? `Scanned ${scanResults.totalFiles} files - Found ${(scanResults.infectedFiles?.length || 0) + (scanResults.suspiciousFiles?.length || 0)} threats` : 'Continuously guarding against threats to ensure your peace of mind.'}
              </motion.p>
              <motion.button initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} onClick={() => isScanning ? stopScan() : startScan('full')} className={`mt-6 flex items-center gap-2 px-6 py-3 ${isScanning ? 'bg-red-500 hover:bg-red-600' : 'pink-gradient hover:opacity-90'} rounded-xl font-semibold text-white transition-opacity`}>
                {isScanning ? <StopCircle className="w-5 h-5" /> : <Scan className="w-5 h-5" />}{isScanning ? 'Stop Scan' : 'Run Full Scan'}<ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>
            <motion.div initial={{ rotate: -10, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} className="relative">
              <div className="w-64 h-64 relative">
                <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className="absolute inset-0 flex items-center justify-center">
                  <div className={`w-48 h-48 rounded-3xl flex items-center justify-center ${isScanning ? 'bg-gradient-to-br from-pink-500 to-purple-500 animate-pulse' : scanResults?.infectedFiles?.length > 0 ? 'bg-gradient-to-br from-red-500 to-orange-500 red-glow' : 'pink-gradient purple-glow'}`}>
                    {isScanning ? <Loader2 className="w-20 h-20 text-white animate-spin" /> : scanResults?.infectedFiles?.length > 0 ? <AlertTriangle className="w-20 h-20 text-white" /> : <Shield className="w-28 h-28 text-white" />}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
          <AnimatePresence>{isScanning && scanProgress && (<motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-6"><div className="flex justify-between text-sm text-slate-400 mb-2"><span>Files scanned: {scanProgress.totalFiles}</span><span>Threats: {scanProgress.infectedCount + scanProgress.suspiciousCount}</span></div><div className="h-2 bg-white/10 rounded-full overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 2, repeat: Infinity }} className="h-full pink-gradient rounded-full" /></div></motion.div>)}</AnimatePresence>
          <AnimatePresence>{scanResults && !isScanning && (<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 grid grid-cols-4 gap-4"><div className="bg-white/5 rounded-lg p-3 text-center"><p className="text-2xl font-bold text-white">{scanResults.totalFiles}</p><p className="text-xs text-slate-400">Total Files</p></div><div className="bg-red-500/20 rounded-lg p-3 text-center"><p className="text-2xl font-bold text-red-500">{scanResults.infectedFiles?.length || 0}</p><p className="text-xs text-slate-400">Infected</p></div><div className="bg-amber-500/20 rounded-lg p-3 text-center"><p className="text-2xl font-bold text-amber-500">{scanResults.suspiciousFiles?.length || 0}</p><p className="text-xs text-slate-400">Suspicious</p></div><div className="bg-green-500/20 rounded-lg p-3 text-center"><p className="text-2xl font-bold text-green-500">{(scanResults.totalFiles || 0) - (scanResults.infectedFiles?.length || 0) - (scanResults.suspiciousFiles?.length || 0)}</p><p className="text-xs text-slate-400">Safe</p></div></motion.div>)}</AnimatePresence>
        </motion.div>

        {/* Action Cards */}
        <div className="grid grid-cols-4 gap-6 mb-8">
          {actionCards.map((card, index) => (<motion.div key={card.id} custom={index} variants={cardVariants} initial="hidden" animate="visible" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => startScan(card.id)} className={`glass-card rounded-2xl p-6 cursor-pointer glass-card-hover ${card.highlight ? 'action-card-highlight' : ''} ${isScanning ? 'opacity-50 pointer-events-none' : ''}`}><div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${card.color} flex items-center justify-center mb-4`}>{isScanning && currentScanType === card.id ? <Loader2 className="w-7 h-7 text-white animate-spin" /> : <card.icon className="w-7 h-7 text-white" />}</div><h3 className="text-lg font-semibold text-white">{card.label}</h3><p className="text-sm text-slate-400 mt-1">{card.id === 'full' && 'Scan all drives'}{card.id === 'custom' && 'Select folders'}{card.id === 'device' && 'Scan all devices'}</p></motion.div>))}
        </div>

        {/* Stats */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="grid grid-cols-4 gap-4">
          <div className="glass-card rounded-xl p-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center"><ShieldCheck className="w-5 h-5 text-green-400" /></div><div><p className="text-2xl font-bold text-white">{stats.protection}%</p><p className="text-xs text-slate-400">Protection</p></div></div></div>
          <div className="glass-card rounded-xl p-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center"><Scan className="w-5 h-5 text-blue-400" /></div><div><p className="text-2xl font-bold text-white">{formatNumber(stats.filesScanned)}</p><p className="text-xs text-slate-400">Files Scanned</p></div></div></div>
          <div className="glass-card rounded-xl p-4"><div className="flex items-center gap-3"><div className={`w-10 h-10 rounded-lg ${stats.threatsBlocked > 0 ? 'bg-red-500/20' : 'bg-purple-500/20'} flex items-center justify-center`}><Activity className={`w-5 h-5 ${stats.threatsBlocked > 0 ? 'text-red-400' : 'text-purple-400'}`} /></div><div><p className="text-2xl font-bold text-white">{stats.threatsBlocked}</p><p className="text-xs text-slate-400">Threats Blocked</p></div></div></div>
          <div className="glass-card rounded-xl p-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center"><Shield className="w-5 h-5 text-pink-400" /></div><div><p className="text-2xl font-bold text-white">{stats.lastScan}</p><p className="text-xs text-slate-400">Last Scan</p></div></div></div>
        </motion.div>
      </div>

      {/* Footer */}
      <motion.footer initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }} className="h-12 glass-card border-t border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-pink-500" /><span className="text-sm text-slate-400">MAX SECURITY PLUS</span></div>
        <div className="text-xs text-slate-500">AI Sentinel Antivirus v1.0.0</div>
      </motion.footer>
    </div>
  );
}

export default Dashboard;
