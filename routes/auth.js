const express = require("express");
const router = express.Router();
const User = require("../models/User"); // Jo database ka dabba humne banaya tha
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const fetchuser = require("../middleware/fetchuser"); // Guard (Middleware) - it is used to protect routes that require authentication
// 👇 New: Google Auth Library
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client("1047920753970-lftjurnnepemttdcj3sff0eg1sb6f9g9.apps.googleusercontent.com");

// Nodemailer setup 
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'sahilkhansahil0003@gmail.com', // admin email
        pass: 'kioyjszexarjxqfw' // password for the email (App Password) - Use environment variable in production
    }
});

// Naya User Register (Signup) Karne ka Route
router.post("/signup", async (req, res) => {
  try {
    // 1. Frontend se data nikalna
    const { name, email, password } = req.body;

    // 2. Loophole Check: Kya user pehle se exist karta hai?
    let existingUser = await User.findOne({ email: email });
    if (existingUser) {
      return res
        .status(400)
        .json({ error: "Email already exists!" });
    }

    // 3. Naya user create karna
    const newUser = new User({
      name: name,
      email: email,
      password: password,
    });

    // 4. Database mein save karna (Yahan tera bcrypt password encrypt karega)
    await newUser.save();

    // 5. Success Message bhejna
    res.status(201).json({ message: "User successfully registered!" });
  } catch (error) {
    console.error("Signup Error: ", error);
    res.status(500).json({ error: "oops! Something went wrong." });
  }
});

// 1. Login Route
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 2. Check: Kya email sahi hai?
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "Invalid Username or Password" });
    }
    // console.log("user", user);
    // 3. Check: Kya password sahi hai? (Bcrypt isko hash se compare karega)
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Invalid Username or Password" });
    }

    // 4. Token banana (Secret ID Card)
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    // 5. Success Message aur Token bhejna
    res.json({
      message: "Login successful!",
      token: token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: "Server Error" });
  }
});

// 2. Forgot Password Route
router.post("/forgot-password", async (req, res) =>{
  try {
    const { email } = req.body;
    //  check the mail if exist or not
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User with this email does not exist!" });
    }
    // Generate OTP
    const genratedOtp = Math.floor(1000 + Math.random() * 9000).toString(); // 4 digit OTP
    user.otp = genratedOtp;
    user.otpExpire = Date.now() + 10 * 60 * 1000; // OTP valid for 10 minutes
    await user.save();
    // Send OTP via Email
    const mailOptions = {
      from: "sahilkhansahil0003@gmail.com", // Replace with your email
      to: email, //sender email
      subject: "Password Reset OTP",
      text: `Your OTP for password reset is: ${genratedOtp}. It is valid for 10 minutes.`
    };
    // postman send the mail to the user
    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log("Error sending email: ", error);
        return res.status(500).json({ error: "Error sending OTP email" });
      }
      res.json({ message: "OTP sent to email successfully!" });
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Internal server error");
  } 
});

// ROUTE 3: OTP Verify karna aur Naya Password Set Karna
// ROUTE: OTP Verify & Password Reset (Updated for Inline Flow)
router.post("/reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    // 1. User check karo
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: "User not found!" });
    }

    // 2. OTP Validation (Dono cases ke liye zaroori hai)
    if (user.otp !== otp) {
      return res.status(400).json({ error: "Invalid OTP! Try again." });
    }

    if (user.otpExpire < Date.now()) {
      return res.status(400).json({ error: "OTP has expired!" });
    }

    // 3. CASE 1: Sirf OTP Verification (Jab user "Verify Now" dabaye)
    if (!newPassword) {
      return res.json({ 
        success: true, 
        message: "OTP Verified successfully! Now enter your new password." 
      });
    }

    // 4. CASE 2: Final Password Reset (Jab user "Update Password" dabaye)
    // Guard isko User.js mein khud hash kar dega (pre-save hook)
    user.password = newPassword;
    
    // OTP clean up
    user.otp = null;
    user.otpExpire = null;

    await user.save();

    res.json({ success: true, message: "Password updated successfully! 🎉" });

  } catch (error) {
    console.error(error.message);
    res.status(500).send("Internal Server Error");
  }
});

// -----------------------------------------------------------
// ROUTE 1: User ki details mangwane ke liye (GET "/api/auth/getuser")
// -----------------------------------------------------------
router.get('/getuser', fetchuser, async (req, res) => {
  try {
    // req.user.id humein tere 'fetchuser' middleware se mil jayegi
    const userId = req.user.id; 
    
    // Database se user nikalenge, par uska password chupa lenge (.select("-password"))
    const user = await User.findById(userId).select("-password"); 
    
    res.json(user); // Frontend ko user ka data bhej diya
  } catch (error) {
    console.error(error.message);
    res.status(500).send("Server Error");
  }
});

