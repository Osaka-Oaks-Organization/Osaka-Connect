'use client';

import { useState, useEffect, useCallback } from 'react';
import { FileText, Upload, Eye, Edit2, Tag, Download, Trash2, Clock, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { money } from '@/lib/money-format';

type DocumentStatus = 'uploaded' | 'processing' | 'completed' | 'needs_review' | 'error';

type Document = {
  id: string;
  name: string;
  original_name: string;
  person_id: string;
  status: DocumentStatus;
  extraction_tier?: number;
  page_count?: number;
  transaction_count?: number;
  labels: string[];
  uploaded_at: string;
  completed_at?: string;
  error_message?: string;
  file_size?: number;
};

type DocumentManagerProps = {
  personId: string;
};

export function DocumentManager({ personId }: DocumentManagerProps) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'viewer'>('list');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const apiBase = process.env.NEXT_PUBLIC_STATEMENT_ENGINE_URL || 'http://localhost:8000';

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch(`${apiBase}/documents?person_id=${personId}`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBase, personId]);

  useEffect(() => {
    fetchDocuments();
    const interval = setInterval(fetchDocuments, 5000);
    return () => clearInterval(interval);
  }, [fetchDocuments]);

  const uploadFile = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('person_id', personId);

      const res = await fetch(`${apiBase}/documents`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const newDoc = await res.json();
        setDocuments(prev => [newDoc, ...prev]);
        fetchDocuments();
      } else {
        alert('Upload failed');
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    const pdfFiles = files.filter(f => f.type === 'application/pdf');
    pdfFiles.forEach(uploadFile);
  };

  const updateDocumentName = async (docId: string, name: string) => {
    try {
      const res = await fetch(`${apiBase}/documents/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        setDocuments(prev =>
          prev.map(doc => (doc.id === docId ? { ...doc, name } : doc))
        );
        setEditingName(null);
      }
    } catch (err) {
      console.error('Failed to update name:', err);
    }
  };

  const addLabel = async (docId: string, label: string) => {
    try {
      const doc = documents.find(d => d.id === docId);
      if (!doc) return;

      const updatedLabels = [...new Set([...doc.labels, label])];
      const res = await fetch(`${apiBase}/documents/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labels: updatedLabels }),
      });

      if (res.ok) {
        setDocuments(prev =>
          prev.map(d => (d.id === docId ? { ...d, labels: updatedLabels } : d))
        );
      }
    } catch (err) {
      console.error('Failed to add label:', err);
    }
  };

  const removeLabel = async (docId: string, label: string) => {
    try {
      const doc = documents.find(d => d.id === docId);
      if (!doc) return;

      const updatedLabels = doc.labels.filter(l => l !== label);
      const res = await fetch(`${apiBase}/documents/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labels: updatedLabels }),
      });

      if (res.ok) {
        setDocuments(prev =>
          prev.map(d => (d.id === docId ? { ...d, labels: updatedLabels } : d))
        );
      }
    } catch (err) {
      console.error('Failed to remove label:', err);
    }
  };

  const deleteDocument = async (docId: string) => {
    if (!confirm('Delete this document? This cannot be undone.')) return;

    try {
      const res = await fetch(`${apiBase}/documents/${docId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDocuments(prev => prev.filter(d => d.id !== docId));
        if (selectedDoc?.id === docId) {
          setSelectedDoc(null);
          setViewMode('list');
        }
      }
    } catch (err) {
      console.error('Failed to delete:', err);
    }
  };

  const getStatusIcon = (status: DocumentStatus) => {
    switch (status) {
      case 'completed':
        return <CheckCircle size={16} className="status-icon status-completed" />;
      case 'processing':
        return <Loader size={16} className="status-icon status-processing" />;
      case 'needs_review':
        return <AlertCircle size={16} className="status-icon status-review" />;
      case 'error':
        return <AlertCircle size={16} className="status-icon status-error" />;
      default:
        return <Clock size={16} className="status-icon status-uploaded" />;
    }
  };

  const getStatusLabel = (status: DocumentStatus) => {
    return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (viewMode === 'viewer' && selectedDoc) {
    return (
      <DocumentViewer
        document={selectedDoc}
        onClose={() => {
          setViewMode('list');
          setSelectedDoc(null);
        }}
        onUpdateName={(name) => updateDocumentName(selectedDoc.id, name)}
        onAddLabel={(label) => addLabel(selectedDoc.id, label)}
        onRemoveLabel={(label) => removeLabel(selectedDoc.id, label)}
        apiBase={apiBase}
      />
    );
  }

  return (
    <div className="document-manager">
      <div className="document-header">
        <div>
          <h1>Document Library</h1>
          <p className="muted">
            Upload bank statements for automatic extraction and analysis
          </p>
        </div>
      </div>

      <div
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
      >
        <Upload size={32} />
        <p>
          <strong>Drop PDF files here</strong> or{' '}
          <label className="upload-link">
            browse
            <input
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                files.forEach(uploadFile);
              }}
              style={{ display: 'none' }}
            />
          </label>
        </p>
        {uploading && <p className="muted">Uploading...</p>}
      </div>

      {loading ? (
        <div className="loading-state">
          <Loader className="spin" size={32} />
          <p>Loading documents...</p>
        </div>
      ) : documents.length === 0 ? (
        <div className="empty-state">
          <FileText size={48} />
          <h3>No documents yet</h3>
          <p className="muted">Upload your first bank statement to get started</p>
        </div>
      ) : (
        <div className="document-grid">
          {documents.map((doc) => (
            <div key={doc.id} className="document-card">
              <div className="document-card-header">
                <div className="document-icon">
                  <FileText size={24} />
                </div>
                <div className="document-status">
                  {getStatusIcon(doc.status)}
                  <span className="status-text">{getStatusLabel(doc.status)}</span>
                </div>
              </div>

              <div className="document-card-body">
                {editingName === doc.id ? (
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onBlur={() => {
                      if (newName.trim()) {
                        updateDocumentName(doc.id, newName.trim());
                      } else {
                        setEditingName(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newName.trim()) {
                        updateDocumentName(doc.id, newName.trim());
                      }
                      if (e.key === 'Escape') {
                        setEditingName(null);
                      }
                    }}
                    autoFocus
                    className="document-name-input"
                  />
                ) : (
                  <h3 className="document-name">
                    {doc.name}
                    <button
                      className="icon-btn"
                      onClick={() => {
                        setEditingName(doc.id);
                        setNewName(doc.name);
                      }}
                      title="Rename"
                    >
                      <Edit2 size={14} />
                    </button>
                  </h3>
                )}

                <div className="document-meta">
                  <span>{formatDate(doc.uploaded_at)}</span>
                  <span>{formatFileSize(doc.file_size)}</span>
                </div>

                {doc.page_count && (
                  <div className="document-stats">
                    <span>{doc.page_count} pages</span>
                    {doc.transaction_count && (
                      <span>{doc.transaction_count} transactions</span>
                    )}
                    {doc.extraction_tier !== undefined && (
                      <span>Tier {doc.extraction_tier}</span>
                    )}
                  </div>
                )}

                {doc.labels.length > 0 && (
                  <div className="document-labels">
                    {doc.labels.map((label) => (
                      <span key={label} className="label">
                        {label}
                        <button
                          className="label-remove"
                          onClick={() => removeLabel(doc.id, label)}
                          title="Remove label"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {doc.error_message && (
                  <div className="document-error">
                    <AlertCircle size={14} />
                    <span>{doc.error_message}</span>
                  </div>
                )}
              </div>

              <div className="document-card-actions">
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    setSelectedDoc(doc);
                    setViewMode('viewer');
                  }}
                  title="View document"
                >
                  <Eye size={16} />
                  View
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    const label = prompt('Enter label:');
                    if (label?.trim()) {
                      addLabel(doc.id, label.trim());
                    }
                  }}
                  title="Add label"
                >
                  <Tag size={16} />
                  Label
                </button>
                <button
                  className="btn btn-ghost btn-danger"
                  onClick={() => deleteDocument(doc.id)}
                  title="Delete document"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <style jsx>{`
        .document-manager {
          max-width: 1400px;
          margin: 0 auto;
          padding: 2rem;
        }

        .document-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 2rem;
        }

        .document-header h1 {
          margin: 0 0 0.5rem 0;
          font-size: 2rem;
        }

        .upload-zone {
          border: 2px dashed var(--fog, #ddd);
          border-radius: 8px;
          padding: 3rem;
          text-align: center;
          margin-bottom: 2rem;
          transition: all 0.2s;
          cursor: pointer;
        }

        .upload-zone:hover,
        .upload-zone.drag-over {
          border-color: var(--primary, #0066cc);
          background: rgba(0, 102, 204, 0.05);
        }

        .upload-link {
          color: var(--primary, #0066cc);
          text-decoration: underline;
          cursor: pointer;
        }

        .loading-state,
        .empty-state {
          text-align: center;
          padding: 4rem 2rem;
          color: var(--dim, #666);
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .document-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 1.5rem;
        }

        .document-card {
          background: var(--bg-panel, #fff);
          border: 1px solid var(--fog, #ddd);
          border-radius: 8px;
          overflow: hidden;
          transition: box-shadow 0.2s;
        }

        .document-card:hover {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .document-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1rem;
          background: var(--bg-subtle, #f9f9f9);
          border-bottom: 1px solid var(--fog, #ddd);
        }

        .document-icon {
          color: var(--primary, #0066cc);
        }

        .document-status {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.85rem;
        }

        .status-icon {
          flex-shrink: 0;
        }

        .status-completed {
          color: #28a745;
        }

        .status-processing {
          color: #ffc107;
          animation: spin 2s linear infinite;
        }

        .status-review {
          color: #ff9800;
        }

        .status-error {
          color: #dc3545;
        }

        .status-uploaded {
          color: #6c757d;
        }

        .document-card-body {
          padding: 1rem;
        }

        .document-name {
          margin: 0 0 0.5rem 0;
          font-size: 1.1rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .document-name-input {
          width: 100%;
          padding: 0.5rem;
          border: 1px solid var(--primary, #0066cc);
          border-radius: 4px;
          font-size: 1rem;
        }

        .icon-btn {
          background: none;
          border: none;
          padding: 0.25rem;
          cursor: pointer;
          opacity: 0.6;
          transition: opacity 0.2s;
        }

        .icon-btn:hover {
          opacity: 1;
        }

        .document-meta {
          display: flex;
          gap: 1rem;
          font-size: 0.85rem;
          color: var(--dim, #666);
          margin-bottom: 0.75rem;
        }

        .document-stats {
          display: flex;
          gap: 1rem;
          font-size: 0.85rem;
          font-weight: 600;
          margin-bottom: 0.75rem;
        }

        .document-labels {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-top: 0.75rem;
        }

        .label {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.25rem 0.5rem;
          background: var(--bg-subtle, #f0f0f0);
          border-radius: 4px;
          font-size: 0.8rem;
        }

        .label-remove {
          background: none;
          border: none;
          padding: 0;
          margin-left: 0.25rem;
          cursor: pointer;
          opacity: 0.6;
          font-size: 1.2rem;
          line-height: 1;
        }

        .label-remove:hover {
          opacity: 1;
        }

        .document-error {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem;
          background: #fee;
          border-radius: 4px;
          font-size: 0.85rem;
          color: #c00;
          margin-top: 0.75rem;
        }

        .document-card-actions {
          display: flex;
          gap: 0.5rem;
          padding: 1rem;
          border-top: 1px solid var(--fog, #ddd);
        }

        .btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          border-radius: 4px;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-ghost {
          background: none;
          border: 1px solid var(--fog, #ddd);
          color: var(--text, #333);
        }

        .btn-ghost:hover {
          background: var(--bg-subtle, #f9f9f9);
        }

        .btn-danger:hover {
          background: #fee;
          border-color: #fcc;
          color: #c00;
        }
      `}</style>
    </div>
  );
}

function DocumentViewer({
  document,
  onClose,
  onUpdateName,
  onAddLabel,
  onRemoveLabel,
  apiBase,
}: {
  document: Document;
  onClose: () => void;
  onUpdateName: (name: string) => void;
  onAddLabel: (label: string) => void;
  onRemoveLabel: (label: string) => void;
  apiBase: string;
}) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(document.name);

  useEffect(() => {
    fetchTransactions();
  }, [document.id]);

  const fetchTransactions = async () => {
    try {
      const res = await fetch(`${apiBase}/transactions?doc_id=${document.id}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
      }
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    window.open(`${apiBase}/documents/${document.id}/download`, '_blank');
  };

  return (
    <div className="document-viewer">
      <div className="viewer-header">
        <div className="viewer-title">
          {editingName ? (
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={() => {
                if (nameInput.trim() !== document.name) {
                  onUpdateName(nameInput.trim());
                }
                setEditingName(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (nameInput.trim() !== document.name) {
                    onUpdateName(nameInput.trim());
                  }
                  setEditingName(false);
                }
                if (e.key === 'Escape') {
                  setNameInput(document.name);
                  setEditingName(false);
                }
              }}
              autoFocus
              className="name-input"
            />
          ) : (
            <h2>
              {document.name}
              <button
                className="icon-btn"
                onClick={() => setEditingName(true)}
                title="Rename"
              >
                <Edit2 size={16} />
              </button>
            </h2>
          )}
        </div>
        <div className="viewer-actions">
          <button className="btn btn-ghost" onClick={downloadPDF}>
            <Download size={16} />
            Download PDF
          </button>
          <button className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <div className="viewer-meta">
        <div className="meta-section">
          <strong>Status:</strong> {document.status}
        </div>
        {document.page_count && (
          <div className="meta-section">
            <strong>Pages:</strong> {document.page_count}
          </div>
        )}
        {document.transaction_count !== undefined && (
          <div className="meta-section">
            <strong>Transactions:</strong> {document.transaction_count}
          </div>
        )}
        {document.extraction_tier !== undefined && (
          <div className="meta-section">
            <strong>Extraction Tier:</strong> {document.extraction_tier}
          </div>
        )}
      </div>

      <div className="viewer-labels">
        <strong>Labels:</strong>
        {document.labels.map((label) => (
          <span key={label} className="label">
            {label}
            <button
              className="label-remove"
              onClick={() => onRemoveLabel(label)}
            >
              ×
            </button>
          </span>
        ))}
        <button
          className="btn btn-sm"
          onClick={() => {
            const label = prompt('Enter label:');
            if (label?.trim()) onAddLabel(label.trim());
          }}
        >
          + Add Label
        </button>
      </div>

      <div className="viewer-body">
        <h3>Extracted Transactions</h3>
        {loading ? (
          <div className="loading">
            <Loader className="spin" size={24} />
            <p>Loading transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <p className="muted">No transactions extracted yet</p>
        ) : (
          <table className="transactions-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Page</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn, i) => (
                <tr key={i}>
                  <td>{txn.date}</td>
                  <td>{txn.description}</td>
                  <td>{txn.category || '—'}</td>
                  <td className={txn.amount_cents < 0 ? 'negative' : 'positive'}>
                    {money(txn.amount_cents / 100, { signed: true })}
                  </td>
                  <td>{txn.page_num}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <style jsx>{`
        .document-viewer {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
        }

        .viewer-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
          padding-bottom: 1rem;
          border-bottom: 2px solid var(--fog, #ddd);
        }

        .viewer-title h2 {
          margin: 0;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .name-input {
          font-size: 1.5rem;
          font-weight: 600;
          padding: 0.5rem;
          border: 1px solid var(--primary, #0066cc);
          border-radius: 4px;
        }

        .viewer-actions {
          display: flex;
          gap: 0.5rem;
        }

        .viewer-meta {
          display: flex;
          gap: 2rem;
          margin-bottom: 1.5rem;
          padding: 1rem;
          background: var(--bg-subtle, #f9f9f9);
          border-radius: 8px;
        }

        .meta-section {
          display: flex;
          gap: 0.5rem;
        }

        .viewer-labels {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 2rem;
          flex-wrap: wrap;
        }

        .label {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.35rem 0.75rem;
          background: var(--bg-subtle, #f0f0f0);
          border-radius: 4px;
          font-size: 0.9rem;
        }

        .label-remove {
          background: none;
          border: none;
          padding: 0;
          margin-left: 0.25rem;
          cursor: pointer;
          opacity: 0.6;
          font-size: 1.2rem;
          line-height: 1;
        }

        .label-remove:hover {
          opacity: 1;
        }

        .btn-sm {
          padding: 0.35rem 0.75rem;
          font-size: 0.85rem;
          background: var(--primary, #0066cc);
          color: #fff;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }

        .viewer-body {
          background: var(--bg-panel, #fff);
          border: 1px solid var(--fog, #ddd);
          border-radius: 8px;
          padding: 1.5rem;
        }

        .viewer-body h3 {
          margin: 0 0 1rem 0;
        }

        .loading {
          text-align: center;
          padding: 2rem;
          color: var(--dim, #666);
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .transactions-table {
          width: 100%;
          border-collapse: collapse;
        }

        .transactions-table th {
          text-align: left;
          padding: 0.75rem;
          background: var(--bg-subtle, #f9f9f9);
          border-bottom: 2px solid var(--fog, #ddd);
          font-weight: 600;
        }

        .transactions-table td {
          padding: 0.75rem;
          border-bottom: 1px solid var(--fog, #ddd);
        }

        .transactions-table tr:hover {
          background: var(--bg-subtle, #f9f9f9);
        }

        .negative {
          color: #dc3545;
        }

        .positive {
          color: #28a745;
        }

        .icon-btn {
          background: none;
          border: none;
          padding: 0.25rem;
          cursor: pointer;
          opacity: 0.6;
          transition: opacity 0.2s;
        }

        .icon-btn:hover {
          opacity: 1;
        }

        .btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 1rem;
          border-radius: 4px;
          font-size: 0.9rem;
          cursor: pointer;
          transition: all 0.2s;
          background: none;
          border: 1px solid var(--fog, #ddd);
        }

        .btn-ghost:hover {
          background: var(--bg-subtle, #f9f9f9);
        }
      `}</style>
    </div>
  );
}
