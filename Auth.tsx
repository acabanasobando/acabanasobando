import React, { useState } from 'react';
import { 
  auth, 
  db 
} from './services/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { 
  Mail, 
  Lock, 
  User as UserIcon, 
  ArrowRight, 
  Loader2, 
  AlertCircle,
  CheckCircle2,
  ChevronLeft
} from 'lucide-react';

type AuthMode = 'LOGIN' | 'SIGNUP' | 'FORGOT_PASSWORD';

export const Auth: React.FC = () => {
  const [mode, setMode] = useState<AuthMode>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (mode === 'LOGIN') {
        await signInWithEmailAndPassword(auth, email, password);
      } else if (mode === 'SIGNUP') {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        await updateProfile(user, { displayName });
        
        // Create user document in Firestore
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          displayName: displayName,
          createdAt: serverTimestamp(),
          role: 'user'
        });
      } else if (mode === 'FORGOT_PASSWORD') {
        await sendPasswordResetEmail(auth, email);
        setSuccessMessage('Se ha enviado un correo para restablecer tu contraseña.');
        setTimeout(() => setMode('LOGIN'), 3000);
      }
    } catch (err: any) {
      console.error('Auth Error:', err);
      let message = 'Ocurrió un error inesperado.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        message = 'Credenciales inválidas.';
      } else if (err.code === 'auth/email-already-in-use') {
        message = 'El correo ya está en uso.';
      } else if (err.code === 'auth/weak-password') {
        message = 'La contraseña es muy débil.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Correo electrónico inválido.';
      } else if (err.code === 'auth/operation-not-allowed') {
        message = 'El inicio de sesión con correo y contraseña no está habilitado en la consola de Firebase. Por favor, actívalo en la sección de Authentication.';
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center size-16 bg-primary rounded-3xl text-white shadow-xl shadow-primary/20 mb-4">
            <Lock size={32} />
          </div>
          <h1 className="text-3xl font-black tracking-tight">
            {mode === 'LOGIN' ? 'Bienvenido' : mode === 'SIGNUP' ? 'Crea tu cuenta' : 'Recuperar acceso'}
          </h1>
          <p className="text-slate-500 font-medium">
            {mode === 'LOGIN' ? 'Ingresa tus credenciales para continuar' : 
             mode === 'SIGNUP' ? 'Únete a Autocontrol Fleet Manager' : 
             'Te enviaremos instrucciones a tu correo'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl flex items-center gap-3 text-sm font-bold animate-in shake duration-300">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {successMessage && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center gap-3 text-sm font-bold">
              <CheckCircle2 size={18} />
              {successMessage}
            </div>
          )}

          <div className="space-y-4">
            {mode === 'SIGNUP' && (
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-4">Nombre Completo</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-4 pl-12 pr-4 font-bold focus:ring-2 focus:ring-primary transition-all"
                    placeholder="Tu nombre"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-4">Correo Electrónico</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-4 pl-12 pr-4 font-bold focus:ring-2 focus:ring-primary transition-all"
                  placeholder="ejemplo@correo.com"
                />
              </div>
            </div>

            {mode !== 'FORGOT_PASSWORD' && (
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 ml-4">Contraseña</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-4 pl-12 pr-4 font-bold focus:ring-2 focus:ring-primary transition-all"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary/90 text-white font-black py-4 rounded-2xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>
                {mode === 'LOGIN' ? 'Iniciar Sesión' : mode === 'SIGNUP' ? 'Crear Cuenta' : 'Enviar Instrucciones'}
                <ArrowRight size={20} />
              </>
            )}
          </button>

          {mode === 'LOGIN' && (
            <button
              type="button"
              onClick={() => setMode('FORGOT_PASSWORD')}
              className="w-full text-center text-sm font-bold text-primary hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </button>
          )}
        </form>

        <div className="text-center">
          {mode === 'LOGIN' ? (
            <p className="text-slate-500 font-bold">
              ¿No tienes cuenta?{' '}
              <button onClick={() => setMode('SIGNUP')} className="text-primary hover:underline">Regístrate</button>
            </p>
          ) : (
            <button 
              onClick={() => setMode('LOGIN')} 
              className="flex items-center gap-2 mx-auto text-slate-500 font-bold hover:text-primary transition-colors"
            >
              <ChevronLeft size={20} />
              Volver al inicio de sesión
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
