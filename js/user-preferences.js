/**
 * TREP DAWOUD - Favorites and Rating System
 * User favorites, bookmarks, and ratings
 */

class FavoritesManager {
    constructor(storageKey = 'trep_favorites') {
        this.storageKey = storageKey;
        this.favorites = this.load();
    }

    /**
     * Add item to favorites
     */
    addFavorite(itemId, itemData = {}) {
        if (this.isFavorite(itemId)) {
            return false;
        }

        this.favorites.push({
            id: itemId,
            data: itemData,
            addedAt: Date.now()
        });

        this.save();
        this.notifyListeners('added', itemId);
        return true;
    }

    /**
     * Remove item from favorites
     */
    removeFavorite(itemId) {
        const index = this.favorites.findIndex(f => f.id === itemId);
        if (index === -1) return false;

        this.favorites.splice(index, 1);
        this.save();
        this.notifyListeners('removed', itemId);
        return true;
    }

    /**
     * Toggle favorite
     */
    toggleFavorite(itemId, itemData = {}) {
        if (this.isFavorite(itemId)) {
            return this.removeFavorite(itemId);
        } else {
            return this.addFavorite(itemId, itemData);
        }
    }

    /**
     * Check if item is favorite
     */
    isFavorite(itemId) {
        return this.favorites.some(f => f.id === itemId);
    }

    /**
     * Get all favorites
     */
    getFavorites() {
        return this.favorites;
    }

    /**
     * Get favorites by type
     */
    getFavoritesByType(type) {
        return this.favorites.filter(f => f.data.type === type);
    }

    /**
     * Get favorites count
     */
    getCount() {
        return this.favorites.length;
    }

    /**
     * Get recent favorites
     */
    getRecent(limit = 5) {
        return [...this.favorites]
            .sort((a, b) => b.addedAt - a.addedAt)
            .slice(0, limit);
    }

    /**
     * Clear all favorites
     */
    clearAll() {
        this.favorites = [];
        this.save();
        this.notifyListeners('cleared');
    }

    /**
     * Save to storage
     */
    save() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.favorites));
        } catch (e) {
            console.warn('Failed to save favorites:', e);
        }
    }

    /**
     * Load from storage
     */
    load() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            console.warn('Failed to load favorites:', e);
            return [];
        }
    }

    /**
     * Export favorites
     */
    export(format = 'json') {
        if (format === 'json') {
            return JSON.stringify(this.favorites, null, 2);
        } else if (format === 'csv') {
            let csv = 'ID,Name,Type,Added Date\n';
            this.favorites.forEach(f => {
                csv += `"${f.id}","${f.data.name || ''}","${f.data.type || ''}","${new Date(f.addedAt).toISOString()}"\n`;
            });
            return csv;
        }
        return null;
    }

    /**
     * Import favorites
     */
    import(data, format = 'json') {
        try {
            let imported = [];
            if (format === 'json') {
                imported = JSON.parse(data);
            }
            this.favorites = [...this.favorites, ...imported];
            this.save();
            this.notifyListeners('imported');
            return true;
        } catch (e) {
            console.error('Import failed:', e);
            return false;
        }
    }

    /**
     * Subscribe to changes
     */
    onChange(callback) {
        if (!this.listeners) this.listeners = [];
        this.listeners.push(callback);
    }

    /**
     * Notify listeners
     */
    notifyListeners(action, itemId = null) {
        if (!this.listeners) return;
        this.listeners.forEach(callback => callback(action, itemId));
    }
}

/**
 * Rating System
 */
class RatingSystem {
    constructor(storageKey = 'trep_ratings') {
        this.storageKey = storageKey;
        this.ratings = this.load();
    }

