const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

class WebcamProtection {

  constructor(options = {}) {

    this.isRunning = false;
    this.notificationCallback = options.notificationCallback || null;
    this.onCameraAccess = options.onCameraAccess || null;

    this.pollInterval = null;
    this.lastRegistryState = "";

  }

  setNotificationCallback(callback) {
    this.notificationCallback = callback;
  }

  setOnCameraAccess(callback) {
    this.onCameraAccess = callback;
  }

  async checkCameraAccess() {

    try {

      const { stdout } = await execAsync(
        'reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\webcam" /s'
      );

      if (stdout !== this.lastRegistryState) {

        this.lastRegistryState = stdout;

        console.log("[WebcamProtection] Camera registry change detected");

        if (this.onCameraAccess) {

          this.onCameraAccess({
            type: "camera_access",
            message: "Application attempted to access webcam",
            details: "Registry access change"
          });

        }

        this.showNotification(
          "Webcam Protection Alert",
          "An application attempted to access your webcam"
        );

      }

    } catch (err) {

      console.log("[WebcamProtection] Registry check failed");

    }

  }

  async start() {

    if (this.isRunning) {
      return { success: false, message: "Already running" };
    }

    console.log("[WebcamProtection] Starting webcam protection...");

    await this.checkCameraAccess();

    this.pollInterval = setInterval(async () => {
      await this.checkCameraAccess();
    }, 3000);

    this.isRunning = true;

    console.log("[WebcamProtection] Started");

    return { success: true };

  }

  showNotification(title, body) {

    console.log("[WebcamProtection]", title, "-", body);

    if (this.notificationCallback) {

      this.notificationCallback({
        title,
        body
      });

    }

  }

  async stop() {

    if (!this.isRunning) {
      return { success: false };
    }

    clearInterval(this.pollInterval);

    this.isRunning = false;

    console.log("[WebcamProtection] Stopped");

    return { success: true };

  }

  getStatus() {

    return {
      isRunning: this.isRunning
    };

  }

}

module.exports = WebcamProtection;