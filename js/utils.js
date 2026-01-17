/**
 * TREP DAWOUD - Utility Functions
 * Common utilities used across the application
 */

// Validation utilities
const Validators = {
    /**
     * Validate email format
     */
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    /**
     * Validate password strength
     */
    isValidPassword(password) {
        return password.length >= 8;
    },

    /**
     * Validate phone number
     */
    isValidPhone(phone) {
        const phoneRegex = /^[\d\+\-\(\)\s]{10,}$/;
        return phoneRegex.test(phone);
    },

    /**
     * Validate URL format
     */
    isValidURL(url) {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    },

    /**
     * Check if field is empty
     */
    isEmpty(value) {
        return !value || value.trim().length === 0;
    },

    /**
     * Validate form data
     */
    validateFormData(data, rules) {
        const errors = {};
        for (const [field, rule] of Object.entries(rules)) {
            const value = data[field];
            if (rule.required && this.isEmpty(value)) {
                errors[field] = `${rule.label || field} مطلوب`;
            } else if (rule.type === 'email' && value && !this.isValidEmail(value)) {
                errors[field] = 'البريد الإلكتروني غير صحيح';
            } else if (rule.type === 'password' && value && !this.isValidPassword(value)) {
                errors[field] = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';
            } else if (rule.type === 'phone' && value && !this.isValidPhone(value)) {
                errors[field] = 'رقم الهاتف غير صحيح';
            } else if (rule.minLength && value && value.length < rule.minLength) {
                errors[field] = `${rule.label} يجب أن يكون ${rule.minLength} أحرف على الأقل`;
            } else if (rule.maxLength && value && value.length > rule.maxLength) {
                errors[field] = `${rule.label} يجب أن لا يتجاوز ${rule.maxLength} حرف`;
            }
        }
        return errors;
    }
};

// String utilities
const StringUtils = {
    /**
     * Truncate string to specified length
     */
    truncate(str, length, ending = '...') {
        if (str.length > length) {
            return str.substring(0, length - ending.length) + ending;
        }
        return str;
    },

    /**
     * Capitalize first letter
     */
    capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    },

    /**
     * Convert string to kebab-case
     */
    toKebabCase(str) {
        return str.toLowerCase().replace(/\s+/g, '-');
    },

    /**
     * Sanitize HTML to prevent XSS
     */
    sanitizeHTML(html) {
        const div = document.createElement('div');
        div.textContent = html;
        return div.innerHTML;
    },

    /**
     * Slugify string for URLs
     */
    slugify(str) {
        return str
            .toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-');
    }
};

// Array utilities
const ArrayUtils = {
    /**
     * Remove duplicates from array
     */
    unique(arr) {
        return [...new Set(arr)];
    },

    /**
     * Group array by property
     */
    groupBy(arr, property) {
        return arr.reduce((acc, obj) => {
            const key = obj[property];
            if (!acc[key]) acc[key] = [];
            acc[key].push(obj);
            return acc;
        }, {});
    },

    /**
     * Sort array by property
     */
    sortBy(arr, property, order = 'asc') {
        return [...arr].sort((a, b) => {
            if (a[property] < b[property]) return order === 'asc' ? -1 : 1;
            if (a[property] > b[property]) return order === 'asc' ? 1 : -1;
            return 0;
        });
    },

    /**
     * Filter array by property value
     */
    filterBy(arr, property, value) {
        return arr.filter(item => item[property] === value);
    },

    /**
     * Paginate array
     */
    paginate(arr, page, pageSize) {
        const start = (page - 1) * pageSize;
        return arr.slice(start, start + pageSize);
    }
};

// DOM utilities
const DOMUtils = {
    /**
     * Select element by ID
     */
    byId(id) {
        return document.getElementById(id);
    },

    /**
     * Select element by selector
     */
    query(selector) {
        return document.querySelector(selector);
    },

    /**
     * Select multiple elements
     */
    queryAll(selector) {
        return document.querySelectorAll(selector);
    },

    /**
     * Create element with attributes
     */
    createElement(tag, attributes = {}, content = '') {
        const element = document.createElement(tag);
        Object.entries(attributes).forEach(([key, value]) => {
            if (key === 'class') {
                element.className = value;
            } else {
                element.setAttribute(key, value);
            }
        });
        if (content) {
            element.innerHTML = content;
        }
        return element;
    },

    /**
     * Add event listener with cleanup
     */
    on(element, event, handler) {
        if (!element) return;
        element.addEventListener(event, handler);
        return () => element.removeEventListener(event, handler);
    },

    /**
     * Add class to element
     */
    addClass(element, className) {
        if (element) element.classList.add(className);
    },

    /**
     * Remove class from element
     */
    removeClass(element, className) {
        if (element) element.classList.remove(className);
    },

    /**
     * Toggle class on element
     */
    toggleClass(element, className) {
        if (element) element.classList.toggle(className);
    },

    /**
     * Check if element has class
     */
    hasClass(element, className) {
        return element && element.classList.contains(className);
    },

    /**
     * Get element's parent with matching selector
     */
    getParent(element, selector) {
        let current = element;
        while (current && !current.matches(selector)) {
            current = current.parentElement;
        }
        return current;
    },

    /**
     * Show element
     */
    show(element) {
        if (element) element.style.display = '';
    },

    /**
     * Hide element
     */
    hide(element) {
        if (element) element.style.display = 'none';
    },

    /**
     * Set element visibility
     */
    setVisible(element, visible) {
        if (element) element.style.display = visible ? '' : 'none';
    }
};

