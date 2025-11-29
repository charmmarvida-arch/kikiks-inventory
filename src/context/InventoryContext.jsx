import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const InventoryContext = createContext();

// Initial data for seeding if DB is empty
const INITIAL_INVENTORY = [
    // Cups (FGC)
    { sku: 'FGC-001', description: 'Cafe Mocha Cup', uom: 'PCS', quantity: 0 },
    { sku: 'FGC-002', description: 'Mango Peach Pie Crust Cup', uom: 'PCS', quantity: 0 },
    { sku: 'FGC-003', description: 'Milky Chocolate Cup', uom: 'PCS', quantity: 0 },
    { sku: 'FGC-004', description: 'Suman at Mangga Cup', uom: 'PCS', quantity: 0 },
    { sku: 'FGC-005', description: 'Vanilla Langka Cup', uom: 'PCS', quantity: 0 },
    // Pints (FGP)
    { sku: 'FGP-001', description: 'Cafe Mocha Pint', uom: 'PCS', quantity: 0 },
    { sku: 'FGP-002', description: 'Mango Peach Pie Crust Pint', uom: 'PCS', quantity: 0 },
    { sku: 'FGP-003', description: 'Milky Chocolate Pint', uom: 'PCS', quantity: 0 },
    { sku: 'FGP-004', description: 'Suman at Mangga Pint', uom: 'PCS', quantity: 0 },
    { sku: 'FGP-005', description: 'Vanilla Langka Pint', uom: 'PCS', quantity: 0 },
    // Liters (FGL)
    { sku: 'FGL-001', description: 'Cafe Mocha Liter', uom: 'PCS', quantity: 0 },
    { sku: 'FGL-002', description: 'Mango Peach Pie Crust Liter', uom: 'PCS', quantity: 0 },
    { sku: 'FGL-003', description: 'Milky Chocolate Liter', uom: 'PCS', quantity: 0 },
    { sku: 'FGL-004', description: 'Suman at Mangga Liter', uom: 'PCS', quantity: 0 },
    { sku: 'FGL-005', description: 'Vanilla Langka Liter', uom: 'PCS', quantity: 0 },
    // Gallons (FGG)
    { sku: 'FGG-001', description: 'Cafe Mocha Gallon', uom: 'PCS', quantity: 0 },
    { sku: 'FGG-002', description: 'Mango Peach Pie Crust Gallon', uom: 'PCS', quantity: 0 },
    { sku: 'FGG-003', description: 'Milky Chocolate Gallon', uom: 'PCS', quantity: 0 },
    { sku: 'FGG-004', description: 'Suman at Mangga Gallon', uom: 'PCS', quantity: 0 },
    { sku: 'FGG-005', description: 'Vanilla Langka Gallon', uom: 'PCS', quantity: 0 },
    // Trays (FGT)
    { sku: 'FGT-001', description: 'Cafe Mocha Tray', uom: 'PCS', quantity: 0 },
    { sku: 'FGT-002', description: 'Mango Peach Pie Crust Tray', uom: 'PCS', quantity: 0 },
    { sku: 'FGT-003', description: 'Milky Chocolate Tray', uom: 'PCS', quantity: 0 },
    { sku: 'FGT-004', description: 'Suman at Mangga Tray', uom: 'PCS', quantity: 0 },
    { sku: 'FGT-005', description: 'Vanilla Langka Tray', uom: 'PCS', quantity: 0 },
];

