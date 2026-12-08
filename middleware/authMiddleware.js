
const { verifyAccessToken } = require("../services/tokenService");

const authMiddleware = (req, res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
            status: "error",
            message: "Authentication token is required.",
        });
    }

    try {
        const token = authorization.slice(7);
        const decoded = verifyAccessToken(token);

        req.user = {
            id: String(decoded.sub),
            email: decoded.email,
            role: decoded.role,
        };

        return next();
    } catch (error) {
        return res.status(401).json({
            status: "error",
            code: error.name === "TokenExpiredError"
                ? "TOKEN_EXPIRED"
                : "INVALID_TOKEN",
            message: error.name === "TokenExpiredError"
                ? "Session expired. Please log in again."
                : "Invalid authentication token.",
        });
    }
};

module.exports = authMiddleware;