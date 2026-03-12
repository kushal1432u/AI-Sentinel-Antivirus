const fs = require('fs');
const path = require('path');
const os = require('os');

const ScannerEngine = require('./scannerEngine.cjs');

class RealtimeProtection {
  constructor(options = {}) {
    this.scannerEngine = new ScannerEngine(options);
    this.watchers = [];
    this.isRunning = false;
    this.watchPaths = [];
    this.notificationCallback = options.notificationCallback || null;
    this.onThreatDetected = options.onThreatDetected || null;
    this.onFileDetected = options.onFileDetected || null;
    this.onScanStarted = options.onScanStarted || null;
    this.onQuarantined = options.onQuarantined || null;
    this.pendingFiles = new Set();
    this.scanDelay = options.scanDelay || 1000;
    this.knownFiles = new Set();
    this.maxFileSize = 50 * 1024 * 1024;
  }

  setNotificationCallback(callback) {
    this.notificationCallback = callback;
  }

  setOnThreatDetected(callback) {
    this.onThreatDetected = callback;
  }

  setOnFileDetected(callback) {
    this.onFileDetected = callback;
  }

  setOnScanStarted(callback) {
    this.onScanStarted = callback;
  }

  setOnQuarantined(callback) {
    this.onQuarantined = callback;
  }

  getWatchPaths() {
    const homedir = os.homedir();
    const paths = [
      path.join(homedir, 'Downloads'),
      path.join(homedir, 'Desktop'),
      path.join(os.tmpdir(), 'Temp')
    ];
    return paths.filter(p => fs.existsSync(p));
  }

  async start(watchPaths = null) {
    if (this.isRunning) {
      console.log('[RealtimeProtection] Already running');
      return { success: false, message: 'Already running' };
    }

    const targetPaths = watchPaths || this.getWatchPaths();
    
    console.log('[RealtimeProtection] Starting monitoring on:', targetPaths);

    for (const targetPath of targetPaths) {
      if (!fs.existsSync(targetPath)) {
        console.log('[RealtimeProtection] Path does not exist:', targetPath);
        continue;
      }

      this.initializeKnownFiles(targetPath);

      try {
        const watcher = fs.watch(targetPath, { recursive: false }, (eventType, filename) => {
          if (eventType === 'rename' && filename) {
            const fullPath = path.join(targetPath, filename);
            this.handleFileEvent(fullPath);
          }
        });

        watcher.on('error', (error) => {
          console.error('[RealtimeProtection] Watcher error for', targetPath, ':', error);
        });

        this.watchers.push(watcher);
        this.watchPaths.push(targetPath);
        console.log('[RealtimeProtection] Watching:', targetPath);
      } catch (err) {
        console.error('[RealtimeProtection] Failed to watch', targetPath, ':', err);
      }
    }

    this.isRunning = true;
    console.log('[RealtimeProtection] Realtime protection started on', this.watchPaths.length, 'folders');
    
    return { success: true, message: 'Realtime protection started', watchPaths: this.watchPaths };
  }

