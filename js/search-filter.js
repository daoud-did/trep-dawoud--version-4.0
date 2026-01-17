/**
 * TREP DAWOUD - Search and Filter System
 * Advanced search, filtering, and sorting for mountains, courses, and services
 */

class SearchFilterManager {
    constructor(dataSource = []) {
        this.originalData = dataSource;
        this.filteredData = [...dataSource];
        this.searchTerm = '';
        this.filters = {};
        this.sortBy = null;
        this.sortOrder = 'asc';
        this.listeners = [];
    }

    /**
     * Set data source
     */
    setData(data) {
        this.originalData = data;
        this.filteredData = [...data];
        this.applyFilters();
    }

    /**
     * Search in data
     */
    search(term, searchFields = ['name', 'nameEn', 'title', 'shortDesc']) {
        this.searchTerm = term.toLowerCase();
        this.applyFilters();
    }

    /**
     * Apply single filter
     */
    addFilter(filterName, filterValue) {
        this.filters[filterName] = filterValue;
        this.applyFilters();
    }

    /**
     * Remove filter
     */
    removeFilter(filterName) {
        delete this.filters[filterName];
        this.applyFilters();
    }

    /**
     * Clear all filters
     */
    clearFilters() {
        this.filters = {};
        this.searchTerm = '';
        this.applyFilters();
    }

    /**
     * Apply all filters and search
     */
    applyFilters() {
        this.filteredData = this.originalData.filter(item => {
            // Apply search
            if (this.searchTerm) {
                const matchesSearch = 
                    (item.name && item.name.toLowerCase().includes(this.searchTerm)) ||
                    (item.nameEn && item.nameEn.toLowerCase().includes(this.searchTerm)) ||
                    (item.title && item.title.toLowerCase().includes(this.searchTerm)) ||
                    (item.shortDesc && item.shortDesc.toLowerCase().includes(this.searchTerm)) ||
                    (item.location && item.location.toLowerCase().includes(this.searchTerm));

                if (!matchesSearch) return false;
            }

            // Apply filters
            for (const [filterName, filterValue] of Object.entries(this.filters)) {
                if (!filterValue) continue;

                const itemValue = item[filterName];
                
                // Handle array filters (e.g., tags)
                if (Array.isArray(itemValue)) {
                    if (!itemValue.includes(filterValue)) return false;
                }
                // Handle number range filters
                else if (filterName.includes('Min') || filterName.includes('Max')) {
                    const baseField = filterName.replace('Min', '').replace('Max', '');
                    const fieldValue = item[baseField];
                    
                    if (filterName.includes('Min') && fieldValue < filterValue) return false;
                    if (filterName.includes('Max') && fieldValue > filterValue) return false;
                }
                // Handle regular filters
                else if (itemValue !== filterValue) {
                    return false;
                }
            }

            return true;
        });

        // Apply sorting
        if (this.sortBy) {
            this.sort(this.sortBy, this.sortOrder);
        }

        this.notifyListeners();
    }

    /**
     * Sort results
     */
    sort(field, order = 'asc') {
        this.sortBy = field;
        this.sortOrder = order;

        this.filteredData.sort((a, b) => {
            const aVal = a[field];
            const bVal = b[field];

            if (typeof aVal === 'string') {
                return order === 'asc' 
                    ? aVal.localeCompare(bVal)
                    : bVal.localeCompare(aVal);
            }

            return order === 'asc' ? aVal - bVal : bVal - aVal;
        });

        this.notifyListeners();
    }

    /**
     * Get paginated results
     */
    getPaginated(page, pageSize) {
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        return {
            data: this.filteredData.slice(start, end),
            total: this.filteredData.length,
            pages: Math.ceil(this.filteredData.length / pageSize),
            currentPage: page
        };
    }

    /**
     * Get all filtered results
     */
    getResults() {
        return this.filteredData;
    }

    /**
     * Get result count
     */
    getCount() {
        return this.filteredData.length;
    }

    /**
     * Get filter options for a field
     */
    getFilterOptions(field) {
        return [...new Set(this.originalData.map(item => item[field]).filter(Boolean))];
    }

    /**
     * Subscribe to changes
     */
    onChange(callback) {
        this.listeners.push(callback);
    }

    /**
     * Notify all listeners
     */
    notifyListeners() {
        this.listeners.forEach(callback => callback(this.filteredData));
    }

    /**
     * Get search stats
     */
    getStats() {
        return {
            total: this.originalData.length,
            filtered: this.filteredData.length,
            searchTerm: this.searchTerm,
            activeFilters: Object.keys(this.filters).length,
            filters: this.filters
        };
    }
}

/**
 * Advanced search with suggestions
 */
class AdvancedSearch {
    constructor(data = []) {
        this.data = data;
        this.history = [];
        this.suggestions = [];
        this.loadHistory();
    }

    /**
     * Perform advanced search with operators
     */
    search(query) {
        const results = [];
        const keywords = this.parseQuery(query);

        for (const item of this.data) {
            if (this.matchesKeywords(item, keywords)) {
                results.push(item);
            }
        }

        this.addToHistory(query);
        return results;
    }

    /**
     * Parse search query
     * Supports: "term", "field:value", "field:>value", etc.
     */
    parseQuery(query) {
        const keywords = [];
        const parts = query.split(' ');

        for (const part of parts) {
            if (part.includes(':')) {
                const [field, value] = part.split(':');
                keywords.push({ type: 'field', field, value, operator: this.extractOperator(value) });
            } else {
                keywords.push({ type: 'text', value: part.toLowerCase() });
            }
        }

        return keywords;
    }

