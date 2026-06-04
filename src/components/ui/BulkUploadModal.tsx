import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Download, X, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import * as XLSX from 'xlsx';
import Button from './Button';

export interface BulkRow {
  [key: string]: string;
}

export interface UploadProgress {
  current: number;
  total: number;
}

interface BulkUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  templateHeaders: string[];
  templateExampleRow: string[];
  templateNotes?: string;
  templateFilename: string;
  onUpload: (rows: BulkRow[], onProgress: (p: UploadProgress) => void) => Promise<{ success: number; errors: string[] }>;
}

function parseCSV(text: string): BulkRow[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1)
    .filter(line => line.trim())
    .map(line => {
      const values = splitCSVLine(line);
      const row: BulkRow = {};
      headers.forEach((h, i) => { row[h] = (values[i] ?? '').trim().replace(/^"|"$/g, ''); });
      return row;
    });
}

function splitCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQuotes = !inQuotes; }
    else if (ch === ',' && !inQuotes) { result.push(current); current = ''; }
    else { current += ch; }
  }
  result.push(current);
  return result;
}

function parseExcel(buffer: ArrayBuffer): BulkRow[] {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '', raw: false });
  return raw.map(r => {
    const row: BulkRow = {};
    Object.entries(r).forEach(([k, v]) => { row[String(k).trim()] = String(v ?? '').trim(); });
    return row;
  });
}

function downloadTemplate(filename: string, headers: string[], exampleRow: string[], notes?: string) {
  const isExcel = filename.endsWith('.xlsx');
  if (isExcel) {
    const ws = XLSX.utils.aoa_to_sheet([headers, exampleRow]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, filename);
  } else {
    const noteRow = notes ? `# ${notes}\n` : '';
    const content = `${noteRow}${headers.join(',')}\n${exampleRow.join(',')}\n`;
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }
}

