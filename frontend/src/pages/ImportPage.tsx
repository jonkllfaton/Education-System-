import React, { useState } from 'react';
import { studentsAPI } from '../utils/api';
import type { ImportResult } from '../types';
import toast from 'react-hot-toast';
import './ImportPage.css';

type ImportState = 'idle' | 'previewing' | 'importing' | 'done';

const SAMPLE_CSV = `first_name,last_name,email,phone,enrollment_year,status,gpa,credits_earned
Alice,Johnson,alice.johnson@example.edu,+1234567890,2024,Active,3.8,30
Bob,Smith,bob.smith@example.edu,,2023,Active,3.2,60
Carol,Davis,carol.davis@example.edu,,2022,Active,,90
Dave,Wilson,dave.wilson@example.edu,,2021,Graduated,3.9,128`;

function parseCSV(text: string): any[] {
  const lines = text.trim().split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim());
    const obj: any = {};
    headers.forEach((h, i) => { if (vals[i]) obj[h] = vals[i]; });
    if (obj.enrollment_year) obj.enrollment_year = parseInt(obj.enrollment_year);
    if (obj.gpa) obj.gpa = parseFloat(obj.gpa);
    if (obj.credits_earned) obj.credits_earned = parseInt(obj.credits_earned);
    return obj;
  });
}

export default function ImportPage() {
  const [state, setState] = useState<ImportState>('idle');
  const [csvText, setCsvText] = useState('');
  const [records, setRecords] = useState<any[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const text = ev.target?.result as string;
      setCsvText(text);
      const parsed = parseCSV(text);
      setRecords(parsed);
      setState('previewing');
      toast.success(`Parsed ${parsed.length} records`);
    };
    reader.readAsText(file);
  };

  const handlePaste = () => {
    const parsed = parseCSV(csvText);
    setRecords(parsed);
    if (parsed.length) setState('previewing');
  };

  const handleImport = async () => {
    if (!records.length) return;
    setState('importing');
    try {
      const { data } = await studentsAPI.bulkImport(records);
      setResult(data);
      setState('done');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Import failed');
      setState('previewing');
    }
  };

  const reset = () => { setState('idle'); setCsvText(''); setRecords([]); setResult(null); };

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="page-header">
        <div>
          <h1>Bulk Import</h1>
          <p>Import student records from a CSV file with automatic validation and deduplication</p>
        </div>
      </div>

      {state === 'done' && result ? (
        <div>
          <div className="result-banner">
            <h2>Import Complete</h2>
            <div className="result-grid">
              <div className="result-stat total"><span className="rs-num">{result.total}</span><span className="rs-label">Total</span></div>
              <div className="result-stat imported"><span className="rs-num">{result.imported}</span><span className="rs-label">Imported</span></div>
              <div className="result-stat duplicates"><span className="rs-num">{result.duplicates}</span><span className="rs-label">Duplicates Skipped</span></div>
              <div className="result-stat errors"><span className="rs-num">{result.errors}</span><span className="rs-label">Errors</span></div>
            </div>
            <div className="consistency-note">
              <strong>Data consistency improvement:</strong> {result.duplicates + result.errors} records were rejected, 
              ensuring {result.total > 0 ? ((result.imported / result.total) * 100).toFixed(1) : 0}% clean data in the system.
            </div>
          </div>

          {result.errorDetails.length > 0 && (
            <div className="card" style={{ marginTop: 20 }}>
              <div className="card-header"><h3>Error Details ({result.errorDetails.length} issues)</h3></div>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Row</th><th>Error</th></tr></thead>
                  <tbody>
                    {result.errorDetails.slice(0, 50).map((e, i) => (
                      <tr key={i}>
                        <td><span className="mono">Row {e.row}</span></td>
                        <td style={{ color: 'var(--danger)' }}>{e.error}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div style={{ marginTop: 20, display: 'flex', gap: 12 }}>
            <button className="btn btn-primary" onClick={reset}>Import More Records</button>
            <a href="/students" className="btn btn-secondary">View Students →</a>
          </div>
        </div>
      ) : (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>Upload CSV File</h3></div>
            <div className="card-body">
              <div className="upload-zone" onClick={() => document.getElementById('csv-upload')?.click()}>
                <div className="upload-icon">⬆</div>
                <p><strong>Click to upload</strong> or drag and drop</p>
                <p style={{ fontSize: '0.8rem', marginTop: 4 }}>CSV files only · Max 2,000 records</p>
                <input id="csv-upload" type="file" accept=".csv" style={{ display: 'none' }} onChange={handleFileUpload} />
              </div>

              <div className="divider" style={{ margin: '20px 0' }}><span>or paste CSV directly</span></div>

              <textarea
                className="form-textarea" rows={8} placeholder={`Paste CSV here...\n\n${SAMPLE_CSV}`}
                value={csvText} onChange={e => setCsvText(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}
              />
              <button className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={handlePaste}>Parse CSV</button>
            </div>
          </div>

          {/* Required columns info */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3>Required CSV Format</h3></div>
            <div className="card-body">
              <div className="col-grid">
                {[
                  { name: 'first_name', req: true, desc: 'Student first name' },
                  { name: 'last_name', req: true, desc: 'Student last name' },
                  { name: 'email', req: true, desc: 'Unique email address' },
                  { name: 'enrollment_year', req: true, desc: 'e.g. 2024' },
                  { name: 'phone', req: false, desc: '+1 234 567 8900' },
                  { name: 'status', req: false, desc: 'Active, Graduated, etc.' },
                  { name: 'gpa', req: false, desc: '0.000 – 4.000' },
                  { name: 'credits_earned', req: false, desc: 'Integer ≥ 0' },
                ].map(c => (
                  <div key={c.name} className="col-item">
                    <span className="mono">{c.name}</span>
                    {c.req ? <span className="badge badge-active">Required</span> : <span className="badge badge-inactive">Optional</span>}
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Preview */}
          {state === 'previewing' && records.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3>Preview — {records.length} records</h3>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-ghost btn-sm" onClick={reset}>Clear</button>
                  <button className="btn btn-primary" onClick={handleImport} disabled={state !== 'previewing'}>
                    Import {records.length} Records
                  </button>
                </div>
              </div>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      {Object.keys(records[0] || {}).slice(0, 8).map(k => <th key={k}>{k}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {records.slice(0, 10).map((r, i) => (
                      <tr key={i}>
                        <td><span className="mono">{i + 1}</span></td>
                        {Object.values(r as object).slice(0, 8).map((v: any, j) => (
                          <td key={j} style={{ maxWidth: 140 }}><span className="text-truncate" style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span></td>
                        ))}
                      </tr>
                    ))}
                    {records.length > 10 && (
                      <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', fontStyle: 'italic' }}>...and {records.length - 10} more records</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {state === 'importing' && (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div className="spinner" />
              <p style={{ marginTop: 16 }}>Processing {records.length} records...</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
