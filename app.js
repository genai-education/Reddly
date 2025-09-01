// Enhanced Error Handling & User Feedback System
class NotificationManager {
    constructor() {
        this.container = this.createContainer();
        this.notifications = new Map();
        this.notificationId = 0;
    }

    createContainer() {
        const container = document.createElement('div');
        container.id = 'notification-container';
        container.className = 'notification-container';
        document.body.appendChild(container);
        return container;
    }

    show(message, type = 'info', duration = 5000, options = {}) {
        const id = ++this.notificationId;
        const notification = this.createNotification(id, message, type, options);

        this.container.appendChild(notification);
        this.notifications.set(id, notification);

        // Animate in
        requestAnimationFrame(() => {
            notification.classList.add('notification-show');
        });

        // Auto-remove after duration (unless it's an error with retry)
        if (duration > 0 && !(type === 'error' && options.retryCallback)) {
            setTimeout(() => this.remove(id), duration);
        }

        return id;
    }

    showRetryableError(message, retryCallback, context = {}) {
        return this.show(message, 'error', 0, {
            retryCallback,
            context,
            actions: [
                { text: 'Retry', callback: retryCallback, primary: true },
                { text: 'Dismiss', callback: () => this.remove(this.notificationId) }
            ]
        });
    }

    showProgress(message, progress = 0) {
        const id = this.show(message, 'progress', 0, { progress });
        return {
            id,
            update: (newProgress, newMessage) => this.updateProgress(id, newProgress, newMessage),
            complete: (successMessage) => this.completeProgress(id, successMessage),
            error: (errorMessage, retryCallback) => this.errorProgress(id, errorMessage, retryCallback)
        };
    }

    createNotification(id, message, type, options) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.dataset.id = id;

        const content = document.createElement('div');
        content.className = 'notification-content';

        const icon = document.createElement('div');
        icon.className = 'notification-icon';
        icon.innerHTML = this.getIcon(type);

        const messageEl = document.createElement('div');
        messageEl.className = 'notification-message';
        messageEl.textContent = message;

        content.appendChild(icon);
        content.appendChild(messageEl);

        // Add progress bar for progress notifications
        if (type === 'progress') {
            const progressBar = document.createElement('div');
            progressBar.className = 'notification-progress';
            const progressFill = document.createElement('div');
            progressFill.className = 'notification-progress-fill';
            progressFill.style.width = `${options.progress || 0}%`;
            progressBar.appendChild(progressFill);
            content.appendChild(progressBar);
        }

        // Add action buttons
        if (options.actions) {
            const actions = document.createElement('div');
            actions.className = 'notification-actions';

            options.actions.forEach(action => {
                const button = document.createElement('button');
                button.className = `notification-btn ${action.primary ? 'notification-btn-primary' : ''}`;
                button.textContent = action.text;
                button.onclick = () => {
                    action.callback();
                    if (!action.keepOpen) this.remove(id);
                };
                actions.appendChild(button);
            });

            content.appendChild(actions);
        }

        // Add close button for non-progress notifications
        if (type !== 'progress') {
            const closeBtn = document.createElement('button');
            closeBtn.className = 'notification-close';
            closeBtn.innerHTML = '×';
            closeBtn.onclick = () => this.remove(id);
            content.appendChild(closeBtn);
        }

        notification.appendChild(content);
        return notification;
    }

    getIcon(type) {
        const icons = {
            info: 'ℹ️',
            success: '✅',
            warning: '⚠️',
            error: '❌',
            progress: '⏳'
        };
        return icons[type] || icons.info;
    }

    updateProgress(id, progress, message) {
        const notification = this.notifications.get(id);
        if (!notification) return;

        const progressFill = notification.querySelector('.notification-progress-fill');
        const messageEl = notification.querySelector('.notification-message');

        if (progressFill) progressFill.style.width = `${progress}%`;
        if (message && messageEl) messageEl.textContent = message;
    }

    completeProgress(id, successMessage) {
        const notification = this.notifications.get(id);
        if (!notification) return;

        notification.className = 'notification notification-success';
        const messageEl = notification.querySelector('.notification-message');
        const progressBar = notification.querySelector('.notification-progress');
        const icon = notification.querySelector('.notification-icon');

        if (messageEl) messageEl.textContent = successMessage || 'Completed successfully';
        if (progressBar) progressBar.remove();
        if (icon) icon.innerHTML = this.getIcon('success');

        setTimeout(() => this.remove(id), 3000);
    }

    errorProgress(id, errorMessage, retryCallback) {
        const notification = this.notifications.get(id);
        if (!notification) return;

        notification.className = 'notification notification-error';
        const messageEl = notification.querySelector('.notification-message');
        const progressBar = notification.querySelector('.notification-progress');
        const icon = notification.querySelector('.notification-icon');

        if (messageEl) messageEl.textContent = errorMessage;
        if (progressBar) progressBar.remove();
        if (icon) icon.innerHTML = this.getIcon('error');

        // Add retry button
        if (retryCallback) {
            const actions = document.createElement('div');
            actions.className = 'notification-actions';

            const retryBtn = document.createElement('button');
            retryBtn.className = 'notification-btn notification-btn-primary';
            retryBtn.textContent = 'Retry';
            retryBtn.onclick = () => {
                retryCallback();
                this.remove(id);
            };

            const dismissBtn = document.createElement('button');
            dismissBtn.className = 'notification-btn';
            dismissBtn.textContent = 'Dismiss';
            dismissBtn.onclick = () => this.remove(id);

            actions.appendChild(retryBtn);
            actions.appendChild(dismissBtn);
            notification.querySelector('.notification-content').appendChild(actions);
        }
    }

    remove(id) {
        const notification = this.notifications.get(id);
        if (!notification) return;

        notification.classList.add('notification-hide');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
            this.notifications.delete(id);
        }, 300);
    }

    clear() {
        this.notifications.forEach((_, id) => this.remove(id));
    }
}

// Advanced Theme Management System
class ThemeManager {
    constructor() {
        this.currentTheme = localStorage.getItem('theme') || 'auto';
        this.themeToggle = null;
        this.themeSelect = null;
        this.init();
    }

    init() {
        this.applyTheme(this.currentTheme);
        this.setupEventListeners();
        this.watchSystemTheme();
    }

    setupEventListeners() {
        // Theme toggle button
        this.themeToggle = document.getElementById('themeToggle');
        if (this.themeToggle) {
            this.themeToggle.addEventListener('click', () => this.cycleTheme());
        }

        // Theme select dropdown
        this.themeSelect = document.getElementById('themeSelect');
        if (this.themeSelect) {
            this.themeSelect.value = this.currentTheme;
            this.themeSelect.addEventListener('change', (e) => {
                this.setTheme(e.target.value);
            });
        }
    }

    cycleTheme() {
        const themes = ['light', 'dark', 'auto'];
        const currentIndex = themes.indexOf(this.currentTheme);
        const nextTheme = themes[(currentIndex + 1) % themes.length];
        this.setTheme(nextTheme);
    }

    setTheme(theme) {
        this.currentTheme = theme;
        localStorage.setItem('theme', theme);
        this.applyTheme(theme);
        this.updateThemeIcon();

        if (this.themeSelect) {
            this.themeSelect.value = theme;
        }
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);

        // Apply theme-specific styles
        if (theme === 'dark' || (theme === 'auto' && this.isSystemDark())) {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    }

    updateThemeIcon() {
        if (!this.themeToggle) return;

        const icon = this.themeToggle.querySelector('.theme-icon');
        if (icon) {
            const icons = {
                light: '☀️',
                dark: '🌙',
                auto: '🌓'
            };
            icon.textContent = icons[this.currentTheme] || '🌓';
        }
    }

    watchSystemTheme() {
        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            mediaQuery.addEventListener('change', () => {
                if (this.currentTheme === 'auto') {
                    this.applyTheme('auto');
                }
            });
        }
    }

    isSystemDark() {
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
}

// Advanced Content Organization System
class ContentOrganizer {
    constructor() {
        this.items = [];
        this.filteredItems = [];
        this.currentFilter = 'all';
        this.currentSort = 'date';
        this.searchQuery = '';
        this.tags = new Map();
        this.favorites = new Set();
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
    }

    setupEventListeners() {
        const searchInput = document.getElementById('contentSearch');
        const typeFilter = document.getElementById('typeFilter');
        const sortBy = document.getElementById('sortBy');
        const searchBtn = document.getElementById('searchBtn');

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value.toLowerCase();
                this.applyFilters();
            });
        }

        if (typeFilter) {
            typeFilter.addEventListener('change', (e) => {
                this.currentFilter = e.target.value;
                this.applyFilters();
            });
        }

        if (sortBy) {
            sortBy.addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.applyFilters();
            });
        }

        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                this.performAdvancedSearch();
            });
        }
    }

    addItem(item) {
        const contentItem = {
            id: Date.now() + Math.random(),
            filename: item.filename,
            url: item.url,
            type: item.type,
            size: item.size || 0,
            source: item.source || '',
            timestamp: Date.now(),
            tags: [],
            isFavorite: false,
            metadata: item.metadata || {}
        };

        this.items.push(contentItem);
        this.saveToStorage();
        this.applyFilters();
        return contentItem;
    }

    removeItem(id) {
        this.items = this.items.filter(item => item.id !== id);
        this.favorites.delete(id);
        this.saveToStorage();
        this.applyFilters();
    }

    toggleFavorite(id) {
        const item = this.items.find(item => item.id === id);
        if (item) {
            item.isFavorite = !item.isFavorite;
            if (item.isFavorite) {
                this.favorites.add(id);
            } else {
                this.favorites.delete(id);
            }
            this.saveToStorage();
            this.applyFilters();
        }
    }

    addTag(id, tag) {
        const item = this.items.find(item => item.id === id);
        if (item && !item.tags.includes(tag)) {
            item.tags.push(tag);
            this.saveToStorage();
            this.applyFilters();
        }
    }

    removeTag(id, tag) {
        const item = this.items.find(item => item.id === id);
        if (item) {
            item.tags = item.tags.filter(t => t !== tag);
            this.saveToStorage();
            this.applyFilters();
        }
    }

    applyFilters() {
        let filtered = [...this.items];

        // Apply type filter
        if (this.currentFilter !== 'all') {
            filtered = filtered.filter(item => item.type === this.currentFilter);
        }

        // Apply search query
        if (this.searchQuery) {
            filtered = filtered.filter(item =>
                item.filename.toLowerCase().includes(this.searchQuery) ||
                item.tags.some(tag => tag.toLowerCase().includes(this.searchQuery)) ||
                item.source.toLowerCase().includes(this.searchQuery)
            );
        }

        // Apply sorting
        filtered.sort((a, b) => {
            switch (this.currentSort) {
                case 'date':
                    return b.timestamp - a.timestamp;
                case 'size':
                    return b.size - a.size;
                case 'name':
                    return a.filename.localeCompare(b.filename);
                case 'source':
                    return a.source.localeCompare(b.source);
                default:
                    return 0;
            }
        });

        this.filteredItems = filtered;
        this.updateDisplay();
    }

    updateDisplay() {
        // This will be called by the main app to update the UI
        if (window.redditDownloader) {
            window.redditDownloader.updateContentDisplay(this.filteredItems);
        }
    }

    performAdvancedSearch() {
        // Advanced search with metadata, visual similarity, etc.
        const results = this.items.filter(item => {
            // Implement advanced search logic here
            return this.searchQuery === '' ||
                   item.filename.toLowerCase().includes(this.searchQuery) ||
                   item.tags.some(tag => tag.toLowerCase().includes(this.searchQuery));
        });

        this.filteredItems = results;
        this.updateDisplay();
    }

    detectDuplicates() {
        // Simple duplicate detection based on filename similarity
        const duplicates = [];
        for (let i = 0; i < this.items.length; i++) {
            for (let j = i + 1; j < this.items.length; j++) {
                const similarity = this.calculateSimilarity(this.items[i].filename, this.items[j].filename);
                if (similarity > 0.8) {
                    duplicates.push([this.items[i], this.items[j]]);
                }
            }
        }
        return duplicates;
    }

    calculateSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        const editDistance = this.levenshteinDistance(longer, shorter);
        return (longer.length - editDistance) / longer.length;
    }

    levenshteinDistance(str1, str2) {
        const matrix = [];
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        return matrix[str2.length][str1.length];
    }

    saveToStorage() {
        localStorage.setItem('contentItems', JSON.stringify(this.items));
        localStorage.setItem('favorites', JSON.stringify([...this.favorites]));
    }

    loadFromStorage() {
        const items = localStorage.getItem('contentItems');
        const favorites = localStorage.getItem('favorites');

        if (items) {
            this.items = JSON.parse(items);
        }

        if (favorites) {
            this.favorites = new Set(JSON.parse(favorites));
        }
    }
}

// Enhanced Media Cache for Performance
class MediaCache {
    constructor() {
        this.cache = new Map();
        this.maxSize = 100;
        this.preloadQueue = [];
        this.isPreloading = false;
    }

    set(key, value, metadata = {}) {
        if (this.cache.size >= this.maxSize) {
            this.evictOldest();
        }

        this.cache.set(key, {
            value,
            timestamp: Date.now(),
            accessCount: 0,
            ...metadata
        });
    }

    get(key) {
        const item = this.cache.get(key);
        if (item) {
            item.accessCount++;
            item.lastAccessed = Date.now();
            return item.value;
        }
        return null;
    }

    preloadNext(currentIndex, mediaUrls, count = 3) {
        const toPreload = [];
        for (let i = 1; i <= count; i++) {
            const nextIndex = (currentIndex + i) % mediaUrls.length;
            const mediaItem = mediaUrls[nextIndex];
            if (mediaItem && !this.cache.has(mediaItem.url)) {
                toPreload.push(mediaItem);
            }
        }

        toPreload.forEach(item => this.queuePreload(item));
    }

    queuePreload(mediaItem) {
        if (!this.preloadQueue.find(item => item.url === mediaItem.url)) {
            this.preloadQueue.push(mediaItem);
        }
        this.processPreloadQueue();
    }

    async processPreloadQueue() {
        if (this.isPreloading || this.preloadQueue.length === 0) return;

        this.isPreloading = true;
        const item = this.preloadQueue.shift();

        try {
            if (item.type === 'image') {
                await this.preloadImage(item.url);
            } else if (item.type === 'video') {
                await this.preloadVideo(item.url);
            }
        } catch (error) {
            console.warn('Preload failed:', error);
        }

        this.isPreloading = false;
        setTimeout(() => this.processPreloadQueue(), 100);
    }

    preloadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                this.set(url, img, { type: 'image' });
                resolve(img);
            };
            img.onerror = reject;
            img.src = url;
        });
    }

    preloadVideo(url) {
        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.onloadeddata = () => {
                this.set(url, video, { type: 'video' });
                resolve(video);
            };
            video.onerror = reject;
            video.src = url;
            video.load();
        });
    }

    evictOldest() {
        let oldest = null;
        let oldestTime = Date.now();

        for (const [key, item] of this.cache.entries()) {
            if (item.timestamp < oldestTime) {
                oldestTime = item.timestamp;
                oldest = key;
            }
        }

        if (oldest) {
            this.cache.delete(oldest);
        }
    }

    optimizeMemory() {
        // Remove items not accessed in the last 10 minutes
        const cutoff = Date.now() - (10 * 60 * 1000);
        for (const [key, item] of this.cache.entries()) {
            if ((item.lastAccessed || item.timestamp) < cutoff) {
                this.cache.delete(key);
            }
        }
    }

    clear() {
        this.cache.clear();
        this.preloadQueue = [];
    }
}

// Enhanced Slideshow Manager
class SlideshowManager {
    constructor() {
        this.currentIndex = 0;
        this.mediaItems = [];
        this.isPlaying = false;
        this.playbackSpeed = 1;
        this.zoomLevel = 1;
        this.panX = 0;
        this.panY = 0;
        this.bookmarks = new Set();
        this.history = [];
        this.isPiPMode = false;
        this.isFullscreen = false;
        this.autoplayInterval = null;
        this.init();
    }

    init() {
        this.loadBookmarks();
        this.loadHistory();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();
    }

    setupEventListeners() {
        // Navigation buttons
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const playPauseBtn = document.getElementById('playPauseBtn');

        if (prevBtn) prevBtn.addEventListener('click', () => this.previous());
        if (nextBtn) nextBtn.addEventListener('click', () => this.next());
        if (playPauseBtn) playPauseBtn.addEventListener('click', () => this.togglePlayPause());

        // Zoom controls
        const zoomInBtn = document.getElementById('zoomInBtn');
        const zoomOutBtn = document.getElementById('zoomOutBtn');
        const resetZoomBtn = document.getElementById('resetZoomBtn');

        if (zoomInBtn) zoomInBtn.addEventListener('click', () => this.zoomIn());
        if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => this.zoomOut());
        if (resetZoomBtn) resetZoomBtn.addEventListener('click', () => this.resetZoom());

        // Picture-in-Picture
        const pipBtn = document.getElementById('pipBtn');
        if (pipBtn) pipBtn.addEventListener('click', () => this.togglePiP());

        // Fullscreen
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        if (fullscreenBtn) fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());

        // Bookmark
        const bookmarkBtn = document.getElementById('bookmarkBtn');
        if (bookmarkBtn) bookmarkBtn.addEventListener('click', () => this.toggleBookmark());

        // Share
        const shareBtn = document.getElementById('shareBtn');
        if (shareBtn) shareBtn.addEventListener('click', () => this.shareSlideshow());

        // Speed controls
        const speedBtns = document.querySelectorAll('.speed-btn');
        speedBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const speed = parseFloat(e.target.dataset.speed);
                this.setPlaybackSpeed(speed);
            });
        });

        // Progress bar
        const progressBar = document.getElementById('slideshowProgressBar');
        if (progressBar) {
            progressBar.addEventListener('input', (e) => {
                const progress = parseFloat(e.target.value);
                this.seekTo(progress);
            });
        }

        // Pan and zoom with mouse/touch
        this.setupPanZoom();
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (!this.isActive()) return;

            switch (e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    this.previous();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.next();
                    break;
                case ' ':
                    e.preventDefault();
                    this.togglePlayPause();
                    break;
                case 'f':
                case 'F':
                    e.preventDefault();
                    this.toggleFullscreen();
                    break;
                case 'b':
                case 'B':
                    e.preventDefault();
                    this.toggleBookmark();
                    break;
                case '+':
                case '=':
                    e.preventDefault();
                    this.zoomIn();
                    break;
                case '-':
                    e.preventDefault();
                    this.zoomOut();
                    break;
                case '0':
                    e.preventDefault();
                    this.resetZoom();
                    break;
                case 'Escape':
                    e.preventDefault();
                    this.close();
                    break;
            }
        });
    }

    setupPanZoom() {
        const container = document.getElementById('videoContainer');
        if (!container) return;

        let isDragging = false;
        let startX = 0;
        let startY = 0;
        let startPanX = 0;
        let startPanY = 0;

        container.addEventListener('mousedown', (e) => {
            if (this.zoomLevel > 1) {
                isDragging = true;
                startX = e.clientX;
                startY = e.clientY;
                startPanX = this.panX;
                startPanY = this.panY;
                container.style.cursor = 'grabbing';
            }
        });

        container.addEventListener('mousemove', (e) => {
            if (isDragging && this.zoomLevel > 1) {
                const deltaX = e.clientX - startX;
                const deltaY = e.clientY - startY;
                this.panX = startPanX + deltaX;
                this.panY = startPanY + deltaY;
                this.updateTransform();
            }
        });

        container.addEventListener('mouseup', () => {
            isDragging = false;
            container.style.cursor = this.zoomLevel > 1 ? 'grab' : 'default';
        });

        // Wheel zoom
        container.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            this.zoom(this.zoomLevel + delta, e.clientX, e.clientY);
        });
    }

    open(mediaItems, startIndex = 0) {
        this.mediaItems = mediaItems;
        this.currentIndex = startIndex;
        this.addToHistory(startIndex);

        const modal = document.getElementById('slideshowModal');
        if (modal) {
            modal.style.display = 'block';
            setTimeout(() => modal.classList.add('show'), 10);
        }

        this.loadCurrentMedia();
        this.updateUI();
    }

    close() {
        const modal = document.getElementById('slideshowModal');
        if (modal) {
            modal.classList.remove('show');
            setTimeout(() => modal.style.display = 'none', 300);
        }

        this.stopAutoplay();
        this.exitPiP();
        this.exitFullscreen();
        this.resetZoom();
    }

    previous() {
        if (this.mediaItems.length === 0) return;
        this.currentIndex = (this.currentIndex - 1 + this.mediaItems.length) % this.mediaItems.length;
        this.loadCurrentMedia();
        this.updateUI();
        this.addToHistory(this.currentIndex);
    }

    next() {
        if (this.mediaItems.length === 0) return;
        this.currentIndex = (this.currentIndex + 1) % this.mediaItems.length;
        this.loadCurrentMedia();
        this.updateUI();
        this.addToHistory(this.currentIndex);
    }

    loadCurrentMedia() {
        const container = document.getElementById('videoContainer');
        if (!container || this.mediaItems.length === 0) return;

        const mediaItem = this.mediaItems[this.currentIndex];
        container.innerHTML = '';
        this.resetZoom();

        if (mediaItem.type === 'video') {
            this.loadVideo(mediaItem, container);
        } else {
            this.loadImage(mediaItem, container);
        }
    }

    loadVideo(mediaItem, container) {
        const video = document.createElement('video');
        video.src = mediaItem.url;
        video.controls = true;
        video.autoplay = this.isPlaying;
        video.playbackRate = this.playbackSpeed;
        video.style.maxWidth = '100%';
        video.style.maxHeight = '100%';
        video.style.objectFit = 'contain';

        video.addEventListener('loadedmetadata', () => {
            this.updateProgressBar();
        });

        video.addEventListener('timeupdate', () => {
            this.updateProgressBar();
        });

        container.appendChild(video);
    }

    loadImage(mediaItem, container) {
        const img = document.createElement('img');
        img.src = mediaItem.url;
        img.style.maxWidth = '100%';
        img.style.maxHeight = '100%';
        img.style.objectFit = 'contain';
        img.classList.add('zoomable');

        img.addEventListener('load', () => {
            this.updateProgressBar();
        });

        container.appendChild(img);
    }

    togglePlayPause() {
        const video = document.querySelector('#videoContainer video');
        if (video) {
            if (video.paused) {
                video.play();
                this.isPlaying = true;
                document.getElementById('playPauseBtn').textContent = '⏸️';
            } else {
                video.pause();
                this.isPlaying = false;
                document.getElementById('playPauseBtn').textContent = '▶️';
            }
        } else {
            // For images, toggle autoplay
            this.isPlaying = !this.isPlaying;
            if (this.isPlaying) {
                this.startAutoplay();
                document.getElementById('playPauseBtn').textContent = '⏸️';
            } else {
                this.stopAutoplay();
                document.getElementById('playPauseBtn').textContent = '▶️';
            }
        }
    }

    startAutoplay() {
        this.stopAutoplay();
        const speed = document.getElementById('slideshowSpeed')?.value || 3;
        this.autoplayInterval = setInterval(() => {
            this.next();
        }, speed * 1000);
    }

    stopAutoplay() {
        if (this.autoplayInterval) {
            clearInterval(this.autoplayInterval);
            this.autoplayInterval = null;
        }
    }

    setPlaybackSpeed(speed) {
        this.playbackSpeed = speed;
        const video = document.querySelector('#videoContainer video');
        if (video) {
            video.playbackRate = speed;
        }

        // Update active speed button
        document.querySelectorAll('.speed-btn').forEach(btn => {
            btn.classList.remove('active');
            if (parseFloat(btn.dataset.speed) === speed) {
                btn.classList.add('active');
            }
        });
    }

    zoomIn() {
        this.zoom(this.zoomLevel * 1.2);
    }

    zoomOut() {
        this.zoom(this.zoomLevel / 1.2);
    }

    zoom(level, centerX, centerY) {
        this.zoomLevel = Math.max(0.5, Math.min(5, level));

        if (centerX && centerY) {
            // Zoom towards cursor position
            const container = document.getElementById('videoContainer');
            const rect = container.getBoundingClientRect();
            const x = centerX - rect.left - rect.width / 2;
            const y = centerY - rect.top - rect.height / 2;

            this.panX -= x * (level - this.zoomLevel) / this.zoomLevel;
            this.panY -= y * (level - this.zoomLevel) / this.zoomLevel;
        }

        this.updateTransform();
    }

    resetZoom() {
        this.zoomLevel = 1;
        this.panX = 0;
        this.panY = 0;
        this.updateTransform();
    }

    updateTransform() {
        const media = document.querySelector('#videoContainer img, #videoContainer video');
        if (media) {
            media.style.transform = `scale(${this.zoomLevel}) translate(${this.panX}px, ${this.panY}px)`;
            media.style.cursor = this.zoomLevel > 1 ? 'grab' : 'default';
        }
    }

    isActive() {
        const modal = document.getElementById('slideshowModal');
        return modal && modal.style.display === 'block';
    }

    updateUI() {
        // Update slide counter
        const counter = document.getElementById('slideCounter');
        if (counter && this.mediaItems.length > 0) {
            counter.textContent = `${this.currentIndex + 1} / ${this.mediaItems.length}`;
        }

        // Update bookmark button
        const bookmarkBtn = document.getElementById('bookmarkBtn');
        if (bookmarkBtn) {
            const isBookmarked = this.bookmarks.has(this.currentIndex);
            bookmarkBtn.textContent = isBookmarked ? '🔖' : '📑';
            bookmarkBtn.title = isBookmarked ? 'Remove bookmark' : 'Add bookmark';
        }
    }

    updateProgressBar() {
        const progressBar = document.getElementById('slideshowProgressBar');
        const video = document.querySelector('#videoContainer video');

        if (progressBar && video) {
            const progress = (video.currentTime / video.duration) * 100;
            progressBar.value = progress || 0;
        } else if (progressBar) {
            // For images, show position in slideshow
            const progress = (this.currentIndex / Math.max(1, this.mediaItems.length - 1)) * 100;
            progressBar.value = progress;
        }
    }

    seekTo(progress) {
        const video = document.querySelector('#videoContainer video');
        if (video && video.duration) {
            video.currentTime = (progress / 100) * video.duration;
        } else {
            // For images, seek to position in slideshow
            const targetIndex = Math.round((progress / 100) * (this.mediaItems.length - 1));
            if (targetIndex !== this.currentIndex) {
                this.currentIndex = targetIndex;
                this.loadCurrentMedia();
                this.updateUI();
            }
        }
    }

    toggleBookmark() {
        if (this.bookmarks.has(this.currentIndex)) {
            this.bookmarks.delete(this.currentIndex);
        } else {
            this.bookmarks.add(this.currentIndex);
        }
        this.saveBookmarks();
        this.updateUI();
    }

    saveBookmarks() {
        localStorage.setItem('slideshowBookmarks', JSON.stringify([...this.bookmarks]));
    }

    loadBookmarks() {
        const bookmarks = localStorage.getItem('slideshowBookmarks');
        if (bookmarks) {
            this.bookmarks = new Set(JSON.parse(bookmarks));
        }
    }

    addToHistory(index) {
        this.history.push({
            index,
            timestamp: Date.now(),
            mediaItem: this.mediaItems[index]
        });

        // Keep only last 100 items
        if (this.history.length > 100) {
            this.history = this.history.slice(-100);
        }

        this.saveHistory();
    }

    saveHistory() {
        localStorage.setItem('slideshowHistory', JSON.stringify(this.history));
    }

    loadHistory() {
        const history = localStorage.getItem('slideshowHistory');
        if (history) {
            this.history = JSON.parse(history);
        }
    }

    shareSlideshow() {
        if (this.mediaItems.length === 0) return;

        const currentItem = this.mediaItems[this.currentIndex];
        const shareData = {
            title: 'Reddit Media Slideshow',
            text: `Check out this media: ${currentItem.filename}`,
            url: currentItem.url
        };

        if (navigator.share) {
            navigator.share(shareData);
        } else {
            // Fallback: copy to clipboard
            navigator.clipboard.writeText(currentItem.url).then(() => {
                if (window.redditDownloader?.notificationManager) {
                    window.redditDownloader.notificationManager.show('URL copied to clipboard!', 'success');
                }
            });
        }
    }

    togglePiP() {
        if (this.isPiPMode) {
            this.exitPiP();
        } else {
            this.enterPiP();
        }
    }

    enterPiP() {
        const video = document.querySelector('#videoContainer video');
        if (video && video.requestPictureInPicture) {
            video.requestPictureInPicture().then(() => {
                this.isPiPMode = true;
                document.getElementById('pipBtn').textContent = '📱';
            }).catch(console.error);
        }
    }

    exitPiP() {
        if (document.pictureInPictureElement) {
            document.exitPictureInPicture().then(() => {
                this.isPiPMode = false;
                document.getElementById('pipBtn').textContent = '📺';
            }).catch(console.error);
        }
    }

    toggleFullscreen() {
        if (this.isFullscreen) {
            this.exitFullscreen();
        } else {
            this.enterFullscreen();
        }
    }

    enterFullscreen() {
        const modal = document.getElementById('slideshowModal');
        if (modal && modal.requestFullscreen) {
            modal.requestFullscreen().then(() => {
                this.isFullscreen = true;
                document.getElementById('fullscreenBtn').textContent = '⛶';
            }).catch(console.error);
        }
    }

    exitFullscreen() {
        if (document.fullscreenElement) {
            document.exitFullscreen().then(() => {
                this.isFullscreen = false;
                document.getElementById('fullscreenBtn').textContent = '⛶';
            }).catch(console.error);
        }
    }
}