export default function BulkUploadModal({
  isOpen,
  onClose,
  title,
  templateHeaders,
  templateExampleRow,
  templateNotes,
  templateFilename,
  onUpload,
}: BulkUploadModalProps) {
  const [parsedRows, setParsedRows] = useState<BulkRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [parseError, setParseError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleClose() {
    setParsedRows([]);
    setFileName('');
    setParseError('');
    setResult(null);
    setProgress(null);
    onClose();
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setParseError('');
    setParsedRows([]);
    setResult(null);
    setProgress(null);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let rows: BulkRow[] = [];

      if (ext === 'csv') {
        const text = await file.text();
        rows = parseCSV(text);
      } else if (ext === 'xlsx' || ext === 'xls') {
        const buffer = await file.arrayBuffer();
        rows = parseExcel(buffer);
      } else {
        setParseError('Unsupported file type. Please upload a .csv, .xlsx, or .xls file.');
        if (fileRef.current) fileRef.current.value = '';
        return;
      }

      if (rows.length === 0) {
        setParseError('No data rows found. Make sure the file has a header row and at least one data row.');
      } else {
        setParsedRows(rows);
      }
    } catch {
      setParseError('Failed to parse file. Please use the downloaded template.');
    }

    if (fileRef.current) fileRef.current.value = '';
  }

  async function handleUpload() {
    if (!parsedRows.length) return;
    setUploading(true);
    setProgress({ current: 0, total: parsedRows.length });
    try {
      const res = await onUpload(parsedRows, (p) => setProgress(p));
      setResult(res);
      setParsedRows([]);
      setFileName('');
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  const excelFilename = templateFilename.replace(/\.csv$/, '.xlsx');

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative glass-card w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10"
            style={{ border: '1px solid var(--border-neon)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6" style={{ borderBottom: '1px solid var(--border-color)' }}>
              <h2 className="text-xl font-bebas tracking-wider" style={{ color: 'var(--text-primary)' }}>{title}</h2>
              <button
                onClick={handleClose}
                className="p-1.5 rounded-lg transition-all"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-hover)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Step 1: Download template */}
              <div className="p-4 rounded-xl" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                <p className="font-rajdhani font-bold text-xs tracking-widest uppercase mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Step 1 — Download Template
                </p>
                <p className="font-rajdhani text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                  Download the template, fill in your data, and upload it below. Accepts .xlsx and .csv files.
                </p>
                <div className="flex gap-2 flex-wrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Download size={14} />}
                    onClick={() => downloadTemplate(excelFilename, templateHeaders, templateExampleRow, templateNotes)}
                  >
                    Excel Template (.xlsx)
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Download size={14} />}
                    onClick={() => downloadTemplate(templateFilename, templateHeaders, templateExampleRow, templateNotes)}
                  >
                    CSV Template
                  </Button>
                </div>
                {templateNotes && (
                  <p className="mt-3 text-[11px] font-rajdhani leading-relaxed" style={{ color: 'var(--text-muted)', opacity: 0.8 }}>
                    {templateNotes}
                  </p>
                )}
              </div>

              {/* Step 2: Upload file */}
              <div>
                <p className="font-rajdhani font-bold text-xs tracking-widest uppercase mb-3" style={{ color: 'var(--text-secondary)' }}>
                  Step 2 — Upload Your File
                </p>
                <label
                  className="flex flex-col items-center justify-center gap-3 p-8 rounded-xl cursor-pointer transition-all"
                  style={{ border: '2px dashed var(--border-color)', background: 'var(--bg-input)' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--accent-cyan)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border-color)')}
                >
                  <Upload size={28} style={{ color: 'var(--text-muted)' }} />
                  <div className="text-center">
                    <p className="font-rajdhani font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {fileName || 'Click to select file'}
                    </p>
                    <p className="font-rajdhani text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Supports .xlsx, .xls, .csv</p>
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    onChange={handleFile}
                  />
                </label>

                {parseError && (
                  <div className="mt-3 flex items-start gap-2 p-3 rounded-xl bg-red-950/40 border border-red-500/30">
                    <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                    <p className="text-red-400 text-sm font-rajdhani">{parseError}</p>
                  </div>
                )}
              </div>

              {/* Preview */}
              {parsedRows.length > 0 && !result && !uploading && (
                <div>
                  <p className="font-rajdhani font-bold text-xs tracking-widest uppercase mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Preview — {parsedRows.length} row{parsedRows.length !== 1 ? 's' : ''} found
                  </p>
                  <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
                    <div className="overflow-x-auto max-h-48">
                      <table className="w-full text-xs font-rajdhani">
                        <thead>
                          <tr style={{ background: 'var(--bg-input)' }}>
                            {Object.keys(parsedRows[0]).map(h => (
                              <th key={h} className="px-3 py-2 text-left font-bold tracking-wider uppercase whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {parsedRows.slice(0, 10).map((row, i) => (
                            <tr key={i} style={{ borderTop: '1px solid var(--border-color)' }}>
                              {Object.values(row).map((val, j) => (
                                <td key={j} className="px-3 py-2 whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>{val || '—'}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {parsedRows.length > 10 && (
                      <p className="px-3 py-2 text-xs font-rajdhani" style={{ color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)' }}>
                        ...and {parsedRows.length - 10} more rows
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Upload progress */}
              {uploading && progress && (
                <div className="p-4 rounded-xl" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-color)' }}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Loader size={14} className="animate-spin" style={{ color: 'var(--accent-cyan)' }} />
                      <p className="font-rajdhani text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Uploading row {progress.current} of {progress.total}...
                      </p>
                    </div>
                    <span className="font-orbitron text-xs font-bold" style={{ color: 'var(--accent-cyan)' }}>
                      {Math.round((progress.current / progress.total) * 100)}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: 'var(--accent-cyan)' }}
                      animate={{ width: `${(progress.current / progress.total) * 100}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              )}

              {/* Result */}
              {result && (
                <div className={`p-4 rounded-xl ${result.errors.length === 0 ? 'bg-green-950/40 border border-green-500/30' : result.success === 0 ? 'bg-red-950/40 border border-red-500/30' : 'bg-yellow-950/40 border border-yellow-500/30'}`}>
                  {result.success > 0 && (
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle size={16} className="text-green-400 shrink-0" />
                      <p className="font-rajdhani font-bold text-sm text-green-400">{result.success} fixture{result.success !== 1 ? 's' : ''} imported successfully</p>
                    </div>
                  )}
                  {result.errors.length > 0 && (
                    <div className="space-y-1 max-h-48 overflow-y-auto mt-1">
                      {result.success === 0 && (
                        <p className="font-rajdhani font-bold text-sm text-red-400 mb-2">Upload failed — no data was saved</p>
                      )}
                      {result.errors.map((e, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <AlertCircle size={13} className={`shrink-0 mt-0.5 ${result.success === 0 ? 'text-red-400' : 'text-yellow-400'}`} />
                          <p className={`text-xs font-rajdhani ${result.success === 0 ? 'text-red-400' : 'text-yellow-400'}`}>{e}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <Button variant="ghost" onClick={handleClose}>
                  {result ? 'Close' : 'Cancel'}
                </Button>
                {parsedRows.length > 0 && !result && (
                  <Button
                    variant="solid"
                    onClick={handleUpload}
                    loading={uploading}
                    icon={uploading ? <Loader size={14} className="animate-spin" /> : <Upload size={14} />}
                  >
                    {uploading ? 'Uploading...' : `Import ${parsedRows.length} Row${parsedRows.length !== 1 ? 's' : ''}`}
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
