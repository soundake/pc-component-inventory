/**
 * Computer Model
 * Stores PC configurations with components
 */

const mongoose = require('mongoose');

// Component subdocument schema
const componentSchema = new mongoose.Schema({
    type: {
        type: String,
        required: true,
        enum: [
            'motherboard', 'cpu', 'cpu-cooler', 'ram', 'gpu', 'storage',
            'psu', 'case', 'monitor', 'keyboard', 'mouse', 'audio',
            'pcie', 'usb-dongle', 'mini-pc', 'other'
        ]
    },
    model: {
        type: String,
        required: true
    },
    manufacturer: String,
    price: Number,
    purchaseDate: String,
    url: String,
    note: String,
    specs: {
        type: Map,
        of: mongoose.Schema.Types.Mixed
    }
}, { _id: true });

// Share settings subdocument
const shareSchema = new mongoose.Schema({
    sharedWith: [{
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        email: String,
        permission: {
            type: String,
            enum: ['view', 'edit'],
            default: 'view'
        },
        sharedAt: {
            type: Date,
            default: Date.now
        }
    }],
    isPublic: {
        type: Boolean,
        default: false
    },
    publicLink: String
});

// Main computer schema
const computerSchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    name: {
        type: String,
        required: true
    },
    description: String,
    createdAt: {
        type: String  // Date string in YYYY-MM-DD format for consistency with original app
    },
    components: [componentSchema],
    sharing: {
        type: shareSchema,
        default: () => ({
            sharedWith: [],
            isPublic: false
        })
    }
}, {
    timestamps: true  // Adds createdAt and updatedAt automatically
});

// Index for efficient queries
computerSchema.index({ owner: 1, updatedAt: -1 });
computerSchema.index({ 'sharing.sharedWith.userId': 1 });
computerSchema.index({ 'sharing.publicLink': 1 });

// Virtual for total price calculation
computerSchema.virtual('totalPrice').get(function() {
    return this.components.reduce((sum, comp) => sum + (comp.price || 0), 0);
});

// Method to check if user has access
computerSchema.methods.hasAccess = function(userId, requiredPermission = 'view') {
    // Owner has full access
    if (this.owner.equals(userId)) {
        return true;
    }

    // Check shared access
    const sharedAccess = this.sharing.sharedWith.find(
        share => share.userId && share.userId.equals(userId)
    );

    if (!sharedAccess) {
        return false;
    }

    // For view permission, any access level works
    if (requiredPermission === 'view') {
        return true;
    }

    // For edit permission, need edit access
    return sharedAccess.permission === 'edit';
};

// Method to check if user can edit
computerSchema.methods.canEdit = function(userId) {
    return this.hasAccess(userId, 'edit');
};

// Static method to find computers accessible by user
computerSchema.statics.findAccessibleByUser = function(userId) {
    return this.find({
        $or: [
            { owner: userId },
            { 'sharing.sharedWith.userId': userId }
        ]
    }).sort({ updatedAt: -1 });
};

// Ensure virtuals are included in JSON
computerSchema.set('toJSON', { virtuals: true });
computerSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Computer', computerSchema);
