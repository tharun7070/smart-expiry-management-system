/**
 * Global Error Handler Middleware
 */

const logger = require('../config/logger');

/**
 * 404 - Not Found Handler
 */
const notFound = (req, res, next) => {
    const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
    error.status = 404;
    next(error);
};

/**
 * Global Error Handler
 * Handles validation errors, PostgreSQL errors, JWT errors, and generic errors
 */
const errorHandler = (err, req, res, next) => {
    let status = err.status || err.statusCode || 500;
    let message = err.message || 'Internal Server Error';
    let details = null;

    // PostgreSQL errors
    if (err.code) {
        switch (err.code) {
            case '23505': // Unique violation
                status = 409;
                message = 'Duplicate entry. Record already exists.';
                details = err.detail;
                break;
            case '23503': // Foreign key violation
                status = 400;
                message = 'Referenced record does not exist.';
                details = err.detail;
                break;
            case '23502': // Not null violation
                status = 400;
                message = 'Required field is missing.';
                details = err.detail;
                break;
            case '42P01': // Undefined table
                status = 500;
                message = 'Database schema error. Run migrations first.';
                break;
        }
    }

    // Validation errors (express-validator)
    if (err.type === 'validation') {
        status = 422;
        message = 'Validation failed';
        details = err.errors;
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        status = 401;
        message = 'Invalid authentication token';
    }

    if (err.name === 'TokenExpiredError') {
        status = 401;
        message = 'Authentication token has expired';
    }

    // Log server errors
    if (status >= 500) {
        logger.error(`[${status}] ${message}`, {
            url: req.originalUrl,
            method: req.method,
            body: req.body,
            stack: err.stack
        });
    } else {
        logger.warn(`[${status}] ${message}`, {
            url: req.originalUrl,
            method: req.method
        });
    }

    res.status(status).json({
        success: false,
        error: message,
        ...(details && { details }),
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};

/**
 * Async wrapper to avoid try-catch in every route
 */
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { notFound, errorHandler, asyncHandler };
