import { useState, useEffect } from 'react';
import { HardDrive, Play, Square, AlertTriangle, CheckCircle, Shield, RefreshCw } from 'lucide-react';

function QuickScan() {
  const [drives, setDrives] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [results, setResults] = useState(null);
  const [selectedDrive, setSelectedDrive] = useState(null);

  useEffect(() => {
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

  const startScan = async (drivePath) => {
    setScanning(true);
    setSelectedDrive(drivePath);
    setResults(null);
    setProgress({ totalFiles: 0, currentFile: '', suspiciousCount: 0, infectedCount: 0 });

    if (window.electron) {
      window.electron.onScanProgress((prog) => {
        setProgress(prog);
      });

      const scanResults = await window.electron.scanFolder(drivePath);
      setResults(scanResults);
      
      const stats = JSON.parse(localStorage.getItem('sentinelStats') || '{"totalScans":0,"threatsBlocked":0,"filesProtected":0,"lastScan":"Never"}');
      stats.totalScans += 1;
      stats.threatsBlocked += scanResults.suspiciousFiles.length;
      stats.filesProtected += scanResults.totalFiles;
      stats.lastScan = new Date().toLocaleTimeString();
      localStorage.setItem('sentinelStats', JSON.stringify(stats));

      if (scanResults.suspiciousFiles.length > 0) {
        const activity = JSON.parse(localStorage.getItem('sentinelActivity') || '[]');
        activity.unshift({
          type: 'threat',
          message: `Found ${scanResults.suspiciousFiles.length} suspicious file(s)`,
          time: new Date().toLocaleTimeString(),
        });
        localStorage.setItem('sentinelActivity', JSON.stringify(activity.slice(0, 20)));
      }
    }

    setScanning(false);
    if (window.electron) {
      window.electron.removeScanProgressListener();
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Quick Scan</h1>
          <p className="text-slate-400 mt-1">Scan critical system areas for threats</p>
        </div>
        <button
          onClick={detectDrives}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Detect System Storage
        </button>
      </div>

      {drives.length > 0 && (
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
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Total</span>
                  <span className="text-white">{formatBytes(drive.total)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Free</span>
                  <span className="text-green-500">{formatBytes(drive.free)}</span>
                </div>
              </div>
              <button
                onClick={() => startScan(drive.path)}
                disabled={scanning}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {scanning && selectedDrive === drive.path ? (
                  <>
                    <Square className="w-4 h-4" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Scan
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}

      {drives.length === 0 && !scanning && (
        <div className="bg-secondary rounded-xl p-12 text-center">
          <HardDrive className="w-16 h-16 mx-auto mb-4 text-slate-500" />
          <h3 className="text-lg font-semibold text-white mb-2">No Drives Detected</h3>
          <p className="text-slate-400 mb-4">Click "Detect System Storage" to find available drives</p>
          <button
            onClick={detectDrives}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Detect System Storage
          </button>
        </div>
      )}

      {scanning && progress && (
        <div className="bg-secondary rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary/20 rounded-lg scanline-effect">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Scanning in Progress</h3>
              <p className="text-sm text-slate-400">{selectedDrive}</p>
            </div>
          </div>
          
          <div className="mb-4">
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-primary animate-pulse-slow transition-all duration-300" style={{ width: '100%' }}></div>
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
            {(results.infectedFiles.length > 0 || results.suspiciousFiles.length > 0) ? (
              results.infectedFiles.length > 0 ? (
                <AlertTriangle className="w-6 h-6 text-red-500" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-amber-500" />
              )
            ) : (
              <CheckCircle className="w-6 h-6 text-green-500" />
            )}
            <h3 className="text-lg font-semibold text-white">Scan Complete</h3>
          </div>
          
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-white">{results.totalFiles}</p>
              <p className="text-sm text-slate-400">Total Files</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-red-500">{results.infectedFiles.length}</p>
              <p className="text-sm text-slate-400">Infected</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-amber-500">{results.suspiciousFiles.length}</p>
              <p className="text-sm text-slate-400">Suspicious</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-green-500">{results.totalFiles - results.infectedFiles.length - results.suspiciousFiles.length}</p>
              <p className="text-sm text-slate-400">Safe</p>
            </div>
          </div>

          {results.infectedFiles.length > 0 && (
            <div className="mb-6">
              <h4 className="font-semibold text-red-500 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Infected Files Detected
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-red-700">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">File Name</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Path</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Threat</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.infectedFiles.map((file, index) => (
                      <tr key={`infected-${index}`} className="border-b border-red-700/50 hover:bg-red-500/10">
                        <td className="py-3 px-4 text-white">{file.name}</td>
                        <td className="py-3 px-4 text-slate-400 text-sm">{file.path}</td>
                        <td className="py-3 px-4 text-red-500 text-sm">{file.threat}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-1 bg-red-500/20 text-red-500 rounded text-sm">
                            Infected
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {results.suspiciousFiles.length > 0 && (
            <div>
              <h4 className="font-semibold text-amber-500 mb-3">Suspicious Files Detected</h4>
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

export default QuickScan;
