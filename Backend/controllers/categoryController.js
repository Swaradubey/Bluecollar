const Category = require('../models/Category');

const getAllCategories = async (req, res) => {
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

const createCategory = async (req, res) => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAllCategories, createCategory };
