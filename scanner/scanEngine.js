const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EventEmitter } = require('events');

const SignatureEngine = require('./signatureEngine');
const EntropyEngine = require('./entropyEngine');
const BehaviorEngine = require('./behaviorEngine');
const VirusTotalEngine = require('./virusTotalEngine');
const FileMonitor = require('./fileMonitor');

class ScanEngine extends EventEmitter {
  constructor(options = {}) {
    super();
    this.signatureEngine = new SignatureEngine(options.signatureEngine);
    this.entropyEngine = new EntropyEngine(options.entropyEngine);
    this.virusTotalEngine = new VirusTotalEngine(options.virusTotalEngine);
    this.behaviorEngine = new BehaviorEngine(options.behaviorEngine);
    this.fileMonitor = new FileMonitor(options.fileMonitor);
    
    this.suspiciousExtensions = options.suspiciousExtensions || [
      '.exe', '.bat', '.dll', '.ps1', '.vbs', '.js', '.cmd', 
      '.scr', '.msi', '.jar', '.hta', '.reg', '.inf', '.com'
    ];
    
    this.scanStats = {
      totalFiles: 0,
      scannedFiles: 0,
      safeFiles: 0,
      suspiciousFiles: 0,
      infectedFiles: 0,
      errors: 0
    };

    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.fileMonitor.on('file-scanned', (result) => {
      this.emit('file-scanned', result);
    });

    this.fileMonitor.on('file-detected', (file) => {
      this.emit('file-detected', file);
    });
  }

  setVirusTotalApiKey(apiKey) {
    this.virusTotalEngine.setApiKey(apiKey);
  }

  startFileMonitor(watchPaths) {
    this.fileMonitor.setScanCallback(async (filePath) => {
      const result = await this.scanFile(filePath);
      return result;
    });
    this.fileMonitor.startMonitoring(watchPaths);
  }

  stopFileMonitor() {
    this.fileMonitor.stopMonitoring();
  }

  startBehaviorMonitor(watchPaths) {
    this.behaviorEngine.on('alert', (alert) => {
      this.emit('behavior-alert', alert);
    });
    this.behaviorEngine.startMonitoring(watchPaths);
  }

  stopBehaviorMonitor() {
    this.behaviorEngine.stopMonitoring();
  }

  resetStats() {
    this.scanStats = {
      totalFiles: 0,
      scannedFiles: 0,
      safeFiles: 0,
      suspiciousFiles: 0,
      infectedFiles: 0,
      errors: 0
    };
  }

  async scanFolder(folderPath, options = {}) {
    const { useVirusTotal = false, autoQuarantine = false } = options;
    
    this.resetStats();
    this.emit('scan-started', { path: folderPath });

    const results = {
      path: folderPath,
      totalFiles: 0,
      scannedFiles: [],
      infectedFiles: [],
      suspiciousFiles: [],
      safeFiles: [],
      errors: [],
      startTime: Date.now(),
      endTime: null
    };

    const files = await this.enumerateFiles(folderPath);
    results.totalFiles = files.length;

    for (const filePath of files) {
      try {
        const scanResult = await this.scanFile(filePath, { useVirusTotal });
        
        results.scannedFiles.push(scanResult);
        
        if (scanResult.status === 'Infected') {
          results.infectedFiles.push(scanResult);
          this.scanStats.infectedFiles++;
          
          if (autoQuarantine) {
            const quarantineResult = await this.quarantineFile(filePath, {
              threatType: scanResult.threatType,
              threatName: scanResult.threatName,
              severity: scanResult.severity
            });
            scanResult.quarantined = quarantineResult.success;
          }
        } else if (scanResult.status === 'Suspicious') {
          results.suspiciousFiles.push(scanResult);
          this.scanStats.suspiciousFiles++;
        } else {
          results.safeFiles.push(scanResult);
          this.scanStats.safeFiles++;
        }

        this.emit('scan-progress', {
          scanned: this.scanStats.scannedFiles,
          total: results.totalFiles,
          currentFile: filePath,
          stats: this.scanStats
        });

      } catch (err) {
        results.errors.push({ path: filePath, error: err.message });
        this.scanStats.errors++;
      }
    }

    results.endTime = Date.now();
    results.duration = results.endTime - results.startTime;
    results.stats = this.scanStats;

    this.emit('scan-complete', results);
    return results;
  }

