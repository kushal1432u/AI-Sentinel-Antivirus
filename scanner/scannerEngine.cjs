const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SignatureEngine = require('./signatureEngine.cjs');
const HeuristicEngine = require('./heuristicEngine.cjs');

class ScannerEngine {
  constructor(options = {}) {
    this.basePath = options.basePath || path.join(__dirname, '..');
    
    // Paths
    this.signaturePath = options.signaturePath || path.join(this.basePath, 'database', 'signatures.json');
    this.quarantinePath = options.quarantinePath || path.join(this.basePath, 'quarantine');
    
    // Engines
    this.signatureEngine = new SignatureEngine(this.signaturePath);
    this.heuristicEngine = new HeuristicEngine();
    
    // Configuration
    this.maxFileSize = options.maxFileSize || 100 * 1024 * 1024; // 100MB
    this.maxDepth = options.maxDepth || 10;
    this.progressInterval = options.progressInterval || 10;
    
    // Excluded folders
    this.excludedFolders = new Set([
      'node_modules', '$recycle.bin', 'windows', 'program files', 
      'program files (x86)', 'appdata', '.git', '.svn',
      'system volume information', 'perflogs', 'recovery',
      'boot', 'system32', 'syswow64'
    ]);
    
    // State
    this.isScanning = false;
    this.isCancelled = false;
    this.stats = {
      totalFiles: 0,
      scannedFiles: 0,
      infectedFiles: 0,
      suspiciousFiles: 0,
      safeFiles: 0,
      errors: 0
    };
    
    // Ensure quarantine directory exists
    this.ensureQuarantineDir();
  }

  ensureQuarantineDir() {
    if (!fs.existsSync(this.quarantinePath)) {
      fs.mkdirSync(this.quarantinePath, { recursive: true });
    }
  }

  isExcludedFolder(folderName) {
    return this.excludedFolders.has(folderName.toLowerCase());
  }

  calculateHash(filePath) {
    try {
      const stat = fs.statSync(filePath);
      if (stat.size > this.maxFileSize) return null;
      
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      
      return new Promise((resolve, reject) => {
        stream.on('data', data => hash.update(data));
        stream.on('end', () => resolve(hash.digest('hex')));
        stream.on('error', reject);
      });
    } catch (err) {
      return Promise.resolve(null);
    }
  }

  async scanFile(filePath, options = {}) {
    const { isDownloads = false, scanContent = true } = options;
    
    try {
      const stat = fs.statSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const fileName = path.basename(filePath);
      
      const result = {
        name: fileName,
        path: filePath,
        extension: ext,
        size: stat.size,
        hash: null,
        status: 'Safe',
        threat: null,
        type: null,
        severity: null,
        detectionMethod: null,
        scannedAt: new Date().toISOString()
      };

      // Skip files too large
      if (stat.size > this.maxFileSize) {
        return { ...result, status: 'Skipped', reason: 'File too large' };
      }

      // Calculate hash
      result.hash = await this.calculateHash(filePath);

      // 1. Signature-based detection
      if (scanContent) {
        const signatureResult = this.signatureEngine.scanFile(filePath);
        
        if (signatureResult.detected) {
          result.status = 'Infected';
          result.threat = signatureResult.threatName;
          result.type = signatureResult.type;
          result.severity = signatureResult.severity;
          result.detectionMethod = 'signature';
          return result;
        }
      }

      // 2. Heuristic detection
      const heuristicResult = this.heuristicEngine.analyzeFile(filePath, { isDownloads });
      
      if (heuristicResult.detected) {
        result.status = 'Suspicious';
        result.threat = heuristicResult.reasons.join(', ');
        result.type = 'heuristic';
        result.severity = heuristicResult.severity;
        result.detectionMethod = 'heuristic';
        return result;
      }

      return result;
    } catch (err) {
      return {
        name: path.basename(filePath),
        path: filePath,
        status: 'Error',
        error: err.message
      };
    }
  }

