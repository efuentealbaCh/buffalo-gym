import { Link } from '@tanstack/react-router';
import { ChevronRight, UserPlus } from 'lucide-react';
import { t } from '../../i18n/index.ts';

export function FriendsCard() {
  return (
    <section className="card">
      <Link to="/amigos" className="menu-row">
        <UserPlus aria-hidden="true" />
        <span>
          <b>{t('progress.friends.title')}</b>
          <small>{t('progress.friends.body')}</small>
        </span>
        <ChevronRight aria-hidden="true" />
      </Link>
    </section>
  );
}
