const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

class BehaviorEngine extends EventEmitter {
  constructor(options = {}) {
    super();
    this.watchPaths = options.watchPaths || [];
    this.fileWatcher = null;
    this.fileActivity = new Map();
    this.alertThreshold = options.alertThreshold || 10;
    this.timeWindow = options.timeWindow || 5000;
    this.ransomwareExtensions = options.ransomwareExtensions || [
      '.encrypted', '.locked', '.crypt', '.crypto', '.ransom',
      '.malware', '.pay', '.bit', '.btc', '.hacked'
    ];
    this.suspiciousPatterns = options.suspiciousPatterns || [
      /README.*\.txt$/i,
      /HOW_TO_DECRYPT/i,
      /ransom.*note/i,
      /decrypt.*instructions/i
    ];
    this.activityCleanupInterval = null;
    this.isMonitoring = false;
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
      if (fs.existsSync(watchPath)) {
        this.setupWatcher(watchPath);
      }
    }

    this.activityCleanupInterval = setInterval(() => {
      this.cleanupOldActivity();
    }, this.timeWindow);

    console.log(`Behavior monitoring started for: ${pathsToWatch.join(', ')}`);
    this.emit('started', { paths: pathsToWatch });
  }

  setupWatcher(watchPath) {
    try {
      const watcher = fs.watch(watchPath, { recursive: true }, (eventType, filename) => {
        if (filename) {
          this.recordActivity(watchPath, eventType, filename);
        }
      });

      this.fileWatcher = watcher;
    } catch (err) {
      console.error(`Error setting up watcher for ${watchPath}:`, err);
    }
  }

  recordActivity(basePath, eventType, filename) {
    const fullPath = path.join(basePath, filename);
    const now = Date.now();
    const key = path.dirname(fullPath);

    if (!this.fileActivity.has(key)) {
      this.fileActivity.set(key, []);
    }

    const activity = {
      path: fullPath,
      filename: filename,
      eventType: eventType,
      timestamp: now,
      extension: path.extname(filename).toLowerCase()
    };

    const activities = this.fileActivity.get(key);
    activities.push(activity);

    this.analyzeActivity(key);
    this.checkForRansomwareIndicators(filename, fullPath);
  }

  analyzeActivity(key) {
    const activities = this.fileActivity.get(key);
    const now = Date.now();
    const recentActivities = activities.filter(a => now - a.timestamp < this.timeWindow);

    if (recentActivities.length >= this.alertThreshold) {
      const alert = {
        type: 'high_activity',
        path: key,
        count: recentActivities.length,
        timestamp: now,
        severity: recentActivities.length >= this.alertThreshold * 2 ? 'critical' : 'high'
      };

      this.emit('alert', alert);
      console.log(`High file activity detected: ${recentActivities.length} files in ${this.timeWindow}ms`);
    }
  }

  checkForRansomwareIndicators(filename, fullPath) {
    const ext = path.extname(filename).toLowerCase();
    
    if (this.ransomwareExtensions.includes(ext)) {
      const alert = {
        type: 'ransomware_extension',
        path: fullPath,
        filename: filename,
        extension: ext,
        timestamp: Date.now(),
        severity: 'critical',
        message: `Suspicious ransomware extension detected: ${ext}`
      };

      this.emit('alert', alert);
      console.log(`Ransomware indicator: ${filename}`);
    }

    for (const pattern of this.suspiciousPatterns) {
      if (pattern.test(filename)) {
        const alert = {
          type: 'ransomware_note',
          path: fullPath,
          filename: filename,
          timestamp: Date.now(),
          severity: 'critical',
          message: `Suspicious ransom note detected: ${filename}`
        };

        this.emit('alert', alert);
        console.log(`Ransomware note: ${filename}`);
      }
    }
  }

  cleanupOldActivity() {
    const now = Date.now();
    for (const [key, activities] of this.fileActivity.entries()) {
      const recentActivities = activities.filter(a => now - a.timestamp < this.timeWindow * 2);
      if (recentActivities.length === 0) {
        this.fileActivity.delete(key);
      } else {
        this.fileActivity.set(key, recentActivities);
      }
    }
  }

  stopMonitoring() {
    if (this.fileWatcher) {
      this.fileWatcher.close();
      this.fileWatcher = null;
    }

    if (this.activityCleanupInterval) {
      clearInterval(this.activityCleanupInterval);
      this.activityCleanupInterval = null;
    }

    this.fileActivity.clear();
    this.isMonitoring = false;

    console.log('Behavior monitoring stopped');
    this.emit('stopped');
  }

  getActivityStats() {
    let totalActivities = 0;
    for (const activities of this.fileActivity.values()) {
      totalActivities += activities.length;
    }

    return {
      isMonitoring: this.isMonitoring,
      watchedPaths: this.watchPaths,
      totalActivities: totalActivities,
      monitoredDirectories: this.fileActivity.size
    };
  }

  addWatchPath(newPath) {
    if (fs.existsSync(newPath) && !this.watchPaths.includes(newPath)) {
      this.watchPaths.push(newPath);
      if (this.isMonitoring) {
        this.setupWatcher(newPath);
      }
    }
  }
}

module.exports = BehaviorEngine;
