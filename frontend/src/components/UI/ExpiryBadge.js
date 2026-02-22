import React from 'react';

/**
 * Expiry status badge component
 * Automatically determines badge style based on days to expiry
 */
const ExpiryBadge = ({ daysToExpiry, status }) => {
    let className, label, dot;

    if (status === 'expired' || status === 'disposed') {
        className = status === 'expired' ? 'badge badge-expired' : 'badge badge-disposed';
        label = status === 'expired' ? '🚨 Expired' : '🗑️ Disposed';
        return <span className={className}>{label}</span>;
    }

    const days = parseInt(daysToExpiry);

    if (days < 0) {
        className = 'badge badge-expired';
        label = `Expired ${Math.abs(days)}d ago`;
        dot = '🚨';
    } else if (days === 0) {
        className = 'badge badge-expired urgent';
        label = 'Expires Today';
        dot = '⛔';
    } else if (days <= 1) {
        className = 'badge badge-critical urgent';
        label = `${days}d left`;
        dot = '🔴';
    } else if (days <= 3) {
        className = 'badge badge-critical';
        label = `${days}d left`;
        dot = '🟠';
    } else if (days <= 7) {
        className = 'badge badge-warning';
        label = `${days}d left`;
        dot = '🟡';
    } else if (days <= 30) {
        className = 'badge badge-info';
        label = `${days}d left`;
        dot = '🔵';
    } else {
        className = 'badge badge-safe';
        label = `${days}d left`;
        dot = '🟢';
    }

    return <span className={className}>{dot} {label}</span>;
};

export default ExpiryBadge;
