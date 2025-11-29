import React, { useState, useEffect } from 'react';
import { useInventory } from '../context/InventoryContext';
import { Settings, Edit2, Save, X, DollarSign } from 'lucide-react';
import { supabase } from '../supabaseClient';

// Default price map for calculating SRP
const DEFAULT_PRICE_MAP = {
    'FGC': 23,   // Cup
    'FGP': 85,   // Pint
    'FGL': 170,  // Liter
    'FGG': 680,  // Gallon
    'FGT': 0     // Tray (no SRP)
};

const PRODUCT_TYPES = [
    { key: 'FGC', label: 'Cup (FGC)' },
    { key: 'FGP', label: 'Pint (FGP)' },
    { key: 'FGL', label: 'Liter (FGL)' },
    { key: 'FGG', label: 'Gallon (FGG)' },
    { key: 'FGT', label: 'Tray (FGT)' }
];

const FTFManufacturing = () => {
    const { inventory, addStock } = useInventory();
    const [isAdminMode, setIsAdminMode] = useState(false);
    const [editingSku, setEditingSku] = useState(null);
    const [editValue, setEditValue] = useState('');
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [priceMap, setPriceMap] = useState(DEFAULT_PRICE_MAP);
    const [tempPrices, setTempPrices] = useState(DEFAULT_PRICE_MAP);
    const [isPricesLoaded, setIsPricesLoaded] = useState(false);

    // Load prices from Supabase on component mount
    useEffect(() => {
        const loadPrices = async () => {
            const { data, error } = await supabase
                .from('app_settings')
                .select('value')
                .eq('key', 'ftf_srp_prices')
                .single();

            if (error) {
                console.error('Error loading SRP prices:', error);
            } else if (data && data.value) {
                setPriceMap(data.value);
            }
            setIsPricesLoaded(true);
        };

        loadPrices();
    }, []);

    // Sort inventory: FGC -> FGP -> FGL -> FGG -> FGT
    const sortedInventory = [...inventory].sort((a, b) => {
        const priority = { 'FGC': 1, 'FGP': 2, 'FGL': 3, 'FGG': 4, 'FGT': 5 };
        const getPrefix = (sku) => sku.split('-')[0];
        const pA = priority[getPrefix(a.sku)] || 99;
        const pB = priority[getPrefix(b.sku)] || 99;
        if (pA !== pB) return pA - pB;
        return a.sku.localeCompare(b.sku);
    });

    const handleAdminClick = () => {
        if (isAdminMode) {
            setIsAdminMode(false);
        } else {
            const password = prompt("Enter Admin Password:");
            if (password === "1234") {
                setIsAdminMode(true);
            } else if (password !== null) {
                alert("Incorrect Password");
            }
        }
    };

    const handleSettingsClick = () => {
        const password = prompt("Enter Admin Password:");
        if (password === "1234") {
            setTempPrices({ ...priceMap });
            setIsSettingsOpen(true);
        } else if (password !== null) {
            alert("Incorrect Password");
        }
    };

    const handlePriceChange = (key, value) => {
        setTempPrices(prev => ({
            ...prev,
            [key]: parseInt(value) || 0
        }));
    };

    const savePrices = async () => {
        // Save to Supabase
        const { error } = await supabase
            .from('app_settings')
            .upsert({
                key: 'ftf_srp_prices',
                value: tempPrices
            }, {
                onConflict: 'key'
            });

        if (error) {
            console.error('Error saving SRP prices:', error);
            alert('Failed to save prices. Please try again.');
        } else {
            setPriceMap(tempPrices);
            setIsSettingsOpen(false);
            alert('Prices updated successfully!');
        }
    };

    const startEdit = (item) => {
        setEditingSku(item.sku);
        setEditValue(item.quantity.toString());
    };

    const cancelEdit = () => {
        setEditingSku(null);
        setEditValue('');
    };

    const saveEdit = async (sku, currentQty) => {
        const newQty = parseInt(editValue) || 0;
        const difference = newQty - currentQty;

        if (difference !== 0) {
            await addStock(sku, difference);
        }

        setEditingSku(null);
        setEditValue('');
    };

    const getSRP = (sku) => {
        const prefix = sku.split('-')[0];
        return priceMap[prefix] || 0;
    };

    return (
        <div className="reseller-order-list-container fade-in">
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h2 className="page-title">FTF Manufacturing</h2>
                    <p className="page-subtitle">Current inventory at the manufacturing facility</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        onClick={handleSettingsClick}
                        className="icon-btn"
                        title="Price Settings"
                        style={{
                            backgroundColor: '#059669',
                            color: 'white'
                        }}
                    >
                        <DollarSign size={24} />
                    </button>
                    <button
                        onClick={handleAdminClick}
                        className="icon-btn"
                        title={isAdminMode ? "Exit Admin Mode" : "Admin Mode"}
                        style={{
                            backgroundColor: isAdminMode ? '#ea580c' : 'transparent',
                            color: isAdminMode ? 'white' : 'inherit'
                        }}
                    >
                        <Settings size={24} />
                    </button>
                </div>
            </div>

            <div className="table-container">
                <table className="inventory-table">
                    <thead>
                        <tr>
                            <th>SKU</th>
                            <th>Product Description</th>
                            <th>UOM</th>
                            <th>Current Stock</th>
                            {isAdminMode && (
                                <>
                                    <th>SRP</th>
                                    <th>Total Cost</th>
                                    <th>Actions</th>
                                </>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {sortedInventory.map((item, index) => {
                            const currentPrefix = item.sku.split('-')[0];
                            const prevPrefix = index > 0 ? sortedInventory[index - 1].sku.split('-')[0] : null;
                            const showSpacer = index > 0 && currentPrefix !== prevPrefix;
                            const srp = getSRP(item.sku);
                            const totalCost = srp * item.quantity;
                            const isEditing = editingSku === item.sku;

                            return (
                                <React.Fragment key={item.sku}>
                                    {showSpacer && (
                                        <tr className="spacer-row">
                                            <td colSpan={isAdminMode ? 7 : 4} style={{ height: '24px', backgroundColor: 'var(--bg-main)', border: 'none' }}></td>
                                        </tr>
                                    )}
                                    <tr>
                                        <td style={{ fontWeight: '500' }}>{item.sku}</td>
                                        <td>{item.description}</td>
                                        <td>{item.uom}</td>
                                        <td style={{
                                            fontWeight: 'bold',
                                            color: item.quantity > 0 ? '#059669' : '#dc2626',
                                            fontSize: '1.05rem'
                                        }}>
                                            {isEditing ? (
                                                <input
                                                    type="number"
                                                    value={editValue}
                                                    onChange={(e) => setEditValue(e.target.value)}
                                                    className="premium-input"
                                                    style={{ width: '100px', padding: '0.25rem 0.5rem' }}
                                                    autoFocus
                                                />
                                            ) : (
                                                item.quantity.toLocaleString()
                                            )}
                                        </td>
                                        {isAdminMode && (
                                            <>
                                                <td style={{ fontWeight: '500' }}>
                                                    {srp > 0 ? `₱${srp.toLocaleString()}` : '-'}
                                                </td>
                                                <td style={{ fontWeight: 'bold', color: '#ea580c' }}>
                                                    {totalCost > 0 ? `₱${totalCost.toLocaleString()}` : '-'}
                                                </td>
                                                <td>
                                                    {isEditing ? (
                                                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                                            <button
                                                                onClick={() => saveEdit(item.sku, item.quantity)}
                                                                className="icon-btn"
                                                                style={{ color: '#059669', padding: '0.25rem' }}
                                                                title="Save"
                                                            >
                                                                <Save size={18} />
                                                            </button>
                                                            <button
                                                                onClick={cancelEdit}
                                                                className="icon-btn"
                                                                style={{ color: '#dc2626', padding: '0.25rem' }}
                                                                title="Cancel"
                                                            >
                                                                <X size={18} />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => startEdit(item)}
                                                            className="icon-btn"
                                                            style={{ color: '#2563eb', padding: '0.25rem' }}
                                                            title="Edit Stock"
                                                        >
                                                            <Edit2 size={18} />
                                                        </button>
                                                    )}
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                </React.Fragment>
                            );
                        })}
                    </tbody>
                    {isAdminMode && (
                        <tfoot>
                            <tr style={{ backgroundColor: '#f9fafb', borderTop: '2px solid var(--border)' }}>
                                <td colSpan={5} style={{ textAlign: 'right', padding: '1rem', fontWeight: 'bold', fontSize: '1.1rem' }}>
                                    Total Stock Cost:
                                </td>
                                <td style={{ padding: '1rem', fontWeight: 'bold', fontSize: '1.2rem', color: '#059669' }}>
                                    ₱{sortedInventory.reduce((total, item) => {
                                        const srp = getSRP(item.sku);
                                        return total + (srp * item.quantity);
                                    }, 0).toLocaleString()}
                                </td>
                                <td></td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>

            {/* Price Settings Modal */}
            {isSettingsOpen && (
                <div className="modal-overlay" style={{ backgroundColor: '#fdfbf7', zIndex: 2000 }}>
                    <div className="modal-content" style={{ maxWidth: '500px', backgroundColor: '#fdfbf7', boxShadow: 'none', border: 'none' }}>
                        <div style={{ textAlign: 'center', marginBottom: '2rem', position: 'relative' }}>
                            <button
                                onClick={() => setIsSettingsOpen(false)}
                                style={{ position: 'absolute', right: 0, top: 0, background: 'none', border: 'none', cursor: 'pointer' }}
                            >
                                <X size={28} />
                            </button>
                            <h2 style={{ fontSize: '2rem', color: '#ea580c', fontWeight: 'bold', marginBottom: '0.5rem' }}>SRP Price Settings</h2>
                            <p style={{ color: '#6b7280' }}>Adjust suggested retail prices per product type</p>
                        </div>

                        <div className="modal-body" style={{ padding: '0 2rem' }}>
                            <div className="form-card" style={{ border: '1px solid #e5e7eb', padding: '1.5rem', backgroundColor: 'white' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {PRODUCT_TYPES.map(({ key, label }) => (
                                        <div key={key} className="form-group" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f3f4f6', paddingBottom: '0.75rem' }}>
                                            <label style={{ marginBottom: 0, flex: 1, fontSize: '0.95rem', fontWeight: '500' }}>{label}</label>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <span style={{ color: '#6b7280', fontWeight: 'bold' }}>₱</span>
                                                <input
                                                    type="number"
                                                    value={tempPrices[key] || 0}
                                                    onChange={(e) => handlePriceChange(key, e.target.value)}
                                                    className="premium-input"
                                                    style={{ width: '100px', textAlign: 'right', padding: '0.4rem', backgroundColor: '#fdfbf7' }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
                                    <button
                                        onClick={savePrices}
                                        className="submit-btn"
                                        style={{ flex: 1, backgroundColor: '#059669', justifyContent: 'center' }}
                                    >
                                        <Save size={20} style={{ marginRight: '0.5rem' }} />
                                        Save Prices
                                    </button>
                                    <button
                                        onClick={() => setIsSettingsOpen(false)}
                                        className="icon-btn"
                                        style={{ flex: 1, border: '1px solid #ccc', justifyContent: 'center' }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FTFManufacturing;
