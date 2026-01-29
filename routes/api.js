/**
 * API Routes
 * CRUD operations for computers and components
 */

const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');
const Computer = require('../models/Computer');
const User = require('../models/User');

const router = express.Router();

// ============================================
// Middleware
// ============================================

// Authentication middleware
const isAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).json({ error: 'Authentication required' });
};

// Apply authentication to all routes
router.use(isAuthenticated);

// ============================================
// Computer Routes
// ============================================

// @route   GET /api/computers
// @desc    Get all computers accessible by user
router.get('/computers', async (req, res) => {
    try {
        const computers = await Computer.findAccessibleByUser(req.user._id)
            .populate('owner', 'displayName email profilePhoto');

        // Add ownership flag to each computer
        const computersWithMeta = computers.map(comp => ({
            ...comp.toObject(),
            isOwner: comp.owner._id.equals(req.user._id),
            canEdit: comp.canEdit(req.user._id)
        }));

        res.json(computersWithMeta);
    } catch (err) {
        console.error('Error fetching computers:', err);
        res.status(500).json({ error: 'Failed to fetch computers' });
    }
});

// @route   GET /api/computers/:id
// @desc    Get single computer by ID
router.get('/computers/:id', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id)
            .populate('owner', 'displayName email profilePhoto')
            .populate('sharing.sharedWith.userId', 'displayName email profilePhoto');

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        // Check access
        if (!computer.hasAccess(req.user._id)) {
            return res.status(403).json({ error: 'Access denied' });
        }

        res.json({
            ...computer.toObject(),
            isOwner: computer.owner._id.equals(req.user._id),
            canEdit: computer.canEdit(req.user._id)
        });
    } catch (err) {
        console.error('Error fetching computer:', err);
        res.status(500).json({ error: 'Failed to fetch computer' });
    }
});

// @route   POST /api/computers
// @desc    Create new computer
router.post('/computers', async (req, res) => {
    try {
        const { name, description, createdAt, components } = req.body;

        const computer = new Computer({
            owner: req.user._id,
            name,
            description,
            createdAt,
            components: components || []
        });

        await computer.save();

        const populated = await Computer.findById(computer._id)
            .populate('owner', 'displayName email profilePhoto');

        res.status(201).json({
            ...populated.toObject(),
            isOwner: true,
            canEdit: true
        });
    } catch (err) {
        console.error('Error creating computer:', err);
        res.status(500).json({ error: 'Failed to create computer' });
    }
});

// @route   PUT /api/computers/:id
// @desc    Update computer
router.put('/computers/:id', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        // Check edit permission
        if (!computer.canEdit(req.user._id)) {
            return res.status(403).json({ error: 'Edit permission denied' });
        }

        const { name, description, createdAt } = req.body;

        computer.name = name ?? computer.name;
        computer.description = description ?? computer.description;
        computer.createdAt = createdAt ?? computer.createdAt;

        await computer.save();

        const populated = await Computer.findById(computer._id)
            .populate('owner', 'displayName email profilePhoto');

        res.json({
            ...populated.toObject(),
            isOwner: computer.owner.equals(req.user._id),
            canEdit: true
        });
    } catch (err) {
        console.error('Error updating computer:', err);
        res.status(500).json({ error: 'Failed to update computer' });
    }
});

// @route   DELETE /api/computers/:id
// @desc    Delete computer (owner only)
router.delete('/computers/:id', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        // Only owner can delete
        if (!computer.owner.equals(req.user._id)) {
            return res.status(403).json({ error: 'Only owner can delete' });
        }

        await computer.deleteOne();
        res.json({ success: true, message: 'Computer deleted' });
    } catch (err) {
        console.error('Error deleting computer:', err);
        res.status(500).json({ error: 'Failed to delete computer' });
    }
});

// @route   POST /api/computers/:id/duplicate
// @desc    Duplicate computer
router.post('/computers/:id/duplicate', async (req, res) => {
    try {
        const original = await Computer.findById(req.params.id);

        if (!original) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        // Check access
        if (!original.hasAccess(req.user._id)) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const duplicate = new Computer({
            owner: req.user._id,
            name: `${original.name} (kopie)`,
            description: original.description,
            createdAt: new Date().toISOString().split('T')[0],
            components: original.components.map(comp => ({
                ...comp.toObject(),
                _id: new mongoose.Types.ObjectId()
            }))
        });

        await duplicate.save();

        const populated = await Computer.findById(duplicate._id)
            .populate('owner', 'displayName email profilePhoto');

        res.status(201).json({
            ...populated.toObject(),
            isOwner: true,
            canEdit: true
        });
    } catch (err) {
        console.error('Error duplicating computer:', err);
        res.status(500).json({ error: 'Failed to duplicate computer' });
    }
});