    /**
     * Extract comparison operator from value
     */
    extractOperator(value) {
        if (value.startsWith('>=')) return { operator: '>=', value: value.slice(2) };
        if (value.startsWith('<=')) return { operator: '<=', value: value.slice(2) };
        if (value.startsWith('>')) return { operator: '>', value: value.slice(1) };
        if (value.startsWith('<')) return { operator: '<', value: value.slice(1) };
        return { operator: '=', value };
    }

    /**
     * Check if item matches keywords
     */
    matchesKeywords(item, keywords) {
        return keywords.every(keyword => {
            if (keyword.type === 'text') {
                return Object.values(item).some(val =>
                    String(val).toLowerCase().includes(keyword.value)
                );
            } else if (keyword.type === 'field') {
                const fieldValue = item[keyword.field];
                if (!fieldValue) return false;

                const op = keyword.operator;
                const searchValue = op.value.toLowerCase();
                const itemValue = String(fieldValue).toLowerCase();

                switch (op.operator) {
                    case '=': return itemValue.includes(searchValue);
                    case '>': return Number(fieldValue) > Number(op.value);
                    case '<': return Number(fieldValue) < Number(op.value);
                    case '>=': return Number(fieldValue) >= Number(op.value);
                    case '<=': return Number(fieldValue) <= Number(op.value);
                    default: return false;
                }
            }
            return true;
        });
    }

    /**
     * Get search suggestions
     */
    getSuggestions(query, limit = 5) {
        const suggestions = new Set();

        // Suggest from history
        this.history.forEach(term => {
            if (term.includes(query)) {
                suggestions.add(term);
            }
        });

        // Suggest from data
        this.data.forEach(item => {
            const name = item.name || item.title || '';
            if (name.toLowerCase().includes(query.toLowerCase())) {
                suggestions.add(name);
            }
        });

        return Array.from(suggestions).slice(0, limit);
    }

    /**
     * Add to search history
     */
    addToHistory(query) {
        if (query && !this.history.includes(query)) {
            this.history.unshift(query);
            if (this.history.length > 20) {
                this.history.pop();
            }
            this.saveHistory();
        }
    }

    /**
     * Save history to localStorage
     */
    saveHistory() {
        localStorage.setItem('search_history', JSON.stringify(this.history));
    }

    /**
     * Load history from localStorage
     */
    loadHistory() {
        const saved = localStorage.getItem('search_history');
        this.history = saved ? JSON.parse(saved) : [];
    }

    /**
     * Clear history
     */
    clearHistory() {
        this.history = [];
        localStorage.removeItem('search_history');
    }

    /**
     * Get history
     */
    getHistory() {
        return this.history;
    }
}

/**
 * Faceted search for complex filtering
 */
class FacetedSearch {
    constructor(data = []) {
        this.data = data;
        this.facets = {};
        this.selectedFacets = {};
        this.buildFacets();
    }

    /**
     * Build facets from data
     */
    buildFacets(facetFields = {}) {
        const defaultFacets = {
            difficulty: 'difficulty',
            continent: 'continent',
            country: 'country',
            elevation: 'elevation',
            level: 'level'
        };

        const finalFacets = { ...defaultFacets, ...facetFields };

        for (const [facetName, fieldName] of Object.entries(finalFacets)) {
            this.facets[facetName] = {};

            this.data.forEach(item => {
                const value = item[fieldName];
                if (value) {
                    this.facets[facetName][value] = (this.facets[facetName][value] || 0) + 1;
                }
            });
        }
    }

    /**
     * Select a facet value
     */
    selectFacet(facetName, value) {
        if (!this.selectedFacets[facetName]) {
            this.selectedFacets[facetName] = [];
        }

        if (!this.selectedFacets[facetName].includes(value)) {
            this.selectedFacets[facetName].push(value);
        }
    }

    /**
     * Deselect a facet value
     */
    deselectFacet(facetName, value) {
        if (this.selectedFacets[facetName]) {
            this.selectedFacets[facetName] = this.selectedFacets[facetName].filter(v => v !== value);
            if (this.selectedFacets[facetName].length === 0) {
                delete this.selectedFacets[facetName];
            }
        }
    }

    /**
     * Get filtered results based on selected facets
     */
    getResults() {
        return this.data.filter(item => {
            for (const [facetName, values] of Object.entries(this.selectedFacets)) {
                const itemFacets = facetName.split('.');
                let itemValue = item;
                
                for (const facet of itemFacets) {
                    itemValue = itemValue[facet];
                }

                if (!values.includes(itemValue)) {
                    return false;
                }
            }
            return true;
        });
    }

    /**
     * Get facet counts
     */
    getFacetCounts(facetName) {
        return this.facets[facetName] || {};
    }

    /**
     * Get all facets
     */
    getAllFacets() {
        return this.facets;
    }

    /**
     * Clear all selections
     */
    clearSelections() {
        this.selectedFacets = {};
    }

    /**
     * Get selected facets
     */
    getSelectedFacets() {
        return this.selectedFacets;
    }
}

// Export classes
window.SearchFilterManager = SearchFilterManager;
window.AdvancedSearch = AdvancedSearch;
window.FacetedSearch = FacetedSearch;
