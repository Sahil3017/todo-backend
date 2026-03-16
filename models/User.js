const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// 1. Data ka Format (Blueprint)
const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true // Ek email se do account nahi ban sakte (Loophole blocked)
  },
  password: { 
    type: String, 
    required: true 
  },
  otp: {
    type: String,
    default: null
  },
  otpExpire: {type: Date, default: null}
}, { timestamps: true }); // Yeh automatic batayega user kab join hua tha

// 2. Password ko Encrypt (Hash) karne ka Jaadu
// Yeh function user ko save karne se theek pehle chalega
userSchema.pre('save', async function() {
  // Agar password change nahi hua hai, toh aage badho
  if (!this.isModified('password')) {
    return ;
  }
  
  // Password ko 10 times mix karke encrypt karna
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  //next();
});

// 3. User ko dusri files mein use karne ke liye export karna
module.exports = mongoose.model('user', userSchema);