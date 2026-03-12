import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldCheck, Wifi, FileLock, Eye, CheckCircle, XCircle } from 'lucide-react';

const protectionFeatures = [
  { id: 'realtime', icon: Shield, title: 'Real-time Protection', description: 'Active monitoring for viruses and malware' },
  { id: 'ransomware', icon: FileLock, title: 'Ransomware Shield', description: 'Protects your files from ransomware attacks' },
  { id: 'network', icon: Wifi, title: 'Network Protection', description: 'Blocks malicious websites and downloads' },
  { id: 'webcam', icon: Eye, title: 'Webcam Protection', description: 'Prevents unauthorized webcam access' },
  { id: 'usb', icon: ShieldCheck, title: 'USB Protection', description: 'Scans removable devices for threats' },
];

function Protection() {
  const [protectionStatus, setProtectionStatus] = useState({
    realtime: { enabled: false },
    ransomware: { enabled: false },
    network: { enabled: false },
    webcam: { enabled: false },
    usb: { enabled: false },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProtectionStatus();
  }, []);

  const loadProtectionStatus = async () => {
    try {
      if (window.electron) {
        const status = await window.electron.getProtectionStatus();
        setProtectionStatus(status);
      }
    } catch (err) {
      console.error('Error loading protection status:', err);
    }
    setLoading(false);
  };

  const handleToggle = async (featureId) => {
    const currentEnabled = protectionStatus[featureId]?.enabled || false;
    const newEnabled = !currentEnabled;

    try {
      if (window.electron) {
        await window.electron.toggleProtection(featureId, newEnabled);
        setProtectionStatus(prev => ({
          ...prev,
          [featureId]: { ...prev[featureId], enabled: newEnabled }
        }));
      }
    } catch (err) {
      console.error('Error toggling protection:', err);
    }
  };

  const getEnabledCount = () => {
    return Object.values(protectionStatus).filter(p => p.enabled).length;
  };

  const getStatusText = () => {
    const count = getEnabledCount();
    if (count === 5) return 'All Systems Active';
    if (count > 0) return `${count} of 5 Active`;
    return 'All Systems Disabled';
  };

  return (
    <div className="h-full flex flex-col">
      <motion.header initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-16 glass-card border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">Protection</h1>
          <p className="text-sm text-slate-400">Manage your security settings</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`status-dot ${getEnabledCount() > 0 ? 'bg-green-500 text-green-500' : 'bg-red-500 text-red-500'}`} />
          <span className={`font-medium ${getEnabledCount() > 0 ? 'text-green-400' : 'text-red-400'}`}>{getStatusText()}</span>
        </div>
      </motion.header>

      <div className="flex-1 overflow-auto p-8">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-slate-400">Loading protection status...</div>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-6">
            {protectionFeatures.map((feature, index) => (
              <motion.div key={feature.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} className="glass-card rounded-2xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-2xl ${protectionStatus[feature.id]?.enabled ? 'bg-green-500/20' : 'bg-slate-700'} flex items-center justify-center`}>
                      <feature.icon className={`w-7 h-7 ${protectionStatus[feature.id]?.enabled ? 'text-green-400' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">{feature.title}</h3>
                      <p className="text-sm text-slate-400 mt-1">{feature.description}</p>
                    </div>
                  </div>
                  <div 
                    className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${protectionStatus[feature.id]?.enabled ? 'bg-green-500' : 'bg-slate-600'}`}
                    onClick={() => handleToggle(feature.id)}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white transition-transform ${protectionStatus[feature.id]?.enabled ? 'translate-x-6' : ''}`} />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  {protectionStatus[feature.id]?.enabled ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-slate-500" />}
                  <span className={`text-sm ${protectionStatus[feature.id]?.enabled ? 'text-green-400' : 'text-slate-500'}`}>{protectionStatus[feature.id]?.enabled ? 'Enabled' : 'Disabled'}</span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      <motion.footer initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-12 glass-card border-t border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-pink-500" /><span className="text-sm text-slate-400">MAX SECURITY PLUS</span></div>
        <div className="text-xs text-slate-500">AI Sentinel Antivirus v1.0.0</div>
      </motion.footer>
    </div>
  );
}

export default Protection;
