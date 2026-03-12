const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

class USBProtection {
  constructor(options = {}) {
    this.watcher = null;
    this.isRunning = false;
    this.notificationCallback = options.notificationCallback || null;
    this.onDeviceInserted = options.onDeviceInserted || null;
    this.onThreatDetected = options.onThreatDetected || null;
    this.scannerEngine = options.scannerEngine || null;
    this.knownDevices = new Set();
    this.pollInterval = null;
  }

  setNotificationCallback(callback) {
    this.notificationCallback = callback;
  }

  setOnDeviceInserted(callback) {
    this.onDeviceInserted = callback;
  }

  setOnThreatDetected(callback) {
    this.onThreatDetected = callback;
  }

  setScannerEngine(scanner) {
    this.scannerEngine = scanner;
  }

  getRemovableDrives() {
    return new Promise((resolve) => {
      if (process.platform === 'win32') {
        exec('wmic logicaldisk get caption,drivetype,volumename', (err, stdout) => {
          if (err) {
            resolve([]);
            return;
          }
          
          const drives = [];
          const lines = stdout.trim().split('\n').slice(1);
          
          for (const line of lines) {
            const parts = line.trim().split(/\s+/);
            if (parts.length >= 2) {
              const driveLetter = parts[0].replace(':', '');
              const driveType = parseInt(parts[1]);
              
              if (driveType === 2) {
                drives.push(`${driveLetter}:\\`);
              }
            }
          }
          
          resolve(drives);
        });
      } else {
        resolve([]);
      }
    });
  }

  async start() {
    if (this.isRunning) {
      return { success: false, message: 'Already running' };
    }

    console.log('[USBProtection] Starting USB monitoring...');
    
    const initialDrives = await this.getRemovableDrives();
    for (const drive of initialDrives) {
      this.knownDevices.add(drive);
    }

    this.pollInterval = setInterval(async () => {
      await this.checkForNewDevices();
    }, 3000);

    this.isRunning = true;
    console.log('[USBProtection] Started');
    return { success: true, message: 'USB protection started' };
  }

  async checkForNewDevices() {
    const currentDrives = await this.getRemovableDrives();
    
    for (const drive of currentDrives) {
      if (!this.knownDevices.has(drive)) {
        console.log('[USBProtection] New USB device detected:', drive);
        this.knownDevices.add(drive);

        if (this.onDeviceInserted) {
          this.onDeviceInserted({ path: drive, type: 'removable' });
        }

        this.showNotification(
          'USB Protection',
          `Removable device detected: ${drive}`
        );

        if (this.scannerEngine) {
          console.log('[USBProtection] Scanning USB device:', drive);
          try {
            const result = await this.scannerEngine.scanDirectory(drive, {
              onProgress: (progress) => {
                console.log('[USBProtection] Scan progress:', progress.scanned);
              }
            });
            
            if (result.infected && result.infected.length > 0) {
              console.log('[USBProtection] Threats found on USB:', result.infected.length);
              
              if (this.onThreatDetected) {
                this.onThreatDetected({
                  type: 'usb_malware',
                  message: `Threats found on USB device: ${result.infected.length}`,
                  path: drive,
                  threats: result.infected
                });
              }

              this.showNotification(
                'USB Threat Detected!',
                `${result.infected.length} threats found on USB device`
              );
            }
          } catch (err) {
            console.error('[USBProtection] Scan error:', err);
          }
        }
      }
    }

    for (const known of this.knownDevices) {
      if (!currentDrives.includes(known)) {
        console.log('[USBProtection] USB device removed:', known);
        this.knownDevices.delete(known);
      }
    }
  }

  showNotification(title, body) {
    console.log('[USBProtection] NOTIFICATION:', title, '-', body);
    if (this.notificationCallback) {
      this.notificationCallback({ title, body });
    }
  }

  async stop() {
    if (!this.isRunning) {
      return { success: false, message: 'Not running' };
    }

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    this.isRunning = false;
    console.log('[USBProtection] Stopped');
    return { success: true, message: 'USB protection stopped' };
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      knownDevices: Array.from(this.knownDevices)
    };
  }
}

module.exports = USBProtection;
