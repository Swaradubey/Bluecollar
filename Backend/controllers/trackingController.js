const Booking = require('../models/Booking');
const Worker = require('../models/Worker');

const getTrackingDetails = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId)
      .populate('user')
      .populate({
        path: 'worker',
        populate: { path: 'category', model: 'Category' },
      });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const workerDoc = booking.workerId
      ? await Worker.findById(booking.workerId)
      : null;

    const response = {
      success: true,
      tracking: {
        bookingId: booking._id,
        status: booking.status,
        worker: booking.worker || (workerDoc ? {
          _id: workerDoc._id,
          name: workerDoc.name,
          phone: workerDoc.phone,
          category: workerDoc.category,
          image: workerDoc.image,
          avatar: workerDoc.avatar,
        } : booking.workerName ? {
          name: booking.workerName,
          phone: booking.workerPhone,
        } : null),
        workerCurrentLocation: booking.workerCurrentLocation || null,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        customerAddress: booking.customerAddress || booking.location,
        service: booking.service || booking.workerService,
        bookingDate: booking.bookingDate || booking.date,
        bookingTime: booking.bookingTime || booking.time,
      },
    };

    res.json(response);
  } catch (error) {
    console.error('[Tracking] Error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getTrackingDetails };
