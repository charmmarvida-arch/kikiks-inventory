import React, { useState, useEffect } from 'react';
import { useInventory } from '../context/InventoryContext';
import { supabase } from '../supabaseClient';
import { Settings, Plus, X, Save, Trash2, Edit2 } from 'lucide-react';

const LOCATION_OPTIONS = [
    'Sorsogon City',
    'Within Sorsogon City (Juban, Matnog, Bulusan)',
    'Legazpi City',
    'Naga',
    'Daet',
    'Special Arrangement'
];

const DEFAULT_THRESHOLDS = {
    'Sorsogon City': 2000,
    'Within Sorsogon City (Juban, Matnog, Bulusan)': 3000,
    'Legazpi City': 5000,
    'Naga': 0,
    'Daet': 0,
    'Special Arrangement': 0
};

const PRICE_MAP = {
    'FGC': 23,   // Cup
    'FGP': 85,   // Pint
    'FGL': 170,  // Liter
    'FGG': 680   // Gallon
};

const ResellerOrder = () => {
    const { inventory, resellers, addReseller, updateReseller, deleteReseller, addResellerOrder } = useInventory();

    // Form State
    const [selectedResellerId, setSelectedResellerId] = useState('');
    const [address, setAddress] = useState('');
    const [resellerLocation, setResellerLocation] = useState('');

    // Order State
    const [quantities, setQuantities] = useState({});
    const [focusedSku, setFocusedSku] = useState(null);

    // Settings Modal State
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [newResellerName, setNewResellerName] = useState('');
    const [newResellerLocation, setNewResellerLocation] = useState(LOCATION_OPTIONS[0]);
    const [editingReseller, setEditingReseller] = useState(null);

    // Threshold State - Load from Supabase
    const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);
    const [isThresholdsLoaded, setIsThresholdsLoaded] = useState(false);

    // Load thresholds from Supabase on component mount
    useEffect(() => {
        const loadThresholds = async () => {
            const { data, error } = await supabase
                .from('app_settings')
                .select('value')
                .eq('key', 'min_order_thresholds')
                .single();

            if (error) {
                console.error('Error loading thresholds:', error);
            } else if (data && data.value) {
                setThresholds(data.value);
            }
            setIsThresholdsLoaded(true);
        };

        loadThresholds();
    }, []);

    // Save thresholds to Supabase whenever they change
    useEffect(() => {
        // Only save if thresholds have been loaded first (to avoid saving default values on init)
        if (!isThresholdsLoaded) return;

        const saveThresholds = async () => {
            const { error } = await supabase
                .from('app_settings')
                .update({ value: thresholds })
                .eq('key', 'min_order_thresholds');

            if (error) {
                console.error('Error saving thresholds:', error);
            }
        };

        saveThresholds();
    }, [thresholds, isThresholdsLoaded]);

    // Update location when reseller changes
    useEffect(() => {
        if (selectedResellerId) {
            const reseller = resellers.find(r => r.id === selectedResellerId);
            if (reseller) {
                setResellerLocation(reseller.location);
            }
        } else {
            setResellerLocation('');
        }
    }, [selectedResellerId, resellers]);

    const handleQuantityChange = (sku, value) => {
        const qty = parseInt(value) || 0;
        setQuantities(prev => ({ ...prev, [sku]: qty }));
    };

    const calculateTotal = () => {
        return inventory.reduce((total, item) => {
            const qty = quantities[item.sku] || 0;
            const prefix = item.sku.split('-')[0];
            const price = PRICE_MAP[prefix] || 0;
            return total + (qty * price);
        }, 0);
    };

    const currentTotal = calculateTotal();
    const currentMinOrder = resellerLocation ? (thresholds[resellerLocation] || 0) : 0;
    const isBelowMinimum = currentTotal < currentMinOrder;

    const handleSettingsClick = () => {
        const password = prompt("Enter Admin Password:");
        if (password === "1234") {
            setIsSettingsOpen(true);
        } else if (password !== null) {
            alert("Incorrect Password");
        }
    };

    const handleAddReseller = (e) => {
        e.preventDefault();
        if (newResellerName && newResellerLocation) {
            addReseller({
                id: Date.now().toString(),
                name: newResellerName,
                location: newResellerLocation
            });
            setNewResellerName('');
            setNewResellerLocation(LOCATION_OPTIONS[0]);
        }
    };

    const handleUpdateReseller = (e) => {
        e.preventDefault();
        if (editingReseller && newResellerName && newResellerLocation) {
            updateReseller(editingReseller.id, {
                name: newResellerName,
                location: newResellerLocation
            });
            setEditingReseller(null);
            setNewResellerName('');
            setNewResellerLocation(LOCATION_OPTIONS[0]);
        }
    };

    const startEdit = (reseller) => {
        setEditingReseller(reseller);
        setNewResellerName(reseller.name);
        setNewResellerLocation(reseller.location);
    };

    const cancelEdit = () => {
        setEditingReseller(null);
        setNewResellerName('');
        setNewResellerLocation(LOCATION_OPTIONS[0]);
    };

    const handleThresholdChange = (location, value) => {
        setThresholds(prev => ({
            ...prev,
            [location]: parseInt(value) || 0
        }));
    };

    // Sort inventory: FGC -> FGP -> FGL -> FGG
    const sortedInventory = [...inventory].sort((a, b) => {
        const priority = { 'FGC': 1, 'FGP': 2, 'FGL': 3, 'FGG': 4 };
        const getPrefix = (sku) => sku.split('-')[0];
        const pA = priority[getPrefix(a.sku)] || 99;
        const pB = priority[getPrefix(b.sku)] || 99;
        if (pA !== pB) return pA - pB;
        return a.sku.localeCompare(b.sku);
    });

    const handleSubmitOrder = () => {
        if (!selectedResellerId) {
            alert("Please select a reseller.");
            return;
        }
        if (currentTotal === 0) {
            alert("Please add items to the order.");
            return;
        }
        if (isBelowMinimum) {
            alert("Failure to meet minimum order for free delivery");
            return;
        }

        const reseller = resellers.find(r => r.id === selectedResellerId);

        const newOrder = {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            resellerId: selectedResellerId,
            resellerName: reseller ? reseller.name : 'Unknown',
            location: resellerLocation,
            address: address,
            items: quantities,
            totalAmount: currentTotal,
            status: 'Unread',
            isDeducted: false
        };

        addResellerOrder(newOrder);

        alert("Order Submitted Successfully!");
        setQuantities({});
        setSelectedResellerId('');
        setAddress('');
    };

    return (
        <div className="reseller-order-container fade-in">
            {/* Header with Settings */}
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h2 className="page-title">Reseller Order Form</h2>
                    <p className="page-subtitle">Create new orders for resellers</p>
                </div>
                <button onClick={handleSettingsClick} className="icon-btn" title="Manage Resellers (Admin)">
                    <Settings size={24} />
                </button>
            </div>

            {/* Order Info Form */}
            <div className="form-card" style={{ marginBottom: '2rem' }}>
                <div className="form-grid three-cols">
                    <div className="form-group">
                        <label>Reseller Name</label>
                        <select
                            value={selectedResellerId}
                            onChange={(e) => setSelectedResellerId(e.target.value)}
                            className="premium-input"
                        >
                            <option value="">Select Reseller</option>
                            {resellers.map(r => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Address</label>
                        <input
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Enter delivery address"
                            className="premium-input"
                        />
                    </div>

                    <div className="form-group">
                        <label>Reseller Location</label>
                        <div className="read-only-field premium-input" style={{ backgroundColor: '#f3f4f6' }}>
                            {resellerLocation || 'Auto-generated'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Order Table */}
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
                            const price = PRICE_MAP[currentPrefix] || 0;
                            const qty = quantities[item.sku] || 0;
                            const total = qty * price;

                            return (
                                <React.Fragment key={item.sku}>
                                    {showSpacer && (
                                        <tr className="spacer-row">
                                            <td colSpan={6} style={{ height: '24px', backgroundColor: 'var(--bg-main)', border: 'none' }}></td>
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
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                                    <span>Total Order Bill:</span>
                                    {resellerLocation && currentMinOrder > 0 && (
                                        <span style={{ fontSize: '0.9rem', color: isBelowMinimum ? '#dc2626' : '#059669', marginTop: '0.25rem' }}>
                                            {isBelowMinimum
                                                ? `Minimum order for ${resellerLocation} is ₱${currentMinOrder.toLocaleString()}`
                                                : `Minimum order of ₱${currentMinOrder.toLocaleString()} met`}
                                        </span>
                                    )}
                                </div>
                            </td>
                            <td style={{ padding: '1.5rem', fontWeight: 'bold', fontSize: '1.2rem', color: isBelowMinimum ? '#dc2626' : 'var(--primary)' }}>
                                ₱{currentTotal.toLocaleString()}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            {/* Submit Button */}
            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                    onClick={handleSubmitOrder}
                    className="submit-btn"
                    style={{ padding: '1rem 2rem', fontSize: '1.1rem', backgroundColor: '#ea580c' }}
                >
                    Submit Order
                </button>
            </div>

            {/* Reseller Management Overlay */}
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
                            <h2 style={{ fontSize: '2rem', color: '#ea580c', fontWeight: 'bold', marginBottom: '0.5rem' }}>Reseller Management</h2>
                            <p style={{ color: '#6b7280' }}>Add and manage reseller information & settings</p>
                        </div>

                        <div className="modal-body" style={{ padding: '0 2rem', overflowY: 'auto', flex: 1 }}>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>

                                {/* Left Column: Reseller List */}
                                <div>
                                    {/* Add/Edit Section */}
                                    <div className="form-card" style={{ border: '1px solid #e5e7eb', padding: '1.5rem', marginBottom: '2rem', backgroundColor: 'white' }}>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1f2937' }}>
                                            {editingReseller ? 'Edit Reseller' : 'Add New Reseller'}
                                        </h3>
                                        <form onSubmit={editingReseller ? handleUpdateReseller : handleAddReseller}>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                                <div className="form-group">
                                                    <label>Reseller Name</label>
                                                    <input
                                                        type="text"
                                                        value={newResellerName}
                                                        onChange={(e) => setNewResellerName(e.target.value)}
                                                        required
                                                        className="premium-input"
                                                        placeholder="Enter reseller name"
                                                        style={{ backgroundColor: '#fdfbf7' }}
                                                    />
                                                </div>
                                                <div className="form-group">
                                                    <label>Location</label>
                                                    <select
                                                        value={newResellerLocation}
                                                        onChange={(e) => setNewResellerLocation(e.target.value)}
                                                        className="premium-input"
                                                        style={{ backgroundColor: '#fdfbf7' }}
                                                    >
                                                        {LOCATION_OPTIONS.map(opt => (
                                                            <option key={opt} value={opt}>{opt}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                                    <button
                                                        type="submit"
                                                        className="submit-btn"
                                                        style={{ flex: 1, backgroundColor: '#ea580c', justifyContent: 'center' }}
                                                    >
                                                        {editingReseller ? 'Update' : '+ Add Reseller'}
                                                    </button>
                                                    {editingReseller && (
                                                        <button
                                                            type="button"
                                                            onClick={cancelEdit}
                                                            className="icon-btn"
                                                            style={{ border: '1px solid #ccc' }}
                                                        >
                                                            <X size={20} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </form>
                                    </div>

                                    {/* Existing Resellers Table */}
                                    <div className="form-card" style={{ border: '1px solid #e5e7eb', padding: '1.5rem', backgroundColor: 'white' }}>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1f2937' }}>Existing Resellers</h3>

                                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                                <thead>
                                                    <tr style={{ borderBottom: '1px solid #e5e7eb', textAlign: 'left' }}>
                                                        <th style={{ padding: '0.75rem', color: '#4b5563', fontWeight: '600', fontSize: '0.9rem' }}>Name</th>
                                                        <th style={{ padding: '0.75rem', color: '#4b5563', fontWeight: '600', fontSize: '0.9rem' }}>Location</th>
                                                        <th style={{ padding: '0.75rem', color: '#4b5563', fontWeight: '600', textAlign: 'right', fontSize: '0.9rem' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {resellers.length === 0 ? (
                                                        <tr>
                                                            <td colSpan={3} style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>No resellers found.</td>
                                                        </tr>
                                                    ) : (
                                                        resellers.map(r => (
                                                            <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                                                <td style={{ padding: '0.75rem', color: '#1f2937', fontSize: '0.9rem' }}>{r.name}</td>
                                                                <td style={{ padding: '0.75rem', color: '#1f2937', fontSize: '0.9rem' }}>{r.location}</td>
                                                                <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                                                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                                        <button
                                                                            onClick={() => startEdit(r)}
                                                                            style={{ padding: '0.25rem', color: '#4b5563', background: 'none', border: 'none', cursor: 'pointer' }}
                                                                            title="Edit"
                                                                        >
                                                                            <Edit2 size={16} />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => {
                                                                                if (confirm('Are you sure you want to delete this reseller?')) {
                                                                                    deleteReseller(r.id);
                                                                                }
                                                                            }}
                                                                            style={{ padding: '0.25rem', color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer' }}
                                                                            title="Delete"
                                                                        >
                                                                            <Trash2 size={16} />
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Column: Minimum Order Settings */}
                                <div>
                                    <div className="form-card" style={{ border: '1px solid #e5e7eb', padding: '1.5rem', backgroundColor: 'white', height: '100%' }}>
                                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1f2937' }}>Minimum Order Settings</h3>
                                        <p style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '1.5rem' }}>
                                            Set the minimum order amount (₱) required for each location.
                                        </p>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                            {LOCATION_OPTIONS.map(location => (
                                                <div key={location} className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f3f4f6', paddingBottom: '0.75rem' }}>
                                                    <label style={{ marginBottom: 0, flex: 1, fontSize: '0.95rem' }}>{location}</label>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                        <span style={{ color: '#6b7280', fontWeight: 'bold' }}>₱</span>
                                                        <input
                                                            type="number"
                                                            value={thresholds[location] || 0}
                                                            onChange={(e) => handleThresholdChange(location, e.target.value)}
                                                            className="premium-input"
                                                            style={{ width: '100px', textAlign: 'right', padding: '0.4rem' }}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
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

export default ResellerOrder;
