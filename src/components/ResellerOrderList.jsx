import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';
import { Eye, X } from 'lucide-react';
import { generatePackingList, generateCOA } from '../utils/pdfGenerator';

const ResellerOrderList = () => {
    const { resellerOrders, updateResellerOrderStatus, inventory } = useInventory();
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [showCOAModal, setShowCOAModal] = useState(false);
    const [selectedCOAOrder, setSelectedCOAOrder] = useState(null);
    const [bestBeforeDates, setBestBeforeDates] = useState({});

    const handleStatusChange = (id, newStatus) => {
        updateResellerOrderStatus(id, newStatus);
    };

    const getProductDescription = (sku) => {
        const item = inventory.find(i => i.sku === sku);
        return item ? item.description : sku;
    };

    const handleOpenCOAModal = (order) => {
        setSelectedCOAOrder(order);
        // Initialize best before dates with empty strings
        const initialDates = {};
        Object.keys(order.items).forEach(sku => {
            if (order.items[sku] > 0) {
                initialDates[sku] = '';
            }
        });
        setBestBeforeDates(initialDates);
        setShowCOAModal(true);
    };

    const handleDateChange = (sku, date) => {
        setBestBeforeDates(prev => ({
            ...prev,
            [sku]: date
        }));
    };

    const handleGenerateCOA = async () => {
        if (selectedCOAOrder) {
            try {
                console.log('Starting COA generation...');
                await generateCOA(selectedCOAOrder, bestBeforeDates, inventory);
                console.log('COA generation completed!');
                setShowCOAModal(false);
            } catch (error) {
                console.error('Error generating COA:', error);
                alert('Error generating COA: ' + error.message);
            }
        }
    };

    return (
        <div className="reseller-order-list-container fade-in">
            <div className="page-header" style={{ marginBottom: '2rem' }}>
                <h2 className="page-title">Reseller Orders List</h2>
                <p className="page-subtitle">Manage and track reseller orders</p>
            </div>

            <div className="table-container">
                <table className="inventory-table">
                    <thead>
                        <tr>
                            <th rowSpan="2">Date</th>
                            <th rowSpan="2">Time</th>
                            <th rowSpan="2">Reseller Name</th>
                            <th rowSpan="2">Location</th>
                            <th rowSpan="2">Total Amount</th>
                            <th rowSpan="2">Order Details</th>
                            <th colSpan="2" style={{ textAlign: 'center', borderBottom: '1px solid var(--border)' }}>Create Document</th>
                            <th rowSpan="2">Status</th>
                        </tr>
                        <tr>
                            <th style={{ fontSize: '0.85rem', padding: '0.5rem' }}>Packing List & Total Bill</th>
                            <th style={{ fontSize: '0.85rem', padding: '0.5rem' }}>COA</th>
                        </tr>
                    </thead>
                    <tbody>
                        {resellerOrders.length === 0 ? (
                            <tr>
                                <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#9ca3af' }}>
                                    No orders found.
                                </td>
                            </tr>
                        ) : (
                            resellerOrders.map(order => (
                                <tr key={order.id}>
                                    <td>{new Date(order.date).toLocaleDateString()}</td>
                                    <td>{new Date(order.date).toLocaleTimeString()}</td>
                                    <td>{order.resellerName}</td>
                                    <td>{order.location}</td>
                                    <td style={{ fontWeight: 'bold' }}>₱{order.totalAmount.toLocaleString()}</td>
                                    <td style={{ textAlign: 'center' }}>
                                        <button
                                            onClick={() => setSelectedOrder(order)}
                                            className="icon-btn"
                                            title="View Details"
                                            style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                                        >
                                            <Eye size={20} /> View
                                        </button>
                                    </td>
                                    {/* Create Document Columns */}
                                    <td style={{ textAlign: 'center' }}>
                                        <button
                                            className="text-btn"
                                            style={{ fontSize: '0.85rem', color: 'var(--primary)', textDecoration: 'underline', cursor: 'pointer', background: 'none', border: 'none' }}
                                            onClick={() => generatePackingList(order, inventory)}
                                        >
                                            Create
                                        </button>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        <button
                                            className="text-btn"
                                            style={{ fontSize: '0.85rem', color: 'var(--primary)', textDecoration: 'underline', cursor: 'pointer', background: 'none', border: 'none' }}
                                            onClick={() => handleOpenCOAModal(order)}
                                        >
                                            Create
                                        </button>
                                    </td>
                                    <td>
                                        <select
                                            value={order.status}
                                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                                            className="premium-input"
                                            style={{
                                                padding: '0.25rem',
                                                fontSize: '0.9rem',
                                                backgroundColor:
                                                    order.status === 'Completed' ? '#dcfce7' :
                                                        order.status === 'Processing' ? '#fef9c3' :
                                                            '#f3f4f6',
                                                color:
                                                    order.status === 'Completed' ? '#166534' :
                                                        order.status === 'Processing' ? '#854d0e' :
                                                            '#374151',
                                                border: '1px solid transparent'
                                            }}
                                        >
                                            <option value="Unread">Unread</option>
                                            <option value="Read">Read</option>
                                            <option value="Processing">Processing</option>
                                            <option value="Completed">Completed</option>
                                        </select>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
                        <div className="modal-header">
                            <h3 className="modal-title">Order Details</h3>
                            <button className="close-btn" onClick={() => setSelectedOrder(null)}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                                <div>
                                    <label style={{ fontSize: '0.85rem', color: '#6b7280' }}>Reseller</label>
                                    <div style={{ fontWeight: 'bold' }}>{selectedOrder.resellerName}</div>
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.85rem', color: '#6b7280' }}>Location</label>
                                    <div style={{ fontWeight: 'bold' }}>{selectedOrder.location}</div>
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.85rem', color: '#6b7280' }}>Date</label>
                                    <div>{new Date(selectedOrder.date).toLocaleString()}</div>
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.85rem', color: '#6b7280' }}>Address</label>
                                    <div>{selectedOrder.address || 'N/A'}</div>
                                </div>
                            </div>

                            <h4 style={{ marginBottom: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem' }}>Items</h4>
                            <table style={{ width: '100%', marginBottom: '1.5rem' }}>
                                <thead>
                                    <tr style={{ textAlign: 'left', fontSize: '0.9rem', color: '#6b7280' }}>
                                        <th style={{ paddingBottom: '0.5rem' }}>Product</th>
                                        <th style={{ paddingBottom: '0.5rem', textAlign: 'right' }}>Qty</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Object.entries(selectedOrder.items).map(([sku, qty]) => {
                                        if (qty === 0) return null;
                                        return (
                                            <tr key={sku}>
                                                <td style={{ padding: '0.25rem 0' }}>{getProductDescription(sku)}</td>
                                                <td style={{ padding: '0.25rem 0', textAlign: 'right', fontWeight: 'bold' }}>{qty}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '2px solid #e5e7eb', paddingTop: '1rem' }}>
                                <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>Total Amount</span>
                                <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#ea580c' }}>₱{selectedOrder.totalAmount.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* COA Input Modal */}
            {showCOAModal && selectedCOAOrder && (
                <div className="modal-overlay" onClick={() => setShowCOAModal(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
                        <div className="modal-header">
                            <h3 className="modal-title">Generate COA</h3>
                            <button className="close-btn" onClick={() => setShowCOAModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <p style={{ marginBottom: '1rem', fontSize: '0.9rem', color: '#6b7280' }}>
                                Please enter the Best Before Date for each item. The Production Date will be automatically calculated (3 months prior).
                            </p>
                            <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '1.5rem' }}>
                                <table style={{ width: '100%' }}>
                                    <thead>
                                        <tr style={{ textAlign: 'left', fontSize: '0.9rem', color: '#6b7280' }}>
                                            <th style={{ paddingBottom: '0.5rem' }}>Product</th>
                                            <th style={{ paddingBottom: '0.5rem' }}>Best Before Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {Object.entries(selectedCOAOrder.items).map(([sku, qty]) => {
                                            if (qty > 0) {
                                                return (
                                                    <tr key={sku}>
                                                        <td style={{ padding: '0.5rem 0' }}>{getProductDescription(sku)}</td>
                                                        <td style={{ padding: '0.5rem 0' }}>
                                                            <input
                                                                type="date"
                                                                className="premium-input"
                                                                value={bestBeforeDates[sku] || ''}
                                                                onChange={(e) => handleDateChange(sku, e.target.value)}
                                                                style={{ width: '100%' }}
                                                            />
                                                        </td>
                                                    </tr>
                                                );
                                            }
                                            return null;
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                                <button
                                    className="secondary-btn"
                                    onClick={() => setShowCOAModal(false)}
                                    style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid #d1d5db', background: 'white', cursor: 'pointer' }}
                                >
                                    Cancel
                                </button>
                                <button
                                    className="primary-btn"
                                    onClick={handleGenerateCOA}
                                    style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', background: 'var(--primary)', color: 'white', border: 'none', cursor: 'pointer' }}
                                >
                                    Generate PDF
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ResellerOrderList;
