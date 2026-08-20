const rateLimitStore = {};

/**
 * Custom memory-based rate limiter middleware.
 * Prevents brute-force attacks on sensitive authentication endpoints.
 */
const rateLimiter = (options = {}) => {
  const windowMs = options.windowMs || 15 * 60 * 1000; // default 15 minutes
  const max = options.max || 100; // limit each IP to 100 requests per windowMs
  const message = options.message || 'Too many requests from this IP, please try again later.';

  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const now = Date.now();

    if (!rateLimitStore[ip]) {
      rateLimitStore[ip] = [];
    }

    // Filter out timestamps outside the active window
    rateLimitStore[ip] = rateLimitStore[ip].filter((timestamp) => now - timestamp < windowMs);

    if (rateLimitStore[ip].length >= max) {
      return res.status(429).json({ message });
    }

    rateLimitStore[ip].push(now);
    next();
  };
};

/**
 * Password strength validator.
 * Enforces strong password rules: 8+ chars, 1 uppercase, 1 lowercase, 1 number, 1 special character.
 */
const isStrongPassword = (password) => {
  if (!password || password.length < 8) return false;
  
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  return hasUppercase && hasLowercase && hasDigit && hasSpecial;
};

module.exports = {
  rateLimiter,
  isStrongPassword,
};
