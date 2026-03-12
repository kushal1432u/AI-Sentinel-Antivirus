const { app, BrowserWindow, ipcMain, dialog, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const log = require('electron-log');
const RealtimeProtection = require('../scanner/realtimeProtection.cjs');
const ProtectionManager = require('../security/protectionManager.cjs');
const RansomwareProtection = require('../security/ransomwareProtection.cjs');
const USBProtection = require('../security/usbProtection.cjs');
const NetworkProtection = require('../security/networkProtection.cjs');
const WebcamProtection = require('../security/webcamProtection.cjs');


log.transports.file.level = 'info';
log.transports.file.resolvePathFn = () => path.join(app.getPath('userData'), 'logs', 'main.log');

const isDev = !app.isPackaged;

log.info('AI Sentinel Antivirus starting...');

let mainWindow;

const SUSPICIOUS_EXTENSIONS = ['.exe', '.bat', '.dll', '.ps1', '.vbs', '.js', '.cmd', '.scr', '.msi', '.jar', '.hta', '.reg', '.inf'];

const EXCLUDED_FOLDERS = [
  'node_modules', '$Recycle.Bin', 'Windows', 'Program Files', 
  'Program Files (x86)', 'AppData', '.git', '.svn', 
  'System Volume Information', 'PerfLogs', 'Recovery'
];

const MAX_RECURSION_DEPTH = 10;
const MAX_FILE_SIZE = 100 * 1024 * 1024;

let isScanning = false;
let scanCancelled = false;

let realtimeProtection = null;
let ransomwareProtection = null;
let usbProtection = null;
let networkProtection = null;
let webcamProtection = null;

let signatures = {};

function loadSignatures() {
  try {
    const sigPath = path.join(__dirname, '..', 'database', 'signatures.json');
    if (fs.existsSync(sigPath)) {
      const data = JSON.parse(fs.readFileSync(sigPath, 'utf-8'));
      if (data.signatures && Array.isArray(data.signatures)) {
        signatures = {};
        for (const sig of data.signatures) {
          signatures[sig.id] = sig;
        }
      }
      log.info('Malware signatures loaded:', Object.keys(signatures).length, 'signatures');
    } else {
      log.warn('Signatures file not found');
      signatures = { eicar_test: { name: 'EICAR Test Virus', pattern: 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE', type: 'test', severity: 'high' } };
    }
  } catch (err) {
    log.error('Error loading signatures:', err);
    signatures = {};
  }
}

function isExcludedFolder(folderName) {
  const lower = folderName.toLowerCase();
  return EXCLUDED_FOLDERS.some(excluded => lower === excluded.toLowerCase());
}

function scanFileContent(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size > MAX_FILE_SIZE) return { detected: false, reason: 'File too large' };
    
    const buffer = Buffer.alloc(65536);
    const fd = fs.openSync(filePath, 'r');
    const bytesRead = fs.readSync(fd, buffer, 0, 65536, 0);
    fs.closeSync(fd);
    
    const content = buffer.toString('utf8', 0, bytesRead);
    
    for (const [sigKey, sig] of Object.entries(signatures)) {
      if (sig.pattern && content.includes(sig.pattern)) {
        return { detected: true, threat: sig.name, signature: sigKey, severity: sig.severity || 'high' };
      }
    }
    return { detected: false };
  } catch (err) {
    return { detected: false, error: err.message };
  }
}

function calculateFileHash(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size > MAX_FILE_SIZE) return null;
    const fileBuffer = fs.readFileSync(filePath);
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    return hashSum.digest('hex');
  } catch (err) {
    return null;
  }
}

