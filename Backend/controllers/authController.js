const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendUserPasswordResetEmail } = require('../utils/mailService');

const register = async (req, res) => {
  try {
    // Support both 'name' and 'fullName' fields from frontend
    const { fullName, name: rawName, email: rawEmail, phone, password, role } = req.body;
    const name = (fullName || rawName || '').trim();
    const email = (rawEmail || '').trim().toLowerCase();

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ message: 'Please provide a valid 10-digit phone number' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // User signup always creates a non-admin account
    const allowedRoles = ['user', 'customer', 'worker'];
    let userRole = allowedRoles.includes(role) ? role : 'user';

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: userRole,
    });

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '30d' });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// User login — only allows accounts with a non-admin role (user, customer, worker)
const login = async (req, res) => {
  try {
    const { email: rawEmail, password } = req.body;

    if (!rawEmail || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const email = rawEmail.trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) {
      console.log(`[UserLogin] No user found for email: ${email}`);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Block admin accounts from using the user login endpoint
    if (user.role === 'admin') {
      console.log(`[UserLogin] Admin account attempted user login: ${email}`);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log(`[UserLogin] Password mismatch for: ${email}`);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '30d' });

    console.log(`[UserLogin] Successful login for: ${email} (role: ${user.role})`);

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('[UserLogin] Error:', error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Please enter your email' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      console.log(`[UserForgotPassword] Reset requested for non-existent email: ${normalizedEmail}`);
      return res.json({ success: true, message: 'Password reset email sent. Please check your inbox.' });
    }

    console.log(`[UserForgotPassword] User found: ${normalizedEmail} (role: ${user.role})`);

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/?token=${resetToken}`;

    try {
      await sendUserPasswordResetEmail(user.email, resetUrl);
      console.log(`[UserForgotPassword] Reset email sent to ${normalizedEmail}`);
      res.json({ success: true, message: 'Password reset email sent. Please check your inbox.' });
    } catch (err) {
      console.error('[UserForgotPassword] Email send failed:', err.message);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      res.status(500).json({ success: false, message: 'Unable to send reset email. Please try again.' });
    }
  } catch (error) {
    console.error('[UserForgotPassword] Unexpected error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ success: false, message: 'Token and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    console.log(`[ResetPassword] Password reset successful for ${user.email}`);

    res.json({ success: true, message: 'Password reset successful. Please sign in with your new password.' });
  } catch (error) {
    console.error('[ResetPassword] Error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { register, login, forgotPassword, resetPassword };
