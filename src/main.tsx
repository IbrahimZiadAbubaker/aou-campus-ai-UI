/**
 * AOU AI Campus Assistant — file purpose
 * React entry point. Mounts App inside AuthProvider so every screen can read
 * the Supabase session and the application profile.
 */

import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './lib/auth.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <App />
  </AuthProvider>
);
