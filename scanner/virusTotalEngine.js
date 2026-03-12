const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class VirusTotalEngine {
  constructor(options = {}) {
    this.apiKey = options.apiKey || process.env.VIRUSTOTAL_API_KEY || '';
    this.baseUrl = 'https://www.virustotal.com/api/v3';
    this.maliciousThreshold = options.maliciousThreshold || 5;
    this.cache = new Map();
    this.cacheTimeout = options.cacheTimeout || 3600000;
  }

  setApiKey(apiKey) {
    this.apiKey = apiKey;
  }

  async getFileHash(filePath) {
    return new Promise((resolve, reject) => {
      try {
        const hash = crypto.createHash('sha256');
        const stream = fs.createReadStream(filePath);
        
        stream.on('data', (data) => hash.update(data));
        stream.on('end', () => resolve(hash.digest('hex')));
        stream.on('error', reject);
      } catch (err) {
        reject(err);
      }
    });
  }

  async queryHash(hash) {
    if (this.cache.has(hash)) {
      const cached = this.cache.get(hash);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    if (!this.apiKey) {
      return {
        error: 'No API key configured',
        isConfigured: false
      };
    }

    try {
      const response = await fetch(`${this.baseUrl}/files/${hash}`, {
        headers: {
          'x-apikey': this.apiKey
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          return {
            found: false,
            hash: hash
          };
        }
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const result = this.parseResponse(data);
      
      this.cache.set(hash, {
        timestamp: Date.now(),
        data: result
      });

      return result;
    } catch (err) {
      return {
        error: err.message,
        hash: hash
      };
    }
  }

  parseResponse(data) {
    const stats = data.data?.attributes?.last_analysis_stats || {};
    const results = data.data?.attributes?.last_analysis_results || {};
    
    const malicious = stats.malicious || 0;
    const suspicious = stats.suspicious || 0;
    const harmless = stats.undetected + stats.harmless || 0;
    const total = malicious + suspicious + harmless;

    const detections = [];
    for (const [engine, result] of Object.entries(results)) {
      if (result.category === 'malicious' || result.category === 'suspicious') {
        detections.push({
          engine: engine,
          result: result.result,
          category: result.category
        });
      }
    }

    return {
      found: true,
      hash: data.data?.id,
      stats: {
        malicious: malicious,
        suspicious: suspicious,
        harmless: harmless,
        undetected: stats.undetected || 0,
        total: total
      },
      detectionRatio: total > 0 ? `${malicious + suspicious}/${total}` : '0/0',
      isThreat: malicious >= this.maliciousThreshold || suspicious >= this.maliciousThreshold,
      severity: malicious > 10 ? 'critical' : malicious > 5 ? 'high' : malicious > 0 ? 'medium' : 'low',
      detections: detections.slice(0, 10),
      scanDate: data.data?.attributes?.last_analysis_date,
      permalink: `https://www.virustotal.com/gui/file/${data.data?.id}`
    };
  }

  async analyzeFile(filePath) {
    try {
      const stat = fs.statSync(filePath);
      if (stat.size > 100 * 1024 * 1024) {
        return {
          error: 'File too large for VirusTotal API (max 100MB)',
          isConfigured: !!this.apiKey
        };
      }

      const hash = await this.getFileHash(filePath);
      return await this.queryHash(hash);
    } catch (err) {
      return {
        error: err.message
      };
    }
  }

  async analyzeHash(hash) {
    return await this.queryHash(hash);
  }

  clearCache() {
    this.cache.clear();
  }

  getCacheStats() {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys())
    };
  }

  isConfigured() {
    return !!this.apiKey;
  }
}

module.exports = VirusTotalEngine;
