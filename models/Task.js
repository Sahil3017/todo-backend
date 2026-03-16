const mongoose = require('mongoose');
const { Schema } = mongoose;

const TaskSchema = new Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user'
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true,
    },
    tag: {
        type: String,
        default: "General"
    },
    // 🌟 NAYA FEATURE: Task kab khatam karna hai
    dueDate: {
        type: Date,
        default: null // Zaroori nahi hai ki har task ki due date ho
    },
    // 🌟 NAYA FEATURE: Status ki task complete hua ya nahi
    status: {
        type: String,
        default: "pending" // "pending" or "completed"
    },
    dueDate: {
        type: Date,
        default: Date.now
    },
    // Add Priority Level
    priority: {
        type: String,
        default: "Medium" // Options can be: "High", "Medium", "Low"
    },
    status: {
        type: String,
        default: "To Do" // 3 values: "To Do", "In Progress", "Done"
    },
    workspace: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'workspace', 
        default: null 
    },
    
    attachment: { type: String, default: "" },
});

module.exports = mongoose.model('Task', TaskSchema);