    /**
     * Add or update rating
     */
    rateItem(itemId, rating, review = null) {
        if (rating < 1 || rating > 5) {
            throw new Error('Rating must be between 1 and 5');
        }

        const existingIndex = this.ratings.findIndex(r => r.itemId === itemId);

        const ratingObject = {
            itemId,
            rating,
            review: review || '',
            ratedAt: Date.now(),
            updatedAt: Date.now()
        };

        if (existingIndex !== -1) {
            this.ratings[existingIndex] = ratingObject;
        } else {
            this.ratings.push(ratingObject);
        }

        this.save();
        return true;
    }

    /**
     * Get rating for item
     */
    getRating(itemId) {
        return this.ratings.find(r => r.itemId === itemId) || null;
    }

    /**
     * Get average rating
     */
    getAverageRating(itemIds = null) {
        let ratingsToCalc = this.ratings;
        if (itemIds) {
            ratingsToCalc = this.ratings.filter(r => itemIds.includes(r.itemId));
        }

        if (ratingsToCalc.length === 0) return 0;

        const sum = ratingsToCalc.reduce((acc, r) => acc + r.rating, 0);
        return (sum / ratingsToCalc.length).toFixed(1);
    }

    /**
     * Get rating statistics
     */
    getStats(itemIds = null) {
        let ratingsToCalc = this.ratings;
        if (itemIds) {
            ratingsToCalc = this.ratings.filter(r => itemIds.includes(r.itemId));
        }

        const stats = {
            count: ratingsToCalc.length,
            average: 0,
            distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        };

        if (ratingsToCalc.length === 0) return stats;

        ratingsToCalc.forEach(r => {
            stats.distribution[r.rating]++;
        });

        stats.average = this.getAverageRating(itemIds);
        return stats;
    }

    /**
     * Get all ratings
     */
    getAllRatings() {
        return this.ratings;
    }

    /**
     * Get reviews for item
     */
    getReviews(itemId) {
        return this.ratings
            .filter(r => r.itemId === itemId && r.review)
            .sort((a, b) => b.ratedAt - a.ratedAt);
    }

    /**
     * Delete rating
     */
    deleteRating(itemId) {
        const index = this.ratings.findIndex(r => r.itemId === itemId);
        if (index !== -1) {
            this.ratings.splice(index, 1);
            this.save();
            return true;
        }
        return false;
    }

    /**
     * Clear all ratings
     */
    clearAll() {
        this.ratings = [];
        this.save();
    }

    /**
     * Save to storage
     */
    save() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.ratings));
        } catch (e) {
            console.warn('Failed to save ratings:', e);
        }
    }

    /**
     * Load from storage
     */
    load() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            console.warn('Failed to load ratings:', e);
            return [];
        }
    }

    /**
     * Export ratings
     */
    export(format = 'json') {
        if (format === 'json') {
            return JSON.stringify(this.ratings, null, 2);
        } else if (format === 'csv') {
            let csv = 'Item ID,Rating,Review,Rated Date\n';
            this.ratings.forEach(r => {
                const review = (r.review || '').replace(/"/g, '""');
                csv += `"${r.itemId}",${r.rating},"${review}","${new Date(r.ratedAt).toISOString()}"\n`;
            });
            return csv;
        }
        return null;
    }
}

/**
 * PDF Export Manager
 */
class PDFExporter {
    constructor() {
        this.queue = [];
    }

