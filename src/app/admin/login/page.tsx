import { redirect } from 'next/navigation';
import { isAdminAuthenticated, safeEqual, setAdminCookie, signAdminToken } from '@/lib/auth';
import { LogoFull } from '@/components/shop/logo';
import { MAX_FAILS, WINDOW_MS, clearLoginFailures, isLockedOut, loginClientKey, recordLoginFailure } from '@/lib/login-guard';

async function loginAction(formData: FormData) {
  'use server';
  const password = String(formData.get('password') || '');
  const expected = process.env.ADMIN_PASSWORD || '';
  const key = await loginClientKey();
  // Too many wrong tries from this connection: refuse, even the right password.
  if (await isLockedOut(key)) redirect('/admin/login?error=locked');
  if (!expected || !safeEqual(password, expected)) {
    await recordLoginFailure(key);
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    redirect(`/admin/login?error=${(await isLockedOut(key)) ? 'locked' : '1'}`);
  }
  await clearLoginFailures(key);
  await setAdminCookie(await signAdminToken());
  redirect('/admin');
}

export const metadata = { title: 'Admin login', robots: { index: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (await isAdminAuthenticated()) redirect('/admin');

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary p-4">
      <form action={loginAction} className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-[0_24px_60px_-30px_hsl(24_10%_10%/0.5)]">
        <LogoFull name="Serin Charm" className="mx-auto w-full sm:w-full" />
        <p className="mb-6 mt-3 text-center text-sm text-muted-foreground">Shop admin</p>
        <label className="block text-sm font-medium" htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 focus-visible:border-foreground focus-visible:outline-none"
        />
        {error === 'locked' ? (
          <p className="mt-2 text-sm text-destructive">
            Too many wrong passwords. Wait {WINDOW_MS / 60000} minutes, then try again.
          </p>
        ) : (
          error && <p className="mt-2 text-sm text-destructive">Wrong password. After {MAX_FAILS} wrong tries, login is paused for {WINDOW_MS / 60000} minutes.</p>
        )}
        <button type="submit" className="btn btn-dark mt-5 h-11 w-full text-sm">
          Sign in
        </button>
      </form>
    </div>
  );
}
