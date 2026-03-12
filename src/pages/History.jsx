import { useState, useEffect } from 'react';
import { History as HistoryIcon, Clock, Shield, AlertTriangle, CheckCircle, HardDrive, FolderOpen, RefreshCw } from 'lucide-react';

function ScanHistory() {
  const [scanHistory, setScanHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadScanHistory();
  }, []);

  const loadScanHistory = async () => {
    setLoading(true);
    if (window.electron) {
      const history = await window.electron.getScanHistory();
      setScanHistory(history);
    }
    setLoading(false);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  const totalThreats = scanHistory.reduce((acc, s) => acc + (s.infected || 0) + (s.suspicious || 0), 0);
  const cleanScans = scanHistory.filter(s => s.infected === 0 && s.suspicious === 0).length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Scan History</h1>
          <p className="text-slate-400 mt-1">View past scan results and activity</p>
        </div>
        <button
          onClick={loadScanHistory}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-secondary rounded-xl p-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/20 rounded-lg">
              <HistoryIcon className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{scanHistory.length}</p>
              <p className="text-sm text-slate-400">Total Scans</p>
            </div>
          </div>
        </div>
        
        <div className="bg-secondary rounded-xl p-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-500/20 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{cleanScans}</p>
              <p className="text-sm text-slate-400">Clean Scans</p>
            </div>
          </div>
        </div>
        
        <div className="bg-secondary rounded-xl p-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/20 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{totalThreats}</p>
              <p className="text-sm text-slate-400">Total Threats Found</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-secondary rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Scans</h3>
        
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
            <p className="text-slate-400 mt-4">Loading history...</p>
          </div>
        ) : scanHistory.length > 0 ? (
          <div className="space-y-3">
            {scanHistory.map((scan) => (
              <div key={scan.id} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${(scan.infected || 0) > 0 ? 'bg-red-500/20' : (scan.suspicious || 0) > 0 ? 'bg-amber-500/20' : 'bg-green-500/20'}`}>
                    {(scan.infected || 0) > 0 ? (
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                    ) : (scan.suspicious || 0) > 0 ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-white font-medium">System Scan</p>
                    <p className="text-sm text-slate-400">{scan.path}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-white">
                    {scan.totalFiles} files
                    {(scan.infected || 0) > 0 && <span className="text-red-500 ml-2">{scan.infected} infected</span>}
                    {(scan.suspicious || 0) > 0 && <span className="text-amber-500 ml-2">{scan.suspicious} suspicious</span>}
                  </p>
                  <p className="text-xs text-slate-400">{formatDate(scan.date)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <HistoryIcon className="w-16 h-16 mx-auto mb-4 text-slate-500" />
            <h3 className="text-lg font-semibold text-white mb-2">No Scan History</h3>
            <p className="text-slate-400">Start a scan to see your history here</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ScanHistory;