    /**
     * Export item details to PDF
     */
    async exportItemToPDF(item, filename = null) {
        try {
            // Check if jsPDF is available
            if (typeof jsPDF === 'undefined') {
                throw new Error('jsPDF library not loaded. Add it to your HTML: <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>');
            }

            const doc = new jsPDF();
            const pageHeight = doc.internal.pageSize.getHeight();
            const pageWidth = doc.internal.pageSize.getWidth();
            let yPosition = 20;

            // Title
            doc.setFontSize(24);
            doc.setFont(undefined, 'bold');
            doc.text(item.name || item.title || 'Item', pageWidth / 2, yPosition, { align: 'center' });
            yPosition += 15;

            // Basic info
            doc.setFontSize(12);
            doc.setFont(undefined, 'normal');

            const info = {
                'الموقع / Location': item.location || item.locationEn || '-',
                'الارتفاع / Elevation': item.elevation ? `${item.elevation}m` : '-',
                'المستوى / Level': item.difficulty || item.level || '-',
                'الوصف / Description': item.shortDesc || item.fullDesc || '-'
            };

            for (const [key, value] of Object.entries(info)) {
                if (yPosition > pageHeight - 20) {
                    doc.addPage();
                    yPosition = 20;
                }

                doc.setFont(undefined, 'bold');
                doc.text(key + ':', 20, yPosition);
                doc.setFont(undefined, 'normal');

                const lines = doc.splitTextToSize(String(value), pageWidth - 40);
                doc.text(lines, 20, yPosition + 5);
                yPosition += 10 + (lines.length - 1) * 5;
            }

            // Footer
            yPosition = pageHeight - 10;
            doc.setFontSize(9);
            doc.text('TREP DAWOUD - استكشف الجبال حول العالم', pageWidth / 2, yPosition, { align: 'center' });

            // Save
            const file = filename || `${item.name || 'item'}.pdf`;
            doc.save(file);
            return true;
        } catch (error) {
            console.error('PDF export failed:', error);
            return false;
        }
    }

    /**
     * Export multiple items to PDF
     */
    async exportItemsToPDF(items, filename = 'items.pdf') {
        try {
            if (typeof jsPDF === 'undefined') {
                throw new Error('jsPDF library not loaded');
            }

            const doc = new jsPDF();
            let pageAdded = false;

            for (let i = 0; i < items.length; i++) {
                if (i > 0) {
                    doc.addPage();
                }

                const item = items[i];
                const yOffset = 20;

                doc.setFontSize(18);
                doc.setFont(undefined, 'bold');
                doc.text(`${i + 1}. ${item.name || item.title}`, 20, yOffset);

                doc.setFontSize(11);
                doc.setFont(undefined, 'normal');
                doc.text(item.shortDesc || '', 20, yOffset + 10);
            }

            doc.save(filename);
            return true;
        } catch (error) {
            console.error('PDF export failed:', error);
            return false;
        }
    }
}

/**
 * Bookmark Manager
 */
class BookmarkManager {
    constructor(storageKey = 'trep_bookmarks') {
        this.storageKey = storageKey;
        this.bookmarks = this.load();
    }

    /**
     * Add bookmark
     */
    addBookmark(url, title = null, category = null) {
        if (this.isBookmarked(url)) {
            return false;
        }

        this.bookmarks.push({
            url,
            title: title || url,
            category: category || 'General',
            addedAt: Date.now()
        });

        this.save();
        return true;
    }

    /**
     * Remove bookmark
     */
    removeBookmark(url) {
        const index = this.bookmarks.findIndex(b => b.url === url);
        if (index !== -1) {
            this.bookmarks.splice(index, 1);
            this.save();
            return true;
        }
        return false;
    }

    /**
     * Check if bookmarked
     */
    isBookmarked(url) {
        return this.bookmarks.some(b => b.url === url);
    }

    /**
     * Get all bookmarks
     */
    getAll() {
        return this.bookmarks;
    }

    /**
     * Get bookmarks by category
     */
    getByCategory(category) {
        return this.bookmarks.filter(b => b.category === category);
    }

    /**
     * Save to storage
     */
    save() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.bookmarks));
    }

    /**
     * Load from storage
     */
    load() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    }
}

// Export classes
window.FavoritesManager = FavoritesManager;
window.RatingSystem = RatingSystem;
window.PDFExporter = PDFExporter;
window.BookmarkManager = BookmarkManager;

// Initialize global managers
window.appFavorites = new FavoritesManager();
window.appRatings = new RatingSystem();
window.appPDFExporter = new PDFExporter();
window.appBookmarks = new BookmarkManager();
