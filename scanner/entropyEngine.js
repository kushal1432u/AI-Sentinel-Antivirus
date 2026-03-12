const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class EntropyEngine {
  constructor(options = {}) {
    this.threshold = options.threshold || 7.5;
    this.sampleSize = options.sampleSize || 65536;
    this.suspiciousExtensions = options.suspiciousExtensions || ['.exe', '.dll', '.bat', '.ps1', '.vbs', '.js', '.cmd', '.scr'];
  }

  calculateShannonEntropy(buffer) {
    const frequencies = {};
    const length = buffer.length;
    
    for (let i = 0; i < length; i++) {
      const byte = buffer[i];
      frequencies[byte] = (frequencies[byte] || 0) + 1;
    }
    
    let entropy = 0;
    for (const byte in frequencies) {
      const probability = frequencies[byte] / length;
      entropy -= probability * Math.log2(probability);
    }
    
    return entropy;
  }

  analyzeFile(filePath) {
    try {
      const stat = fs.statSync(filePath);
      if (!stat.isFile()) {
        return { detected: false, entropy: 0 };
      }

      const buffer = Buffer.alloc(Math.min(this.sampleSize, stat.size));
      const fd = fs.openSync(filePath, 'r');
      const bytesRead = fs.readSync(fd, buffer, 0, buffer.length, 0);
      fs.closeSync(fd);
      
      const contentBuffer = buffer.slice(0, bytesRead);
      const entropy = this.calculateShannonEntropy(contentBuffer);
      
      const ext = path.extname(filePath).toLowerCase();
      const isExecutable = this.suspiciousExtensions.includes(ext);
      
      let isSuspicious = false;
      let reason = null;
      
      if (entropy > this.threshold) {
        isSuspicious = true;
        reason = `High entropy: ${entropy.toFixed(2)} (threshold: ${this.threshold})`;
      } else if (isExecutable && entropy > 6.5) {
        isSuspicious = true;
        reason = `Executable with elevated entropy: ${entropy.toFixed(2)}`;
      }
      
      return {
        detected: isSuspicious,
        entropy: entropy,
        threshold: this.threshold,
        reason: reason,
        isPacked: entropy > 7.8,
        isObfuscated: entropy > 7.5 && isExecutable
      };
    } catch (err) {
      return { detected: false, error: err.message };
    }
  }

  analyzeBuffer(buffer) {
    const entropy = this.calculateShannonEntropy(buffer);
    
    return {
      detected: entropy > this.threshold,
      entropy: entropy,
      threshold: this.threshold,
      isPacked: entropy > 7.8,
      isObfuscated: entropy > 7.5
    };
  }

  getEntropyLevel(entropy) {
    if (entropy < 4) return 'very_low';
    if (entropy < 5.5) return 'low';
    if (entropy < 6.5) return 'normal';
    if (entropy < 7.5) return 'elevated';
    if (entropy < 8.5) return 'high';
    return 'very_high';
  }

  getEntropyDescription(entropy) {
    const level = this.getEntropyLevel(entropy);
    const descriptions = {
      very_low: 'Very low - likely plain text or empty',
      low: 'Low - likely standard executable',
      normal: 'Normal - typical file structure',
      elevated: 'Elevated - may contain compression',
      high: 'High - likely packed or encrypted',
      very_high: 'Very high - strongly suggests encryption/packing'
    };
    return descriptions[level];
  }
}

module.exports = EntropyEngine;
