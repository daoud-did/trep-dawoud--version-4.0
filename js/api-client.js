/**
 * TREP DAWOUD - API Integration and Data Management
 * Centralized API client with error handling and caching
 */

class APIClient {
    constructor(options = {}) {
        this.baseURL = options.baseURL || 'https://api.trepdawoud.com';
        this.timeout = options.timeout || 30000;
        this.retryAttempts = options.retryAttempts || 3;
        this.headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };
        this.interceptors = {
            request: [],
            response: [],
            error: []
        };
    }

    /**
     * Add request interceptor
     */
    addRequestInterceptor(fn) {
        this.interceptors.request.push(fn);
    }

    /**
     * Add response interceptor
     */
    addResponseInterceptor(fn) {
        this.interceptors.response.push(fn);
    }

    /**
     * Add error interceptor
     */
    addErrorInterceptor(fn) {
        this.interceptors.error.push(fn);
    }

    /**
     * Make request
     */
    async request(method, endpoint, data = null, options = {}) {
        let url = `${this.baseURL}${endpoint}`;
        let config = {
            method,
            headers: { ...this.headers, ...options.headers },
            ...options
        };

        // Run request interceptors
        for (const interceptor of this.interceptors.request) {
            config = await interceptor(config);
        }

        if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
            config.body = JSON.stringify(data);
        }

        try {
            const response = await this._fetchWithTimeout(url, config);
            let result = await response.json().catch(() => null);

            // Run response interceptors
            for (const interceptor of this.interceptors.response) {
                result = await interceptor(result);
            }

            if (!response.ok) {
                throw new APIError(result?.message || 'API Error', response.status, result);
            }

            return result;
        } catch (error) {
            // Run error interceptors
            for (const interceptor of this.interceptors.error) {
                await interceptor(error);
            }
            throw error;
        }
    }

    /**
     * Fetch with timeout
     */
    _fetchWithTimeout(url, config) {
        return Promise.race([
            fetch(url, config),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Request timeout')), this.timeout)
            )
        ]);
    }

    /**
     * GET request
     */
    get(endpoint, options = {}) {
        return this.request('GET', endpoint, null, options);
    }

    /**
     * POST request
     */
    post(endpoint, data, options = {}) {
        return this.request('POST', endpoint, data, options);
    }

    /**
     * PUT request
     */
    put(endpoint, data, options = {}) {
        return this.request('PUT', endpoint, data, options);
    }

    /**
     * PATCH request
     */
    patch(endpoint, data, options = {}) {
        return this.request('PATCH', endpoint, data, options);
    }

    /**
     * DELETE request
     */
    delete(endpoint, options = {}) {
        return this.request('DELETE', endpoint, null, options);
    }
}

/**
 * API Error Class
 */
class APIError extends Error {
    constructor(message, statusCode, response = {}) {
        super(message);
        this.name = 'APIError';
        this.statusCode = statusCode;
        this.response = response;
    }
}

/**
 * Data Service - Business logic layer
 */
class DataService {
    constructor(apiClient) {
        this.api = apiClient;
    }

    // Mountains API
    getMountains(filters = {}) {
        return this.api.get('/mountains', { params: filters });
    }

    getMountain(id) {
        return this.api.get(`/mountains/${id}`);
    }

    searchMountains(query) {
        return this.api.get('/mountains/search', { params: { q: query } });
    }

    // Courses API
    getCourses(filters = {}) {
        return this.api.get('/courses', { params: filters });
    }

    getCourse(id) {
        return this.api.get(`/courses/${id}`);
    }

    enrollCourse(courseId) {
        return this.api.post(`/courses/${courseId}/enroll`, {});
    }

    // Services API
    getServices(filters = {}) {
        return this.api.get('/services', { params: filters });
    }

    getService(id) {
        return this.api.get(`/services/${id}`);
    }

    bookService(serviceId, bookingData) {
        return this.api.post(`/services/${serviceId}/book`, bookingData);
    }

    // Blog API
    getBlogPosts(filters = {}) {
        return this.api.get('/blog', { params: filters });
    }

    getBlogPost(id) {
        return this.api.get(`/blog/${id}`);
    }

    getComments(postId) {
        return this.api.get(`/blog/${postId}/comments`);
    }

    addComment(postId, commentData) {
        return this.api.post(`/blog/${postId}/comments`, commentData);
    }

    // User API
    getProfile() {
        return this.api.get('/user/profile');
    }

    updateProfile(profileData) {
        return this.api.put('/user/profile', profileData);
    }

    getUserBookings() {
        return this.api.get('/user/bookings');
    }

    getUserEnrollments() {
        return this.api.get('/user/enrollments');
    }

