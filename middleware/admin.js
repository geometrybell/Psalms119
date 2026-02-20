const { authenticateToken } = require('./auth');

const requireAdmin = [
    authenticateToken,
    (req, res, next) => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }
        next();
    }
];

module.exports = { requireAdmin };
