import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Bell, Shield, Palette, Globe, Key, CheckCircle } from 'lucide-react';

const settingsSections = [
  { id: 'general', icon: SettingsIcon, label: 'General' },
  { id: 'notifications', icon: Bell, label: 'Notifications' },
  { id: 'security', icon: Shield, label: 'Security' },
  { id: 'appearance', icon: Palette, label: 'Appearance' },
  { id: 'language', icon: Globe, label: 'Language' },
  { id: 'account', icon: Key, label: 'Account' },
];

const settingsOptions = [
  { id: 'startup', label: 'Start with Windows', description: 'Launch AI Sentinel when Windows starts', enabled: true },
  { id: 'minimize', label: 'Minimize to tray', description: 'Keep running in system tray when closed', enabled: true },
  { id: 'auto-scan', label: 'Auto-scan downloads', description: 'Automatically scan downloaded files', enabled: true },
  { id: 'sound', label: 'Sound alerts', description: 'Play sound when threats are detected', enabled: false },
];

function Settings() {
  const [activeSection, setActiveSection] = useState('general');
  const [options, setOptions] = useState(settingsOptions);

  const toggleOption = (id) => {
    setOptions(options.map(opt => opt.id === id ? { ...opt, enabled: !opt.enabled } : opt));
  };

  return (
    <div className="h-full flex flex-col">
      <motion.header initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-16 glass-card border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">Settings</h1>
          <p className="text-sm text-slate-400">Configure AI Sentinel preferences</p>
        </div>
      </motion.header>

      <div className="flex-1 overflow-auto p-8">
        <div className="flex gap-8">
          {/* Settings Navigation */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="w-64 shrink-0">
            <div className="glass-card rounded-2xl p-4">
              {settingsSections.map((section, index) => (
                <motion.button key={section.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} onClick={() => setActiveSection(section.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-1 ${activeSection === section.id ? 'bg-gradient-to-r from-pink-500/20 to-purple-500/20 text-white border border-pink-500/30' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
                  <section.icon className="w-5 h-5" />
                  <span className="font-medium">{section.label}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>

          {/* Settings Content */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-1">
            {activeSection === 'general' && (
              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-6">General Settings</h2>
                <div className="space-y-4">
                  {options.map((option) => (
                    <div key={option.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                      <div>
                        <p className="font-medium text-white">{option.label}</p>
                        <p className="text-sm text-slate-400">{option.description}</p>
                      </div>
                      <div onClick={() => toggleOption(option.id)} className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${option.enabled ? 'bg-green-500' : 'bg-slate-600'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform ${option.enabled ? 'translate-x-6' : ''}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-6">Notification Settings</h2>
                <div className="space-y-4">
                  {[
                    { label: 'Threat alerts', description: 'Show notifications when threats are detected', enabled: true },
                    { label: 'Scan completion', description: 'Notify when scans complete', enabled: true },
                    { label: 'Update notifications', description: 'Show update availability', enabled: false },
                    { label: 'Promotional offers', description: 'Receive promotional content', enabled: false },
                  ].map((option) => (
                    <div key={option.label} className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                      <div>
                        <p className="font-medium text-white">{option.label}</p>
                        <p className="text-sm text-slate-400">{option.description}</p>
                      </div>
                      <div className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${option.enabled ? 'bg-green-500' : 'bg-slate-600'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform ${option.enabled ? 'translate-x-6' : ''}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'security' && (
              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-6">Security Settings</h2>
                <div className="space-y-4">
                  {[
                    { label: 'Heuristic analysis', description: 'Detect unknown threats using behavior analysis', enabled: true },
                    { label: 'Cloud protection', description: 'Use cloud-based threat intelligence', enabled: true },
                    { label: 'Script scanning', description: 'Scan scripts for malicious code', enabled: true },
                  ].map((option) => (
                    <div key={option.label} className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                      <div>
                        <p className="font-medium text-white">{option.label}</p>
                        <p className="text-sm text-slate-400">{option.description}</p>
                      </div>
                      <div className={`w-12 h-6 rounded-full p-1 cursor-pointer transition-colors ${option.enabled ? 'bg-green-500' : 'bg-slate-600'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform ${option.enabled ? 'translate-x-6' : ''}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(activeSection === 'appearance' || activeSection === 'language' || activeSection === 'account') && (
              <div className="glass-card rounded-2xl p-6">
                <h2 className="text-lg font-semibold text-white mb-6 capitalize">{activeSection} Settings</h2>
                <div className="text-center py-12">
                  <SettingsIcon className="w-16 h-16 mx-auto mb-4 text-slate-500" />
                  <p className="text-slate-400">{activeSection.charAt(0).toUpperCase() + activeSection.slice(1)} settings coming soon...</p>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      <motion.footer initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-12 glass-card border-t border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-2"><SettingsIcon className="w-4 h-4 text-pink-500" /><span className="text-sm text-slate-400">MAX SECURITY PLUS</span></div>
        <div className="text-xs text-slate-500">AI Sentinel Antivirus v1.0.0</div>
      </motion.footer>
    </div>
  );
}

export default Settings;
