import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Bar,
  BarChart,
  Area,
  AreaChart,
  Cell,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DecisionModal from '../components/DecisionModal';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import {
  BriefcaseIcon,
  CheckIcon,
  CloseIcon,
  DocumentIcon,
  GridIcon,
  InboxIcon,
  ToolIcon,
  TrendIcon,
  UsersIcon,
} from '../components/icons';
import { EmptyState, ErrorState, LoadingBlock, Spinner } from '../components/ui';
import { AdminService, apiErrorMessage } from '../lib/api';
import type { AdminStats, EmployerRequest } from '../types';
import { formatDate, formatNumber, initials, monthLabel } from '../utils/format';

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  accepted: '#0f766e',
  rejected: '#f43f5e',
  completed: '#155e75',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente',
  accepted: 'Acceptés',
  rejected: 'Rejetés',
  completed: 'Terminés',
};

const PROFILE_SEGMENTS = [
  { key: 'users', label: 'Utilisateurs', color: '#102a43' },
  { key: 'clients', label: 'Clients', color: '#0f766e' },
  { key: 'artisans', label: 'Artisans', color: '#14b8a6' },
  { key: 'enterprises', label: 'Entreprises', color: '#f59e0b' },
  { key: 'subcontractors', label: 'Sous-traitance', color: '#ec4899' },
] as const;

interface DecisionTarget {
  request: EmployerRequest;
  tone: 'approve' | 'reject';
}

type Flash = { tone: 'ok' | 'error'; message: string } | null;