  async scanDirectory(dirPath, options = {}) {
    const { 
      onProgress = null, 
      recursive = true,
      depth = 0 
    } = options;

    if (this.isCancelled || depth > this.maxDepth) {
      return { cancelled: true };
    }

    const results = {
      files: [],
      infected: [],
      suspicious: [],
      safe: [],
      errors: [],
      cancelled: false
    };

    try {
      const items = fs.readdirSync(dirPath);
      
      for (const item of items) {
        if (this.isCancelled) {
          results.cancelled = true;
          break;
        }

        const fullPath = path.join(dirPath, item);
        
        try {
          const stat = fs.statSync(fullPath);
          
          if (stat.isDirectory()) {
            // Check if excluded
            if (!this.isExcludedFolder(item) && recursive) {
              const subResults = await this.scanDirectory(fullPath, {
                ...options,
                depth: depth + 1
              });
              
              results.files.push(...subResults.files);
              results.infected.push(...subResults.infected);
              results.suspicious.push(...subResults.suspicious);
              results.safe.push(...subResults.safe);
              results.errors.push(...subResults.errors);
              
              if (subResults.cancelled) {
                results.cancelled = true;
                break;
              }
            }
          } else if (stat.isFile()) {
            this.stats.scannedFiles++;
            
            // Check if file is in Downloads
            const isDownloads = dirPath.toLowerCase().includes('downloads');
            
            const fileResult = await this.scanFile(fullPath, { isDownloads });
            
            results.files.push(fileResult);
            
            if (fileResult.status === 'Infected') {
              results.infected.push(fileResult);
              this.stats.infectedFiles++;
            } else if (fileResult.status === 'Suspicious') {
              results.suspicious.push(fileResult);
              this.stats.suspiciousFiles++;
            } else if (fileResult.status === 'Safe') {
              results.safe.push(fileResult);
              this.stats.safeFiles++;
            } else if (fileResult.status === 'Error') {
              results.errors.push(fileResult);
              this.stats.errors++;
            }

            // Progress callback
            if (onProgress && this.stats.scannedFiles % this.progressInterval === 0) {
              onProgress({
                scanned: this.stats.scannedFiles,
                infected: this.stats.infectedFiles,
                suspicious: this.stats.suspiciousFiles,
                currentFile: fullPath,
                isScanning: true,
                cancelled: false
              });
              
              // Yield to prevent blocking
              await new Promise(resolve => setImmediate(resolve));
            }
          }
        } catch (err) {
          // Skip inaccessible files
        }
      }
    } catch (err) {
      console.error(`[Scanner] Error scanning directory ${dirPath}:`, err);
    }

    return results;
  }

  async startScan(targetPath, options = {}) {
    const { quickScan = false, onProgress = null } = options;
    
    if (this.isScanning) {
      return { error: 'Scan already in progress' };
    }

    this.isScanning = true;
    this.isCancelled = false;
    this.stats = {
      totalFiles: 0,
      scannedFiles: 0,
      infectedFiles: 0,
      suspiciousFiles: 0,
      safeFiles: 0,
      errors: 0
    };

    console.log(`[Scanner] Starting scan of: ${targetPath}`);
    
    const startTime = Date.now();
    
    try {
      const stat = fs.statSync(targetPath);
      let results;
      
      if (stat.isDirectory()) {
        results = await this.scanDirectory(targetPath, { onProgress });
      } else {
        const fileResult = await this.scanFile(targetPath);
        results = {
          files: [fileResult],
          infected: fileResult.status === 'Infected' ? [fileResult] : [],
          suspicious: fileResult.status === 'Suspicious' ? [fileResult] : [],
          safe: fileResult.status === 'Safe' ? [fileResult] : [],
          errors: fileResult.status === 'Error' ? [fileResult] : []
        };
      }

      const duration = Date.now() - startTime;
      
      console.log(`[Scanner] Scan complete in ${duration}ms`);
      console.log(`[Scanner] Files scanned: ${this.stats.scannedFiles}`);
      console.log(`[Scanner] Infected: ${this.stats.infectedFiles}`);
      console.log(`[Scanner] Suspicious: ${this.stats.suspiciousFiles}`);
      console.log(`[Scanner] Safe: ${this.stats.safeFiles}`);
      console.log(`[Scanner] Cancelled: ${results.cancelled}`);

      return {
        success: true,
        cancelled: results.cancelled,
        duration,
        stats: { ...this.stats },
        infected: results.infected,
        suspicious: results.suspicious,
        safe: results.safe,
        totalFiles: this.stats.scannedFiles
      };
    } catch (err) {
      console.error('[Scanner] Scan error:', err);
      return { error: err.message };
    } finally {
      this.isScanning = false;
    }
  }

  cancelScan() {
    if (this.isScanning) {
      this.isCancelled = true;
      console.log('[Scanner] Scan cancelled');
      return { success: true };
    }
    return { success: false, message: 'No scan in progress' };
  }

  async quarantineFile(filePath, threatInfo = {}) {
    try {
      const fileName = path.basename(filePath);
      const quarantinedName = `${Date.now()}_${fileName}`;
      const destinationPath = path.join(this.quarantinePath, quarantinedName);

      fs.copyFileSync(filePath, destinationPath);
      fs.unlinkSync(filePath);

      const record = {
        id: Date.now().toString(),
        originalPath: filePath,
        quarantinedPath: destinationPath,
        fileName: fileName,
        quarantinedAt: new Date().toISOString(),
        threat: threatInfo.threat || 'Unknown',
        severity: threatInfo.severity || 'high',
        type: threatInfo.type || 'unknown'
      };

      // Save quarantine record
      const dbPath = path.join(this.quarantinePath, 'quarantine-db.json');
      let db = { files: [] };
      
      if (fs.existsSync(dbPath)) {
        db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
      }
      
      db.files.push(record);
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

      console.log(`[Scanner] File quarantined: ${fileName}`);
      
      return { success: true, record };
    } catch (err) {
      console.error('[Scanner] Quarantine error:', err);
      return { success: false, error: err.message };
    }
  }

