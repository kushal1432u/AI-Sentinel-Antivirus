const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app } = require('electron');

class QuarantineManager {
  constructor(options = {}) {
    this.quarantinePath = null;
    this.dbPath = null;
    this.db = { files: [] };
    this.initialize(options.quarantinePath);
  }

  initialize(customPath = null) {
    if (customPath) {
      this.quarantinePath = customPath;
    } else if (app && app.isPackaged !== undefined) {
      const userDataPath = app.isPackaged 
        ? app.getPath('userData')
        : path.join(__dirname, '..');
      this.quarantinePath = path.join(userDataPath, 'quarantine');
    } else {
      this.quarantinePath = path.join(__dirname, '..', 'quarantine');
    }

    this.dbPath = path.join(this.quarantinePath, 'quarantine-db.json');

    if (!fs.existsSync(this.quarantinePath)) {
      fs.mkdirSync(this.quarantinePath, { recursive: true });
    }

    this.loadDatabase();
  }

  loadDatabase() {
    try {
      if (fs.existsSync(this.dbPath)) {
        this.db = JSON.parse(fs.readFileSync(this.dbPath, 'utf-8'));
      }
    } catch (err) {
      console.error('Error loading quarantine database:', err);
      this.db = { files: [] };
    }
  }

  saveDatabase() {
    try {
      fs.writeFileSync(this.dbPath, JSON.stringify(this.db, null, 2));
    } catch (err) {
      console.error('Error saving quarantine database:', err);
    }
  }

  async quarantineFile(filePath, metadata = {}) {
    if (!fs.existsSync(filePath)) {
      return { success: false, error: 'File not found' };
    }

    try {
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) {
        return { success: false, error: 'Not a file' };
      }

      const fileName = path.basename(filePath);
      const fileHash = this.calculateHash(filePath);
      const quarantinedId = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const quarantinedName = `${quarantinedId}_${fileName}`;
      const destinationPath = path.join(this.quarantinePath, quarantinedName);

      fs.copyFileSync(filePath, destinationPath);
      fs.unlinkSync(filePath);

      const record = {
        id: quarantinedId,
        originalPath: filePath,
        quarantinedPath: destinationPath,
        fileName: fileName,
        hash: fileHash,
        size: stat.size,
        quarantinedAt: new Date().toISOString(),
        status: 'quarantined',
        threatType: metadata.threatType || 'unknown',
        threatName: metadata.threatName || 'Unknown Threat',
        severity: metadata.severity || 'high',
        metadata: metadata
      };

      this.db.files.push(record);
      this.saveDatabase();

      console.log(`File quarantined: ${fileName} -> ${quarantinedId}`);
      return { success: true, record };
    } catch (err) {
      console.error('Error quarantining file:', err);
      return { success: false, error: err.message };
    }
  }

  calculateHash(filePath) {
    try {
      const hash = crypto.createHash('sha256');
      const buffer = fs.readFileSync(filePath);
      hash.update(buffer);
      return hash.digest('hex');
    } catch (err) {
      return null;
    }
  }

  restoreFile(fileId) {
    const record = this.db.files.find(f => f.id === fileId);
    
    if (!record) {
      return { success: false, error: 'File not found in quarantine' };
    }

    try {
      const targetDir = path.dirname(record.originalPath);
      
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      if (fs.existsSync(record.quarantinedPath)) {
        fs.copyFileSync(record.quarantinedPath, record.originalPath);
        fs.unlinkSync(record.quarantinedPath);
      }

      this.db.files = this.db.files.filter(f => f.id !== fileId);
      this.saveDatabase();

      console.log(`File restored: ${record.fileName}`);
      return { success: true, record };
    } catch (err) {
      console.error('Error restoring file:', err);
      return { success: false, error: err.message };
    }
  }

  deleteFile(fileId) {
    const record = this.db.files.find(f => f.id === fileId);
    
    if (!record) {
      return { success: false, error: 'File not found' };
    }

    try {
      if (fs.existsSync(record.quarantinedPath)) {
        fs.unlinkSync(record.quarantinedPath);
      }

      this.db.files = this.db.files.filter(f => f.id !== fileId);
      this.saveDatabase();

      console.log(`Quarantined file deleted: ${record.fileName}`);
      return { success: true };
    } catch (err) {
      console.error('Error deleting quarantined file:', err);
      return { success: false, error: err.message };
    }
  }

  deleteAll() {
    try {
      for (const record of this.db.files) {
        if (fs.existsSync(record.quarantinedPath)) {
          fs.unlinkSync(record.quarantinedPath);
        }
      }

      this.db.files = [];
      this.saveDatabase();

      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  getQuarantinedFiles() {
    return this.db.files;
  }

  getFile(fileId) {
    return this.db.files.find(f => f.id === fileId);
  }

  getStats() {
    return {
      totalFiles: this.db.files.length,
      totalSize: this.db.files.reduce((acc, f) => acc + (f.size || 0), 0),
      byThreatType: this.groupByThreatType(),
      bySeverity: this.groupBySeverity()
    };
  }

  groupByThreatType() {
    const groups = {};
    for (const file of this.db.files) {
      const type = file.threatType || 'unknown';
      groups[type] = (groups[type] || 0) + 1;
    }
    return groups;
  }

  groupBySeverity() {
    const groups = {};
    for (const file of this.db.files) {
      const severity = file.severity || 'unknown';
      groups[severity] = (groups[severity] || 0) + 1;
    }
    return groups;
  }
}

module.exports = QuarantineManager;