// ============================================
// Component Routes
// ============================================

// @route   POST /api/computers/:id/components
// @desc    Add component to computer
router.post('/computers/:id/components', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        if (!computer.canEdit(req.user._id)) {
            return res.status(403).json({ error: 'Edit permission denied' });
        }

        const { type, model, manufacturer, price, purchaseDate, url, note, specs } = req.body;

        computer.components.push({
            type,
            model,
            manufacturer,
            price,
            purchaseDate,
            url,
            note,
            specs
        });

        await computer.save();
        res.status(201).json(computer.components[computer.components.length - 1]);
    } catch (err) {
        console.error('Error adding component:', err);
        res.status(500).json({ error: 'Failed to add component' });
    }
});

// @route   PUT /api/computers/:id/components/:componentId
// @desc    Update component
router.put('/computers/:id/components/:componentId', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        if (!computer.canEdit(req.user._id)) {
            return res.status(403).json({ error: 'Edit permission denied' });
        }

        const component = computer.components.id(req.params.componentId);

        if (!component) {
            return res.status(404).json({ error: 'Component not found' });
        }

        const { type, model, manufacturer, price, purchaseDate, url, note, specs } = req.body;

        component.type = type ?? component.type;
        component.model = model ?? component.model;
        component.manufacturer = manufacturer ?? component.manufacturer;
        component.price = price ?? component.price;
        component.purchaseDate = purchaseDate ?? component.purchaseDate;
        component.url = url ?? component.url;
        component.note = note ?? component.note;
        component.specs = specs ?? component.specs;

        await computer.save();
        res.json(component);
    } catch (err) {
        console.error('Error updating component:', err);
        res.status(500).json({ error: 'Failed to update component' });
    }
});

// @route   DELETE /api/computers/:id/components/:componentId
// @desc    Delete component
router.delete('/computers/:id/components/:componentId', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        if (!computer.canEdit(req.user._id)) {
            return res.status(403).json({ error: 'Edit permission denied' });
        }

        const component = computer.components.id(req.params.componentId);

        if (!component) {
            return res.status(404).json({ error: 'Component not found' });
        }

        component.deleteOne();
        await computer.save();

        res.json({ success: true, message: 'Component deleted' });
    } catch (err) {
        console.error('Error deleting component:', err);
        res.status(500).json({ error: 'Failed to delete component' });
    }
});

// @route   POST /api/computers/:id/components/:componentId/move
// @desc    Move component to another computer
router.post('/computers/:id/components/:componentId/move', async (req, res) => {
    try {
        const { targetComputerId } = req.body;

        const sourceComputer = await Computer.findById(req.params.id);
        const targetComputer = await Computer.findById(targetComputerId);

        if (!sourceComputer || !targetComputer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        if (!sourceComputer.canEdit(req.user._id) || !targetComputer.canEdit(req.user._id)) {
            return res.status(403).json({ error: 'Edit permission denied' });
        }

        const component = sourceComputer.components.id(req.params.componentId);

        if (!component) {
            return res.status(404).json({ error: 'Component not found' });
        }

        // Clone component data and add to target
        const componentData = component.toObject();
        delete componentData._id;
        targetComputer.components.push(componentData);

        // Remove from source
        component.deleteOne();

        await Promise.all([sourceComputer.save(), targetComputer.save()]);

        res.json({
            success: true,
            message: 'Component moved',
            newComponentId: targetComputer.components[targetComputer.components.length - 1]._id
        });
    } catch (err) {
        console.error('Error moving component:', err);
        res.status(500).json({ error: 'Failed to move component' });
    }
});

// ============================================
// Sharing Routes
// ============================================

// @route   POST /api/computers/:id/share
// @desc    Share computer with user
router.post('/computers/:id/share', async (req, res) => {
    try {
        const { email, permission } = req.body;

        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        // Only owner can share
        if (!computer.owner.equals(req.user._id)) {
            return res.status(403).json({ error: 'Only owner can share' });
        }

        // Find user by email
        const userToShare = await User.findOne({ email });

        if (!userToShare) {
            return res.status(404).json({ error: 'User not found. They need to log in first.' });
        }

        // Check if already shared
        const existingShare = computer.sharing.sharedWith.find(
            s => s.userId && s.userId.equals(userToShare._id)
        );

        if (existingShare) {
            existingShare.permission = permission || 'view';
        } else {
            computer.sharing.sharedWith.push({
                userId: userToShare._id,
                email: userToShare.email,
                permission: permission || 'view'
            });
        }

        await computer.save();

        res.json({
            success: true,
            message: `Shared with ${userToShare.email}`,
            sharedWith: computer.sharing.sharedWith
        });
    } catch (err) {
        console.error('Error sharing computer:', err);
        res.status(500).json({ error: 'Failed to share computer' });
    }
});

// @route   DELETE /api/computers/:id/share/:userId
// @desc    Remove share access
router.delete('/computers/:id/share/:userId', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        // Only owner can manage shares
        if (!computer.owner.equals(req.user._id)) {
            return res.status(403).json({ error: 'Only owner can manage shares' });
        }

        computer.sharing.sharedWith = computer.sharing.sharedWith.filter(
            s => !s.userId || !s.userId.equals(req.params.userId)
        );

        await computer.save();

        res.json({ success: true, message: 'Share removed' });
    } catch (err) {
        console.error('Error removing share:', err);
        res.status(500).json({ error: 'Failed to remove share' });
    }
});

