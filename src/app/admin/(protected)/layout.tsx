import { redirect } from 'next/navigation';
import { isAdminAuthenticated } from '@/lib/auth';
import { AdminNav } from './admin-nav';

export const metadata = { title: 'Admin', robots: { index: false } };

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdminAuthenticated())) redirect('/admin/login');
  return (
    <div className="min-h-screen bg-secondary/60">
      <AdminNav />
      <main className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