async function scanFolder(folderPath, progressCallback) {
  if (isScanning) {
    log.warn('Scan already in progress');
    return { error: 'Scan already in progress', cancelled: true };
  }
  
  isScanning = true;
  scanCancelled = false;
  log.info(`Starting scan of: ${folderPath}`);
  
  const results = {
    totalFiles: 0,
    suspiciousFiles: [],
    infectedFiles: [],
    scannedFiles: [],
    results: [],
    cancelled: false,
  };

  loadSignatures();

  const scanDirectory = async (dirPath, depth = 0) => {
    if (scanCancelled || depth > MAX_RECURSION_DEPTH) return;

    try {
      const items = fs.readdirSync(dirPath);
      
      for (const item of items) {
        if (scanCancelled) {
          results.cancelled = true;
          break;
        }

        try {
          const fullPath = path.join(dirPath, item);
          const stat = fs.statSync(fullPath);
          
          if (stat.isDirectory()) {
            if (!isExcludedFolder(item)) {
              await scanDirectory(fullPath, depth + 1);
            }
          } else if (stat.isFile()) {
            results.totalFiles++;
            const ext = path.extname(item).toLowerCase();
            const isSuspiciousExt = SUSPICIOUS_EXTENSIONS.includes(ext);
            
            let hash = null;
            if (stat.size < MAX_FILE_SIZE) {
              hash = calculateFileHash(fullPath);
            }
            
            const contentScan = scanFileContent(fullPath);
            
            let status = 'Safe';
            let threat = null;
            
            if (contentScan.detected) {
              status = 'Infected';
              threat = contentScan.threat;
              log.info(`INFECTED: ${item} - ${threat}`);
            } else if (isSuspiciousExt) {
              status = 'Suspicious';
            }
            
            const fileInfo = {
              name: item,
              path: fullPath,
              extension: ext,
              size: stat.size,
              hash: hash,
              status: status,
              threat: threat,
              scannedAt: new Date().toISOString(),
            };
            
            results.scannedFiles.push(fileInfo);
            
            if (status === 'Infected') {
              results.infectedFiles.push(fileInfo);
              results.results.push({ file: item, path: fullPath, status: 'INFECTED', threat: threat });
              saveThreatToDB(fullPath, threat, 'critical');
            } else if (status === 'Suspicious') {
              results.suspiciousFiles.push(fileInfo);
              results.results.push({ file: item, path: fullPath, status: 'SUSPICIOUS', threat: 'Suspicious extension' });
              saveThreatToDB(fullPath, 'Suspicious extension', 'medium');
            }
            
            if (progressCallback && results.totalFiles % 10 === 0) {
              progressCallback({
                totalFiles: results.totalFiles,
                currentFile: fullPath,
                suspiciousCount: results.suspiciousFiles.length,
                infectedCount: results.infectedFiles.length,
                isScanning: true,
                cancelled: results.cancelled
              });
              await new Promise(resolve => setImmediate(resolve));
            }
          }
        } catch (err) {
          // Skip inaccessible files
        }
      }
    } catch (err) {
      log.warn(`Cannot read directory: ${dirPath}`);
    }
  };

  await scanDirectory(folderPath, 0);
  
  isScanning = false;
  scanCancelled = false;
  
  log.info(`Scan complete. Total: ${results.totalFiles}, Infected: ${results.infectedFiles.length}, Suspicious: ${results.suspiciousFiles.length}, Cancelled: ${results.cancelled}`);
  
  if (progressCallback) {
    progressCallback({
      totalFiles: results.totalFiles,
      currentFile: '',
      suspiciousCount: results.suspiciousFiles.length,
      infectedCount: results.infectedFiles.length,
      isScanning: false,
      cancelled: results.cancelled
    });
  }
  
  return results;
}

function cancelScan() {
  if (isScanning) {
    log.info('Scan cancellation requested');
    scanCancelled = true;
    return { success: true };
  }
  return { success: false, message: 'No scan in progress' };
}

function createWindow() {
  log.info('Creating main window...');
  
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#0f172a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    frame: true,
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    log.info('Main window shown');
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173').catch(err => {
      log.error('Error loading dev URL:', err);
    });
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html')).catch(err => {
      log.error('Error loading production file:', err);
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  log.info('Window created successfully');
}

function detectDrives() {
  log.info('Detecting system drives...');
  const drives = [];
  const letters = 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  
  for (const letter of letters) {
    const drivePath = `${letter}:\\`;
    try {
      if (fs.existsSync(drivePath)) {
        const stats = fs.statfsSync(drivePath);
        drives.push({
          letter: letter,
          path: drivePath,
          label: `Local Disk (${letter}:)`,
          total: stats.bsize * stats.blocks,
          free: stats.bsize * stats.bfree,
        });
        log.info(`Found drive: ${drivePath}`);
      }
    } catch (err) {
      // Drive not accessible
    }
  }
  
  return drives;
}

