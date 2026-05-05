import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './Layout';
import Dashboard from './pages/Dashboard';
import Settlements from './pages/Settlements';
import Solver from './pages/Solver';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/expenses" replace />} />
        <Route path="/expenses" element={<Dashboard />} />
        <Route path="/settlements" element={<Settlements />} />
        <Route path="/solver" element={<Solver />} />
      </Routes>
    </Layout>
  );
}
