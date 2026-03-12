const fs = require('fs');
const path = require('path');

class ProtectionManager {

  constructor() {

    this.configPath = path.join(__dirname, '..', 'config', 'securityConfig.json');
    this.config = this.loadConfig();

    this.protectionModules = {};

  }

  loadConfig() {

    try {

      if (fs.existsSync(this.configPath)) {

        const data = fs.readFileSync(this.configPath, 'utf-8');
        return JSON.parse(data);

      }

    } catch (err) {

      console.error('[ProtectionManager] Error loading config:', err);

    }

    return this.getDefaultConfig();

  }

  getDefaultConfig() {

    return {

      realtime: true,
      ransomware: true,
      network: true,
      webcam: true,
      usb: true,
      lastUpdated: new Date().toISOString()

    };

  }

  saveConfig() {

    try {

      const configDir = path.dirname(this.configPath);

      if (!fs.existsSync(configDir)) {

        fs.mkdirSync(configDir, { recursive: true });

      }

      this.config.lastUpdated = new Date().toISOString();

      fs.writeFileSync(
        this.configPath,
        JSON.stringify(this.config, null, 2)
      );

      console.log('[ProtectionManager] Config saved');

      return true;

    } catch (err) {

      console.error('[ProtectionManager] Error saving config:', err);
      return false;

    }

  }

  getConfig() {
    return { ...this.config };
  }

  get(key) {
    return this.config[key] || false;
  }

  set(key, value) {

    this.config[key] = value;

    return this.saveConfig();

  }

  toggle(key) {

    this.config[key] = !this.config[key];

    this.saveConfig();

    return this.config[key];

  }

  isEnabled(key) {

    return this.config[key] === true;

  }

  registerModule(name, module) {

    this.protectionModules[name] = module;

    console.log(`[ProtectionManager] Registered module: ${name}`);

  }

  getModule(name) {

    return this.protectionModules[name];

  }

  async startModule(name, ...args) {

    const module = this.protectionModules[name];

    if (module && this.isEnabled(name)) {

      if (module.start) {

        console.log(`[ProtectionManager] Starting module: ${name}`);

        return await module.start(...args);

      }

    }

    return { success: false, reason: 'Module not found or disabled' };

  }

  async stopModule(name, ...args) {

    const module = this.protectionModules[name];

    if (module) {

      if (module.stop) {

        console.log(`[ProtectionManager] Stopping module: ${name}`);

        return await module.stop(...args);

      }

    }

    return { success: false, reason: 'Module not found' };

  }

  getAllStatuses() {

    return {

      realtime: {
        enabled: this.isEnabled('realtime'),
        name: 'Real-time Protection'
      },

      ransomware: {
        enabled: this.isEnabled('ransomware'),
        name: 'Ransomware Shield'
      },

      network: {
        enabled: this.isEnabled('network'),
        name: 'Network Protection'
      },

      webcam: {
        enabled: this.isEnabled('webcam'),
        name: 'Webcam Protection'
      },

      usb: {
        enabled: this.isEnabled('usb'),
        name: 'USB Protection'
      }

    };

  }

}

module.exports = new ProtectionManager();