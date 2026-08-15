import User from '../models/User.js';
import Venue from '../models/Venue.js';
import { generateToken } from '../middleware/auth.js';

export const register = async (req, res) => {
  try {
    const { name, email, password, role, assignedVenue } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'user',
      assignedVenue: assignedVenue || null
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        assignedVenue: user.assignedVenue,
        history: user.history
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user._id, user.role);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        assignedVenue: user.assignedVenue,
        history: user.history
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDemoAccounts = async (req, res) => {
  try {
    const demoEmails = [
      'user@queueit.io',
      'cafe.admin@queueit.io',
      'gym.admin@queueit.io',
      'superadmin@queueit.io'
    ];

    const users = await User.find({ email: { $in: demoEmails } }).select('name email role assignedVenue');
    res.json({ success: true, accounts: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const quickDemoLogin = async (req, res) => {
  try {
    const { role } = req.body;
    let query = { role: 'user' };
    if (role === 'admin') query = { role: 'admin' };
    if (role === 'superadmin') query = { role: 'superadmin' };

    const user = await User.findOne(query);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Demo account not found' });
    }

    const token = generateToken(user._id, user.role);
    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        assignedVenue: user.assignedVenue,
        history: user.history
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
