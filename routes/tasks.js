const express = require('express');
const router = express.Router();
const fetchuser = require('../middleware/fetchuser'); // Tera Guard
const Task = require('../models/Task'); // Tera Database Model

// 🌟 NAYA CODE: Multer imports for File Upload
const multer = require('multer');
const path = require('path');

// 🌟 NAYA CODE: Multer Storage Setup
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/') // PDF is folder mein jayegi
    },
    filename: function (req, file, cb) {
        // File ka naam unique banane ke liye aage Date laga denge
        cb(null, Date.now() + '-' + file.originalname) 
    }
});
const upload = multer({ storage: storage });

// ROUTE 1: User ke saare tasks lana (GET "/api/tasks/fetchalltasks"). Login required.
router.get('/fetchalltasks', fetchuser, async (req, res) => {
    try {
        // req.user.id guard ne di hai. Ye sirf us user ke task layega jo login hai.
        const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 }); // Naye tasks upar aayenge
        res.json(tasks);
    } catch (error) {
        console.error(error.message);
        res.status(500).send("Internal Server Error");
    }
});

// ROUTE 2: Add a new Task using: POST "/api/tasks/addtask". Login required
router.post('/addtask', fetchuser, async (req, res) => {
    try {
        const { title, description, tag, dueDate, priority, workspace } = req.body;

        const task = new Task({
            title, 
            description, 
            tag, 
            dueDate, 
            priority, 
            status: "To Do",
            workspace, 
            user: req.user.id
        })
        const savedTask = await task.save()
        res.json(savedTask)

    } catch (error) {
        console.error(error.message);
        res.status(500).send("Server Error");
    }
});

// ROUTE 3: Task ko Delete karna (DELETE "/api/tasks/deletetask/:id"). Login required.
router.delete('/deletetask/:id', fetchuser, async (req, res) => {
    try {
        let task = await Task.findById(req.params.id);
        if (!task) { return res.status(404).send("Task Not Found") }

        if (task.user.toString() !== req.user.id) {
            return res.status(401).send("Not Allowed");
        }

        task = await Task.findByIdAndDelete(req.params.id);
        res.json({ "Success": "Task has been deleted", task: task });
    } catch (error) {
        console.error(error.message);
        res.status(500).send("Internal Server Error");
    }
});

// ROUTE 4: Update an existing Task using: PUT "/api/tasks/updatetask/:id". Login required
router.put('/updatetask/:id', fetchuser, async (req, res) => {
    try {
        const { title, description, tag, isComplete, priority, dueDate, status, workspace } = req.body;

        const newTask = {};
        if (title) newTask.title = title;
        if (description) newTask.description = description;
        if (tag) newTask.tag = tag;
        if (isComplete !== undefined) newTask.isComplete = isComplete;
        if (priority) newTask.priority = priority; 
        if (dueDate !== undefined) newTask.dueDate = dueDate; 
        if (status) newTask.status = status; 
       if (workspace !== undefined) newTask.workspace = workspace;

        let task = await Task.findById(req.params.id);
        if (!task) return res.status(404).send("Task not found");

        if (task.user.toString() !== req.user.id) {
            return res.status(401).send("Not Allowed");
        }

        task = await Task.findByIdAndUpdate(req.params.id, { $set: newTask }, { returnDocument: 'after' });
        res.json(task);

    } catch (error) {
        console.error(error.message);
        res.status(500).send("Internal Server Error");
    }
});

// 🌟 ROUTE 5 (NAYA CODE): Upload PDF for a task using: POST "/api/tasks/upload/:id". Login required
router.post('/upload/:id', fetchuser, upload.single('pdfFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).send("no file uploaded");
        }

        // File ka URL generate karo
        const fileUrl = "http://localhost:5000/uploads/" + req.file.filename;

        // Task find karo
        let task = await Task.findById(req.params.id);
        if (!task) return res.status(404).send("Task not found");

        // Sirf owner hi file add kar sakta hai
        if (task.user.toString() !== req.user.id) {
            return res.status(401).send("Not Allowed");
        }

        // Database mein attachment ka URL save kar do
        task = await Task.findByIdAndUpdate(req.params.id, { $set: { attachment: fileUrl } }, { returnDocument: 'after' });
        
        res.json(task);
    } catch (error) {
        console.error(error.message);
        res.status(500).send("Server Error in File Upload");
    }
});

module.exports = router;