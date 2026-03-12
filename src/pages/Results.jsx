import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldAlert, Trash2, RotateCcw, CheckSquare, Square, AlertTriangle, CheckCircle, XCircle, X } from 'lucide-react';

function Results() {
  const [activeTab, setActiveTab] = useState('threats');
  const [threats, setThreats] = useState([]);
  const [quarantined, setQuarantined] = useState([]);
  const [selectedThreats, setSelectedThreats] = useState([]);
  const [selectedQuarantine, setSelectedQuarantine] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    
    const interval = setInterval(() => {
      loadData();
    }, 3000);
    
    if (window.electron) {
      window.electron.onRealtimeThreatDetected(() => {
        loadData();
      });
      window.electron.onRealtimeFileQuarantined(() => {
        loadData();
      });
    }
    
    return () => {
      clearInterval(interval);
      if (window.electron) {
        window.electron.removeRealtimeListeners();
      }
    };
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      if (window.electron) {
        const threatsData = await window.electron.getThreats();
        const quarantineFiles = await window.electron.getQuarantinedFiles();
        
        const processedThreats = threatsData.map((e, index) => ({
          id: index,
          file: e.file || 'Unknown',
          path: e.path || '',
          threat: e.threat || 'Unknown threat',
          severity: e.severity || 'high',
          time: e.time || new Date().toISOString(),
          status: e.status || 'detected'
        }));
        
        setThreats(processedThreats);
        setQuarantined(quarantineFiles || []);
      }
    } catch (err) {
      console.error('Error loading data:', err);
    }
    setLoading(false);
  };

  const toggleThreatSelection = (id) => {
    setSelectedThreats(prev => 
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  const toggleQuarantineSelection = (id) => {
    setSelectedQuarantine(prev => 
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  const selectAllThreats = () => {
    if (selectedThreats.length === threats.length) {
      setSelectedThreats([]);
    } else {
      setSelectedThreats(threats.map(t => t.id));
    }
  };

  const selectAllQuarantine = () => {
    if (selectedQuarantine.length === quarantined.length) {
      setSelectedQuarantine([]);
    } else {
      setSelectedQuarantine(quarantined.map(q => q.id));
    }
  };

  const handleQuarantine = async (threatId) => {
    const threat = threats.find(t => t.id === threatId);
    if (threat && threat.path && window.electron) {
      await window.electron.quarantineFile(threat.path, { threat: threat.threat });
      await window.electron.updateThreatStatus(threat.path, 'quarantined');
      await loadData();
    }
  };

  const handleQuarantineSelected = async () => {
    for (const id of selectedThreats) {
      await handleQuarantine(id);
    }
    setSelectedThreats([]);
    await loadData();
  };

  const handleDelete = async (quarantineId) => {
    if (window.electron) {
      await window.electron.deleteQuarantinedFile(quarantineId);
      await loadData();
    }
  };

  const handleDeleteSelected = async () => {
    for (const id of selectedQuarantine) {
      await handleDelete(id);
    }
    setSelectedQuarantine([]);
    await loadData();
  };

  const handleDeleteAll = async () => {
    if (window.electron) {
      for (const q of quarantined) {
        await window.electron.deleteQuarantinedFile(q.id);
      }
      await loadData();
    }
  };

  const handleRestore = async (quarantineId) => {
    if (window.electron) {
      await window.electron.restoreFile(quarantineId);
      await loadData();
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'critical': return 'text-red-400 bg-red-500/20';
      case 'high': return 'text-orange-400 bg-orange-500/20';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20';
      default: return 'text-slate-400 bg-slate-500/20';
    }
  };

  return (
    <div className="h-full flex flex-col">
      <motion.header initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="h-16 glass-card border-b border-white/10 flex items-center justify-between px-6 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">Results</h1>
          <p className="text-sm text-slate-400">Manage detected threats and quarantine</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`status-dot ${threats.length > 0 ? 'bg-red-500' : 'bg-green-500'}`} />
          <span className={threats.length > 0 ? 'text-red-400' : 'text-green-400'}>
            {threats.length} Threats Detected
          </span>
        </div>
      </motion.header>

      <div className="flex-1 overflow-auto p-6">
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('threats')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'threats' 
                ? 'bg-pink-500 text-white' 
                : 'bg-white/10 text-slate-400 hover:bg-white/20'
            }`}
          >
            Detected Threats ({threats.length})
          </button>
          <button
            onClick={() => setActiveTab('quarantine')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'quarantine' 
                ? 'bg-pink-500 text-white' 
                : 'bg-white/10 text-slate-400 hover:bg-white/20'
            }`}
          >
            Quarantine ({quarantined.length})
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-slate-400">Loading...</div>
          </div>
        ) : activeTab === 'threats' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {threats.length > 0 && (
              <div className="flex gap-2 mb-4">
                <button
                  onClick={selectAllThreats}
                  className="flex items-center gap-2 px-3 py-2 bg-white/10 rounded-lg text-slate-300 hover:bg-white/20"
                >
                  {selectedThreats.length === threats.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  Select All
                </button>
                <button
                  onClick={handleQuarantineSelected}
                  disabled={selectedThreats.length === 0}
                  className="flex items-center gap-2 px-3 py-2 bg-amber-500/20 text-amber-400 rounded-lg hover:bg-amber-500/30 disabled:opacity-50"
                >
                  <ShieldAlert className="w-4 h-4" />
                  Quarantine Selected
                </button>
              </div>
            )}

            {threats.length === 0 ? (
              <div className="glass-card rounded-xl p-12 text-center">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Threats Detected</h3>
                <p className="text-slate-400">Your system is clean</p>
              </div>
            ) : (
              <div className="glass-card rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="text-left p-4 text-slate-400 font-medium"></th>
                      <th className="text-left p-4 text-slate-400 font-medium">File Name</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Threat</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Severity</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Time</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Status</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {threats.map((threat, index) => (
                      <motion.tr 
                        key={threat.id || index}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="border-t border-white/5 hover:bg-white/5"
                      >
                        <td className="p-4">
                          <button onClick={() => toggleThreatSelection(threat.id)}>
                            {selectedThreats.includes(threat.id) 
                              ? <CheckSquare className="w-5 h-5 text-pink-500" />
                              : <Square className="w-5 h-5 text-slate-500" />
                            }
                          </button>
                        </td>
                        <td className="p-4 text-white font-medium">{threat.file}</td>
                        <td className="p-4 text-red-400">{threat.threat}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 rounded text-xs ${getSeverityColor(threat.severity)}`}>
                            {threat.severity || 'high'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-400">{threat.time ? new Date(threat.time).toLocaleString() : '-'}</td>
                        <td className="p-4">
                          <span className={`flex items-center gap-1 ${threat.status === 'Quarantined' ? 'text-amber-400' : 'text-red-400'}`}>
                            {threat.status === 'Quarantined' ? <ShieldAlert className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                            {threat.status}
                          </span>
                        </td>
                        <td className="p-4">
                          {threat.status !== 'Quarantined' && (
                            <button
                              onClick={() => handleQuarantine(threat.id)}
                              className="p-2 bg-amber-500/20 text-amber-400 rounded-lg hover:bg-amber-500/30"
                              title="Quarantine"
                            >
                              <ShieldAlert className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {quarantined.length > 0 && (
              <div className="flex gap-2 mb-4">
                <button
                  onClick={selectAllQuarantine}
                  className="flex items-center gap-2 px-3 py-2 bg-white/10 rounded-lg text-slate-300 hover:bg-white/20"
                >
                  {selectedQuarantine.length === quarantined.length ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  Select All
                </button>
                <button
                  onClick={handleDeleteSelected}
                  disabled={selectedQuarantine.length === 0}
                  className="flex items-center gap-2 px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Selected
                </button>
                <button
                  onClick={handleDeleteAll}
                  className="flex items-center gap-2 px-3 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30"
                >
                  <X className="w-4 h-4" />
                  Delete All
                </button>
              </div>
            )}

            {quarantined.length === 0 ? (
              <div className="glass-card rounded-xl p-12 text-center">
                <Shield className="w-16 h-16 text-slate-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Quarantined Files</h3>
                <p className="text-slate-400">Quarantined files will appear here</p>
              </div>
            ) : (
              <div className="glass-card rounded-xl overflow-hidden">
                <table className="w-full">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="text-left p-4 text-slate-400 font-medium"></th>
                      <th className="text-left p-4 text-slate-400 font-medium">File Name</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Threat</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Quarantine Time</th>
                      <th className="text-left p-4 text-slate-400 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quarantined.map((item, index) => (
                      <motion.tr 
                        key={item.id || index}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="border-t border-white/5 hover:bg-white/5"
                      >
                        <td className="p-4">
                          <button onClick={() => toggleQuarantineSelection(item.id)}>
                            {selectedQuarantine.includes(item.id) 
                              ? <CheckSquare className="w-5 h-5 text-pink-500" />
                              : <Square className="w-5 h-5 text-slate-500" />
                            }
                          </button>
                        </td>
                        <td className="p-4 text-white font-medium">{item.fileName}</td>
                        <td className="p-4 text-amber-400">{item.threatName || item.threat || 'Unknown'}</td>
                        <td className="p-4 text-slate-400">{item.quarantinedAt ? new Date(item.quarantinedAt).toLocaleString() : '-'}</td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleRestore(item.id)}
                              className="p-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30"
                              title="Restore"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id)}
                              className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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

export default Results;