// Storage utilities
const StorageUtils = {
    /**
     * Get item from localStorage
     */
    getItem(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch {
            return defaultValue;
        }
    },

    /**
     * Set item in localStorage
     */
    setItem(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch {
            return false;
        }
    },

    /**
     * Remove item from localStorage
     */
    removeItem(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch {
            return false;
        }
    },

    /**
     * Clear all localStorage
     */
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch {
            return false;
        }
    },

    /**
     * Check if item exists
     */
    hasItem(key) {
        return localStorage.getItem(key) !== null;
    }
};

// Date utilities
const DateUtils = {
    /**
     * Format date
     */
    format(date, format = 'dd/MM/yyyy') {
        const d = new Date(date);
        const map = {
            dd: String(d.getDate()).padStart(2, '0'),
            MM: String(d.getMonth() + 1).padStart(2, '0'),
            yyyy: d.getFullYear()
        };
        return format.replace(/dd|MM|yyyy/g, matched => map[matched]);
    },

    /**
     * Get relative time (e.g., "2 hours ago")
     */
    getRelativeTime(date) {
        const d = new Date(date);
        const now = new Date();
        const seconds = Math.floor((now - d) / 1000);
        
        const intervals = {
            year: 31536000,
            month: 2592000,
            week: 604800,
            day: 86400,
            hour: 3600,
            minute: 60
        };

        for (const [name, value] of Object.entries(intervals)) {
            const interval = Math.floor(seconds / value);
            if (interval >= 1) {
                return `قبل ${interval} ${name === 'year' ? 'سنة' : name === 'month' ? 'شهر' : name === 'week' ? 'أسبوع' : name === 'day' ? 'يوم' : name === 'hour' ? 'ساعة' : 'دقيقة'}`;
            }
        }
        return 'للتو';
    }
};

// API utilities
const APIUtils = {
    /**
     * Make HTTP request
     */
    async request(url, options = {}) {
        try {
            const response = await fetch(url, {
                method: options.method || 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                body: options.body ? JSON.stringify(options.body) : undefined
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    /**
     * GET request
     */
    get(url) {
        return this.request(url, { method: 'GET' });
    },

    /**
     * POST request
     */
    post(url, data) {
        return this.request(url, { method: 'POST', body: data });
    },

    /**
     * PUT request
     */
    put(url, data) {
        return this.request(url, { method: 'PUT', body: data });
    },

    /**
     * DELETE request
     */
    delete(url) {
        return this.request(url, { method: 'DELETE' });
    }
};

// Notification utilities
const NotificationUtils = {
    /**
     * Show success notification
     */
    success(message, duration = 3000) {
        this.show(message, 'success', duration);
    },

    /**
     * Show error notification
     */
    error(message, duration = 3000) {
        this.show(message, 'error', duration);
    },

    /**
     * Show warning notification
     */
    warning(message, duration = 3000) {
        this.show(message, 'warning', duration);
    },

    /**
     * Show info notification
     */
    info(message, duration = 3000) {
        this.show(message, 'info', duration);
    },

    /**
     * Show notification
     */
    show(message, type = 'info', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span>${message}</span>
                <button class="notification-close">&times;</button>
            </div>
        `;

        document.body.appendChild(notification);

        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.remove();
        });

        if (duration > 0) {
            setTimeout(() => {
                notification.remove();
            }, duration);
        }

        return notification;
    }
};

// Export all utilities
window.Utils = {
    Validators,
    StringUtils,
    ArrayUtils,
    DOMUtils,
    StorageUtils,
    DateUtils,
    APIUtils,
    NotificationUtils
};

// Make available globally
Object.assign(window, {
    Validators,
    StringUtils,
    ArrayUtils,
    DOMUtils,
    StorageUtils,
    DateUtils,
    APIUtils,
    NotificationUtils
});
