import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { PageTitle } from '../../app/PageTitle.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { Notice } from '../../components/ui/Notice.tsx';
import { t } from '../../i18n/index.ts';

export function Header({ title, to, params }: { title: string; to: '/cuenta' | '/amigos' | '/amigos/$connectionId'; params?: { connectionId: string } }) {
  return (
    <div className="top">
      <Link to={to} {...(params ? { params } : {})} className="ib" aria-label={t('common.back')}>
        <ArrowLeft aria-hidden="true" />
      </Link>
      <PageTitle className="h-s">{title}</PageTitle>
      <span />
    </div>
  );
}

export function LoadError({ title, body, onRetry }: { title: string; body?: string; onRetry: () => void }) {
  return (
    <Notice tone="danger" title={title}>
      {body ? <span>{body}</span> : null}
      <Button variant="secondary" size="s" onClick={onRetry}>
        {t('common.retry')}
      </Button>
    </Notice>
  );
}

/** `**negrita**` de los textos de `legal`, sin HTML en el texto. */
export function Bold({ text }: { text: string }) {
  return <>{text.split('**').map((part, i) => (i % 2 === 1 ? <b key={i}>{part}</b> : part))}</>;
}
