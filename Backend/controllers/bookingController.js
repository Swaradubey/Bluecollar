const Booking = require('../models/Booking');
const Worker = require('../models/Worker');

const createBooking = async (req, res) => {
  try {
    const {
      workerId,
      workerName,
      workerService,
      workerPhone,
      workerRate,
      customerName,
      customerPhone,
      customerAddress,
      bookingDate,
      bookingTime,
      notes,
      status
    } = req.body;

    // Normalize field names to match existing DB fields where possible
    const bookingData = {
      // Existing DB fields:
      user: req.user ? req.user._id : undefined,
      worker: workerId,
      date: bookingDate || new Date(),
      time: bookingTime,
      location: customerAddress,
      service: workerService,
      status: status ? status.toLowerCase() : 'pending',
      amount: Number(workerRate) || 0,
      notes,

      // Additional fields stored directly
      workerId,
      workerName,
      workerPhone,
      workerRate: Number(workerRate) || 0,
      workerService,
      customerName,
      customerPhone,
      customerAddress,
      bookingDate,
      bookingTime
    };

    const booking = await Booking.create(bookingData);

    // Update worker availability to false (Busy) and increment jobs completed count by 1
    if (workerId) {
      await Worker.findByIdAndUpdate(workerId, {
        $set: { isAvailable: false },
        $inc: { jobsCompleted: 1 }
      });
    }

    // Populate user and worker category references
    const populatedBooking = await Booking.findById(booking._id)
      .populate('user')
      .populate({
        path: 'worker',
        populate: { path: 'category', model: 'Category' },
      });

    res.status(201).json(populatedBooking);
  } catch (error) {
    console.error('[CreateBooking] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

const getAllBookings = async (req, res) => {
  try {
    let query = {};
    if (req.query.mine === 'true' && req.user) {
      query.user = req.user._id;
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const total = await Booking.countDocuments(query);
    const bookings = await Booking.find(query)
      .populate('user')
      .populate({
        path: 'worker',
        populate: { path: 'category', model: 'Category' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({ success: true, bookings, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateWorkerLocation = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { workerId, latitude, longitude } = req.body;

    if (!bookingId || !workerId || latitude == null || longitude == null) {
      return res.status(400).json({
        success: false,
        message: 'bookingId, workerId, latitude and longitude are required',
      });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const locationData = {
      workerId,
      latitude: Number(latitude),
      longitude: Number(longitude),
      updatedAt: new Date(),
    };

    booking.workerCurrentLocation = locationData;
    await booking.save();

    return res.status(200).json({
      success: true,
      message: 'Worker location updated',
      workerCurrentLocation: locationData,
    });
  } catch (error) {
    console.error('Update worker location error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update worker location',
    });
  }
};

module.exports = { createBooking, getAllBookings, updateWorkerLocation };

