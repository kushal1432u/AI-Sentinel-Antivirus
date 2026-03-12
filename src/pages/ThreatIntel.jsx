import { Shield, Brain, AlertTriangle, Lock, FileWarning, Globe, Server, Users } from 'lucide-react';

function ThreatIntel() {
  const tips = [
    {
      icon: FileWarning,
      title: 'Suspicious File Extensions',
      description: 'Be wary of files with double extensions like "document.pdf.exe" or unusual extensions like .ps1, .bat, .vbs',
      category: 'File Safety',
    },
    {
      icon: Globe,
      title: 'Phishing Awareness',
      description: 'Always verify URLs before clicking. Look for misspellings in domain names and check for HTTPS',
      category: 'Web Security',
    },
    {
      icon: Lock,
      title: 'Password Security',
      description: 'Use strong, unique passwords for each account. Enable two-factor authentication when available',
      category: 'Account Security',
    },
    {
      icon: Users,
      title: 'Social Engineering',
      description: 'Be cautious of unsolicited calls or messages asking for personal information or urgent action',
      category: 'Social Safety',
    },
  ];

  const threatCategories = [
    { name: 'Malware', description: 'Malicious software including viruses, worms, and trojans', count: '2.5M+' },
    { name: 'Ransomware', description: 'Encryption-based attacks that demand payment', count: '400K+' },
    { name: 'Phishing', description: 'Deceptive attempts to steal credentials', count: '1.5M+' },
    { name: 'Adware', description: 'Unwanted software that displays advertisements', count: '800K+' },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Threat Intelligence</h1>
          <p className="text-slate-400 mt-1">Stay informed about cybersecurity threats</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-primary/20 to-blue-600/20 rounded-xl p-5 border border-primary/20">
          <Shield className="w-8 h-8 text-primary mb-3" />
          <h3 className="font-semibold text-white">Real-time Protection</h3>
          <p className="text-sm text-slate-400 mt-1">AI-powered threat detection</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500/20 to-purple-600/20 rounded-xl p-5 border border-purple-500/20">
          <Brain className="w-8 h-8 text-purple-500 mb-3" />
          <h3 className="font-semibold text-white">Machine Learning</h3>
          <p className="text-sm text-slate-400 mt-1">Advanced behavioral analysis</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500/20 to-orange-600/20 rounded-xl p-5 border border-amber-500/20">
          <AlertTriangle className="w-8 h-8 text-amber-500 mb-3" />
          <h3 className="font-semibold text-white">Zero-day Detection</h3>
          <p className="text-sm text-slate-400 mt-1">Unknown threat identification</p>
        </div>
        <div className="bg-gradient-to-br from-green-500/20 to-emerald-600/20 rounded-xl p-5 border border-green-500/20">
          <Server className="w-8 h-8 text-green-500 mb-3" />
          <h3 className="font-semibold text-white">Cloud Intelligence</h3>
          <p className="text-sm text-slate-400 mt-1">Global threat database</p>
        </div>
      </div>

      <div className="bg-secondary rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Security Tips</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tips.map((tip, index) => (
            <div key={index} className="flex items-start gap-4 p-4 bg-slate-700/50 rounded-lg">
              <div className="p-2 bg-primary/20 rounded-lg">
                <tip.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-medium text-white">{tip.title}</h4>
                  <span className="text-xs px-2 py-0.5 bg-slate-600 text-slate-300 rounded">{tip.category}</span>
                </div>
                <p className="text-sm text-slate-400">{tip.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-secondary rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Threat Landscape</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {threatCategories.map((category, index) => (
            <div key={index} className="p-4 bg-slate-700/50 rounded-lg">
              <p className="text-2xl font-bold text-white">{category.count}</p>
              <p className="text-sm font-medium text-slate-300">{category.name}</p>
              <p className="text-xs text-slate-400 mt-1">{category.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-r from-primary/10 to-purple-500/10 rounded-xl p-6 border border-primary/20">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/20 rounded-xl">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white">Stay Protected</h3>
            <p className="text-slate-400">AI Sentinel Antivirus keeps you safe from the latest threats with real-time protection and automated updates.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ThreatIntel;
