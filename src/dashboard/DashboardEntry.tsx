import React from 'react';
import ReactDOM from 'react-dom/client';
import Dashboard from './Dashboard';
import './Dashboard.css';

const root = document.getElementById('dashboard-root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Dashboard />
    </React.StrictMode>
  );
}

