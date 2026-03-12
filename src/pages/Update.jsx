import { useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Download, CheckCircle, Clock, Shield, Server } from 'lucide-react';

function Update() {
  const [isChecking, setIsChecking] = useState(false);
  const [lastChecked] = useState(new Date().toLocaleString());
  const [updateStatus] = useState('up-to-date');

  const handleCheckUpdate = () => {
    setIsChecking(true);
    setTimeout(() => setIsChecking(false), 2000);
  };

  return (
    <div className="h-full flex flex-col">
      <motion.header initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-16 glass-card border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">Update</h1>
          <p className="text-sm text-slate-400">Keep your antivirus up to date</p>
        </div>
      </motion.header>

      <div className="flex-1 overflow-auto p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-8 mb-8 text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">You're Up to Date</h2>
          <p className="text-slate-400 mb-6">AI Sentinel Antivirus version 1.0.0 is the latest version.</p>
          <div className="flex items-center justify-center gap-4">
            <button onClick={handleCheckUpdate} disabled={isChecking} className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-500 rounded-xl font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50">
              <RefreshCw className={`w-5 h-5 ${isChecking ? 'animate-spin' : ''}`} />
              {isChecking ? 'Checking...' : 'Check for Updates'}
            </button>
          </div>
          <p className="text-sm text-slate-500 mt-4">Last checked: {lastChecked}</p>
        </motion.div>

        <div className="grid grid-cols-2 gap-6 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Shield className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Virus Definitions</h3>
                <p className="text-sm text-slate-400">Version 2024.03.12</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-green-400">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm">Up to date</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <Server className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Engine Version</h3>
                <p className="text-sm text-slate-400">Version 1.0.0</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-green-400">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm">Latest engine</span>
            </div>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Update History</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-3 bg-white/5 rounded-lg">
              <Clock className="w-5 h-5 text-slate-400" />
              <div className="flex-1">
                <p className="text-white">Version 1.0.0 - Initial Release</p>
                <p className="text-sm text-slate-400">March 2024</p>
              </div>
              <span className="text-green-400 text-sm">Installed</span>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.footer initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-12 glass-card border-t border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-pink-500" /><span className="text-sm text-slate-400">MAX SECURITY PLUS</span></div>
        <div className="text-xs text-slate-500">AI Sentinel Antivirus v1.0.0</div>
      </motion.footer>
    </div>
  );
}

export default Update;
