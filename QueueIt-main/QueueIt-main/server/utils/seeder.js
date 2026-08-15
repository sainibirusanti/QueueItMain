import mongoose from 'mongoose';
import User from '../models/User.js';
import Venue from '../models/Venue.js';
import Queue from '../models/Queue.js';
import AnalyticsLog from '../models/AnalyticsLog.js';

export const seedDatabase = async () => {
  try {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      console.log('ℹ️ Database already contains data. Skipping seed.');
      return;
    }

    console.log('🌱 Seeding QueueIt database with demo venues, queues, users, and logs...');

    // 1. Create Users
    const userPass = 'password123';

    const regularUser = await User.create({
      name: 'Alex Chen',
      email: 'user@queueit.io',
      password: userPass,
      role: 'user',
      history: []
    });

    const cafeAdmin = await User.create({
      name: 'Chef Gordon (Cafe Mgr)',
      email: 'cafe.admin@queueit.io',
      password: userPass,
      role: 'admin'
    });

    const gymAdmin = await User.create({
      name: 'Coach Marcus (Gym Mgr)',
      email: 'gym.admin@queueit.io',
      password: userPass,
      role: 'admin'
    });

    const superAdmin = await User.create({
      name: 'Sarah Connor (Super Admin)',
      email: 'superadmin@queueit.io',
      password: userPass,
      role: 'superadmin'
    });

    // 2. Create Venues
    const cafeteriaVenue = await Venue.create({
      name: 'Main Campus Cafeteria',
      category: 'Cafeteria',
      location: 'Block A - Ground Floor',
      description: 'Quick bites, hot meals, specialty coffees, and refreshing beverages.',
      icon: 'UtensilsCrossed',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=60',
      admins: [cafeAdmin._id],
      isActive: true
    });

    const gymVenue = await Venue.create({
      name: 'Campus Fitness & Recreation Hub',
      category: 'Gym',
      location: 'Sports Complex - 1st Floor',
      description: 'Cardio equipment, power racks, functional training, and weightlifting stations.',
      icon: 'Dumbbell',
      image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=60',
      admins: [gymAdmin._id],
      isActive: true
    });

    const labVenue = await Venue.create({
      name: 'Central Library & Tech Hub',
      category: 'Lab',
      location: 'Knowledge Center - 3rd Floor',
      description: 'High-performance AI/ML GPU workstations, 3D printing stations, and quiet study pods.',
      icon: 'Laptop',
      image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&auto=format&fit=crop&q=60',
      admins: [superAdmin._id],
      isActive: true
    });

    const hackathonVenue = await Venue.create({
      name: 'Global Hackathon 2026 Arena',
      category: 'Hackathon',
      location: 'Innovation Hall B',
      description: 'On-demand technical mentoring, cloud credits support, and pitch review queues.',
      icon: 'Code2',
      image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60',
      admins: [superAdmin._id],
      isActive: true
    });

    const festVenue = await Venue.create({
      name: 'Spring College Fest Hub',
      category: 'Event',
      location: 'Main Amphitheatre Gate 2',
      description: 'Star-night concert wristbands, gaming arena passes, and merchandise token counter.',
      icon: 'Ticket',
      image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=60',
      admins: [superAdmin._id],
      isActive: true
    });

    // Update Admins with assigned venues
    cafeAdmin.assignedVenue = cafeteriaVenue._id;
    await cafeAdmin.save();

    gymAdmin.assignedVenue = gymVenue._id;
    await gymAdmin.save();

    // 3. Create Queues for Cafeteria
    const vegQueue = await Queue.create({
      name: 'Veg Meals & Thali Counter',
      venueId: cafeteriaVenue._id,
      category: 'Cafeteria',
      description: 'Fresh North & South Indian vegetarian combo plates and meals.',
      tokenPrefix: 'V',
      averageServiceTime: 90,
      currentTokenCounter: 16,
      nowServing: 12,
      nowServingDisplay: 'V-12',
      currentServingUser: {
        userName: 'Rohan Sharma',
        userEmail: 'rohan@student.io',
        isWalkIn: false,
        tokenNumber: 12,
        displayToken: 'V-12',
        joinedAt: new Date(Date.now() - 1000 * 60 * 5),
        status: 'serving',
        servedAt: new Date(Date.now() - 1000 * 60 * 1)
      },
      queue: [
        {
          userName: 'Rohan Sharma',
          userEmail: 'rohan@student.io',
          isWalkIn: false,
          tokenNumber: 12,
          displayToken: 'V-12',
          joinedAt: new Date(Date.now() - 1000 * 60 * 5),
          status: 'serving',
          servedAt: new Date(Date.now() - 1000 * 60 * 1)
        },
        {
          userName: 'Priya Patel',
          userEmail: 'priya@student.io',
          isWalkIn: false,
          tokenNumber: 13,
          displayToken: 'V-13',
          joinedAt: new Date(Date.now() - 1000 * 60 * 4),
          status: 'waiting'
        },
        {
          userName: 'Walk-In Guest #14',
          isWalkIn: true,
          tokenNumber: 14,
          displayToken: 'V-14',
          joinedAt: new Date(Date.now() - 1000 * 60 * 3),
          status: 'waiting'
        },
        {
          userId: regularUser._id,
          userName: regularUser.name,
          userEmail: regularUser.email,
          isWalkIn: false,
          tokenNumber: 15,
          displayToken: 'V-15',
          joinedAt: new Date(Date.now() - 1000 * 60 * 2),
          status: 'waiting'
        },
        {
          userName: 'Daniel Kim',
          userEmail: 'daniel@student.io',
          isWalkIn: false,
          tokenNumber: 16,
          displayToken: 'V-16',
          joinedAt: new Date(Date.now() - 1000 * 60 * 1),
          status: 'waiting'
        }
      ]
    });

    // Add active ticket to Alex Chen's history
    regularUser.history.push({
      queueId: vegQueue._id,
      queueName: vegQueue.name,
      venueName: cafeteriaVenue.name,
      tokenNumber: 15,
      displayToken: 'V-15',
      status: 'waiting',
      joinedAt: new Date(Date.now() - 1000 * 60 * 2)
    });
    await regularUser.save();

    await Queue.create({
      name: 'Non-Veg & Grill Counter',
      venueId: cafeteriaVenue._id,
      category: 'Cafeteria',
      description: 'Grilled chicken, biryani combos, wraps, and specialty specials.',
      tokenPrefix: 'NV',
      averageServiceTime: 120,
      currentTokenCounter: 9,
      nowServing: 7,
      nowServingDisplay: 'NV-7',
      queue: [
        {
          userName: 'Liam Wright',
          userEmail: 'liam@student.io',
          isWalkIn: false,
          tokenNumber: 8,
          displayToken: 'NV-8',
          joinedAt: new Date(Date.now() - 1000 * 60 * 3),
          status: 'waiting'
        },
        {
          userName: 'Emma Watson',
          userEmail: 'emma@student.io',
          isWalkIn: false,
          tokenNumber: 9,
          displayToken: 'NV-9',
          joinedAt: new Date(Date.now() - 1000 * 60 * 1),
          status: 'waiting'
        }
      ]
    });

    await Queue.create({
      name: 'Beverages & Artisan Coffee Bar',
      venueId: cafeteriaVenue._id,
      category: 'Cafeteria',
      description: 'Espresso, iced lattes, fresh juices, and grab-and-go pastries.',
      tokenPrefix: 'B',
      averageServiceTime: 45,
      currentTokenCounter: 25,
      nowServing: 24,
      nowServingDisplay: 'B-24',
      queue: [
        {
          userName: 'Zoe Miller',
          userEmail: 'zoe@student.io',
          isWalkIn: false,
          tokenNumber: 25,
          displayToken: 'B-25',
          joinedAt: new Date(Date.now() - 1000 * 30),
          status: 'waiting'
        }
      ]
    });

    // 4. Create Queues for Gym
    await Queue.create({
      name: 'Treadmills & Cardio Zone',
      venueId: gymVenue._id,
      category: 'Gym',
      description: 'High-speed commercial treadmills and stair climbers (20-min slots).',
      tokenPrefix: 'TM',
      averageServiceTime: 300,
      currentTokenCounter: 5,
      nowServing: 3,
      nowServingDisplay: 'TM-3',
      queue: [
        {
          userName: 'Carlos Ruiz',
          userEmail: 'carlos@student.io',
          isWalkIn: false,
          tokenNumber: 4,
          displayToken: 'TM-4',
          joinedAt: new Date(Date.now() - 1000 * 60 * 8),
          status: 'waiting'
        },
        {
          userName: 'Walk-In Athlete',
          isWalkIn: true,
          tokenNumber: 5,
          displayToken: 'TM-5',
          joinedAt: new Date(Date.now() - 1000 * 60 * 2),
          status: 'waiting'
        }
      ]
    });

    await Queue.create({
      name: 'Power Racks & Heavy Free Weights',
      venueId: gymVenue._id,
      category: 'Gym',
      description: 'Olympic lifting platforms, squat racks, and bench stations.',
      tokenPrefix: 'WT',
      averageServiceTime: 240,
      currentTokenCounter: 8,
      nowServing: 7,
      nowServingDisplay: 'WT-7',
      queue: [
        {
          userName: 'Jake Sullivan',
          userEmail: 'jake@student.io',
          isWalkIn: false,
          tokenNumber: 8,
          displayToken: 'WT-8',
          joinedAt: new Date(Date.now() - 1000 * 60 * 4),
          status: 'waiting'
        }
      ]
    });

    // 5. Create Queues for Lab & Hackathon
    await Queue.create({
      name: 'High-Perf GPU Workstations (RTX 4090)',
      venueId: labVenue._id,
      category: 'Lab',
      description: 'Deep learning workstations with CUDA acceleration and dual 4K monitors.',
      tokenPrefix: 'GPU',
      averageServiceTime: 480,
      currentTokenCounter: 3,
      nowServing: 2,
      nowServingDisplay: 'GPU-2',
      queue: [
        {
          userName: 'Avery Johnson',
          userEmail: 'avery@student.io',
          isWalkIn: false,
          tokenNumber: 3,
          displayToken: 'GPU-3',
          joinedAt: new Date(Date.now() - 1000 * 60 * 5),
          status: 'waiting'
        }
      ]
    });

    await Queue.create({
      name: 'AI & Cloud Mentor Support Desk',
      venueId: hackathonVenue._id,
      category: 'Hackathon',
      description: '1-on-1 architecture review, API debugging, and cloud deployment assistance.',
      tokenPrefix: 'MNT',
      averageServiceTime: 180,
      currentTokenCounter: 18,
      nowServing: 16,
      nowServingDisplay: 'MNT-16',
      queue: [
        {
          userName: 'Team ByteCraft',
          userEmail: 'bytecraft@hackathon.io',
          isWalkIn: false,
          tokenNumber: 17,
          displayToken: 'MNT-17',
          joinedAt: new Date(Date.now() - 1000 * 60 * 6),
          status: 'waiting'
        },
        {
          userName: 'Team NeuroSync',
          userEmail: 'neurosync@hackathon.io',
          isWalkIn: false,
          tokenNumber: 18,
          displayToken: 'MNT-18',
          joinedAt: new Date(Date.now() - 1000 * 60 * 2),
          status: 'waiting'
        }
      ]
    });

    // 6. Create Historical Analytics Logs (for charts & peak hour visualization)
    const baseDate = new Date();
    const mockLogs = [];

    const hoursDistribution = [
      { hour: 9, count: 4 },
      { hour: 10, count: 6 },
      { hour: 11, count: 9 },
      { hour: 12, count: 18 }, // Lunch rush
      { hour: 13, count: 24 }, // Peak rush
      { hour: 14, count: 14 },
      { hour: 15, count: 8 },
      { hour: 16, count: 11 },
      { hour: 17, count: 16 }, // Evening rush
      { hour: 18, count: 20 },
      { hour: 19, count: 15 },
      { hour: 20, count: 7 }
    ];

    hoursDistribution.forEach(slot => {
      for (let i = 0; i < slot.count; i++) {
        const logDate = new Date(baseDate);
        logDate.setHours(slot.hour, Math.floor(Math.random() * 55), 0, 0);
        const waitSec = Math.floor(Math.random() * 120) + 40;
        const serviceSec = Math.floor(Math.random() * 80) + 40;
        const isSkip = Math.random() < 0.08;

        mockLogs.push({
          queueId: vegQueue._id,
          venueId: cafeteriaVenue._id,
          queueName: 'Veg Meals & Thali Counter',
          venueName: 'Main Campus Cafeteria',
          userName: `Student #${100 + i + slot.hour * 10}`,
          tokenNumber: 100 + i + slot.hour * 10,
          displayToken: `V-${100 + i + slot.hour * 10}`,
          isWalkIn: Math.random() < 0.2,
          joinedAt: logDate,
          servedAt: isSkip ? null : new Date(logDate.getTime() + waitSec * 1000),
          completedAt: new Date(logDate.getTime() + (waitSec + serviceSec) * 1000),
          waitDurationSeconds: waitSec,
          serviceDurationSeconds: isSkip ? 0 : serviceSec,
          status: isSkip ? 'skipped' : 'served',
          rating: isSkip ? null : Math.floor(Math.random() * 2) + 4, // 4 or 5 stars
          review: isSkip ? null : (Math.random() > 0.6 ? 'Super fast service and hot food!' : '')
        });
      }
    });

    await AnalyticsLog.insertMany(mockLogs);
    console.log('✅ Database seeded successfully with realistic live and historical data!');
  } catch (error) {
    console.error('Error during database seeding:', error);
  }
};
