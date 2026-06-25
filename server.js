const express = require("express");
const morgan = require("morgan");
const { getProfile, saveProfile, deleteProfile } = require("./storage");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.SYNC_API_KEY || "CHANGE-ME-TO-A-LONG-RANDOM-SECRET";

const app = express();

app.use(express.json({ limit: "5mb" }));
app.use(morgan("tiny"));

function requireApiKey(req, res, next) {
	const header = req.get("Authorization") || "";
	const expected = `Bearer ${API_KEY}`;

	if (header !== expected) {
		return res.status(401).json({ error: "unauthorized" });
	}

	next();
}

app.use(requireApiKey);

function isValidUserId(value) {
	return /^[0-9]+$/.test(value);
}

app.get("/player/:userId", async (req, res) => {
	const { userId } = req.params;

	if (!isValidUserId(userId)) {
		return res.status(400).json({ error: "invalid userId" });
	}

	try {
		const profile = await getProfile(userId);

		if (profile === null) {
			return res.status(404).json({ error: "not found" });
		}

		return res.json(profile);
	} catch (err) {
		console.error(`[GET /player/${userId}]`, err);
		return res.status(500).json({ error: "internal error" });
	}
});

app.post("/player/:userId", async (req, res) => {
	const { userId } = req.params;

	if (!isValidUserId(userId)) {
		return res.status(400).json({ error: "invalid userId" });
	}

	const body = req.body;

	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return res.status(400).json({ error: "body must be a JSON object" });
	}

	try {
		await saveProfile(userId, body);
		return res.json({ ok: true, updatedAt: Date.now() });
	} catch (err) {
		console.error(`[POST /player/${userId}]`, err);
		return res.status(500).json({ error: "internal error" });
	}
});

app.delete("/player/:userId", async (req, res) => {
	const { userId } = req.params;

	if (!isValidUserId(userId)) {
		return res.status(400).json({ error: "invalid userId" });
	}

	try {
		await deleteProfile(userId);
		return res.json({ ok: true });
	} catch (err) {
		console.error(`[DELETE /player/${userId}]`, err);
		return res.status(500).json({ error: "internal error" });
	}
});

app.get("/health", (req, res) => {
	res.json({ ok: true });
});

app.listen(PORT, () => {
	console.log(`Cross-game profile backend listening on port ${PORT}`);
	if (API_KEY === "CHANGE-ME-TO-A-LONG-RANDOM-SECRET") {
		console.warn("WARNING: using the default placeholder API key. Set SYNC_API_KEY before going live.");
	}
});
