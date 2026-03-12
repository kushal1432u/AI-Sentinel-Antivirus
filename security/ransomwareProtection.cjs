const fs = require("fs");
const path = require("path");
const os = require("os");

class RansomwareProtection {

  constructor(options = {}) {

    this.watchers = [];
    this.isRunning = false;
    this.watchPaths = [];

    this.notificationCallback = options.notificationCallback || null;
    this.onThreatDetected = options.onThreatDetected || null;

    this.fileActivity = new Map();

    // DEMO SETTINGS
    this.alertThreshold = 5;     // number of file events
    this.alertWindowMs = 5000;   // 5 seconds

    this.dangerousExtensions = [
      ".encrypted",
      ".locked",
      ".lock",
      ".crypt",
      ".crypto",
      ".ransom"
    ];
  }

  setNotificationCallback(callback) {
    this.notificationCallback = callback;
  }

  setOnThreatDetected(callback) {
    this.onThreatDetected = callback;
  }

  getWatchPaths() {

    const homedir = os.homedir();

    return [
      path.join(homedir, "Desktop"),
      path.join(homedir, "Documents"),
      path.join(homedir, "Downloads")
    ].filter(p => fs.existsSync(p));

  }

  async start(watchPaths = null) {

    if (this.isRunning) {
      return { success: false, message: "Already running" };
    }

    const paths = watchPaths || this.getWatchPaths();

    console.log("[RansomwareProtection] Monitoring folders:", paths);

    for (const watchPath of paths) {

      try {

        const watcher = fs.watch(watchPath, { recursive: true }, (eventType, filename) => {

          if (!filename) return;

          // Handle both rename and change
          if (eventType === "rename" || eventType === "change") {

            this.handleFileEvent(watchPath, filename);

          }

        });

        watcher.on("error", err => {
          console.error("[RansomwareProtection] Watcher error:", err);
        });

        this.watchers.push(watcher);
        this.watchPaths.push(watchPath);

      } catch (err) {

        console.error("[RansomwareProtection] Failed watching:", watchPath, err);

      }
    }

    this.isRunning = true;

    console.log("[RansomwareProtection] Started successfully");

    return { success: true, message: "Ransomware protection started" };

  }

  handleFileEvent(basePath, filename) {

    const now = Date.now();
    const fullPath = path.join(basePath, filename);

    if (!this.fileActivity.has(basePath)) {

      this.fileActivity.set(basePath, []);

    }

    const events = this.fileActivity.get(basePath);

    events.push({ time: now, file: filename });

    // keep only recent events
    const recentEvents = events.filter(e => now - e.time < this.alertWindowMs);

    this.fileActivity.set(basePath, recentEvents);

    // Detect mass modification
    if (recentEvents.length >= this.alertThreshold) {

      this.detectRansomwareActivity(basePath, recentEvents);

      // reset
      this.fileActivity.set(basePath, []);

    }

    // Detect ransomware extension
    const ext = path.extname(filename).toLowerCase();

    if (this.dangerousExtensions.includes(ext)) {

      this.detectDangerousExtension(fullPath, ext);

    }

  }

  detectRansomwareActivity(basePath, events) {

    console.log("[RansomwareProtection] ⚠ RANSOMWARE ACTIVITY DETECTED");

    if (this.onThreatDetected) {

      this.onThreatDetected({
        type: "ransomware",
        message: "Mass file modification detected",
        path: basePath,
        events: events.length
      });

    }

    this.showNotification(
      "Ransomware Shield Alert",
      `Suspicious file activity detected in ${path.basename(basePath)}`
    );

  }

  detectDangerousExtension(filePath, ext) {

    console.log("[RansomwareProtection] Dangerous extension:", ext);

    if (this.onThreatDetected) {

      this.onThreatDetected({
        type: "ransomware_extension",
        message: `Dangerous extension detected ${ext}`,
        path: filePath
      });

    }

    this.showNotification(
      "Ransomware Shield Alert",
      `Dangerous extension detected: ${ext}`
    );

  }

  showNotification(title, body) {

    console.log("[RansomwareProtection]", title, "-", body);

    if (this.notificationCallback) {

      this.notificationCallback({ title, body });

    }

  }

  async stop() {

    for (const watcher of this.watchers) {

      try {
        watcher.close();
      } catch {}

    }

    this.watchers = [];
    this.watchPaths = [];
    this.fileActivity.clear();
    this.isRunning = false;

    console.log("[RansomwareProtection] Stopped");

    return { success: true };

  }

  getStatus() {

    return {
      isRunning: this.isRunning,
      watchPaths: this.watchPaths,
      threshold: this.alertThreshold,
      window: this.alertWindowMs
    };

  }

}

module.exports = RansomwareProtection;