import { useState } from 'react';
import { FolderOpen, Play, Square, AlertTriangle, CheckCircle, Shield, Trash2 } from 'lucide-react';

function CustomScan() {
  const [selectedPath, setSelectedPath] = useState('');
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [results, setResults] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);

  const selectFolder = async () => {
    if (window.electron) {
      const folderPath = await window.electron.selectFolder();
      if (folderPath) {
        setSelectedPath(folderPath);
      }
    }
  };

  const startScan = async () => {
    if (!selectedPath) return;
    
    setScanning(true);
    setResults(null);
    setProgress({ totalFiles: 0, currentFile: '', suspiciousCount: 0, infectedCount: 0 });

    if (window.electron) {
      window.electron.onScanProgress((prog) => {
        setProgress(prog);
      });

      const scanResults = await window.electron.scanFolder(selectedPath);
      setResults(scanResults);
      
      const stats = JSON.parse(localStorage.getItem('sentinelStats') || '{"totalScans":0,"threatsBlocked":0,"filesProtected":0,"lastScan":"Never"}');
      stats.totalScans += 1;
      stats.threatsBlocked += scanResults.suspiciousFiles.length;
      stats.filesProtected += scanResults.totalFiles;
      stats.lastScan = new Date().toLocaleTimeString();
      localStorage.setItem('sentinelStats', JSON.stringify(stats));

      const historyEntry = {
        id: Date.now(),
        path: selectedPath,
        date: new Date().toLocaleDateString(),
        time: new Date().toLocaleTimeString(),
        totalFiles: scanResults.totalFiles,
        suspiciousFiles: scanResults.suspiciousFiles.length,
      };
      setScanHistory(prev => [historyEntry, ...prev].slice(0, 10));
    }

    setScanning(false);
    if (window.electron) {
      window.electron.removeScanProgressListener();
    }
  };

  const quarantineFile = async (filePath, fileInfo) => {
    if (window.electron) {
      const result = await window.electron.quarantineFile(filePath, fileInfo);
      if (result.success) {
        setResults(prev => ({
          ...prev,
          suspiciousFiles: prev.suspiciousFiles.filter(f => f.path !== filePath),
        }));
      }
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Custom Scan</h1>
          <p className="text-slate-400 mt-1">Scan specific folders and files</p>
        </div>
      </div>

      <div className="bg-secondary rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Select Folder to Scan</h3>
        
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 p-4 bg-slate-700/50 rounded-lg">
              <FolderOpen className="w-6 h-6 text-primary" />
              <span className="flex-1 text-slate-300 truncate">
                {selectedPath || 'No folder selected'}
              </span>
            </div>
          </div>
          <button
            onClick={selectFolder}
            className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
          >
            Browse
          </button>
          <button
            onClick={startScan}
            disabled={!selectedPath || scanning}
            className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {scanning ? (
              <>
                <Square className="w-4 h-4" />
                Scanning...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Start Scan
              </>
            )}
          </button>
        </div>
      </div>

      {scanning && progress && (
        <div className="bg-secondary rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-amber-500/20 rounded-lg scanline-effect">
              <Shield className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h3 className="font-semibold text-white">Scanning in Progress</h3>
              <p className="text-sm text-slate-400">{selectedPath}</p>
            </div>
          </div>
          
          <div className="mb-4">
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500 animate-pulse-slow transition-all duration-300" style={{ width: '100%' }}></div>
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
            <h3 className="text-lg font-semibold text-white">Scan Complete</h3>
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
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Hash</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Status</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.suspiciousFiles.map((file, index) => (
                      <tr key={index} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                        <td className="py-3 px-4 text-white">{file.name}</td>
                        <td className="py-3 px-4 text-slate-400 text-sm">{file.path}</td>
                        <td className="py-3 px-4 text-slate-500 text-xs font-mono">{file.hash?.substring(0, 16)}...</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-1 bg-amber-500/20 text-amber-500 rounded text-sm">
                            Suspicious
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => quarantineFile(file.path, file)}
                            className="flex items-center gap-1 px-2 py-1 bg-red-500/20 text-red-500 rounded hover:bg-red-500/30 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            Quarantine
                          </button>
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

      {scanHistory.length > 0 && (
        <div className="bg-secondary rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Recent Custom Scans</h3>
          <div className="space-y-2">
            {scanHistory.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
                <div>
                  <p className="text-white text-sm">{entry.path}</p>
                  <p className="text-slate-400 text-xs">{entry.date} {entry.time}</p>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-slate-400">{entry.totalFiles} files</span>
                  <span className={entry.suspiciousFiles > 0 ? 'text-amber-500' : 'text-green-500'}>
                    {entry.suspiciousFiles} threats
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomScan;