// Advanced User Preferences Manager
class UserPreferencesManager {
    constructor() {
        this.preferences = {
            theme: 'auto',
            namingPattern: '{username}_{title}_{index}',
            slideshowSpeed: 3,
            autoDownload: false,
            downloadQuality: 'high',
            keyboardShortcuts: {
                'next': 'ArrowRight',
                'previous': 'ArrowLeft',
                'play': 'Space',
                'fullscreen': 'f',
                'bookmark': 'b'
            },
            uiLayout: 'default',
            accessibilityMode: false,
            reducedMotion: false,
            highContrast: false
        };
        this.init();
    }

    init() {
        this.loadPreferences();
        this.setupEventListeners();
        this.applyPreferences();
    }

    setupEventListeners() {
        // Settings panel controls
        const settingsBtn = document.getElementById('settingsBtn');
        const settingsClose = document.getElementById('settingsClose');
        const settingsPanel = document.getElementById('settingsPanel');

        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                settingsPanel?.classList.add('open');
            });
        }

        if (settingsClose) {
            settingsClose.addEventListener('click', () => {
                settingsPanel?.classList.remove('open');
            });
        }

        // Preference controls
        const namingPattern = document.getElementById('namingPattern');
        const slideshowSpeed = document.getElementById('slideshowSpeed');
        const autoDownload = document.getElementById('autoDownload');

        if (namingPattern) {
            namingPattern.value = this.preferences.namingPattern;
            namingPattern.addEventListener('change', (e) => {
                this.setPreference('namingPattern', e.target.value);
            });
        }

        if (slideshowSpeed) {
            slideshowSpeed.value = this.preferences.slideshowSpeed;
            slideshowSpeed.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                this.setPreference('slideshowSpeed', value);
                document.getElementById('speedValue').textContent = `${value}s`;
            });
        }

        if (autoDownload) {
            autoDownload.checked = this.preferences.autoDownload;
            autoDownload.addEventListener('change', (e) => {
                this.setPreference('autoDownload', e.target.checked);
            });
        }

        // Accessibility preferences
        this.setupAccessibilityControls();
    }

    setupAccessibilityControls() {
        // Voice control setup
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            this.setupVoiceControl();
        }

        // Keyboard shortcut customization
        this.setupKeyboardShortcuts();

        // High contrast and reduced motion detection
        this.detectAccessibilityPreferences();
    }

    setupVoiceControl() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';

        this.recognition.onresult = (event) => {
            const command = event.results[0][0].transcript.toLowerCase();
            this.processVoiceCommand(command);
        };

        // Add voice control toggle
        const voiceBtn = document.createElement('button');
        voiceBtn.className = 'icon-btn';
        voiceBtn.innerHTML = '🎤';
        voiceBtn.title = 'Voice Control';
        voiceBtn.addEventListener('click', () => this.toggleVoiceControl());

        const headerControls = document.querySelector('.header-controls');
        if (headerControls) {
            headerControls.appendChild(voiceBtn);
        }
    }

    processVoiceCommand(command) {
        const commands = {
            'next': () => window.redditDownloader?.slideshowManager?.next(),
            'previous': () => window.redditDownloader?.slideshowManager?.previous(),
            'play': () => window.redditDownloader?.slideshowManager?.togglePlayPause(),
            'pause': () => window.redditDownloader?.slideshowManager?.togglePlayPause(),
            'fullscreen': () => window.redditDownloader?.slideshowManager?.toggleFullscreen(),
            'bookmark': () => window.redditDownloader?.slideshowManager?.toggleBookmark(),
            'zoom in': () => window.redditDownloader?.slideshowManager?.zoomIn(),
            'zoom out': () => window.redditDownloader?.slideshowManager?.zoomOut(),
            'close': () => window.redditDownloader?.slideshowManager?.close()
        };

        for (const [key, action] of Object.entries(commands)) {
            if (command.includes(key)) {
                action();
                if (window.redditDownloader?.notificationManager) {
                    window.redditDownloader.notificationManager.show(`Voice command: ${key}`, 'info', 2000);
                }
                break;
            }
        }
    }

    toggleVoiceControl() {
        if (this.recognition) {
            try {
                this.recognition.start();
                if (window.redditDownloader?.notificationManager) {
                    window.redditDownloader.notificationManager.show('Listening for voice commands...', 'info', 3000);
                }
            } catch (error) {
                console.warn('Voice recognition error:', error);
            }
        }
    }

    setupKeyboardShortcuts() {
        // Allow users to customize keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            const shortcuts = this.preferences.keyboardShortcuts;
            const key = e.key;

            // Check for custom shortcuts
            for (const [action, shortcut] of Object.entries(shortcuts)) {
                if (key === shortcut || key.toLowerCase() === shortcut.toLowerCase()) {
                    e.preventDefault();
                    this.executeShortcutAction(action);
                    break;
                }
            }
        });
    }

    executeShortcutAction(action) {
        const actions = {
            'next': () => window.redditDownloader?.slideshowManager?.next(),
            'previous': () => window.redditDownloader?.slideshowManager?.previous(),
            'play': () => window.redditDownloader?.slideshowManager?.togglePlayPause(),
            'fullscreen': () => window.redditDownloader?.slideshowManager?.toggleFullscreen(),
            'bookmark': () => window.redditDownloader?.slideshowManager?.toggleBookmark()
        };

        if (actions[action]) {
            actions[action]();
        }
    }

    detectAccessibilityPreferences() {
        // Detect system preferences
        if (window.matchMedia) {
            // Reduced motion
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
            this.preferences.reducedMotion = reducedMotion.matches;
            reducedMotion.addEventListener('change', (e) => {
                this.setPreference('reducedMotion', e.matches);
            });

            // High contrast
            const highContrast = window.matchMedia('(prefers-contrast: high)');
            this.preferences.highContrast = highContrast.matches;
            highContrast.addEventListener('change', (e) => {
                this.setPreference('highContrast', e.matches);
            });
        }
    }

    setPreference(key, value) {
        this.preferences[key] = value;
        this.savePreferences();
        this.applyPreferences();
    }

    getPreference(key) {
        return this.preferences[key];
    }

    applyPreferences() {
        // Apply reduced motion
        if (this.preferences.reducedMotion) {
            document.body.classList.add('reduced-motion');
        } else {
            document.body.classList.remove('reduced-motion');
        }

        // Apply high contrast
        if (this.preferences.highContrast) {
            document.body.classList.add('high-contrast');
        } else {
            document.body.classList.remove('high-contrast');
        }

        // Apply accessibility mode
        if (this.preferences.accessibilityMode) {
            document.body.classList.add('accessibility-mode');
            this.enhanceAccessibility();
        }
    }

    enhanceAccessibility() {
        // Add ARIA labels to interactive elements
        const buttons = document.querySelectorAll('button:not([aria-label])');
        buttons.forEach(button => {
            if (button.title) {
                button.setAttribute('aria-label', button.title);
            }
        });

        // Ensure proper focus management
        const modal = document.getElementById('slideshowModal');
        if (modal) {
            modal.setAttribute('role', 'dialog');
            modal.setAttribute('aria-modal', 'true');
        }

        // Add skip links
        this.addSkipLinks();
    }

    addSkipLinks() {
        const skipLink = document.createElement('a');
        skipLink.href = '#main-content';
        skipLink.className = 'skip-link sr-only';
        skipLink.textContent = 'Skip to main content';
        skipLink.addEventListener('focus', () => {
            skipLink.classList.remove('sr-only');
        });
        skipLink.addEventListener('blur', () => {
            skipLink.classList.add('sr-only');
        });

        document.body.insertBefore(skipLink, document.body.firstChild);
    }

    generateFilename(post, url) {
        const pattern = this.preferences.namingPattern;
        const title = post.title?.replace(/[^\w\s-]/g, '').substring(0, 50) || 'untitled';
        const username = post.author || 'unknown';
        const index = Date.now();
        const extension = url.split('.').pop()?.split('?')[0] || 'jpg';

        return pattern
            .replace('{username}', username)
            .replace('{title}', title)
            .replace('{index}', index)
            .replace('{extension}', extension) + '.' + extension;
    }

    savePreferences() {
        localStorage.setItem('userPreferences', JSON.stringify(this.preferences));
    }

    loadPreferences() {
        const saved = localStorage.getItem('userPreferences');
        if (saved) {
            this.preferences = { ...this.preferences, ...JSON.parse(saved) };
        }
    }

    exportPreferences() {
        const data = JSON.stringify(this.preferences, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'reddit-downloader-preferences.json';
        a.click();

        URL.revokeObjectURL(url);
    }

    importPreferences(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                this.preferences = { ...this.preferences, ...imported };
                this.savePreferences();
                this.applyPreferences();

                if (window.redditDownloader?.notificationManager) {
                    window.redditDownloader.notificationManager.show('Preferences imported successfully!', 'success');
                }
            } catch (error) {
                if (window.redditDownloader?.notificationManager) {
                    window.redditDownloader.notificationManager.show('Failed to import preferences', 'error');
                }
            }
        };
        reader.readAsText(file);
    }
}

class RedditMediaDownloader {
    constructor() {
        this.downloadBtn = document.getElementById('downloadBtn');
        this.usernameInput = document.getElementById('username');
        this.subredditInput = document.getElementById('subreddit');
        this.keywordInput = document.getElementById('keyword');
        this.directInput = document.getElementById('direct');
        this.limitInput = document.getElementById('limit');
        this.progressBar = document.getElementById('progressBar');
        this.status = document.getElementById('status');
        this.downloadList = document.getElementById('downloadList');
        this.searchTypeRadios = document.querySelectorAll('input[name="searchType"]');
        this.downloadedUrls = new Set();
        this.mediaCount = 0;
        this.totalProcessed = 0;
        this.videoUrls = []; // Initialize videoUrls array
        this.currentSlideIndex = 0; // Initialize currentSlideIndex
        this.suggestedSubreddits = new Set(); // Store suggested subreddits
        this.currentContentFilter = 'all'; // Track current content type filter
        this.cdnEfficiency = { // Track CDN performance for efficiency
            'v.redd.it': { lastWorking: null, successCount: 0, failCount: 0 },
            'preview.redd.it': { lastWorking: null, successCount: 0, failCount: 0 },
            'external-preview.redd.it': { lastWorking: null, successCount: 0, failCount: 0 },
            'i.redd.it': { lastWorking: null, successCount: 0, failCount: 0 },
            'redgifs.com': { lastWorking: null, successCount: 0, failCount: 0 },
            'gfycat.com': { lastWorking: null, successCount: 0, failCount: 0 },
            'imgur.com': { lastWorking: null, successCount: 0, failCount: 0 }
        };
        this.corsProxyEfficiency = { // Track CORS proxy performance
            'https://corsproxy.io/?': { successCount: 0, failCount: 0, lastUsed: null },
            'https://api.codetabs.com/v1/proxy?quest=': { successCount: 0, failCount: 0, lastUsed: null },
            'https://api.allorigins.win/raw?url=': { successCount: 0, failCount: 0, lastUsed: null },
            'https://thingproxy.freeboard.io/fetch/': { successCount: 0, failCount: 0, lastUsed: null },
            'https://cors-anywhere.herokuapp.com/': { successCount: 0, failCount: 0, lastUsed: null },
            'https://crossorigin.me/': { successCount: 0, failCount: 0, lastUsed: null }
        };
        this.suggestedUsernames = new Set(); // Store suggested usernames
        this.suggestionsContainer = null; // Store reference to suggestions container

        // Initialize enhanced systems
        this.notificationManager = new NotificationManager();
        this.mediaCache = new MediaCache();
        this.retryAttempts = new Map(); // Track retry attempts for exponential backoff

        // Initialize advanced systems
        this.themeManager = new ThemeManager();
        this.contentOrganizer = new ContentOrganizer();
        this.slideshowManager = new SlideshowManager();
        this.preferencesManager = new UserPreferencesManager();

        // Make instance globally available for other components
        window.redditDownloader = this;
        this.subredditList = [
            // Fallback list in case JSON fails to load
            "funny", "AskReddit", "gaming", "worldnews", "todayilearned", "aww", "Music", "movies", "memes", "Showerthoughts", "science", "Jokes", "news", "space", "videos", "DIY", "books", "askscience", "nottheonion", "mildlyinteresting", "food", "GetMotivated", "EarthPorn", "explainlikeimfive", "LifeProTips", "gadgets", "Art", "sports", "dataisbeautiful", "Futurology", "gifs", "personalfinance", "photoshopbattles", "Documentaries", "UpliftingNews", "Damnthatsinteresting", "technology", "OldSchoolCool", "WritingPrompts", "wallstreetbets", "history", "philosophy", "wholesomememes", "nosleep", "listentothis", "InternetIsBeautiful", "NatureIsFuckingLit", "relationship_advice", "lifehacks", "interestingasfuck", "travel", "anime", "ContagiousLaughter", "HistoryMemes", "Fitness", "oddlysatisfying", "dadjokes", "NetflixBestOf", "Unexpected", "MadeMeSmile", "EatCheapAndHealthy", "mildlyinfuriating", "ChatGPT", "AdviceAnimals", "BeAmazed", "politics", "FoodPorn", "gardening", "Parenting", "facepalm", "buildapc", "WatchPeopleDieInside", "cars", "CozyPlaces", "MakeupAddiction", "AnimalsBeingBros", "programming", "Frugal", "starterpacks", "socialskills", "malefashionadvice", "tiktokthots", "dating", "nevertellmetheodds", "NoStupidQuestions", "Awwducational", "entertainment", "woodworking", "Tinder", "coolguides", "nutrition", "nasa", "MapPorn", "femalefashionadvice", "technicallythetruth", "foodhacks", "drawing", "TravelHacks", "MealPrepSunday", "formula1", "FortNiteBR", "anime_irl", "AskWomen", "Economics", "Sneakers", "photography", "YouShouldKnow", "biology", "backpacking", "boardgames", "bestof", "popculturechat", "camping", "battlestations", "Shoestring", "streetwear", "Cooking", "Outdoors", "trippinthroughtime", "Survival", "strength_training", "Steam", "psychology", "Entrepreneur", "careerguidance", "slowcooking", "unpopularopinion", "dating_advice", "homeautomation", "bodyweightfitness", "HomeImprovement", "ProgrammerHumor", "solotravel", "scifi", "Design", "hardware", "painting", "ExpectationVsReality", "woahdude", "learnprogramming", "MaliciousCompliance", "MovieDetails", "roadtrip", "MyPeopleNeedMe", "comicbooks", "running", "motorcycles", "ThriftStoreHauls", "compsci", "spaceporn", "Baking", "Nails", "HighQualityGifs", "CustomerSuccess", "productivity", "standupcomedy", "math", "podcasts", "reactiongifs", "changemyview", "chemistry", "sciencememes", "15minutefood", "pcgaming", "WeAreTheMusicMakers", "PrequelMemes","RelationshipMemes", "DigitalPainting", "oddlyspecific", "DiWHY", "spacex", "singularity", "Predictive Modeling", "Health", "MMA", "Dataplant", "OutOfTheLoop", "indieheads", "UFOs", "ArtPorn", "HealthyFood", "Meditation", "google", "recipes", "homestead", "HolUp", "predictivemodeling", "JapanTravel", "OUTFITS", "modelcontextprotocols", "Games"
        ];

        // Load saved suggestions from localStorage if available
        this.loadSavedSuggestions();

        console.log('[INIT] RedditMediaDownloader initialized');
        this.setupEventListeners();
        this.createSlideshowModal();
        this.createRandomButton();
        
        // Load the JSON file after initialization
        this.loadSubredditList().catch(error => {
            console.warn('[SUBREDDITS] Using fallback list due to error:', error);
        });

        // Initialize suggestions UI
        this.updateAllSuggestions();

        // Setup advanced features
        this.setupAdvancedFeatures();

        // Add theme support (legacy - now handled by ThemeManager)
        this.currentTheme = 'dark'; // Default theme
        this.themes = {
            dark: {
                background: '#1a1a1b',
                text: '#ffffff',
                buttonBg: 'rgba(0, 0, 0, 0.5)',
                buttonHover: 'rgba(0, 0, 0, 0.7)',
                accent: '#0079d3'
            },
            light: {
                background: '#ffffff',
                text: '#1a1a1b',
                buttonBg: 'rgba(255, 255, 255, 0.5)',
                buttonHover: 'rgba(255, 255, 255, 0.7)',
                accent: '#0079d3'
            },
            retro: {
                background: '#2d2d2d',
                text: '#00ff00',
                buttonBg: 'rgba(0, 255, 0, 0.2)',
                buttonHover: 'rgba(0, 255, 0, 0.4)',
                accent: '#00ff00'
            }
        };
        
        // Add auto-advance settings
        this.autoAdvance = false;
        this.autoAdvanceInterval = 5000; // 5 seconds default
        this.autoAdvanceTimer = null;

        // Add videos-only filter state
        this.videosOnly = false;
        this.filteredVideoUrls = [];

        // Add URL cache
        this.mediaUrlCache = new Map();
        
        // Add download queue
        this.downloadQueue = [];
        this.isProcessingQueue = false;

        this.autoDiscoverMode = false;
        this.autoDiscoverInterval = null;
        this.currentDiscoveryIndex = 0;
        this.allSuggestions = [];
    }

    setupEventListeners() {
        this.downloadBtn.addEventListener('click', () => this.startDownload());
        console.log('[EVENT] Download button event listener attached');
        this.searchTypeRadios.forEach(radio => {
            radio.addEventListener('change', () => this.handleSearchTypeChange());
        });
        console.log('[EVENT] Search type radio event listeners attached');
    }

    handleSearchTypeChange() {
        const searchType = document.querySelector('input[name="searchType"]:checked').value;
        console.log(`[UI] Search type changed to: ${searchType}`);
        
        // Hide all inputs first
        this.usernameInput.style.display = 'none';
        this.subredditInput.style.display = 'none';
        this.keywordInput.style.display = 'none';
        this.directInput.style.display = 'none';

        // Show relevant input based on search type
        switch(searchType) {
            case 'user':
                this.usernameInput.style.display = 'block';
                this.usernameInput.required = true;
                this.subredditInput.required = false;
                this.keywordInput.required = false;
                this.directInput.required = false;
                break;
            case 'subreddit':
                this.subredditInput.style.display = 'block';
                this.subredditInput.required = true;
                this.usernameInput.required = false;
                this.keywordInput.required = false;
                this.directInput.required = false;
                break;
            case 'keyword':
                this.keywordInput.style.display = 'block';
                this.keywordInput.required = true;
                this.usernameInput.required = false;
                this.subredditInput.required = false;
                this.directInput.required = false;
                break;
            case 'direct':
                this.directInput.style.display = 'block';
                this.directInput.required = true;
                this.usernameInput.required = false;
                this.subredditInput.required = false;
                this.keywordInput.required = false;
                break;
        }
    }

