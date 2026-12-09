'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icons';

/**
 * Pages at /orders/<word> that a client-side Link would send into the order pop-up
 * (the @modal/(.)orders/[number] interception treats "team" as an order number → "couldn't find").
 * These open as a normal page load instead.
 */
export const HARD_NAV = new Set(['/orders/suppliers', '/orders/team']);

const NAV = [
  { href: '/', icon: 'overview', label: 'Dashboard' },
  { href: '/orders', icon: 'orders', label: 'All orders' },
  { href: '/orders/suppliers', icon: 'truck', label: 'Supplier orders' },
  { href: '/orders/team', icon: 'team', label: 'Team orders' },
  { href: '/quotes', icon: 'quotes', label: 'Quotes' },
  { href: '/fitting', icon: 'fitting', label: 'Custom Fitting' },
  { href: '/ball-printing', icon: 'ball', label: 'Ball Printing' },
  { href: '/cresting', icon: 'cresting', label: 'Clothing Cresting' },
  { href: '/engraving', icon: 'engraving', label: 'Mat Engraving' },
  { href: '/workshop', icon: 'workshop', label: 'Workshop' },
  { href: '/prebook', icon: 'prebook', label: 'Pre-book' },
  { href: '/customers', icon: 'customers', label: 'Customers' },
  { href: '/products', icon: 'products', label: 'Products' },
  { href: '/accounts', icon: 'accounts', label: 'Accounts' },
  { href: '/emails', icon: 'emails', label: 'Email previews' },
  { href: '/settings', icon: 'settings', label: 'Store settings' },
];
/** Shown to everyone: the shop's clock-in screen. */
const CLOCK = { href: '/clock', icon: 'clockin', label: 'Clock in / out' };
/** Owner only, and locked behind their password. */
const BUSINESS = { href: '/business', icon: 'business', label: 'Business 🔒' };

export function Sidebar({
  storeName, userName, roleLabel, signOut, sharedLoginName, isOwner,
}: { storeName: string; userName: string; roleLabel: string; signOut: () => Promise<void>; sharedLoginName?: string | null; isOwner?: boolean }) {
  const path = usePathname();
  const nav = [...NAV.slice(0, -1), CLOCK, ...(isOwner ? [BUSINESS] : []), NAV[NAV.length - 1]];
  // The most specific match wins, so Supplier orders (/orders/suppliers) doesn't also light up All orders.
  const matches = (href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));
  const best = nav.filter((n) => matches(n.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (href: string) => href === best;
  // Phones and small tablets: the sidebar is a drawer opened from the ☰ button.
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 950px)');
    const update = () => {
      setCompact(mq.matches);
      if (!mq.matches) setOpen(false);
    };
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Close after navigating.
  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const hidden = compact && !open;
  return (
    <>
      <header className="mobilebar">
        <button
          ref={menuButton}
          type="button"
          className="menubtn"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="sidenav"
          onClick={() => setOpen(true)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
        <Link href="/" className="mobilelogo" aria-label="COS Golf overview">
          COS<span className="logo-dot" aria-hidden="true" />
        </Link>
        <span className="mobilebar-store">{storeName}</span>
      </header>
      {open ? <div className="navscrim" onClick={() => setOpen(false)} aria-hidden="true" /> : null}
      <aside id="sidenav" aria-label="Main navigation" className={open ? 'open' : ''} inert={hidden || undefined} aria-hidden={hidden || undefined}>
        {compact ? (
          <button type="button" className="navclose" aria-label="Close menu" onClick={() => setOpen(false)}>
            ✕
          </button>
        ) : null}
        <Link href="/" className="logo" aria-label="COS Golf overview">
          <span className="logo-mark">
            COS<span className="logo-dot" aria-hidden="true" />
          </span>
          <span className="logo-sub">GOLF</span>
          <span className="logo-mini" aria-hidden="true">
            C<span className="logo-dot" />
          </span>
        </Link>
        <nav>
          {nav.map((n) => {
            const props = { className: `nav${isActive(n.href) ? ' active' : ''}`, 'aria-current': isActive(n.href) ? ('page' as const) : undefined, 'data-label': n.label };
            const inner = (
              <>
                <span className="icon" aria-hidden="true">
                  <Icon name={n.icon} />
                </span>
                <span className="navtext">{n.label}</span>
              </>
            );
            return HARD_NAV.has(n.href) ? (
              <a key={n.href} href={n.href} {...props}>
                {inner}
              </a>
            ) : (
              <Link key={n.href} href={n.href} {...props}>
                {inner}
              </Link>
            );
          })}
        </nav>
        <div className="asidebottom">
          <div className="org">{storeName.toUpperCase()}</div>
          <div className="who">
            <span className="avatar" aria-hidden="true" title={`${userName} · ${roleLabel}`}>
              {userName.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()}
            </span>
            <span>
              <b>{userName}</b>
              <br />
              {roleLabel}
            </span>
          </div>
          {sharedLoginName ? (
            <div className="working">
              {sharedLoginName} login · <Link href="/who">Change person</Link>
            </div>
          ) : null}
          <ThemeToggle />
          <form action={signOut}>
            <button className="signout" type="submit" data-label="Sign out" aria-label="Sign out">
              <Icon name="signout" size={18} />
              <span className="navtext">Sign out</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}

/** Light/dark switch for staff pages. Remembered on this device for a year. */
function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), []);
  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.cookie = `cos-theme=${next}; path=/; max-age=31536000; samesite=lax`;
    setDark(!dark);
  };
  const label = dark ? 'Light mode' : 'Dark mode';
  return (
    <button type="button" className="signout themebtn" onClick={toggle} aria-label={label} aria-pressed={dark} data-label={label}>
      <Icon name={dark ? 'sun' : 'moon'} size={18} />
      <span className="navtext">{label}</span>
    </button>
  );
}

/** Intercepted-route modal. Closes on Esc, backdrop click or the × button. */
export function Modal({ children, label }: { children: ReactNode; label: string }) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && router.back();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [router]);
  return (
    <div className="modalbg" onMouseDown={(e) => e.target === e.currentTarget && router.back()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>
        {children}
      </div>
    </div>
  );
}

/** × button: closes the modal, or returns to a list when the detail is a full page. */
export function CloseButton({ fallback, inModal }: { fallback: string; inModal: boolean }) {
  const router = useRouter();
  return inModal ? (
    <button type="button" className="x" aria-label="Close" onClick={() => router.back()}>
      ×
    </button>
  ) : (
    <Link href={fallback} className="x" aria-label="Close">
      ×
    </Link>
  );
}

/** Debounced search box that keeps the query in the URL (shareable, back-button friendly). */
export function SearchBox({ placeholder }: { placeholder: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get('q') ?? '');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <>
      <label htmlFor="search" className="sr-only">
        Search
      </label>
      <input
        id="search"
        className="search"
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          const v = e.target.value;
          setValue(v);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            const next = new URLSearchParams(params.toString());
            if (v.trim()) next.set('q', v.trim());
            else next.delete('q');
            router.replace(`${path}${next.size ? `?${next}` : ''}`, { scroll: false });
          }, 250);
        }}
      />
    </>
  );
}

/** Whole table row is clickable; the title link remains the accessible target. */
export function RowLink({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <tr
      className="rowlink"
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('a,button')) return;
        router.push(href, { scroll: false });
      }}
    >
      {children}
    </tr>
  );
}
