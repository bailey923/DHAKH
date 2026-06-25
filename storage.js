const fs = require("fs");
const fsp = fs.promises;
const path = require("path");

const DATA_DIR = path.join(__dirname, "data", "players");

function ensureDataDir() {
	if (!fs.existsSync(DATA_DIR)) {
		fs.mkdirSync(DATA_DIR, { recursive: true });
	}
}

ensureDataDir();

function filePathFor(userId) {
	return path.join(DATA_DIR, `${userId}.json`);
}

async function getProfile(userId) {
	const filePath = filePathFor(userId);

	try {
		const raw = await fsp.readFile(filePath, "utf8");
		return JSON.parse(raw);
	} catch (err) {
		if (err.code === "ENOENT") {
			return null;
		}
		throw err;
	}
}

async function saveProfile(userId, data) {
	const filePath = filePathFor(userId);
	const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
	const serialized = JSON.stringify(data);

	await fsp.writeFile(tempPath, serialized, "utf8");
	await fsp.rename(tempPath, filePath); 
}

async function deleteProfile(userId) {
	const filePath = filePathFor(userId);

	try {
		await fsp.unlink(filePath);
	} catch (err) {
		if (err.code !== "ENOENT") {
			throw err;
		}
	}
}

module.exports = { getProfile, saveProfile, deleteProfile };
