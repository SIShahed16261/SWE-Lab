import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabase';
import Swal from 'sweetalert2';

const DataContext = createContext(null);

export const DataProvider = ({ children }) => {
    const [experts, setExperts] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    // Fetch Experts (Profiles with role 'expert' and status 'active')
    const fetchExperts = async () => {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'expert');
        // .eq('status', 'active'); // Uncomment if you want strict filtering

        if (error) console.error('Error fetching experts:', error);
        else {
            // Map to ensure default values
            const expertsList = data.map(expert => ({
                ...expert,
                image: expert.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${expert.name}`,
                availability: expert.availability || [] // If you store availability in profile
            }));
            setExperts(expertsList);
        }
        setLoading(false);
    };

    // Fetch Bookings (Real-time listener + Auth Trigger)
    useEffect(() => {
        fetchExperts();

        // Initial Fetch
        fetchBookings();

        // Listen for Auth Changes (Login/Logout) to refresh bookings (for RLS)
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
            console.log('Auth state changed:', event);
            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                fetchBookings();
            }
            if (event === 'SIGNED_OUT') {
                setBookings([]);
            }
        });

        // Subscribe to bookings changes in DB
        const subscription = supabase
            .channel('public:bookings')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, payload => {
                console.log('Real-time booking update:', payload);
                fetchBookings();
            })
            .subscribe();

        return () => {
            if (authListener && authListener.subscription) authListener.subscription.unsubscribe();
            supabase.removeChannel(subscription);
        }
    }, []);

    const fetchBookings = async () => {
        console.log('Fetching bookings...');
        const { data, error } = await supabase
            .from('bookings')
            .select(`
                *,
                expert:expert_id (name),
                learner:learner_id (name)
            `);

        if (error) {
            console.error('Error fetching bookings:', error);
        } else {
            console.log('Raw bookings fetched:', data);
            // Flatten the structure for easier usage in UI
            const formattedData = data.map(b => ({
                ...b,
                expertName: b.expert?.name || 'Unknown Expert',
                learnerName: b.learner?.name || 'Unknown Learner'
            }));
            console.log('Formatted bookings:', formattedData);
            setBookings(formattedData);
        }
    };

    const addBooking = async (bookingData) => {
        console.log('Attempting to add booking:', bookingData);
        try {
            // Map camelCase to snake_case for Supabase
            const payload = {
                expert_id: bookingData.expertId,
                learner_id: bookingData.learnerId,
                subject: bookingData.subject,
                // 'date' and 'time' are text columns in the schema
                date: bookingData.slot.day,
                time: `${bookingData.slot.startTime} - ${bookingData.slot.endTime}`,
                status: 'upcoming'
            };
            console.log('Payload for insert:', payload);

            const { data, error } = await supabase
                .from('bookings')
                .insert([payload])
                .select(); // Important: select() to see what was returned

            console.log('Insert response:', { data, error });

            if (error) throw error;
            Swal.fire({
                title: "Success",
                text: "Booking Confirmed and Saved!",
                icon: "success",
                draggable: true // Center is default
            });
            fetchBookings(); // Refresh locally
        } catch (err) {
            console.error("Error adding booking: ", err);
            Swal.fire({
                title: "Error",
                text: 'Failed to save booking: ' + err.message,
                icon: "error",
                draggable: true
            });
        }
    };

    const cancelBooking = async (bookingId) => {
        console.log('Attempting to delete booking:', bookingId);
        try {
            const { error, count } = await supabase
                .from('bookings')
                .delete({ count: 'exact' }) // Request count of deleted rows
                .eq('id', bookingId);

            console.log('Delete response:', { error, count });

            if (error) {
                console.error('Supabase Delete Error:', error);
                throw error;
            }

            // If count is 0, it means no rows were deleted (likely ID mismatch or RLS)
            if (count === 0) {
                console.warn('Delete operation returned 0 rows affected. RLS may be blocking this.');
                Swal.fire({
                    title: "Error",
                    text: 'Could not delete booking. Permission denied or booking not found.',
                    icon: "error",
                    draggable: true
                });
                return;
            }

            Swal.fire({
                title: "Deleted!",
                text: "Booking Removed Successfully.",
                icon: "success",
                draggable: true
            });
            fetchBookings(); // Refresh UI
        } catch (err) {
            console.error("Error removing booking:", err);
            Swal.fire({
                title: "Error",
                text: 'Failed to remove: ' + err.message,
                icon: "error",
                draggable: true
            });
        }
    };

    // Availability Management
    const getExpertAvailability = async (expertId) => {
        const { data, error } = await supabase
            .from('availability')
            .select('*')
            .eq('expert_id', expertId)
            .eq('is_active', true);

        if (error) {
            console.error('Error fetching availability:', error);
            return [];
        }
        return data;
    };

    const addAvailabilitySlot = async (userId, slotData) => {
        // slotData: { day_of_week, start_time, end_time }
        const { data, error } = await supabase
            .from('availability')
            .insert([{
                expert_id: userId,
                day_of_week: slotData.day, // mapping 'day' to 'day_of_week'
                start_time: slotData.startTime,
                end_time: slotData.endTime
            }])
            .select()
            .single();

        if (error) throw error;
        return data;
    };

    const removeAvailabilitySlot = async (slotId) => {
        const { error } = await supabase
            .from('availability')
            .delete()
            .eq('id', slotId);

        if (error) throw error;
    };

    return (
        <DataContext.Provider value={{ experts, bookings, addBooking, cancelBooking, getExpertAvailability, addAvailabilitySlot, removeAvailabilitySlot }}>
            {!loading && children}
        </DataContext.Provider>
    );
};

export const useData = () => useContext(DataContext);