  getQuarantinedFiles() {
    try {
      const dbPath = path.join(this.quarantinePath, 'quarantine-db.json');
      if (fs.existsSync(dbPath)) {
        return JSON.parse(fs.readFileSync(dbPath, 'utf-8')).files;
      }
    } catch (err) {
      console.error('[Scanner] Error reading quarantine DB:', err);
    }
    return [];
  }

  saveThreat(filePath, threatInfo = {}) {
    try {
      const fileName = path.basename(filePath);
      const threatPath = path.join(this.basePath, 'database', 'threats.json');
      
      let threats = [];
      if (fs.existsSync(threatPath)) {
        threats = JSON.parse(fs.readFileSync(threatPath, 'utf-8'));
      }
      
      const threat = {
        file: fileName,
        path: filePath,
        threat: threatInfo.threat || 'Unknown',
        severity: threatInfo.severity || 'high',
        status: 'detected',
        time: new Date().toISOString()
      };
      
      threats.push(threat);
      fs.writeFileSync(threatPath, JSON.stringify(threats, null, 2));
      
      console.log(`[Scanner] Threat saved: ${fileName} - ${threatInfo.threat || 'Unknown'}`);
      return { success: true, threat };
    } catch (err) {
      console.error('[Scanner] Error saving threat:', err);
      return { success: false, error: err.message };
    }
  }

  updateThreatStatus(filePath, newStatus) {
    try {
      const threatPath = path.join(this.basePath, 'database', 'threats.json');
      
      if (!fs.existsSync(threatPath)) {
        return { success: false, error: 'Threat database not found' };
      }
      
      let threats = JSON.parse(fs.readFileSync(threatPath, 'utf-8'));
      
      const updated = threats.map(t => {
        if (t.path === filePath) {
          return { ...t, status: newStatus };
        }
        return t;
      });
      
      fs.writeFileSync(threatPath, JSON.stringify(updated, null, 2));
      
      return { success: true };
    } catch (err) {
      console.error('[Scanner] Error updating threat:', err);
      return { success: false, error: err.message };
    }
  }

  getThreats() {
    try {
      const threatPath = path.join(this.basePath, 'database', 'threats.json');
      if (fs.existsSync(threatPath)) {
        return JSON.parse(fs.readFileSync(threatPath, 'utf-8'));
      }
    } catch (err) {
      console.error('[Scanner] Error reading threats:', err);
    }
    return [];
  }

  clearThreats() {
    try {
      const threatPath = path.join(this.basePath, 'database', 'threats.json');
      fs.writeFileSync(threatPath, JSON.stringify([], null, 2));
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async restoreFile(fileId) {
    try {
      const dbPath = path.join(this.quarantinePath, 'quarantine-db.json');
      if (!fs.existsSync(dbPath)) {
        return { success: false, error: 'Quarantine DB not found' };
      }
      
      const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
      const record = db.files.find(f => f.id === fileId);
      
      if (!record) {
        return { success: false, error: 'File not found' };
      }

      // Restore file
      if (fs.existsSync(record.quarantinedPath)) {
        const targetDir = path.dirname(record.originalPath);
        if (!fs.existsSync(targetDir)) {
          fs.mkdirSync(targetDir, { recursive: true });
        }
        fs.copyFileSync(record.quarantinedPath, record.originalPath);
        fs.unlinkSync(record.quarantinedPath);
      }

      // Update DB
      db.files = db.files.filter(f => f.id !== fileId);
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

      console.log(`[Scanner] File restored: ${record.fileName}`);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async deleteQuarantinedFile(fileId) {
    try {
      const dbPath = path.join(this.quarantinePath, 'quarantine-db.json');
      if (!fs.existsSync(dbPath)) {
        return { success: false, error: 'Quarantine DB not found' };
      }
      
      const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
      const record = db.files.find(f => f.id === fileId);
      
      if (!record) {
        return { success: false, error: 'File not found' };
      }

      // Delete file
      if (fs.existsSync(record.quarantinedPath)) {
        fs.unlinkSync(record.quarantinedPath);
      }

      // Update DB
      db.files = db.files.filter(f => f.id !== fileId);
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

      console.log(`[Scanner] Quarantined file deleted: ${record.fileName}`);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  getStatus() {
    return {
      isScanning: this.isScanning,
      isCancelled: this.isCancelled,
      stats: { ...this.stats },
      signatureCount: this.signatureEngine.getSignatureCount()
    };
  }
}

module.exports = ScannerEngine;
