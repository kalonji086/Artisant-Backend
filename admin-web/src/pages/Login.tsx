import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Spinner } from '../components/ui';
import { useAdminAuth } from '../context/AdminAuthContext';
import { supabaseConfigError } from '../lib/supabase';
import logoImage from '/logo.png';

export default function Login() {
  const { session, isAdmin, profileReady, signIn } = useAdminAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Si une session existe et que le profil est prêt, rediriger si admin
  if (session && profileReady && isAdmin) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signInError = await signIn(email.trim(), password);
      if (signInError) {
        setError(signInError);
        return;
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible. Réessayez.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen min-h-[100svh] items-center justify-center overflow-hidden bg-surface px-3 py-6 sm:px-6 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-teal-200/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-cyan-100/50 blur-3xl" />

      <div className="relative grid w-full max-w-6xl overflow-hidden rounded-3xl border border-white bg-white shadow-2xl shadow-slate-900/10 md:min-h-[640px] md:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1F33] via-[#0F766E] to-[#0B5D58] p-8 text-white md:flex lg:p-11">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-8 top-0 h-56 w-56 rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-teal-300/10 blur-2xl" />

          <div className="relative flex items-center gap-3">
            <img src={logoImage} alt="ARTISANTS" className="h-12 w-12 rounded-2xl bg-white object-cover p-0.5 shadow-lg" />
            <div>
              <p className="text-sm font-extrabold tracking-[0.18em]">ARTISANTS</p>
              <p className="text-xs font-medium text-teal-100">Administration</p>
            </div>
          </div>

          <div className="relative my-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
              Espace sécurisé
            </span>
            <h1 className="mt-5 max-w-lg text-3xl font-extrabold leading-tight tracking-tight lg:text-4xl">
              Le pilotage de la plateforme, en un seul endroit.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-teal-50/85">
              Gérez les utilisateurs, suivez les demandes et gardez une vue claire sur l’activité d’ARTISANTS.
            </p>

            <ul className="mt-8 space-y-4 text-sm text-white/90">
              {[
                'Suivi des comptes et des services',
                'Traitement des devis et demandes employeur',
                'Outils de communication et de sécurité',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-teal-200">
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                      <path d="m5 10 3.2 3.2L15.5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs text-teal-100/70">Accès réservé aux comptes administrateur autorisés.</p>
        </aside>

        <section className="flex min-w-0 items-center justify-center p-5 sm:p-9 md:p-8 lg:p-12">
          <div className="w-full max-w-md">
            <div className="mb-8 flex items-center gap-3 md:hidden">
              <img src={logoImage} alt="ARTISANTS" className="h-12 w-12 rounded-2xl bg-white object-cover shadow-md ring-1 ring-slate-200" />
              <div>
                <p className="text-sm font-extrabold tracking-[0.16em] text-ink">ARTISANTS</p>
                <p className="text-xs font-medium text-brand">Administration</p>
              </div>
            </div>

            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Espace sécurisé</p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Connexion Admin</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Connectez-vous avec un compte disposant du rôle <strong className="font-semibold text-ink">admin</strong>.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {supabaseConfigError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800"
                >
                  Configuration Supabase invalide : {supabaseConfigError}
                </div>
              ) : null}

              {error ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700"
                >
                  {error}
                </div>
              ) : null}

              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-ink">
                  Adresse email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@artisants.com"
                  className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-ink placeholder:text-slate-400 shadow-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-ink">
                  Mot de passe
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Saisissez votre mot de passe"
                  className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-ink placeholder:text-slate-400 shadow-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || Boolean(supabaseConfigError)}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand to-teal-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-brand/20 transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? <Spinner className="h-4 w-4 text-white" /> : null}
                {submitting ? 'Connexion…' : 'Se connecter'}
              </button>
            </form>

            <p className="mt-7 border-t border-slate-100 pt-5 text-center text-xs leading-5 text-muted">
              Cette interface est réservée à l’administration de la plateforme ARTISANTS.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
