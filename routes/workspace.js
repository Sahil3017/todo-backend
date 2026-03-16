    const express = require('express');
const router = express.Router();
const fetchuser = require('../middleware/fetchuser');
const Workspace = require('../models/Workspace');
const User = require('../models/User'); // Dost ki email dhoondhne ke liye

// ROUTE 1: Naya Workspace Banana (POST "/api/workspace/create"). Login required.
router.post('/create', fetchuser, async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ error: "Workspace name required!" });

        // Naya workspace banao. Banane wala automatic 'Admin'
        const workspace = new Workspace({
            name,
            owner: req.user.id,
            members: [{ user: req.user.id, role: 'Admin' }]
        });

        const savedWorkspace = await workspace.save();
        res.json(savedWorkspace);
    } catch (error) {
        console.error(error.message);
        res.status(500).send("Server Error");
    }
});

// ROUTE 2: User ke Workspaces lana (GET "/api/workspace/fetchall"). Login required.
router.get('/fetchall', fetchuser, async (req, res) => {
    try {
        const workspaces = await Workspace.find({
            $or: [
                { owner: req.user.id },
                { "members.user": req.user.id }
            ]
        }).sort({ date: -1 });

        res.json(workspaces);
    } catch (error) {
        console.error(error.message);
        res.status(500).send("Server Error");
    }
});

// 🌟 ROUTE 3 (BOSS LEVEL): Dost ko Workspace me add karna (POST "/api/workspace/addmember/:id"). Login req.
router.post('/addmember/:id', fetchuser, async (req, res) => {
    try {
        const { email, role } = req.body; // Dost ki email aur uski power (Admin/Editor/Viewer)

        // 1. Workspace dhoondho
        let workspace = await Workspace.findById(req.params.id);
        if (!workspace) return res.status(404).send("Workspace not found!");

        // 2. Check karo ki kya tu Admin hai? (Sirf Admin hi logo ko add kar sakta hai)
        const myMemberData = workspace.members.find(m => m.user.toString() === req.user.id);
        if (!myMemberData || myMemberData.role !== 'Admin') {
            return res.status(401).send("Only Admin can add user.");
        }

        // 3. Dost ko Database me dhoondho (Email se)
        const friend = await User.findOne({ email: email });
        if (!friend) return res.status(404).send("there is no user on todo app from this mail!");

        // 4. Check karo dost pehle se to add nahi hai
        const alreadyMember = workspace.members.find(m => m.user.toString() === friend.id);
        if (alreadyMember) return res.status(400).send("User already exist in Workplace!");

        // 5. Dost ko Workspace me ghusao
        workspace.members.push({ user: friend.id, role: role || 'Viewer' });
        await workspace.save();

        res.json({ success: true, message: "user added  successfully!", workspace });

    } catch (error) {
        console.error(error.message);
        res.status(500).send("Server Error");
    }
});

// ROUTE 4: Project ka Naam Update karna (PUT "/api/workspace/update/:id"). Login req.
router.put('/update/:id', fetchuser, async (req, res) => {
    try {
        const { name } = req.body;
        
        // 1. Workspace dhoondho
        let workspace = await Workspace.findById(req.params.id);
        if (!workspace) return res.status(404).send("Workspace not found!");

        // 2. Check karo ki kya user 'Admin' hai?
        const myMemberData = workspace.members.find(m => m.user.toString() === req.user.id);
        if (!myMemberData || myMemberData.role !== 'Admin') {
            return res.status(401).send("Only admin can change project name!");
        }

        // 3. Naam Update karo
        workspace = await Workspace.findByIdAndUpdate(req.params.id, { $set: { name } }, { new: true });
        res.json({ success: true, workspace });

    } catch (error) {
        console.error(error.message);
        res.status(500).send("Server Error");
    }
});

// ROUTE 5: Project ko Hamesha ke liye Delete karna (DELETE "/api/workspace/delete/:id"). Login req.
router.delete('/delete/:id', fetchuser, async (req, res) => {
    try {
        // 1. Workspace dhoondho
        let workspace = await Workspace.findById(req.params.id);
        if (!workspace) return res.status(404).send("Workspace not found!");

        // 2. Check karo ki kya user 'Admin' hai? (Koi bhi aake project delete na kar de)
        const myMemberData = workspace.members.find(m => m.user.toString() === req.user.id);
        if (!myMemberData || myMemberData.role !== 'Admin') {
            return res.status(401).send("Access Denied!");
        }

        // 3. 🌟 BOSS MOVE: Is project ke saare tasks bhi database se uda do!
        const Task = require('../models/Task'); // Task model ko import kiya
        await Task.deleteMany({ workspace: req.params.id });

        // 4. Aakhiri mein Project ko uda do
        await Workspace.findByIdAndDelete(req.params.id);
        
        res.json({ success: true, message: "Project and its task deleted!" });

    } catch (error) {
        console.error(error.message);
        res.status(500).send("Server Error");
    }
});

module.exports = router;