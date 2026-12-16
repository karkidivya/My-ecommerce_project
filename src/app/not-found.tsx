import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-4xl">This page has moved on</h1>
      <p className="mt-2 text-sm text-muted-foreground">The piece may have sold out or the link is old.</p>
      <Link href="/new" className="mt-6 inline-flex h-12 items-center bg-foreground px-8 text-sm font-medium text-background">
        See what’s new
      </Link>
    </div>
  );
}
