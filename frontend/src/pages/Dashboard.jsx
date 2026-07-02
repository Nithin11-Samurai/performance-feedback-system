import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { Users, Award, Sparkles, ClipboardList, AlertCircle } from 'lucide-react';
import { usePageTitle } from '../context/PageTitleContext';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/roles';
import * as reviewService from '../services/reviewService';
import * as userService from '../services/userService';
import * as skillService from '../services/skillService';
import * as certificationService from '../services/certificationService';
import RadialProgress from '../components/RadialProgress';
import StatCard from '../components/StatCard';

const PIE_COLORS = ['#145c54', '#d98e04', '#72c9b5', '#f4d488'];

function SectionCard({ title, children, variant = 'primary' }) {
  const variantClass = { primary: 'card-reviews', skills: 'card-skills', certs: 'card-certs', notes: 'card-notes' }[variant];
  return (
    <div className={`card ${variantClass}`}>
      <h3 className="mb-4 font-display text-base font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function EmptyState({ text }) {
  return <p className="py-8 text-center text-sm text-ink-light/50 dark:text-ink-dark/50">{text}</p>;
}

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCycle, setActiveCycle] = useState(null);
  const [completion, setCompletion] = useState([]);
  const [teamCount, setTeamCount] = useState(0);
  const [skillsCount, setSkillsCount] = useState(0);
  const [certsCount, setCertsCount] = useState(0);
  const [orgUserCount, setOrgUserCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const cycles = await reviewService.listCycles('active');
        const cycle = cycles[0] || null;
        if (cancelled) return;
        setActiveCycle(cycle);

        if (user.role === ROLES.ADMIN) {
          const [allUsers, summary] = await Promise.all([
            userService.listUsers({ limit: 200 }),
            cycle ? reviewService.getCompletionSummary(cycle.id) : Promise.resolve([]),
          ]);
          if (cancelled) return;
          setOrgUserCount(allUsers.length);
          setCompletion(summary);
        } else if (user.role === ROLES.MANAGER) {
          const reports = await userService.getMyDirectReports();
          if (cancelled) return;
          setTeamCount(reports.length);
        } else {
          const [skills, certs] = await Promise.all([
            skillService.listSkills(user.id),
            certificationService.listCertifications(user.id),
          ]);
          if (cancelled) return;
          setSkillsCount(skills.length);
          setCertsCount(certs.length);
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load dashboard data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-300 border-t-primary-700" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger">
        <AlertCircle size={16} /> {error}
      </div>
    );
  }

  // --- Build chart data from completion summary (admin view) ---
  const byType = { self: { submitted: 0, pending: 0 }, manager: { submitted: 0, pending: 0 }, peer: { submitted: 0, pending: 0 } };
  completion.forEach((row) => {
    if (byType[row.type]) byType[row.type][row.status] = row.count;
  });
  const barData = Object.entries(byType).map(([type, counts]) => ({
    type: type[0].toUpperCase() + type.slice(1),
    Submitted: counts.submitted,
    Pending: counts.pending,
  }));
  const totalSubmitted = Object.values(byType).reduce((sum, c) => sum + c.submitted, 0);
  const totalPending = Object.values(byType).reduce((sum, c) => sum + c.pending, 0);
  const totalFeedback = totalSubmitted + totalPending;
  const overallCompletionPct = totalFeedback ? Math.round((totalSubmitted / totalFeedback) * 100) : 0;
  const pieData = [
    { name: 'Submitted', value: totalSubmitted },
    { name: 'Pending', value: totalPending },
  ];

  return (
    <div className="space-y-6">
      <p className="text-ink-light/70 dark:text-ink-dark/70">
        Welcome back, {user.first_name}.{' '}
        {activeCycle ? (
          <>
            The <strong>{activeCycle.name}</strong> review cycle is currently active.
          </>
        ) : (
          'There is no active review cycle right now.'
        )}
      </p>

      {/* --- Admin view --- */}
      {user.role === ROLES.ADMIN && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard icon={Users} label="Total employees" value={orgUserCount} variant="primary" />
            <StatCard
              icon={ClipboardList}
              label="Active review cycle"
              value={activeCycle ? activeCycle.name : 'None'}
              variant="reviews"
            />
            <StatCard icon={Award} label="Feedback submitted" value={`${totalSubmitted}/${totalFeedback || 0}`} variant="certs" />
          </div>

          {activeCycle ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <SectionCard title="Overall completion">
                <div className="flex justify-center py-2">
                  <RadialProgress percent={overallCompletionPct} label="Completed" sublabel={`${totalSubmitted} of ${totalFeedback}`} />
                </div>
              </SectionCard>

              <SectionCard title="Completion by review type" variant="primary">
                {barData.every((d) => d.Submitted + d.Pending === 0) ? (
                  <EmptyState text="No feedback recorded yet for this cycle." />
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="type" fontSize={12} />
                      <YAxis allowDecimals={false} fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="Submitted" stackId="a" fill="#145c54" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Pending" stackId="a" fill="#f4d488" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </SectionCard>

              <SectionCard title="Submitted vs. pending" variant="certs">
                {totalFeedback === 0 ? (
                  <EmptyState text="Nothing to show yet." />
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                        {pieData.map((entry, index) => (
                          <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </SectionCard>
            </div>
          ) : (
            <SectionCard title="Review cycles">
              <EmptyState text="No active review cycle. Create one from Review Cycles to start collecting feedback." />
            </SectionCard>
          )}
        </>
      )}

      {/* --- Manager view --- */}
      {user.role === ROLES.MANAGER && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard icon={Users} label="Direct reports" value={teamCount} variant="primary" />
          <StatCard
            icon={ClipboardList}
            label="Active review cycle"
            value={activeCycle ? activeCycle.name : 'None'}
            sublabel={activeCycle ? `Ends ${new Date(activeCycle.end_date).toLocaleDateString()}` : undefined}
            variant="reviews"
          />
        </div>
      )}

      {/* --- Employee view --- */}
      {user.role === ROLES.EMPLOYEE && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard icon={Sparkles} label="Skills on file" value={skillsCount} variant="skills" />
          <StatCard icon={Award} label="Certifications" value={certsCount} variant="certs" />
          <StatCard
            icon={ClipboardList}
            label="Active review cycle"
            value={activeCycle ? activeCycle.name : 'None'}
            variant="reviews"
          />
        </div>
      )}
    </div>
  );
}
