import React, { useState } from 'react';
import { useInventory } from '../context/InventoryContext';
import { Save, CheckSquare, Square, Edit2, Trash2, X } from 'lucide-react';
import './SettingsSku.css';

const SettingsSku = () => {
    const { inventory, kikiksLocations, addSku, updateSku, deleteSku } = useInventory();

    const [sku, setSku] = useState('');
    const [description, setDescription] = useState('');
    const [uom, setUom] = useState('PCS');
    const [selectedLocations, setSelectedLocations] = useState([...kikiksLocations]); // Default to all

    // Edit State
    const [isEditing, setIsEditing] = useState(false);
    const [originalSku, setOriginalSku] = useState(null);

    const toggleLocation = (loc) => {
        if (selectedLocations.includes(loc)) {
            setSelectedLocations(selectedLocations.filter(l => l !== loc));
        } else {
            setSelectedLocations([...selectedLocations, loc]);
        }
    };

    const toggleAll = () => {
        if (selectedLocations.length === kikiksLocations.length) {
            setSelectedLocations([]);
        } else {
            setSelectedLocations([...kikiksLocations]);
        }
    };

    const handleEdit = (item) => {
        setIsEditing(true);
        setOriginalSku(item.sku);
        setSku(item.sku);
        setDescription(item.description);
        setUom(item.uom);
        setSelectedLocations(item.locations || [...kikiksLocations]);
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        setOriginalSku(null);
        setSku('');
        setDescription('');
        setUom('PCS');
        setSelectedLocations([...kikiksLocations]);
    };

    const handleDelete = (skuToDelete) => {
        if (window.confirm(`Are you sure you want to delete SKU: ${skuToDelete}?`)) {
            deleteSku(skuToDelete);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!sku || !description || !uom) {
            alert('Please fill in all fields');
            return;
        }

        // Check for duplicate SKU
        if (isEditing) {
            if (sku !== originalSku && inventory.some(item => item.sku === sku)) {
                alert('SKU already exists! Please choose a different SKU.');
                return;
            }
        } else {
            if (inventory.some(item => item.sku === sku)) {
                alert('SKU already exists!');
                return;
            }
        }

        const itemData = {
            sku,
            description,
            uom,
            locations: selectedLocations
        };

        if (isEditing) {
            updateSku(originalSku, itemData);
            alert('SKU Updated Successfully!');
            handleCancelEdit();
        } else {
            addSku(itemData);
            alert('SKU Added Successfully!');
            // Reset form
            setSku('');
            setDescription('');
            setUom('PCS');
            setSelectedLocations([...kikiksLocations]);
        }
    };

    return (
        <div className="settings-sku-container fade-in">
            <div className="page-header">
                <h2 className="page-title">SKU Management</h2>
                <p className="page-subtitle">Add, edit, and manage products and their visibility</p>
            </div>

            <div className="form-card" style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
                        {isEditing ? 'Edit SKU' : 'Add New SKU'}
                    </h3>
                    {isEditing && (
                        <button onClick={handleCancelEdit} className="icon-btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
                            <X size={18} /> Cancel Edit
                        </button>
                    )}
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-grid three-cols">
                        <div className="form-group">
                            <label>SKU (e.g., FGT-006)</label>
                            <input
                                type="text"
                                value={sku}
                                onChange={(e) => setSku(e.target.value)}
                                className="premium-input"
                                placeholder="Enter SKU code"
                                required
                            // disabled={isEditing} - Removed to allow editing SKU
                            />
                        </div>
                        <div className="form-group">
                            <label>Description</label>
                            <input
                                type="text"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="premium-input"
                                placeholder="Product Name"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Unit of Measure (UOM)</label>
                            <select
                                value={uom}
                                onChange={(e) => setUom(e.target.value)}
                                className="premium-input"
                            >
                                <option value="PCS">PCS</option>
                                <option value="PACK">PACK</option>
                                <option value="BOX">BOX</option>
                                <option value="KG">KG</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group" style={{ marginTop: '1.5rem' }}>
                        <label style={{ marginBottom: '1rem', display: 'block' }}>Location Visibility</label>

                        <div style={{ marginBottom: '1rem' }}>
                            <button
                                type="button"
                                onClick={toggleAll}
                                className="text-btn"
                                style={{ color: '#ea580c', fontWeight: 'bold', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
                            >
                                {selectedLocations.length === kikiksLocations.length ? 'Deselect All' : 'Select All'}
                            </button>
                        </div>

                        <div className="locations-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                            {kikiksLocations.map(loc => {
                                const isSelected = selectedLocations.includes(loc);
                                return (
                                    <div
                                        key={loc}
                                        onClick={() => toggleLocation(loc)}
                                        className={`location-checkbox ${isSelected ? 'selected' : ''}`}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.75rem',
                                            padding: '0.75rem',
                                            border: isSelected ? '1px solid #ea580c' : '1px solid #e5e7eb',
                                            borderRadius: '0.5rem',
                                            cursor: 'pointer',
                                            backgroundColor: isSelected ? '#fff7ed' : 'white',
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        {isSelected ? <CheckSquare size={20} color="#ea580c" /> : <Square size={20} color="#9ca3af" />}
                                        <span style={{ color: isSelected ? '#ea580c' : '#4b5563', fontWeight: isSelected ? '600' : '400' }}>{loc}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="submit-btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 2rem' }}>
                            <Save size={20} />
                            {isEditing ? 'Update SKU' : 'Save New SKU'}
                        </button>
                    </div>
                </form>
            </div>

            {/* Existing SKUs List */}
            <div className="form-card">
                <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '1.5rem', color: '#1f2937' }}>Existing SKUs</h3>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                                <th style={{ padding: '1rem', color: '#4b5563' }}>SKU</th>
                                <th style={{ padding: '1rem', color: '#4b5563' }}>Description</th>
                                <th style={{ padding: '1rem', color: '#4b5563' }}>UOM</th>
                                <th style={{ padding: '1rem', color: '#4b5563' }}>Visibility</th>
                                <th style={{ padding: '1rem', color: '#4b5563', textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {inventory.map(item => (
                                <tr key={item.sku} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                    <td style={{ padding: '1rem', fontWeight: '600' }}>{item.sku}</td>
                                    <td style={{ padding: '1rem' }}>{item.description}</td>
                                    <td style={{ padding: '1rem' }}>{item.uom}</td>
                                    <td style={{ padding: '1rem', fontSize: '0.9rem', color: '#6b7280' }}>
                                        {item.locations && item.locations.length > 0
                                            ? (item.locations.length === kikiksLocations.length ? 'All Locations' : item.locations.join(', '))
                                            : 'All Locations'}
                                    </td>
                                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                            <button
                                                onClick={() => handleEdit(item)}
                                                className="icon-btn"
                                                title="Edit"
                                                style={{ color: '#2563eb', padding: '0.5rem' }}
                                            >
                                                <Edit2 size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(item.sku)}
                                                className="icon-btn"
                                                title="Delete"
                                                style={{ color: '#dc2626', padding: '0.5rem' }}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default SettingsSku;
