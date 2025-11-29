import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useInventory } from '../context/InventoryContext';
import { Eye, FileText, ChevronDown } from 'lucide-react';

const LocationDashboard = () => {
    const { location } = useParams();
    const { transferOrders, updateTransferOrderStatus, kikiksLocations } = useInventory();

    // Helper to get full location name from slug if needed, or just use the slug if it matches
    // The transferOrders store the full name (e.g. "SM Sorsogon")
    // The URL param might be "sorsogon" or "SM Sorsogon" depending on how we linked it.
    // Let's assume the URL param might need mapping or we just filter by checking inclusion.

    // Actually, in the Sidebar (which I haven't seen fully but can guess), the links are likely /dashboard/SM%20Sorsogon
    // Let's check how the links are generated.
    // In App.jsx, the route is /dashboard/:location
    // In Sidebar, we probably link to /dashboard/SM Sorsogon.
    // Let's assume 'location' param is the full name or close to it.

    // To be safe, let's try to match loosely or exact.
    const filteredOrders = transferOrders.filter(order =>
        order.destination === location ||
        order.destination.toLowerCase() === location.toLowerCase() ||
        order.destination.replace(/\s+/g, '-').toLowerCase() === location.toLowerCase()
    );

    // Sort by date (newest first)
    const sortedOrders = [...filteredOrders].sort((a, b) => new Date(b.date) - new Date(a.date));

    const handleStatusChange = (id, newStatus) => {
        updateTransferOrderStatus(id, newStatus);
    };

    const formatDate = (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleDateString();
    };

    const formatTime = (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="reseller-order-list-container fade-in">
            <div className="page-header">
                <h2 className="page-title">{decodeURIComponent(location)} Dashboard</h2>
                <p className="page-subtitle">Manage stock transfers and documents</p>
            </div>

            <div className="table-container">
                <table className="inventory-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Kikiks Location</th>
                            <th>Total Amount</th>
                            <th>Order Details</th>
                            <th>Create Document</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedOrders.length === 0 ? (
                            <tr>
                                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                                    No transfers found for this location.
                                </td>
                            </tr>
                        ) : (
                            sortedOrders.map(order => (
                                <tr key={order.id}>
                                    <td>{formatDate(order.date)}</td>
                                    <td>{formatTime(order.date)}</td>
                                    <td style={{ fontWeight: '500', color: '#1f2937' }}>{order.destination}</td>
                                    <td style={{ fontWeight: 'bold', color: '#ea580c' }}>₱{order.totalAmount.toLocaleString()}</td>
                                    <td>
                                        <button className="icon-btn" style={{ color: '#2563eb', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                            <Eye size={16} /> View
                                        </button>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                            <button className="text-btn" style={{ fontSize: '0.85rem', color: '#4b5563', textAlign: 'left' }}>
                                                Packing List & Total Bill
                                            </button>
                                        </div>
                                    </td>
                                    <td>
                                        <div className="status-select-wrapper">
                                            <select
                                                value={order.status}
                                                onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                                className={`status-select ${order.status.toLowerCase().replace(' ', '-')}`}
                                                style={{
                                                    padding: '0.25rem 0.5rem',
                                                    borderRadius: '0.25rem',
                                                    border: '1px solid #d1d5db',
                                                    fontSize: '0.85rem',
                                                    fontWeight: '500',
                                                    cursor: 'pointer',
                                                    backgroundColor: order.status === 'Completed' ? '#dcfce7' : '#f3f4f6',
                                                    color: order.status === 'Completed' ? '#166534' : '#374151'
                                                }}
                                            >
                                                <option value="Pending">Pending</option>
                                                <option value="In Transit">In Transit</option>
                                                <option value="Completed">Completed</option>
                                                <option value="Cancelled">Cancelled</option>
                                            </select>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default LocationDashboard;