function getQuarantinePath() {
  const quarantinePath = path.join(app.getPath('userData'), 'quarantine');
  if (!fs.existsSync(quarantinePath)) {
    fs.mkdirSync(quarantinePath, { recursive: true });
  }
  return quarantinePath;
}

function getQuarantineDB() {
  const dbPath = path.join(app.getPath('userData'), 'quarantine-db.json');
  try {
    if (fs.existsSync(dbPath)) {
      return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    }
  } catch (err) {
    log.error('Error reading quarantine DB:', err);
  }
  return { files: [] };
}

function saveQuarantineDB(db) {
  const dbPath = path.join(app.getPath('userData'), 'quarantine-db.json');
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
}

function quarantineFile(filePath, fileInfo) {
  log.info(`Quarantining file: ${filePath}`);
  
  const quarantinePath = getQuarantinePath();
  const fileName = path.basename(filePath);
  const quarantinedName = `${Date.now()}_${fileName}`;
  const destinationPath = path.join(quarantinePath, quarantinedName);
  
  try {
    fs.copyFileSync(filePath, destinationPath);
    fs.unlinkSync(filePath);
    
    const db = getQuarantineDB();
    const record = {
      id: Date.now().toString(),
      originalPath: filePath,
      quarantinedPath: destinationPath,
      fileName: fileName,
      hash: fileInfo.hash,
      quarantinedAt: new Date().toISOString(),
      status: 'quarantined',
    };
    
    db.files.push(record);
    saveQuarantineDB(db);
    
    log.info(`File quarantined: ${fileName}`);
    return { success: true, record };
  } catch (err) {
    log.error('Error quarantining file:', err);
    return { success: false, error: err.message };
  }
}

function restoreFile(fileId) {
  const db = getQuarantineDB();
  const record = db.files.find(f => f.id === fileId);
  
  if (!record) {
    return { success: false, error: 'File not found in quarantine' };
  }
  
  try {
    if (fs.existsSync(record.quarantinedPath)) {
      fs.copyFileSync(record.quarantinedPath, record.originalPath);
      fs.unlinkSync(record.quarantinedPath);
    }
    
    db.files = db.files.filter(f => f.id !== fileId);
    saveQuarantineDB(db);
    
    log.info(`File restored: ${record.fileName}`);
    return { success: true };
  } catch (err) {
    log.error('Error restoring file:', err);
    return { success: false, error: err.message };
  }
}

function deleteQuarantinedFile(fileId) {
  const db = getQuarantineDB();
  const record = db.files.find(f => f.id === fileId);
  
  if (!record) {
    return { success: false, error: 'File not found' };
  }
  
  try {
    if (fs.existsSync(record.quarantinedPath)) {
      fs.unlinkSync(record.quarantinedPath);
    }
    
    db.files = db.files.filter(f => f.id !== fileId);
    saveQuarantineDB(db);
    
    log.info(`Quarantined file deleted: ${record.fileName}`);
    return { success: true };
  } catch (err) {
    log.error('Error deleting quarantined file:', err);
    return { success: false, error: err.message };
  }
}

function getQuarantinedFiles() {
  return getQuarantineDB().files;
}

function selectFolder() {
  return dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
}

function getScanHistoryDB() {
  const dbPath = path.join(app.getPath('userData'), 'scan-history.json');
  try {
    if (fs.existsSync(dbPath)) {
      return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    }
  } catch (err) {
    log.error('Error reading scan history:', err);
  }
  return { scans: [] };
}

function saveScanHistory(history) {
  const dbPath = path.join(app.getPath('userData'), 'scan-history.json');
  fs.writeFileSync(dbPath, JSON.stringify(history, null, 2));
}

function addScanToHistory(scanResult, folderPath) {
  const history = getScanHistoryDB();
  const entry = {
    id: Date.now().toString(),
    date: new Date().toISOString(),
    path: folderPath,
    totalFiles: scanResult.totalFiles,
    infected: scanResult.infectedFiles?.length || 0,
    suspicious: scanResult.suspiciousFiles?.length || 0,
    safe: (scanResult.totalFiles || 0) - (scanResult.infectedFiles?.length || 0) - (scanResult.suspiciousFiles?.length || 0),
  };
  history.scans.unshift(entry);
  history.scans = history.scans.slice(0, 50);
  saveScanHistory(history);
  return entry;
}

