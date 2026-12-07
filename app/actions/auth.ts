'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  verifyDashboardPassword,
} from '@/lib/auth';

export interface LoginActionState {
  error: string | null;
}

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const rawUsername = formData.get('username');
  const rawPassword = formData.get('password');

  const username = typeof rawUsername === 'string' ? rawUsername.trim() : '';
  const password = typeof rawPassword === 'string' ? rawPassword : '';

  if (!username) {
    return {
      error: 'Por favor ingresa un nombre de usuario.',
    };
  }

  if (!password || !verifyDashboardPassword(password)) {
    return {
      error: 'Contraseña incorrecta. Verifica e intenta nuevamente.',
    };
  }

  const token = createSessionToken(username);
  const cookieStore = await cookies();
  const headerStore = await headers();
  const isHttps = headerStore.get('x-forwarded-proto') === 'https';

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 12, // 12 horas
  });

  redirect('/admin');
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  redirect('/');
}
