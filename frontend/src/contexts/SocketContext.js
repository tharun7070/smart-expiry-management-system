import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
    const { user } = useAuth();
    const socketRef = useRef(null);
    const [connected, setConnected] = useState(false);
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        if (!user) return;

        const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
        const socket = io(SOCKET_URL, {
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        socketRef.current = socket;

        socket.on('connect', () => {
            setConnected(true);
            // Join store and user rooms
            socket.emit('join-store', user.store_id);
            socket.emit('join-user', user.id);
        });

        socket.on('disconnect', () => setConnected(false));

        // Real-time expiry notification
        socket.on('notification', (data) => {
            const icons = { expired: '🚨', critical: '⛔', warning: '⚠️', info: 'ℹ️' };
            const icon = icons[data.severity] || '📢';

            toast(
                `${icon} ${data.product} - ${data.batch || ''}\n${data.days <= 0 ? 'EXPIRED!' : `Expires in ${data.days} day(s)`
                }`,
                {
                    duration: 6000,
                    style: {
                        background: data.severity === 'expired' ? '#ef4444' :
                            data.severity === 'critical' ? '#f97316' : '#f59e0b',
                        color: 'white',
                        fontWeight: 'bold'
                    }
                }
            );

            setNotifications(prev => [data, ...prev].slice(0, 50));
        });

        socket.on('batch-created', (batch) => {
            console.log('New batch added:', batch.id);
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
            setConnected(false);
        };
    }, [user]);

    return (
        <SocketContext.Provider value={{ socket: socketRef.current, connected, notifications }}>
            {children}
        </SocketContext.Provider>
    );
};

export const useSocket = () => useContext(SocketContext);