  initializeKnownFiles(dirPath) {
    try {
      const files = fs.readdirSync(dirPath);
      for (const file of files) {
        const fullPath = path.join(dirPath, file);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.isFile()) {
            this.knownFiles.add(fullPath);
          }
        } catch (e) {
          // Skip inaccessible files
        }
      }
    } catch (err) {
      console.log('[RealtimeProtection] Could not read initial files:', err.message);
    }
  }

  handleFileEvent(filePath) {
    if (this.pendingFiles.has(filePath)) return;
    
    try {
      if (!fs.existsSync(filePath)) return;
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) return;
      if (stat.size > this.maxFileSize) {
        console.log('[RealtimeProtection] Skipping large file:', filePath);
        return;
      }
      
      if (this.knownFiles.has(filePath)) return;
      
      this.knownFiles.add(filePath);
      this.pendingFiles.add(filePath);

      console.log('[RealtimeProtection] New file detected:', path.basename(filePath));

      setTimeout(async () => {
        await this.handleNewFile(filePath);
        this.pendingFiles.delete(filePath);
      }, this.scanDelay);
    } catch (err) {
      // File might have been deleted
    }
  }

  async stop() {
    if (!this.isRunning) {
      return { success: false, message: 'Not running' };
    }

    for (const watcher of this.watchers) {
      try {
        watcher.close();
      } catch (e) {
        // Ignore close errors
      }
    }
    this.watchers = [];
    this.isRunning = false;
    this.watchPaths = [];
    this.knownFiles.clear();
    
    console.log('[RealtimeProtection] Realtime protection stopped');
    return { success: true, message: 'Realtime protection stopped' };
  }

  async handleNewFile(filePath) {
    const fileName = path.basename(filePath);
    console.log('[RealtimeProtection] Processing file:', fileName);

    if (this.onFileDetected) {
      this.onFileDetected({ path: filePath, name: fileName });
    }

    console.log('[RealtimeProtection] Scanning for malware:', fileName);

    if (this.onScanStarted) {
      this.onScanStarted({ path: filePath, name: fileName });
    }

    try {
      const scanResult = await this.scannerEngine.scanFile(filePath, { isDownloads: true });

      console.log('[RealtimeProtection] Scan result for', fileName, ':', scanResult.status, scanResult.threat || '');

      if (scanResult.status === 'Infected' || scanResult.status === 'Suspicious') {
        console.log('[RealtimeProtection] THREAT DETECTED:', scanResult.threat, 'in', fileName);

        this.scannerEngine.saveThreat(filePath, {
          threat: scanResult.threat,
          severity: scanResult.severity,
          type: scanResult.type
        });

        if (this.onThreatDetected) {
          this.onThreatDetected({
            file: fileName,
            path: filePath,
            threat: scanResult.threat,
            status: scanResult.status,
            severity: scanResult.severity,
            detectionMethod: scanResult.detectionMethod
          });
        }

        this.logThreat(fileName, filePath, scanResult);

        this.showNotification(
          'AI Sentinel Antivirus - Threat Detected!',
          `Malware found: ${scanResult.threat || 'Unknown threat'} in ${fileName}`
        );

        const quarantineResult = await this.scannerEngine.quarantineFile(filePath, {
          threat: scanResult.threat,
          severity: scanResult.severity,
          type: scanResult.type
        });

        if (quarantineResult.success) {
          console.log('[RealtimeProtection] File quarantined:', fileName);
          
          this.scannerEngine.updateThreatStatus(filePath, 'quarantined');
          
          if (this.onQuarantined) {
            this.onQuarantined({
              file: fileName,
              path: filePath,
              threat: scanResult.threat,
              quarantinedPath: quarantineResult.record.quarantinedPath
            });
          }

          this.showNotification(
            'AI Sentinel Antivirus - File Quarantined',
            `${fileName} has been moved to quarantine`
          );
        } else {
          console.error('[RealtimeProtection] Failed to quarantine file:', quarantineResult.error);
        }
      } else {
        console.log('[RealtimeProtection] File is safe:', fileName);
      }
    } catch (err) {
      console.error('[RealtimeProtection] Error scanning file:', err);
    }
  }

  logThreat(fileName, filePath, scanResult) {
    try {
      const logDir = path.join(__dirname, '..', 'logs');
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      
      const logFile = path.join(logDir, 'threats.log');
      const timestamp = new Date().toISOString();
      const logEntry = `[${timestamp}] THREAT DETECTED: ${fileName}\n`;
      const logEntry2 = `  Path: ${filePath}\n`;
      const logEntry3 = `  Threat: ${scanResult.threat || 'Unknown'}\n`;
      const logEntry4 = `  Status: ${scanResult.status}\n`;
      const logEntry5 = `  Severity: ${scanResult.severity || 'high'}\n`;
      const logEntry6 = `  Detection: ${scanResult.detectionMethod || 'signature'}\n\n`;
      
      fs.appendFileSync(logFile, logEntry + logEntry2 + logEntry3 + logEntry4 + logEntry5 + logEntry6);
      console.log('[RealtimeProtection] Threat logged to:', logFile);
    } catch (err) {
      console.error('[RealtimeProtection] Failed to log threat:', err);
    }
  }

  showNotification(title, body) {
    console.log('[RealtimeProtection] NOTIFICATION:', title, '-', body);
    if (this.notificationCallback) {
      this.notificationCallback({ title, body });
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      watchPaths: this.watchPaths,
      filesTracked: this.knownFiles.size
    };
  }
}

module.exports = RealtimeProtection;