function getScanHistory() {
  return getScanHistoryDB().scans;
}

function getThreatLogDB() {
  const dbPath = path.join(app.getPath('userData'), 'threat-log.json');
  try {
    if (fs.existsSync(dbPath)) {
      return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    }
  } catch (err) {
    log.error('Error reading threat log:', err);
  }
  return { events: [] };
}

function saveThreatLog(logData) {
  const dbPath = path.join(app.getPath('userData'), 'threat-log.json');
  fs.writeFileSync(dbPath, JSON.stringify(logData, null, 2));
}

function addThreatEvent(event) {
  const threatLog = getThreatLogDB();
  const newEvent = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    ...event
  };
  threatLog.events.unshift(newEvent);
  threatLog.events = threatLog.events.slice(0, 100);
  saveThreatLog(threatLog);
  return newEvent;
}

function getThreatLog() {
  return getThreatLogDB().events;
}

function clearThreatLog() {
  saveThreatLog({ events: [] });
}

function saveThreatToDB(filePath, threatName, severity) {
  try {
    const threatsPath = path.join(__dirname, '..', 'database', 'threats.json');
    let threats = [];
    
    if (fs.existsSync(threatsPath)) {
      threats = JSON.parse(fs.readFileSync(threatsPath, 'utf-8'));
    }
    
    const exists = threats.some(t => t.path === filePath);
    if (exists) {
      console.log('[Main] Threat already exists in database:', filePath);
      return { success: false, reason: 'Duplicate' };
    }
    
    const threat = {
      file: path.basename(filePath),
      path: filePath,
      threat: threatName || 'Unknown',
      severity: severity || 'high',
      status: 'detected',
      time: new Date().toISOString()
    };
    
    threats.push(threat);
    fs.writeFileSync(threatsPath, JSON.stringify(threats, null, 2));
    console.log('[Main] Threat saved to database:', threat.file, '-', threat.threat);
    return { success: true, threat };
  } catch (err) {
    console.error('[Main] Error saving threat:', err);
    return { success: false, error: err.message };
  }
}

function updateThreatStatusInDB(filePath, status) {
  try {
    const threatsPath = path.join(__dirname, '..', 'database', 'threats.json');
    if (!fs.existsSync(threatsPath)) return;
    
    let threats = JSON.parse(fs.readFileSync(threatsPath, 'utf-8'));
    threats = threats.map(t => {
      if (t.path === filePath) {
        return { ...t, status: status };
      }
      return t;
    });
    fs.writeFileSync(threatsPath, JSON.stringify(threats, null, 2));
    return { success: true };
  } catch (err) {
    console.error('[Main] Error updating threat status:', err);
    return { success: false };
  }
}

