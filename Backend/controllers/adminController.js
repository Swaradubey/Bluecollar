const mongoose = require('mongoose');
const User = require('../models/User');
const Worker = require('../models/Worker');
const Booking = require('../models/Booking');
const Category = require('../models/Category');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { sendPasswordResetEmail, sendUserPasswordResetEmail } = require('../utils/mailService');

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    let user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      console.log(`[AdminLogin] No user found for email: ${normalizedEmail}`);
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('[AdminLogin] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Please enter your email' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    console.log(`[ForgotPassword] === DEBUG LOGS ===`);
    console.log(`[ForgotPassword] Entered email: "${email}"`);
    console.log(`[ForgotPassword] Normalized email: "${normalizedEmail}"`);
    console.log(`[ForgotPassword] SMTP_HOST exists: ${!!process.env.SMTP_HOST}`);
    console.log(`[ForgotPassword] SMTP_USER exists: ${!!process.env.SMTP_USER}`);
    console.log(`[ForgotPassword] SMTP_PASS exists: ${!!process.env.SMTP_PASS}`);

    let user = await User.findOne({ email: normalizedEmail });
    let accountType = 'user';
    console.log(`[ForgotPassword] User found in DB: ${!!user}`);

    if (!user) {
      const adminEmailEnv = process.env.ADMIN_EMAIL;
      if (adminEmailEnv && normalizedEmail === adminEmailEnv.trim().toLowerCase()) {
        console.log(`[ForgotPassword] Email matches ADMIN_EMAIL env, creating admin record`);
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (adminPassword) {
          const salt = await bcrypt.genSalt(10);
          const hashedPassword = await bcrypt.hash(adminPassword, salt);
          user = await User.create({
            name: 'Admin',
            email: normalizedEmail,
            password: hashedPassword,
            role: 'admin',
          });
          console.log(`[ForgotPassword] Admin created from env: ${normalizedEmail}`);
        }
      }
    }

    if (!user) {
      console.log(`[ForgotPassword] No account found for: ${normalizedEmail}, returning generic success`);
      return res.json({ success: true, message: 'Password reset email sent. Please check your inbox.' });
    }

    accountType = user.role === 'admin' ? 'admin' : 'user';
    console.log(`[ForgotPassword] Account type: ${accountType}`);

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const isAdmin = user.role === 'admin';
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/?token=${resetToken}${isAdmin ? '&admin=true' : ''}`;
    console.log(`[ForgotPassword] Reset URL generated for ${accountType}`);

    try {
      console.log(`[ForgotPassword] Attempting to send email to: ${user.email}`);
      if (isAdmin) {
        await sendPasswordResetEmail(user.email, resetUrl);
      } else {
        await sendUserPasswordResetEmail(user.email, resetUrl);
      }
      console.log(`[ForgotPassword] Email sent successfully`);
      res.json({ success: true, message: 'Password reset email sent. Please check your inbox.' });
    } catch (err) {
      console.error('[ForgotPassword] Email send failed:', err.message);
      if (user.resetPasswordToken) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });
      }
      res.status(500).json({ success: false, message: 'Unable to send reset email. Please try again.' });
    }
  } catch (error) {
    console.error('[ForgotPassword] Unexpected error:', error.message);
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

    console.log(`[AdminResetPassword] Password reset successful for ${user.email} (${user.role})`);

    res.json({ success: true, message: 'Password reset successful. Please sign in with your new password.' });
  } catch (error) {
    console.error('[AdminResetPassword] Error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalWorkers = await Worker.countDocuments();
    const totalBookings = await Booking.countDocuments();
    const totalCategories = await Category.countDocuments();
    const activeWorkers = await Worker.countDocuments({ isAvailable: true });
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyRevenueResult = await Booking.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const monthlyRevenue = monthlyRevenueResult.length > 0 ? monthlyRevenueResult[0].total : 0;
    const ratingResult = await Worker.aggregate([
      { $group: { _id: null, averageRating: { $avg: '$rating' } } },
    ]);
    const averageRating = ratingResult.length > 0 ? parseFloat(ratingResult[0].averageRating.toFixed(1)) : 0;

    res.json({
      totalUsers,
      totalWorkers,
      totalBookings,
      totalCategories,
      activeWorkers,
      monthlyRevenue,
      averageRating,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getWorkers = async (req, res) => {
  try {
    const { search, status, category, page: pageStr, limit: limitStr } = req.query;
    const page = Math.max(1, parseInt(pageStr) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(limitStr) || 10));
    const skip = (page - 1) * limit;

    let query = {};

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { name: searchRegex },
        { phone: searchRegex },
        { city: searchRegex },
        { skills: { $in: [searchRegex] } },
      ];
    }

    if (status && ['active', 'inactive'].includes(status)) {
      query.isAvailable = status === 'active';
    }

    if (category && category !== 'all' && category !== 'All Categories') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        query.category = category;
      } else {
        const categoryDoc = await Category.findOne({
          name: new RegExp(`^${category}$`, 'i')
        });
        if (categoryDoc) {
          query.category = categoryDoc._id;
        }
      }
    }

    const total = await Worker.countDocuments(query);
    const workers = await Worker.find(query).populate('category').sort({ createdAt: -1 }).skip(skip).limit(limit);
    res.json({ success: true, workers, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBookings = async (req, res) => {
  try {
    const { status, search, date, page: pageStr, limit: limitStr } = req.query;
    const page = Math.max(1, parseInt(pageStr) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(limitStr) || 10));
    const skip = (page - 1) * limit;

    let query = {};

    if (status && ['pending', 'verified', 'confirmed', 'in progress', 'completed', 'cancelled'].includes(status)) {
      query.status = status;
    }

    if (date) {
      const dateStart = new Date(date);
      dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(date);
      dateEnd.setHours(23, 59, 59, 999);
      query.createdAt = { $gte: dateStart, $lte: dateEnd };
    }

    let bookings = await Booking.find(query)
      .populate('user')
      .populate({
        path: 'worker',
        populate: { path: 'category', model: 'Category' },
      })
      .sort({ createdAt: -1 });

    const totalBeforeSearch = bookings.length;

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      bookings = bookings.filter((b) => {
        const userName = b.user ? b.user.name || '' : (b.customerName || '');
        const workerName = b.worker ? b.worker.name || '' : (b.workerName || '');
        const location = b.location || b.customerAddress || '';
        const service = b.service || b.workerService || '';
        return searchRegex.test(userName) || searchRegex.test(workerName) || searchRegex.test(location) || searchRegex.test(service);
      });
    }

    const total = search ? bookings.length : totalBeforeSearch;
    const paginatedBookings = bookings.slice(skip, skip + limit);

    res.json({ success: true, bookings: paginatedBookings, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user')
      .populate({
        path: 'worker',
        populate: { path: 'category', model: 'Category' },
      });
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !['pending', 'verified', 'confirmed', 'in progress', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    )
      .populate('user')
      .populate({
        path: 'worker',
        populate: { path: 'category', model: 'Category' },
      });
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getCategories = async (req, res) => {
  try {
    let categories = await Category.find();
    if (categories.length === 0) {
      const defaultCategories = [
        { name: 'Electrician' },
        { name: 'Plumber' },
        { name: 'Carpenter' },
        { name: 'Painter' },
        { name: 'Cleaner' },
        { name: 'AC Technician' },
      ];
      categories = await Category.insertMany(defaultCategories);
    }
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getBookingsOverview = async (req, res) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    const bookings = await Booking.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const found = bookings.find((b) => b._id.year === year && b._id.month === month);
      result.push({
        month: monthNames[month - 1],
        bookings: found ? found.count : 0,
      });
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getPendingVerifications = async (req, res) => {
  try {
    const pendingWorkers = await Worker.find({ verificationStatus: 'pending' }).populate('category');
    res.json(pendingWorkers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const approveWorker = async (req, res) => {
  try {
    const worker = await Worker.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: 'approved', isAvailable: true },
      { new: true }
    );
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }
    res.json({ message: 'Worker approved successfully', worker });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const rejectWorker = async (req, res) => {
  try {
    const worker = await Worker.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: 'rejected', isAvailable: false },
      { new: true }
    );
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }
    res.json({ message: 'Worker rejected successfully', worker });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createWorker = async (req, res) => {
  try {
    const { name, phone, email, category, skills, experience, city, address, hourlyRate, description, status, image } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Full name is required' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    if (!category) {
      return res.status(400).json({ message: 'Category is required' });
    }
    if (!city || !city.trim()) {
      return res.status(400).json({ message: 'City is required' });
    }

    let workerEmail = email && email.trim() ? email.trim() : `worker_${phone.replace(/[^a-zA-Z0-9]/g, '')}@workerbook.local`;

    let categoryDoc;
    try {
      categoryDoc = await Category.findById(category);
    } catch {
      categoryDoc = null;
    }
    if (!categoryDoc) {
      categoryDoc = await Category.findOne({ name: { $regex: new RegExp(`^${category}$`, 'i') } });
    }
    if (!categoryDoc) {
      categoryDoc = await Category.create({ name: category.trim(), description: `${category.trim()} services` });
    }

    const skillsArr = skills
      ? (Array.isArray(skills) ? skills : typeof skills === 'string' ? skills.split(',').map(s => s.trim()).filter(Boolean) : [])
      : [];

    const worker = await Worker.create({
      name: name.trim(),
      email: workerEmail,
      phone: phone.trim(),
      category: categoryDoc._id,
      skills: skillsArr,
      experience: experience || undefined,
      city: city.trim(),
      address: address || undefined,
      hourlyRate: hourlyRate ? Number(hourlyRate) : undefined,
      description: description || undefined,
      image: image || undefined,
      isAvailable: status === 'active',
      verificationStatus: 'pending',
    });

    const populatedWorker = await Worker.findById(worker._id).populate('category');

    res.status(201).json({
      success: true,
      message: 'Worker added successfully',
      worker: populatedWorker,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A worker with this email already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

const updateWorker = async (req, res) => {
  try {
    const { name, phone, email, category, skills, experience, city, address, hourlyRate, description, status, rating, jobsCompleted, image } = req.body;

    const existing = await Worker.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    let categoryDoc = existing.category;
    if (category) {
      try {
        categoryDoc = await Category.findById(category);
      } catch {
        categoryDoc = null;
      }
      if (!categoryDoc) {
        categoryDoc = await Category.findOne({ name: { $regex: new RegExp(`^${category}$`, 'i') } });
      }
      if (!categoryDoc) {
        categoryDoc = await Category.create({ name: category.trim(), description: `${category.trim()} services` });
      }
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (phone !== undefined) updateData.phone = phone.trim();
    if (email !== undefined) updateData.email = email.trim();
    if (categoryDoc) updateData.category = categoryDoc._id;
    if (skills !== undefined) {
      updateData.skills = Array.isArray(skills) ? skills : (typeof skills === 'string' ? skills.split(',').map(s => s.trim()).filter(Boolean) : []);
    }
    if (experience !== undefined) updateData.experience = experience;
    if (city !== undefined) updateData.city = city.trim();
    if (address !== undefined) updateData.address = address;
    if (hourlyRate !== undefined) updateData.hourlyRate = Number(hourlyRate);
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.isAvailable = status === 'active';
    if (rating !== undefined) updateData.rating = Number(rating);
    if (jobsCompleted !== undefined) updateData.jobsCompleted = Number(jobsCompleted);
    if (image !== undefined) updateData.image = image;

    const worker = await Worker.findByIdAndUpdate(req.params.id, updateData, { new: true }).populate('category');
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }

    res.json({ success: true, message: 'Worker updated successfully', worker });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A worker with this email already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

const deleteWorker = async (req, res) => {
  try {
    const worker = await Worker.findByIdAndDelete(req.params.id);
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }
    res.json({ success: true, message: 'Worker deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const exportReport = async (req, res) => {
  try {
    const totalBookings = await Booking.countDocuments();
    const activeWorkers = await Worker.countDocuments({ isAvailable: true });
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyRevenueResult = await Booking.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const monthlyRevenue = monthlyRevenueResult.length > 0 ? monthlyRevenueResult[0].total : 0;
    const ratingResult = await Worker.aggregate([
      { $group: { _id: null, averageRating: { $avg: '$rating' } } },
    ]);
    const averageRating = ratingResult.length > 0 ? parseFloat(ratingResult[0].averageRating.toFixed(1)) : 0;
    const totalUsers = await User.countDocuments();
    const pendingVerifications = await Worker.countDocuments({ verificationStatus: 'pending' });
    const bookings = await Booking.find().populate('user').populate('worker').sort({ createdAt: -1 }).limit(50);

    const csvRows = [];
    csvRows.push('Report Type: Admin Dashboard Report');
    csvRows.push(`Generated: ${new Date().toISOString()}`);
    csvRows.push('');
    csvRows.push('Summary');
    csvRows.push(`Total Bookings,${totalBookings}`);
    csvRows.push(`Active Workers,${activeWorkers}`);
    csvRows.push(`Monthly Revenue (INR),${monthlyRevenue}`);
    csvRows.push(`Average Rating,${averageRating}`);
    csvRows.push(`Total Users,${totalUsers}`);
    csvRows.push(`Pending Verifications,${pendingVerifications}`);
    csvRows.push('');
    csvRows.push('Recent Bookings');
    csvRows.push('Booking ID,Customer,Worker,Status,Amount,Date');
    bookings.forEach((b) => {
      csvRows.push(
        `${b._id},"${b.user ? b.user.name : (b.customerName || 'N/A')}","${b.worker ? b.worker.name : (b.workerName || 'N/A')}",${b.status},${b.amount},${b.createdAt ? b.createdAt.toISOString() : new Date().toISOString()}`
      );
    });

    const csvContent = csvRows.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=admin-report.csv');
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getTracking = async (req, res) => {
  try {
    const activeStatuses = ['confirmed', 'in progress', 'active', 'accepted', 'ongoing'];
    const bookings = await Booking.find({
      status: { $in: activeStatuses },
    })
      .populate('worker')
      .populate('user')
      .sort({ createdAt: -1 });

    const tracking = bookings.map((booking) => ({
      bookingId: booking._id,
      status: booking.status,
      customerName: booking.user?.name || booking.customerName || 'Customer',
      workerName: booking.worker?.name || booking.workerName || 'Worker not assigned',
      workerPhone: booking.worker?.phone || booking.workerPhone || '',
      service: booking.service || booking.workerService || '',
      location: booking.location || booking.customerAddress || '',
      workerCurrentLocation: booking.workerCurrentLocation || null,
    }));

    res.status(200).json({ success: true, tracking });
  } catch (error) {
    console.error('[AdminTracking] Error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  login,
  forgotPassword,
  resetPassword,
  getDashboardStats,
  getWorkers,
  getBookings,
  getBookingById,
  updateBookingStatus,
  getCategories,
  getBookingsOverview,
  getPendingVerifications,
  approveWorker,
  rejectWorker,
  createWorker,
  updateWorker,
  deleteWorker,
  exportReport,
  getTracking,
};
