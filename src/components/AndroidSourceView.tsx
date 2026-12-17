import React, { useEffect, useState } from 'react';
import { Download, FileCode2, FolderTree } from 'lucide-react';

interface AndroidFileEntry {
  path: string;
  size: number;
  language: string;
}

export const AndroidSourceView: React.FC = () => {
  const [files, setFiles] = useState<AndroidFileEntry[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [fileContent, setFileContent] = useState<string>('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingFile, setLoadingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch('/api/android-files')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load Android project index');
        return res.json();
      })
      .then((data: { files: AndroidFileEntry[] }) => {
        if (!mounted) return;
        setFiles(data.files);
        const preferred =
          data.files.find((f) => f.path.endsWith('HybridAudioEngine.kt'))?.path ??
          data.files[0]?.path ??
          '';
        setSelectedPath(preferred);
        setLoadingList(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Failed to load files');
        setLoadingList(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    let mounted = true;
    setLoadingFile(true);
    fetch(`/api/android-file?path=${encodeURIComponent(selectedPath)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load file');
        return res.json();
      })
      .then((data: { content: string }) => {
        if (!mounted) return;
        setFileContent(data.content);
        setLoadingFile(false);
      })
      .catch(() => {
        if (!mounted) return;
        setFileContent('// Error reading file');
        setLoadingFile(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedPath]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            Android Studio Project (Kotlin · Jetpack Compose · C++17 JNI)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
            Complete Clean Architecture + MVVM project ready for Android Studio Ladybug / SDK 35. Note: APK compilation
            requires the Android SDK &amp; NDK locally since this cloud runtime is Node.js/Web-only.
          </p>
        </div>

        <a
          href="/api/download-android-project"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md text-white whitespace-nowrap shrink-0"
          style={{ backgroundColor: 'var(--aether-accent)' }}
        >
          <Download className="w-4 h-4" />
          Download Android Studio (.zip)
        </a>
      </div>

      {error && (
        <div className="p-4 rounded-lg border border-rose-300 dark:border-rose-800 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* File List */}
        <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] overflow-hidden flex flex-col max-h-[640px]">
          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <FolderTree className="w-3.5 h-3.5" />
              Project Files
            </span>
            <span className="font-mono tabular-nums text-slate-400">{files.length}</span>
          </div>
          <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
            {loadingList ? (
              <div className="p-4 text-xs text-slate-500">Loading project tree...</div>
            ) : (
              files.map((f) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setSelectedPath(f.path)}
                  className={`w-full text-left px-3 py-2 text-xs font-mono flex items-center justify-between gap-2 transition-colors ${
                    selectedPath === f.path
                      ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900/50'
                  }`}
                >
                  <span className="truncate">{f.path}</span>
                  <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                    {(f.size / 1024).toFixed(1)} KB
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d111a] overflow-hidden flex flex-col max-h-[640px]">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-slate-200">
            <FileCode2 className="w-3.5 h-3.5" />
            <span className="truncate">{selectedPath || 'Select a file'}</span>
          </div>
          <pre className="p-4 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-auto leading-relaxed flex-1">
            {loadingFile ? 'Loading file contents...' : fileContent}
          </pre>
        </div>
      </div>
    </div>
  );
};
