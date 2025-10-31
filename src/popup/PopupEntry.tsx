import React from 'react';
import ReactDOM from 'react-dom/client';
import Popup from './Popup';
import './Popup.css';

const root = document.getElementById('popup-root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <Popup />
    </React.StrictMode>
  );
}