    // Authentication API
    login(email, password) {
        return this.api.post('/auth/login', { email, password });
    }

    signup(userData) {
        return this.api.post('/auth/signup', userData);
    }

    logout() {
        return this.api.post('/auth/logout', {});
    }

    resetPassword(email) {
        return this.api.post('/auth/reset-password', { email });
    }

    // Contact API
    sendContactMessage(messageData) {
        return this.api.post('/contact', messageData);
    }

    // Reviews API
    getReviews(itemId) {
        return this.api.get(`/reviews/${itemId}`);
    }

    addReview(itemId, reviewData) {
        return this.api.post(`/reviews/${itemId}`, reviewData);
    }

    deleteReview(reviewId) {
        return this.api.delete(`/reviews/${reviewId}`);
    }
}

/**
 * Repository Pattern - Data access layer
 */
class Repository {
    constructor(dataService, cacheManager) {
        this.service = dataService;
        this.cache = cacheManager;
    }

    /**
     * Get mountains with caching
     */
    async getMountains(filters = {}, forceRefresh = false) {
        const cacheKey = `mountains_${JSON.stringify(filters)}`;
        
        if (!forceRefresh && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const data = await this.service.getMountains(filters);
        this.cache.set(cacheKey, data, 3600000); // 1 hour
        return data;
    }

    /**
     * Get mountain details with caching
     */
    async getMountain(id, forceRefresh = false) {
        const cacheKey = `mountain_${id}`;
        
        if (!forceRefresh && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const data = await this.service.getMountain(id);
        this.cache.set(cacheKey, data, 3600000);
        return data;
    }

    /**
     * Search mountains
     */
    async searchMountains(query) {
        const cacheKey = `mountain_search_${query}`;
        
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const data = await this.service.searchMountains(query);
        this.cache.set(cacheKey, data, 600000); // 10 minutes
        return data;
    }

    /**
     * Get courses
     */
    async getCourses(filters = {}, forceRefresh = false) {
        const cacheKey = `courses_${JSON.stringify(filters)}`;
        
        if (!forceRefresh && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const data = await this.service.getCourses(filters);
        this.cache.set(cacheKey, data, 3600000);
        return data;
    }

    /**
     * Get services
     */
    async getServices(filters = {}, forceRefresh = false) {
        const cacheKey = `services_${JSON.stringify(filters)}`;
        
        if (!forceRefresh && this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const data = await this.service.getServices(filters);
        this.cache.set(cacheKey, data, 3600000);
        return data;
    }

    /**
     * Get blog posts
     */
    async getBlogPosts(filters = {}) {
        const cacheKey = `blog_${JSON.stringify(filters)}`;
        
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }

        const data = await this.service.getBlogPosts(filters);
        this.cache.set(cacheKey, data, 1800000); // 30 minutes
        return data;
    }

    /**
     * Clear specific cache
     */
    clearCache(pattern = null) {
        if (pattern) {
            const keys = this.cache.keys();
            keys.forEach(key => {
                if (new RegExp(pattern).test(key)) {
                    this.cache.remove(key);
                }
            });
        }
    }
}

/**
 * State Management (Simple Store)
 */
class Store {
    constructor() {
        this.state = {
            user: null,
            mountains: [],
            courses: [],
            services: [],
            bookmarks: [],
            favorites: []
        };
        this.listeners = [];
    }

    /**
     * Get state
     */
    getState() {
        return this.state;
    }

    /**
     * Update state
     */
    setState(updates) {
        this.state = { ...this.state, ...updates };
        this.notifyListeners();
    }

    /**
     * Get specific state
     */
    get(key) {
        return this.state[key];
    }

    /**
     * Set specific state
     */
    set(key, value) {
        this.state[key] = value;
        this.notifyListeners();
    }

    /**
     * Subscribe to changes
     */
    subscribe(callback) {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(l => l !== callback);
        };
    }

    /**
     * Notify listeners
     */
    notifyListeners() {
        this.listeners.forEach(callback => callback(this.state));
    }

    /**
     * Reset state
     */
    reset() {
        this.state = {
            user: null,
            mountains: [],
            courses: [],
            services: [],
            bookmarks: [],
            favorites: []
        };
        this.notifyListeners();
    }
}

// Export classes and create global instances
window.APIClient = APIClient;
window.APIError = APIError;
window.DataService = DataService;
window.Repository = Repository;
window.Store = Store;

// Initialize global API client (with fallback to local data)
window.apiClient = new APIClient({
    baseURL: 'https://api.trepdawoud.com'
});

// Initialize data service
window.dataService = new DataService(window.apiClient);

// Initialize repository
window.repository = new Repository(window.dataService, window.appCache);

// Initialize store
window.appStore = new Store();
