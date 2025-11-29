import React from 'react';
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom';
import Layout from './components/Layout';
import { InventoryProvider } from './context/InventoryContext';
import InventoryTable from './components/InventoryTable';
import StockIn from './components/StockIn';

// Placeholder components for now
const Dashboard = () => (
  <div className="card">
    <div className="card-header">
      <h2 className="card-title">Dashboard Overview</h2>
    </div>
    <p className="text-secondary">Welcome to Kikiks Inventory Management System.</p>
  </div>
);

import LocationDashboard from './components/LocationDashboard';

import TransferLocation from './components/TransferLocation';
import ResellerOrder from './components/ResellerOrder';
import ResellerOrderList from './components/ResellerOrderList';
import SettingsSku from './components/SettingsSku';
import FTFManufacturing from './components/FTFManufacturing';
import AdminKey from './components/AdminKey';

// ... (Other imports and components)

function App() {
  return (
    <InventoryProvider>
      <BrowserRouter>
        <Routes>
          {/* Public order page – no layout, no sidebar */}
          <Route path="public-order" element={<ResellerOrder />} />

          {/* All other pages use the Layout which includes sidebar */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="dashboard/ftf-manufacturing" element={<FTFManufacturing />} />
            <Route path="dashboard/:location" element={<LocationDashboard />} />
            <Route path="stock-in" element={<StockIn />} />
            <Route path="transfer" element={<TransferLocation />} />
            <Route path="reseller-order" element={<ResellerOrder />} />
            <Route path="reseller-orders-list" element={<ResellerOrderList />} />
            <Route path="settings/sku-addition" element={<SettingsSku />} />
            <Route path="settings/admin-key" element={<AdminKey />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </InventoryProvider>
  );
}


export default App;
