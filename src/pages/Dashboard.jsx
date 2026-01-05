import React from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const LearnerDashboard = () => {
    const { bookings } = useData();
    const { user } = useAuth();

    // Safety check: Filter bookings to only show those for the logged-in learner
    // and ensure both booking and user exist before comparing.
    const myBookings = bookings.filter(b =>
        user && b.learner_id === user.id
    );

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '2rem', color: 'var(--primary-color)' }}>My Dashboard</h2>
                <Link to="/experts" className="btn btn-primary">Find New Expert</Link>
            </div>

            <div style={{ display: 'grid', gap: '2rem' }}>
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Upcoming Sessions</h3>

                    {myBookings.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>You have no upcoming sessions.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {myBookings.map(booking => (
                                <div key={booking.id} style={{
                                    padding: '1.5rem',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: 'var(--radius-md)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <div>
                                        <h4 style={{ marginBottom: '0.5rem' }}>{booking.subject}</h4>
                                        <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                                            with <strong>{booking.expertName || 'Expert'}</strong> on {booking.date} ({booking.time})
                                        </p>
                                    </div>
                                    <div style={{ display: 'flex', gap: '1rem' }}>
                                        <Link to={`/meeting/${booking.id}`} className="btn btn-outline">
                                            Join Meeting
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LearnerDashboard;