export const InventoryProvider = ({ children }) => {
    const [inventory, setInventory] = useState([]);
    const [history, setHistory] = useState([]); // Stock In History - We might need a table for this later
    const [resellers, setResellers] = useState([]);
    const [resellerOrders, setResellerOrders] = useState([]);
    const [transferOrders, setTransferOrders] = useState([]);
    const [kikiksLocations, setKikiksLocations] = useState(['FTF Manufacturing', 'SM Sorsogon', 'SM Legazpi', 'SM Daet', 'Legazpi Storage']);
    const [locationSRPs, setLocationSRPs] = useState({});
    const [loading, setLoading] = useState(true);

    // Fetch Data from Supabase
    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Inventory
            const { data: invData, error: invError } = await supabase.from('inventory').select('*');
            if (invError) throw invError;

            if (invData && invData.length > 0) {
                setInventory(invData);
            } else {
                // Seed if empty
                const { error: seedError } = await supabase.from('inventory').insert(INITIAL_INVENTORY);
                if (!seedError) setInventory(INITIAL_INVENTORY);
            }

            // 2. Resellers
            const { data: resData } = await supabase.from('resellers').select('*');
            if (resData) setResellers(resData);

            // 3. Reseller Orders
            const { data: roData } = await supabase.from('reseller_orders').select('*');
            if (roData) setResellerOrders(roData);

            // 4. Transfer Orders
            const { data: toData } = await supabase.from('transfer_orders').select('*');
            if (toData) setTransferOrders(toData);

            // 5. Locations (Optional table, fallback to default if empty or error)
            const { data: locData } = await supabase.from('kikiks_locations').select('*');
            if (locData && locData.length > 0) {
                setKikiksLocations(locData.map(l => l.name));
            }

            // 6. Location SRPs
            const { data: srpData } = await supabase.from('location_srps').select('*');
            if (srpData) {
                const srpMap = {};
                srpData.forEach(item => {
                    if (!srpMap[item.location_name]) srpMap[item.location_name] = {};
                    srpMap[item.location_name][item.sku] = item.price;
                });
                setLocationSRPs(srpMap);
            }

        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Realtime Subscription for Inventory Updates
        const subscription = supabase
            .channel('public:inventory')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, (payload) => {
                if (payload.eventType === 'UPDATE') {
                    setInventory(prev => prev.map(item => item.sku === payload.new.sku ? payload.new : item));
                } else if (payload.eventType === 'INSERT') {
                    setInventory(prev => [...prev, payload.new]);
                } else if (payload.eventType === 'DELETE') {
                    setInventory(prev => prev.filter(item => item.sku !== payload.old.sku));
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, []);

    const addStock = async (sku, quantity) => {
        // Optimistic Update
        setInventory(prev => prev.map(item =>
            item.sku === sku
                ? { ...item, quantity: Number(item.quantity) + Number(quantity) }
                : item
        ));

        // DB Update
        // First get current qty to be safe or use RPC. For now, read-modify-write.
        const { data: currentItem } = await supabase.from('inventory').select('quantity').eq('sku', sku).single();
        if (currentItem) {
            const newQty = Number(currentItem.quantity) + Number(quantity);
            await supabase.from('inventory').update({ quantity: newQty }).eq('sku', sku);
        }
    };

    const addHistory = (entry) => {
        setHistory(prev => [entry, ...prev]);
        // TODO: Save history to DB if needed
    };

    const addReseller = async (reseller) => {
        setResellers(prev => [...prev, reseller]);
        await supabase.from('resellers').insert(reseller);
    };

    const updateReseller = async (id, updatedData) => {
        setResellers(prev => prev.map(r => r.id === id ? { ...r, ...updatedData } : r));
        await supabase.from('resellers').update(updatedData).eq('id', id);
    };

    const deleteReseller = async (id) => {
        setResellers(prev => prev.filter(r => r.id !== id));
        await supabase.from('resellers').delete().eq('id', id);
    };

    const addResellerOrder = async (order) => {
        setResellerOrders(prev => [order, ...prev]);
        await supabase.from('reseller_orders').insert(order);
    };

    const updateResellerOrderStatus = async (id, newStatus) => {
        // Find order
        const order = resellerOrders.find(o => o.id === id);
        if (!order) return;

        let updatedOrder = { ...order, status: newStatus };
        let shouldDeduct = false;

        if (newStatus === 'Completed' && order.status !== 'Completed' && !order.isDeducted) {
            updatedOrder.isDeducted = true;
            shouldDeduct = true;
        }

        // Optimistic Update
        setResellerOrders(prev => prev.map(o => o.id === id ? updatedOrder : o));

        // DB Update
        await supabase.from('reseller_orders').update({ status: newStatus, is_deducted: updatedOrder.isDeducted }).eq('id', id);

        if (shouldDeduct) {
            // Deduct stock
            for (const [sku, qty] of Object.entries(order.items)) {
                await addStock(sku, -qty);
            }
        }
    };

    const addTransferOrder = async (order) => {
        setTransferOrders(prev => [order, ...prev]);
        await supabase.from('transfer_orders').insert(order);
    };

    const updateTransferOrderStatus = async (id, newStatus) => {
        const order = transferOrders.find(o => o.id === id);
        if (!order) return;

        let updatedOrder = { ...order, status: newStatus };
        let shouldDeduct = false;

        if (newStatus === 'Completed' && order.status !== 'Completed' && !order.isDeducted) {
            updatedOrder.isDeducted = true;
            shouldDeduct = true;
        }

        setTransferOrders(prev => prev.map(o => o.id === id ? updatedOrder : o));
        await supabase.from('transfer_orders').update({ status: newStatus, is_deducted: updatedOrder.isDeducted }).eq('id', id);

        if (shouldDeduct) {
            for (const [sku, qty] of Object.entries(order.items)) {
                await addStock(sku, -qty);
            }
        }
    };

    // Location Management
    const addKikiksLocation = async (location) => {
        if (!kikiksLocations.includes(location)) {
            setKikiksLocations(prev => [...prev, location]);
            await supabase.from('kikiks_locations').insert({ name: location });
        }
    };

    const updateLocationSRP = async (location, sku, price) => {
        setLocationSRPs(prev => ({
            ...prev,
            [location]: {
                ...(prev[location] || {}),
                [sku]: Number(price)
            }
        }));

        await supabase.from('location_srps').upsert({
            location_name: location,
            sku: sku,
            price: Number(price)
        });
    };

    const addSku = async (newItem) => {
        // Check local first
        if (inventory.some(item => item.sku === newItem.sku)) {
            alert('SKU already exists!');
            return;
        }

        const itemWithQty = { ...newItem, quantity: 0 };
        setInventory(prev => [...prev, itemWithQty]);

        const { error } = await supabase.from('inventory').insert(itemWithQty);
        if (error) {
            alert('Error adding SKU to DB: ' + error.message);
            // Revert?
        }
    };

    const updateSku = async (oldSku, updatedItem) => {
        setInventory(prev => prev.map(item => item.sku === oldSku ? { ...item, ...updatedItem } : item));
        await supabase.from('inventory').update(updatedItem).eq('sku', oldSku);
    };

    const deleteSku = async (sku) => {
        setInventory(prev => prev.filter(item => item.sku !== sku));
        await supabase.from('inventory').delete().eq('sku', sku);
    };

    return (
        <InventoryContext.Provider value={{
            inventory, addStock,
            history, addHistory,
            resellers, addReseller, updateReseller, deleteReseller,
            resellerOrders, addResellerOrder, updateResellerOrderStatus,
            transferOrders, addTransferOrder, updateTransferOrderStatus,
            kikiksLocations, addKikiksLocation,
            locationSRPs, updateLocationSRP,
            addSku, updateSku, deleteSku,
            loading
        }}>
            {children}
        </InventoryContext.Provider>
    );
};

export const useInventory = () => useContext(InventoryContext);
