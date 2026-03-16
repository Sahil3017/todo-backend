// 1.Call the Packages
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config(); //For  Secret keys
const startCronJobs = require("./cron");

// 2. Server setup
const app = express();

// Middlewares (Security aur format ke liye)
app.use(cors()); //Allow React
app.use(express.json()); // JSON data

// 3. MongoDB Connection
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
startCronJobs();

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("🔥 MongoDB Connected Successfully!");
    
    // Server start when monoDB is connected
    app.listen(5000, () => {
      console.log("🚀 Server is running on port 5000");
    });
  })
  .catch((error) => {
    console.error("🚨 MongoDB Connection Error:", error.message);
  });

app.use("/api/auth", require("./routes/auth")); // For connecting routes of auth.js
app.use("/api/tasks", require("./routes/tasks")); // For connecting routes of tasks.js
app.use('/api/workspace', require('./routes/workspace'));
// 4. Ek Test Route (Check karne ke liye ki server zinda hai)
app.get("/", (req, res) => {
  res.send("Hello from the Todo Backend! 🚀");
});

// 5. Server ko start karna
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
