import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import './styles/theme.css';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { OAuthCallbackPage } from './features/auth/OAuthCallbackPage';
import { ChatApp } from './features/chat/ChatApp';
import { useSessionStore } from './store/session';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute() {
  const accessToken = useSessionStore((state) => state.tokens?.accessToken);
  return accessToken ? <ChatApp /> : <Navigate to="/login" replace />;
}

const router = createBrowserRouter([
  { path: '/', element: <ProtectedRoute /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/oauth/callback', element: <OAuthCallbackPage /> },
]);

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>,
);
