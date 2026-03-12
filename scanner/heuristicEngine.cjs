const fs = require('fs');
const path = require('path');

class HeuristicEngine {
  constructor() {
    this.dangerousExtensions = new Set([
      '.exe', '.bat', '.vbs', '.ps1', '.scr', '.cmd', '.dll',
      '.msi', '.jar', '.hta', '.reg', '.inf', '.com', '.pif'
    ]);
    
    this.suspiciousPatterns = [
      'powershell -enc', 'powershell -encod',
      'Invoke-Expression', 'IEX ',
      'CreateObject', 'WScript.Shell',
      'eval(atob', 'eval(base64',
      'cmd /c', 'wscript',
      'mshta', 'regsvr32',
      'certutil -decode', 'bitsadmin',
      'curl -X', 'wget ',
      'chmod +x', 'nc -e',
      'rm -rf', 'format c:',
      'del /f /s /q', 'attrib -r'
    ];
    
    this.suspiciousExtensions = new Set([
      '.exe', '.bat', '.vbs', '.ps1', '.scr', '.cmd', '.com'
    ]);
    
    this.entropyThreshold = 7.5;
  }

  calculateEntropy(buffer) {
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

  isDangerousExtension(ext) {
    return this.dangerousExtensions.has(ext.toLowerCase());
  }

  isSuspiciousExtension(ext) {
    return this.suspiciousExtensions.has(ext.toLowerCase());
  }

  analyzeFile(filePath, options = {}) {
    const { isDownloads = false } = options;
    
    try {
      const stat = fs.statSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const fileName = path.basename(filePath).toLowerCase();
      
      const result = {
        detected: false,
        reasons: [],
        severity: 'low'
      };

      // Check dangerous extensions
      if (this.isDangerousExtension(ext)) {
        if (isDownloads && this.isSuspiciousExtension(ext)) {
          result.detected = true;
          result.reasons.push('Executable file in Downloads folder');
          result.severity = 'medium';
        }
      }

      // Check entropy for packed/obfuscated files
      if (stat.size > 1024 && stat.size < 10 * 1024 * 1024) {
        const buffer = Buffer.alloc(Math.min(65536, stat.size));
        const fd = fs.openSync(filePath, 'r');
        const bytesRead = fs.readSync(fd, buffer, 0, buffer.length, 0);
        fs.closeSync(fd);
        
        const entropy = this.calculateEntropy(buffer.slice(0, bytesRead));
        
        if (entropy > 7.8) {
          result.detected = true;
          result.reasons.push(`High entropy (${entropy.toFixed(2)}) - likely packed/encrypted`);
          result.severity = result.severity === 'low' ? 'medium' : result.severity;
        }
      }

      // Check for suspicious content patterns
      if (stat.size < 1024 * 1024) {
        const buffer = Buffer.alloc(Math.min(32768, stat.size));
        const fd = fs.openSync(filePath, 'r');
        const bytesRead = fs.readSync(fd, buffer, 0, buffer.length, 0);
        fs.closeSync(fd);
        
        const content = buffer.toString('utf8', 0, bytesRead).toLowerCase();
        
        for (const pattern of this.suspiciousPatterns) {
          if (content.includes(pattern.toLowerCase())) {
            result.detected = true;
            result.reasons.push(`Suspicious pattern: ${pattern}`);
            result.severity = 'high';
            break;
          }
        }
      }

      // Check for double extensions (e.g., document.pdf.exe)
      if (fileName.includes('.') && fileName.split('.').length > 2) {
        const lastExt = fileName.substring(fileName.lastIndexOf('.'));
        if (this.isDangerousExtension(lastExt)) {
          result.detected = true;
          result.reasons.push('Double extension detected');
          result.severity = 'high';
        }
      }

      return result;
    } catch (err) {
      return { detected: false, error: err.message };
    }
  }

  getDetectionReasons() {
    return {
      dangerousExtensions: Array.from(this.dangerousExtensions),
      suspiciousPatterns: this.suspiciousPatterns,
      entropyThreshold: this.entropyThreshold
    };
  }
}

module.exports = HeuristicEngine;
