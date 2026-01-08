import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';
import Swal from 'sweetalert2';

const MeetingRoom = () => {
    const { bookingId } = useParams();
    const { bookings } = useData();
    const { user } = useAuth();
    const navigate = useNavigate();

    const booking = bookings.find(b => b.id === bookingId);

    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [micOn, setMicOn] = useState(true);
    const [camOn, setCamOn] = useState(true);
    const [uploading, setUploading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Supabase Realtime for Messages
    useEffect(() => {
        if (!bookingId) return;

        // Channel for this specific room
        const channel = supabase
            .channel(`room:${bookingId}`)
            .on('broadcast', { event: 'message' }, ({ payload }) => {
                setMessages((prev) => [...prev, payload]);
            })
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    // console.log('Connected to chat room');
                }
            });

        return () => {
            supabase.removeChannel(channel);
        };
    }, [bookingId]);


    if (!booking) return <div className="container" style={{ padding: '2rem' }}>Loading Session...</div>;

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        const newMessage = {
            id: Date.now(), // Temporary ID
            bookingId,
            text: input,
            sender: user?.user_metadata?.name || 'User',
            senderId: user?.id,
            createdAt: new Date().toISOString(),
            type: 'text'
        };

        // Broadcast to others
        await supabase.channel(`room:${bookingId}`).send({
            type: 'broadcast',
            event: 'message',
            payload: newMessage
        });

        // Add to local state (since broadcast doesn't echo back to self by default usually, unless configured)
        setMessages((prev) => [...prev, newMessage]);
        setInput('');
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setUploading(true);
        try {
            const fileName = `chat/${bookingId}/${Date.now()}_${file.name}`;
            const { error } = await supabase.storage
                .from('chat_files')
                .upload(fileName, file);

            if (error) throw error;

            const { data: { publicUrl } } = supabase.storage
                .from('chat_files')
                .getPublicUrl(fileName);

            const fileMessage = {
                id: Date.now(),
                bookingId,
                text: `Shared a file: ${file.name}`,
                fileUrl: publicUrl,
                fileName: file.name,
                sender: user?.user_metadata?.name || 'User',
                senderId: user?.id,
                createdAt: new Date().toISOString(),
                type: 'file'
            };

            await supabase.channel(`room:${bookingId}`).send({
                type: 'broadcast',
                event: 'message',
                payload: fileMessage
            });

            setMessages((prev) => [...prev, fileMessage]);

        } catch (err) {
            console.error(err);
            Swal.fire({
                title: "Upload Failed",
                text: 'File upload failed: ' + err.message,
                icon: "error",
                draggable: true
            });
        }
        setUploading(false);
    };

    return (
        <div style={{ height: 'calc(100vh - 64px)', display: 'flex' }}>
            {/* Main Video Area */}
            <div style={{ flex: 1, backgroundColor: '#1a1a1a', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <h2 style={{ color: 'white' }}>Session: {booking.subject}</h2>
                <div style={{ position: 'absolute', bottom: '2rem', display: 'flex', gap: '1rem' }}>
                    <button
                        onClick={() => setMicOn(!micOn)}
                        style={{
                            padding: '1rem',
                            borderRadius: '50%',
                            backgroundColor: micOn ? '#3b82f6' : '#ef4444',
                            color: 'white',
                            width: '50px',
                            height: '50px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        {micOn ? 'Mic' : 'X'}
                    </button>
                    <button
                        onClick={() => setCamOn(!camOn)}
                        style={{
                            padding: '1rem',
                            borderRadius: '50%',
                            backgroundColor: camOn ? '#3b82f6' : '#ef4444',
                            color: 'white',
                            width: '50px',
                            height: '50px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        {camOn ? 'Cam' : 'X'}
                    </button>
                    <button
                        onClick={() => {
                            Swal.fire({
                                title: "Call Ended",
                                icon: "info",
                                timer: 1500,
                                showConfirmButton: false,
                                draggable: true
                            });
                            navigate(`/feedback/${bookingId}`);
                        }}
                        style={{
                            padding: '1rem',
                            borderRadius: '50%',
                            backgroundColor: '#ef4444',
                            color: 'white',
                            width: '50px',
                            height: '50px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}
                    >
                        End
                    </button>
                </div>
            </div>

            {/* Sidebar (Chat & Materials) */}
            <div style={{ width: '350px', backgroundColor: 'var(--surface-color)', borderLeft: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                    <h3 style={{ margin: 0 }}>Live Chat</h3>
                </div>

                <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {messages.map(msg => (
                        <div key={msg.id} style={{
                            alignSelf: msg.senderId === user?.id ? 'flex-end' : 'flex-start',
                            backgroundColor: msg.senderId === user?.id ? '#dbeafe' : '#f3f4f6',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            maxWidth: '85%'
                        }}>
                            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>{msg.sender}</div>

                            {msg.type === 'file' ? (
                                <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>
                                    📎 {msg.fileName}
                                </a>
                            ) : (
                                <div>{msg.text}</div>
                            )}
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>

                <form onSubmit={sendMessage} style={{ padding: '1rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type a message..."
                            style={{ flex: 1, padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}
                        />
                        <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem' }}>Send</button>
                    </div>
                </form>

                <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)' }}>
                    <label
                        className="btn btn-outline"
                        style={{ width: '100%', fontSize: '0.85rem', display: 'block', textAlign: 'center', cursor: uploading ? 'wait' : 'pointer' }}
                    >
                        {uploading ? 'Uploading...' : '+ Share File / Material'}
                        <input type="file" onChange={handleFileUpload} style={{ display: 'none' }} disabled={uploading} />
                    </label>
                </div>
            </div>
        </div>
    );
};

export default MeetingRoom;