function initializeRealtimeProtection() {
  const downloadsPath = app.getPath('downloads');
  
  realtimeProtection = new RealtimeProtection({
    scanDelay: 1000
  });

  realtimeProtection.setOnFileDetected((data) => {
    console.log('[Main] File detected:', data.name);
    addThreatEvent({ type: 'realtime', title: 'File Detected', message: `New file: ${data.name}`, file: data.path });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('realtime-file-detected', data);
    }
  });

  realtimeProtection.setOnScanStarted((data) => {
    console.log('[Main] Scan started for:', data.name);
    addThreatEvent({ type: 'realtime', title: 'Scan Started', message: `Scanning: ${data.name}`, file: data.path });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('realtime-scan-started', data);
    }
  });

  realtimeProtection.setOnThreatDetected((data) => {
    console.log('[Main] Threat detected:', data.threat, 'in', data.file);
    addThreatEvent({ type: 'threat', title: 'Threat Detected', message: `${data.threat} in ${data.file}`, file: data.path, severity: data.severity });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('realtime-threat-detected', data);
    }
  });

  realtimeProtection.setOnQuarantined((data) => {
    console.log('[Main] File quarantined:', data.file);
    addThreatEvent({ type: 'quarantine', title: 'File Quarantined', message: `${data.file} moved to quarantine`, file: data.path });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('realtime-file-quarantined', data);
    }
  });

  realtimeProtection.setNotificationCallback(({ title, body }) => {
    if (Notification.isSupported()) {
      const notification = new Notification({
        title: title,
        body: body,
        icon: path.join(__dirname, '../public/icon.png')
      });
      notification.show();
    }
  });

  console.log('[Main] Realtime protection initialized - will monitor Downloads, Desktop, Temp');
  
  ransomwareProtection = new RansomwareProtection();
  ransomwareProtection.setNotificationCallback(({ title, body }) => {
    if (Notification.isSupported()) {
      new Notification({ title, body }).show();
    }
  });
  ransomwareProtection.setOnThreatDetected((data) => {
    addThreatEvent({ type: 'ransomware', title: 'Ransomware Alert', message: data.message, file: data.path });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('ransomware-alert', data);
    }
  });
  
  usbProtection = new USBProtection();
  usbProtection.setScannerEngine(realtimeProtection.scannerEngine);
  usbProtection.setNotificationCallback(({ title, body }) => {
    if (Notification.isSupported()) {
      new Notification({ title, body }).show();
    }
  });
  usbProtection.setOnDeviceInserted((data) => {
    addThreatEvent({ type: 'usb', title: 'USB Device', message: `Device inserted: ${data.path}`, file: data.path });
  });
  usbProtection.setOnThreatDetected((data) => {
    addThreatEvent({ type: 'usb_threat', title: 'USB Threat', message: data.message, file: data.path });
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('usb-threat', data);
    }
  });
  
  networkProtection = new NetworkProtection();
  networkProtection.setNotificationCallback(({ title, body }) => {
    if (Notification.isSupported()) {
      new Notification({ title, body }).show();
    }
  });
  
  webcamProtection = new WebcamProtection();
  webcamProtection.setNotificationCallback(({ title, body }) => {
    if (Notification.isSupported()) {
      new Notification({ title, body }).show();
    }
  });
  webcamProtection.setOnCameraAccess((data) => {
    addThreatEvent({ type: 'webcam', title: 'Webcam Access', message: data.message, file: data.details });
  });
  
  ProtectionManager.registerModule('realtime', realtimeProtection);
  ProtectionManager.registerModule('ransomware', ransomwareProtection);
  ProtectionManager.registerModule('usb', usbProtection);
  ProtectionManager.registerModule('network', networkProtection);
  ProtectionManager.registerModule('webcam', webcamProtection);
  
  console.log('[Main] All protection modules initialized');
  return realtimeProtection;
}

let isMonitoringThreats = false;

function startThreatMonitor() {
  if (isMonitoringThreats) return;
  isMonitoringThreats = true;
  
  const homePath = app.getPath('home');
  const watchPaths = [path.join(homePath, 'Downloads'), path.join(homePath, 'Desktop'), path.join(homePath, 'Documents')].filter(p => fs.existsSync(p));
  
  for (const watchPath of watchPaths) {
    try {
      fs.watch(watchPath, { recursive: true }, (eventType, filename) => {
        if (eventType === 'rename' && filename) {
          const fullPath = path.join(watchPath, filename);
          const ext = path.extname(filename).toLowerCase();
          const scanExtensions = ['.exe', '.dll', '.bat', '.ps1', '.vbs', '.js', '.cmd', '.scr', '.com'];
          
          if (scanExtensions.includes(ext) && fs.existsSync(fullPath)) {
            addThreatEvent({ type: 'scan', title: 'New File Detected', message: `Scanning: ${filename}`, file: fullPath });
            
            const contentScan = scanFileContent(fullPath);
            if (contentScan.detected) {
              addThreatEvent({ type: 'threat', title: 'Threat Detected', message: `Malware: ${contentScan.threat}`, file: fullPath });
            }
          }
        }
      });
    } catch (err) {
      log.error('Error setting up threat monitor:', err);
    }
  }
  
  addThreatEvent({ type: 'monitor', title: 'Threat Monitoring Started', message: 'Real-time file monitoring activated' });
}

function stopThreatMonitor() {
  isMonitoringThreats = false;
  addThreatEvent({ type: 'monitor', title: 'Threat Monitoring Stopped', message: 'Real-time file monitoring deactivated' });
}

// IPC Handlers
ipcMain.handle('detect-drives', async () => {
  return detectDrives();
});

ipcMain.handle('scan-folder', async (event, folderPath) => {
  if (isScanning) {
    return { error: 'Scan already in progress', cancelled: true };
  }
  const result = await scanFolder(folderPath, (progress) => {
    event.sender.send('scan-progress', progress);
  });
  if (!result.cancelled) {
    addScanToHistory(result, folderPath);
  }
  return result;
});

