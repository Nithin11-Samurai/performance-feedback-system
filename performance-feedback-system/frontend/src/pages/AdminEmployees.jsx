import { useEffect, useState } from 'react';
import { Search, Plus, ShieldCheck, ShieldOff, Sparkles, Award, AlertCircle } from 'lucide-react';
import { usePageTitle } from '../context/PageTitleContext';
import { useToast } from '../context/ToastContext';
import { ROLES, roleLabel } from '../utils/roles';
import * as userService from '../services/userService';
import * as authService from '../services/authService';
import * as skillService from '../services/skillService';
import * as certificationService from '../services/certificationService';
import * as reviewService from '../services/reviewService';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Badge from '../components/Badge';
import FeedbackList from '../components/FeedbackList';
import AiSummaryPanel from '../components/AiSummaryPanel';
import ExportButtons from '../components/ExportButtons';

const emptyNewUser = {
  employeeCode: '',
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: ROLES.EMPLOYEE,
  jobTitle: '',
  department: '',
};

function EmployeeDetail({ employee, onUpdated }) {
  const { showToast } = useToast();
  const [skills, setSkills] = useState([]);
  const [certs, setCerts] = useState([]);
  const [managers, setManagers] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [cycleId, setCycleId] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [editForm, setEditForm] = useState({
    jobTitle: employee.job_title || '',
    department: employee.department || '',
    role: employee.role,
    managerId: employee.manager_id || '',
  });
  const [confirmToggle, setConfirmToggle] = useState(false);

  useEffect(() => {
    setEditForm({
      jobTitle: employee.job_title || '',
      department: employee.department || '',
      role: employee.role,
      managerId: employee.manager_id || '',
    });
    Promise.all([
      skillService.listSkills(employee.id),
      certificationService.listCertifications(employee.id),
      userService.listUsers({ role: ROLES.MANAGER, limit: 100 }),
      reviewService.listCycles(),
    ]).then(([s, c, mgrs, cyc]) => {
      setSkills(s);
      setCerts(c);
      setManagers(mgrs);
      setCycles(cyc);
      const active = cyc.find((x) => x.status === 'active');
      setCycleId((active || cyc[0])?.id || null);
    });
  }, [employee]);

  useEffect(() => {
    if (cycleId) {
      reviewService.listFeedbackForSubject(employee.id, cycleId).then(setFeedback).catch(() => setFeedback([]));
    }
  }, [cycleId, employee.id]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    try {
      const updated = await userService.updateUser(employee.id, {
        jobTitle: editForm.jobTitle,
        department: editForm.department,
        role: editForm.role,
        managerId: editForm.managerId || null,
      });
      showToast('Employee profile updated');
      onUpdated(updated);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    }
  }

  async function handleToggleActive() {
    try {
      const updated = employee.is_active
        ? await userService.deactivateUser(employee.id)
        : await userService.reactivateUser(employee.id);
      showToast(employee.is_active ? 'Employee deactivated' : 'Employee reactivated');
      onUpdated(updated);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update status.', 'error');
    }
  }

  return (
    <div className="space-y-4">
      <div className="card card-reviews flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">
            {employee.first_name} {employee.last_name}
          </h3>
          <p className="text-sm text-ink-light/60 dark:text-ink-dark/60">
            {employee.email} · {employee.employee_code}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <Badge tone={employee.is_active ? 'success' : 'danger'}>{employee.is_active ? 'Active' : 'Deactivated'}</Badge>
            <Badge tone="primary">{roleLabel(employee.role)}</Badge>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ExportButtons userId={employee.id} employeeName={`${employee.first_name}_${employee.last_name}`} />
          <button
            onClick={() => setConfirmToggle(true)}
            className={employee.is_active ? 'btn-danger text-xs' : 'btn-secondary text-xs'}
          >
            {employee.is_active ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
            {employee.is_active ? 'Deactivate' : 'Reactivate'}
          </button>
        </div>
      </div>

      <div className="card card-reviews">
        <h4 className="mb-3 font-display text-sm font-semibold">Edit profile</h4>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Job title</label>
            <input
              className="input"
              value={editForm.jobTitle}
              onChange={(e) => setEditForm((f) => ({ ...f, jobTitle: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Department</label>
            <input
              className="input"
              value={editForm.department}
              onChange={(e) => setEditForm((f) => ({ ...f, department: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={editForm.role} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}>
              {Object.values(ROLES).map((r) => (
                <option key={r} value={r}>
                  {roleLabel(r)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Manager</label>
            <select
              className="input"
              value={editForm.managerId}
              onChange={(e) => setEditForm((f) => ({ ...f, managerId: e.target.value }))}
            >
              <option value="">None</option>
              {managers
                .filter((m) => m.id !== employee.id)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.first_name} {m.last_name}
                  </option>
                ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary">
              Save changes
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card card-skills">
          <h4 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold">
            <Sparkles size={15} /> Skills
          </h4>
          {skills.length ? (
            <ul className="space-y-2">
              {skills.map((s) => (
                <li key={s.id} className="flex items-center justify-between text-sm">
                  <span>{s.skill_name}</span>
                  <Badge tone="primary">{s.proficiency}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-light/50 dark:text-ink-dark/50">No skills recorded.</p>
          )}
        </div>
        <div className="card card-certs">
          <h4 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold">
            <Award size={15} /> Certifications
          </h4>
          {certs.length ? (
            <ul className="space-y-2">
              {certs.map((c) => (
                <li key={c.id} className="text-sm">
                  {c.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-light/50 dark:text-ink-dark/50">No certifications recorded.</p>
          )}
        </div>
      </div>

      <div className="card card-reviews">
        <div className="mb-3 flex items-center justify-between">
          <h4 className="font-display text-sm font-semibold">Feedback</h4>
          <select className="input w-48" value={cycleId || ''} onChange={(e) => setCycleId(e.target.value)}>
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <FeedbackList feedback={feedback} />
      </div>

      {cycleId && <AiSummaryPanel subjectId={employee.id} cycleId={cycleId} canGenerate />}

      <ConfirmDialog
        open={confirmToggle}
        onClose={() => setConfirmToggle(false)}
        onConfirm={handleToggleActive}
        title={employee.is_active ? 'Deactivate employee' : 'Reactivate employee'}
        message={
          employee.is_active
            ? `Deactivate ${employee.first_name} ${employee.last_name}? They will no longer be able to log in.`
            : `Reactivate ${employee.first_name} ${employee.last_name}?`
        }
        confirmLabel={employee.is_active ? 'Deactivate' : 'Reactivate'}
        danger={employee.is_active}
      />
    </div>
  );
}

export default function AdminEmployees() {
  usePageTitle('Employees');
  const { showToast } = useToast();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState(emptyNewUser);
  const [creating, setCreating] = useState(false);

  async function load(params = {}) {
    setLoading(true);
    setError('');
    try {
      const data = await userService.listUsers({ limit: 200, ...params });
      setEmployees(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load employees.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const handle = setTimeout(() => load(search ? { search } : {}), 350);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  async function handleCreate(e) {
    e.preventDefault();
    setCreating(true);
    try {
      await authService.registerUser(newUser);
      showToast('Employee account created');
      setCreateOpen(false);
      setNewUser(emptyNewUser);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create employee.', 'error');
    } finally {
      setCreating(false);
    }
  }

  function handleUpdated(updated) {
    setSelected(updated);
    setEmployees((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
      <div className="card card-reviews h-fit">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold">Directory</h3>
          <button className="btn-primary text-xs" onClick={() => setCreateOpen(true)}>
            <Plus size={14} /> New
          </button>
        </div>
        <div className="relative mb-3">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-light/40" />
          <input
            className="input pl-9"
            placeholder="Search employees…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && (
          <div className="mb-2 flex items-center gap-2 rounded-md bg-danger/10 px-3 py-2 text-xs text-danger">
            <AlertCircle size={14} /> {error}
          </div>
        )}

        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary-300 border-t-primary-700" />
          </div>
        ) : (
          <ul className="max-h-[70vh] space-y-1 overflow-y-auto">
            {employees.map((emp) => (
              <li key={emp.id}>
                <button
                  onClick={() => setSelected(emp)}
                  className={`w-full rounded-md px-3 py-2 text-left text-sm ${
                    selected?.id === emp.id ? 'bg-primary-700 text-white' : 'hover:bg-primary-50 dark:hover:bg-primary-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium">
                      {emp.first_name} {emp.last_name}
                    </p>
                    {!emp.is_active && <span className="text-xs text-danger">Inactive</span>}
                  </div>
                  <p className={`text-xs ${selected?.id === emp.id ? 'text-primary-100' : 'text-ink-light/50 dark:text-ink-dark/50'}`}>
                    {emp.job_title || roleLabel(emp.role)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected ? (
        <EmployeeDetail employee={selected} onUpdated={handleUpdated} />
      ) : (
        <div className="card card-reviews flex items-center justify-center py-16 text-sm text-ink-light/50 dark:text-ink-dark/50">
          Select an employee to view their full profile.
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add new employee">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Employee code</label>
            <input
              required
              className="input"
              value={newUser.employeeCode}
              onChange={(e) => setNewUser((f) => ({ ...f, employeeCode: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" value={newUser.role} onChange={(e) => setNewUser((f) => ({ ...f, role: e.target.value }))}>
              {Object.values(ROLES).map((r) => (
                <option key={r} value={r}>
                  {roleLabel(r)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">First name</label>
            <input
              required
              className="input"
              value={newUser.firstName}
              onChange={(e) => setNewUser((f) => ({ ...f, firstName: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Last name</label>
            <input
              required
              className="input"
              value={newUser.lastName}
              onChange={(e) => setNewUser((f) => ({ ...f, lastName: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Email</label>
            <input
              type="email"
              required
              className="input"
              value={newUser.email}
              onChange={(e) => setNewUser((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Temporary password</label>
            <input
              type="password"
              required
              minLength={8}
              className="input"
              value={newUser.password}
              onChange={(e) => setNewUser((f) => ({ ...f, password: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Job title</label>
            <input
              className="input"
              value={newUser.jobTitle}
              onChange={(e) => setNewUser((f) => ({ ...f, jobTitle: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Department</label>
            <input
              className="input"
              value={newUser.department}
              onChange={(e) => setNewUser((f) => ({ ...f, department: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button type="button" className="btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? 'Creating…' : 'Create employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
