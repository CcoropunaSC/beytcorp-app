'use client';

import ArrowRightStartOnRectangleIcon from '@heroicons/react/24/outline/ArrowRightStartOnRectangleIcon';
import ChevronDownIcon from '@heroicons/react/20/solid/ChevronDownIcon';
import UserIcon from '@heroicons/react/24/outline/UserIcon';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { logoutAction } from '@/features/auth/actions';
import { cn } from '@/lib/cn';
import { accountLinks, type UserMenuData } from './user-menu-model';

const ITEM =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-body focus-ring transition-colors hover:bg-surface-3 hover:text-ink';

function Avatar({ size = 'sm' }: { size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-primary-500/15 text-brand ring-1 ring-primary-400/30',
        size === 'sm' ? 'size-8' : 'size-10',
      )}
    >
      <UserIcon className={size === 'sm' ? 'size-4.5' : 'size-5'} />
    </span>
  );
}

/** Cierra el menú con Escape (devuelve el foco al botón) o con un clic fuera. */
function useDismiss(open: boolean, close: () => void) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      button.current?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open, close]);
  return { root, button };
}

function MenuHeader({ user }: { user: UserMenuData }) {
  return (
    <div className="flex items-center gap-3 px-3 py-3">
      <Avatar size="md" />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink">{user.name}</p>
        <p className="truncate text-xs text-muted">{user.email}</p>
        {user.context ? <p className="mt-0.5 truncate text-xs text-brand">{user.context}</p> : null}
      </div>
    </div>
  );
}

function MenuPanel({
  id,
  user,
  onNavigate,
}: {
  id: string;
  user: UserMenuData;
  onNavigate: () => void;
}) {
  return (
    <div
      id={id}
      className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-line bg-surface-1 p-1.5 shadow-elevated"
    >
      <MenuHeader user={user} />
      <div className="my-1 border-t border-line" />
      <ul>
        {accountLinks(user.area).map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className={ITEM} onClick={onNavigate}>
              <Icon aria-hidden="true" className="size-5 shrink-0 text-muted" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="my-1 border-t border-line" />
      <form action={logoutAction}>
        <button type="submit" className={cn(ITEM, 'hover:text-accent-rose')}>
          <ArrowRightStartOnRectangleIcon
            aria-hidden="true"
            className="size-5 shrink-0 text-muted"
          />
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}

/** Menú de la cuenta: avatar, datos del usuario, accesos y cerrar sesión. */
export function UserMenu({ user }: { user: UserMenuData }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { root, button } = useDismiss(open, () => setOpen(false));
  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Cuenta de ${user.name}`}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 focus-ring transition-colors hover:bg-surface-3 sm:rounded-xl"
      >
        <Avatar />
        <span className="hidden text-left sm:block">
          <span className="block text-sm leading-tight font-medium text-ink">{user.name}</span>
          {user.context ? (
            <span className="block text-xs leading-tight text-muted">{user.context}</span>
          ) : null}
        </span>
        <ChevronDownIcon
          aria-hidden="true"
          className={cn('size-4 text-muted transition-transform', open && 'rotate-180')}
        />
      </button>
      {open ? <MenuPanel id={panelId} user={user} onNavigate={() => setOpen(false)} /> : null}
    </div>
  );
}
