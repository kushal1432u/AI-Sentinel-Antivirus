import { motion } from 'framer-motion';
import { ShieldCheck, Eye, Mic, Monitor, Trash2, Cookie, CheckCircle } from 'lucide-react';

const privacyFeatures = [
  { icon: Eye, title: 'Privacy Shield', description: 'Blocks tracking scripts and invasive ads', enabled: true },
  { icon: Mic, title: 'Microphone Protection', description: 'Prevents unauthorized mic access', enabled: true },
  { icon: Monitor, title: 'Screen Recording Protection', description: 'Blocks screen capture malware', enabled: false },
  { icon: Cookie, title: 'Cookie Manager', description: 'Manages tracking cookies', enabled: true },
  { icon: Trash2, title: 'Data Shredder', description: 'Permanently delete sensitive files', enabled: true },
];

function Privacy() {
  return (
    <div className="h-full flex flex-col">
      <motion.header initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-16 glass-card border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">Privacy</h1>
          <p className="text-sm text-slate-400">Protect your privacy and personal data</p>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-green-500" />
          <span className="text-green-400 font-medium">Privacy Protected</span>
        </div>
      </motion.header>

      <div className="flex-1 overflow-auto p-8">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Privacy Score</h2>
          <div className="flex items-center gap-6">
            <div className="relative w-32 h-32">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="none" className="text-slate-700" />
                <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="none" strokeDasharray="351" strokeDashoffset="50" className="text-green-500" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-3xl font-bold text-white">85%</span>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-slate-400">Your privacy is well protected. Enable more features for complete protection.</p>
              <button className="mt-4 px-4 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors">
                View Details
              </button>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 gap-6">
          {privacyFeatures.map((feature, index) => (
            <motion.div key={feature.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl ${feature.enabled ? 'bg-purple-500/20' : 'bg-slate-700'} flex items-center justify-center`}>
                  <feature.icon className={`w-7 h-7 ${feature.enabled ? 'text-purple-400' : 'text-slate-500'}`} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">{feature.title}</h3>
                  <p className="text-sm text-slate-400 mt-1">{feature.description}</p>
                </div>
                <div className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${feature.enabled ? 'bg-green-500' : 'bg-slate-600'}`}>
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${feature.enabled ? 'translate-x-6' : ''}`} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <motion.footer initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-12 glass-card border-t border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-pink-500" /><span className="text-sm text-slate-400">MAX SECURITY PLUS</span></div>
        <div className="text-xs text-slate-500">AI Sentinel Antivirus v1.0.0</div>
      </motion.footer>
    </div>
  );
}

export default Privacy;