ipcMain.handle('cancel-scan', async () => {
  return cancelScan();
});

ipcMain.handle('is-scanning', async () => {
  return { isScanning };
});

ipcMain.handle('quarantine-file', async (event, filePath, fileInfo) => {
  return quarantineFile(filePath, fileInfo);
});

ipcMain.handle('get-quarantined-files', async () => {
  return getQuarantinedFiles();
});

function getThreatsDB() {
  const dbPath = path.join(__dirname, '..', 'database', 'threats.json');
  try {
    if (fs.existsSync(dbPath)) {
      return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    }
  } catch (err) {
    log.error('Error reading threats DB:', err);
  }
  return [];
}

ipcMain.handle('get-threats', async () => {
  return getThreatsDB();
});

ipcMain.handle('update-threat-status', async (event, filePath, status) => {
  const threats = getThreatsDB();
  const updated = threats.map(t => {
    if (t.path === filePath) {
      return { ...t, status: status };
    }
    return t;
  });
  const dbPath = path.join(__dirname, '..', 'database', 'threats.json');
  fs.writeFileSync(dbPath, JSON.stringify(updated, null, 2));
  return { success: true };
});

ipcMain.handle('clear-threats', async () => {
  const dbPath = path.join(__dirname, '..', 'database', 'threats.json');
  fs.writeFileSync(dbPath, JSON.stringify([], null, 2));
  return { success: true };
});

ipcMain.handle('restore-file', async (event, fileId) => {
  return restoreFile(fileId);
});

ipcMain.handle('delete-quarantined-file', async (event, fileId) => {
  return deleteQuarantinedFile(fileId);
});

ipcMain.handle('get-scan-history', async () => {
  return getScanHistory();
});

ipcMain.handle('get-threat-log', async () => {
  return getThreatLog();
});

ipcMain.handle('clear-threat-log', async () => {
  clearThreatLog();
  return { success: true };
});

ipcMain.handle('start-threat-monitor', async () => {
  if (!realtimeProtection) {
    initializeRealtimeProtection();
  }
  const result = await realtimeProtection.start();
  return result;
});

ipcMain.handle('stop-threat-monitor', async () => {
  if (!realtimeProtection) {
    return { success: false, message: 'Not initialized' };
  }
  const result = await realtimeProtection.stop();
  return result;
});