// @route   POST /api/computers/:id/public-link
// @desc    Generate public share link
router.post('/computers/:id/public-link', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        // Only owner can create public link
        if (!computer.owner.equals(req.user._id)) {
            return res.status(403).json({ error: 'Only owner can create public link' });
        }

        // Generate unique link
        computer.sharing.isPublic = true;
        computer.sharing.publicLink = crypto.randomBytes(16).toString('hex');

        await computer.save();

        res.json({
            success: true,
            publicLink: computer.sharing.publicLink
        });
    } catch (err) {
        console.error('Error creating public link:', err);
        res.status(500).json({ error: 'Failed to create public link' });
    }
});

// @route   DELETE /api/computers/:id/public-link
// @desc    Remove public share link
router.delete('/computers/:id/public-link', async (req, res) => {
    try {
        const computer = await Computer.findById(req.params.id);

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found' });
        }

        if (!computer.owner.equals(req.user._id)) {
            return res.status(403).json({ error: 'Only owner can remove public link' });
        }

        computer.sharing.isPublic = false;
        computer.sharing.publicLink = undefined;

        await computer.save();

        res.json({ success: true, message: 'Public link removed' });
    } catch (err) {
        console.error('Error removing public link:', err);
        res.status(500).json({ error: 'Failed to remove public link' });
    }
});

// @route   GET /api/shared/:publicLink
// @desc    Get computer by public link (no auth required)
router.get('/shared/:publicLink', async (req, res) => {
    try {
        const computer = await Computer.findOne({
            'sharing.publicLink': req.params.publicLink,
            'sharing.isPublic': true
        }).populate('owner', 'displayName');

        if (!computer) {
            return res.status(404).json({ error: 'Computer not found or link expired' });
        }

        // Return read-only view
        res.json({
            ...computer.toObject(),
            isOwner: false,
            canEdit: false,
            isPublicView: true
        });
    } catch (err) {
        console.error('Error fetching shared computer:', err);
        res.status(500).json({ error: 'Failed to fetch computer' });
    }
});

// ============================================
// Export/Import Routes
// ============================================

// @route   GET /api/export
// @desc    Export all user's computers as JSON
router.get('/export', async (req, res) => {
    try {
        const computers = await Computer.find({ owner: req.user._id });

        const exportData = {
            exportedAt: new Date().toISOString(),
            computers: computers.map(comp => ({
                name: comp.name,
                description: comp.description,
                createdAt: comp.createdAt,
                components: comp.components.map(c => ({
                    type: c.type,
                    model: c.model,
                    manufacturer: c.manufacturer,
                    price: c.price,
                    purchaseDate: c.purchaseDate,
                    url: c.url,
                    note: c.note,
                    specs: c.specs ? Object.fromEntries(c.specs) : {}
                }))
            }))
        };

        res.json(exportData);
    } catch (err) {
        console.error('Error exporting data:', err);
        res.status(500).json({ error: 'Failed to export data' });
    }
});

// @route   POST /api/import
// @desc    Import computers from JSON
router.post('/import', async (req, res) => {
    try {
        const { computers, replaceExisting } = req.body;

        if (!computers || !Array.isArray(computers)) {
            return res.status(400).json({ error: 'Invalid import data' });
        }

        // Optionally delete existing computers
        if (replaceExisting) {
            await Computer.deleteMany({ owner: req.user._id });
        }

        // Create new computers
        const created = await Promise.all(computers.map(comp =>
            Computer.create({
                owner: req.user._id,
                name: comp.name,
                description: comp.description,
                createdAt: comp.createdAt,
                components: comp.components || []
            })
        ));

        res.status(201).json({
            success: true,
            message: `Imported ${created.length} computers`,
            count: created.length
        });
    } catch (err) {
        console.error('Error importing data:', err);
        res.status(500).json({ error: 'Failed to import data' });
    }
});

module.exports = router;
