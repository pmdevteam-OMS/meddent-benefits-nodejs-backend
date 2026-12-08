const fs = require("fs/promises");
const { USERS_PATH, DATA_DIR } = require("../config/env");

async function readUsers() {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
        const content = await fs.readFile(USERS_PATH, "utf8");
        const users = JSON.parse(content);
        return Array.isArray(users) ? users : [];
    } catch (error) {
        if (error.code === "ENOENT") {
            await fs.writeFile(USERS_PATH, "[]", "utf8");
            return [];
        }
        throw error;
    }
}

async function writeUsers(users) {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempPath = `${USERS_PATH}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(users, null, 2), "utf8");
    await fs.rename(tempPath, USERS_PATH);
}

function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
}

function toPublicUser(user) {
    if (!user) return null;
    const { passwordHash, ...publicUser } = user;
    return publicUser;
}

module.exports = { readUsers, writeUsers, normalizeEmail, toPublicUser };