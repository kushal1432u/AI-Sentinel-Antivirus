const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SignatureEngine {
  constructor(signaturePath) {
    this.signaturePath = signaturePath;
    this.signatures = new Map();
    this.loadSignatures();
  }

  loadSignatures() {
    try {
      if (fs.existsSync(this.signaturePath)) {
        const data = JSON.parse(fs.readFileSync(this.signaturePath, 'utf-8'));
        if (data.signatures && Array.isArray(data.signatures)) {
          for (const sig of data.signatures) {
            this.signatures.set(sig.id, sig);
          }
          console.log(`[SignatureEngine] Loaded ${this.signatures.size} signatures`);
        }
      }
    } catch (err) {
      console.error('[SignatureEngine] Error loading signatures:', err);
    }
  }

  scanFile(filePath) {
    try {
      const stat = fs.statSync(filePath);
      if (stat.size > 100 * 1024 * 1024) {
        return { detected: false, reason: 'File too large' };
      }

      const buffer = Buffer.alloc(65536);
      const fd = fs.openSync(filePath, 'r');
      const bytesRead = fs.readSync(fd, buffer, 0, 65536, 0);
      fs.closeSync(fd);

      const content = buffer.toString('utf8', 0, bytesRead);

      for (const [id, sig] of this.signatures) {
        if (sig.pattern && content.includes(sig.pattern)) {
          return {
            detected: true,
            threatName: sig.name,
            signatureId: id,
            type: sig.type,
            severity: sig.severity || 'high'
          };
        }
      }

      return { detected: false };
    } catch (err) {
      return { detected: false, error: err.message };
    }
  }

  getSignatureCount() {
    return this.signatures.size;
  }
}

module.exports = SignatureEngine;