  async scanFile(filePath, options = {}) {
    const { useVirusTotal = false } = options;
    
    try {
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) {
        return { path: filePath, status: 'Error', error: 'Not a file' };
      }

      const ext = path.extname(filePath).toLowerCase();
      const hash = await this.calculateHash(filePath);
      const fileName = path.basename(filePath);

      const result = {
        name: fileName,
        path: filePath,
        extension: ext,
        size: stat.size,
        hash: hash,
        status: 'Safe',
        threatName: null,
        threatType: null,
        severity: null,
        detections: [],
        scannedAt: new Date().toISOString()
      };

      const signatureResult = this.signatureEngine.scanFile(filePath);
      if (signatureResult.detected) {
        result.status = 'Infected';
        result.threatName = signatureResult.name;
        result.threatType = signatureResult.type;
        result.severity = signatureResult.severity;
        result.detections.push({
          engine: 'signature',
          name: signatureResult.name,
          type: signatureResult.type
        });
      }

      if (result.status === 'Safe') {
        const entropyResult = this.entropyEngine.analyzeFile(filePath);
        if (entropyResult.detected) {
          result.status = 'Suspicious';
          result.entropy = entropyResult.entropy;
          result.entropyReason = entropyResult.reason;
          result.detections.push({
            engine: 'entropy',
            name: 'High entropy detected',
            type: 'heuristic'
          });
        }
      }

      if (result.status === 'Safe' && this.suspiciousExtensions.includes(ext)) {
        result.status = 'Suspicious';
        result.detections.push({
          engine: 'extension',
          name: 'Suspicious extension',
          type: 'heuristic'
        });
      }

      if (useVirusTotal && this.virusTotalEngine.isConfigured() && result.status !== 'Infected') {
        const vtResult = await this.virusTotalEngine.analyzeFile(filePath);
        if (vtResult.found && vtResult.isThreat) {
          result.status = 'Infected';
          result.threatName = `VirusTotal: ${vtResult.detectionRatio}`;
          result.severity = vtResult.severity;
          result.detections.push({
            engine: 'virustotal',
            name: vtResult.detectionRatio,
            type: 'cloud'
          });
        }
      }

      this.scanStats.scannedFiles++;

      return result;
    } catch (err) {
      return {
        path: filePath,
        status: 'Error',
        error: err.message
      };
    }
  }

  async enumerateFiles(dirPath) {
    const files = [];
    
    const scan = async (currentPath) => {
      try {
        const items = fs.readdirSync(currentPath);
        
        for (const item of items) {
          const fullPath = path.join(currentPath, item);
          
          try {
            const stat = fs.statSync(fullPath);
            
            if (stat.isDirectory()) {
              await scan(fullPath);
            } else if (stat.isFile()) {
              files.push(fullPath);
            }
          } catch (err) {
            // Skip inaccessible files
          }
        }
      } catch (err) {
        // Skip inaccessible directories
      }
    };

    await scan(dirPath);
    return files;
  }

  async calculateHash(filePath) {
    return new Promise((resolve, reject) => {
      try {
        const hash = crypto.createHash('sha256');
        const stream = fs.createReadStream(filePath);
        
        stream.on('data', (data) => hash.update(data));
        stream.on('end', () => resolve(hash.digest('hex')));
        stream.on('error', reject);
      } catch (err) {
        reject(err);
      }
    });
  }

  async quarantineFile(filePath, metadata = {}) {
    const QuarantineManager = require('./quarantineManager');
    const qm = new QuarantineManager();
    return await qm.quarantineFile(filePath, metadata);
  }

  getStats() {
    return {
      ...this.scanStats,
      monitorStats: this.fileMonitor.getMonitorStats(),
      behaviorStats: this.behaviorEngine.getActivityStats()
    };
  }
}

module.exports = ScanEngine;
