/**
 * Category controller - list (public) + CRUD (admin)
 */
const Category = require('../models/Category');
const { NotFoundError, ConflictError } = require('../utils/errors');

async function list(req, res, next) {
  try {
    const categories = await Category.findAll();
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND');
    }
    res.json({ success: true, category });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { name } = req.body;
    const existing = await Category.findByName(name);
    if (existing) {
      throw new ConflictError('Category name already exists.', 'CATEGORY_NAME_TAKEN');
    }
    const id = await Category.create({ name });
    const category = await Category.findById(id);
    res.status(201).json({ success: true, category });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { name } = req.body;
    const category = await Category.update(req.params.id, { name });
    if (!category) {
      throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND');
    }
    res.json({ success: true, category });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const deleted = await Category.delete(req.params.id);
    if (!deleted) {
      throw new NotFoundError('Category not found.', 'CATEGORY_NOT_FOUND');
    }
    res.json({ success: true, message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove };
