import { redirect } from 'next/navigation';
import { isAdminAuthenticated, safeEqual, setAdminCookie, signAdminToken } from '@/lib/auth';

async function loginAction(formData: FormData) {
  'use server';
  const password = String(formData.get('password') || '');
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!expected || !safeEqual(password, expected)) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    redirect('/admin/login?error=1');
  }
  await setAdminCookie(await signAdminToken());
  redirect('/admin');
}

export const metadata = { title: 'Admin login', robots: { index: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (await isAdminAuthenticated()) redirect('/admin');

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary p-4">
      <form action={loginAction} className="w-full max-w-sm border bg-card p-8">
        <p className="text-center font-serif text-3xl font-semibold uppercase tracking-[0.18em]">Serin Charm</p>
        <p className="mb-6 mt-1 text-center text-sm text-muted-foreground">Shop admin</p>
        <label className="block text-sm font-medium" htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="mt-1 h-11 w-full border border-input bg-background px-3 focus-visible:border-foreground focus-visible:outline-none"
        />
        {error && <p className="mt-2 text-sm text-destructive">Wrong password. Try again.</p>}
        <button type="submit" className="mt-5 h-11 w-full bg-foreground text-sm font-medium text-background">
          Sign in
        </button>
      </form>
    </div>
  );
}
