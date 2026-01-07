import nodemailer from 'nodemailer';

export const sendOtpEmail = async (email: string, otp: string, type: 'signup' | 'reset' = 'signup') => {
  // Check for credentials at runtime
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error('FATAL: EMAIL_USER or EMAIL_PASS is missing in .env');
      return false;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const subject = type === 'signup' 
    ? 'Verify your SAS A1 Account' 
    : 'Reset your SAS A1 Password';
    
  const actionText = type === 'signup'
    ? 'sign up for SAS A1 Beef Stall'
    : 'reset your password at SAS A1 Beef Stall';

  const mailOptions = {
    from: `"SAS A1 Beef Stall" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: subject,
    text: `Your verification code is: ${otp}. It expires in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #d32f2f;">SAS A1 Beef Stall</h2>
        <p>You requested to ${actionText}.</p>
        <p>Your One-Time Password (OTP) is:</p>
        <h1 style="color: #333; letter-spacing: 5px;">${otp}</h1>
        <p>This code is valid for 10 minutes.</p>
        <p>If you did not request this code, please ignore this email.</p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: %s', info.messageId);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
};
