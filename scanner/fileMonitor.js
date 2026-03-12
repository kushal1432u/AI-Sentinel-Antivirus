const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');
const crypto = require('crypto');

class FileMonitor extends EventEmitter {
  constructor(options = {}) {
    super();
    this.watchPaths = options.watchPaths || [];
    this.watchers = new Map();
    this.scanExtensions = options.scanExtensions || [
      '.exe', '.dll', '.bat', '.cmd', '.ps1', '.vbs', '.js', 
      '.jse', '.wsf', '.hta', '.scr', '.com', '.pif', '.application',
      '.gadget', '.msi', '.msp', '.mst', '.jar'
    ];
    this.quarantineExtensions = options.quarantineExtensions || [
      '.exe', '.dll', '.bat', '.ps1', '.vbs', '.scr', '.com'
    ];
    this.isMonitoring = false;
    this.scanCallback = null;
    this.recentlyScanned = new Map();
    this.scanDebounce = options.scanDebounce || 2000;
  }

  setScanCallback(callback) {
    this.scanCallback = callback;
  }

  startMonitoring(watchPaths) {
    if (this.isMonitoring) {
      this.stopMonitoring();
    }

    const pathsToWatch = watchPaths || this.watchPaths;
    if (pathsToWatch.length === 0) {
      console.log('No paths to monitor');
      return;
    }

    this.isMonitoring = true;
    this.watchPaths = pathsToWatch;

    for (const watchPath of pathsToWatch) {
      this.addWatchPath(watchPath);
    }

    console.log(`File monitoring started for: ${pathsToWatch.join(', ')}`);
    this.emit('started', { paths: pathsToWatch });
  }

  addWatchPath(watchPath) {
    if (!fs.existsSync(watchPath)) {
      console.log(`Path does not exist: ${watchPath}`);
      return;
    }

    try {
      const watcher = fs.watch(watchPath, { recursive: true }, (eventType, filename) => {
        if (filename) {
          this.handleFileEvent(eventType, filename, watchPath);
        }
      });

      this.watchers.set(watchPath, watcher);
      console.log(`Watching: ${watchPath}`);
    } catch (err) {
      console.error(`Error watching ${watchPath}:`, err);
    }
  }

  handleFileEvent(eventType, filename, basePath) {
    const fullPath = path.join(basePath, filename);
    const ext = path.extname(filename).toLowerCase();

    if (eventType === 'rename' || eventType === 'change') {
      this.handleNewFile(fullPath, ext);
    }
  }

  handleNewFile(filePath, ext) {
    const now = Date.now();
    const lastScanned = this.recentlyScanned.get(filePath);
    
    if (lastScanned && (now - lastScanned) < this.scanDebounce) {
      return;
    }

    this.recentlyScanned.set(filePath, now);

    if (!this.scanExtensions.includes(ext)) {
      return;
    }

    try {
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) return;

      this.emit('file-detected', {
        path: filePath,
        filename: path.basename(filePath),
        extension: ext,
        size: stat.size,
        timestamp: now
      });

      if (this.scanCallback) {
        this.scanFile(filePath);
      }
    } catch (err) {
      // File may have been deleted
    }
  }

  async scanFile(filePath) {
    try {
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) return null;

      const hash = crypto.createHash('sha256');
      const buffer = fs.readFileSync(filePath);
      hash.update(buffer);
      const fileHash = hash.digest('hex');

      const content = buffer.toString('utf8');
      const isSuspicious = this.scanExtensions.includes(path.extname(filePath).toLowerCase());

      const result = {
        path: filePath,
        filename: path.basename(filePath),
        hash: fileHash,
        size: stat.size,
        extension: path.extname(filePath).toLowerCase(),
        scannedAt: new Date().toISOString(),
        status: isSuspicious ? 'Suspicious' : 'Safe',
        source: 'realtime-monitor'
      };

      if (this.scanCallback) {
        const scanResult = await this.scanCallback(filePath);
        if (scanResult) {
          Object.assign(result, scanResult);
        }
      }

      this.emit('file-scanned', result);
      return result;
    } catch (err) {
      this.emit('scan-error', { path: filePath, error: err.message });
      return null;
    }
  }

  stopMonitoring() {
    for (const [watchPath, watcher] of this.watchers) {
      try {
        watcher.close();
      } catch (err) {
        console.error(`Error closing watcher for ${watchPath}:`, err);
      }
    }

    this.watchers.clear();
    this.recentlyScanned.clear();
    this.isMonitoring = false;

    console.log('File monitoring stopped');
    this.emit('stopped');
  }

  getWatchPaths() {
    return Array.from(this.watchers.keys());
  }

  getMonitorStats() {
    return {
      isMonitoring: this.isMonitoring,
      watchedPaths: this.watchPaths,
      watchersCount: this.watchers.size,
      recentlyScannedCount: this.recentlyScanned.size
    };
  }

  cleanupOldEntries() {
    const now = Date.now();
    const maxAge = this.scanDebounce * 2;
    
    for (const [filePath, timestamp] of this.recentlyScanned.entries()) {
      if (now - timestamp > maxAge) {
        this.recentlyScanned.delete(filePath);
      }
    }
  }
}

module.exports = FileMonitor;