// -----------------------------------------------------------
// ROUTE 2: Password Change karne ke liye (PUT "/api/auth/changepassword")
// -----------------------------------------------------------
router.put('/changepassword', fetchuser, async (req, res) => {
  try {
    // Frontend se aaya hua purana aur naya password
    const { currentPassword, newPassword } = req.body;
    
    // 1. User ko database mein dhoondho
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "User not found!" });
    }

    // 2. Check karo ki purana (current) password sahi hai ya nahi
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: "Incorrect current password!" });
    }

    // 3. Agar purana password sahi hai, toh naye password ko hash (secure) karo
    const salt = await bcrypt.genSalt(10);
    const hashedNewPassword = await bcrypt.hash(newPassword, salt);

    // 4. Naya password database mein update kar do
    user.password = hashedNewPassword;
    await user.save();

    res.json({ success: true, message: "Password updated successfully!" });

  } catch (error) {
    console.error(error.message);
    res.status(500).send("Server Error");
  }
});

// -----------------------------------------------------------
// ROUTE: For Login/Signup with Google (POST "/api/auth/googlelogin")
// -----------------------------------------------------------
router.post('/googlelogin', async (req, res) => {
  try {
    const { token } = req.body;

    // 1. Google se token verify karwao
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: "1047920753970-lftjurnnepemttdcj3sff0eg1sb6f9g9.apps.googleusercontent.com",
    });
    
    // 2. Token se user ki details nikalo
    const payload = ticket.getPayload();
    const { email, name } = payload;

    // 3. Check karo ki kya yeh email humare database mein pehle se hai?
    let user = await User.findOne({ email });

    if (!user) {
      // 4. Agar naya user hai, toh usko auto-register kar do!
      // (Kyunki Google login mein password nahi hota, hum ek random strong password bana dete hain)
      const salt = await bcrypt.genSalt(10);
      const randomPassword = await bcrypt.hash(email + Date.now().toString(), salt);

      user = new User({
        name: name,
        email: email,
        password: randomPassword
      });
      await user.save();
    }

    // 5. User mil gaya (ya ban gaya), ab apna asli JWT auth-token banao
    const data = {
      user: {
        id: user.id
      }
    };

    // ⚠️ WARNING: 'teri_secret_key' ki jagah apna asli JWT_SECRET daalna jo tune login/signup mein use kiya hai!
    const JWT_SECRET = process.env.JWT_SECRET; // Use environment variable in production
    const authtoken = jwt.sign(data, JWT_SECRET);

    // 6. Frontend ko token bhej do
    res.json({ authtoken });

  } catch (error) {
    console.error("Google Verification Error:", error.message);
    res.status(500).send("Server Error");
  }
});

// -----------------------------------------------------------
// ROUTE: for update the user's name (PUT "/api/auth/updatename")
// -----------------------------------------------------------
router.put('/updatename', fetchuser, async (req, res) => {
  try {
    const { name } = req.body;

    // 1. validation: name should be atleast 3 characters long
    if (!name || name.trim().length < 3) {
      return res.status(400).json({ error: "Name must be at least 3 characters long!" });
    }

    // 2. update in database
    // { new: true } After update we get this updated user in response
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { $set: { name: name } },
      { new: true }
    ).select("-password");

    res.json({ success: true, user: updatedUser });

  } catch (error) {
    console.error(error.message);
    res.status(500).send("Server Error");
  }
});

// -----------------------------------------------------------
// ROUTE: LinkedIn Login (POST "/api/auth/linkedinlogin")
// -----------------------------------------------------------
router.post('/linkedinlogin', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: "Code nahi mila!" });

    // ⚠️ APNI LINKEDIN KEYS YAHAN DAAL
    const CLIENT_ID = "86lq0b9pk4dzpc";
    const CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET
    const REDIRECT_URI = "http://localhost:5173/linkedin"; 

    // Step 1: Code dekar Token lo
    const tokenResponse = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
      })
    });
    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) return res.status(400).json({ error: "do not find token !" });

    // Step 2: Token dekar User ka data lo
    const profileResponse = await fetch("https://api.linkedin.com/v2/userinfo", {
      method: "GET",
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const profileData = await profileResponse.json();
    const { name, email } = profileData; 

    // Step 3: Database mein save karo
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name: name,
        email: email,
        password: "LinkedIn_" + Math.random().toString(),
      });
    }

    // Step 4: Apna token bhej do
    const data = { user: { id: user.id } };
    const authtoken = jwt.sign(data, process.env.JWT_SECRET); 
    res.json({ success: true, authtoken });

  } catch (error) {
    console.error(error.message);
    res.status(500).send("Server Error");
  }
});
module.exports = router;