ipcMain.handle('select-folder', async () => {
  const result = await selectFolder();
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('get-quick-scan-paths', async () => {
  const homePath = app.getPath('home');
  const quickPaths = [
    { name: 'Desktop', path: app.getPath('desktop') },
    { name: 'Downloads', path: app.getPath('downloads') },
    { name: 'Documents', path: app.getPath('documents') }
  ].filter(p => fs.existsSync(p.path));
  
  return quickPaths;
});

ipcMain.handle('start-full-scan', async (event) => {
  if (isScanning) {
    return { error: 'Scan already in progress', cancelled: true };
  }
  
  log.info('Starting full system scan...');
  const drives = detectDrives();
  
  const allResults = {
    totalFiles: 0,
    suspiciousFiles: [],
    infectedFiles: [],
    scannedFiles: [],
    safeFiles: [],
    results: [],
    cancelled: false,
  };

  for (const drive of drives) {
    if (scanCancelled) {
      allResults.cancelled = true;
      break;
    }
    
    log.info(`Scanning drive: ${drive.path}`);
    
    const result = await scanFolder(drive.path, (progress) => {
      progress.drive = drive.path;
      progress.drivesScanned = drives.indexOf(drive);
      progress.totalDrives = drives.length;
      event.sender.send('scan-progress', { ...progress, ...allResults });
    });
    
    if (result.error) {
      log.error(`Error scanning ${drive.path}:`, result.error);
      continue;
    }
    
    if (result.cancelled) {
      allResults.cancelled = true;
      break;
    }
    
    allResults.totalFiles += result.totalFiles || 0;
    allResults.suspiciousFiles = [...allResults.suspiciousFiles, ...(result.suspiciousFiles || [])];
    allResults.infectedFiles = [...allResults.infectedFiles, ...(result.infectedFiles || [])];
    allResults.scannedFiles = [...allResults.scannedFiles, ...(result.scannedFiles || [])];
  }

  if (!allResults.cancelled) {
    addScanToHistory(allResults, 'Full System Scan');
  }
  
  log.info(`Full scan complete. Total files: ${allResults.totalFiles}, Infected: ${allResults.infectedFiles.length}, Suspicious: ${allResults.suspiciousFiles.length}`);
  
  return allResults;
});

ipcMain.handle('get-system-info', async () => {
  return {
    platform: process.platform,
    homePath: app.getPath('home'),
    userData: app.getPath('userData'),
    downloads: app.getPath('downloads'),
    desktop: app.getPath('desktop'),
    documents: app.getPath('documents')
  };
});

ipcMain.handle('start-realtime-protection', async (event, watchPath) => {
  if (!realtimeProtection) {
    initializeRealtimeProtection();
  }
  const result = await realtimeProtection.start(watchPath);
  return result;
});

ipcMain.handle('stop-realtime-protection', async () => {
  if (!realtimeProtection) {
    return { success: false, message: 'Realtime protection not initialized' };
  }
  const result = await realtimeProtection.stop();
  return result;
});

ipcMain.handle('get-realtime-protection-status', async () => {
  if (!realtimeProtection) {
    return { isRunning: false, watchPaths: [] };
  }
  return realtimeProtection.getStatus();
});

ipcMain.handle('get-protection-status', async () => {
  return ProtectionManager.getAllStatuses();
});

ipcMain.handle('toggle-protection', async (event, type, enabled) => {
  console.log('[Main] Toggle protection:', type, enabled);
  
  ProtectionManager.set(type, enabled);
  
  switch (type) {
    case 'realtime':
      if (enabled && realtimeProtection) {
        await realtimeProtection.start();
      } else if (!enabled && realtimeProtection) {
        await realtimeProtection.stop();
      }
      break;
      
    case 'ransomware':
      if (enabled && ransomwareProtection) {
        await ransomwareProtection.start();
      } else if (!enabled && ransomwareProtection) {
        await ransomwareProtection.stop();
      }
      break;
      
    case 'usb':
      if (enabled && usbProtection) {
        await usbProtection.start();
      } else if (!enabled && usbProtection) {
        await usbProtection.stop();
      }
      break;
      
    case 'network':
      if (enabled && networkProtection) {
        await networkProtection.start();
      } else if (!enabled && networkProtection) {
        await networkProtection.stop();
      }
      break;
      
    case 'webcam':
      if (enabled && webcamProtection) {
        await webcamProtection.start();
      } else if (!enabled && webcamProtection) {
        await webcamProtection.stop();
      }
      break;
  }
  
  return { success: true, type, enabled };
});

app.whenReady().then(() => {
  log.info('App ready, creating window...');
  createWindow();

  initializeRealtimeProtection();
  
  const config = ProtectionManager.getConfig();
  
  if (config.realtime) {
    realtimeProtection.start().then(result => {
      log.info('Realtime protection auto-started:', result.message);
      addThreatEvent({ type: 'monitor', title: 'Realtime Protection', message: `Monitoring: ${result.watchPaths.join(', ')}` });
    }).catch(err => {
      log.error('Failed to start realtime protection:', err);
    });
  }
  
  if (config.ransomware) {
    ransomwareProtection.start().then(result => {
      log.info('Ransomware protection auto-started:', result.message);
    }).catch(err => {
      log.error('Failed to start ransomware protection:', err);
    });
  }
  
  if (config.usb) {
    usbProtection.start().then(result => {
      log.info('USB protection auto-started:', result.message);
    }).catch(err => {
      log.error('Failed to start USB protection:', err);
    });
  }
  
  if (config.network) {
    networkProtection.start().then(result => {
      log.info('Network protection auto-started:', result.message);
    }).catch(err => {
      log.error('Failed to start network protection:', err);
    });
  }
  
  if (config.webcam) {
    webcamProtection.start().then(result => {
      log.info('Webcam protection auto-started:', result.message);
    }).catch(err => {
      log.error('Failed to start webcam protection:', err);
    });
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  log.info('All windows closed');
  if (realtimeProtection) {
    realtimeProtection.stop();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

process.on('uncaughtException', (error) => {
  log.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason) => {
  log.error('Unhandled rejection:', reason);
});
