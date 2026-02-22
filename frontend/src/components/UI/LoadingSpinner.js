import React from 'react';

const LoadingSpinner = ({ fullScreen, size = 'default' }) => {
    const spinner = (
        <div className={`spinner ${size === 'sm' ? 'spinner-sm' : ''}`} />
    );

    if (fullScreen) {
        return (
            <div className="loading-overlay fullscreen">
                <div style={{ textAlign: 'center' }}>
                    {spinner}
                    <p style={{ color: 'var(--text-muted)', marginTop: '16px', fontSize: '14px' }}>
                        Loading ExpiryGuard Pro...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="loading-overlay">
            {spinner}
        </div>
    );
};

export default LoadingSpinner;
