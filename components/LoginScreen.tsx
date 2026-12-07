'use client';

import React, { useActionState, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';
import { loginAction, type LoginActionState } from '@/app/actions/auth';

const INITIAL_STATE: LoginActionState = { error: null };

export default function LoginScreen() {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    INITIAL_STATE
  );
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#080312] flex items-center justify-center p-4 sm:p-8 select-none">
      {/* Resplandor púrpura ambiental de fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[920px] h-[440px] rounded-full bg-gradient-to-t from-[#7c3aed]/70 via-[#6d28d9]/45 to-transparent blur-[110px]" />
        <div className="absolute top-1/4 right-1/4 w-[420px] h-[420px] rounded-full bg-[#9333ea]/25 blur-[130px]" />
        <div className="absolute bottom-10 left-1/4 w-[380px] h-[300px] rounded-full bg-[#4c1d95]/40 blur-[110px]" />
      </div>

      {/* Contenedor principal Split Card */}
      <div className="relative z-10 w-full max-w-[880px] flex flex-col-reverse md:flex-row items-center justify-center">
        {/* Tarjeta Izquierda: Formulario de Login */}
        <section className="w-full max-w-[440px] md:w-[54%] bg-gradient-to-br from-[#ffffff] via-[#f7f4fc] to-[#ede7f7] rounded-[28px] shadow-[0_24px_70px_-15px_rgba(124,58,237,0.5)] border border-white/80 px-8 sm:px-11 py-10 sm:py-12 md:pr-16 -mt-6 md:mt-0">
          <div className="mb-8 text-center">
            <h1 className="text-[26px] sm:text-[28px] font-bold tracking-tight bg-gradient-to-r from-[#6d28d9] to-[#9333ea] bg-clip-text text-transparent">
              Iniciar sesión
            </h1>
            <p className="mt-1.5 text-xs text-zinc-500">
              Ingresa tu usuario y la contraseña de acceso al dashboard
            </p>
          </div>

          <form action={formAction} className="space-y-6" noValidate>
            {/* Campo Usuario */}
            <div className="group">
              <label htmlFor="username" className="sr-only">
                Usuario
              </label>
              <div className="relative flex items-center border-b border-zinc-400/75 focus-within:border-[#7c3aed] transition-colors pb-2">
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Usuario"
                  className="w-full bg-transparent text-sm sm:text-[15px] text-zinc-800 placeholder:text-zinc-500 focus:outline-none pr-8 select-text"
                />
                <User className="w-4 h-4 text-zinc-500 group-focus-within:text-[#7c3aed] transition-colors shrink-0" />
              </div>
            </div>

            {/* Campo Contraseña */}
            <div className="group">
              <label htmlFor="password" className="sr-only">
                Contraseña
              </label>
              <div className="relative flex items-center border-b border-zinc-400/75 focus-within:border-[#7c3aed] transition-colors pb-2">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Contraseña"
                  className="w-full bg-transparent text-sm sm:text-[15px] text-zinc-800 placeholder:text-zinc-500 focus:outline-none pr-14 select-text"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? 'Ocultar contraseña'
                        : 'Mostrar contraseña'
                    }
                    className="p-1 text-zinc-400 hover:text-[#7c3aed] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  <Lock className="w-4 h-4 text-zinc-500 group-focus-within:text-[#7c3aed] transition-colors" />
                </div>
              </div>
            </div>

            {/* Mensaje de error si contraseña o usuario falla */}
            {state.error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200/80 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{state.error}</span>
              </div>
            )}

            {/* Botón Iniciar sesión */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isPending}
                className="w-full h-11 rounded-full bg-gradient-to-r from-[#2e0b66] via-[#5b21b6] to-[#7c3aed] hover:brightness-110 active:scale-[0.99] text-white text-sm font-semibold tracking-wide shadow-[0_10px_28px_-6px_rgba(109,40,217,0.65)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verificando...</span>
                  </>
                ) : (
                  <span>Iniciar sesión</span>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Tarjeta Derecha: Laptop INNOVART */}
        <aside className="relative z-10 w-full max-w-[440px] md:w-[50%] md:-ml-10 aspect-[4/3.6] md:h-[400px] rounded-[30px] overflow-hidden shadow-[0_28px_70px_-15px_rgba(88,28,135,0.75)] border border-purple-300/25 bg-gradient-to-br from-[#341a61] via-[#5c369c] to-[#422375] flex items-center justify-center p-6 sm:p-8">
          {/* Resplandores armónicos superior e inferior */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 w-64 h-36 rounded-full bg-[#c084fc]/45 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 left-1/2 -translate-x-1/2 w-72 h-36 rounded-full bg-[#a855f7]/45 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,transparent_45%,rgba(14,6,32,0.35)_100%)]"
          />

          {/* Laptop realista centrada */}
          <div className="relative z-10 w-full max-w-[340px] flex flex-col items-center">
            {/* Tapa / Pantalla de aluminio */}
            <div className="relative w-[88%] rounded-t-[13px] p-[1.5px] bg-gradient-to-b from-[#e4e4ec] via-[#a3a3b2] to-[#656573] shadow-[0_10px_30px_-8px_rgba(12,5,28,0.65)]">
              {/* Marco negro de cristal */}
              <div className="relative rounded-t-[11.5px] bg-[#090a0f] pt-2.5 px-2.5 pb-2">
                {/* Cámara web */}
                <div
                  aria-hidden="true"
                  className="absolute top-[4.5px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#1d202b] ring-1 ring-white/10"
                />

                {/* Display 16:10 con fondo cósmico y logo INNOVART */}
                <div
                  className="relative w-full aspect-[16/10] rounded-[3px] overflow-hidden bg-[#080a14] flex items-center justify-center"
                  style={{
                    backgroundImage:
                      'radial-gradient(ellipse 90% 45% at 55% 48%, rgba(167, 139, 250, 0.28), transparent 65%), radial-gradient(ellipse 65% 40% at 74% 30%, rgba(196, 181, 253, 0.22), transparent 60%), radial-gradient(ellipse 60% 45% at 22% 72%, rgba(79, 70, 229, 0.28), transparent 60%), linear-gradient(135deg, #070912 0%, #14172b 52%, #0a0c18 100%)',
                  }}
                >
                  {/* Estrellas cósmicas sutiles */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-85"
                    style={{
                      backgroundImage:
                        'radial-gradient(1px 1px at 8% 18%, #ffffff 100%, transparent), radial-gradient(1.5px 1.5px at 22% 32%, #e9d5ff 100%, transparent), radial-gradient(1px 1px at 14% 74%, #cbd5e1 100%, transparent), radial-gradient(1px 1px at 36% 14%, #ffffff 100%, transparent), radial-gradient(1.5px 1.5px at 48% 26%, #ddd6fe 100%, transparent), radial-gradient(1px 1px at 62% 16%, #ffffff 100%, transparent), radial-gradient(1.5px 1.5px at 78% 24%, #ffffff 100%, transparent), radial-gradient(1px 1px at 89% 42%, #e2e8f0 100%, transparent), radial-gradient(1px 1px at 84% 72%, #e2e8f0 100%, transparent), radial-gradient(1.5px 1.5px at 66% 78%, #ddd6fe 100%, transparent), radial-gradient(1px 1px at 42% 84%, #c4b5fd 100%, transparent), radial-gradient(1px 1px at 28% 58%, #ffffff 100%, transparent), radial-gradient(1px 1px at 71% 52%, #ffffff 100%, transparent), radial-gradient(1px 1px at 93% 18%, #ffffff 100%, transparent)',
                    }}
                  />

                  {/* Logo INNOVART transparente perfectamente centrado y grande */}
                  <img
                    src="/innovart-logo.png"
                    alt="INNOVART"
                    className="relative z-10 w-[74%] h-auto object-contain drop-shadow-[0_4px_22px_rgba(255,255,255,0.3)]"
                  />

                  {/* Reflejo diagonal sutil de cristal */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-bl from-white/[0.11] via-white/[0.02] to-transparent"
                    style={{
                      clipPath: 'polygon(42% 0, 100% 0, 100% 100%, 66% 100%)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Bisagra oscura entre pantalla y teclado */}
            <div
              aria-hidden="true"
              className="w-[85%] h-[3px] bg-gradient-to-b from-[#23232c] to-[#111117]"
            />

            {/* Base con teclado y trackpad en perspectiva */}
            <div className="w-full flex flex-col items-center -mt-[1px]">
              <div
                aria-hidden="true"
                className="w-[88.5%] h-[30px] rounded-t-[2px] bg-gradient-to-b from-[#c7c5d2] via-[#dcdbe4] to-[#ecebf2] px-4 pt-1 pb-1 flex flex-col items-center justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
                style={{
                  transform: 'perspective(360px) rotateX(56deg)',
                  transformOrigin: 'top center',
                }}
              >
                {/* Teclado */}
                <div className="w-[88%] h-[16px] rounded-[2px] bg-[#171820] p-[2px] flex flex-col justify-between shadow-inner">
                  <div className="w-full h-[2px] bg-[#2a2c38] rounded-[1px]" />
                  <div className="w-full h-[2px] bg-[#2a2c38] rounded-[1px]" />
                  <div className="w-full h-[2px] bg-[#2a2c38] rounded-[1px]" />
                  <div className="w-full h-[2px] bg-[#2a2c38] rounded-[1px]" />
                </div>
                {/* Trackpad */}
                <div className="w-[28%] h-[8px] rounded-[2px] bg-[#b9b7c4]/85 border border-black/15" />
              </div>

              {/* Borde frontal metálico del chasis */}
              <div
                aria-hidden="true"
                className="relative -mt-[13px] w-[95.5%] h-[7px] rounded-b-[7px] rounded-t-[1px] bg-gradient-to-b from-[#f0eff5] via-[#bdbbc8] to-[#7c7a88] shadow-[0_6px_14px_rgba(10,4,26,0.5)] flex justify-center"
              >
                {/* Muesca de apertura */}
                <div className="w-12 h-[2.5px] rounded-b-full bg-[#8f8d9b] shadow-inner" />
              </div>

              {/* Sombra de apoyo */}
              <div
                aria-hidden="true"
                className="w-[92%] h-3.5 rounded-full bg-black/55 blur-[7px] -mt-1"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
