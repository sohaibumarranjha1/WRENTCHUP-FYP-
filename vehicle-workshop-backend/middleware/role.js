// Middleware to check user role
const roleMiddleware = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userRole = req.user.role ? req.user.role.toLowerCase() : req.user.role;
    if (!allowedRoles.map((r) => r.toLowerCase()).includes(userRole)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }

    next();
  };
};

module.exports = roleMiddleware;
