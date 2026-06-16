const Service = require('../models/Service');
const Category = require('../models/Category');

const getAllServices = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const total = await Service.countDocuments(filter);
    const services = await Service.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email')
      .skip(skip)
      .limit(limit);
    res.json({ success: true, services, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getServiceById = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id).populate('createdBy', 'name email');
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json({ success: true, service });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createService = async (req, res) => {
  try {
    const { name, description, imageUrl, status } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Service name is required' });
    }

    const nameExists = await Service.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } });
    if (nameExists) {
      return res.status(400).json({ message: 'A service with this name already exists' });
    }

    const service = await Service.create({
      name: name.trim(),
      description: description || '',
      imageUrl: imageUrl || '',
      status: 'approved',
      isPublic: true,
      createdBy: req.user ? req.user._id : undefined,
      createdByRole: 'admin',
    });

    const exists = await Category.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } });
    if (!exists) {
      await Category.create({ name: name.trim(), description: description || '' });
    }

    res.status(201).json({
      success: true,
      message: 'Service added successfully',
      service,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateService = async (req, res) => {
  try {
    const { name, description, imageUrl, status } = req.body;

    const existing = await Service.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'Service not found' });
    }

    if (name && name.trim() !== existing.name) {
      const nameExists = await Service.findOne({ name: { $regex: new RegExp(`^${name.trim()}$`, 'i') } });
      if (nameExists && nameExists._id.toString() !== req.params.id) {
        return res.status(400).json({ message: 'A service with this name already exists' });
      }
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (status !== undefined) {
      updateData.status = status;
      if (status === 'approved' || status === 'active') {
        updateData.isPublic = true;
      } else {
        updateData.isPublic = false;
      }
    }

    const updated = await Service.findByIdAndUpdate(req.params.id, updateData, { new: true });

    if (name && name.trim() !== existing.name) {
      const oldCat = await Category.findOne({ name: { $regex: new RegExp(`^${existing.name}$`, 'i') } });
      if (oldCat) {
        oldCat.name = name.trim();
        if (description !== undefined) oldCat.description = description;
        await oldCat.save();
      }
    } else {
      const cat = await Category.findOne({ name: { $regex: new RegExp(`^${name || existing.name}$`, 'i') } });
      if (cat && description !== undefined) {
        cat.description = description;
        await cat.save();
      }
    }

    res.json({
      success: true,
      message: 'Service updated successfully',
      service: updated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteService = async (req, res) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json({
      success: true,
      message: 'Service deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Customer Controller endpoints

const createCustomerService = async (req, res) => {
  try {
    const { name, description, categoryType, city, budget, preferredDate, preferredTime, notes } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Service name is required' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Description is required' });
    }
    if (!city || !city.trim()) {
      return res.status(400).json({ message: 'City is required' });
    }

    const service = await Service.create({
      name: name.trim(),
      description: description.trim(),
      categoryType: categoryType ? categoryType.trim() : '',
      city: city.trim(),
      budget: budget ? Number(budget) : undefined,
      preferredDate: preferredDate || '',
      preferredTime: preferredTime || '',
      notes: notes || '',
      createdBy: req.user._id,
      createdByRole: 'customer',
      status: 'pending',
      isPublic: false,
    });

    res.status(201).json({
      success: true,
      message: 'Service request submitted. Waiting for admin approval.',
      service,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyServices = async (req, res) => {
  try {
    const services = await Service.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, services });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateCustomerService = async (req, res) => {
  try {
    const { name, description, categoryType, city, budget, preferredDate, preferredTime, notes } = req.body;
    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    if (service.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this service' });
    }

    if (service.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending services can be updated' });
    }

    if (name !== undefined) service.name = name.trim();
    if (description !== undefined) service.description = description.trim();
    if (categoryType !== undefined) service.categoryType = categoryType.trim();
    if (city !== undefined) service.city = city.trim();
    if (budget !== undefined) service.budget = budget ? Number(budget) : undefined;
    if (preferredDate !== undefined) service.preferredDate = preferredDate;
    if (preferredTime !== undefined) service.preferredTime = preferredTime;
    if (notes !== undefined) service.notes = notes;

    await service.save();

    res.json({
      success: true,
      message: 'Service updated successfully',
      service,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCustomerService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    if (service.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this service' });
    }

    if (service.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Only pending services can be deleted' });
    }

    await Service.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Service deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin Controller Approve/Reject

const approveService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    service.status = 'approved';
    service.isPublic = true;
    await service.save();

    // Create Category if it does not exist
    const exists = await Category.findOne({ name: { $regex: new RegExp(`^${service.name.trim()}$`, 'i') } });
    if (!exists) {
      await Category.create({ name: service.name.trim(), description: service.description || '' });
    }

    res.json({
      success: true,
      message: 'Service approved and published successfully',
      service,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const rejectService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    service.status = 'rejected';
    service.isPublic = false;
    await service.save();

    res.json({
      success: true,
      message: 'Service rejected successfully',
      service,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Public Controller

const getPublicServices = async (req, res) => {
  try {
    const filter = { isPublic: true, status: 'approved' };
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const total = await Service.countDocuments(filter);
    const services = await Service.find(filter).sort({ name: 1 }).skip(skip).limit(limit);
    res.json({ success: true, services, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  // New Customer Controllers
  createCustomerService,
  getMyServices,
  updateCustomerService,
  deleteCustomerService,
  // New Admin Approval Controllers
  approveService,
  rejectService,
  // New Public Controller
  getPublicServices,
};
