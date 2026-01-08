import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';

const Feedback = () => {
    const { bookingId } = useParams();
    const navigate = useNavigate();
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        // In real app, submit feedback to API
        console.log('Feedback submitted:', { bookingId, rating, comment });
        Swal.fire({
            title: "Thank You!",
            text: "Thank you for your feedback!",
            icon: "success",
            draggable: true
        });
        navigate('/dashboard');
    };

    return (
        <div className="container" style={{ padding: '2rem 0', maxWidth: '600px' }}>
            <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)', textAlign: 'center' }}>
                <h2 style={{ marginBottom: '1rem' }}>Session Complete!</h2>
                <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>How was your consultation?</p>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                    {[1, 2, 3, 4, 5].map(star => (
                        <button
                            key={star}
                            onClick={() => setRating(star)}
                            style={{
                                fontSize: '2rem',
                                color: star <= rating ? '#fbbf24' : '#e5e7eb',
                                transition: 'color 0.2s'
                            }}
                        >
                            ★
                        </button>
                    ))}
                </div>

                <textarea
                    placeholder="Share your experience (optional)..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows="4"
                    style={{
                        width: '100%',
                        padding: '1rem',
                        marginBottom: '1.5rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)'
                    }}
                />

                <button
                    onClick={handleSubmit}
                    disabled={rating === 0}
                    className="btn btn-primary"
                    style={{ width: '100%', opacity: rating === 0 ? 0.6 : 1, cursor: rating === 0 ? 'not-allowed' : 'pointer' }}
                >
                    Submit Feedback
                </button>

                <button
                    onClick={() => navigate('/dashboard')}
                    style={{ marginTop: '1rem', color: 'var(--text-muted)', textDecoration: 'underline' }}
                >
                    Skip
                </button>
            </div>
        </div>
    );
};

export default Feedback;
