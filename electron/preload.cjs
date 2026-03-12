const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  detectDrives: () => ipcRenderer.invoke('detect-drives'),
  
  scanFolder: (path) => ipcRenderer.invoke('scan-folder', path),
  
  cancelScan: () => ipcRenderer.invoke('cancel-scan'),
  
  isScanning: () => ipcRenderer.invoke('is-scanning'),
  
  onScanProgress: (callback) => {
    ipcRenderer.on('scan-progress', (event, progress) => callback(progress));
  },
  
  removeScanProgressListener: () => {
    ipcRenderer.removeAllListeners('scan-progress');
  },
  
  quarantineFile: (filePath, fileInfo) => ipcRenderer.invoke('quarantine-file', filePath, fileInfo),
  
  getQuarantinedFiles: () => ipcRenderer.invoke('get-quarantined-files'),
  
  getThreats: () => ipcRenderer.invoke('get-threats'),
  
  updateThreatStatus: (filePath, status) => ipcRenderer.invoke('update-threat-status', filePath, status),
  
  clearThreats: () => ipcRenderer.invoke('clear-threats'),
  
  restoreFile: (fileId) => ipcRenderer.invoke('restore-file', fileId),
  
  deleteQuarantinedFile: (fileId) => ipcRenderer.invoke('delete-quarantined-file', fileId),
  
  getScanHistory: () => ipcRenderer.invoke('get-scan-history'),
  
  getThreatLog: () => ipcRenderer.invoke('get-threat-log'),
  
  clearThreatLog: () => ipcRenderer.invoke('clear-threat-log'),
  
  startThreatMonitor: () => ipcRenderer.invoke('start-threat-monitor'),
  
  stopThreatMonitor: () => ipcRenderer.invoke('stop-threat-monitor'),
  
  onThreatEvent: (callback) => {
    ipcRenderer.on('threat-event', (event, data) => callback(data));
  },
  
  removeThreatMonitorListener: () => {
    ipcRenderer.removeAllListeners('threat-event');
  },
  
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  
  getQuickScanPaths: () => ipcRenderer.invoke('get-quick-scan-paths'),
  
  startFullScan: () => ipcRenderer.invoke('start-full-scan'),
  
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),

  startRealtimeProtection: (watchPath) => ipcRenderer.invoke('start-realtime-protection', watchPath),
  
  stopRealtimeProtection: () => ipcRenderer.invoke('stop-realtime-protection'),
  
  getRealtimeProtectionStatus: () => ipcRenderer.invoke('get-realtime-protection-status'),
  
  onRealtimeFileDetected: (callback) => {
    ipcRenderer.on('realtime-file-detected', (event, data) => callback(data));
  },
  
  onRealtimeScanStarted: (callback) => {
    ipcRenderer.on('realtime-scan-started', (event, data) => callback(data));
  },
  
  onRealtimeThreatDetected: (callback) => {
    ipcRenderer.on('realtime-threat-detected', (event, data) => callback(data));
  },
  
  onRealtimeFileQuarantined: (callback) => {
    ipcRenderer.on('realtime-file-quarantined', (event, data) => callback(data));
  },
  
  removeRealtimeListeners: () => {
    ipcRenderer.removeAllListeners('realtime-file-detected');
    ipcRenderer.removeAllListeners('realtime-scan-started');
    ipcRenderer.removeAllListeners('realtime-threat-detected');
    ipcRenderer.removeAllListeners('realtime-file-quarantined');
  },

  getProtectionStatus: () => ipcRenderer.invoke('get-protection-status'),
  
  toggleProtection: (type, enabled) => ipcRenderer.invoke('toggle-protection', type, enabled),
  
  onRansomwareAlert: (callback) => {
    ipcRenderer.on('ransomware-alert', (event, data) => callback(data));
  },
  
  onUSBThreat: (callback) => {
    ipcRenderer.on('usb-threat', (event, data) => callback(data));
  },
});
