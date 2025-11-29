import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, ArrowRightLeft, ChevronDown, ShoppingCart, Settings } from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const [isStockMovementOpen, setIsStockMovementOpen] = useState(true);
  const [isDashboardOpen, setIsDashboardOpen] = useState(true);
  const [isResellerOrdersOpen, setIsResellerOrdersOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);

  const toggleStockMovement = () => {
    setIsStockMovementOpen(!isStockMovementOpen);
  };

  const toggleDashboard = () => {
    setIsDashboardOpen(!isDashboardOpen);
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="brand-logo">
          <Package size={28} strokeWidth={2.5} />
          <span>Kikiks Inventory</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-item">
          <div
            className="nav-link"
            onClick={toggleDashboard}
            style={{ cursor: 'pointer' }}
          >
            <span className="nav-icon"><LayoutDashboard size={20} /></span>
            Dashboard
            <ChevronDown size={16} className={`nav-arrow ${isDashboardOpen ? 'open' : ''}`} />
          </div>

          <div className={`submenu ${isDashboardOpen ? 'open' : ''}`}>
            <NavLink to="/" className="submenu-item" end onClick={onClose}>
              <span>Overview</span>
            </NavLink>
            <NavLink to="/dashboard/ftf-manufacturing" className="submenu-item" onClick={onClose}>
              <span>FTF Manufacturing</span>
            </NavLink>
            <NavLink to="/dashboard/sorsogon" className="submenu-item" onClick={onClose}>
              <span>SM Sorsogon</span>
            </NavLink>
            <NavLink to="/dashboard/legazpi" className="submenu-item" onClick={onClose}>
              <span>SM Legazpi</span>
            </NavLink>
            <NavLink to="/dashboard/legazpi-storage" className="submenu-item" onClick={onClose}>
              <span>Legazpi Storage</span>
            </NavLink>
            <NavLink to="/dashboard/daet" className="submenu-item" onClick={onClose}>
              <span>SM Daet</span>
            </NavLink>
          </div>
        </div>

        <div className="nav-item">
          <div
            className="nav-link"
            onClick={toggleStockMovement}
            style={{ cursor: 'pointer' }}
          >
            <span className="nav-icon"><ArrowRightLeft size={20} /></span>
            Stock Movement
            <ChevronDown size={16} className={`nav-arrow ${isStockMovementOpen ? 'open' : ''}`} />
          </div>

          <div className={`submenu ${isStockMovementOpen ? 'open' : ''}`}>
            <NavLink to="/stock-in" className="submenu-item" onClick={onClose}>
              <span>Stock In</span>
            </NavLink>
            <NavLink to="/transfer" className="submenu-item" onClick={onClose}>
              <span>Transfer Location (Company Owned)</span>
            </NavLink>
          </div>
        </div>

        <div className="nav-item">
          <div
            className="nav-link"
            onClick={() => setIsResellerOrdersOpen(!isResellerOrdersOpen)}
            style={{ cursor: 'pointer' }}
          >
            <span className="nav-icon"><ShoppingCart size={20} /></span>
            Reseller Orders
            <ChevronDown size={16} className={`nav-arrow ${isResellerOrdersOpen ? 'open' : ''}`} />
          </div>

          <div className={`submenu ${isResellerOrdersOpen ? 'open' : ''}`}>
            <NavLink to="/reseller-order" className="submenu-item" onClick={onClose}>
              <span>Create Order</span>
            </NavLink>
            <NavLink to="/reseller-orders-list" className="submenu-item" onClick={onClose}>
              <span>Order List</span>
            </NavLink>
          </div>
        </div>
        <div className="nav-item">
          <div
            className="nav-link"
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            style={{ cursor: 'pointer' }}
          >
            <span className="nav-icon"><Settings size={20} /></span>
            Settings
            <ChevronDown size={16} className={`nav-arrow ${isSettingsOpen ? 'open' : ''}`} />
          </div>

          <div className={`submenu ${isSettingsOpen ? 'open' : ''}`}>
            <NavLink to="/settings/sku-addition" className="submenu-item" onClick={onClose}>
              <span>SKU Addition</span>
            </NavLink>
            <NavLink to="/settings/admin-key" className="submenu-item" onClick={onClose}>
              <span>Admin Key</span>
            </NavLink>
          </div>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
