import { t } from '../../i18n/index.ts';

export interface AccountDraft {
  displayName: string;
  username: string;
  password: string;
  /** Código de invitación (`invite`) o de instalación (`owner`). */
  code: string;
  terms: boolean;
  privacy: boolean;
  adult: boolean;
}

export type AccountField = keyof AccountDraft;
export type AccountErrors = Partial<Record<AccountField, string>>;

/** Mismas reglas que los esquemas de `@app/shared` (el servidor decide; esto solo evita ida y vuelta). */
export function validateAccount(draft: AccountDraft, mode: 'invite' | 'owner'): AccountErrors {
  const errors: AccountErrors = {};
  const name = draft.displayName.trim();
  if (name.length < 1 || name.length > 40) errors.displayName = t('auth.error.required');
  if (!/^[a-z0-9._-]{3,30}$/i.test(draft.username)) errors.username = t('auth.error.username');
  if (draft.password.length < 10 || draft.password.length > 128) errors.password = t('auth.error.password');
  if (draft.code.trim().length === 0) errors.code = t(mode === 'invite' ? 'error.INVITATION_INVALID' : 'error.SETUP_CODE_INVALID');
  if (!draft.terms) errors.terms = t('legal.register.error.terms');
  if (!draft.privacy) errors.privacy = t('legal.register.error.privacy');
  if (!draft.adult) errors.adult = t('legal.register.error.adult');
  return errors;
}