    async startDownload() {
        const searchType = document.querySelector('input[name="searchType"]:checked').value;
        this.currentSearchType = searchType; // Store for use in addDownloadItem
        let searchValue;

        switch(searchType) {
            case 'user':
                searchValue = this.usernameInput.value.trim();
                break;
            case 'subreddit':
                searchValue = this.subredditInput.value.trim();
                break;
            case 'keyword':
                searchValue = this.keywordInput.value.trim();
                break;
            case 'direct':
                searchValue = this.directInput.value.trim();
                break;
        }

        const limit = this.limitInput.value ? parseInt(this.limitInput.value) : 100;

        console.log(`[START] Download requested for ${searchType}: ${searchValue}, limit: ${limit}`);

        if (!searchValue) {
            this.notificationManager.show(
                `Please enter a ${searchType === 'user' ? 'Reddit username' :
                                searchType === 'subreddit' ? 'subreddit name' :
                                searchType === 'keyword' ? 'search keyword' :
                                searchType === 'direct' ? 'media URL' :
                                'search value'}`,
                'warning'
            );
            console.warn('[WARN] No search value entered');
            return;
        }

        if (searchType === 'direct') {
            await this.handleDirectDownload(searchValue);
            return;
        }

        if (limit < 1 || limit > 1000) {
            this.notificationManager.show('Please enter a valid limit between 1 and 1000', 'warning');
            console.warn('[WARN] Invalid limit value');
            return;
        }

        this.resetUI();
        this.setButtonLoading(this.downloadBtn, true);

        // Show progress notification
        const progressNotification = this.notificationManager.showProgress('Fetching posts...', 0);
        console.log('[INFO] UI reset, fetching posts...');

        try {
            const posts = await this.fetchRedditPosts(searchType, searchValue, limit, progressNotification);
            console.log(`[FETCH] Retrieved ${posts.length} posts from API`);

            if (posts.length === 0) {
                progressNotification.error('No posts found', () => this.startDownload());
                this.setButtonLoading(this.downloadBtn, false);

                // Remove the failed suggestion
                if (searchType === 'user') {
                    this.suggestedUsernames.delete(searchValue);
                } else if (searchType === 'subreddit') {
                    this.suggestedSubreddits.delete(searchValue);
                }
                this.saveSuggestions();
                this.updateAllSuggestions();
                return;
            }

            progressNotification.update(50, 'Processing posts...');

            // --- SMARTER: Extract and filter suggestions for relevance ---
            let keywordCounts = {};
            let subredditCounts = {};
            let usernameCounts = {};
            let flairSet = new Set();
            posts.forEach(post => {
                if (!post.data) return;
                // Subreddit
                if (post.data.subreddit) {
                    const sub = post.data.subreddit;
                    subredditCounts[sub] = (subredditCounts[sub] || 0) + 1;
                }
                // Username
                if (post.data.author && post.data.author !== '[deleted]' && post.data.author !== 'AutoModerator') {
                    const user = post.data.author;
                    usernameCounts[user] = (usernameCounts[user] || 0) + 1;
                }
                // Flair/tags
                if (post.data.link_flair_text) {
                    post.data.link_flair_text.split(/\W+/).forEach(word => {
                        if (word && word.length > 2) flairSet.add(word.toLowerCase());
                    });
                }
                if (post.data.author_flair_text) {
                    post.data.author_flair_text.split(/\W+/).forEach(word => {
                        if (word && word.length > 2) flairSet.add(word.toLowerCase());
                    });
                }
                // Keywords from title
                if (post.data.title) {
                    post.data.title.split(/\W+/).forEach(word => {
                        if (word && word.length > 2 && !/^(the|and|for|but|with|you|are|was|that|have|this|from|they|will|not|all|can|has|just|out|now|get|one|about|who|would|when|which|their|there|what|your|more|like|some|could|them|other|than|then|into|only|also|over|such|may|new|any|our|his|her|him|she|did|how|had|its|too|off|see|why|let|use|way|yet|own|per|via|top|big|old|day|man|men|woman|women|boy|girl|kids|kid|fun|funny|best|good|bad|great|cool|nice|love|life|news|ask|show|help|make|made|post|posts|reddit|user|subreddit)$/i.test(word)) {
                            keywordCounts[word.toLowerCase()] = (keywordCounts[word.toLowerCase()] || 0) + 1;
                        }
                    });
                }
                // Keywords from selftext
                if (post.data.selftext) {
                    post.data.selftext.split(/\W+/).forEach(word => {
                        if (word && word.length > 2 && !/^(the|and|for|but|with|you|are|was|that|have|this|from|they|will|not|all|can|has|just|out|now|get|one|about|who|would|when|which|their|there|what|your|more|like|some|could|them|other|than|then|into|only|also|over|such|may|new|any|our|his|her|him|she|did|how|had|its|too|off|see|why|let|use|way|yet|own|per|via|top|big|old|day|man|men|woman|women|boy|girl|kids|kid|fun|funny|best|good|bad|great|cool|nice|love|life|news|ask|show|help|make|made|post|posts|reddit|user|subreddit)$/i.test(word)) {
                            keywordCounts[word.toLowerCase()] = (keywordCounts[word.toLowerCase()] || 0) + 1;
                        }
                    });
                }
            });
            // Filter: Only keep keywords that appear in at least 2 posts, top 50
            const topKeywords = Object.entries(keywordCounts)
                .filter(([word, count]) => count >= 2)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 50)
                .map(([word]) => word);
            // Filter: Only keep subreddits that appear in at least 2 posts, not generic, top 10
            const genericSubs = new Set(["all","popular","funny","pics","AskReddit","news","videos","aww","memes"]);
            const topSubreddits = Object.entries(subredditCounts)
                .filter(([sub, count]) => count >= 2 && !genericSubs.has(sub))
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([sub]) => sub);
            // Filter: Only keep usernames that appear in at least 2 posts, not throwaways, top 10
            const throwawayPatterns = [/^user\d+$/i, /^throwaway/i, /^test/i, /^anon/i];
            const topUsernames = Object.entries(usernameCounts)
                .filter(([user, count]) => count >= 2 && !throwawayPatterns.some(re => re.test(user)))
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([user]) => user);
            // Flair/tags: up to 20
            const topFlair = Array.from(flairSet).slice(0, 20);
            // Clear previous suggestions
            this.suggestedSubreddits.clear();
            this.suggestedUsernames.clear();
            // Add to suggestions
            topSubreddits.forEach(sub => this.suggestedSubreddits.add(sub));
            topUsernames.forEach(user => this.suggestedUsernames.add(user));
            topFlair.forEach(word => this.suggestedSubreddits.add(word));
            topKeywords.forEach(word => this.suggestedSubreddits.add(word));
            this.saveSuggestions();
            this.updateAllSuggestions();
            // --- END SMARTER ---

            progressNotification.complete('Posts fetched successfully');
            await this.processPosts(posts);
        } catch (error) {
            console.error('[ERROR] Fetch or processing failed:', error);

            // Show retryable error notification
            this.notificationManager.showRetryableError(
                `Error: ${error.message}`,
                () => this.startDownload(),
                { searchType, searchValue, limit }
            );

            this.setButtonLoading(this.downloadBtn, false);

            // Remove the failed suggestion
            if (searchType === 'user') {
                this.suggestedUsernames.delete(searchValue);
            } else if (searchType === 'subreddit') {
                this.suggestedSubreddits.delete(searchValue);
            }
            this.saveSuggestions();
            this.updateAllSuggestions();
        }
    }

    // Enhanced button loading states
    setButtonLoading(button, loading) {
        if (loading) {
            button.classList.add('loading');
            button.disabled = true;
            button.dataset.originalText = button.textContent;
        } else {
            button.classList.remove('loading');
            button.disabled = false;
            if (button.dataset.originalText) {
                button.textContent = button.dataset.originalText;
            }
        }
    }

    // Enhanced retry mechanism with exponential backoff
    async retryWithBackoff(operation, maxRetries = 3, baseDelay = 1000) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await operation();
            } catch (error) {
                if (attempt === maxRetries) {
                    throw error;
                }

                const delay = baseDelay * Math.pow(2, attempt - 1);
                console.log(`[RETRY] Attempt ${attempt} failed, retrying in ${delay}ms...`);

                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }

    async fetchRedditPosts(searchType, searchValue, limit, progressNotification = null) {
        console.log(`[API] Starting fetch for ${searchType}: ${searchValue}, limit: ${limit}`);

        const corsProxies = [
            `https://corsproxy.io/?`, // PRIORITY: Only working proxy - try first
            `https://api.codetabs.com/v1/proxy?quest=`,
            `https://api.allorigins.win/raw?url=`,
            `https://thingproxy.freeboard.io/fetch/`,
            `https://cors-anywhere.herokuapp.com/`,
            `https://crossorigin.me/`
        ];

        let lastError = null;
        let allPosts = [];
        let after = null;
        const maxAttempts = Math.ceil(limit / 25) + 1;
        let attempts = 0;

        while (allPosts.length < limit && attempts < maxAttempts) {
            attempts++;
            console.log(`[API] Fetch attempt ${attempts}, current posts: ${allPosts.length}`);

            // Update progress
            if (progressNotification) {
                const progress = Math.min((allPosts.length / limit) * 40, 40);
                progressNotification.update(progress, `Fetching posts... (${allPosts.length}/${limit})`);
            }

            const remainingLimit = Math.min(limit - allPosts.length, 25);
            let baseUrl;

            // Build URL based on search type
            switch (searchType) {
                case 'user':
                    baseUrl = `https://www.reddit.com/user/${searchValue}/submitted/.json?limit=25&include_over_18=on&raw_json=1${after ? `&after=${after}` : ''}`;
                    break;
                case 'subreddit':
                    baseUrl = `https://www.reddit.com/r/${searchValue}/.json?limit=25&include_over_18=on&raw_json=1${after ? `&after=${after}` : ''}`;
                    break;
                case 'keyword':
                    const encodedQuery = encodeURIComponent(searchValue);
                    baseUrl = `https://www.reddit.com/search.json?q=${encodedQuery}&limit=25&include_over_18=on&raw_json=1&sort=relevance&type=link${after ? `&after=${after}` : ''}`;
                    break;
                default:
                    throw new Error(`Unsupported search type: ${searchType}`);
            }

            let success = false;

            // Try direct Reddit API access first (no proxy)
            try {
                console.log('[API] Trying direct Reddit API access...');
                console.log(`[API] Direct URL: ${baseUrl}`);

                const directResponse = await this.retryWithBackoff(async () => {
                    return await fetch(baseUrl, {
                        headers: {
                            'Accept': 'application/json, text/plain, */*',
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                            'Accept-Language': 'en-US,en;q=0.9',
                            'Cache-Control': 'no-cache',
                            'Pragma': 'no-cache'
                        },
                        mode: 'cors',
                        credentials: 'omit'
                    });
                }, 2, 1000);

                if (directResponse.ok) {
                    console.log('[API] Direct Reddit API access successful');
                    const data = await directResponse.json();
                    const posts = this.processRedditResponse(data, searchValue, remainingLimit);

                    if (posts && posts.length > 0) {
                        allPosts.push(...posts);
                        after = data.data?.after || null;
                        success = true;
                        console.log(`[API] Direct access got ${posts.length} posts, total: ${allPosts.length}`);
                    }
                }
            } catch (error) {
                console.log(`[API] Direct Reddit API access failed: ${error.message}`);
            }

            // If direct access failed, try CORS proxies
            let proxySuccess = false;
            if (!success) {
                console.log('[API] Direct access failed, trying CORS proxies...');
            for (const proxy of corsProxies) {
                try {

                    const apiUrl = proxy + encodeURIComponent(baseUrl);
                    console.log(`[API] Trying proxy: ${proxy.substring(0, 30)}...`);
                    console.log(`[API] Base URL: ${baseUrl}`);

                    const response = await this.retryWithBackoff(async () => {
                        return await fetch(apiUrl, {
                            headers: {
                                'Accept': 'application/json',
                                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                                'Accept-Language': 'en-US,en;q=0.9',
                                'Cache-Control': 'no-cache',
                                'Pragma': 'no-cache'
                            },
                            mode: 'cors',
                            credentials: 'omit'
                        });
                    }, 3, 1000);

                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }

                    const responseText = await response.text();
                    console.log(`[API] Response length: ${responseText.length} characters`);

                    let data;
                    try {
                        data = JSON.parse(responseText);
                    } catch (e) {
                        console.error('[API] JSON parse error:', e);
                        console.error('[API] Response preview:', responseText.substring(0, 500));
                        throw new Error('Invalid JSON response from Reddit API');
                    }

                    // Handle different response formats
                    if (!data || !data.data) {
                        console.error('[API] Invalid response structure:', data);
                        throw new Error('Invalid response format from Reddit API');
                    }

                    if (!Array.isArray(data.data.children)) {
                        console.error('[API] No children array in response:', data.data);
                        throw new Error('No posts found in API response');
                    }

                    const posts = data.data.children;
                    console.log(`[API] Found ${posts.length} posts in this batch`);

                    // Filter out invalid posts
                    const validPosts = posts.filter(post => {
                        if (!post || !post.data) {
                            console.warn('[API] Skipping invalid post:', post);
                            return false;
                        }
                        return true;
                    });

                    console.log(`[API] ${validPosts.length} valid posts after filtering`);

                    // Update pagination token
                    after = data.data.after;

                    // Add posts to our collection
                    allPosts = allPosts.concat(validPosts);
                    proxySuccess = true;
                    success = true;

                    // Track CORS proxy success
                    this.trackCORSProxySuccess(proxy);
                    console.log(`[API] Proxy success: ${proxy.substring(0, 30)}...`);

                    // If we have enough posts or no more pages, break
                    if (allPosts.length >= limit || !after) {
                        console.log(`[API] Stopping: ${allPosts.length >= limit ? 'limit reached' : 'no more pages'}`);
                        break;
                    }

                    // Wait before next request
                    await new Promise(resolve => setTimeout(resolve, 1500));
                    break; // Success, exit proxy loop

                } catch (error) {
                    console.error(`[API] Proxy ${proxy.substring(0, 30)}... failed:`, error.message);

                    // Track CORS proxy failure
                    this.trackCORSProxyFailure(proxy);

                    lastError = error;
                    await new Promise(resolve => setTimeout(resolve, 2000));
                }
            }

            // If both direct access and all proxies failed for this attempt, break
            if (!success) {
                console.error('[API] All access methods failed for this attempt');
                if (allPosts.length === 0) {
                    break;
                }
            }
            }
        }

        // Trim to requested limit
        allPosts = allPosts.slice(0, limit);

        console.log(`[API] Final result: ${allPosts.length} posts`);

        if (allPosts.length === 0) {
            const searchTypeText = searchType === 'user' ? 'user' :
                                 searchType === 'subreddit' ? 'subreddit' :
                                 searchType === 'keyword' ? 'keyword search' : searchType;
            throw lastError || new Error(`No posts found for ${searchTypeText}: ${searchValue}`);
        }

        return allPosts;
    }

    async processPosts(posts) {
        console.log(`[PROCESS] Starting to process ${posts.length} posts`);

        // Show processing progress
        const processProgress = this.notificationManager.showProgress('Processing posts...', 0);

        // Clear previous results
        this.videoUrls = [];

        // First pass: find all media URLs
        const mediaPosts = posts.filter(post => {
            const urls = this.extractMediaUrls(post.data);
            if (urls.length > 0) {
                console.log(`[PROCESS] Found media in post ${post.data.id}:`, urls);
                // Add to slideshow immediately
                urls.forEach(mediaItem => {
                    const slideshowItem = {
                        url: mediaItem.url,
                        filename: this.generateFilename(post.data, mediaItem.url),
                        type: mediaItem.type,
                        postUrl: mediaItem.postUrl || post.data.url,
                        originalUrl: mediaItem.originalUrl || mediaItem.url,
                        embedUrl: mediaItem.embedUrl,
                        isNSFW: post.data.over_18 || false,
                        subreddit: post.data.subreddit,
                        author: post.data.author,
                        title: post.data.title
                    };
                    this.videoUrls.push(slideshowItem);

                    // Also add to content organizer
                    if (this.contentOrganizer) {
                        this.contentOrganizer.addItem(slideshowItem);
                    }
                });
                return true;
            } else {
                console.log(`[PROCESS] No media found in post ${post.data.id}`);
                return false;
            }
        });

        this.mediaCount = mediaPosts.length;
        this.totalProcessed = 0;
        console.log(`[PROCESS] Media posts found: ${this.mediaCount}`);

        if (this.mediaCount === 0) {
            processProgress.error('No media posts found', () => this.startDownload());
            this.setButtonLoading(this.downloadBtn, false);
            console.warn('[PROCESS] No media posts found');
            return;
        }

        processProgress.update(20, `Found ${this.mediaCount} media posts. Starting downloads...`);

        try {
            // Process downloads in parallel with a concurrency limit
            const CONCURRENT_DOWNLOADS = 3;
            const chunks = this.chunkArray(mediaPosts, CONCURRENT_DOWNLOADS);

            for (let i = 0; i < chunks.length; i++) {
                const chunk = chunks[i];
                await Promise.all(chunk.map(post => this.processMediaPost(post)));
                this.totalProcessed += chunk.length;

                // Update both progress systems
                const progress = 20 + (this.totalProcessed / this.mediaCount) * 80;
                processProgress.update(progress, `Downloaded ${this.totalProcessed}/${this.mediaCount} items`);
                this.updateProgress();

                console.log(`[PROCESS] Processed ${this.totalProcessed}/${this.mediaCount}`);
            }

            processProgress.complete(`Successfully downloaded ${this.totalProcessed} media items!`);
            this.setButtonLoading(this.downloadBtn, false);

            // Start preloading for slideshow
            if (this.videoUrls.length > 0) {
                this.mediaCache.preloadNext(0, this.videoUrls, 3);
            }

            console.log('[COMPLETE] Download complete!');

        } catch (error) {
            console.error('[ERROR] Processing failed:', error);
            processProgress.error('Download processing failed', () => this.startDownload());
            this.setButtonLoading(this.downloadBtn, false);
        }
    }

    chunkArray(array, size) {
        const chunks = [];
        for (let i = 0; i < array.length; i += size) {
            chunks.push(array.slice(i, i + size));
        }
        return chunks;
    }

    async processMediaPost(post) {
        const urls = this.extractMediaUrls(post);
        if (!urls.length) {
            console.log(`[SKIP] No media found in post ${post.id || ''}`);
            return;
        }

        // Process all media items for this post in parallel
        await Promise.all(urls.map(async (mediaItem) => {
            if (this.downloadedUrls.has(mediaItem.url)) {
                console.log(`[DUPLICATE] Already downloaded: ${mediaItem.url}`);
                return;
            }
            this.downloadedUrls.add(mediaItem.url);

            const filename = this.generateFilename(post, mediaItem.url);

            // Create loading item first
            const loadingItem = this.addDownloadItem(filename, 'loading', '', mediaItem.originalUrl, this.currentSearchType);

            try {
                console.log(`[DOWNLOAD] Downloading: ${mediaItem.url} as ${filename}`);

                // Use retry mechanism with exponential backoff
                const response = await this.retryWithBackoff(async () => {
                    const headers = {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Accept': '*/*',
                        'Accept-Language': 'en-US,en;q=0.9',
                        'Referer': 'https://www.reddit.com/',
                        'Origin': 'https://www.reddit.com',
                        'Cache-Control': 'no-cache',
                        'Pragma': 'no-cache'
                    };

                    // Handle NSFW content properly
                    if (post.over_18) {
                        headers['Cookie'] = 'over18=1; reddit_session=1';
                        headers['credentials'] = 'include';
                    }

                    console.log(`[DOWNLOAD] Attempting to fetch: ${mediaItem.url}`);
                    console.log(`[DOWNLOAD] NSFW: ${post.over_18 ? 'Yes' : 'No'}`);

                    const response = await fetch(mediaItem.url, {
                        headers,
                        mode: 'cors',
                        credentials: post.over_18 ? 'include' : 'omit'
                    });

                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }

                    return response;
                }, 3, 1500);

                const blob = await response.blob();
                if (blob.size === 0) {
                    throw new Error('Downloaded file is empty');
                }

                const downloadUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = downloadUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(downloadUrl);

                // Update the loading item to success
                this.updateDownloadItem(loadingItem, 'success', post.over_18 ? 'NSFW' : '');
                console.log(`[SUCCESS] Downloaded: ${filename}`);

            } catch (error) {
                // Update the loading item to error
                this.updateDownloadItem(loadingItem, 'error', error.message);
                console.error(`[ERROR] Failed to download ${filename}:`, error);
            }
        }));
    }

    // Update existing download item
    updateDownloadItem(item, status, additionalInfo = '') {
        if (!item) return;

        // Remove loading class and add new status
        item.classList.remove('loading');
        item.className = `download-item ${status}`;

        // Update status text
        const statusSpan = item.querySelector('.status');
        if (statusSpan) {
            let statusText = status === 'success' ? 'Downloaded' : `Error: ${additionalInfo}`;
            if (status === 'success' && additionalInfo) {
                statusText += ` (${additionalInfo})`;
            }
            statusSpan.textContent = statusText;
        }

        // Add ripple effect for success
        if (status === 'success') {
            item.classList.add('ripple');
            // Show success micro-animation
            setTimeout(() => {
                item.style.transform = 'scale(1.02)';
                setTimeout(() => {
                    item.style.transform = '';
                }, 200);
            }, 100);
        }
    }

    generateFilename(post, url) {
        const timestamp = post.created_utc
            ? new Date(post.created_utc * 1000).toISOString()
            : new Date().toISOString();
        const extension = url.split('.').pop().split('?')[0].split('&')[0];
        // Use subreddit for subreddit downloads, author for user downloads
        let prefix = '';
        if (post.subreddit) {
            prefix = post.subreddit;
        } else if (post.author) {
            prefix = post.author;
        } else {
            prefix = 'reddit';
        }
        const nsfwTag = post.over_18 ? '_NSFW' : '';
        const filename = `${prefix}_${timestamp}_${post.id || ''}${nsfwTag}.${extension}`;
        console.log(`[FILENAME] Generated filename: ${filename}`);
        return filename;
    }

    addDownloadItem(filename, status, additionalInfo = '', originalUrl = '', searchType = null) {
        console.log('[DEBUG] Adding download item:', { filename, status, originalUrl });

        // Extract username or subreddit from filename
        const match = filename.match(/^([^_]+)_/);
        if (match && match[1]) {
            const value = match[1];
            // If searchType is provided, add to the correct set
            if (searchType === 'user') {
                this.suggestedUsernames.add(value);
            } else if (searchType === 'subreddit') {
                this.suggestedSubreddits.add(value);
            } else {
                // Fallback: add to both
                this.suggestedUsernames.add(value);
                this.suggestedSubreddits.add(value);
            }
            this.saveSuggestions();
            this.updateAllSuggestions();
        }

        const item = document.createElement('div');
        item.className = `download-item ${status}`;

        // Add loading state initially
        if (status === 'loading') {
            item.classList.add('loading');
        }

        const filenameContainer = document.createElement('div');
        filenameContainer.style.display = 'flex';
        filenameContainer.style.alignItems = 'center';
        filenameContainer.style.gap = '8px';

        const filenameLink = document.createElement('a');
        filenameLink.className = 'filename';
        filenameLink.textContent = filename;
        filenameLink.href = originalUrl;
        filenameLink.target = '_blank';
        filenameLink.style.textDecoration = 'none';
        filenameLink.style.color = '#1a1a1b';
        filenameLink.title = 'Click to view original media';

        // Create download icon
        const downloadIcon = document.createElement('a');
        downloadIcon.innerHTML = '⬇️';
        downloadIcon.href = '#';
        downloadIcon.style.textDecoration = 'none';
        downloadIcon.style.color = '#666';
        downloadIcon.style.fontSize = '1.2em';
        downloadIcon.title = 'Download file';
        downloadIcon.onclick = (e) => {
            e.preventDefault();
            this.manualDownload(filename, originalUrl);
        };

        filenameContainer.appendChild(filenameLink);
        filenameContainer.appendChild(downloadIcon);

        const statusSpan = document.createElement('span');
        statusSpan.className = 'status';
        let statusText = status === 'success' ? 'Downloaded' :
                        status === 'loading' ? 'Downloading...' :
                        `Error: ${additionalInfo}`;
        if (status === 'success' && additionalInfo) {
            statusText += ` (${additionalInfo})`;
        }
        statusSpan.textContent = statusText;

        item.appendChild(filenameContainer);
        item.appendChild(statusSpan);
        this.downloadList.appendChild(item);
        console.log(`[UI] Added download item: ${filename} (${statusText})`);

        // Add ripple effect to successful downloads
        if (status === 'success') {
            item.classList.add('ripple');
            setTimeout(() => {
                item.classList.remove('loading');
            }, 100);
        }

        // Note: Media is now added to slideshow during processPosts phase
        // This ensures proper metadata and organization
        console.log(`[DOWNLOAD] Added download item: ${filename} (${status})`);

        // Add to content organizer if available
        if (this.contentOrganizer && originalUrl) {
            const isVideo = originalUrl.match(/\.(mp4|webm|gifv)$/i) ||
                          originalUrl.includes('v.redd.it') ||
                          originalUrl.includes('reddit.com/video');

            const isImage = originalUrl.match(/\.(jpg|jpeg|png|gif)$/i) ||
                          originalUrl.includes('i.redd.it') ||
                          originalUrl.includes('imgur.com');

            if (isVideo || isImage) {
                this.contentOrganizer.addItem({
                    filename: filename,
                    url: originalUrl,
                    type: isVideo ? 'video' : 'image',
                    size: 0, // Will be updated when available
                    source: searchType || 'unknown',
                    timestamp: Date.now()
                });
            }
        }

        return item; // Return the item for further manipulation
    }

    // Create skeleton loading item
    createSkeletonItem() {
        const item = document.createElement('div');
        item.className = 'download-item loading';

        const filenameContainer = document.createElement('div');
        filenameContainer.style.display = 'flex';
        filenameContainer.style.alignItems = 'center';
        filenameContainer.style.gap = '8px';

        const filenameSkeleton = document.createElement('div');
        filenameSkeleton.className = 'loading-skeleton skeleton-text';
        filenameSkeleton.style.width = '200px';

        const statusSkeleton = document.createElement('div');
        statusSkeleton.className = 'loading-skeleton skeleton-text';
        statusSkeleton.style.width = '80px';

        filenameContainer.appendChild(filenameSkeleton);
        item.appendChild(filenameContainer);
        item.appendChild(statusSkeleton);

        return item;
    }

    async manualDownload(filename, url) {
        try {
            console.log(`[MANUAL] Manual download requested for: ${filename}`);
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                    'Accept': '*/*',
                    'Referer': 'https://www.reddit.com/'
                }
            });
            
            if (!response.ok) {
                throw new Error(`Failed to download media (${response.status})`);
            }
            
            const blob = await response.blob();
            if (blob.size === 0) {
                throw new Error('Downloaded file is empty');
            }
            
            const downloadUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(downloadUrl);
            
            console.log(`[MANUAL] Successfully downloaded: ${filename}`);
        } catch (error) {
            console.error(`[MANUAL] Failed to download ${filename}:`, error);
            alert(`Failed to download file: ${error.message}`);
        }
    }

    updateProgress() {
        const progress = (this.totalProcessed / this.mediaCount) * 100;
        this.progressBar.style.width = `${progress}%`;
        this.status.textContent = `Processing ${this.totalProcessed} of ${this.mediaCount} media items...`;
        console.log(`[PROGRESS] ${this.totalProcessed}/${this.mediaCount} (${progress.toFixed(2)}%)`);
    }

    resetUI() {
        this.progressBar.style.width = '0%';
        this.downloadList.innerHTML = '';
        this.downloadedUrls.clear();
        this.mediaCount = 0;
        this.totalProcessed = 0;
        // Don't clear videoUrls here to keep slideshow working
        this.currentSlideIndex = 0;
        console.log('[UI] Reset UI and state');
        this.stopAutoDiscover(); // Stop discovery mode when resetting UI
    }

    createSlideshowModal() {
        // Create modal container with enhanced styling
        const modal = document.createElement('div');
        modal.id = 'slideshowModal';
        modal.className = 'modal';
        modal.style.display = 'none';
        modal.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
        modal.style.transition = 'opacity 0.3s ease-in-out';

        // Create modal content with enhanced styling
        const modalContent = document.createElement('div');
        modalContent.className = 'modal-content';
        modalContent.style.position = 'relative';
        modalContent.style.maxWidth = '90vw';
        modalContent.style.maxHeight = '90vh';
        modalContent.style.margin = 'auto';
        modalContent.style.padding = '20px';
        modalContent.style.backgroundColor = '#1a1a1b';
        modalContent.style.borderRadius = '12px';
        modalContent.style.boxShadow = '0 0 30px rgba(0, 0, 0, 0.5)';
        modalContent.style.transition = 'transform 0.3s ease-in-out';

        // Create video container with enhanced styling
        const videoContainer = document.createElement('div');
        videoContainer.id = 'videoContainer';
        videoContainer.className = 'video-container';
        videoContainer.style.position = 'relative';
        videoContainer.style.width = '100%';
        videoContainer.style.height = '80vh';
        videoContainer.style.display = 'flex';
        videoContainer.style.alignItems = 'center';
        videoContainer.style.justifyContent = 'center';
        videoContainer.style.overflow = 'hidden';
        videoContainer.style.borderRadius = '8px';
        videoContainer.style.backgroundColor = '#000';

        // --- CONTROLS BAR (BOTTOM) ---
        const controlsBar = document.createElement('div');
        controlsBar.className = 'slideshow-controls-bar';
        controlsBar.style.position = 'absolute';
        controlsBar.style.left = '50%';
        controlsBar.style.bottom = '24px';
        controlsBar.style.transform = 'translateX(-50%)';
        controlsBar.style.display = 'flex';
        controlsBar.style.alignItems = 'center';
        controlsBar.style.gap = '18px';
        controlsBar.style.background = 'rgba(30,30,30,0.85)';
        controlsBar.style.borderRadius = '32px';
        controlsBar.style.padding = '10px 24px';
        controlsBar.style.boxShadow = '0 2px 16px rgba(0,0,0,0.25)';
        controlsBar.style.zIndex = '2000';
        controlsBar.style.userSelect = 'none';

        // Navigation buttons
        const prevButton = document.createElement('button');
        prevButton.className = 'nav-button prev';
        prevButton.innerHTML = '❮';
        prevButton.title = 'Previous';
        prevButton.style.background = 'none';
        prevButton.style.border = 'none';
        prevButton.style.color = '#fff';
        prevButton.style.fontSize = '24px';
        prevButton.style.cursor = 'pointer';
        prevButton.onclick = () => this.navigateSlideshow(-1);

        const nextButton = document.createElement('button');
        nextButton.className = 'nav-button next';
        nextButton.innerHTML = '❯';
        nextButton.title = 'Next';
        nextButton.style.background = 'none';
        nextButton.style.border = 'none';
        nextButton.style.color = '#fff';
        nextButton.style.fontSize = '24px';
        nextButton.style.cursor = 'pointer';
        nextButton.onclick = () => this.navigateSlideshow(1);

        // Play/Pause (auto-advance)
        const autoAdvanceToggle = document.createElement('button');
        autoAdvanceToggle.className = 'auto-advance-toggle';
        autoAdvanceToggle.innerHTML = this.autoAdvance ? '⏸️' : '⏯️';
        autoAdvanceToggle.title = 'Play/Pause Slideshow';
        autoAdvanceToggle.style.background = 'none';
        autoAdvanceToggle.style.border = 'none';
        autoAdvanceToggle.style.color = '#fff';
        autoAdvanceToggle.style.fontSize = '20px';
        autoAdvanceToggle.style.cursor = 'pointer';
        autoAdvanceToggle.onclick = () => {
            this.toggleAutoAdvance();
            autoAdvanceToggle.innerHTML = this.autoAdvance ? '⏸️' : '⏯️';
        };

        // Fullscreen
        const fullscreenButton = document.createElement('button');
        fullscreenButton.innerHTML = '⛶';
        fullscreenButton.title = 'Fullscreen';
        fullscreenButton.style.background = 'none';
        fullscreenButton.style.border = 'none';
        fullscreenButton.style.color = '#fff';
        fullscreenButton.style.fontSize = '20px';
        fullscreenButton.style.cursor = 'pointer';
        fullscreenButton.onclick = () => this.toggleFullscreen();

        // Theme selector
        const themeButton = document.createElement('button');
        themeButton.innerHTML = '🎨';
        themeButton.title = 'Change Theme';
        themeButton.style.background = 'none';
        themeButton.style.border = 'none';
        themeButton.style.color = '#fff';
        themeButton.style.fontSize = '20px';
        themeButton.style.cursor = 'pointer';
        themeButton.onclick = () => {
            const themeNames = Object.keys(this.themes);
            const currentIndex = themeNames.indexOf(this.currentTheme);
            const nextTheme = themeNames[(currentIndex + 1) % themeNames.length];
            this.setTheme(nextTheme);
        };

        // Videos only toggle
        const videosOnlyToggle = document.createElement('button');
        videosOnlyToggle.className = 'videos-only-toggle';
        videosOnlyToggle.innerHTML = '🎥 Videos Only';
        videosOnlyToggle.title = 'Show Only Videos';
        videosOnlyToggle.style.background = 'none';
        videosOnlyToggle.style.border = 'none';
        videosOnlyToggle.style.color = '#fff';
        videosOnlyToggle.style.fontSize = '14px';
        videosOnlyToggle.style.cursor = 'pointer';
        videosOnlyToggle.onclick = () => {
            this.toggleVideosOnly();
            this.updateVideosOnlyToggle(videosOnlyToggle);
        };

        // Slide counter
        const slideCounter = document.createElement('div');
        slideCounter.id = 'slideCounter';
        slideCounter.style.color = '#fff';
        slideCounter.style.fontSize = '14px';
        slideCounter.style.fontWeight = 'bold';
        slideCounter.style.textShadow = '0 0 5px rgba(0,0,0,0.5)';
        slideCounter.style.margin = '0 8px';

        // Keyboard hint
        const keyboardHint = document.createElement('div');
        keyboardHint.className = 'keyboard-hint';
        keyboardHint.innerHTML = '← → Navigate | Space Play/Pause | Esc Close';
        keyboardHint.style.color = '#fff';
        keyboardHint.style.backgroundColor = 'rgba(0, 0, 0, 0.3)';
        keyboardHint.style.padding = '3px 10px';
        keyboardHint.style.borderRadius = '6px';
        keyboardHint.style.fontSize = '12px';
        keyboardHint.style.opacity = '0.7';
        keyboardHint.style.marginLeft = '12px';
        keyboardHint.style.marginRight = '0';

        // Assemble controls bar
        controlsBar.appendChild(prevButton);
        controlsBar.appendChild(autoAdvanceToggle);
        controlsBar.appendChild(fullscreenButton);
        controlsBar.appendChild(themeButton);
        controlsBar.appendChild(videosOnlyToggle);
        controlsBar.appendChild(slideCounter);
        controlsBar.appendChild(nextButton);
        controlsBar.appendChild(keyboardHint);

        // --- END CONTROLS BAR ---

        // Create close button (top right)
        const closeButton = document.createElement('span');
        closeButton.className = 'close-button';
        closeButton.innerHTML = '×';
        closeButton.style.position = 'absolute';
        closeButton.style.top = '10px';
        closeButton.style.right = '10px';
        closeButton.style.fontSize = '28px';
        closeButton.style.color = '#fff';
        closeButton.style.cursor = 'pointer';
        closeButton.style.zIndex = '1000';
        closeButton.style.transition = 'all 0.3s ease';
        closeButton.style.opacity = '0.7';
        closeButton.onmouseover = () => closeButton.style.opacity = '1';
        closeButton.onmouseout = () => closeButton.style.opacity = '0.7';
        closeButton.onclick = () => this.closeSlideshow();

        // Assemble modal
        modalContent.appendChild(closeButton);
        modalContent.appendChild(videoContainer);
        modalContent.appendChild(controlsBar);
        modal.appendChild(modalContent);
        document.body.appendChild(modal);

        // Add slideshow button to the UI with enhanced styling
        const slideshowButton = document.createElement('button');
        slideshowButton.id = 'slideshowBtn';
        slideshowButton.innerHTML = '🎬 Slideshow';
        slideshowButton.style.backgroundColor = '#0079d3';
        slideshowButton.style.color = 'white';
        slideshowButton.style.border = 'none';
        slideshowButton.style.padding = '8px 16px';
        slideshowButton.style.borderRadius = '20px';
        slideshowButton.style.cursor = 'pointer';
        slideshowButton.style.fontWeight = 'bold';
        slideshowButton.style.transition = 'all 0.3s ease';
        slideshowButton.style.marginRight = '10px';
        slideshowButton.onmouseover = () => {
            slideshowButton.style.backgroundColor = '#0061a9';
            slideshowButton.style.transform = 'scale(1.05)';
        };
        slideshowButton.onmouseout = () => {
            slideshowButton.style.backgroundColor = '#0079d3';
            slideshowButton.style.transform = 'scale(1)';
        };
        slideshowButton.onclick = () => this.openSlideshow();
        document.querySelector('.options').insertBefore(slideshowButton, this.downloadBtn);

        // Add keyboard event listener
        document.addEventListener('keydown', (e) => {
            const modal = document.getElementById('slideshowModal');
            if (modal.style.display === 'block') {
                switch(e.key) {
                    case 'ArrowLeft':
                        this.navigateSlideshow(-1);
                        break;
                    case 'ArrowRight':
                        this.navigateSlideshow(1);
                        break;
                    case 'Escape':
                        this.closeSlideshow();
                        break;
                    case 'Space':
                        e.preventDefault();
                        const video = document.querySelector('#videoContainer video');
                        if (video) {
                            if (video.paused) video.play();
                            else video.pause();
                        }
                        break;
                }
            }
        });

        // Enhanced touch gesture support
        this.setupTouchGestures(videoContainer);

        // Add fullscreen change event listener
        document.addEventListener('fullscreenchange', () => this.handleFullscreenChange());
        document.addEventListener('webkitfullscreenchange', () => this.handleFullscreenChange());
        document.addEventListener('msfullscreenchange', () => this.handleFullscreenChange());
    }

    // Enhanced touch gesture system
    setupTouchGestures(element) {
        let touchStartX = 0;
        let touchStartY = 0;
        let touchEndX = 0;
        let touchEndY = 0;
        let touchStartTime = 0;
        let isSwipeGesture = false;

        element.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
            touchStartY = e.changedTouches[0].screenY;
            touchStartTime = Date.now();
            isSwipeGesture = false;
        }, { passive: true });

        element.addEventListener('touchmove', (e) => {
            const currentX = e.changedTouches[0].screenX;
            const currentY = e.changedTouches[0].screenY;
            const deltaX = Math.abs(currentX - touchStartX);
            const deltaY = Math.abs(currentY - touchStartY);

            // Determine if this is a horizontal swipe
            if (deltaX > 30 && deltaX > deltaY * 2) {
                isSwipeGesture = true;
                e.preventDefault(); // Prevent scrolling
            }
        }, { passive: false });

        element.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            touchEndY = e.changedTouches[0].screenY;

            const touchDuration = Date.now() - touchStartTime;
            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

            // Handle different gesture types
            if (isSwipeGesture && touchDuration < 500) {
                this.handleSwipeGesture(deltaX, deltaY);
            } else if (distance < 10 && touchDuration < 300) {
                this.handleTapGesture(e);
            } else if (touchDuration > 500 && distance < 20) {
                this.handleLongPressGesture(e);
            }
        }, { passive: true });
    }

    handleSwipeGesture(deltaX, deltaY) {
        const swipeThreshold = 50;

        if (Math.abs(deltaX) > swipeThreshold) {
            if (deltaX > 0) {
                // Swipe right - previous
                this.navigateSlideshow(-1);
                this.showSwipeFeedback('←');
            } else {
                // Swipe left - next
                this.navigateSlideshow(1);
                this.showSwipeFeedback('→');
            }
        }
    }

    handleTapGesture(e) {
        const modal = document.getElementById('slideshowModal');
        if (modal.style.display === 'block') {
            const rect = e.target.getBoundingClientRect();
            const x = e.changedTouches[0].clientX - rect.left;
            const width = rect.width;

            // Tap zones: left third = previous, right third = next, middle = play/pause
            if (x < width / 3) {
                this.navigateSlideshow(-1);
            } else if (x > (width * 2) / 3) {
                this.navigateSlideshow(1);
            } else {
                // Middle tap - play/pause video if present
                const video = document.querySelector('#videoContainer video');
                if (video) {
                    if (video.paused) {
                        video.play();
                        this.showTapFeedback('▶️');
                    } else {
                        video.pause();
                        this.showTapFeedback('⏸️');
                    }
                }
            }
        }
    }

    handleLongPressGesture(e) {
        // Long press to show controls or context menu
        this.showContextMenu(e);
    }

    showSwipeFeedback(direction) {
        this.showGestureFeedback(direction, 'swipe');
    }

    showTapFeedback(icon) {
        this.showGestureFeedback(icon, 'tap');
    }

    showGestureFeedback(content, type) {
        const feedback = document.createElement('div');
        feedback.className = `gesture-feedback gesture-${type}`;
        feedback.textContent = content;

        const videoContainer = document.getElementById('videoContainer');
        if (videoContainer) {
            videoContainer.appendChild(feedback);

            requestAnimationFrame(() => {
                feedback.classList.add('gesture-show');
            });

            setTimeout(() => {
                feedback.classList.add('gesture-hide');
                setTimeout(() => {
                    if (feedback.parentNode) {
                        feedback.parentNode.removeChild(feedback);
                    }
                }, 300);
            }, 1000);
        }
    }

    showContextMenu(e) {
        // Simple context menu for mobile
        const actions = [
            { text: 'Download', action: () => this.downloadCurrentMedia() },
            { text: 'Share', action: () => this.shareCurrentMedia() },
            { text: 'Info', action: () => this.showMediaInfo() }
        ];

        // For now, just show a notification with available actions
        this.notificationManager.show('Long press detected! Use swipe gestures to navigate.', 'info', 2000);
    }

    openSlideshow(mediaItems = null, startIndex = 0) {
        console.log('[SLIDESHOW] Opening slideshow. Items:', mediaItems || this.videoUrls);

        // Check if slideshow is already open
        if (this.isSlideshowOpen()) {
            console.log('[SLIDESHOW] Slideshow already open, closing first');
            this.closeSlideshow();
            // Wait for close animation to complete before reopening
            setTimeout(() => {
                this.openSlideshow(mediaItems, startIndex);
            }, 350);
            return;
        }

        // Use provided items or fall back to videoUrls, but respect current filter
        let items = mediaItems || this.videoUrls;

        // Apply current content filter if active
        if (this.currentContentFilter !== 'all') {
            items = this.getFilteredItems(items);
        }

        if (!items || items.length === 0) {
            this.notificationManager.show('No media available for slideshow', 'warning');
            return;
        }

        // Use the enhanced slideshow manager if available
        if (this.slideshowManager) {
            this.slideshowManager.open(items, startIndex);
            return;
        }

        // Fallback to legacy slideshow
        this.videoUrls = items;
        this.currentSlideIndex = startIndex;

        const modal = document.getElementById('slideshowModal');
        if (!modal) {
            console.error('[SLIDESHOW] Modal not found');
            return;
        }

        console.log('[SLIDESHOW] Initializing modal display');

        // Ensure clean initial state
        modal.classList.remove('show');
        modal.style.display = 'block';
        modal.style.opacity = '0';
        modal.style.transform = '';

        // Ensure video container is visible
        const videoContainer = document.getElementById('videoContainer');
        if (videoContainer) {
            videoContainer.style.opacity = '1';
            videoContainer.innerHTML = ''; // Clear any previous content
        }

        // Block body scroll
        document.body.style.overflow = 'hidden';

        // Animate in with proper timing
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                modal.style.opacity = '1';
                modal.classList.add('show');
                console.log('[SLIDESHOW] Modal fade in started');

                // Debug modal state after opening
                setTimeout(() => {
                    console.log('[SLIDESHOW] Modal state after opening:', {
                        display: modal.style.display,
                        opacity: modal.style.opacity,
                        computedOpacity: window.getComputedStyle(modal).opacity,
                        classList: Array.from(modal.classList)
                    });
                }, 100);
            });
        });

        this.loadCurrentSlide();
        this.updateSlideCounter();

        // Setup slideshow close button and other controls
        this.setupSlideshowControls();

        // Initialize slideshow filters
        this.initializeSlideshowFilters();

        // Show welcome notification for first-time users
        if (!localStorage.getItem('slideshowTutorialShown')) {
            setTimeout(() => {
                this.notificationManager.show(
                    'Use arrow keys or navigation buttons to browse. Videos should autoplay.',
                    'info',
                    5000
                );
                localStorage.setItem('slideshowTutorialShown', 'true');
            }, 1000);
        }

        // Start memory optimization
        if (this.mediaCache) {
            this.mediaCache.optimizeMemory();
        }
    }

    setupSlideshowControls() {
        // Close button
        const closeBtn = document.getElementById('slideshowClose');
        if (closeBtn) {
            closeBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.closeSlideshow();
            };
        }

        // Navigation buttons
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');

        if (prevBtn) {
            prevBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.navigateSlideshow(-1);
            };
        }

        if (nextBtn) {
            nextBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.navigateSlideshow(1);
            };
        }

        // Play/pause button
        const playPauseBtn = document.getElementById('playPauseBtn');
        if (playPauseBtn) {
            playPauseBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.togglePlayPause();
            };
        }

        // Source link button
        const sourceBtn = document.getElementById('sourceBtn');
        if (sourceBtn) {
            sourceBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.openSourceLink();
            };
        }

        // Picture-in-Picture button
        const pipBtn = document.getElementById('pipBtn');
        if (pipBtn) {
            pipBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.togglePictureInPicture();
            };
        }

        // Fullscreen button
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        if (fullscreenBtn) {
            fullscreenBtn.onclick = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.toggleFullscreen();
            };
        }

        // Setup slideshow filter buttons
        this.setupSlideshowFilters();

        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            if (!this.isSlideshowOpen()) return;

            switch (e.key) {
                case 'Escape':
                    e.preventDefault();
                    this.closeSlideshow();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    this.navigateSlideshow(-1);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.navigateSlideshow(1);
                    break;
                case ' ':
                    e.preventDefault();
                    this.togglePlayPause();
                    break;
            }
        });

        // Click outside to close
        const modal = document.getElementById('slideshowModal');
        if (modal) {
            modal.onclick = (e) => {
                if (e.target === modal) {
                    this.closeSlideshow();
                }
            };
        }
    }

    isSlideshowOpen() {
        const modal = document.getElementById('slideshowModal');
        return modal && modal.style.display === 'block';
    }

    // Debug method to check modal state
    debugModalState() {
        const modal = document.getElementById('slideshowModal');
        if (!modal) {
            console.log('[DEBUG] Modal element not found');
            return;
        }

        console.log('[DEBUG] Modal state:', {
            display: modal.style.display,
            opacity: modal.style.opacity,
            transform: modal.style.transform,
            classList: Array.from(modal.classList),
            computedDisplay: window.getComputedStyle(modal).display,
            computedOpacity: window.getComputedStyle(modal).opacity,
            computedVisibility: window.getComputedStyle(modal).visibility,
            zIndex: window.getComputedStyle(modal).zIndex
        });

        const videoContainer = document.getElementById('videoContainer');
        if (videoContainer) {
            console.log('[DEBUG] Video container state:', {
                opacity: videoContainer.style.opacity,
                innerHTML: videoContainer.innerHTML.length > 0 ? 'Has content' : 'Empty',
                computedOpacity: window.getComputedStyle(videoContainer).opacity,
                computedDisplay: window.getComputedStyle(videoContainer).display
            });
        }
    }

    // Force reset modal state - can be called from console if needed
    resetModalState() {
        console.log('[DEBUG] Force resetting modal state');
        const modal = document.getElementById('slideshowModal');
        if (modal) {
            modal.style.display = 'none';
            modal.style.opacity = '';
            modal.style.transform = '';
            modal.classList.remove('show');

            const videoContainer = document.getElementById('videoContainer');
            if (videoContainer) {
                videoContainer.innerHTML = '';
                videoContainer.style.opacity = '1';
            }

            document.body.style.overflow = '';

            console.log('[DEBUG] Modal state reset complete');
        }
    }

    togglePlayPause() {
        const video = document.querySelector('#videoContainer video');
        if (video) {
            if (video.paused) {
                video.play().catch(error => {
                    console.warn('[SLIDESHOW] Play failed:', error);
                    this.notificationManager.show('Unable to play video', 'warning');
                });
            } else {
                video.pause();
            }
        }
    }

    openSourceLink() {
        if (this.currentSlideIndex >= 0 && this.currentSlideIndex < this.currentMediaItems.length) {
            const currentItem = this.currentMediaItems[this.currentSlideIndex];
            const sourceUrl = currentItem.postUrl || currentItem.originalUrl || currentItem.embedUrl;

            if (sourceUrl) {
                console.log('[SLIDESHOW] Opening source link:', sourceUrl);
                window.open(sourceUrl, '_blank', 'noopener,noreferrer');
                this.notificationManager.show('Opened original post in new tab', 'success', 2000);
            } else {
                console.warn('[SLIDESHOW] No source URL available for current item');
                this.notificationManager.show('No source URL available for this item', 'warning', 3000);
            }
        } else {
            console.warn('[SLIDESHOW] Invalid slide index or no media items');
            this.notificationManager.show('Unable to open source link', 'error', 3000);
        }
    }

    togglePictureInPicture() {
        const video = document.querySelector('#videoContainer video');
        if (video) {
            if (document.pictureInPictureElement) {
                document.exitPictureInPicture().then(() => {
                    console.log('[SLIDESHOW] Exited Picture-in-Picture');
                    this.notificationManager.show('Exited Picture-in-Picture', 'info', 2000);
                }).catch(error => {
                    console.error('[SLIDESHOW] Failed to exit PiP:', error);
                    this.notificationManager.show('Failed to exit Picture-in-Picture', 'error', 3000);
                });
            } else {
                video.requestPictureInPicture().then(() => {
                    console.log('[SLIDESHOW] Entered Picture-in-Picture');
                    this.notificationManager.show('Entered Picture-in-Picture', 'success', 2000);
                }).catch(error => {
                    console.error('[SLIDESHOW] Failed to enter PiP:', error);
                    this.notificationManager.show('Picture-in-Picture not supported or failed', 'warning', 3000);
                });
            }
        } else {
            console.warn('[SLIDESHOW] No video element found for Picture-in-Picture');
            this.notificationManager.show('Picture-in-Picture only works with videos', 'warning', 3000);
        }
    }

    toggleFullscreen() {
        const modal = document.getElementById('slideshowModal');
        if (!modal) {
            console.warn('[SLIDESHOW] Modal not found for fullscreen');
            return;
        }

        if (document.fullscreenElement) {
            document.exitFullscreen().then(() => {
                console.log('[SLIDESHOW] Exited fullscreen');
                this.notificationManager.show('Exited fullscreen', 'info', 2000);
            }).catch(error => {
                console.error('[SLIDESHOW] Failed to exit fullscreen:', error);
                this.notificationManager.show('Failed to exit fullscreen', 'error', 3000);
            });
        } else {
            modal.requestFullscreen().then(() => {
                console.log('[SLIDESHOW] Entered fullscreen');
                this.notificationManager.show('Entered fullscreen', 'success', 2000);
            }).catch(error => {
                console.error('[SLIDESHOW] Failed to enter fullscreen:', error);
                this.notificationManager.show('Fullscreen not supported or failed', 'warning', 3000);
            });
        }
    }

    // Setup slideshow filter buttons
    setupSlideshowFilters() {
        const slideshowFilterButtons = document.querySelectorAll('.slideshow-filter-btn');

        slideshowFilterButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const filterType = button.getAttribute('data-type');
                this.applySlideshowFilter(filterType);

                // Update button states
                slideshowFilterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');

                console.log(`[SLIDESHOW] Applied filter: ${filterType}`);
                this.notificationManager.show(`Slideshow filter: ${filterType === 'all' ? 'All content' : filterType + ' only'}`, 'info', 2000);
            });
        });
    }

    // Apply filter within slideshow
    applySlideshowFilter(filterType) {
        // Update the main content filter as well
        this.currentContentFilter = filterType;

        // Apply filter to current items and update slideshow
        const filteredItems = this.getFilteredItems(this.videoUrls);
        this.currentMediaItems = filteredItems;

        // Update main interface filter buttons to match
        const mainFilterButtons = document.querySelectorAll('.filter-btn');
        mainFilterButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-type') === filterType) {
                btn.classList.add('active');
            }
        });

        // Update content display
        this.updateContentDisplay(filteredItems);

        // Reset slideshow index if current index is out of bounds
        if (this.currentSlideIndex >= filteredItems.length) {
            this.currentSlideIndex = Math.max(0, filteredItems.length - 1);
        }

        // Update slideshow display
        this.updateSlideContent();
        this.updateSlideshowFilterCount();

        console.log(`[SLIDESHOW] Filtered to ${filteredItems.length} items (${filterType})`);
    }

    // Update slideshow filter count display
    updateSlideshowFilterCount() {
        const countElement = document.getElementById('slideshowFilterCount');
        if (countElement && this.currentMediaItems) {
            const count = this.currentMediaItems.length;
            const filterText = this.currentContentFilter === 'all' ? 'items' :
                              this.currentContentFilter === 'video' ? 'videos' : 'GIFs';
            countElement.textContent = `${count} ${filterText}`;
        }
    }

    // Initialize slideshow filters to match current state
    initializeSlideshowFilters() {
        // Update slideshow filter buttons to match current filter
        const slideshowFilterButtons = document.querySelectorAll('.slideshow-filter-btn');
        slideshowFilterButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-type') === this.currentContentFilter) {
                btn.classList.add('active');
            }
        });

        // Update filter count
        this.updateSlideshowFilterCount();

        console.log(`[SLIDESHOW] Initialized filters with current filter: ${this.currentContentFilter}`);
    }

    // Track CDN success for efficiency
    trackCDNSuccess(url) {
        if (url.includes('v.redd.it')) {
            const cdnInfo = this.cdnEfficiency['v.redd.it'];
            cdnInfo.successCount++;

            // Extract the working format
            if (url.includes('DASH_') && url.includes('?source=fallback')) {
                const match = url.match(/\/(DASH_\d+\?source=fallback)/);
                if (match) {
                    cdnInfo.lastWorking = '/' + match[1];
                    console.log(`[CDN] v.redd.it efficient format updated: ${cdnInfo.lastWorking}`);
                }
            }
        } else if (url.includes('preview.redd.it')) {
            const cdnInfo = this.cdnEfficiency['preview.redd.it'];
            cdnInfo.successCount++;

            // Track working format parameters
            if (url.includes('?format=mp4')) {
                const match = url.match(/(\?format=mp4[^&]*)/);
                if (match) {
                    cdnInfo.lastWorking = match[1];
                    console.log(`[CDN] preview.redd.it efficient format updated: ${cdnInfo.lastWorking}`);
                }
            }
        } else if (url.includes('external-preview.redd.it')) {
            const cdnInfo = this.cdnEfficiency['external-preview.redd.it'];
            cdnInfo.successCount++;
            console.log(`[CDN] external-preview.redd.it success tracked`);
        } else if (url.includes('i.redd.it')) {
            const cdnInfo = this.cdnEfficiency['i.redd.it'];
            cdnInfo.successCount++;
            console.log(`[CDN] i.redd.it success tracked`);
        } else if (url.includes('redgifs.com')) {
            const cdnInfo = this.cdnEfficiency['redgifs.com'];
            cdnInfo.successCount++;
            console.log(`[CDN] redgifs.com success tracked`);
        } else if (url.includes('gfycat.com')) {
            const cdnInfo = this.cdnEfficiency['gfycat.com'];
            cdnInfo.successCount++;
            console.log(`[CDN] gfycat.com success tracked`);
        } else if (url.includes('imgur.com')) {
            const cdnInfo = this.cdnEfficiency['imgur.com'];
            cdnInfo.successCount++;
            console.log(`[CDN] imgur.com success tracked`);
        }
    }

    // Track CDN failure for efficiency
    trackCDNFailure(url) {
        if (url.includes('v.redd.it')) {
            this.cdnEfficiency['v.redd.it'].failCount++;
        } else if (url.includes('preview.redd.it')) {
            this.cdnEfficiency['preview.redd.it'].failCount++;
        } else if (url.includes('external-preview.redd.it')) {
            this.cdnEfficiency['external-preview.redd.it'].failCount++;
        } else if (url.includes('i.redd.it')) {
            this.cdnEfficiency['i.redd.it'].failCount++;
        } else if (url.includes('redgifs.com')) {
            this.cdnEfficiency['redgifs.com'].failCount++;
        } else if (url.includes('gfycat.com')) {
            this.cdnEfficiency['gfycat.com'].failCount++;
        } else if (url.includes('imgur.com')) {
            this.cdnEfficiency['imgur.com'].failCount++;
        }

        console.log(`[CDN] Failure tracked for: ${this.getDomainFromUrl(url)}`);
    }

    // Get domain from URL for logging
    getDomainFromUrl(url) {
        try {
            return new URL(url).hostname;
        } catch {
            return 'unknown';
        }
    }

    // Track CORS proxy success
    trackCORSProxySuccess(proxyUrl) {
        if (this.corsProxyEfficiency[proxyUrl]) {
            this.corsProxyEfficiency[proxyUrl].successCount++;
            this.corsProxyEfficiency[proxyUrl].lastUsed = Date.now();
            console.log(`[CORS] Success tracked for proxy: ${proxyUrl}`);
        }
    }

    // Track CORS proxy failure
    trackCORSProxyFailure(proxyUrl) {
        if (this.corsProxyEfficiency[proxyUrl]) {
            this.corsProxyEfficiency[proxyUrl].failCount++;
            console.log(`[CORS] Failure tracked for proxy: ${proxyUrl}`);
        }
    }

    // Display CDN efficiency statistics
    displayCDNStats() {
        console.log('=== CDN EFFICIENCY STATISTICS ===');
        Object.entries(this.cdnEfficiency).forEach(([domain, stats]) => {
            const total = stats.successCount + stats.failCount;
            const successRate = total > 0 ? ((stats.successCount / total) * 100).toFixed(1) : 0;

            console.log(`${domain}:`);
            console.log(`  Success: ${stats.successCount}, Failures: ${stats.failCount}`);
            console.log(`  Success Rate: ${successRate}%`);
            console.log(`  Last Working Format: ${stats.lastWorking || 'None'}`);
        });

        console.log('=== CORS PROXY EFFICIENCY STATISTICS ===');
        Object.entries(this.corsProxyEfficiency).forEach(([proxy, stats]) => {
            const total = stats.successCount + stats.failCount;
            const successRate = total > 0 ? ((stats.successCount / total) * 100).toFixed(1) : 0;
            const proxyName = proxy.includes('corsproxy.io') ? 'corsproxy.io (PRIORITY)' :
                             proxy.replace('https://', '').split('/')[0];

            console.log(`${proxyName}:`);
            console.log(`  Success: ${stats.successCount}, Failures: ${stats.failCount}`);
            console.log(`  Success Rate: ${successRate}%`);
            console.log(`  Last Used: ${stats.lastUsed ? new Date(stats.lastUsed).toLocaleString() : 'Never'}`);
        });
        console.log('=== END STATISTICS ===');

        // Show notification with summary
        const totalSuccess = Object.values(this.cdnEfficiency).reduce((sum, stats) => sum + stats.successCount, 0);
        const totalFail = Object.values(this.cdnEfficiency).reduce((sum, stats) => sum + stats.failCount, 0);
        const overallRate = totalSuccess + totalFail > 0 ? ((totalSuccess / (totalSuccess + totalFail)) * 100).toFixed(1) : 0;

        const corsSuccess = Object.values(this.corsProxyEfficiency).reduce((sum, stats) => sum + stats.successCount, 0);
        const corsFail = Object.values(this.corsProxyEfficiency).reduce((sum, stats) => sum + stats.failCount, 0);
        const corsRate = corsSuccess + corsFail > 0 ? ((corsSuccess / (corsSuccess + corsFail)) * 100).toFixed(1) : 0;

        this.notificationManager.show(
            `CDN: ${overallRate}% success | CORS Proxies: ${corsRate}% success (corsproxy.io prioritized)`,
            'info',
            6000
        );
    }

    closeSlideshow() {
        console.log('[SLIDESHOW] Closing slideshow');

        // Stop any playing videos
        const videos = document.querySelectorAll('#videoContainer video');
        videos.forEach(video => {
            video.pause();
            video.src = '';
            video.load(); // Reset video element
        });

        // Stop auto-advance
        if (this.stopAutoAdvance) {
            this.stopAutoAdvance();
        }

        const modal = document.getElementById('slideshowModal');
        if (modal) {
            console.log('[SLIDESHOW] Hiding modal with fade out');

            // Remove show class and start fade out
            modal.classList.remove('show');
            modal.style.opacity = '0';

            // After fade out animation, hide modal and clean up
            setTimeout(() => {
                modal.style.display = 'none';

                // Clean up video container
                const videoContainer = document.getElementById('videoContainer');
                if (videoContainer) {
                    videoContainer.innerHTML = '';
                    videoContainer.style.opacity = '1'; // Reset container opacity
                }

                // Reset modal styles to ensure clean state for next open
                modal.style.opacity = '';
                modal.style.transform = '';
                modal.classList.remove('show');

                console.log('[SLIDESHOW] Modal cleanup complete');
            }, 300);
        }

        // Restore body scroll
        document.body.style.overflow = '';

        console.log('[SLIDESHOW] Slideshow closed successfully');
    }

    navigateSlideshow(direction) {
        this.currentSlideIndex = (this.currentSlideIndex + direction + this.videoUrls.length) % this.videoUrls.length;

        if (this.videosOnly) {
            // Find the next/previous video
            let newIndex = this.currentSlideIndex;
            do {
                newIndex = (newIndex + direction + this.videoUrls.length) % this.videoUrls.length;
            } while (this.videoUrls[newIndex].type !== 'video');
            this.currentSlideIndex = newIndex;
        }

        // Update slide counter
        this.updateSlideCounter();

        this.loadCurrentSlide();
    }

    displayCachedMedia(cachedElement, mediaItem, container) {
        const clonedElement = cachedElement.cloneNode(true);

        // Reset any previous event listeners and properties
        if (clonedElement.tagName === 'VIDEO') {
            clonedElement.controls = true;
            clonedElement.autoplay = true;
            clonedElement.style.maxWidth = '100%';
            clonedElement.style.maxHeight = '100%';
            clonedElement.style.objectFit = 'contain';
        } else if (clonedElement.tagName === 'IMG') {
            clonedElement.style.maxWidth = '100%';
            clonedElement.style.maxHeight = '100%';
            clonedElement.style.objectFit = 'contain';
        }

        container.appendChild(clonedElement);

        // Add click indicator
        this.addClickIndicator(container);

        // Fade in
        setTimeout(() => {
            container.style.opacity = '1';
        }, 100);

        console.log(`[SLIDESHOW] Loaded cached media: ${mediaItem.url}`);
    }

    updateSlideCounter() {
        const slideCounter = document.getElementById('slideCounter');
        if (slideCounter && this.videoUrls.length > 0) {
            const current = this.currentSlideIndex + 1;
            const total = this.videosOnly ?
                this.videoUrls.filter(item => item.type === 'video').length :
                this.videoUrls.length;
            slideCounter.textContent = `${current} / ${total}`;
        }
    }

    loadCurrentSlide() {
        const videoContainer = document.getElementById('videoContainer');
        if (!videoContainer) {
            console.error('[SLIDESHOW] Video container not found');
            return;
        }

        videoContainer.innerHTML = '';
        videoContainer.style.opacity = '0';

        if (!this.videoUrls || this.videoUrls.length === 0) {
            console.error('[SLIDESHOW] No video URLs available');
            this.showErrorInSlideshow('No media available');
            return;
        }

        if (this.currentSlideIndex >= this.videoUrls.length) {
            console.error('[SLIDESHOW] Invalid slide index');
            this.currentSlideIndex = 0;
        }

        const mediaItem = this.videoUrls[this.currentSlideIndex];
        if (!mediaItem) {
            console.error('[SLIDESHOW] No media item at current index');
            return;
        }

        console.log('[SLIDESHOW] Loading media:', mediaItem);

        // Skip non-video items when in videos-only mode
        if (this.videosOnly && mediaItem.type !== 'video') {
            this.navigateSlideshow(1);
            return;
        }

        // Preload next items if cache is available
        if (this.mediaCache) {
            this.mediaCache.preloadNext(this.currentSlideIndex, this.videoUrls, 3);
        }

        // Create media element based on type
        this.createMediaElement(mediaItem, videoContainer);
    }

    createMediaElement(mediaItem, container) {
        const isVideo = mediaItem.type === 'video' ||
                       mediaItem.url.match(/\.(mp4|webm|gifv)$/i) ||
                       mediaItem.url.includes('v.redd.it') ||
                       mediaItem.url.includes('reddit.com/video');

        if (isVideo) {
            this.createVideoElement(mediaItem, container);
        } else {
            this.createImageElement(mediaItem, container);
        }
    }

    createVideoElement(mediaItem, container) {
        console.log('[SLIDESHOW] Creating video element for:', mediaItem.url);

        // Create loading indicator
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'loading-indicator';
        loadingDiv.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: white;">
                <div style="font-size: 48px; margin-bottom: 16px;">⏳</div>
                <div style="font-size: 18px;">Loading video...</div>
            </div>
        `;
        container.appendChild(loadingDiv);

        // Try multiple video URLs in order of preference
        const videoUrls = this.getVideoUrlVariants(mediaItem.url);
        console.log('[SLIDESHOW] Trying video URLs:', videoUrls);

        this.tryVideoUrls(videoUrls, 0, mediaItem, container, loadingDiv);
    }

    getVideoUrlVariants(originalUrl) {
        const urls = [];

        // Always try the original URL first
        urls.push(originalUrl);

        // Handle Reddit videos (v.redd.it) - ENHANCED WITH CDN EFFICIENCY
        if (originalUrl.includes('v.redd.it')) {
            // Try different quality versions with CDN efficiency
            if (!originalUrl.includes('DASH_')) {
                // Check if we have a known working format for v.redd.it
                const cdnInfo = this.cdnEfficiency['v.redd.it'];
                if (cdnInfo.lastWorking) {
                    // Prioritize the last working format
                    urls.push(originalUrl + cdnInfo.lastWorking);
                    console.log(`[CDN] Using efficient v.redd.it format: ${cdnInfo.lastWorking}`);
                }

                // NEW: Priority URLs with ?source=fallback parameter (most reliable)
                urls.push(originalUrl + '/DASH_1080?source=fallback');
                urls.push(originalUrl + '/DASH_720?source=fallback');
                urls.push(originalUrl + '/DASH_480?source=fallback');
                urls.push(originalUrl + '/DASH_360?source=fallback');
                urls.push(originalUrl + '/DASH_240?source=fallback');

                // FALLBACK: Standard DASH URLs with .mp4 extension
                urls.push(originalUrl + '/DASH_1080.mp4');
                urls.push(originalUrl + '/DASH_720.mp4');
                urls.push(originalUrl + '/DASH_480.mp4');
                urls.push(originalUrl + '/DASH_360.mp4');
                urls.push(originalUrl + '/DASH_240.mp4');

                // ADDITIONAL: Try without .mp4 extension
                urls.push(originalUrl + '/DASH_1080');
                urls.push(originalUrl + '/DASH_720');
                urls.push(originalUrl + '/DASH_480');
                urls.push(originalUrl + '/DASH_360');
                urls.push(originalUrl + '/DASH_240');
            }

            // Try HLS variant
            urls.push(originalUrl + '/HLSPlaylist.m3u8');

            // Try fallback URL
            urls.push(originalUrl + '/fallback');

            // Try with source=fallback parameter on base URL
            urls.push(originalUrl + '?source=fallback');
        }

        // Handle preview.redd.it (ENHANCED FOR GIFS WITH CDN EFFICIENCY)
        if (originalUrl.includes('preview.redd.it')) {
            if (originalUrl.endsWith('.gif')) {
                // Check if we have a known working format for preview.redd.it
                const cdnInfo = this.cdnEfficiency['preview.redd.it'];
                if (cdnInfo.lastWorking) {
                    // Prioritize the last working format
                    urls.push(originalUrl + cdnInfo.lastWorking);
                    console.log(`[CDN] Using efficient preview.redd.it format: ${cdnInfo.lastWorking}`);
                }

                // NEW: Add the specific format you mentioned
                urls.push(originalUrl + '?format=mp4&s=3946f8a85d9cff50e1bdf471f46da8809d5767cc');
                urls.push(originalUrl.replace('.gif', '.mp4'));
                urls.push(originalUrl.replace('.gif', '.webm'));

                // Try with different quality parameters
                urls.push(originalUrl + '?format=mp4&s=high');
                urls.push(originalUrl + '?format=mp4&s=medium');
                urls.push(originalUrl + '?format=mp4&s=low');
                urls.push(originalUrl + '?format=webm&s=high');
            }

            // Try without query parameters
            const cleanUrl = originalUrl.split('?')[0];
            if (cleanUrl !== originalUrl) {
                urls.push(cleanUrl);
                if (cleanUrl.endsWith('.gif')) {
                    urls.push(cleanUrl + '?format=mp4&s=3946f8a85d9cff50e1bdf471f46da8809d5767cc');
                    urls.push(cleanUrl.replace('.gif', '.mp4'));
                    urls.push(cleanUrl.replace('.gif', '.webm'));
                }
            }

            // Try external.preview.redd.it
            if (originalUrl.includes('preview.redd.it')) {
                const externalUrl = originalUrl.replace('preview.redd.it', 'external-preview.redd.it');
                urls.push(externalUrl);
                if (externalUrl.endsWith('.gif')) {
                    urls.push(externalUrl + '?format=mp4&s=3946f8a85d9cff50e1bdf471f46da8809d5767cc');
                    urls.push(externalUrl.replace('.gif', '.mp4'));
                }
            }
        }

        // Handle Imgur
        if (originalUrl.includes('imgur.com')) {
            if (originalUrl.endsWith('.gifv')) {
                urls.push(originalUrl.replace('.gifv', '.mp4'));
                urls.push(originalUrl.replace('.gifv', '.webm'));
            }
            // Try i.imgur.com variant
            if (!originalUrl.includes('i.imgur.com')) {
                const iImgurUrl = originalUrl.replace('imgur.com', 'i.imgur.com');
                urls.push(iImgurUrl);
                if (iImgurUrl.endsWith('.gifv')) {
                    urls.push(iImgurUrl.replace('.gifv', '.mp4'));
                    urls.push(iImgurUrl.replace('.gifv', '.webm'));
                }
            }
            // Try direct MP4/WebM if not already present
            if (!originalUrl.match(/\.(mp4|webm)$/i)) {
                urls.push(originalUrl + '.mp4');
                urls.push(originalUrl + '.webm');
            }
        }

        // Handle Gfycat
        if (originalUrl.includes('gfycat.com')) {
            // Extract ID from various Gfycat URL formats
            let gfyId = null;
            const gfyMatch = originalUrl.match(/gfycat\.com\/(?:gifs\/detail\/)?([a-zA-Z]+)/);
            if (gfyMatch) {
                gfyId = gfyMatch[1];
                // Try different Gfycat CDN URLs
                urls.push(`https://giant.gfycat.com/${gfyId}.mp4`);
                urls.push(`https://thumbs.gfycat.com/${gfyId}-mobile.mp4`);
                urls.push(`https://zippy.gfycat.com/${gfyId}.mp4`);
                urls.push(`https://fat.gfycat.com/${gfyId}.mp4`);
                urls.push(`https://giant.gfycat.com/${gfyId}.webm`);
            }
        }

        // Handle Redgifs
        if (originalUrl.includes('redgifs.com')) {
            // Extract ID from Redgifs URL
            let redgifsId = null;
            const redgifsPatterns = [
                /redgifs\.com\/watch\/([a-zA-Z0-9]+)/,           // Watch URLs
                /redgifs\.com\/([a-zA-Z0-9]+)$/,                 // Direct URLs
                /thumbs\d*\.redgifs\.com\/([a-zA-Z0-9]+)/,       // Old thumbs CDN
                /media\.redgifs\.com\/([a-zA-Z0-9]+)/            // New media CDN
            ];

            for (const pattern of redgifsPatterns) {
                const match = originalUrl.match(pattern);
                if (match) {
                    redgifsId = match[1];
                    // Remove any file extension from the ID
                    redgifsId = redgifsId.replace(/\.(mp4|webm).*$/, '');
                    break;
                }
            }

            if (redgifsId) {
                console.log('[SLIDESHOW] Extracted Redgifs ID for variants:', redgifsId);

                // PRIMARY: media.redgifs.com domain (with access considerations)
                urls.push(`https://media.redgifs.com/${redgifsId}-mobile.mp4`);
                urls.push(`https://media.redgifs.com/${redgifsId}.mp4`);
                urls.push(`https://media.redgifs.com/${redgifsId}-hd.mp4`);
                urls.push(`https://media.redgifs.com/${redgifsId}-sd.mp4`);
                urls.push(`https://media.redgifs.com/${redgifsId}.webm`);

                // ALTERNATIVE: Try with different file extensions and formats
                urls.push(`https://media.redgifs.com/${redgifsId}-mobile.webm`);
                urls.push(`https://media.redgifs.com/${redgifsId}-small.mp4`);

                // FALLBACK: thumbs CDN domains (legacy support)
                urls.push(`https://thumbs2.redgifs.com/${redgifsId}.mp4`);
                urls.push(`https://thumbs3.redgifs.com/${redgifsId}.mp4`);
                urls.push(`https://thumbs4.redgifs.com/${redgifsId}.mp4`);
                urls.push(`https://thumbs5.redgifs.com/${redgifsId}.mp4`);

                // FALLBACK: thumbs mobile and quality variants
                urls.push(`https://thumbs2.redgifs.com/${redgifsId}-mobile.mp4`);
                urls.push(`https://thumbs3.redgifs.com/${redgifsId}-mobile.mp4`);
                urls.push(`https://thumbs2.redgifs.com/${redgifsId}.webm`);
                urls.push(`https://thumbs3.redgifs.com/${redgifsId}.webm`);
                urls.push(`https://thumbs2.redgifs.com/${redgifsId}-hd.mp4`);
                urls.push(`https://thumbs2.redgifs.com/${redgifsId}-sd.mp4`);
            } else {
                console.warn('[SLIDESHOW] Could not extract Redgifs ID from URL:', originalUrl);
            }
        }

        // Handle Streamable
        if (originalUrl.includes('streamable.com')) {
            const streamableMatch = originalUrl.match(/streamable\.com\/([a-zA-Z0-9]+)/);
            if (streamableMatch) {
                const streamableId = streamableMatch[1];
                urls.push(`https://cdn-cf-east.streamable.com/video/mp4/${streamableId}.mp4`);
                urls.push(`https://cdn-cf-east.streamable.com/video/webm/${streamableId}.webm`);
            }
        }

        // Handle YouTube (limited support)
        if (originalUrl.includes('youtube.com') || originalUrl.includes('youtu.be')) {
            // Note: Direct video URLs from YouTube are not accessible due to CORS
            // But we can try some fallback approaches
            console.log('[SLIDESHOW] YouTube videos require special handling');
        }

        // Handle Twitter/X videos
        if (originalUrl.includes('twitter.com') || originalUrl.includes('x.com')) {
            // Twitter videos also have CORS restrictions
            console.log('[SLIDESHOW] Twitter videos require special handling');
        }

        // Handle direct video files with different extensions
        if (originalUrl.match(/\.(mp4|webm|mov|avi|mkv)$/i)) {
            // Already a direct video file, but try different quality indicators
            const baseUrl = originalUrl.replace(/\.(mp4|webm|mov|avi|mkv)$/i, '');
            const extension = originalUrl.match(/\.(mp4|webm|mov|avi|mkv)$/i)[0];

            // Try quality variants
            urls.push(baseUrl + '_1080p' + extension);
            urls.push(baseUrl + '_720p' + extension);
            urls.push(baseUrl + '_480p' + extension);
            urls.push(baseUrl + '_hd' + extension);
            urls.push(baseUrl + '_sd' + extension);
        }

        // Handle generic video URLs with query parameters
        if (originalUrl.includes('?')) {
            const cleanUrl = originalUrl.split('?')[0];
            if (cleanUrl !== originalUrl) {
                urls.push(cleanUrl);
                // Try adding common video extensions to clean URL
                if (!cleanUrl.match(/\.(mp4|webm|mov|avi|mkv)$/i)) {
                    urls.push(cleanUrl + '.mp4');
                    urls.push(cleanUrl + '.webm');
                }
            }
        }

        // Try HTTPS/HTTP variants
        if (originalUrl.startsWith('http://')) {
            urls.push(originalUrl.replace('http://', 'https://'));
        } else if (originalUrl.startsWith('https://')) {
            urls.push(originalUrl.replace('https://', 'http://'));
        }

        // Remove duplicates while preserving order
        return [...new Set(urls)];
    }

    tryVideoUrls(urls, index, mediaItem, container, loadingDiv) {
        if (index >= urls.length) {
            // All URLs failed, try special handling or fallback to image
            console.log('[SLIDESHOW] All video URLs failed, trying special handling');
            this.trySpecialVideoHandling(mediaItem, container, loadingDiv);
            return;
        }

        const currentUrl = urls[index];
        console.log(`[SLIDESHOW] Trying video URL ${index + 1}/${urls.length}:`, currentUrl);

        // Check if this is a special URL that needs different handling
        if (this.needsSpecialHandling(currentUrl)) {
            this.handleSpecialVideoUrl(currentUrl, mediaItem, container, loadingDiv, urls, index);
            return;
        }

        const video = document.createElement('video');

        // Set video attributes for maximum compatibility
        video.controls = true;
        video.muted = true; // Start muted to help with autoplay
        video.loop = false;
        video.preload = 'metadata';
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');

        // Handle CORS and special headers for different video sources
        if (currentUrl.includes('media.redgifs.com')) {
            // Don't use CORS for media.redgifs.com as it may cause issues
            video.crossOrigin = null;
            // Set referrer policy for Redgifs
            video.referrerPolicy = 'no-referrer-when-downgrade';
        } else if (currentUrl.includes('v.redd.it') && currentUrl.includes('source=fallback')) {
            // Special handling for Reddit fallback URLs
            video.crossOrigin = null;
            video.referrerPolicy = 'no-referrer';
            console.log('[SLIDESHOW] Using Reddit fallback format with special headers');
        } else if (this.shouldUseCORS(currentUrl)) {
            video.crossOrigin = 'anonymous';
        }

        // Set video styles
        video.style.maxWidth = '100%';
        video.style.maxHeight = '100%';
        video.style.objectFit = 'contain';
        video.style.backgroundColor = 'transparent';

        // Success handlers
        const onSuccess = () => {
            console.log('[SLIDESHOW] Video loaded successfully:', currentUrl);

            // Track CDN efficiency for Reddit domains
            this.trackCDNSuccess(currentUrl);

            loadingDiv.remove();
            container.appendChild(video);
            container.style.opacity = '1';

            // Try to play (muted first for autoplay compatibility)
            video.play().then(() => {
                console.log('[SLIDESHOW] Video playing');
                // After successful play, try to unmute
                setTimeout(() => {
                    video.muted = false;
                }, 500);
            }).catch(error => {
                console.warn('[SLIDESHOW] Autoplay failed:', error);
                // Show play button overlay
                this.showPlayButton(video, container);
            });
        };

        // Error handler
        const onError = (error) => {
            console.warn(`[SLIDESHOW] Video URL ${index + 1} failed:`, currentUrl, error);

            // Track CDN failure for Reddit domains
            this.trackCDNFailure(currentUrl);

            video.remove();
            // Try next URL
            this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
        };

        // Set up event listeners
        video.addEventListener('loadeddata', onSuccess);
        video.addEventListener('canplay', onSuccess);

        video.addEventListener('error', (e) => {
            onError(video.error || e);
        });

        // Timeout fallback
        const timeout = setTimeout(() => {
            onError('Timeout');
        }, 10000); // 10 second timeout

        video.addEventListener('loadeddata', () => {
            clearTimeout(timeout);
        });

        // Set source and load
        video.src = currentUrl;
        video.load();
    }

    showPlayButton(video, container) {
        const playButton = document.createElement('div');
        playButton.className = 'play-button-overlay';
        playButton.innerHTML = `
            <div style="
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.7);
                border-radius: 50%;
                width: 80px;
                height: 80px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                font-size: 32px;
                color: white;
                z-index: 1000;
            ">▶️</div>
        `;

        playButton.onclick = () => {
            video.muted = false;
            video.play().then(() => {
                playButton.remove();
            }).catch(error => {
                console.error('[SLIDESHOW] Manual play failed:', error);
            });
        };

        container.appendChild(playButton);
    }

    needsSpecialHandling(url) {
        return url.includes('youtube.com') ||
               url.includes('youtu.be') ||
               url.includes('twitter.com') ||
               url.includes('x.com') ||
               url.includes('.m3u8') ||
               url.includes('streamable.com') ||
               (url.includes('redgifs.com') && !url.includes('thumbs'));
    }

    shouldUseCORS(url) {
        // Don't use CORS for same-origin or known problematic domains
        const problematicDomains = ['youtube.com', 'youtu.be', 'twitter.com', 'x.com'];
        return !problematicDomains.some(domain => url.includes(domain));
    }

    handleSpecialVideoUrl(url, mediaItem, container, loadingDiv, urls, index) {
        console.log('[SLIDESHOW] Handling special video URL:', url);

        // Handle HLS streams (.m3u8)
        if (url.includes('.m3u8')) {
            this.tryHLSVideo(url, mediaItem, container, loadingDiv, urls, index);
            return;
        }

        // Handle Redgifs with special access methods
        if (url.includes('redgifs.com') && !url.includes('thumbs')) {
            this.tryRedgifsWithAccessMethods(url, mediaItem, container, loadingDiv, urls, index);
            return;
        }

        // Handle Streamable
        if (url.includes('streamable.com')) {
            this.tryStreamableAPI(url, mediaItem, container, loadingDiv, urls, index);
            return;
        }

        // For YouTube and Twitter, skip to next URL
        console.log('[SLIDESHOW] Skipping unsupported platform:', url);
        this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
    }

    tryHLSVideo(url, mediaItem, container, loadingDiv, urls, index) {
        console.log('[SLIDESHOW] Attempting HLS video:', url);

        const video = document.createElement('video');
        video.controls = true;
        video.muted = true;
        video.setAttribute('playsinline', '');
        video.style.maxWidth = '100%';
        video.style.maxHeight = '100%';
        video.style.objectFit = 'contain';

        // Check if HLS.js is available (would need to be loaded separately)
        if (window.Hls && Hls.isSupported()) {
            const hls = new Hls();
            hls.loadSource(url);
            hls.attachMedia(video);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
                console.log('[SLIDESHOW] HLS manifest loaded');
                loadingDiv.remove();
                container.appendChild(video);
                container.style.opacity = '1';
                video.play().catch(() => this.showPlayButton(video, container));
            });
            hls.on(Hls.Events.ERROR, (event, data) => {
                console.error('[SLIDESHOW] HLS error:', data);
                this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
            });
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
            // Native HLS support (Safari)
            video.src = url;
            video.addEventListener('loadeddata', () => {
                loadingDiv.remove();
                container.appendChild(video);
                container.style.opacity = '1';
                video.play().catch(() => this.showPlayButton(video, container));
            });
            video.addEventListener('error', () => {
                this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
            });
        } else {
            // No HLS support, try next URL
            this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
        }
    }

    // Enhanced Redgifs access with multiple methods to bypass restrictions
    tryRedgifsWithAccessMethods(url, mediaItem, container, loadingDiv, urls, index) {
        console.log('[SLIDESHOW] Trying Redgifs with access methods:', url);

        // Method 1: Try API first for best quality URLs
        this.tryRedgifsAPI(url, mediaItem, container, loadingDiv, urls, index, () => {
            // Method 2: If API fails, try direct access with special headers
            this.tryRedgifsDirectAccess(url, mediaItem, container, loadingDiv, urls, index, () => {
                // Method 3: If direct access fails, try iframe embedding
                this.tryRedgifsIframe(url, mediaItem, container, loadingDiv, urls, index, () => {
                    // Method 4: If all methods fail, continue with next URL
                    console.log('[SLIDESHOW] All Redgifs access methods failed, trying next URL');
                    this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
                });
            });
        });
    }

    tryRedgifsDirectAccess(url, mediaItem, container, loadingDiv, urls, index, onFailure) {
        console.log('[SLIDESHOW] Trying Redgifs direct access with headers:', url);

        const redgifsMatch = url.match(/redgifs\.com\/(?:watch\/)?([a-zA-Z0-9]+)/);
        if (!redgifsMatch) {
            onFailure();
            return;
        }

        const redgifsId = redgifsMatch[1];
        const directUrl = `https://media.redgifs.com/${redgifsId}-mobile.mp4`;

        // Create video element with special configuration for Redgifs
        const video = document.createElement('video');
        video.controls = true;
        video.muted = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');

        // Special headers and policies for Redgifs
        video.referrerPolicy = 'no-referrer';
        video.crossOrigin = null; // Don't use CORS for media.redgifs.com

        // Set video styles
        video.style.maxWidth = '100%';
        video.style.maxHeight = '100%';
        video.style.objectFit = 'contain';
        video.style.backgroundColor = 'transparent';

        let hasLoaded = false;
        const timeout = setTimeout(() => {
            if (!hasLoaded) {
                console.warn('[SLIDESHOW] Redgifs direct access timeout');
                video.remove();
                onFailure();
            }
        }, 8000);

        video.addEventListener('loadeddata', () => {
            if (!hasLoaded) {
                hasLoaded = true;
                clearTimeout(timeout);
                console.log('[SLIDESHOW] Redgifs direct access successful');
                loadingDiv.remove();
                container.appendChild(video);
                container.style.opacity = '1';
                video.play().catch(() => this.showPlayButton(video, container));
            }
        });

        video.addEventListener('canplay', () => {
            if (!hasLoaded) {
                hasLoaded = true;
                clearTimeout(timeout);
                console.log('[SLIDESHOW] Redgifs video can play');
                loadingDiv.remove();
                container.appendChild(video);
                container.style.opacity = '1';
                video.play().catch(() => this.showPlayButton(video, container));
            }
        });

        video.addEventListener('error', (e) => {
            if (!hasLoaded) {
                hasLoaded = true;
                clearTimeout(timeout);
                console.error('[SLIDESHOW] Redgifs direct access error:', e, video.error);
                video.remove();
                onFailure();
            }
        });

        // Try to load the video
        video.src = directUrl;
        video.load();
    }

    tryRedgifsIframe(url, mediaItem, container, loadingDiv, urls, index, onFailure) {
        console.log('[SLIDESHOW] Trying Redgifs iframe embedding:', url);

        const redgifsMatch = url.match(/redgifs\.com\/(?:watch\/)?([a-zA-Z0-9]+)/);
        if (!redgifsMatch) {
            onFailure();
            return;
        }

        const redgifsId = redgifsMatch[1];
        const embedUrl = `https://www.redgifs.com/ifr/${redgifsId}`;

        const iframe = document.createElement('iframe');
        iframe.src = embedUrl;
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        iframe.style.backgroundColor = 'transparent';
        iframe.allow = 'autoplay; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'no-referrer-when-downgrade';

        let hasLoaded = false;
        const timeout = setTimeout(() => {
            if (!hasLoaded) {
                console.warn('[SLIDESHOW] Redgifs iframe timeout');
                iframe.remove();
                onFailure();
            }
        }, 10000);

        iframe.onload = () => {
            if (!hasLoaded) {
                hasLoaded = true;
                clearTimeout(timeout);
                console.log('[SLIDESHOW] Redgifs iframe loaded successfully');
                loadingDiv.remove();
                container.appendChild(iframe);
                container.style.opacity = '1';
            }
        };

        iframe.onerror = () => {
            if (!hasLoaded) {
                hasLoaded = true;
                clearTimeout(timeout);
                console.error('[SLIDESHOW] Redgifs iframe failed to load');
                iframe.remove();
                onFailure();
            }
        };
    }

    tryRedgifsAPI(url, mediaItem, container, loadingDiv, urls, index, onFailure = null) {
        console.log('[SLIDESHOW] Attempting Redgifs API:', url);

        const redgifsMatch = url.match(/redgifs\.com\/(?:watch\/)?([a-zA-Z0-9]+)/);
        if (!redgifsMatch) {
            console.warn('[SLIDESHOW] Could not extract Redgifs ID from:', url);
            if (onFailure) {
                onFailure();
            } else {
                this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
            }
            return;
        }

        const redgifsId = redgifsMatch[1];
        console.log('[SLIDESHOW] Extracted Redgifs ID:', redgifsId);

        // Try to fetch from Redgifs API with proper headers
        fetch(`https://api.redgifs.com/v2/gifs/${redgifsId}`, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        })
            .then(response => {
                console.log('[SLIDESHOW] Redgifs API response status:', response.status);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                return response.json();
            })
            .then(data => {
                console.log('[SLIDESHOW] Redgifs API response:', data);

                if (data && data.gif && data.gif.urls) {
                    // Prioritize media.redgifs.com URLs from API response
                    let videoUrl = null;
                    const urlOptions = [
                        data.gif.urls.hd,
                        data.gif.urls.sd,
                        data.gif.urls.mobile,
                        data.gif.urls.thumbnail
                    ];

                    // Find the first URL that uses media.redgifs.com domain
                    for (const url of urlOptions) {
                        if (url && url.includes('media.redgifs.com')) {
                            videoUrl = url;
                            console.log('[SLIDESHOW] Found media.redgifs.com URL from API:', videoUrl);
                            break;
                        }
                    }

                    // If no media.redgifs.com URL found, use the best available
                    if (!videoUrl) {
                        videoUrl = urlOptions.find(url => url);
                        if (videoUrl) {
                            console.log('[SLIDESHOW] Using fallback URL from API:', videoUrl);
                        }
                    }

                    if (videoUrl) {
                        console.log('[SLIDESHOW] Got Redgifs video URL from API:', videoUrl);
                        // Create new URL list with the API result as first priority
                        const newUrls = [videoUrl, ...urls.slice(index + 1)];
                        this.tryVideoUrls(newUrls, 0, mediaItem, container, loadingDiv);
                        return;
                    } else {
                        console.warn('[SLIDESHOW] No video URLs found in Redgifs API response');
                    }
                } else {
                    console.warn('[SLIDESHOW] Invalid Redgifs API response structure');
                }

                // API failed or no video URL, use callback or try next URL
                if (onFailure) {
                    onFailure();
                } else {
                    this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
                }
            })
            .catch(error => {
                console.error('[SLIDESHOW] Redgifs API error:', error);
                // API failed, use callback or try next URL in the list
                if (onFailure) {
                    onFailure();
                } else {
                    this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
                }
            });
    }

    tryStreamableAPI(url, mediaItem, container, loadingDiv, urls, index) {
        console.log('[SLIDESHOW] Attempting Streamable:', url);

        const streamableMatch = url.match(/streamable\.com\/([a-zA-Z0-9]+)/);
        if (!streamableMatch) {
            this.tryVideoUrls(urls, index + 1, mediaItem, container, loadingDiv);
            return;
        }

        const streamableId = streamableMatch[1];

        // Try direct CDN URLs first
        const directUrls = [
            `https://cdn-cf-east.streamable.com/video/mp4/${streamableId}.mp4`,
            `https://cdn-cf-east.streamable.com/video/webm/${streamableId}.webm`,
            `https://cdn-b-east.streamable.com/video/mp4/${streamableId}.mp4`
        ];

        // Insert direct URLs into the current position
        const newUrls = [...urls.slice(0, index), ...directUrls, ...urls.slice(index + 1)];
        this.tryVideoUrls(newUrls, index, mediaItem, container, loadingDiv);
    }

    createImageElement(mediaItem, container) {
        console.log('[SLIDESHOW] Creating image element for:', mediaItem.url);

        // Create loading indicator
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'loading-indicator';
        loadingDiv.innerHTML = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: white;">
                <div style="font-size: 48px; margin-bottom: 16px;">🖼️</div>
                <div style="font-size: 18px;">Loading image...</div>
            </div>
        `;
        container.appendChild(loadingDiv);

        const img = document.createElement('img');

        // Set image attributes
        img.style.maxWidth = '100%';
        img.style.maxHeight = '100%';
        img.style.objectFit = 'contain';
        img.style.backgroundColor = 'transparent';
        img.style.transition = 'opacity 0.3s ease';
        img.crossOrigin = 'anonymous';

        // Set up event handlers
        img.addEventListener('load', () => {
            console.log('[SLIDESHOW] Image loaded successfully');
            loadingDiv.remove();
            container.appendChild(img);
            container.style.opacity = '1';
        });

        img.addEventListener('error', (e) => {
            console.error('[SLIDESHOW] Image error:', e);
            loadingDiv.remove();
            this.handleImageError(mediaItem, container);
        });

        // Set the source
        img.src = mediaItem.url;
    }

    handleVideoError(mediaItem, container) {
        console.log('[SLIDESHOW] Handling video error, trying as image');
        container.innerHTML = '';
        this.createImageElement(mediaItem, container);
    }

    handleImageError(mediaItem, container) {
        console.log('[SLIDESHOW] Handling image error');
        this.showErrorInSlideshow('Unable to load media', {
            url: mediaItem.url,
            postUrl: mediaItem.postUrl
        });
    }

    trySpecialVideoHandling(mediaItem, container, loadingDiv) {
        console.log('[SLIDESHOW] Trying special video handling for:', mediaItem.url);

        // Try iframe embedding for certain platforms
        if (this.canTryIframe(mediaItem.url)) {
            this.tryIframeEmbed(mediaItem, container, loadingDiv);
            return;
        }

        // Try CORS proxy as last resort
        if (this.canTryCORSProxy(mediaItem.url)) {
            this.tryCORSProxy(mediaItem, container, loadingDiv);
            return;
        }

        // Final fallback to image
        console.log('[SLIDESHOW] All video methods failed, trying as image');
        loadingDiv.remove();
        this.createImageElement(mediaItem, container);
    }

    canTryIframe(url) {
        return url.includes('youtube.com') ||
               url.includes('youtu.be') ||
               url.includes('vimeo.com') ||
               url.includes('streamable.com');
    }

    canTryCORSProxy(url) {
        // Only try CORS proxy for direct video files
        return url.match(/\.(mp4|webm|mov|avi|mkv)$/i) &&
               !url.includes('youtube.com') &&
               !url.includes('twitter.com');
    }

    tryIframeEmbed(mediaItem, container, loadingDiv) {
        console.log('[SLIDESHOW] Trying iframe embed for:', mediaItem.url);

        let embedUrl = mediaItem.url;

        // Convert to embed URLs
        if (mediaItem.url.includes('youtube.com/watch')) {
            const videoId = mediaItem.url.match(/v=([^&]+)/)?.[1];
            if (videoId) {
                embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1`;
            }
        } else if (mediaItem.url.includes('youtu.be/')) {
            const videoId = mediaItem.url.split('/').pop()?.split('?')[0];
            if (videoId) {
                embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1`;
            }
        } else if (mediaItem.url.includes('vimeo.com')) {
            const videoId = mediaItem.url.split('/').pop()?.split('?')[0];
            if (videoId) {
                embedUrl = `https://player.vimeo.com/video/${videoId}?autoplay=1&muted=1`;
            }
        }

        const iframe = document.createElement('iframe');
        iframe.src = embedUrl;
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        iframe.allow = 'autoplay; fullscreen; picture-in-picture';
        iframe.allowFullscreen = true;

        iframe.onload = () => {
            console.log('[SLIDESHOW] Iframe loaded successfully');
            loadingDiv.remove();
            container.appendChild(iframe);
            container.style.opacity = '1';
        };

        iframe.onerror = () => {
            console.error('[SLIDESHOW] Iframe failed to load');
            loadingDiv.remove();
            this.createImageElement(mediaItem, container);
        };

        // Timeout for iframe loading
        setTimeout(() => {
            if (loadingDiv.parentNode) {
                console.warn('[SLIDESHOW] Iframe loading timeout');
                loadingDiv.remove();
                this.createImageElement(mediaItem, container);
            }
        }, 10000);
    }

    tryCORSProxy(mediaItem, container, loadingDiv) {
        console.log('[SLIDESHOW] Trying CORS proxy for:', mediaItem.url);

        const corsProxies = [
            'https://corsproxy.io/?', // PRIORITY: Only working proxy - try first
            'https://api.codetabs.com/v1/proxy?quest=',
            'https://api.allorigins.win/raw?url=',
            'https://thingproxy.freeboard.io/fetch/',
            'https://cors-anywhere.herokuapp.com/',
            'https://crossorigin.me/'
        ];

        let proxyIndex = 0;

        const tryNextProxy = () => {
            if (proxyIndex >= corsProxies.length) {
                console.log('[SLIDESHOW] All CORS proxies failed');
                loadingDiv.remove();
                this.createImageElement(mediaItem, container);
                return;
            }

            const proxyUrl = corsProxies[proxyIndex] + encodeURIComponent(mediaItem.url);
            proxyIndex++;

            const video = document.createElement('video');
            video.controls = true;
            video.muted = true;
            video.setAttribute('playsinline', '');
            video.style.maxWidth = '100%';
            video.style.maxHeight = '100%';
            video.style.objectFit = 'contain';

            video.addEventListener('loadeddata', () => {
                console.log('[SLIDESHOW] CORS proxy video loaded via:', currentProxy);

                // Track CORS proxy success
                this.trackCORSProxySuccess(currentProxy);

                loadingDiv.remove();
                container.appendChild(video);
                container.style.opacity = '1';
                video.play().catch(() => this.showPlayButton(video, container));
            });

            video.addEventListener('error', () => {
                console.warn('[SLIDESHOW] CORS proxy failed:', currentProxy);

                // Track CORS proxy failure
                this.trackCORSProxyFailure(currentProxy);

                tryNextProxy();
            });

            video.src = proxyUrl;
        };

        tryNextProxy();
    }

    // Enhanced Redgifs URL processing
    processRedgifsUrl(url) {
        console.log('[SLIDESHOW] Processing Redgifs URL:', url);

        // Extract ID from various Redgifs URL formats
        const patterns = [
            /redgifs\.com\/watch\/([a-zA-Z0-9]+)/,           // Watch URLs
            /redgifs\.com\/([a-zA-Z0-9]+)$/,                 // Direct URLs
            /thumbs\d*\.redgifs\.com\/([a-zA-Z0-9]+)/,       // Old thumbs CDN
            /media\.redgifs\.com\/([a-zA-Z0-9]+)/            // New media CDN
        ];

        let redgifsId = null;
        for (const pattern of patterns) {
            const match = url.match(pattern);
            if (match) {
                redgifsId = match[1];
                // Remove any file extension from the ID
                redgifsId = redgifsId.replace(/\.(mp4|webm).*$/, '');
                break;
            }
        }

        if (!redgifsId) {
            console.warn('[SLIDESHOW] Could not extract Redgifs ID from:', url);
            return null;
        }

        console.log('[SLIDESHOW] Extracted Redgifs ID:', redgifsId);

        // Return the correct media CDN URL (primary format)
        return `https://media.redgifs.com/${redgifsId}-mobile.mp4`;
    }

    // Test Redgifs URL processing
    testRedgifsProcessing() {
        const testUrls = [
            'https://www.redgifs.com/watch/unconsciousoverduehammerheadshark',
            'https://redgifs.com/watch/SilkyDimwittedWoollybearcaterpillar',
            'https://www.redgifs.com/testid456',
            'https://thumbs2.redgifs.com/existingid789.mp4',
            'https://media.redgifs.com/SilkyDimwittedWoollybearcaterpillar-mobile.mp4'
        ];

        console.log('=== TESTING REDGIFS URL PROCESSING ===');
        console.log('Testing with new media.redgifs.com domain priority...');

        testUrls.forEach((url, index) => {
            console.log(`\n--- Test ${index + 1} ---`);
            console.log(`Original: ${url}`);
            const processed = this.processRedgifsUrl(url);
            console.log(`Processed: ${processed}`);
            const variants = this.getVideoUrlVariants(url);
            console.log(`Generated ${variants.length} variants:`);
            variants.forEach((variant, i) => {
                const domain = variant.includes('media.redgifs.com') ? '[MEDIA]' :
                              variant.includes('thumbs') ? '[THUMBS]' : '[OTHER]';
                console.log(`  ${i + 1}. ${domain} ${variant}`);
            });
        });

        console.log('\n=== EXPECTED BEHAVIOR ===');
        console.log('✅ Primary URLs should use media.redgifs.com domain');
        console.log('✅ Fallback URLs should use thumbs domains');
        console.log('✅ Mobile variants should be prioritized');
        console.log('=== END REDGIFS TEST ===');

        this.notificationManager.show('Redgifs processing test completed - check console for detailed results', 'info', 4000);
    }

    // Test URL accessibility for debugging
    async testUrlAccessibility(url) {
        console.log(`[SLIDESHOW] Testing URL accessibility: ${url}`);

        try {
            // Method 1: Try HEAD request to check if URL is accessible
            const response = await fetch(url, {
                method: 'HEAD',
                mode: 'no-cors',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Referer': 'https://www.redgifs.com/'
                }
            });
            console.log(`[SLIDESHOW] HEAD request status: ${response.status}`);
            return { accessible: true, method: 'HEAD', status: response.status };
        } catch (error) {
            console.warn(`[SLIDESHOW] HEAD request failed: ${error.message}`);
        }

        try {
            // Method 2: Try creating video element to test loading
            return new Promise((resolve) => {
                const testVideo = document.createElement('video');
                testVideo.style.display = 'none';
                testVideo.muted = true;
                testVideo.referrerPolicy = 'no-referrer';

                const timeout = setTimeout(() => {
                    testVideo.remove();
                    resolve({ accessible: false, method: 'video-test', error: 'timeout' });
                }, 5000);

                testVideo.addEventListener('loadstart', () => {
                    clearTimeout(timeout);
                    testVideo.remove();
                    resolve({ accessible: true, method: 'video-test', status: 'loadstart' });
                });

                testVideo.addEventListener('error', (e) => {
                    clearTimeout(timeout);
                    testVideo.remove();
                    resolve({ accessible: false, method: 'video-test', error: e.message || 'video-error' });
                });

                testVideo.src = url;
                document.body.appendChild(testVideo);
            });
        } catch (error) {
            console.error(`[SLIDESHOW] Video test failed: ${error.message}`);
            return { accessible: false, method: 'video-test', error: error.message };
        }
    }

    // Test Redgifs URL accessibility
    async testRedgifsAccessibility() {
        console.log('=== TESTING REDGIFS URL ACCESSIBILITY ===');

        const testUrls = [
            'https://media.redgifs.com/SilkyDimwittedWoollybearcaterpillar-mobile.mp4',
            'https://media.redgifs.com/SilkyDimwittedWoollybearcaterpillar.mp4',
            'https://thumbs2.redgifs.com/SilkyDimwittedWoollybearcaterpillar.mp4',
            'https://www.redgifs.com/ifr/SilkyDimwittedWoollybearcaterpillar'
        ];

        for (const url of testUrls) {
            console.log(`\n--- Testing: ${url} ---`);
            const result = await this.testUrlAccessibility(url);
            console.log(`Result:`, result);

            if (result.accessible) {
                console.log(`✅ ${url} is accessible via ${result.method}`);
            } else {
                console.log(`❌ ${url} is not accessible: ${result.error}`);
            }
        }

        console.log('\n=== END ACCESSIBILITY TEST ===');
        this.notificationManager.show('URL accessibility test completed - check console', 'info', 3000);
    }

    // Test Reddit video URL variants with new fallback format
    testRedditVideoVariants() {
        console.log('=== TESTING REDDIT VIDEO URL VARIANTS ===');
        console.log('Testing new v.redd.it DASH format with ?source=fallback parameter...');

        const testUrls = [
            'https://v.redd.it/5wt95v5gh1x41',
            'https://v.redd.it/example123',
            'https://v.redd.it/test456/DASH_720.mp4',
            'https://v.redd.it/existing789/DASH_1080?source=fallback'
        ];

        testUrls.forEach((url, index) => {
            console.log(`\n--- Test ${index + 1}: Reddit Video ---`);
            console.log(`Original: ${url}`);
            const processed = this.processVideoUrl ? this.processVideoUrl(url) : url;
            console.log(`Processed: ${processed}`);
            const variants = this.getVideoUrlVariants(url);
            console.log(`Generated ${variants.length} variants:`);

            variants.forEach((variant, i) => {
                const priority = variant.includes('?source=fallback') ? '[PRIORITY]' :
                               variant.includes('.mp4') ? '[STANDARD]' :
                               variant.includes('HLS') ? '[HLS]' : '[OTHER]';
                console.log(`  ${i + 1}. ${priority} ${variant}`);
            });
        });

        console.log('\n=== EXPECTED BEHAVIOR ===');
        console.log('✅ Priority URLs should use ?source=fallback parameter');
        console.log('✅ Standard .mp4 URLs should be fallback options');
        console.log('✅ Multiple quality levels should be available');
        console.log('✅ HLS and other formats should be included');
        console.log('=== END REDDIT VIDEO TEST ===');

        this.notificationManager.show('Reddit video variants test completed - check console for detailed results', 'info', 4000);
    }

    updateSlideCounter() {
        const slideCounter = document.getElementById('slideCounter');
        if (slideCounter && this.videoUrls && this.videoUrls.length > 0) {
            const totalCount = this.videosOnly ? this.filteredVideoUrls.length : this.videoUrls.length;
            const currentPosition = this.videosOnly
                ? this.filteredVideoUrls.findIndex(item => item.url === this.videoUrls[this.currentSlideIndex].url) + 1
                : this.currentSlideIndex + 1;
            slideCounter.textContent = `${currentPosition}/${totalCount}`;
        }
    }

    showErrorInSlideshow(message, links = {}) {
        const videoContainer = document.getElementById('videoContainer');
        if (!videoContainer) return;

        videoContainer.innerHTML = '';
        videoContainer.style.opacity = '1';

        const errorDiv = document.createElement('div');
        errorDiv.style.display = 'flex';
        errorDiv.style.flexDirection = 'column';
        errorDiv.style.alignItems = 'center';
        errorDiv.style.justifyContent = 'center';
        errorDiv.style.height = '100%';
        errorDiv.style.color = '#fff';
        errorDiv.style.textAlign = 'center';
        errorDiv.style.padding = '20px';

        const errorMessage = document.createElement('p');
        errorMessage.textContent = message;
        errorMessage.style.fontSize = '18px';
        errorMessage.style.marginBottom = '20px';
        errorDiv.appendChild(errorMessage);

        if (links.url) {
            const directLink = document.createElement('a');
            directLink.href = links.url;
            directLink.target = '_blank';
            directLink.textContent = 'Open Direct Link';
            directLink.style.color = '#4CAF50';
            directLink.style.textDecoration = 'none';
            directLink.style.padding = '10px 20px';
            directLink.style.border = '1px solid #4CAF50';
            directLink.style.borderRadius = '5px';
            directLink.style.margin = '5px';
            directLink.style.display = 'inline-block';
            errorDiv.appendChild(directLink);
        }

        if (links.postUrl) {
            const postLink = document.createElement('a');
            postLink.href = links.postUrl;
            postLink.target = '_blank';
            postLink.textContent = 'View Reddit Post';
            postLink.style.color = '#FF4500';
            postLink.style.textDecoration = 'none';
            postLink.style.padding = '10px 20px';
            postLink.style.border = '1px solid #FF4500';
            postLink.style.borderRadius = '5px';
            postLink.style.margin = '5px';
            postLink.style.display = 'inline-block';
            errorDiv.appendChild(postLink);
        }

        videoContainer.appendChild(errorDiv);
    }

    toggleFullscreen() {
        const modal = document.getElementById('slideshowModal');
        const videoContainer = document.getElementById('videoContainer');
        
        if (!document.fullscreenElement) {
            // Enter fullscreen
            if (modal.requestFullscreen) {
                modal.requestFullscreen();
            } else if (modal.webkitRequestFullscreen) {
                modal.webkitRequestFullscreen();
            } else if (modal.msRequestFullscreen) {
                modal.msRequestFullscreen();
            }
            
            // Adjust styles for fullscreen
            modal.style.padding = '0';
            modal.style.backgroundColor = '#000';
            videoContainer.style.height = '100vh';
            videoContainer.style.maxHeight = 'none';
        } else {
            // Exit fullscreen
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
            
            // Restore original styles
            modal.style.padding = '20px';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
            videoContainer.style.height = '80vh';
            videoContainer.style.maxHeight = '90vh';
            // --- Fix for freezing: force reflow and restore interactivity ---
            setTimeout(() => {
                // Remove any lingering :focus or :active states
                document.activeElement && document.activeElement.blur && document.activeElement.blur();
                // Force reflow
                void modal.offsetHeight;
                // Restore pointer events
                modal.style.pointerEvents = 'auto';
                videoContainer.style.pointerEvents = 'auto';
                // Restore opacity in case it was lost
                modal.style.opacity = '1';
                videoContainer.style.opacity = '1';
                // Ensure modal is still visible and interactive
                modal.style.display = 'block';
            }, 50);
        }
    }

    showErrorInSlideshow(message, opts = {}) {
        const videoContainer = document.getElementById('videoContainer');
        videoContainer.innerHTML = '';
        const errorDiv = document.createElement('div');
        errorDiv.className = 'slideshow-error-card';
        errorDiv.style.maxWidth = '420px';
        errorDiv.style.margin = '60px auto 0 auto';
        errorDiv.style.background = '#d32f2f';
        errorDiv.style.color = '#fff';
        errorDiv.style.borderRadius = '18px';
        errorDiv.style.padding = '32px 24px 18px 24px';
        errorDiv.style.textAlign = 'center';
        errorDiv.style.boxShadow = '0 4px 24px rgba(0,0,0,0.18)';
        errorDiv.style.display = 'flex';
        errorDiv.style.flexDirection = 'column';
        errorDiv.style.alignItems = 'center';
        errorDiv.style.gap = '18px';
        errorDiv.style.fontFamily = 'inherit';

        // Main error message
        const mainMsg = document.createElement('div');
        mainMsg.style.fontWeight = 'bold';
        mainMsg.style.fontSize = '1.25rem';
        mainMsg.style.marginBottom = '4px';
        mainMsg.textContent =
            message.includes('cannot be played')
                ? 'This video cannot be played directly in the browser.'
                : message;
        errorDiv.appendChild(mainMsg);

        // Subtext
        if (message.includes('cannot be played')) {
            const subtext = document.createElement('div');
            subtext.style.fontSize = '1rem';
            subtext.style.opacity = '0.85';
            subtext.style.marginBottom = '8px';
            subtext.textContent = 'It may use a format or protection not supported by browsers.';
            errorDiv.appendChild(subtext);
        }

        // Buttons row
        if (opts && opts.videoUrl) {
            const btnRow = document.createElement('div');
            btnRow.style.display = 'flex';
            btnRow.style.gap = '12px';
            btnRow.style.justifyContent = 'center';
            btnRow.style.flexWrap = 'wrap';
            btnRow.style.margin = '10px 0 0 0';

            // Download button
            const dlBtn = document.createElement('a');
            dlBtn.href = opts.videoUrl;
            dlBtn.download = '';
            dlBtn.target = '_blank';
            dlBtn.textContent = '⬇️ Download Video';
            dlBtn.style.background = '#1976d2';
            dlBtn.style.color = '#fff';
            dlBtn.style.fontWeight = 'bold';
            dlBtn.style.fontSize = '1rem';
            dlBtn.style.padding = '10px 18px';
            dlBtn.style.borderRadius = '8px';
            dlBtn.style.textDecoration = 'none';
            dlBtn.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
            dlBtn.style.transition = 'background 0.2s';
            dlBtn.onmouseover = () => dlBtn.style.background = '#1565c0';
            dlBtn.onmouseout = () => dlBtn.style.background = '#1976d2';
            btnRow.appendChild(dlBtn);

            // View on Reddit button
            if (opts.redditUrl) {
                const redditBtn = document.createElement('a');
                redditBtn.href = opts.redditUrl;
                redditBtn.target = '_blank';
                redditBtn.textContent = '🔗 View on Reddit';
                redditBtn.style.background = '#ff6f00';
                redditBtn.style.color = '#fff';
                redditBtn.style.fontWeight = 'bold';
                redditBtn.style.fontSize = '1rem';
                redditBtn.style.padding = '10px 18px';
                redditBtn.style.borderRadius = '8px';
                redditBtn.style.textDecoration = 'none';
                redditBtn.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                redditBtn.style.transition = 'background 0.2s';
                redditBtn.onmouseover = () => redditBtn.style.background = '#e65100';
                redditBtn.onmouseout = () => redditBtn.style.background = '#ff6f00';
                btnRow.appendChild(redditBtn);
            }
            errorDiv.appendChild(btnRow);
        }

        // Show the video URL
        if (opts && opts.videoUrl) {
            const urlDiv = document.createElement('div');
            urlDiv.style.fontSize = '0.95rem';
            urlDiv.style.opacity = '0.85';
            urlDiv.style.marginTop = '10px';
            urlDiv.style.wordBreak = 'break-all';
            urlDiv.textContent = 'URL: ' + opts.videoUrl;
            errorDiv.appendChild(urlDiv);
        }

        videoContainer.appendChild(errorDiv);
        videoContainer.style.opacity = '1';
    }

    createRandomButton() {
        const randomButton = document.createElement('button');
        randomButton.id = 'randomBtn';
        randomButton.innerHTML = '🎲 Random';
        randomButton.onclick = () => this.getRandomSubreddit();
        randomButton.style.marginRight = '10px';
        document.querySelector('.options').insertBefore(randomButton, this.downloadBtn);
    }

    async loadSubredditList() {
        try {
            const response = await fetch('Subreddits/Random.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            if (data && Array.isArray(data.subreddits) && data.subreddits.length > 0) {
                this.subredditList = data.subreddits;
                console.log(`[SUBREDDITS] Successfully loaded ${this.subredditList.length} subreddits from JSON`);
            } else {
                throw new Error('Invalid JSON format or empty subreddit list');
            }
        } catch (error) {
            console.error('[SUBREDDITS] Error loading subreddit list:', error);
            // Don't throw error - we'll use the fallback list
        }
    }

    async getRandomSubreddit() {
        try {
            this.status.textContent = 'Selecting random subreddit...';
            
            // Ensure subredditList is loaded
            if (!this.subredditList || this.subredditList.length === 0) {
                console.log('[RANDOM] Loading subreddit list...');
                await this.loadSubredditList();
            }
            
            if (!this.subredditList || this.subredditList.length === 0) {
                throw new Error('No subreddits available');
            }
            
            // Get a random subreddit from our list
            const randomIndex = Math.floor(Math.random() * this.subredditList.length);
            const subredditName = this.subredditList[randomIndex];
            
            if (!subredditName) {
                throw new Error('Invalid subreddit selected');
            }
            
            // Switch to subreddit mode and populate the input
            const subredditRadio = document.querySelector('input[name="searchType"][value="subreddit"]');
            if (!subredditRadio) {
                throw new Error('Subreddit radio button not found');
            }
            
            subredditRadio.checked = true;
            this.handleSearchTypeChange();
            this.subredditInput.value = subredditName;
            this.status.textContent = `Selected subreddit: r/${subredditName}`;
            
            console.log(`[RANDOM] Selected subreddit: r/${subredditName}`);
        } catch (error) {
            console.error('[RANDOM] Error selecting random subreddit:', error);
            this.status.textContent = 'Error selecting random subreddit. Please try again.';
            // Try to use fallback list if available
            if (this.subredditList && this.subredditList.length > 0) {
                const fallbackIndex = Math.floor(Math.random() * this.subredditList.length);
                const fallbackSubreddit = this.subredditList[fallbackIndex];
                if (fallbackSubreddit) {
                    document.querySelector('input[name="searchType"][value="subreddit"]').checked = true;
                    this.handleSearchTypeChange();
                    this.subredditInput.value = fallbackSubreddit;
                    this.status.textContent = `Selected fallback subreddit: r/${fallbackSubreddit}`;
                }
            }
        }
    }

    setTheme(themeName) {
        if (!this.themes[themeName]) return;
        
        this.currentTheme = themeName;
        const theme = this.themes[themeName];
        const modal = document.getElementById('slideshowModal');
        
        if (modal) {
            modal.style.backgroundColor = theme.background;
            modal.style.color = theme.text;
            
            // Update all buttons
            const buttons = modal.querySelectorAll('button');
            buttons.forEach(button => {
                button.style.backgroundColor = theme.buttonBg;
                button.style.color = theme.text;
            });
            
            // Update captions
            const captions = modal.querySelectorAll('.video-caption');
            captions.forEach(caption => {
                caption.style.color = theme.text;
                caption.style.backgroundColor = theme.buttonBg;
            });
        }
    }

    toggleAutoAdvance() {
        this.autoAdvance = !this.autoAdvance;
        
        if (this.autoAdvance) {
            this.startAutoAdvance();
        } else {
            this.stopAutoAdvance();
        }
    }

    startAutoAdvance() {
        this.stopAutoAdvance(); // Clear any existing timer
        this.autoAdvanceTimer = setInterval(() => {
            this.navigateSlideshow(1);
        }, this.autoAdvanceInterval);
    }

    stopAutoAdvance() {
        if (this.autoAdvanceTimer) {
            clearInterval(this.autoAdvanceTimer);
            this.autoAdvanceTimer = null;
        }
    }

    toggleVideosOnly() {
        this.videosOnly = !this.videosOnly;
        
        if (this.videosOnly) {
            // Filter for videos only
            this.filteredVideoUrls = this.videoUrls.filter(item => item.type === 'video');
            
            if (this.filteredVideoUrls.length === 0) {
                alert('No videos available in this collection');
                this.videosOnly = false;
                return;
            }
            
            // Adjust current index if needed
            const currentItem = this.videoUrls[this.currentSlideIndex];
            if (currentItem.type !== 'video') {
                // Find the nearest video
                const nearestVideoIndex = this.findNearestVideoIndex();
                this.currentSlideIndex = nearestVideoIndex;
            }
        }
        
        this.loadCurrentSlide();
    }

    findNearestVideoIndex() {
        // Search forward first
        for (let i = this.currentSlideIndex; i < this.videoUrls.length; i++) {
            if (this.videoUrls[i].type === 'video') return i;
        }
        // Then search backward
        for (let i = this.currentSlideIndex - 1; i >= 0; i--) {
            if (this.videoUrls[i].type === 'video') return i;
        }
        return 0; // Fallback to first video
    }

    updateVideosOnlyToggle(button) {
        if (this.videosOnly) {
            button.style.backgroundColor = '#0079d3';
            button.style.color = '#fff';
            button.innerHTML = '🎥 Videos Only ✓';
        } else {
            button.style.backgroundColor = 'transparent';
            button.style.color = '#fff';
            button.innerHTML = '🎥 Videos Only';
        }
    }

    // FOCUSED MEDIA EXTRACTION - Only Reddit-hosted domains
    extractMediaUrls(post) {
        const cacheKey = post.id || post.url;
        if (this.mediaUrlCache && this.mediaUrlCache.has(cacheKey)) {
            return this.mediaUrlCache.get(cacheKey);
        }

        // Skip stickied, self, or announcement posts
        if (post.stickied || post.is_self || post.distinguished === 'moderator' || post.distinguished === 'admin') {
            console.log(`[MEDIA] Skipping non-media post: ${post.id || ''}`);
            return [];
        }

        const urls = [];
        console.log('[DEBUG] Processing post for Reddit-hosted media only:', post.id || 'unknown');
        
        // ENHANCED MEDIA TYPE DETECTION - Reddit-hosted + reliable external sources
        const isValidRedditMedia = (url) => {
            // PRIMARY: Reddit-hosted content (highest priority)

            // 1. v.redd.it videos (all Reddit-hosted video content)
            if (url.includes('v.redd.it')) {
                console.log('[MEDIA] ✅ Valid v.redd.it video:', url);
                return { valid: true, type: 'video', domain: 'v.redd.it' };
            }

            // 2. preview.redd.it content (GIFs and images)
            if (url.includes('preview.redd.it')) {
                if (url.includes('.gif')) {
                    console.log('[MEDIA] ✅ Valid preview.redd.it GIF:', url);
                    return { valid: true, type: 'video', domain: 'preview.redd.it' };
                } else if (url.match(/\.(jpg|jpeg|png|webp)$/i)) {
                    console.log('[MEDIA] ✅ Valid preview.redd.it image:', url);
                    return { valid: true, type: 'image', domain: 'preview.redd.it' };
                }
            }

            // 3. external-preview.redd.it content (Reddit's external preview system)
            if (url.includes('external-preview.redd.it')) {
                if (url.match(/\.(jpg|jpeg|png|webp|gif)$/i)) {
                    console.log('[MEDIA] ✅ Valid external-preview.redd.it media:', url);
                    return { valid: true, type: url.includes('.gif') ? 'video' : 'image', domain: 'external-preview.redd.it' };
                }
            }

            // 4. i.redd.it content (direct Reddit hosting)
            if (url.includes('i.redd.it')) {
                if (url.includes('.gif')) {
                    console.log('[MEDIA] ✅ Valid i.redd.it GIF:', url);
                    return { valid: true, type: 'video', domain: 'i.redd.it' };
                } else if (url.match(/\.(jpg|jpeg|png|webp)$/i)) {
                    console.log('[MEDIA] ✅ Valid i.redd.it image:', url);
                    return { valid: true, type: 'image', domain: 'i.redd.it' };
                }
            }

            // SECONDARY: Reliable external sources (with CORS proxy support)

            // 5. Redgifs (reliable video platform with good CORS support)
            if (url.includes('redgifs.com')) {
                console.log('[MEDIA] ✅ Valid Redgifs video:', url);
                return { valid: true, type: 'video', domain: 'redgifs.com' };
            }

            // 6. Gfycat (reliable GIF/video platform)
            if (url.includes('gfycat.com')) {
                console.log('[MEDIA] ✅ Valid Gfycat video:', url);
                return { valid: true, type: 'video', domain: 'gfycat.com' };
            }

            // 7. Imgur (reliable image/GIF platform)
            if (url.includes('imgur.com')) {
                console.log('[MEDIA] ✅ Valid Imgur media:', url);
                return { valid: true, type: url.match(/\.(gif|mp4|webm)$/i) ? 'video' : 'image', domain: 'imgur.com' };
            }

            // Reject all other URLs
            console.log('[MEDIA] ❌ Filtered out unsupported media:', url);
            return { valid: false, type: null, domain: null };
        };

        // ENHANCED MEDIA URL PROCESSING - Reddit + reliable external sources
        const processRedditVideoUrl = (url, domain) => {
            // PRIMARY: Reddit-hosted content processing

            // Handle v.redd.it videos - ENHANCED WITH FALLBACK PARAMETER
            if (domain === 'v.redd.it') {
                // Don't modify if already has DASH format
                if (url.includes('DASH_')) {
                    return url;
                }
                // Return URL with priority fallback format for best compatibility
                return url + '/DASH_720?source=fallback'; // Use 720p as optimal balance
            }

            // Handle preview.redd.it content
            if (domain === 'preview.redd.it') {
                if (url.includes('.gif')) {
                    // Convert GIF to MP4 with the specific format parameter
                    return url + '?format=mp4&s=3946f8a85d9cff50e1bdf471f46da8809d5767cc';
                }
                // For images, keep original with optimization parameters
                return url + '?auto=webp&s=high';
            }

            // Handle external-preview.redd.it content
            if (domain === 'external-preview.redd.it') {
                // Keep original with optimization parameters
                return url + (url.includes('?') ? '&' : '?') + 'auto=webp&s=high';
            }

            // Handle i.redd.it content
            if (domain === 'i.redd.it') {
                if (url.includes('.gif')) {
                    return url; // Keep original, will be processed by video player
                }
                // For images, keep original
                return url;
            }

            // SECONDARY: External source processing

            // Handle Redgifs - keep original, will use CORS proxy if needed
            if (domain === 'redgifs.com') {
                return url;
            }

            // Handle Gfycat - keep original, will use CORS proxy if needed
            if (domain === 'gfycat.com') {
                return url;
            }

            // Handle Imgur - keep original, will use CORS proxy if needed
            if (domain === 'imgur.com') {
                return url;
            }

            return url;
        };

        // Check for Reddit hosted video first (v.redd.it)
        if (post.domain === 'v.redd.it' && post.media && post.media.reddit_video) {
            const videoUrl = post.media.reddit_video.fallback_url;
            if (videoUrl) {
                console.log('[DEBUG] Found Reddit video:', videoUrl);
                urls.push({
                    url: videoUrl,
                    type: 'video',
                    originalUrl: post.url,
                    postUrl: post.url,
                    embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`
                });
            }
        }

        // Check for secure_media
        if (post.secure_media && post.secure_media.reddit_video) {
            const videoUrl = post.secure_media.reddit_video.fallback_url;
            if (videoUrl) {
                console.log('[DEBUG] Found secure media video:', videoUrl);
                urls.push({
                    url: videoUrl,
                    type: 'video',
                    originalUrl: post.url,
                    postUrl: post.url,
                    embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`
                });
            }
        }

        // Check for is_video flag and media
        if (post.is_video && post.media && post.media.reddit_video) {
            const videoUrl = post.media.reddit_video.fallback_url;
            if (videoUrl) {
                console.log('[DEBUG] Found is_video content:', videoUrl);
                urls.push({
                    url: videoUrl,
                    type: 'video',
                    originalUrl: post.url,
                    postUrl: post.url,
                    embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`
                });
            }
        }

        // FOCUSED DIRECT MEDIA LINK DETECTION - Only Reddit domains
        if (post.url) {
            const mediaCheck = isValidRedditMedia(post.url);

            if (mediaCheck.valid) {
                const processedUrl = processRedditVideoUrl(post.url, mediaCheck.domain);

                console.log(`[MEDIA] ✅ Processing ${mediaCheck.domain} ${mediaCheck.type}:`);
                console.log(`  Original: ${post.url}`);
                console.log(`  Processed: ${processedUrl}`);

                urls.push({
                    url: processedUrl,
                    type: mediaCheck.type,
                    originalUrl: post.url,
                    postUrl: `https://www.reddit.com${post.permalink}`,
                    embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`,
                    domain: mediaCheck.domain
                });
            } else {
                console.log(`[MEDIA] ❌ Skipped non-Reddit media: ${post.url}`);
            }
        }

        // FOCUSED PREVIEW PROCESSING - Only Reddit domains
        if (post.preview && post.preview.images && Array.isArray(post.preview.images)) {
            post.preview.images.forEach(img => {
                if (img.variants && img.variants.mp4) {
                    const videoUrl = img.variants.mp4.source.url.replace(/&amp;/g, '&');
                    const mediaCheck = isValidRedditMedia(videoUrl);

                    if (mediaCheck.valid) {
                        const processedUrl = processRedditVideoUrl(videoUrl, mediaCheck.domain);
                        console.log(`[MEDIA] ✅ Found preview ${mediaCheck.domain} video:`, processedUrl);
                        urls.push({
                            url: processedUrl,
                            type: 'video',
                            originalUrl: post.url,
                            postUrl: `https://www.reddit.com${post.permalink}`,
                            embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`,
                            domain: mediaCheck.domain
                        });
                    } else {
                        console.log(`[MEDIA] ❌ Skipped non-Reddit preview video: ${videoUrl}`);
                    }
                } else if (img.source && img.source.url) {
                    const imageUrl = img.source.url.replace(/&amp;/g, '&');
                    const mediaCheck = isValidRedditMedia(imageUrl);

                    if (mediaCheck.valid) {
                        const processedUrl = processRedditVideoUrl(imageUrl, mediaCheck.domain);
                        console.log(`[MEDIA] ✅ Found preview ${mediaCheck.domain} image:`, processedUrl);
                        urls.push({
                            url: processedUrl,
                            type: mediaCheck.type,
                            originalUrl: post.url,
                            postUrl: `https://www.reddit.com${post.permalink}`,
                            embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`,
                            domain: mediaCheck.domain
                        });
                    } else {
                        console.log(`[MEDIA] ❌ Skipped non-Reddit preview image: ${imageUrl}`);
                    }
                }
            });
        }

        // FOCUSED GALLERY PROCESSING - Only Reddit domains
        if (post.is_gallery && post.media_metadata && post.gallery_data && Array.isArray(post.gallery_data.items)) {
            post.gallery_data.items.forEach(item => {
                const mediaId = item.media_id;
                const meta = post.media_metadata[mediaId];
                if (meta) {
                    // Check for video variants first
                    if (meta.variants && meta.variants.mp4) {
                        const videoUrl = meta.variants.mp4.source.url.replace(/&amp;/g, '&');
                        const mediaCheck = isValidRedditMedia(videoUrl);

                        if (mediaCheck.valid) {
                            const processedUrl = processRedditVideoUrl(videoUrl, mediaCheck.domain);
                            console.log(`[MEDIA] ✅ Found gallery ${mediaCheck.domain} video:`, processedUrl);
                            urls.push({
                                url: processedUrl,
                                type: 'video',
                                originalUrl: post.url,
                                postUrl: `https://www.reddit.com${post.permalink}`,
                                embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`,
                                domain: mediaCheck.domain
                            });
                        } else {
                            console.log(`[MEDIA] ❌ Skipped non-Reddit gallery video: ${videoUrl}`);
                        }
                    } else if (meta.s && meta.s.u) {
                        const imageUrl = meta.s.u.replace(/&amp;/g, '&');
                        const mediaCheck = isValidRedditMedia(imageUrl);

                        if (mediaCheck.valid) {
                            const processedUrl = processRedditVideoUrl(imageUrl, mediaCheck.domain);
                            console.log(`[MEDIA] ✅ Found gallery ${mediaCheck.domain} image:`, processedUrl);
                            urls.push({
                                url: processedUrl,
                                type: mediaCheck.type,
                                originalUrl: post.url,
                                postUrl: `https://www.reddit.com${post.permalink}`,
                                embedUrl: `https://www.reddit.com/media?url=${encodeURIComponent(post.url)}`,
                                domain: mediaCheck.domain
                            });
                        } else {
                            console.log(`[MEDIA] ❌ Skipped non-Reddit gallery image: ${imageUrl}`);
                        }
                    }
                }
            });
        }

        // FOCUSED CROSSPOST PROCESSING - Only Reddit domains
        if (post.crosspost_parent_list && Array.isArray(post.crosspost_parent_list)) {
            console.log('[MEDIA] Found crosspost, checking parent content for Reddit media');
            post.crosspost_parent_list.forEach(parent => {
                const parentUrls = this.extractMediaUrls(parent);
                urls.push(...parentUrls);
            });
        }

        // Remove duplicates
        const uniqueUrls = [];
        const seenUrls = new Set();
        for (const item of urls) {
            if (!seenUrls.has(item.url)) {
                seenUrls.add(item.url);
                uniqueUrls.push(item);
            }
        }

        if (uniqueUrls.length > 0) {
            console.log(`[MEDIA] ✅ Extracted ${uniqueUrls.length} Reddit-hosted media URLs from post ${post.id || ''}:`);
            uniqueUrls.forEach((item, index) => {
                console.log(`  ${index + 1}. [${item.domain}] ${item.type}: ${item.url}`);
            });
        } else {
            console.log(`[MEDIA] ❌ No Reddit-hosted media found in post ${post.id || ''}`);
        }

        // Cache the results
        if (!this.mediaUrlCache) {
            this.mediaUrlCache = new Map();
        }
        this.mediaUrlCache.set(cacheKey, uniqueUrls);
        
        return uniqueUrls;
    }

    async handleDirectDownload(url) {
        if (!url) {
            alert('Please enter a valid URL');
            return;
        }

        try {
            this.status.textContent = 'Downloading...';
            this.progressBar.style.width = '50%';

            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                    'Accept': '*/*',
                    'Referer': 'https://www.reddit.com/'
                }
            });

            if (!response.ok) {
                throw new Error(`Failed to download media (${response.status})`);
            }

            const blob = await response.blob();
            if (blob.size === 0) {
                throw new Error('Downloaded file is empty');
            }

            // Generate filename from URL
            const filename = this.generateFilenameFromUrl(url);
            const downloadUrl = URL.createObjectURL(blob);
            
            // Create download link
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(downloadUrl);

            // Add to download list
            this.addDownloadItem(filename, 'success', '', url);
            
            this.status.textContent = 'Download complete!';
            this.progressBar.style.width = '100%';
        } catch (error) {
            this.status.textContent = `Error: ${error.message}`;
            this.progressBar.style.width = '0%';
            console.error('[ERROR] Direct download failed:', error);
        }
    }

    generateFilenameFromUrl(url) {
        const urlObj = new URL(url);
        const pathParts = urlObj.pathname.split('/');
        const lastPart = pathParts[pathParts.length - 1];
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        
        // Try to get file extension from URL
        let extension = '';
        const match = lastPart.match(/\.([a-zA-Z0-9]+)(\?|$)/);
        if (match) {
            extension = match[1];
        } else {
            // Default to mp4 if no extension found
            extension = 'mp4';
        }
        
        return `direct_download_${timestamp}.${extension}`;
    }

    updateAllSuggestions() {
        // Remove existing suggestions if they exist
        if (this.suggestionsContainer && this.suggestionsContainer.parentNode) {
            this.suggestionsContainer.parentNode.removeChild(this.suggestionsContainer);
        }

        // Create main container for all suggestions
        this.suggestionsContainer = document.createElement('div');
        this.suggestionsContainer.className = 'all-suggestions';
        this.suggestionsContainer.style.marginTop = '20px';
        this.suggestionsContainer.style.padding = '15px';
        this.suggestionsContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
        this.suggestionsContainer.style.border = '2px solid #0079d3';
        this.suggestionsContainer.style.borderRadius = '8px';
        this.suggestionsContainer.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
        this.suggestionsContainer.style.maxHeight = '300px';
        this.suggestionsContainer.style.overflowY = 'auto';
        this.suggestionsContainer.style.scrollbarWidth = 'thin';
        this.suggestionsContainer.style.scrollbarColor = 'rgba(0,0,0,0.2) rgba(0,0,0,0.1)';
        this.suggestionsContainer.style.position = 'relative';

        // Only show content if we have suggestions
        if (this.suggestedSubreddits.size === 0 && this.suggestedUsernames.size === 0) {
            // Show a placeholder if no suggestions
            const placeholder = document.createElement('div');
            placeholder.style.textAlign = 'center';
            placeholder.style.padding = '20px';
            placeholder.style.color = '#666';
            placeholder.textContent = 'No recent suggestions yet. Download something to see suggestions here!';
            this.suggestionsContainer.appendChild(placeholder);
        } else {
            // Add title with count and buttons
            const titleContainer = document.createElement('div');
            titleContainer.style.display = 'flex';
            titleContainer.style.justifyContent = 'space-between';
            titleContainer.style.alignItems = 'center';
            titleContainer.style.marginBottom = '15px';
            titleContainer.style.paddingBottom = '10px';
            titleContainer.style.borderBottom = '1px solid rgba(0,0,0,0.1)';
            titleContainer.style.position = 'sticky';
            titleContainer.style.top = '0';
            titleContainer.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
            titleContainer.style.backdropFilter = 'blur(5px)';
            titleContainer.style.zIndex = '1';
            titleContainer.style.padding = '5px 0';

            const titleLeft = document.createElement('div');
            titleLeft.style.display = 'flex';
            titleLeft.style.alignItems = 'center';
            titleLeft.style.gap = '10px';

            const title = document.createElement('h3');
            title.textContent = 'Recent Searches';
            title.style.margin = '0';
            title.style.fontSize = '16px';
            title.style.color = '#333';
            titleLeft.appendChild(title);

            const countBadge = document.createElement('span');
            countBadge.textContent = `${this.suggestedSubreddits.size + this.suggestedUsernames.size} items`;
            countBadge.style.backgroundColor = 'rgba(0,0,0,0.1)';
            countBadge.style.padding = '2px 8px';
            countBadge.style.borderRadius = '12px';
            countBadge.style.fontSize = '12px';
            countBadge.style.color = '#666';
            titleLeft.appendChild(countBadge);

            titleContainer.appendChild(titleLeft);

            // Add button container
            const buttonContainer = document.createElement('div');
            buttonContainer.style.display = 'flex';
            buttonContainer.style.gap = '8px';

            // Add auto-discover button
            const autoDiscoverButton = document.createElement('button');
            autoDiscoverButton.innerHTML = this.autoDiscoverMode ? '⏸️ Stop Discovery' : '🔍 Auto-Discover';
            autoDiscoverButton.style.padding = '4px 10px';
            autoDiscoverButton.style.borderRadius = '12px';
            autoDiscoverButton.style.backgroundColor = this.autoDiscoverMode 
                ? 'rgba(255, 193, 7, 0.1)' 
                : 'rgba(0, 123, 255, 0.1)';
            autoDiscoverButton.style.border = this.autoDiscoverMode
                ? '1px solid rgba(255, 193, 7, 0.2)'
                : '1px solid rgba(0, 123, 255, 0.2)';
            autoDiscoverButton.style.color = this.autoDiscoverMode ? '#ffc107' : '#007bff';
            autoDiscoverButton.style.fontSize = '12px';
            autoDiscoverButton.style.cursor = 'pointer';
            autoDiscoverButton.style.transition = 'all 0.2s ease';
            autoDiscoverButton.onclick = () => {
                this.toggleAutoDiscover();
                autoDiscoverButton.innerHTML = this.autoDiscoverMode ? '⏸️ Stop Discovery' : '🔍 Auto-Discover';
                autoDiscoverButton.style.backgroundColor = this.autoDiscoverMode
                    ? 'rgba(255, 193, 7, 0.1)'
                    : 'rgba(0, 123, 255, 0.1)';
                autoDiscoverButton.style.border = this.autoDiscoverMode
                    ? '1px solid rgba(255, 193, 7, 0.2)'
                    : '1px solid rgba(0, 123, 255, 0.2)';
                autoDiscoverButton.style.color = this.autoDiscoverMode ? '#ffc107' : '#007bff';
            };
            buttonContainer.appendChild(autoDiscoverButton);

            // Add regenerate button
            const regenerateButton = document.createElement('button');
            regenerateButton.innerHTML = '🔄 Regenerate';
            regenerateButton.style.padding = '4px 10px';
            regenerateButton.style.borderRadius = '12px';
            regenerateButton.style.backgroundColor = 'rgba(0, 123, 255, 0.1)';
            regenerateButton.style.border = '1px solid rgba(0, 123, 255, 0.2)';
            regenerateButton.style.color = '#007bff';
            regenerateButton.style.fontSize = '12px';
            regenerateButton.style.cursor = 'pointer';
            regenerateButton.style.transition = 'all 0.2s ease';
            regenerateButton.onclick = () => {
                this.regenerateSuggestions();
            };
            buttonContainer.appendChild(regenerateButton);

            // Add clear button
            const clearButton = document.createElement('button');
            clearButton.innerHTML = '🗑️ Clear All';
            clearButton.style.padding = '4px 10px';
            clearButton.style.borderRadius = '12px';
            clearButton.style.backgroundColor = 'rgba(255, 0, 0, 0.1)';
            clearButton.style.border = '1px solid rgba(255, 0, 0, 0.2)';
            clearButton.style.color = '#ff4444';
            clearButton.style.fontSize = '12px';
            clearButton.style.cursor = 'pointer';
            clearButton.style.transition = 'all 0.2s ease';
            clearButton.onclick = () => {
                if (confirm('Are you sure you want to clear all suggestions?')) {
                    this.suggestedSubreddits.clear();
                    this.suggestedUsernames.clear();
                    this.saveSuggestions();
                    this.updateAllSuggestions();
                }
            };
            buttonContainer.appendChild(clearButton);

            titleContainer.appendChild(buttonContainer);
            this.suggestionsContainer.appendChild(titleContainer);

            // Create subreddits section
            if (this.suggestedSubreddits.size > 0) {
                const subredditsSection = document.createElement('div');
                subredditsSection.style.marginBottom = '15px';

                const subredditHeader = document.createElement('div');
                subredditHeader.style.display = 'flex';
                subredditHeader.style.justifyContent = 'space-between';
                subredditHeader.style.alignItems = 'center';
                subredditHeader.style.marginBottom = '8px';
                subredditHeader.style.position = 'sticky';
                subredditHeader.style.top = '45px';
                subredditHeader.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
                subredditHeader.style.backdropFilter = 'blur(5px)';
                subredditHeader.style.zIndex = '1';
                subredditHeader.style.padding = '5px 0';

                const subredditLabel = document.createElement('div');
                subredditLabel.textContent = 'Subreddits';
                subredditLabel.style.fontWeight = 'bold';
                subredditLabel.style.color = '#666';
                subredditHeader.appendChild(subredditLabel);

                const subredditCount = document.createElement('span');
                subredditCount.textContent = `${this.suggestedSubreddits.size} subreddits`;
                subredditCount.style.fontSize = '12px';
                subredditCount.style.color = '#999';
                subredditHeader.appendChild(subredditCount);

                subredditsSection.appendChild(subredditHeader);

                const subredditButtons = document.createElement('div');
                subredditButtons.style.display = 'grid';
                subredditButtons.style.gridTemplateColumns = 'repeat(auto-fill, minmax(120px, 1fr))';
                subredditButtons.style.gap = '8px';
                subredditButtons.style.maxHeight = '150px';
                subredditButtons.style.overflowY = 'auto';
                subredditButtons.style.paddingRight = '5px';
                subredditButtons.style.scrollbarWidth = 'thin';
                subredditButtons.style.scrollbarColor = 'rgba(0,0,0,0.2) rgba(0,0,0,0.1)';
                subredditButtons.style.webkitOverflowScrolling = 'touch';
                subredditButtons.style.overscrollBehavior = 'contain';

                // Convert Set to Array and sort alphabetically
                const sortedSubreddits = [...this.suggestedSubreddits].sort();
                
                sortedSubreddits.forEach(subreddit => {
                    const buttonContainer = document.createElement('div');
                    buttonContainer.style.position = 'relative';
                    buttonContainer.style.display = 'flex';
                    buttonContainer.style.alignItems = 'center';

                    const button = document.createElement('button');
                    button.textContent = `r/${subreddit}`;
                    button.style.padding = '6px 10px';
                    button.style.borderRadius = '6px';
                    button.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
                    button.style.border = '1px solid rgba(0, 0, 0, 0.2)';
                    button.style.cursor = 'pointer';
                    button.style.fontSize = '12px';
                    button.style.transition = 'all 0.2s ease';
                    button.style.textAlign = 'left';
                    button.style.overflow = 'hidden';
                    button.style.textOverflow = 'ellipsis';
                    button.style.whiteSpace = 'nowrap';
                    button.style.position = 'relative';
                    button.style.paddingRight = '25px';
                    button.style.minHeight = '32px';
                    button.style.webkitTapHighlightColor = 'transparent';

                    // Add a small arrow icon
                    const arrow = document.createElement('span');
                    arrow.innerHTML = '→';
                    arrow.style.position = 'absolute';
                    arrow.style.right = '8px';
                    arrow.style.top = '50%';
                    arrow.style.transform = 'translateY(-50%)';
                    arrow.style.opacity = '0.5';
                    arrow.style.fontSize = '14px';
                    button.appendChild(arrow);

                    // Add remove button
                    const removeButton = document.createElement('button');
                    removeButton.innerHTML = '×';
                    removeButton.style.position = 'absolute';
                    removeButton.style.right = '-20px';
                    removeButton.style.top = '50%';
                    removeButton.style.transform = 'translateY(-50%)';
                    removeButton.style.backgroundColor = 'rgba(255, 0, 0, 0.1)';
                    removeButton.style.border = 'none';
                    removeButton.style.borderRadius = '50%';
                    removeButton.style.width = '20px';
                    removeButton.style.height = '20px';
                    removeButton.style.display = 'flex';
                    removeButton.style.alignItems = 'center';
                    removeButton.style.justifyContent = 'center';
                    removeButton.style.cursor = 'pointer';
                    removeButton.style.fontSize = '14px';
                    removeButton.style.color = '#ff4444';
                    removeButton.style.opacity = '0.5';
                    removeButton.style.transition = 'all 0.2s ease';
                    removeButton.onclick = (e) => {
                        e.stopPropagation();
                        this.suggestedSubreddits.delete(subreddit);
                        this.saveSuggestions();
                        this.updateAllSuggestions();
                    };

                    button.onmouseover = () => {
                        button.style.backgroundColor = 'rgba(0, 0, 0, 0.2)';
                        button.style.transform = 'translateX(3px)';
                        arrow.style.opacity = '1';
                        removeButton.style.opacity = '1';
                    };
                    button.onmouseout = () => {
                        button.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
                        button.style.transform = 'translateX(0)';
                        arrow.style.opacity = '0.5';
                        removeButton.style.opacity = '0.5';
                    };
                    button.onclick = () => {
                        document.querySelector('input[name="searchType"][value="subreddit"]').checked = true;
                        this.handleSearchTypeChange();
                        this.subredditInput.value = subreddit;
                        this.subredditInput.focus();
                    };

                    buttonContainer.appendChild(button);
                    buttonContainer.appendChild(removeButton);
                    subredditButtons.appendChild(buttonContainer);
                });

                subredditsSection.appendChild(subredditButtons);
                this.suggestionsContainer.appendChild(subredditsSection);
            }

            // Create usernames section
            if (this.suggestedUsernames.size > 0) {
                const usernamesSection = document.createElement('div');

                const usernameHeader = document.createElement('div');
                usernameHeader.style.display = 'flex';
                usernameHeader.style.justifyContent = 'space-between';
                usernameHeader.style.alignItems = 'center';
                usernameHeader.style.marginBottom = '8px';
                usernameHeader.style.position = 'sticky';
                usernameHeader.style.top = '45px';
                usernameHeader.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
                usernameHeader.style.backdropFilter = 'blur(5px)';
                usernameHeader.style.zIndex = '1';
                usernameHeader.style.padding = '5px 0';

                const usernameLabel = document.createElement('div');
                usernameLabel.textContent = 'Usernames';
                usernameLabel.style.fontWeight = 'bold';
                usernameLabel.style.color = '#666';
                usernameHeader.appendChild(usernameLabel);

                const usernameCount = document.createElement('span');
                usernameCount.textContent = `${this.suggestedUsernames.size} users`;
                usernameCount.style.fontSize = '12px';
                usernameCount.style.color = '#999';
                usernameHeader.appendChild(usernameCount);

                usernamesSection.appendChild(usernameHeader);

                const usernameButtons = document.createElement('div');
                usernameButtons.style.display = 'grid';
                usernameButtons.style.gridTemplateColumns = 'repeat(auto-fill, minmax(120px, 1fr))';
                usernameButtons.style.gap = '8px';
                usernameButtons.style.maxHeight = '150px';
                usernameButtons.style.overflowY = 'auto';
                usernameButtons.style.paddingRight = '5px';
                usernameButtons.style.scrollbarWidth = 'thin';
                usernameButtons.style.scrollbarColor = 'rgba(0,0,0,0.2) rgba(0,0,0,0.1)';
                usernameButtons.style.webkitOverflowScrolling = 'touch';
                usernameButtons.style.overscrollBehavior = 'contain';

                // Convert Set to Array and sort alphabetically
                const sortedUsernames = [...this.suggestedUsernames].sort();
                
                sortedUsernames.forEach(username => {
                    const buttonContainer = document.createElement('div');
                    buttonContainer.style.position = 'relative';
                    buttonContainer.style.display = 'flex';
                    buttonContainer.style.alignItems = 'center';

                    const button = document.createElement('button');
                    button.textContent = `u/${username}`;
                    button.style.padding = '6px 10px';
                    button.style.borderRadius = '6px';
                    button.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
                    button.style.border = '1px solid rgba(0, 0, 0, 0.2)';
                    button.style.cursor = 'pointer';
                    button.style.fontSize = '12px';
                    button.style.transition = 'all 0.2s ease';
                    button.style.textAlign = 'left';
                    button.style.overflow = 'hidden';
                    button.style.textOverflow = 'ellipsis';
                    button.style.whiteSpace = 'nowrap';
                    button.style.position = 'relative';
                    button.style.paddingRight = '25px';
                    button.style.minHeight = '32px';
                    button.style.webkitTapHighlightColor = 'transparent';

                    // Add a small arrow icon
                    const arrow = document.createElement('span');
                    arrow.innerHTML = '→';
                    arrow.style.position = 'absolute';
                    arrow.style.right = '8px';
                    arrow.style.top = '50%';
                    arrow.style.transform = 'translateY(-50%)';
                    arrow.style.opacity = '0.5';
                    arrow.style.fontSize = '14px';
                    button.appendChild(arrow);

                    // Add remove button
                    const removeButton = document.createElement('button');
                    removeButton.innerHTML = '×';
                    removeButton.style.position = 'absolute';
                    removeButton.style.right = '-20px';
                    removeButton.style.top = '50%';
                    removeButton.style.transform = 'translateY(-50%)';
                    removeButton.style.backgroundColor = 'rgba(255, 0, 0, 0.1)';
                    removeButton.style.border = 'none';
                    removeButton.style.borderRadius = '50%';
                    removeButton.style.width = '20px';
                    removeButton.style.height = '20px';
                    removeButton.style.display = 'flex';
                    removeButton.style.alignItems = 'center';
                    removeButton.style.justifyContent = 'center';
                    removeButton.style.cursor = 'pointer';
                    removeButton.style.fontSize = '14px';
                    removeButton.style.color = '#ff4444';
                    removeButton.style.opacity = '0.5';
                    removeButton.style.transition = 'all 0.2s ease';
                    removeButton.onclick = (e) => {
                        e.stopPropagation();
                        this.suggestedUsernames.delete(username);
                        this.saveSuggestions();
                        this.updateAllSuggestions();
                    };

                    button.onmouseover = () => {
                        button.style.backgroundColor = 'rgba(0, 0, 0, 0.2)';
                        button.style.transform = 'translateX(3px)';
                        arrow.style.opacity = '1';
                        removeButton.style.opacity = '1';
                    };
                    button.onmouseout = () => {
                        button.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
                        button.style.transform = 'translateX(0)';
                        arrow.style.opacity = '0.5';
                        removeButton.style.opacity = '0.5';
                    };
                    button.onclick = () => {
                        document.querySelector('input[name="searchType"][value="user"]').checked = true;
                        this.handleSearchTypeChange();
                        this.usernameInput.value = username;
                        this.usernameInput.focus();
                    };

                    buttonContainer.appendChild(button);
                    buttonContainer.appendChild(removeButton);
                    usernameButtons.appendChild(buttonContainer);
                });

                usernamesSection.appendChild(usernameButtons);
                this.suggestionsContainer.appendChild(usernamesSection);
            }
        }

        // Insert suggestions section after the download list
        const container = document.querySelector('.container');
        const downloadList = container.querySelector('#downloadList');
        if (downloadList) {
            container.insertBefore(this.suggestionsContainer, downloadList.nextSibling);
        } else {
            container.appendChild(this.suggestionsContainer);
        }
    }

    regenerateSuggestions() {
        // Get all downloaded items
        const downloadItems = Array.from(this.downloadList.children);
        let found = false;
        
        // Extract new suggestions from filenames
        downloadItems.forEach(item => {
            const filenameElem = item.querySelector('.filename');
            if (!filenameElem) return;
            const filename = filenameElem.textContent;
            const match = filename.match(/^([^_]+)_/);
            if (match && match[1]) {
                const value = match[1];
                // Add to both sets since we want to show all suggestions
                this.suggestedUsernames.add(value);
                this.suggestedSubreddits.add(value);
                found = true;
            }
        });

        // Save and update UI
        this.saveSuggestions();
        this.updateAllSuggestions();
    }

    loadSavedSuggestions() {
        try {
            const savedSubreddits = localStorage.getItem('suggestedSubreddits');
            const savedUsernames = localStorage.getItem('suggestedUsernames');
            
            if (savedSubreddits) {
                this.suggestedSubreddits = new Set(JSON.parse(savedSubreddits));
            }
            if (savedUsernames) {
                this.suggestedUsernames = new Set(JSON.parse(savedUsernames));
            }
        } catch (error) {
            console.error('[SUGGESTIONS] Error loading saved suggestions:', error);
            // Clear invalid data
            this.suggestedSubreddits = new Set();
            this.suggestedUsernames = new Set();
        }
    }

    saveSuggestions() {
        try {
            localStorage.setItem('suggestedSubreddits', JSON.stringify([...this.suggestedSubreddits]));
            localStorage.setItem('suggestedUsernames', JSON.stringify([...this.suggestedUsernames]));
        } catch (error) {
            console.error('[SUGGESTIONS] Error saving suggestions:', error);
        }
    }

    toggleAutoDiscover() {
        this.autoDiscoverMode = !this.autoDiscoverMode;
        
        if (this.autoDiscoverMode) {
            this.startAutoDiscover();
        } else {
            this.stopAutoDiscover();
        }
    }

    startAutoDiscover() {
        // Combine all suggestions
        this.allSuggestions = [
            ...Array.from(this.suggestedSubreddits).map(name => ({ type: 'subreddit', name })),
            ...Array.from(this.suggestedUsernames).map(name => ({ type: 'user', name }))
        ];
        // No need to shuffle or use an index; will pick randomly each time
        this.autoDiscoverInterval = setInterval(() => {
            this.processNextDiscovery();
        }, 5000); // Try every 5 seconds
    }

    stopAutoDiscover() {
        if (this.autoDiscoverInterval) {
            clearInterval(this.autoDiscoverInterval);
            this.autoDiscoverInterval = null;
        }
        this.status.textContent = 'Discovery mode stopped';
    }

    async processNextDiscovery() {
        if (!this.allSuggestions.length) return;
        // Pick a random suggestion each time
        const randomIndex = Math.floor(Math.random() * this.allSuggestions.length);
        const suggestion = this.allSuggestions[randomIndex];

        // Update status
        this.status.textContent = `Discovering: ${suggestion.type === 'subreddit' ? 'r/' : 'u/'}${suggestion.name}`;

        try {
            // Set the appropriate search type and value
            document.querySelector(`input[name="searchType"][value="${suggestion.type}"]`).checked = true;
            this.handleSearchTypeChange();
            if (suggestion.type === 'subreddit') {
                this.subredditInput.value = suggestion.name;
            } else {
                this.usernameInput.value = suggestion.name;
            }
            // Try to fetch posts
            const posts = await this.fetchRedditPosts(suggestion.type, suggestion.name, 10);
            if (posts && posts.length > 0) {
                this.videoUrls = [];
                for (const post of posts) {
                    if (!post || !post.data) continue;
                    const postData = post.data;
                    const urls = this.extractMediaUrls(postData);
                    if (urls && urls.length > 0) {
                        urls.forEach(mediaItem => {
                            if (!mediaItem || !mediaItem.url) return;
                            this.videoUrls.push({
                                url: mediaItem.url,
                                filename: this.generateFilename(postData, mediaItem.url),
                                type: mediaItem.type || 'unknown',
                                postUrl: postData.url || mediaItem.originalUrl || mediaItem.url
                            });
                        });
                    }
                }
                if (this.videoUrls.length > 0) {
                    this.stopAutoDiscover();
                    this.openSlideshow();
                    return;
                }
            }
        } catch (error) {
            console.error(`[DISCOVERY] Failed to process ${suggestion.type} ${suggestion.name}:`, error);
            if (suggestion.type === 'subreddit') {
                this.suggestedSubreddits.delete(suggestion.name);
            } else {
                this.suggestedUsernames.delete(suggestion.name);
            }
            this.saveSuggestions();
            this.updateAllSuggestions();
        }
    }

    shuffleArray(array) {
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    }

    handleFullscreenChange() {
        const modal = document.getElementById('slideshowModal');
        const videoContainer = document.getElementById('videoContainer');
        const isFullscreen = document.fullscreenElement || 
                           document.webkitFullscreenElement || 
                           document.msFullscreenElement;

        if (isFullscreen) {
            modal.style.padding = '0';
            modal.style.backgroundColor = '#000';
            videoContainer.style.height = '100vh';
            videoContainer.style.maxHeight = 'none';
        } else {
            // Restore original styles
            modal.style.padding = '20px';
            modal.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
            videoContainer.style.height = '80vh';
            videoContainer.style.maxHeight = '90vh';
            // --- Fix for freezing: force reflow and restore interactivity ---
            setTimeout(() => {
                // Remove any lingering :focus or :active states
                document.activeElement && document.activeElement.blur && document.activeElement.blur();
                // Force reflow
                void modal.offsetHeight;
                // Restore pointer events
                modal.style.pointerEvents = 'auto';
                videoContainer.style.pointerEvents = 'auto';
                // Restore opacity in case it was lost
                modal.style.opacity = '1';
                videoContainer.style.opacity = '1';
                // Ensure modal is still visible and interactive
                modal.style.display = 'block';
            }, 50);
        }
    }

    // === ADVANCED FEATURES IMPLEMENTATION ===

    setupAdvancedFeatures() {
        this.setupModalSystem();
        this.setupContextMenu();
        this.setupFavoritesSystem();
        this.setupHistorySystem();
        this.setupContentFiltering();
    }

    setupModalSystem() {
        // Generic modal close functionality
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-close')) {
                const modal = e.target.closest('.modal');
                if (modal) {
                    this.closeModal(modal);
                }
            }
        });

        // Close modals on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const openModal = document.querySelector('.modal.show');
                if (openModal) {
                    this.closeModal(openModal);
                }
            }
        });
    }

    setupContextMenu() {
        const contextMenu = document.getElementById('contextMenu');
        if (!contextMenu) return;

        // Show context menu on right click
        document.addEventListener('contextmenu', (e) => {
            const downloadItem = e.target.closest('.download-item');
            if (downloadItem) {
                e.preventDefault();
                this.showContextMenu(e.clientX, e.clientY, downloadItem);
            }
        });

        // Hide context menu on click outside
        document.addEventListener('click', () => {
            this.hideContextMenu();
        });

        // Handle context menu actions
        contextMenu.addEventListener('click', (e) => {
            const action = e.target.dataset.action;
            if (action && this.contextMenuTarget) {
                this.handleContextAction(action, this.contextMenuTarget);
                this.hideContextMenu();
            }
        });
    }

    setupFavoritesSystem() {
        const favoritesBtn = document.getElementById('favoritesBtn');
        if (favoritesBtn) {
            favoritesBtn.addEventListener('click', () => {
                this.showFavorites();
            });
        }
    }

    setupHistorySystem() {
        const historyBtn = document.getElementById('historyBtn');
        if (historyBtn) {
            historyBtn.addEventListener('click', () => {
                this.showHistory();
            });
        }

        // Add debug button
        const debugBtn = document.getElementById('debugBtn');
        if (debugBtn) {
            debugBtn.addEventListener('click', () => {
                this.debugInfo();
            });
        }

        // Add test video system button
        const testVideoBtn = document.getElementById('testVideoBtn');
        if (testVideoBtn) {
            testVideoBtn.addEventListener('click', () => {
                this.testVideoSystem();
            });
        }

        // Add test Redgifs processing button
        const testRedgifsBtn = document.getElementById('testRedgifsBtn');
        if (testRedgifsBtn) {
            testRedgifsBtn.addEventListener('click', () => {
                this.testRedgifsProcessing();
            });
        }

        // Add test URL accessibility button
        const testAccessBtn = document.getElementById('testAccessBtn');
        if (testAccessBtn) {
            testAccessBtn.addEventListener('click', () => {
                this.testRedgifsAccessibility();
            });
        }

        // Add test Reddit video variants button
        const testRedditBtn = document.getElementById('testRedditBtn');
        if (testRedditBtn) {
            testRedditBtn.addEventListener('click', () => {
                this.testRedditVideoVariants();
            });
        }

        // Add content type filter buttons
        this.setupContentTypeFilters();

        // Add CDN stats button
        const cdnStatsBtn = document.getElementById('cdnStatsBtn');
        if (cdnStatsBtn) {
            cdnStatsBtn.addEventListener('click', () => {
                this.displayCDNStats();
            });
        }

        // Ensure filter buttons are set up (call again to be safe)
        setTimeout(() => {
            this.setupContentTypeFilters();
        }, 1000);
    }

    setupContentFiltering() {
        const viewModeToggle = document.getElementById('viewModeToggle');
        if (viewModeToggle) {
            viewModeToggle.addEventListener('click', () => {
                this.toggleViewMode();
            });
        }
    }

    showContextMenu(x, y, target) {
        const contextMenu = document.getElementById('contextMenu');
        if (!contextMenu) return;

        this.contextMenuTarget = target;
        contextMenu.style.left = `${x}px`;
        contextMenu.style.top = `${y}px`;
        contextMenu.classList.add('show');

        // Adjust position if menu goes off screen
        const rect = contextMenu.getBoundingClientRect();
        if (rect.right > window.innerWidth) {
            contextMenu.style.left = `${x - rect.width}px`;
        }
        if (rect.bottom > window.innerHeight) {
            contextMenu.style.top = `${y - rect.height}px`;
        }
    }

    hideContextMenu() {
        const contextMenu = document.getElementById('contextMenu');
        if (contextMenu) {
            contextMenu.classList.remove('show');
            this.contextMenuTarget = null;
        }
    }

    handleContextAction(action, target) {
        const filename = target.querySelector('.filename')?.textContent;
        const url = target.querySelector('.filename')?.href;

        switch (action) {
            case 'favorite':
                this.toggleFavoriteItem(target);
                break;
            case 'tag':
                this.showTagDialog(target);
                break;
            case 'download':
                if (url) {
                    this.manualDownload(filename, url);
                }
                break;
            case 'share':
                this.shareItem(url, filename);
                break;
            case 'delete':
                this.removeDownloadItem(target);
                break;
        }
    }

    toggleFavoriteItem(item) {
        const isFavorite = item.classList.contains('favorite');
        if (isFavorite) {
            item.classList.remove('favorite');
            this.notificationManager.show('Removed from favorites', 'info');
        } else {
            item.classList.add('favorite');
            this.notificationManager.show('Added to favorites', 'success');
        }
        this.saveFavorites();
    }

    showTagDialog(item) {
        const tag = prompt('Enter a tag for this item:');
        if (tag) {
            this.addTagToItem(item, tag);
            this.notificationManager.show(`Tagged as "${tag}"`, 'success');
        }
    }

    addTagToItem(item, tag) {
        let tagsContainer = item.querySelector('.tags');
        if (!tagsContainer) {
            tagsContainer = document.createElement('div');
            tagsContainer.className = 'tags';
            item.appendChild(tagsContainer);
        }

        const tagElement = document.createElement('span');
        tagElement.className = 'tag';
        tagElement.textContent = tag;
        tagElement.addEventListener('click', () => {
            this.filterByTag(tag);
        });

        tagsContainer.appendChild(tagElement);
        this.saveTags();
    }

    shareItem(url, filename) {
        if (navigator.share) {
            navigator.share({
                title: 'Reddit Media',
                text: filename,
                url: url
            });
        } else {
            navigator.clipboard.writeText(url).then(() => {
                this.notificationManager.show('URL copied to clipboard!', 'success');
            });
        }
    }

    removeDownloadItem(item) {
        if (confirm('Are you sure you want to remove this item?')) {
            item.remove();
            this.notificationManager.show('Item removed', 'info');
        }
    }

    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';
            setTimeout(() => modal.classList.add('show'), 10);
        }
    }

    closeModal(modal) {
        modal.classList.remove('show');
        setTimeout(() => modal.style.display = 'none', 300);
    }

    showFavorites() {
        const favorites = this.getFavoriteItems();
        const content = document.getElementById('favoritesContent');

        if (content) {
            content.innerHTML = '';
            if (favorites.length === 0) {
                content.innerHTML = '<p>No favorites yet. Right-click on any download item to add it to favorites.</p>';
            } else {
                favorites.forEach(item => {
                    const favoriteElement = this.createFavoriteElement(item);
                    content.appendChild(favoriteElement);
                });
            }
        }

        this.showModal('favoritesModal');
    }

    showHistory() {
        const history = this.slideshowManager.history;
        const content = document.getElementById('historyContent');

        if (content) {
            content.innerHTML = '';
            if (history.length === 0) {
                content.innerHTML = '<p>No slideshow history yet.</p>';
            } else {
                history.slice(-20).reverse().forEach(entry => {
                    const historyElement = this.createHistoryElement(entry);
                    content.appendChild(historyElement);
                });
            }
        }

        this.showModal('historyModal');
    }

    createFavoriteElement(item) {
        const element = document.createElement('div');
        element.className = 'favorite-item glass-card';
        element.innerHTML = `
            <img src="${item.url}" alt="${item.filename}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px;">
            <div class="favorite-info" style="flex: 1; padding: 0 16px;">
                <h4 style="margin: 0 0 8px 0; color: var(--text-color);">${item.filename}</h4>
                <p style="margin: 0 0 8px 0; color: var(--text-secondary); font-size: 12px;">Added: ${new Date(item.timestamp).toLocaleDateString()}</p>
                <button class="glass-button" onclick="window.redditDownloader.slideshowManager.open([{url: '${item.url}', filename: '${item.filename}', type: '${item.type}'}])">View</button>
            </div>
        `;
        element.style.display = 'flex';
        element.style.alignItems = 'center';
        element.style.marginBottom = '12px';
        element.style.padding = '12px';
        return element;
    }

    createHistoryElement(entry) {
        const element = document.createElement('div');
        element.className = 'history-item glass-card';
        element.innerHTML = `
            <div class="history-info" style="padding: 12px;">
                <h4 style="margin: 0 0 8px 0; color: var(--text-color);">${entry.mediaItem?.filename || 'Unknown'}</h4>
                <p style="margin: 0 0 8px 0; color: var(--text-secondary); font-size: 12px;">Viewed: ${new Date(entry.timestamp).toLocaleString()}</p>
                <button class="glass-button" onclick="window.redditDownloader.slideshowManager.open([entry.mediaItem], 0)">View Again</button>
            </div>
        `;
        element.style.marginBottom = '12px';
        return element;
    }

    getFavoriteItems() {
        const favoriteElements = document.querySelectorAll('.download-item.favorite');
        return Array.from(favoriteElements).map(element => {
            const filename = element.querySelector('.filename')?.textContent || '';
            const url = element.querySelector('.filename')?.href || '';
            return {
                filename,
                url,
                type: url.match(/\.(mp4|webm|gifv)$/i) ? 'video' : 'image',
                timestamp: Date.now()
            };
        });
    }

    toggleViewMode() {
        const downloadList = document.getElementById('downloadList');
        if (downloadList) {
            downloadList.classList.toggle('grid-view');
            const toggle = document.getElementById('viewModeToggle');
            if (toggle) {
                toggle.textContent = downloadList.classList.contains('grid-view') ? '📋' : '🔲';
            }
        }
    }

    updateContentDisplay(filteredItems) {
        // Update the download list based on filtered items
        const downloadList = document.getElementById('downloadList');
        if (!downloadList) return;

        // This method would be called by the ContentOrganizer
        // to update the display based on current filters
        console.log('Updating content display with', filteredItems.length, 'items');
    }

    saveFavorites() {
        const favorites = this.getFavoriteItems();
        localStorage.setItem('favoriteItems', JSON.stringify(favorites));
    }

    saveTags() {
        const taggedItems = [];
        document.querySelectorAll('.download-item .tags').forEach(tagsContainer => {
            const item = tagsContainer.closest('.download-item');
            const filename = item.querySelector('.filename')?.textContent;
            const tags = Array.from(tagsContainer.querySelectorAll('.tag')).map(tag => tag.textContent);
            if (filename && tags.length > 0) {
                taggedItems.push({ filename, tags });
            }
        });
        localStorage.setItem('taggedItems', JSON.stringify(taggedItems));
    }

    filterByTag(tag) {
        // Filter content by specific tag
        this.contentOrganizer.searchQuery = tag;
        this.contentOrganizer.applyFilters();
        this.notificationManager.show(`Filtering by tag: ${tag}`, 'info');
    }



    // Override the existing generateFilename method to use preferences
    generateFilename(post, url) {
        if (this.preferencesManager) {
            return this.preferencesManager.generateFilename(post, url);
        }

        // Fallback to original method
        const title = post.title?.replace(/[^\w\s-]/g, '').substring(0, 50) || 'untitled';
        const username = post.author || 'unknown';
        const timestamp = Date.now();
        const extension = url.split('.').pop()?.split('?')[0] || 'jpg';

        return `${username}_${title}_${timestamp}.${extension}`;
    }

    // Debug method to help troubleshoot issues
    debugInfo() {
        console.log('=== REDDIT MEDIA DOWNLOADER DEBUG INFO ===');
        console.log('Video URLs:', this.videoUrls);
        console.log('Downloaded URLs:', this.downloadedUrls);
        console.log('Media Count:', this.mediaCount);
        console.log('Total Processed:', this.totalProcessed);
        console.log('Current Search Type:', this.currentSearchType);
        console.log('Theme Manager:', this.themeManager);
        console.log('Content Organizer:', this.contentOrganizer);
        console.log('Slideshow Manager:', this.slideshowManager);
        console.log('Preferences Manager:', this.preferencesManager);
        console.log('Notification Manager:', this.notificationManager);
        console.log('Media Cache:', this.mediaCache);
        console.log('=== END DEBUG INFO ===');

        // Also show in notification
        this.notificationManager.show(
            `Debug: ${this.videoUrls.length} media items, ${this.downloadedUrls.size} downloaded`,
            'info',
            5000
        );
    }

    // Test enhanced video system
    testVideoSystem() {
        console.log('=== TESTING ENHANCED VIDEO SYSTEM ===');

        const testUrls = [
            'https://v.redd.it/5wt95v5gh1x41',
            'https://v.redd.it/test123',
            'https://preview.redd.it/test.gif',
            'https://i.imgur.com/test.gifv',
            'https://gfycat.com/testgif',
            'https://redgifs.com/watch/SilkyDimwittedWoollybearcaterpillar',
            'https://www.redgifs.com/watch/unconsciousoverduehammerheadshark',
            'https://streamable.com/test123',
            'https://www.youtube.com/watch?v=test123',
            'https://vimeo.com/123456789'
        ];

        testUrls.forEach((url, index) => {
            console.log(`\n--- Testing URL ${index + 1}: ${url} ---`);
            const variants = this.getVideoUrlVariants(url);
            console.log('Generated variants:', variants);
            console.log('Needs special handling:', this.needsSpecialHandling(url));
            console.log('Should use CORS:', this.shouldUseCORS(url));
            console.log('Can try iframe:', this.canTryIframe(url));
            console.log('Can try CORS proxy:', this.canTryCORSProxy(url));
        });

        console.log('=== END VIDEO SYSTEM TEST ===');

        this.notificationManager.show(
            'Video system test completed - check console for details',
            'info',
            3000
        );
    }

    // Setup content type filter buttons
    setupContentTypeFilters() {
        console.log('[FILTER] Setting up content type filters');
        const filterButtons = document.querySelectorAll('.filter-btn');

        console.log(`[FILTER] Found ${filterButtons.length} filter buttons`);

        if (filterButtons.length === 0) {
            console.error('[FILTER] No filter buttons found! Check HTML structure.');
            return;
        }

        filterButtons.forEach((button, index) => {
            const filterType = button.getAttribute('data-type');
            console.log(`[FILTER] Setting up button ${index}: ${filterType}`);

            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                console.log(`[FILTER] Button clicked: ${filterType}`);

                this.applyContentTypeFilter(filterType);

                // Update button states
                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');

                console.log(`[FILTER] Applied content type filter: ${filterType}`);
                this.notificationManager.show(`Showing ${filterType === 'all' ? 'all content' : filterType + ' only'}`, 'info', 2000);
            });
        });

        console.log('[FILTER] Content type filters setup complete');
    }

    // Debug method to test filter system
    debugFilters() {
        console.log('=== FILTER DEBUG INFO ===');
        console.log('Current filter:', this.currentContentFilter);
        console.log('Total video URLs:', this.videoUrls ? this.videoUrls.length : 0);
        console.log('Current media items:', this.currentMediaItems ? this.currentMediaItems.length : 0);

        const filterButtons = document.querySelectorAll('.filter-btn');
        console.log('Filter buttons found:', filterButtons.length);

        filterButtons.forEach((btn, index) => {
            console.log(`Button ${index}:`, {
                text: btn.textContent,
                dataType: btn.getAttribute('data-type'),
                active: btn.classList.contains('active')
            });
        });

        if (this.videoUrls && this.videoUrls.length > 0) {
            console.log('Sample media items:');
            this.videoUrls.slice(0, 3).forEach((item, index) => {
                console.log(`Item ${index}:`, {
                    url: item.url,
                    type: item.type,
                    domain: item.domain,
                    isVideo: this.isVideoUrl(item.url)
                });
            });
        }

        console.log('=== END FILTER DEBUG ===');
    }

    // Apply content type filter - ENHANCED FOR ALL SUPPORTED DOMAINS
    applyContentTypeFilter(filterType) {
        console.log(`[FILTER] Applying filter: ${filterType}`);
        this.currentContentFilter = filterType;

        // Check if we have any media items
        if (!this.videoUrls || this.videoUrls.length === 0) {
            console.log('[FILTER] No media items to filter');
            this.notificationManager.show('No media items to filter', 'warning', 2000);
            return;
        }

        // Filter the current video URLs array
        let filteredItems = this.videoUrls;

        if (filterType === 'video') {
            filteredItems = this.videoUrls.filter(item => {
                return item.type === 'video' ||
                       this.isVideoUrl(item.url) ||
                       item.domain === 'v.redd.it' ||
                       (item.domain === 'preview.redd.it' && item.url.includes('.gif')) ||
                       (item.domain === 'i.redd.it' && item.url.includes('.gif')) ||
                       item.domain === 'redgifs.com' ||
                       item.domain === 'gfycat.com' ||
                       (item.domain === 'imgur.com' && item.url.match(/\.(gif|mp4|webm)$/i));
            });
        } else if (filterType === 'gif') {
            filteredItems = this.videoUrls.filter(item => {
                return (item.domain === 'preview.redd.it' && item.url.includes('.gif')) ||
                       (item.domain === 'i.redd.it' && item.url.includes('.gif')) ||
                       item.domain === 'redgifs.com' ||
                       item.domain === 'gfycat.com' ||
                       (item.domain === 'imgur.com' && item.url.includes('.gif'));
            });
        }

        // Update the current media items for slideshow
        this.currentMediaItems = filteredItems;

        // Update the content display
        this.updateContentDisplay(filteredItems);

        // Reset slideshow index if current index is out of bounds
        if (this.currentSlideIndex >= filteredItems.length) {
            this.currentSlideIndex = 0;
        }

        console.log(`[FILTER] Filtered ${this.videoUrls.length} media items to ${filteredItems.length} items (${filterType})`);

        // Update status
        this.updateMediaCounters(filteredItems.length);
    }

    // Update content display based on filtered items
    updateContentDisplay(filteredItems) {
        console.log(`[FILTER] Updating display with ${filteredItems.length} items`);

        // Update the download list display
        const downloadList = document.getElementById('downloadList');
        if (!downloadList) {
            console.error('[FILTER] Download list element not found');
            return;
        }

        // Clear current display
        downloadList.innerHTML = '';

        if (filteredItems.length === 0) {
            // Show empty state
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'empty-state';
            emptyDiv.innerHTML = `
                <div class="empty-message">
                    <h3>No ${this.currentContentFilter === 'all' ? '' : this.currentContentFilter + ' '}content found</h3>
                    <p>Try a different filter or search for more content.</p>
                </div>
            `;
            downloadList.appendChild(emptyDiv);
        } else {
            // Add filtered items
            filteredItems.forEach((item, index) => {
                const listItem = this.createDownloadListItem(item, index);
                if (listItem) {
                    downloadList.appendChild(listItem);
                }
            });
        }

        // Update counters
        this.updateMediaCounters(filteredItems.length);

        console.log(`[FILTER] Display updated successfully`);
    }

    // Create download list item
    createDownloadListItem(item, index) {
        if (!item || !item.url) {
            console.warn('[FILTER] Invalid item for list creation:', item);
            return null;
        }

        const listItem = document.createElement('div');
        listItem.className = 'download-item';
        listItem.setAttribute('data-index', index);

        // Determine content type and icon
        const isVideo = item.type === 'video' || this.isVideoUrl(item.url);
        const typeIcon = isVideo ? '🎥' : '🖼️';

        // Generate filename
        const fileName = item.filename || item.title || `media_${index + 1}`;
        const sourceDomain = this.getSourceDomain(item.url);

        // Escape quotes for onclick handlers
        const escapedUrl = item.url.replace(/'/g, "\\'");
        const escapedFileName = fileName.replace(/'/g, "\\'");

        listItem.innerHTML = `
            <div class="item-info">
                <span class="item-type" title="${isVideo ? 'Video/GIF' : 'Image'}">${typeIcon}</span>
                <span class="item-name" title="${fileName}">${fileName}</span>
                <span class="item-source" title="${sourceDomain}">${sourceDomain}</span>
            </div>
            <div class="item-actions">
                <button class="view-btn" onclick="redditDownloader.openSlideshow(redditDownloader.currentMediaItems, ${index})" title="View in slideshow">View</button>
                <button class="download-btn" onclick="redditDownloader.downloadSingle('${escapedUrl}', '${escapedFileName}')" title="Download this item">Download</button>
            </div>
        `;

        return listItem;
    }

    // Helper method to check if URL is video - ENHANCED FOR MULTIPLE DOMAINS
    isVideoUrl(url) {
        return url.includes('v.redd.it') ||
               (url.includes('preview.redd.it') && url.includes('.gif')) ||
               (url.includes('i.redd.it') && url.includes('.gif')) ||
               url.includes('redgifs.com') ||
               url.includes('gfycat.com') ||
               (url.includes('imgur.com') && url.match(/\.(gif|mp4|webm)$/i));
    }

    // Helper method to get source domain
    getSourceDomain(url) {
        try {
            const domain = new URL(url).hostname;
            return domain.replace('www.', '');
        } catch {
            return 'Unknown';
        }
    }

    // Update media counters
    updateMediaCounters(count) {
        const status = document.getElementById('status');
        if (status) {
            const filterText = this.currentContentFilter === 'all' ? 'items' :
                              this.currentContentFilter === 'video' ? 'videos' : 'GIFs';
            status.textContent = `${count} ${filterText} available`;
        }
    }

    // Get filtered items based on current filter - ENHANCED FOR MULTIPLE DOMAINS
    getFilteredItems(items) {
        if (this.currentContentFilter === 'all') {
            return items;
        }

        if (this.currentContentFilter === 'video') {
            return items.filter(item => {
                return item.type === 'video' ||
                       item.domain === 'v.redd.it' ||
                       (item.domain === 'preview.redd.it' && item.url.includes('.gif')) ||
                       (item.domain === 'i.redd.it' && item.url.includes('.gif')) ||
                       item.domain === 'redgifs.com' ||
                       item.domain === 'gfycat.com' ||
                       (item.domain === 'imgur.com' && item.url.match(/\.(gif|mp4|webm)$/i));
            });
        } else if (this.currentContentFilter === 'gif') {
            return items.filter(item => {
                return (item.domain === 'preview.redd.it' && item.url.includes('.gif')) ||
                       (item.domain === 'i.redd.it' && item.url.includes('.gif')) ||
                       item.domain === 'redgifs.com' ||
                       item.domain === 'gfycat.com' ||
                       (item.domain === 'imgur.com' && item.url.includes('.gif'));
            });
        }

        return items;
    }
}

// Initialize the downloader when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new RedditMediaDownloader();
});

