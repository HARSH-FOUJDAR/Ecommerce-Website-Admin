import React from 'react';
import ReactDOM from 'react-dom/client';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './styles/base.css';
import AdminApp from './admin/AdminApp';
import { ToastProvider } from './components/Toast';
import { RouterProvider } from './router';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider>
      <ToastProvider>
        <AdminApp />
      </ToastProvider>
    </RouterProvider>
  </React.StrictMode>
);