export default function Dashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pendingRequests, setPendingRequests] = useState<EmployerRequest[]>([]);
  const [signupChartWidth, setSignupChartWidth] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refreshInProgress = useRef(false);
  const hasLoaded = useRef(false);
  const [decision, setDecision] = useState<DecisionTarget | null>(null);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [flash, setFlash] = useState<Flash>(null);

  const load = useCallback(async () => {
    if (refreshInProgress.current) return;
    refreshInProgress.current = true;
    if (hasLoaded.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [statsRes, requestsRes] = await Promise.all([
        AdminService.getStats(),
        AdminService.getEmployerRequests({ status: 'pending', pageSize: 5 }),
      ]);
      setStats(statsRes.data);
      setPendingRequests(requestsRes.data.data);
      hasLoaded.current = true;
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err, 'Impossible de charger les statistiques.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
      refreshInProgress.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 30_000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') void load();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [load]);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 6000);
    return () => clearTimeout(timer);
  }, [flash]);

  const confirmDecision = async (notes: string) => {
    if (!decision) return;
    setDecisionLoading(true);
    setDecisionError(null);
    try {
      const approved = decision.tone === 'approve';
      await AdminService.updateEmployerRequest(decision.request.id, {
        status: approved ? 'approved' : 'rejected',
        ...(notes ? { admin_notes: notes } : {}),
      });
      setFlash({
        tone: 'ok',
        message: approved
          ? `Demande de « ${decision.request.company_name} » approuvée — profil employeur activé.`
          : `Demande de « ${decision.request.company_name} » rejetée.`,
      });
      setDecisionError(null);
      setDecision(null);
      await load();
    } catch (err) {
      setDecisionError(apiErrorMessage(err, 'Mise à jour impossible.'));
    } finally {
      setDecisionLoading(false);
    }
  };

  const renderContent = (): ReactNode => {
    if (loading && !stats) return <LoadingBlock label="Chargement du tableau de bord…" />;
    if (error && !stats) return <ErrorState message={error} onRetry={() => void load()} />;
    if (!stats) return <EmptyState title="Aucune statistique disponible" />;

    const { totals } = stats;
    const quotesByStatusTotal = stats.quotesByStatus.reduce((sum, s) => sum + s.count, 0);
    const quoteStatusDifference = totals.quotes - quotesByStatusTotal;

    return (
      <div className="space-y-6">
        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>{error} Les données précédentes restent affichées.</p>
            <button
              type="button"
              onClick={() => void load()}
              disabled={refreshing}
              className="shrink-0 font-semibold underline underline-offset-2 disabled:opacity-50"
            >
              Réessayer
            </button>
          </div>
        ) : null}

        {flash ? (
          <div
            role="status"
            className={[
              'rounded-xl px-4 py-3 text-sm font-medium',
              flash.tone === 'ok'
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border border-rose-200 bg-rose-50 text-rose-800',
            ].join(' ')}
          >
            {flash.message}
          </div>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Indicateurs clés</p>
            <h2 className="mt-1 text-lg font-bold text-ink">Santé de la plateforme</h2>
          </div>
          <p className="text-xs text-muted">Comptes, demandes et activité récente</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Utilisateurs"
            value={formatNumber(totals.users)}
            hint="Tous les comptes client et artisan"
            icon={<UsersIcon className="h-6 w-6" />}
            tone="brand"
          />
          <StatCard
            label="Clients"
            value={formatNumber(totals.clients)}
            hint="Comptes côté demande"
            icon={<TrendIcon className="h-6 w-6" />}
            tone="cyan"
          />
          <StatCard
            label="Artisans"
            value={formatNumber(totals.artisans)}
            hint={`${formatNumber(totals.activeArtisans)} disponibles`}
            icon={<ToolIcon className="h-6 w-6" />}
            tone="green"
          />
          <StatCard
            label="Entreprises"
            value={formatNumber(totals.enterprises)}
            hint="Statut entreprise approuvé"
            icon={<BriefcaseIcon className="h-6 w-6" />}
            tone="amber"
          />
          <StatCard
            label="Sous-traitance"
            value={formatNumber(totals.subcontractors)}
            hint="Statut sous-traitant approuvé"
            icon={<BriefcaseIcon className="h-6 w-6" />}
            tone="rose"
          />
          <StatCard
            label="Devis en attente"
            value={formatNumber(totals.quotesPending)}
            hint={`${formatNumber(totals.quotes)} devis au total`}
            icon={<DocumentIcon className="h-6 w-6" />}
            tone="amber"
          />
          <StatCard
            label="Offres d'emploi"
            value={formatNumber(totals.jobs)}
            hint={`${formatNumber(totals.categories)} catégories de services`}
            icon={<BriefcaseIcon className="h-6 w-6" />}
            tone="violet"
          />
          <StatCard
            label="Demandes employeur"
            value={formatNumber(totals.employerRequestsPending)}
            hint="En attente de validation"
            icon={<InboxIcon className="h-6 w-6" />}
            tone="rose"
          />
        </div>
        {/* Graphiques */}
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-ink">Comptes par catégorie</h3>
              <p className="mt-1 text-xs text-muted">
                Les entreprises et sous-traitants sont inclus dans le total des artisans.
              </p>
            </div>
            <span className="text-xs font-medium text-muted">Données actualisées avec le tableau de bord</span>
          </div>
          <div className="mt-4 h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={PROFILE_SEGMENTS.map((segment) => ({
                  name: segment.label,
                  count: totals[segment.key],
                  color: segment.color,
                }))}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5eeef" />
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#60646c' }}
                  axisLine={false}
                  tickLine={false}
                  width={120}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  formatter={(value) => [formatNumber(Number(value)), 'Comptes']}
                />
                <Bar dataKey="count" radius={[0, 7, 7, 0]} maxBarSize={32} background={{ fill: '#f8fafc', radius: 7 }}>
                  {PROFILE_SEGMENTS.map((segment) => (
                    <Cell key={segment.key} fill={segment.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
            {PROFILE_SEGMENTS.map((segment) => (
              <li key={segment.key} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
                <span className="truncate text-xs text-muted">{segment.label}</span>
                <span className="ml-auto text-sm font-bold text-ink">{formatNumber(totals[segment.key])}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-4 xl:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-ink">Devis par statut recensé</h3>
            {quotesByStatusTotal === 0 ? (
              <div className="flex h-56 items-center justify-center text-sm text-muted">
                Aucun statut de devis recensé
              </div>
            ) : (
              <>
                <p className="mt-1 text-xs text-muted">
                  {formatNumber(quotesByStatusTotal)} devis avec statut recensé sur{' '}
                  {formatNumber(totals.quotes)} devis au total
                </p>
                <div className="mt-2 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.quotesByStatus}
                        dataKey="count"
                        nameKey="status"
                        labelLine={false}
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {stats.quotesByStatus.map((entry) => (
                          <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#94a3b8'} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatNumber(Number(value))} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {stats.quotesByStatus.map((entry) => (
                    <li key={entry.status} className="flex items-center gap-2 text-xs text-muted">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[entry.status] ?? '#94a3b8' }}
                      />
                      <span className="truncate">{STATUS_LABELS[entry.status] ?? entry.status}</span>
                      <span className="ml-auto font-semibold text-ink">{entry.count}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {quoteStatusDifference > 0 ? (
              <p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {formatNumber(quoteStatusDifference)} devis ne sont pas inclus dans les statuts recensés.
              </p>
            ) : quoteStatusDifference < 0 ? (
              <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">
                Les statuts recensés dépassent le total des devis de {formatNumber(-quoteStatusDifference)}.
                Cette répartition est incohérente.
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm xl:col-span-2 xl:order-first">
            <h3 className="text-sm font-semibold text-ink">Inscriptions — 12 derniers mois</h3>
            <div className="mt-3 h-72">
              <ResponsiveContainer
                width="100%"
                height="100%"
                onResize={(width) => setSignupChartWidth(width)}
              >
                <AreaChart data={stats.signupsByMonth} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5eeef" />
                  <XAxis
                    dataKey="month"
                    tickFormatter={monthLabel}
                    tick={{ fontSize: 11, fill: '#60646c' }}
                    axisLine={false}
                    tickLine={false}
                    interval={signupChartWidth > 0 && signupChartWidth < 420 ? 1 : 0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#60646c' }}
                    axisLine={false}
                    tickLine={false}
                    width={40}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    formatter={(value) => [formatNumber(Number(value)), 'Inscriptions']}
                    labelFormatter={(label) => monthLabel(String(label))}
                  />
                  <defs>
                    <linearGradient id="signupFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0f766e" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    fill="url(#signupFill)"
                    activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm xl:col-span-3">
            <h3 className="text-sm font-semibold text-ink">Services par catégorie</h3>
            {stats.servicesByCategory.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-muted">
                Aucun service déclaré
              </div>
            ) : (
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.servicesByCategory}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5eeef" />
                    <XAxis type="number" hide allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      tick={{ fontSize: 12, fill: '#60646c' }}
                      axisLine={false}
                      tickLine={false}
                      width={110}
                    />
                    <Tooltip
                      cursor={{ fill: '#f8fafc' }}
                      formatter={(value) => [formatNumber(Number(value)), 'Services']}
                    />
                    <Bar dataKey="count" fill="#0f766e" radius={[0, 6, 6, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
        {/* Activité récente */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-ink">Derniers devis</h3>
            {stats.recentQuotes.length === 0 ? (
              <p className="mt-4 text-sm text-muted">Aucun devis récent.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {stats.recentQuotes.map((quote) => (
                  <li key={quote.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {quote.client_name} <span className="text-muted">→</span> {quote.artisan_name}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {formatDate(quote.created_at)}
                        {quote.description ? ` · ${quote.description}` : ''}
                      </p>
                    </div>
                    <StatusBadge value={quote.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-ink">Nouveaux utilisateurs</h3>
            {stats.recentUsers.length === 0 ? (
              <p className="mt-4 text-sm text-muted">Aucune inscription récente.</p>
            ) : (
              <ul className="mt-3 divide-y divide-gray-100">
                {stats.recentUsers.map((user) => (
                  <li key={user.id} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand-dark">
                      {initials(user.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {user.full_name ?? 'Sans nom'}
                      </p>
                      <p className="text-xs text-muted">Inscrit le {formatDate(user.created_at)}</p>
                    </div>
                    <StatusBadge value={user.role ?? 'client'} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Demandes employeur en attente */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">Demandes employeur à traiter</h3>
              <p className="text-xs text-muted">
                {pendingRequests.length} demande{pendingRequests.length > 1 ? 's' : ''} en attente
                affichée{pendingRequests.length > 1 ? 's' : ''}
              </p>
            </div>
            <NavLink
              to="/demandes-employeur"
              className="text-sm font-medium text-brand hover:text-brand-dark hover:underline"
            >
              Tout voir →
            </NavLink>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              Aucune demande employeur en attente — tout est à jour. 🎉
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {pendingRequests.map((request) => (
                <li
                  key={request.id}
                  className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{request.company_name}</p>
                    <p className="truncate text-xs text-muted">
                      {request.industry} · contact : {request.contact_person} ·{' '}
                      {formatDate(request.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDecisionError(null);
                        setDecision({ request, tone: 'approve' });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      <CheckIcon className="h-4 w-4" />
                      Approuver
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDecisionError(null);
                        setDecision({ request, tone: 'reject' });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      <CloseIcon className="h-4 w-4" />
                      Rejeter
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1F33] via-[#0F766E] to-[#0B5D58] p-5 text-white shadow-xl shadow-teal-950/10 sm:p-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="mt-1 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-teal-100 shadow-inner">
              <GridIcon className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-100">ARTISANTS · Administration</p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Tableau de bord</h1>
              <p className="mt-1 max-w-xl text-sm text-teal-50/85">
                Une vue claire des comptes, des services et des opérations de la plateforme.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-sm" aria-live="polite">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <span
                  className={[
                    'h-2 w-2 rounded-full',
                    refreshing ? 'animate-pulse bg-amber-300' : lastUpdated ? 'bg-teal-300' : 'bg-slate-300',
                  ].join(' ')}
                />
                {refreshing ? 'Mise à jour en cours' : lastUpdated ? 'Données synchronisées' : 'En attente des données'}
              </span>
              <p className="mt-1 pl-4 text-[11px] text-teal-50/75">
                {lastUpdated
                  ? `Actualisé à ${lastUpdated.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · auto. 30 s`
                  : 'Actualisation automatique · 30 s'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-brand-dark shadow-lg transition hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading || refreshing ? <Spinner className="h-4 w-4 text-brand" /> : null}
              Actualiser
            </button>
          </div>
        </div>
      </section>

      {renderContent()}

      <DecisionModal
        open={decision !== null}
        tone={decision?.tone ?? 'approve'}
        title={decision?.tone === 'approve' ? 'Approuver la demande ?' : 'Rejeter la demande ?'}
        subtitle={
          decision ? `${decision.request.company_name} — ${decision.request.industry}` : undefined
        }
        error={decisionError}
        confirmLabel={decision?.tone === 'approve' ? 'Approuver' : 'Rejeter'}
        loading={decisionLoading}
        onClose={() => {
          setDecision(null);
          setDecisionError(null);
        }}
        onConfirm={(notes) => void confirmDecision(notes)}
      />
    </div>
  );
}
