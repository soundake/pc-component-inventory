/**
 * Authentication Routes
 * Google OAuth login/logout
 */

const express = require('express');
const passport = require('passport');
const router = express.Router();

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.status(401).json({ error: 'Not authenticated' });
};

// @route   GET /auth/google
// @desc    Initiate Google OAuth
router.get('/google',
    passport.authenticate('google', {
        scope: ['profile', 'email']
    })
);

// @route   GET /auth/google/callback
// @desc    Google OAuth callback
router.get('/google/callback',
    passport.authenticate('google', {
        failureRedirect: '/?error=auth_failed'
    }),
    (req, res) => {
        // Successful authentication
        res.redirect('/');
    }
);

// @route   GET /auth/user
// @desc    Get current user info
router.get('/user', (req, res) => {
    if (req.isAuthenticated()) {
        res.json({
            authenticated: true,
            user: {
                id: req.user._id,
                email: req.user.email,
                displayName: req.user.displayName,
                firstName: req.user.firstName,
                lastName: req.user.lastName,
                profilePhoto: req.user.profilePhoto
            }
        });
    } else {
        res.json({
            authenticated: false,
            user: null
        });
    }
});

// @route   POST /auth/logout
// @desc    Logout user
router.post('/logout', (req, res) => {
    req.logout((err) => {
        if (err) {
            return res.status(500).json({ error: 'Logout failed' });
        }
        req.session.destroy((err) => {
            if (err) {
                return res.status(500).json({ error: 'Session destruction failed' });
            }
            res.clearCookie('connect.sid');
            res.json({ success: true, message: 'Logged out successfully' });
        });
    });
});

// @route   GET /auth/logout
// @desc    Logout user (GET for simple redirect)
router.get('/logout', (req, res) => {
    req.logout((err) => {
        if (err) {
            return res.redirect('/?error=logout_failed');
        }
        req.session.destroy();
        res.redirect('/');
    });
});

module.exports = router;
