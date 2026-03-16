const mongoose = require('mongoose');
const { Schema } = mongoose;

const WorkspaceSchema = new Schema({
    // Workspace ka naam (e.g., "Final Year Project")
    name: { 
        type: String, 
        required: true 
    },
    // Kisne banaya yeh group? (Owner)
    owner: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'user',
        required: true
    },
    // 🌟 THE MAGIC: Is group mein kaun-kaun hai aur unki power kya hai?
    members: [{
        user: { 
            type: mongoose.Schema.Types.ObjectId, 
            ref: 'user' 
        },
        role: { 
            type: String, 
            enum: ['Admin', 'Editor', 'Viewer'], // Sirf ye 3 power ho sakti hain
            default: 'Viewer' 
        }
    }],
    date: { 
        type: Date, 
        default: Date.now 
    }
});

module.exports = mongoose.model('workspace', WorkspaceSchema);