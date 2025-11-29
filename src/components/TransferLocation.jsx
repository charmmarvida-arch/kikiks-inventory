import React, { useState, useEffect } from 'react';
import './TransferLocation.css';
import { useInventory } from '../context/InventoryContext';
import { Settings, Plus, X, Save, Trash2, Edit2 } from 'lucide-react';

const TransferLocation = () => {
    const {
        inventory,
        kikiksLocations,
        addKikiksLocation,
        locationSRPs,
        updateLocationSRP,
        addTransferOrder
    } = useInventory();

    // Form State
    const [selectedLocation, setSelectedLocation] = useState('');

    // Order State
    const [quantities, setQuantities] = useState({});
    const [focusedSku, setFocusedSku] = useState(null);

    // Settings Modal State
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [newLocationName, setNewLocationName] = useState('');

    // Price Editing State in Settings
    const [editingPriceLocation, setEditingPriceLocation] = useState('');
    const [tempPrices, setTempPrices] = useState({});

    const handleQuantityChange = (sku, value) => {
        const qty = parseInt(value) || 0;
        setQuantities(prev => ({ ...prev, [sku]: qty }));
    };

    const getPrice = (location, sku) => {
        if (!location) return 0;
        return locationSRPs[location]?.[sku] || 0;
    };

    const calculateTotal = () => {
        return inventory.reduce((total, item) => {
            const qty = quantities[item.sku] || 0;
            const price = getPrice(selectedLocation, item.sku);
            return total + (qty * price);
        }, 0);
    };

    const currentTotal = calculateTotal();

    const handleSettingsClick = () => {
        const password = prompt("Enter Admin Password:");
        if (password === "1234") {
            setIsSettingsOpen(true);
        } else if (password !== null) {
            alert("Incorrect Password");
        }
    };

    const handleAddLocation = (e) => {
        e.preventDefault();
        if (newLocationName) {
            addKikiksLocation(newLocationName);
            setNewLocationName('');
        }
    };

    const handlePriceChange = (sku, value) => {
        setTempPrices(prev => ({ ...prev, [sku]: value }));
    };

    const savePrices = () => {
        if (editingPriceLocation) {
            Object.entries(tempPrices).forEach(([sku, price]) => {
                updateLocationSRP(editingPriceLocation, sku, price);
            });
            alert(`Prices updated for ${editingPriceLocation}`);
            setTempPrices({});
        }
    };

    // Sort inventory: FGC -> FGP -> FGL -> FGG -> FGT
    const sortedInventory = [...inventory]
        .filter(item => {
            if (!selectedLocation) return true; // Show all if no location selected (or maybe hide? usually show all)
            // If item has specific locations defined, check if selectedLocation is allowed
            if (item.locations && item.locations.length > 0) {
                return item.locations.includes(selectedLocation);
            }
            // If no locations defined, assume visible everywhere
            return true;
        })
        .sort((a, b) => {
            const priority = { 'FGC': 1, 'FGP': 2, 'FGL': 3, 'FGG': 4, 'FGT': 5, 'FT': 5 }; // Treat FT as FGT (Tray)
            const getPrefix = (sku) => sku.split('-')[0];
            const getNumber = (sku) => parseInt(sku.split('-')[1]) || 0;

            const pA = priority[getPrefix(a.sku)] || 99;
            const pB = priority[getPrefix(b.sku)] || 99;

            if (pA !== pB) return pA - pB;

            // If same priority (category), sort by number
            return getNumber(a.sku) - getNumber(b.sku);
        });

    const handleSubmitTransfer = () => {
        if (!selectedLocation) {
            alert("Please select a location.");
            return;
        }
        if (currentTotal === 0) {
            alert("Please add items to the transfer.");
            return;
        }

        const transferData = {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            destination: selectedLocation,
            items: quantities,
            totalAmount: currentTotal,
            status: 'Pending', // Default status
            isDeducted: false
        };

        addTransferOrder(transferData);
        alert("Transfer Recorded Successfully!");
        setQuantities({});
        setSelectedLocation('');
    };

    return (
        <div className="transfer-location-container fade-in">
            {/* Header with Settings */}
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h2 className="page-title">Transfer Location (Company Owned)</h2>
                    <p className="page-subtitle">Transfer stock to other company locations</p>
                </div>
                <button onClick={handleSettingsClick} className="icon-btn" title="Manage Locations & Prices (Admin)">
                    <Settings size={24} />
                </button>
            </div>

            {/* Location Selection */}
            <div className="form-card" style={{ marginBottom: '2rem' }}>
                <div className="form-group">
                    <label>Kikiks Location</label>
                    <select
                        value={selectedLocation}
                        onChange={(e) => setSelectedLocation(e.target.value)}
                        className="premium-input"
                    >
                        <option value="">Select Location</option>
                        {kikiksLocations.map(loc => (
                            <option key={loc} value={loc}>{loc}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Transfer Table */}
            <div className="table-container">
                <table className="inventory-table">
                    <thead>
                        <tr>
                            <th>SKU</th>
                            <th>Product Description</th>
                            <th>UOM</th>
                            <th>Quantity</th>
                            <th>Price</th>
                            <th>Total Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedInventory.map((item, index) => {
                            const currentPrefix = item.sku.split('-')[0];
                            const prevPrefix = index > 0 ? sortedInventory[index - 1].sku.split('-')[0] : null;
                            const showSpacer = index > 0 && currentPrefix !== prevPrefix;

                            const price = getPrice(selectedLocation, item.sku);
                            const qty = quantities[item.sku] || 0;
                            const total = qty * price;

                            return (
                                <React.Fragment key={item.sku}>
                                    {showSpacer && (
                                        <tr>
                                            <td colSpan={6} style={{ height: '24px', border: 'none' }}></td>
                                        </tr>
                                    )}
                                    <tr>
                                        <td>{item.sku}</td>
                                        <td>{item.description}</td>
                                        <td>{item.uom}</td>
                                        <td style={{ position: 'relative' }}>
                                            <input
                                                type="number"
                                                min="0"
                                                value={quantities[item.sku] || ''}
                                                onChange={(e) => handleQuantityChange(item.sku, e.target.value)}
                                                onFocus={() => setFocusedSku(item.sku)}
                                                onBlur={() => setFocusedSku(null)}
                                                placeholder="0"
                                                className="premium-input"
                                                style={{ width: '80px', padding: '0.25rem 0.5rem' }}
                                            />
                                            {focusedSku === item.sku && (
                                                <div style={{
                                                    position: 'absolute',
                                                    top: '-35px',
                                                    left: '50%',
                                                    transform: 'translateX(-50%)',
                                                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                                    color: 'white',
                                                    padding: '4px 8px',
                                                    borderRadius: '4px',
                                                    fontSize: '0.8rem',
                                                    whiteSpace: 'nowrap',
                                                    pointerEvents: 'none',
                                                    zIndex: 10,
                                                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                                                    backdropFilter: 'blur(2px)'
                                                }}>
                                                    Stock: {item.quantity}
                                                </div>
                                            )}
                                        </td>
                                        <td>₱{price.toLocaleString()}</td>
                                        <td style={{ fontWeight: 'bold' }}>₱{total.toLocaleString()}</td>
                                    </tr>
                                </React.Fragment>
                            );
                        })}
                    </tbody>
                    <tfoot>
                        <tr style={{ backgroundColor: '#f9fafb', borderTop: '2px solid var(--border)' }}>
                            <td colSpan={5} style={{ textAlign: 'right', padding: '1.5rem', fontWeight: 'bold', fontSize: '1.1rem' }}>
                                Total Delivered Amount:
                            </td>
                            <td style={{ padding: '1.5rem', fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--primary)' }}>
                                ₱{currentTotal.toLocaleString()}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            {/* Submit Button */}
            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                    onClick={handleSubmitTransfer}
                    className="submit-btn"
                    style={{ padding: '1rem 2rem', fontSize: '1.1rem', backgroundColor: '#ea580c' }}
                >
                    Prepare Stocks
                </button>
            </div>

            {/* Settings Modal */}
            {isSettingsOpen && (
                <div className="modal-overlay" style={{ backgroundColor: '#fdfbf7', zIndex: 2000 }}>
                    <div className="modal-content" style={{ maxWidth: '1000px', height: '90vh', backgroundColor: '#fdfbf7', boxShadow: 'none', border: 'none', display: 'flex', flexDirection: 'column' }}>

                        {/* Header */}
                        <div style={{ textAlign: 'center', marginBottom: '2rem', position: 'relative', flexShrink: 0 }}>
                            <button
                                onClick={() => setIsSettingsOpen(false)}
                                style={{ position: 'absolute', right: 0, top: 0, background: 'none', border: 'none', cursor: 'pointer' }}
                            >
                                <X size={28} />
                            </button>
                            <h2 style={{ fontSize: '2rem', color: '#ea580c', fontWeight: 'bold', marginBottom: '0.5rem' }}>Location & Price Settings</h2>
                            <p style={{ color: '#6b7280' }}>Manage Kikiks locations and their price lists</p>
                        </div>

                        <div className="modal-body" style={{ padding: '0 2rem', overflowY: 'auto', flex: 1 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>

                                {/* Left Column: Location Management */}
                                <div>
                                    <div className="form-card" style={{ border: '1px solid #e5e7eb', padding: '1.5rem', marginBottom: '2rem', backgroundColor: 'white' }}>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1f2937' }}>Add Location</h3>
                                        <form onSubmit={handleAddLocation}>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <input
                                                    type="text"
                                                    value={newLocationName}
                                                    onChange={(e) => setNewLocationName(e.target.value)}
                                                    placeholder="New Location Name"
                                                    className="premium-input"
                                                    required
                                                />
                                                <button type="submit" className="submit-btn" style={{ backgroundColor: '#ea580c' }}>
                                                    <Plus size={20} />
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    <div className="form-card" style={{ border: '1px solid #e5e7eb', padding: '1.5rem', backgroundColor: 'white' }}>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1f2937' }}>Locations</h3>
                                        <ul style={{ listStyle: 'none', padding: 0 }}>
                                            {kikiksLocations.map(loc => (
                                                <li key={loc} style={{ padding: '0.75rem', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span>{loc}</span>
                                                    <button
                                                        onClick={() => setEditingPriceLocation(loc)}
                                                        className="icon-btn"
                                                        style={{ fontSize: '0.8rem', color: '#ea580c', border: '1px solid #ea580c', padding: '0.2rem 0.5rem', borderRadius: '4px' }}
                                                    >
                                                        Edit Prices
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                {/* Right Column: Price List Editor */}
                                <div>
                                    <div className="form-card" style={{ border: '1px solid #e5e7eb', padding: '1.5rem', backgroundColor: 'white', height: '100%' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                            <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#1f2937' }}>
                                                {editingPriceLocation ? `Price List: ${editingPriceLocation}` : 'Select a location to edit prices'}
                                            </h3>
                                            {editingPriceLocation && (
                                                <button onClick={savePrices} className="submit-btn" style={{ backgroundColor: '#059669', padding: '0.5rem 1rem' }}>
                                                    <Save size={16} style={{ marginRight: '0.5rem' }} /> Save Changes
                                                </button>
                                            )}
                                        </div>

                                        {editingPriceLocation ? (
                                            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                                    <thead>
                                                        <tr style={{ borderBottom: '1px solid #e5e7eb', textAlign: 'left' }}>
                                                            <th style={{ padding: '0.75rem' }}>SKU</th>
                                                            <th style={{ padding: '0.75rem' }}>Description</th>
                                                            <th style={{ padding: '0.75rem', textAlign: 'right' }}>Price (₱)</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {sortedInventory.map(item => (
                                                            <tr key={item.sku} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                                                <td style={{ padding: '0.75rem', fontSize: '0.9rem' }}>{item.sku}</td>
                                                                <td style={{ padding: '0.75rem', fontSize: '0.9rem' }}>{item.description}</td>
                                                                <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                                                                    <input
                                                                        type="number"
                                                                        value={tempPrices[item.sku] !== undefined ? tempPrices[item.sku] : (locationSRPs[editingPriceLocation]?.[item.sku] || 0)}
                                                                        onChange={(e) => handlePriceChange(item.sku, e.target.value)}
                                                                        className="premium-input"
                                                                        style={{ width: '100px', textAlign: 'right', padding: '0.25rem' }}
                                                                    />
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '200px', color: '#9ca3af' }}>
                                                Select a location from the left to edit its price list.
                                            </div>
                                        )}
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TransferLocation;
