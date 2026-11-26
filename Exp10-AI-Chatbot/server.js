require("dotenv").config();

const express = require("express");
const path = require("node:path");
const chatRoutes = require("./src/routes/chat");
const { notFound, errorHandler } = require("./src/middleware/errorHandler");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", chatRoutes);
app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Medha AI is running at http://localhost:${port}`);
  });
}

module.exports = app;
