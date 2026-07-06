import { useState } from 'react';
import { Plus, Trash2, Download, Lock, Upload, AlertCircle } from 'lucide-react';
import { usePageTitle } from '../context/PageTitleContext';
import { useToast } from '../context/ToastContext';
import * as noteService from '../services/noteService';
import EmployeePicker from '../components/EmployeePicker';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const emptyForm = { meetingDate: '', title: '', noteText: '' };

export default function Notes() {
  usePageTitle('1:1 Meeting Notes');
  const { showToast } = useToast();

  const [employee, setEmployee] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  async function loadNotes(emp) {
    setLoading(true);
    setError('');
    try {
      const data = await noteService.listNotes(emp.id);
      setNotes(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notes.');
    } finally {
      setLoading(false);
    }
  }

  function handleSelectEmployee(emp) {
    setEmployee(emp);
    loadNotes(emp);
  }

  function openAddModal() {
    setForm({ ...emptyForm, meetingDate: new Date().toISOString().slice(0, 10) });
    setFile(null);
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.meetingDate) return;
    setSaving(true);
    try {
      await noteService.createNote(employee.id, form, file);
      showToast('1:1 note added');
      setModalOpen(false);
      loadNotes(employee);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save note.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(note) {
    try {
      await noteService.deleteNote(note.id);
      showToast('Note removed');
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove note.', 'error');
    }
  }

  async function handleDownload(note) {
    try {
      await noteService.downloadNoteFile(note.id, note.file_original_name);
    } catch {
      showToast('Failed to download attachment.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="card card-notes flex items-start gap-3">
        <Lock size={18} className="mt-0.5 flex-shrink-0 text-slate-500" />
        <div>
          <p className="text-sm font-medium">Internal — HR/Admin only</p>
          <p className="text-sm text-ink-light/60 dark:text-ink-dark/60">
            These notes are never visible to the employee or their manager, by design.
          </p>
        </div>
      </div>

      <div className="max-w-md">
        <label className="label">Select an employee</label>
        <EmployeePicker onSelect={handleSelectEmployee} />
      </div>

      {employee && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">
              {employee.first_name} {employee.last_name}
            </h3>
            <button className="btn-primary" onClick={openAddModal}>
              <Plus size={16} /> Add note
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-300 border-t-primary-700" />
            </div>
          ) : notes.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-light/50 dark:text-ink-dark/50">
              No 1:1 notes logged for this employee yet.
            </p>
          ) : (
            <div className="space-y-3">
              {notes.map((note) => (
                <div key={note.id} className="card card-notes">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">
                        {new Date(note.meeting_date).toLocaleDateString()} {note.title && `— ${note.title}`}
                      </p>
                      <p className="text-xs text-ink-light/50 dark:text-ink-dark/50">
                        Logged by {note.uploaded_by_first_name} {note.uploaded_by_last_name}
                      </p>
                    </div>
                    <button
                      onClick={() => setConfirmDelete(note)}
                      className="rounded-md p-1.5 text-ink-light/40 hover:bg-danger/10 hover:text-danger dark:text-ink-dark/40"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {note.note_text && <p className="mt-2 whitespace-pre-wrap text-sm">{note.note_text}</p>}
                  {note.file_original_name && (
                    <button
                      onClick={() => handleDownload(note)}
                      className="mt-3 flex items-center gap-1.5 text-sm text-primary-600 hover:underline dark:text-primary-300"
                    >
                      <Download size={14} /> {note.file_original_name}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add 1:1 meeting note">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Meeting date</label>
            <input
              type="date"
              required
              className="input"
              value={form.meetingDate}
              onChange={(e) => setForm((f) => ({ ...f, meetingDate: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Title (optional)</label>
            <input
              className="input"
              placeholder="e.g. Q3 Check-in"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea
              className="input"
              rows={5}
              value={form.noteText}
              onChange={(e) => setForm((f) => ({ ...f, noteText: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Attachment (optional)</label>
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-primary-300 px-3 py-3 text-sm text-ink-light/60 hover:bg-primary-50 dark:border-primary-800 dark:text-ink-dark/60 dark:hover:bg-primary-900/30">
              <Upload size={16} />
              {file ? file.name : 'Attach a file'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Save note'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && handleDelete(confirmDelete)}
        title="Remove note"
        message="Remove this 1:1 note? This cannot be undone."
        confirmLabel="Remove"
      />
    </div>
  );
}
