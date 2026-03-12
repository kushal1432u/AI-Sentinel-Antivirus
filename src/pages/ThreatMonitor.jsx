import { useState, useEffect } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  Shield, 
  ShieldAlert, 
  CheckCircle, 
  Clock,
  Play,
  Pause,
  RefreshCw,
  FileText,
  Trash2,
  Eye,
  Cpu,
  HardDrive
} from 'lucide-react';

function ThreatMonitor() {
  const [events, setEvents] = useState([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [stats, setStats] = useState({
    totalEvents: 0,
    threatsDetected: 0,
    filesScanned: 0,
    filesQuarantined: 0
  });
  const [systemHealth, setSystemHealth] = useState('good');

  useEffect(() => {
    loadThreatLog();
    return () => {
      if (window.electron) {
        window.electron.removeThreatMonitorListener();
      }
    };
  }, []);

  const loadThreatLog = async () => {
    if (window.electron) {
      const log = await window.electron.getThreatLog();
      setEvents(log || []);
      
      const threats = (log || []).filter(e => e.type === 'threat').length;
      const scanned = (log || []).filter(e => e.type === 'scan').length;
      const quarantined = (log || []).filter(e => e.action === 'quarantined').length;
      
      setStats({
        totalEvents: log?.length || 0,
        threatsDetected: threats,
        filesScanned: scanned,
        filesQuarantined: quarantined
      });
    }
  };

  const toggleMonitoring = async () => {
    if (window.electron) {
      if (isMonitoring) {
        await window.electron.stopThreatMonitor();
      } else {
        await window.electron.startThreatMonitor();
      }
      setIsMonitoring(!isMonitoring);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const getEventIcon = (type) => {
    switch (type) {
      case 'threat': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'scan': return <Shield className="w-4 h-4 text-blue-500" />;
      case 'quarantine': return <ShieldAlert className="w-4 h-4 text-amber-500" />;
      case 'safe': return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Activity className="w-4 h-4 text-slate-500" />;
    }
  };

  const getEventColor = (type) => {
    switch (type) {
      case 'threat': return 'bg-red-500/20 border-red-500/30';
      case 'scan': return 'bg-blue-500/20 border-blue-500/30';
      case 'quarantine': return 'bg-amber-500/20 border-amber-500/30';
      case 'safe': return 'bg-green-500/20 border-green-500/30';
      default: return 'bg-slate-500/20 border-slate-500/30';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Threat Monitor</h1>
          <p className="text-slate-400 mt-1">Real-time threat detection and system monitoring</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMonitoring}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              isMonitoring 
                ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' 
                : 'bg-green-500/20 text-green-500 hover:bg-green-500/30'
            }`}
          >
            {isMonitoring ? (
              <>
                <Pause className="w-4 h-4" />
                Stop Monitoring
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Start Monitoring
              </>
            )}
          </button>
          <button
            onClick={loadThreatLog}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-secondary rounded-xl p-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/20 rounded-lg">
              <Activity className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.totalEvents}</p>
              <p className="text-sm text-slate-400">Total Events</p>
            </div>
          </div>
        </div>
        
        <div className="bg-secondary rounded-xl p-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/20 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.threatsDetected}</p>
              <p className="text-sm text-slate-400">Threats Detected</p>
            </div>
          </div>
        </div>
        
        <div className="bg-secondary rounded-xl p-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-500/20 rounded-lg">
              <Shield className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.filesScanned}</p>
              <p className="text-sm text-slate-400">Files Scanned</p>
            </div>
          </div>
        </div>
        
        <div className="bg-secondary rounded-xl p-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/20 rounded-lg">
              <ShieldAlert className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{stats.filesQuarantined}</p>
              <p className="text-sm text-slate-400">Quarantined</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-secondary rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Live Event Timeline</h3>
          
          {events.length > 0 ? (
            <div className="space-y-3 max-h-[500px] overflow-y-auto">
              {events.map((event, index) => (
                <div 
                  key={event.id || index} 
                  className={`flex items-start gap-3 p-3 rounded-lg border ${getEventColor(event.type)}`}
                >
                  <div className="mt-0.5">
                    {getEventIcon(event.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-white">{event.message || event.title}</p>
                      <span className="text-xs text-slate-400">
                        {event.timestamp ? formatTime(event.timestamp) : 'Just now'}
                      </span>
                    </div>
                    {event.file && (
                      <p className="text-sm text-slate-400 mt-1">{event.file}</p>
                    )}
                    {event.details && (
                      <p className="text-xs text-slate-500 mt-1">{event.details}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Activity className="w-16 h-16 mx-auto mb-4 text-slate-500" />
              <h3 className="text-lg font-semibold text-white mb-2">No Events Yet</h3>
              <p className="text-slate-400">Start monitoring to see live threat events</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-secondary rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">System Health</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-300">CPU Usage</span>
                </div>
                <span className="text-green-500 font-medium">Normal</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-300">Disk I/O</span>
                </div>
                <span className="text-green-500 font-medium">Normal</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-slate-400" />
                  <span className="text-slate-300">Real-time Protection</span>
                </div>
                <span className={isMonitoring ? "text-green-500 font-medium" : "text-red-500 font-medium"}>
                  {isMonitoring ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-secondary rounded-xl p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <button className="w-full flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700 transition-colors text-left">
                <Eye className="w-4 h-4 text-blue-500" />
                <span className="text-slate-300">View Quarantined Files</span>
              </button>
              <button className="w-full flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700 transition-colors text-left">
                <FileText className="w-4 h-4 text-amber-500" />
                <span className="text-slate-300">Export Threat Log</span>
              </button>
              <button className="w-full flex items-center gap-3 p-3 bg-slate-700/50 rounded-lg hover:bg-slate-700 transition-colors text-left">
                <Trash2 className="w-4 h-4 text-red-500" />
                <span className="text-slate-300">Clear Event Log</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ThreatMonitor;
