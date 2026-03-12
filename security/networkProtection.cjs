const fs = require("fs");
const path = require("path");
const os = require("os");

class NetworkProtection {

  constructor(options = {}) {

    this.isRunning = false;

    this.hostsPath = "C:\\Windows\\System32\\drivers\\etc\\hosts";

    this.blockedDomains = new Set();

    this.notificationCallback = options.notificationCallback || null;
    this.onThreatBlocked = options.onThreatBlocked || null;

    // demo malicious domains
    this.defaultBlocked = [
       "malware-test.com",
      "phishing-test.com",
    "dangerous-site.net",
    "fake-virus-site.com",
    "amtso.org",
    "secure.eicar.org",
    "testsafebrowsing.appspot.com"
    ];

    this.loadBlockedDomains();

  }

  setNotificationCallback(callback) {
    this.notificationCallback = callback;
  }

  setOnThreatBlocked(callback) {
    this.onThreatBlocked = callback;
  }

  loadBlockedDomains() {

    try {

      if (!fs.existsSync(this.hostsPath)) return;

      const content = fs.readFileSync(this.hostsPath, "utf8");

      const lines = content.split("\n");

      for (const line of lines) {

        if (line.includes("# AI-SENTINEL-BLOCK")) {

          const match = line.match(/^\d+\.\d+\.\d+\.\d+\s+(\S+)/);

          if (match) {

            this.blockedDomains.add(match[1]);

          }

        }

      }

      console.log("[NetworkProtection] Loaded blocked domains:", this.blockedDomains.size);

    } catch (err) {

      console.error("[NetworkProtection] Error loading hosts file:", err);

    }

  }

  async start() {

    if (this.isRunning) {

      return { success: false, message: "Already running" };

    }

    console.log("[NetworkProtection] Starting...");

    this.isRunning = true;

    // add demo domains automatically
    for (const domain of this.defaultBlocked) {

      if (!this.blockedDomains.has(domain)) {

        await this.blockDomain(domain);

      }

    }

    console.log("[NetworkProtection] Active");

    return {
      success: true,
      message: "Network protection started",
      blocked: this.blockedDomains.size
    };

  }

  async blockDomain(domain) {

    if (this.blockedDomains.has(domain)) {

      return { success: false, message: "Domain already blocked" };

    }

    try {

      const entry = `0.0.0.0 ${domain} # AI-SENTINEL-BLOCK${os.EOL}`;

      fs.appendFileSync(this.hostsPath, entry);

      this.blockedDomains.add(domain);

      console.log("[NetworkProtection] Blocked domain:", domain);

      this.showNotification(
        "Network Protection",
        `Blocked malicious domain: ${domain}`
      );

      if (this.onThreatBlocked) {

        this.onThreatBlocked({
          domain: domain,
          action: "blocked"
        });

      }

      return { success: true, domain };

    } catch (err) {

      console.error("[NetworkProtection] Block failed:", err);

      return { success: false, error: err.message };

    }

  }

  async unblockDomain(domain) {

    if (!this.blockedDomains.has(domain)) {

      return { success: false, message: "Domain not blocked" };

    }

    try {

      let content = fs.readFileSync(this.hostsPath, "utf8");

      const lines = content.split("\n").filter(line => {

        return !line.includes(` ${domain} # AI-SENTINEL-BLOCK`);

      });

      fs.writeFileSync(this.hostsPath, lines.join("\n"));

      this.blockedDomains.delete(domain);

      console.log("[NetworkProtection] Unblocked:", domain);

      this.showNotification(
        "Network Protection",
        `Domain unblocked: ${domain}`
      );

      return { success: true };

    } catch (err) {

      console.error("[NetworkProtection] Unblock failed:", err);

      return { success: false, error: err.message };

    }

  }

  isDomainBlocked(domain) {

    return this.blockedDomains.has(domain);

  }

  checkDomain(domain) {

    const lower = domain.toLowerCase();

    for (const blocked of this.blockedDomains) {

      if (lower.includes(blocked.toLowerCase())) {

        return {
          blocked: true,
          domain: blocked
        };

      }

    }

    return { blocked: false };

  }

  getBlockedDomains() {

    return Array.from(this.blockedDomains);

  }

  showNotification(title, body) {

    console.log("[NetworkProtection]", title, "-", body);

    if (this.notificationCallback) {

      this.notificationCallback({
        title,
        body
      });

    }

  }

  async stop() {

    if (!this.isRunning) {

      return { success: false, message: "Not running" };

    }

    this.isRunning = false;

    console.log("[NetworkProtection] Stopped");

    return { success: true };

  }

  getStatus() {

    return {
      isRunning: this.isRunning,
      blockedDomainsCount: this.blockedDomains.size,
      blockedDomains: Array.from(this.blockedDomains)
    };

  }

}

module.exports = NetworkProtection;