import { useState, useEffect } from 'react';
import { HardDrive, Play, Square, AlertTriangle, CheckCircle, Shield, RefreshCw } from 'lucide-react';

function FullScan() {
  const [drives, setDrives] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [results, setResults] = useState(null);
  const [selectedDrive, setSelectedDrive] = useState(null);
  const [scanAll, setScanAll] = useState(false);

  useEffect(() => {
    detectDrives();
    return () => {
      if (window.electron) {
        window.electron.removeScanProgressListener();
      }
    };
  }, []);

  const detectDrives = async () => {
    if (window.electron) {
      const driveList = await window.electron.detectDrives();
      setDrives(driveList);
    }
  };

  const startFullScan = async () => {
    setScanning(true);
    setScanAll(true);
    setResults(null);
    setProgress({ totalFiles: 0, currentFile: '', suspiciousCount: 0, infectedCount: 0, isScanning: true });

    if (window.electron) {
      window.electron.onScanProgress((prog) => {
        setProgress(prog);
      });

      const allResults = await window.electron.startFullScan();
      
      setResults(allResults);
      
      const stats = JSON.parse(localStorage.getItem('sentinelStats') || '{"totalScans":0,"threatsBlocked":0,"filesProtected":0,"lastScan":"Never"}');
      stats.totalScans += 1;
      stats.threatsBlocked += (allResults.infectedFiles?.length || 0) + (allResults.suspiciousFiles?.length || 0);
      stats.filesProtected += allResults.totalFiles || 0;
      stats.lastScan = new Date().toLocaleTimeString();
      localStorage.setItem('sentinelStats', JSON.stringify(stats));
    }

    setScanning(false);
    setScanAll(false);
    if (window.electron) {
      window.electron.removeScanProgressListener();
    }
  };

  const startScan = async (drivePath) => {
    setScanning(true);
    setSelectedDrive(drivePath);
    setScanAll(false);
    setResults(null);
    setProgress({ totalFiles: 0, currentFile: '', suspiciousCount: 0, infectedCount: 0, isScanning: true });

    if (window.electron) {
      window.electron.onScanProgress((prog) => {
        setProgress(prog);
      });

      const scanResults = await window.electron.scanFolder(drivePath);
      setResults(scanResults);
      
      const stats = JSON.parse(localStorage.getItem('sentinelStats') || '{"totalScans":0,"threatsBlocked":0,"filesProtected":0,"lastScan":"Never"}');
      stats.totalScans += 1;
      stats.threatsBlocked += (scanResults.infectedFiles?.length || 0) + (scanResults.suspiciousFiles?.length || 0);
      stats.filesProtected += scanResults.totalFiles || 0;
      stats.lastScan = new Date().toLocaleTimeString();
      localStorage.setItem('sentinelStats', JSON.stringify(stats));
    }

    setScanning(false);
    if (window.electron) {
      window.electron.removeScanProgressListener();
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Full Scan</h1>
          <p className="text-slate-400 mt-1">Perform a comprehensive system scan</p>
        </div>
        <button
          onClick={detectDrives}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Detect System Storage
        </button>
      </div>

      {drives.length > 0 && !scanning && (
        <div className="bg-secondary rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-500/20 rounded-lg">
              <Shield className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Complete System Scan</h3>
              <p className="text-sm text-slate-400">Scan all drives for comprehensive protection</p>
            </div>
          </div>
          <button
            onClick={startFullScan}
            className="flex items-center gap-2 px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-500/80 transition-colors"
          >
            <Play className="w-5 h-5" />
            Start Full System Scan
          </button>
        </div>
      )}

      {drives.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-white mb-4">Or scan individual drives</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {drives.map((drive) => (
              <div
                key={drive.path}
                className="bg-secondary rounded-xl p-5 border border-slate-700 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 bg-primary/20 rounded-lg">
                    <HardDrive className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{drive.letter}:</h3>
                    <p className="text-sm text-slate-400">{drive.label}</p>
                  </div>
                </div>
                <button
                  onClick={() => startScan(drive.path)}
                  disabled={scanning}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play className="w-4 h-4" />
                  Scan {drive.letter}:
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {scanning && progress && (
        <div className="bg-secondary rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-500/20 rounded-lg scanline-effect">
              <Shield className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <h3 className="font-semibold text-white">
                {scanAll ? 'Full System Scan in Progress' : `Scanning ${selectedDrive}`}
              </h3>
              <p className="text-sm text-slate-400">
                {scanAll ? 'Scanning all drives' : selectedDrive}
              </p>
            </div>
          </div>
          
          <div className="mb-4">
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-purple-500 animate-pulse-slow transition-all duration-300" style={{ width: '100%' }}></div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-slate-700/50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-white">{progress.totalFiles}</p>
              <p className="text-xs text-slate-400">Files Scanned</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-amber-500">{progress.suspiciousCount}</p>
              <p className="text-xs text-slate-400">Suspicious</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-red-500">{progress.infectedCount}</p>
              <p className="text-xs text-slate-400">Infected</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3 text-center">
              <p className="text-sm font-medium text-white truncate">{progress.currentFile.split('\\').pop() || 'Starting...'}</p>
              <p className="text-xs text-slate-400">Current File</p>
            </div>
          </div>
        </div>
      )}

      {results && (
        <div className="bg-secondary rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            {results.suspiciousFiles.length > 0 ? (
              <AlertTriangle className="w-6 h-6 text-amber-500" />
            ) : (
              <CheckCircle className="w-6 h-6 text-green-500" />
            )}
            <h3 className="text-lg font-semibold text-white">Full Scan Complete</h3>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-white">{results.totalFiles}</p>
              <p className="text-sm text-slate-400">Total Files</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-amber-500">{results.suspiciousFiles.length}</p>
              <p className="text-sm text-slate-400">Suspicious</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-green-500">{results.totalFiles - results.suspiciousFiles.length}</p>
              <p className="text-sm text-slate-400">Safe</p>
            </div>
          </div>

          {results.suspiciousFiles.length > 0 && (
            <div>
              <h4 className="font-semibold text-white mb-3">Suspicious Files Detected</h4>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">File Name</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Path</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.suspiciousFiles.map((file, index) => (
                      <tr key={index} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                        <td className="py-3 px-4 text-white">{file.name}</td>
                        <td className="py-3 px-4 text-slate-400 text-sm">{file.path}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-1 bg-amber-500/20 text-amber-500 rounded text-sm">
                            Suspicious
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default FullScan;
