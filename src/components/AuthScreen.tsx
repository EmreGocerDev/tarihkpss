import { useState } from 'react';
import {
  PHeading,
  PButton,
  PText,
  PInputEmail,
  PInputPassword,
  PInlineNotification,
  PIcon,
} from '@porsche-design-system/components-react';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    try {
      setLoading(true);
      setError(null);
      if (mode === 'signin') {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password);
        await signIn(email.trim(), password);
      }
    } catch (err) {
      const msg = (err as Error).message;
      if (msg.includes('Invalid login')) setError('E-posta veya şifre hatalı.');
      else if (msg.includes('already registered')) setError('Bu e-posta zaten kayıtlı.');
      else if (msg.includes('Password')) setError('Şifre en az 6 karakter olmalı.');
      else if (msg.includes('email')) setError('Geçerli bir e-posta girin.');
      else setError('Bir hata oluştu. Tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas p-fluid-sm sm:p-fluid-md relative overflow-hidden">
      {/* Background decoration */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: 'radial-gradient(circle at 20% 30%, #D5001C 0%, transparent 50%), radial-gradient(circle at 80% 70%, #0077CC 0%, transparent 50%)',
        }}
      />

      {/* Theme toggle */}
      <button
        className="absolute top-4 right-4 p-2 rounded-lg bg-surface border border-contrast-low hover:opacity-80 transition-opacity z-10"
        onClick={toggleTheme}
        title="Tema değiştir"
      >
        <PIcon name={theme === 'light' ? 'moon' : 'light'} />
      </button>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-fluid-lg">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, #D5001C 0%, #8B0011 100%)' }}
          >
            <PIcon name="globe" color="inherit" style={{ color: 'white', width: '32px', height: '32px' } as React.CSSProperties} />
          </div>
          <PHeading tag="h1" size="large">KPSS Tarih Haritası</PHeading>
          <PText color="contrast-medium" className="mt-1">Bağlantılı öğrenme sistemi</PText>
        </div>

        {/* Card */}
        <div className="bg-surface rounded-2xl border border-contrast-low p-fluid-lg shadow-lg">
          <div className="flex gap-2 mb-fluid-md">
            <button
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: mode === 'signin' ? 'var(--pds-primary)' : 'transparent',
                color: mode === 'signin' ? 'var(--pds-background-base)' : 'var(--pds-contrast-medium)',
                border: '1px solid var(--pds-contrast-low)',
                cursor: 'pointer',
              }}
              onClick={() => { setMode('signin'); setError(null); }}
            >
              Giriş Yap
            </button>
            <button
              className="flex-1 py-2 rounded-lg text-sm font-medium transition-all"
              style={{
                background: mode === 'signup' ? 'var(--pds-primary)' : 'transparent',
                color: mode === 'signup' ? 'var(--pds-background-base)' : 'var(--pds-contrast-medium)',
                border: '1px solid var(--pds-contrast-low)',
                cursor: 'pointer',
              }}
              onClick={() => { setMode('signup'); setError(null); }}
            >
              Kayıt Ol
            </button>
          </div>

          {error && (
            <div className="mb-fluid-sm">
              <PInlineNotification
                heading="Hata"
                description={error}
                state="error"
                dismissButton
                onDismiss={() => setError(null)}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-fluid-sm">
            <PInputEmail
              name="auth-email"
              label="E-posta"
              placeholder="ornek@email.com"
              value={email}
              onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
              required
            />
            <PInputPassword
              name="auth-password"
              label="Şifre"
              placeholder="••••••••"
              value={password}
              onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
              required
            />
            <PButton
              type="submit"
              loading={loading}
              disabled={loading || !email.trim() || !password.trim()}
            >
              {mode === 'signin' ? 'Giriş Yap' : 'Hesap Oluştur'}
            </PButton>
          </form>

          <PText size="x-small" color="contrast-low" className="text-center mt-fluid-sm">
            {mode === 'signin'
              ? 'Hesabınız yok mu? Yukarıdaki "Kayıt Ol" sekmesine geçin.'
              : 'Zaten hesabınız var mı? "Giriş Yap" sekmesine geçin.'}
          </PText>
        </div>
      </div>
    </div>
  );
}
