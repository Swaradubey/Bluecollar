const mongoose = require('mongoose');
const Worker = require('../models/Worker');
const Category = require('../models/Category');

const seedDefaultWorkers = async () => {
  try {
    const workerCount = await Worker.countDocuments();
    if (workerCount > 0) return;

    // Ensure all categories exist in the DB
    const categoryNames = ["Electrician", "Plumber", "Gardener", "Carpenter", "Painter", "Labour", "Cleaner", "AC Technician"];
    const categoryMap = {};

    for (const name of categoryNames) {
      let cat = await Category.findOne({ name: { $regex: new RegExp(`^${name}$`, 'i') } });
      if (!cat) {
        cat = await Category.create({ name, description: `${name} services` });
      }
      categoryMap[name] = cat._id;
    }

    const defaultWorkers = [
      {
        name: "Rajesh Kumar",
        category: categoryMap["Electrician"],
        rating: 4.9,
        reviews: 128,
        hourlyRate: 350,
        city: "Mumbai",
        address: "Bandra, Mumbai",
        distance: "1.2 km",
        experience: "8 yrs",
        isAvailable: true,
        avatar: "RK",
        avatarColor: "bg-indigo-500",
        verificationStatus: "approved",
        jobsCompleted: 340,
        phone: "9876543210",
        email: "rajesh@workerbook.local",
        skills: ["Wiring", "Repair", "Installation"]
      },
      {
        name: "Suresh Patel",
        category: categoryMap["Plumber"],
        rating: 4.8,
        reviews: 96,
        hourlyRate: 300,
        city: "Mumbai",
        address: "Andheri, Mumbai",
        distance: "2.5 km",
        experience: "6 yrs",
        isAvailable: true,
        avatar: "SP",
        avatarColor: "bg-teal-500",
        verificationStatus: "approved",
        jobsCompleted: 220,
        phone: "9876543211",
        email: "suresh@workerbook.local",
        skills: ["Piping", "Leakage Fix", "Tap Install"]
      },
      {
        name: "Mohan Singh",
        category: categoryMap["Gardener"],
        rating: 4.7,
        reviews: 74,
        hourlyRate: 250,
        city: "Mumbai",
        address: "Powai, Mumbai",
        distance: "3.8 km",
        experience: "5 yrs",
        isAvailable: false,
        avatar: "MS",
        avatarColor: "bg-emerald-500",
        verificationStatus: "approved",
        jobsCompleted: 185,
        phone: "9876543212",
        email: "mohan@workerbook.local",
        skills: ["Lawn mowing", "Plant care", "Pruning"]
      },
      {
        name: "Arjun Sharma",
        category: categoryMap["Carpenter"],
        rating: 4.9,
        reviews: 211,
        hourlyRate: 400,
        city: "Mumbai",
        address: "Dadar, Mumbai",
        distance: "4.1 km",
        experience: "12 yrs",
        isAvailable: true,
        avatar: "AS",
        avatarColor: "bg-amber-500",
        verificationStatus: "approved",
        jobsCompleted: 510,
        phone: "9876543213",
        email: "arjun@workerbook.local",
        skills: ["Furniture repair", "Wood carving", "Cabinet making"]
      },
      {
        name: "Vikram Yadav",
        category: categoryMap["Painter"],
        rating: 4.6,
        reviews: 58,
        hourlyRate: 280,
        city: "Mumbai",
        address: "Kurla, Mumbai",
        distance: "5.0 km",
        experience: "4 yrs",
        isAvailable: true,
        avatar: "VY",
        avatarColor: "bg-rose-500",
        verificationStatus: "approved",
        jobsCompleted: 140,
        phone: "9876543214",
        email: "vikram@workerbook.local",
        skills: ["Wall painting", "Texture painting", "Polishing"]
      },
      {
        name: "Deepak Nair",
        category: categoryMap["Electrician"],
        rating: 4.8,
        reviews: 143,
        hourlyRate: 380,
        city: "Mumbai",
        address: "Thane, Mumbai",
        distance: "6.2 km",
        experience: "10 yrs",
        isAvailable: false,
        avatar: "DN",
        avatarColor: "bg-blue-500",
        verificationStatus: "approved",
        jobsCompleted: 390,
        phone: "9876543215",
        email: "deepak@workerbook.local",
        skills: ["Appliances repair", "House wiring", "Short circuit fix"]
      },
      {
        name: "Prakash Gupta",
        category: categoryMap["Labour"],
        rating: 4.5,
        reviews: 32,
        hourlyRate: 200,
        city: "Mumbai",
        address: "Malad, Mumbai",
        distance: "7.1 km",
        experience: "3 yrs",
        isAvailable: true,
        avatar: "PG",
        avatarColor: "bg-slate-500",
        verificationStatus: "approved",
        jobsCompleted: 90,
        phone: "9876543216",
        email: "prakash@workerbook.local",
        skills: ["Loading/unloading", "Site cleaning", "Heavy lifting"]
      },
      {
        name: "Ramesh Joshi",
        category: categoryMap["Plumber"],
        rating: 4.7,
        reviews: 87,
        hourlyRate: 320,
        city: "Mumbai",
        address: "Borivali, Mumbai",
        distance: "8.4 km",
        experience: "7 yrs",
        isAvailable: true,
        avatar: "RJ",
        avatarColor: "bg-purple-500",
        verificationStatus: "approved",
        jobsCompleted: 260,
        phone: "9876543217",
        email: "ramesh@workerbook.local",
        skills: ["Drain cleaning", "Bathroom fittings", "Water tank repair"]
      }
    ];

    await Worker.insertMany(defaultWorkers);
    console.log("Database seeded with default workers.");
  } catch (error) {
    console.error("Error seeding default workers:", error);
  }
};

