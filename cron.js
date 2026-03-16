const cron = require('node-cron');
const nodemailer = require('nodemailer');
const Task = require('./models/Task'); // Apna Task model ka path check kar lena
const User = require('./models/User'); // Apna User model ka path

// 📧 1. Apna Email Postman Setup Karo
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'sahilkhansahil0003@gmail.com',      
        pass: 'kioyjszexarjxqfw'     // 👈 Wo 16-digit wala password yahan daal (bina space ke)
    }
});

const startCronJobs = () => {
    console.log("🤖 Cron Job robot activated !");

    // ⏱️ 2. Schedule Set Karo (Abhi testing ke liye har 1 minute mein chalayenge)
    // Asli app mein isko '0 8 * * *' kar dena (Roz subah 8 baje)
    cron.schedule('0 8 * * *', async () => {
        console.log("🔍 Checking for tasks due tomorrow...");

        try {
            // Aaj aur kal ki date nikal rahe hain
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            // Format set kar rahe hain taaki sirf Date match ho, time nahi
            tomorrow.setHours(0, 0, 0, 0);
            const dayAfterTomorrow = new Date(tomorrow);
            dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);

            // 🗄️ 3. finding the tasks due tomorrow
            const upcomingTasks = await Task.find({
                dueDate: {
                    $gte: tomorrow,
                    $lt: dayAfterTomorrow
                }
            }).populate('user', 'email name'); // User ka email aur naam bhi nikal lo

            if (upcomingTasks.length === 0) {
                console.log("✅ No task is due for tomorrow.");
                return;
            }

            // 📨 4. Har task wale user ko Email bhej do
            for (let task of upcomingTasks) {
                // Check karo ki task wale user ka email hai ya nahi
                if (task.user && task.user.email) {
                    const mailOptions = {
                        from: 'sahilkhansahil0003@gmail.com', // 👈 Apna Gmail daal
                        to: task.user.email,
                        subject: `🚨 Reminder: "${task.title}" is due tomorrow!`,
                        html: `
                            <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
                                <h2 style="color: #4F46E5;">Hello ${task.user.name},</h2>
                                <p>Just a quick reminder that your task is due tomorrow.</p>
                                <div style="background-color: #f8fafc; padding: 15px; border-left: 4px solid #4F46E5; margin: 20px 0;">
                                    <h3 style="margin: 0; color: #1e293b;">📌 ${task.title}</h3>
                                    <p style="margin: 5px 0 0 0; color: #64748b;">${task.description}</p>
                                </div>
                                <p>Log in to your ToDo App to mark it as complete! 🚀</p>
                            </div>
                        `
                    };

                    transporter.sendMail(mailOptions, (error, info) => {
                        if (error) {
                            console.log('❌ Error in email sending:', error);
                        } else {
                            console.log(`📧 Reminder sent successfully to ${task.user.email}`);
                        }
                    });
                }
            }
        } catch (error) {
            console.error("Cron job error:", error);
        }
    });
};

module.exports = startCronJobs;