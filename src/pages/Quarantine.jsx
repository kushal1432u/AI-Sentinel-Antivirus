import { useState, useEffect } from 'react';
import { Trash2, RotateCcw, AlertTriangle, Shield, X } from 'lucide-react';

function Quarantine() {
  const [quarantinedFiles, setQuarantinedFiles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQuarantinedFiles();
  }, []);

  const loadQuarantinedFiles = async () => {
    setLoading(true);
    if (window.electron) {
      const files = await window.electron.getQuarantinedFiles();
      setQuarantinedFiles(files);
    }
    setLoading(false);
  };

  const restoreFile = async (fileId) => {
    if (window.electron) {
      const result = await window.electron.restoreFile(fileId);
      if (result.success) {
        loadQuarantinedFiles();
      }
    }
  };

  const deleteFile = async (fileId) => {
    if (window.electron) {
      const result = await window.electron.deleteQuarantinedFile(fileId);
      if (result.success) {
        loadQuarantinedFiles();
      }
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Quarantine</h1>
          <p className="text-slate-400 mt-1">Manage quarantined files</p>
        </div>
        <button
          onClick={loadQuarantinedFiles}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/80 transition-colors"
        >
          <Shield className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="bg-secondary rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-red-500/20 rounded-lg">
            <AlertTriangle className="w-6 h-6 text-red-500" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Quarantined Files</h3>
            <p className="text-sm text-slate-400">
              {quarantinedFiles.length} file(s) in quarantine
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
            <p className="text-slate-400 mt-4">Loading quarantine...</p>
          </div>
        ) : quarantinedFiles.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-3 px-4 text-slate-400 font-medium">File Name</th>
                  <th className="text-left py-3 px-4 text-slate-400 font-medium">Original Path</th>
                  <th className="text-left py-3 px-4 text-slate-400 font-medium">Hash</th>
                  <th className="text-left py-3 px-4 text-slate-400 font-medium">Quarantined</th>
                  <th className="text-left py-3 px-4 text-slate-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {quarantinedFiles.map((file) => (
                  <tr key={file.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                    <td className="py-3 px-4 text-white">{file.fileName}</td>
                    <td className="py-3 px-4 text-slate-400 text-sm">{file.originalPath}</td>
                    <td className="py-3 px-4 text-slate-500 text-xs font-mono">{file.hash?.substring(0, 16)}...</td>
                    <td className="py-3 px-4 text-slate-400 text-sm">{formatDate(file.quarantinedAt)}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => restoreFile(file.id)}
                          className="flex items-center gap-1 px-3 py-1 bg-green-500/20 text-green-500 rounded hover:bg-green-500/30 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Restore
                        </button>
                        <button
                          onClick={() => deleteFile(file.id)}
                          className="flex items-center gap-1 px-3 py-1 bg-red-500/20 text-red-500 rounded hover:bg-red-500/30 transition-colors"
                        >
                          <X className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <Shield className="w-16 h-16 mx-auto mb-4 text-green-500" />
            <h3 className="text-lg font-semibold text-white mb-2">No Quarantined Files</h3>
            <p className="text-slate-400">Your system is clean - no threats have been quarantined</p>
          </div>
        )}
      </div>

      <div className="bg-slate-800/50 rounded-xl p-4">
        <h4 className="font-medium text-white mb-2">About Quarantine</h4>
        <p className="text-sm text-slate-400">
          Quarantined files are isolated from your system to prevent harm. 
          You can restore them to their original location if you believe they were flagged incorrectly, 
          or permanently delete them to remove the threat completely.
        </p>
      </div>
    </div>
  );
}

export default Quarantine;