const getAllWorkers = async (req, res) => {
  try {
    await seedDefaultWorkers();

    const { search, category, availability, page: pageStr, limit: limitStr } = req.query;
    const page = Math.max(1, parseInt(pageStr) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(limitStr) || 10));
    const skip = (page - 1) * limit;

    const conditions = [];

    // Base conditions for visibility based on authentication and user role
    if (req.user && req.user.role === 'admin') {
      // Admin sees all workers (pending, approved, rejected, etc.)
    } else if (req.user && req.user.role === 'customer') {
      // Customer sees all approved workers OR workers they created
      conditions.push({
        $or: [
          { verificationStatus: 'approved' },
          { createdBy: req.user._id }
        ]
      });
    } else {
      // Public / Unauthenticated users see only approved workers
      conditions.push({ verificationStatus: 'approved' });
    }

    if (category && category !== 'all' && category !== 'All Categories') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        conditions.push({ category });
      } else {
        const categoryDoc = await Category.findOne({
          name: new RegExp(`^${category}$`, 'i')
        });
        if (categoryDoc) {
          conditions.push({ category: categoryDoc._id });
        } else {
          return res.json({ data: [], total: 0, page, limit, totalPages: 0 });
        }
      }
    }

    if (availability && availability !== 'any' && availability !== 'all' && availability !== 'All Availability' && availability !== 'Any') {
      if (availability === 'available' || availability === 'Available Now' || availability === 'Available Today') {
        conditions.push({ isAvailable: true });
      } else if (availability === 'unavailable') {
        conditions.push({ isAvailable: false });
      }
    }

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      const searchOr = [
        { name: searchRegex },
        { phone: searchRegex },
        { city: searchRegex },
        { address: searchRegex },
        { skills: { $in: [searchRegex] } }
      ];

      const matchingCategories = await Category.find({ name: searchRegex }).select('_id');
      if (matchingCategories.length > 0) {
        searchOr.push({ category: { $in: matchingCategories.map(c => c._id) } });
      }

      conditions.push({ $or: searchOr });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};

    const total = await Worker.countDocuments(filter);
    const workers = await Worker.find(filter).populate('category').skip(skip).limit(limit);
    res.json({ data: workers, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getWorkerById = async (req, res) => {
  try {
    const worker = await Worker.findById(req.params.id).populate('category');
    if (!worker) {
      return res.status(404).json({ message: 'Worker not found' });
    }
    res.json(worker);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getTopRatedWorkers = async (req, res) => {
  try {
    await seedDefaultWorkers();
    const workers = await Worker.find({ verificationStatus: 'approved' })
      .populate('category', 'name')
      .sort({ rating: -1, reviews: -1 })
      .limit(4)
      .select('name category rating reviews hourlyRate city address experience isAvailable image avatar avatarColor');

    console.log(`[TopRatedWorkers] Found ${workers.length} workers`);

    return res.status(200).json({
      success: true,
      workers
    });
  } catch (error) {
    console.error("Get top rated workers error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch top rated workers"
    });
  }
};

const createWorker = async (req, res) => {
  try {
    const { name, phone, category, experience, city, hourlyRate, isAvailable, description, address, email, skills, image } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Worker name is required' });
    }
    if (!category) {
      return res.status(400).json({ message: 'Service/category is required' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    if (!hourlyRate && hourlyRate !== 0) {
      return res.status(400).json({ message: 'Price per hour is required' });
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
      city: city || undefined,
      address: address || undefined,
      hourlyRate: hourlyRate ? Number(hourlyRate) : 0,
      description: description || undefined,
      image: image || undefined,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      verificationStatus: 'pending',
      createdBy: req.user?._id,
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
    const { id } = req.params;

    const {
      name,
      phone,
      category,
      experience,
      city,
      hourlyRate,
      isAvailable,
      description,
      address,
      email,
      skills,
      image,
      verificationStatus,
    } = req.body;

    const worker = await Worker.findById(id);

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: "Worker not found",
      });
    }

    let categoryId = worker.category;

    if (category) {
      let categoryDoc = null;

      if (mongoose.Types.ObjectId.isValid(category)) {
        categoryDoc = await Category.findById(category);
      }

      if (!categoryDoc) {
        categoryDoc = await Category.findOne({
          name: { $regex: new RegExp(`^${category}$`, "i") },
        });
      }

      if (!categoryDoc) {
        categoryDoc = await Category.create({
          name: String(category).trim(),
          description: `${String(category).trim()} services`,
        });
      }

      categoryId = categoryDoc._id;
    }

    const skillsArr = skills
      ? Array.isArray(skills)
        ? skills
        : typeof skills === "string"
          ? skills.split(",").map((s) => s.trim()).filter(Boolean)
          : []
      : worker.skills;

    const updateData = {
      name: name !== undefined ? name.trim() : worker.name,
      phone: phone !== undefined ? phone.trim() : worker.phone,
      email: email !== undefined ? email.trim() : worker.email,
      category: categoryId,
      experience: experience !== undefined ? experience : worker.experience,
      city: city !== undefined ? city : worker.city,
      address: address !== undefined ? address : worker.address,
      hourlyRate: hourlyRate !== undefined ? Number(hourlyRate) : worker.hourlyRate,
      description: description !== undefined ? description : worker.description,
      image: image !== undefined ? image : worker.image,
      skills: skillsArr,
      isAvailable:
        isAvailable !== undefined ? Boolean(isAvailable) : worker.isAvailable,
      verificationStatus:
        verificationStatus !== undefined ? verificationStatus : worker.verificationStatus,
    };

    const updatedWorker = await Worker.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("category");

    return res.status(200).json({
      success: true,
      message: "Worker updated successfully",
      worker: updatedWorker,
    });
  } catch (error) {
    console.error("Update worker error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update worker",
    });
  }
};

const deleteWorker = async (req, res) => {
  try {
    const { id } = req.params;

    const worker = await Worker.findById(id);

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: "Worker not found",
      });
    }

    await Worker.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Worker deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Delete worker error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete worker",
    });
  }
};

module.exports = {
  getAllWorkers,
  getWorkerById,
  getTopRatedWorkers,
  createWorker,
  updateWorker,
  deleteWorker,
};