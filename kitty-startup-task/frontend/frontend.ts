import express from "express";

const app = express();
app.set("views", __dirname);
app.set("view engine", "pug");

const port = 3000;
const backendUrl = "http://backend:3001/cat_get";
const title = "KITTY Frontend";

app.get("/", async (_req, res) => {
    try {
        const response = await fetch(backendUrl, {
            signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) {
            throw new Error(`Backend responded with ${response.status}`);
        }

        const catUrl = await response.text();
        res.render("index", { title, catUrl });
    } catch (error) {
        console.error("Could not load a cat image", error);
        res.status(502).render("index", { title, catUrl: null });
    }
});

app.listen(port, "0.0.0.0", () => {
    console.log(`Frontend app listening on port ${port}`);
});
