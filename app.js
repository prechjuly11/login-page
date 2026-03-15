const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

// ─── Predefined Users ────────────────────────────────────────────────────────
const users = {
    "admin": {
        username: "admin",
        password: "password123",
        fullName: "System Administrator",
        email: "admin@university.edu",
        bio: "Managing the campus network infrastructure."
    },
    "student_dev": {
        username: "student_dev",
        password: "dev_password",
        fullName: "Jane Developer",
        email: "jane.d@student.edu",
        bio: "Full-stack enthusiast and coffee drinker."
    }
};

// ─── Secrets ──────────────────────────────────────────────────────────────────
const COOKIE_SECRET = 'c0ok!3_s3cr3t_X#9mPqL2vRn7aKjW4hZb';
const SESSION_SECRET = 's3ss!0n_s3cr3t_Y$8nQpK3wSm6bJiV5gAc';

// ─── View Engine ─────────────────────────────────────────────────────────────
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Cookie parser with secret for signed cookies
app.use(cookieParser(COOKIE_SECRET));

// Session configuration
app.use(session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false, // set true in production with HTTPS
        maxAge: 1000 * 60 * 60 * 24 // 24 hours
    }
}));

// ─── Auth Middleware ──────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
    if (req.session && req.session.user) {
        return next();
    }
    res.redirect('/login');
}

// ─── Theme Helper Middleware ──────────────────────────────────────────────────
// Makes theme available to all views
app.use((req, res, next) => {
    const theme = req.signedCookies.theme || 'light';
    res.locals.theme = theme;
    res.locals.isDark = theme === 'dark';
    next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET / — redirect to profile or login
app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/profile');
    }
    res.redirect('/login');
});

// GET /login
app.get('/login', (req, res) => {
    if (req.session.user) {
        return res.redirect('/profile');
    }
    const error = req.session.loginError;
    delete req.session.loginError;
    res.render('login', { error, title: 'Sign In' });
});

// POST /login
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        req.session.loginError = 'Please enter both username and password.';
        return res.redirect('/login');
    }

    const user = users[username];

    if (!user || user.password !== password) {
        req.session.loginError = 'Invalid username or password.';
        return res.redirect('/login');
    }

    // Store safe user data in session (no password)
    req.session.user = {
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        bio: user.bio
    };

    res.redirect('/profile');
});

// GET /logout
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Session destroy error:', err);
        }
        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});

// GET /profile — protected route
app.get('/profile', requireAuth, (req, res) => {
    res.render('profile', {
        title: 'Your Profile',
        user: req.session.user
    });
});

// GET /toggle-theme
app.get('/toggle-theme', (req, res) => {
    const currentTheme = req.signedCookies.theme || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    res.cookie('theme', newTheme, {
        httpOnly: true,
        signed: true,
        maxAge: 1000 * 60 * 60 * 24 * 365 // 1 year
    });

    // Redirect back to the referring page, or home
    const referer = req.headers.referer || '/';
    res.redirect(referer);
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

module.exports = app;