// Responsive CSS injection
(function() {
    const style = document.createElement('style');
    style.innerHTML = `
    html, body {
        max-width: 100vw;
        overflow-x: hidden;
    }
    @media (max-width: 600px) {
        body, html {
            padding: 0 !important;
            margin: 0 !important;
            font-size: 16px !important;
            background: #f7f7f7 !important;
        }
        .options, .all-suggestions, #downloadList, .download-item {
            max-width: 100vw !important;
            width: 100% !important;
            box-sizing: border-box !important;
        }
        .options {
            padding: 10px !important;
            margin: 0 !important;
            border-radius: 0 !important;
        }
        .all-suggestions {
            margin-top: 10px !important;
            padding: 10px !important;
            font-size: 15px !important;
            border-radius: 0 !important;
        }
        #downloadList {
            padding: 0 !important;
            margin: 0 !important;
        }
        .download-item {
            font-size: 14px !important;
            padding: 8px 4px !important;
            margin: 0 !important;
            border-radius: 0 !important;
        }
        input, button {
            font-size: 16px !important;
            min-width: 0 !important;
            width: 100% !important;
            box-sizing: border-box !important;
        }
        button {
            min-height: 44px !important;
            margin-bottom: 8px !important;
            border-radius: 8px !important;
        }
        .modal-content {
            max-width: 100vw !important;
            max-height: 100vh !important;
            width: 100vw !important;
            height: 100vh !important;
            padding: 0 !important;
            border-radius: 0 !important;
        }
        .modal {
            padding: 0 !important;
            border-radius: 0 !important;
        }
        .video-container {
            height: 60vh !important;
            min-height: 220px !important;
            width: 100vw !important;
            max-width: 100vw !important;
            border-radius: 0 !important;
        }
        .video-caption {
            font-size: 13px !important;
            padding: 6px !important;
            border-radius: 0 0 8px 8px !important;
        }
        .theme-selector, .close-button, .nav-button, .auto-advance-toggle, .videos-only-toggle, .fullscreen-button, .playPauseButton {
            font-size: 18px !important;
            width: 36px !important;
            height: 36px !important;
            padding: 0 !important;
        }
        .nav-button.prev {
            left: 2vw !important;
        }
        .nav-button.next {
            right: 2vw !important;
        }
        .keyboard-hint {
            left: 50% !important;
            width: 90vw !important;
            font-size: 12px !important;
        }
        .all-suggestions .grid, .all-suggestions .subredditButtons, .all-suggestions .usernameButtons {
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)) !important;
            gap: 6px !important;
        }
        .all-suggestions button, .all-suggestions .subredditButtons button, .all-suggestions .usernameButtons button {
            font-size: 14px !important;
            min-height: 36px !important;
            padding: 6px 8px !important;
        }
        .all-suggestions .removeButton {
            width: 18px !important;
            height: 18px !important;
            font-size: 13px !important;
        }
    }
    @media (max-width: 400px) {
        .modal-content, .video-container {
            min-width: 100vw !important;
            width: 100vw !important;
        }
        .video-caption {
            font-size: 11px !important;
        }
    }
    `;
    document.head.appendChild(style);
})();