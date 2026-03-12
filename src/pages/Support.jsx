import { useState } from 'react';
import { motion } from 'framer-motion';
import { HeadphonesIcon, MessageCircle, Mail, Phone, FileText, ChevronRight, Search } from 'lucide-react';

const supportTopics = [
  { title: 'Getting Started', description: 'Learn the basics of AI Sentinel' },
  { title: 'Activation & License', description: 'Activate your product or manage license' },
  { title: 'Scanning Issues', description: 'Fix scanning problems or false positives' },
  { title: 'Performance', description: 'Optimize system performance' },
  { title: 'Privacy & Security', description: 'Privacy settings and security features' },
  { title: 'Account', description: 'Manage your account and subscription' },
];

function Support() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="h-full flex flex-col">
      <motion.header initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-16 glass-card border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">Support</h1>
          <p className="text-sm text-slate-400">Get help with AI Sentinel</p>
        </div>
      </motion.header>

      <div className="flex-1 overflow-auto p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6 mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input type="text" placeholder="Search for help..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-pink-500" />
          </div>
        </motion.div>

        <div className="grid grid-cols-3 gap-6 mb-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card rounded-2xl p-6 text-center cursor-pointer hover:bg-white/5 transition-colors">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
              <MessageCircle className="w-8 h-8 text-blue-400" />
            </div>
            <h3 className="font-semibold text-white">Live Chat</h3>
            <p className="text-sm text-slate-400 mt-1">Chat with support</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card rounded-2xl p-6 text-center cursor-pointer hover:bg-white/5 transition-colors">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-purple-500/20 flex items-center justify-center">
              <Mail className="w-8 h-8 text-purple-400" />
            </div>
            <h3 className="font-semibold text-white">Email</h3>
            <p className="text-sm text-slate-400 mt-1">Send us an email</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card rounded-2xl p-6 text-center cursor-pointer hover:bg-white/5 transition-colors">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
              <Phone className="w-8 h-8 text-green-400" />
            </div>
            <h3 className="font-semibold text-white">Phone</h3>
            <p className="text-sm text-slate-400 mt-1">Call support</p>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <h2 className="text-lg font-semibold text-white mb-4">Help Topics</h2>
          <div className="space-y-3">
            {supportTopics.map((topic, index) => (
              <motion.div key={topic.title} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + index * 0.1 }} className="glass-card rounded-xl p-4 cursor-pointer hover:bg-white/5 transition-colors flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-white">{topic.title}</h3>
                  <p className="text-sm text-slate-400">{topic.description}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400" />
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      <motion.footer initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-12 glass-card border-t border-white/10 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-2"><HeadphonesIcon className="w-4 h-4 text-pink-500" /><span className="text-sm text-slate-400">MAX SECURITY PLUS</span></div>
        <div className="text-xs text-slate-500">AI Sentinel Antivirus v1.0.0</div>
      </motion.footer>
    </div>
  );
}

export default Support;
