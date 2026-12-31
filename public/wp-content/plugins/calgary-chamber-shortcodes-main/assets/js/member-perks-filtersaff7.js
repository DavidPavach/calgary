/**
 * Member Perks Directory AJAX Filtering
 *
 * Handles filter interactions and AJAX requests for the member perks
 * directory block. Simplified version of member-directory-filters.js
 * supporting text search, category dropdown, and pagination only.
 *
 * Depends on: calgaryPerksDirectory.restUrl
 *
 * @package Calgary_Chamber
 */

(function () {
	'use strict';

	// Wait for DOM to be ready.
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}

	function init() {
		const directoryContainer = document.querySelector('.calgary-chamber-member-perks-directory');
		if (!directoryContainer) {
			return;
		}

		// Initialize filter manager.
		const filterManager = new MemberPerksFilters(directoryContainer);
		filterManager.init();
	}

	/**
	 * Member Perks Directory Filters Manager
	 *
	 * Manages search, category, and pagination state, then fires
	 * AJAX requests to the REST API and re-renders results.
	 */
	class MemberPerksFilters {
		constructor(container) {
			this.container = container;
			this.grid       = container.querySelector('.member-directory-grid');
			this.pagination = container.querySelector('.member-directory-pagination');

			// Filter elements.
			this.searchInput   = container.querySelector('#perks-search-input');
			this.searchClearBtn = container.querySelector('.perks-search-box__clear');
			this.categorySelect = container.querySelector('#perks-filter-category');
			this.clearAllBtn   = container.querySelector('.perks-filter-controls__clear-all');
			this.badgeContainer = container.querySelector('.perks-filter-badges');

			// Filter state.
			this.filters = {
				search:   '',
				category: '',
				paged:    1,
			};

			// Debounce timer handle.
			this.debounceTimer = null;

			// Guard against concurrent requests.
			this.isLoading = false;
		}

		/**
		 * Attach all event listeners.
		 */
		init() {
			this.attachEventListeners();
		}

		attachEventListeners() {
			// Text search — debounced 300 ms.
			if (this.searchInput) {
				this.searchInput.addEventListener('input', (e) => {
					this.handleSearchInput(e.target.value);
				});
			}

			// Clear search icon button.
			if (this.searchClearBtn) {
				this.searchClearBtn.addEventListener('click', () => {
					this.clearSearch();
				});
			}

			// Category dropdown.
			if (this.categorySelect) {
				this.categorySelect.addEventListener('change', (e) => {
					this.handleFilterChange('category', e.target.value);
				});
			}

			// Clear all filters button.
			if (this.clearAllBtn) {
				this.clearAllBtn.addEventListener('click', () => {
					this.clearAllFilters();
				});
			}
		}

		// -------------------------------------------------------------------------
		// Filter handlers
		// -------------------------------------------------------------------------

		/**
		 * Handle text input with 300 ms debounce to limit API calls while typing.
		 *
		 * @param {string} value Raw input value.
		 */
		handleSearchInput(value) {
			clearTimeout(this.debounceTimer);

			// Show / hide the inline clear (×) button.
			if (this.searchClearBtn) {
				this.searchClearBtn.style.display = value ? 'flex' : 'none';
			}

			this.debounceTimer = setTimeout(() => {
				this.filters.search = value.trim();
				this.filters.paged  = 1;
				this.applyFilters();
			}, 300);
		}

		/**
		 * Clear the search field and re-query.
		 */
		clearSearch() {
			if (this.searchInput) {
				this.searchInput.value = '';
			}
			if (this.searchClearBtn) {
				this.searchClearBtn.style.display = 'none';
			}
			this.filters.search = '';
			this.filters.paged  = 1;
			this.applyFilters();
		}

		/**
		 * Handle a generic dropdown/select filter change.
		 *
		 * @param {string} filterType Key in this.filters.
		 * @param {string} value      Selected option value.
		 */
		handleFilterChange(filterType, value) {
			this.filters[filterType] = value;
			this.filters.paged       = 1;
			this.applyFilters();
		}

		/**
		 * Reset all filters to defaults and re-query.
		 */
		clearAllFilters() {
			this.filters = { search: '', category: '', paged: 1 };

			if (this.searchInput)    { this.searchInput.value = ''; }
			if (this.searchClearBtn) { this.searchClearBtn.style.display = 'none'; }
			if (this.categorySelect) { this.categorySelect.value = ''; }

			this.applyFilters();
		}

		// -------------------------------------------------------------------------
		// AJAX
		// -------------------------------------------------------------------------

		/**
		 * Fire a REST API request with the current filter state and render results.
		 */
		async applyFilters() {
			if (this.isLoading) {
				return;
			}

			this.isLoading = true;
			this.showLoading();
			this.updateBadges();

			try {
				const response = await fetch(calgaryPerksDirectory.restUrl, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						search:   this.filters.search,
						category: this.filters.category,
						paged:    this.filters.paged,
						limit:    12,
						order:    'ASC',
					}),
				});

				if (!response.ok) {
					throw new Error('Network response was not ok');
				}

				const data = await response.json();

				if (data.success) {
					this.updateResults(data);
					this.announceResults(data.count);
				} else {
					this.showError('Failed to load perks. Please try again.');
				}
			} catch (error) {
				console.error('Perks filter error:', error);
				this.showError('An error occurred while filtering perks.');
			} finally {
				this.isLoading = false;
				this.hideLoading();
			}
		}

		// -------------------------------------------------------------------------
		// Results rendering
		// -------------------------------------------------------------------------

		/**
		 * Replace grid HTML and update pagination after a successful response.
		 *
		 * @param {Object} data REST response object.
		 */
		updateResults(data) {
			if (this.grid) {
				this.grid.innerHTML = data.html
					? data.html
					: '<div class="member-directory-empty"><p>No perks found.</p></div>';
			}

			if (this.pagination && data.pagination) {
				this.updatePagination(data.pagination);
			}
		}

		/**
		 * Render pagination controls and attach click handlers.
		 *
		 * @param {Object} paginationData { total, pages, current }
		 */
		updatePagination(paginationData) {
			const { pages, current } = paginationData;

			// Hide when there is only one page.
			if (pages <= 1) {
				this.pagination.style.display = 'none';
				return;
			}

			this.pagination.style.display = 'flex';

			const maxVisible = 5;
			let html = '';

			// Previous button.
			if (current > 1) {
				html += `<a href="#" class="page-numbers prev" data-page="${current - 1}" aria-label="Previous page">&#8249;</a>`;
			}

			// Calculate windowed page range.
			let startPage = Math.max(1, current - Math.floor(maxVisible / 2));
			let endPage   = Math.min(pages, startPage + maxVisible - 1);
			if (endPage - startPage < maxVisible - 1) {
				startPage = Math.max(1, endPage - maxVisible + 1);
			}

			// First page + leading ellipsis.
			if (startPage > 1) {
				html += `<a href="#" class="page-numbers" data-page="1">1</a>`;
				if (startPage > 2) {
					html += `<span class="page-numbers dots">&#8230;</span>`;
				}
			}

			// Numbered pages.
			for (let i = startPage; i <= endPage; i++) {
				if (i === current) {
					html += `<span class="page-numbers current" aria-current="page">${i}</span>`;
				} else {
					html += `<a href="#" class="page-numbers" data-page="${i}">${i}</a>`;
				}
			}

			// Trailing ellipsis + last page.
			if (endPage < pages) {
				if (endPage < pages - 1) {
					html += `<span class="page-numbers dots">&#8230;</span>`;
				}
				html += `<a href="#" class="page-numbers" data-page="${pages}">${pages}</a>`;
			}

			// Next button.
			if (current < pages) {
				html += `<a href="#" class="page-numbers next" data-page="${current + 1}" aria-label="Next page">&#8250;</a>`;
			}

			this.pagination.innerHTML = html;

			// Wire up click handlers on newly rendered links.
			this.pagination.querySelectorAll('a.page-numbers').forEach((link) => {
				link.addEventListener('click', (e) => {
					e.preventDefault();
					const page = parseInt(e.currentTarget.dataset.page, 10);
					if (page && page !== this.filters.paged) {
						this.filters.paged = page;
						this.applyFilters();
						// Scroll directory into view after page change.
						this.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
					}
				});
			});
		}

		// -------------------------------------------------------------------------
		// Filter badges
		// -------------------------------------------------------------------------

		/**
		 * Render active-filter badges so users can see and remove individual filters.
		 */
		updateBadges() {
			if (!this.badgeContainer) {
				return;
			}

			const badges = [];

			if (this.filters.search) {
				badges.push({ label: `Search: "${this.filters.search}"`, filter: 'search' });
			}

			if (this.filters.category && this.categorySelect) {
				const option = this.categorySelect.querySelector(`option[value="${this.filters.category}"]`);
				if (option) {
					badges.push({ label: `Category: ${option.textContent}`, filter: 'category' });
				}
			}

			this.badgeContainer.innerHTML = badges
				.map(
					(badge) => `
					<span class="filter-badge">
						${this.escapeHtml(badge.label)}
						<button type="button" class="filter-badge__remove" data-filter="${badge.filter}" aria-label="Remove ${this.escapeHtml(badge.label)} filter">
							<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
								<path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
							</svg>
						</button>
					</span>
				`
				)
				.join('');

			// Attach remove handlers to each badge button.
			this.badgeContainer.querySelectorAll('.filter-badge__remove').forEach((btn) => {
				btn.addEventListener('click', (e) => {
					this.removeBadge(e.currentTarget.dataset.filter);
				});
			});
		}

		/**
		 * Remove a single active filter badge and re-query.
		 *
		 * @param {string} filterType Key in this.filters ('search' | 'category').
		 */
		removeBadge(filterType) {
			this.filters[filterType] = '';
			this.filters.paged       = 1;

			if (filterType === 'search') {
				// clearSearch resets the input UI and calls applyFilters.
				this.clearSearch();
				return;
			}

			if (filterType === 'category' && this.categorySelect) {
				this.categorySelect.value = '';
			}

			this.applyFilters();
		}

		// -------------------------------------------------------------------------
		// Loading state
		// -------------------------------------------------------------------------

		/**
		 * Add the is-loading class and inject a spinner overlay into the container.
		 */
		showLoading() {
			this.container.classList.add('is-loading');

			if (!this.container.querySelector('.member-directory-loading')) {
				const overlay = document.createElement('div');
				overlay.className = 'member-directory-loading';
				overlay.innerHTML = `
					<div class="member-directory-loading__spinner">
						<svg class="spinner" width="50" height="50" viewBox="0 0 50 50">
							<circle class="spinner-path" cx="25" cy="25" r="20" fill="none" stroke-width="4"></circle>
						</svg>
						<span class="sr-only">Loading perks...</span>
					</div>
				`;
				this.container.appendChild(overlay);
			}
		}

		/**
		 * Remove the is-loading class and destroy the spinner overlay.
		 */
		hideLoading() {
			this.container.classList.remove('is-loading');
			const overlay = this.container.querySelector('.member-directory-loading');
			if (overlay) {
				overlay.remove();
			}
		}

		// -------------------------------------------------------------------------
		// Error handling
		// -------------------------------------------------------------------------

		/**
		 * Replace the grid contents with an error message and a retry button.
		 *
		 * @param {string} message Human-readable error description.
		 */
		showError(message) {
			if (this.grid) {
				this.grid.innerHTML = `
					<div class="member-directory-error">
						<p>${this.escapeHtml(message)}</p>
						<button type="button" class="member-directory-error__retry">Try Again</button>
					</div>
				`;

				const retryBtn = this.grid.querySelector('.member-directory-error__retry');
				if (retryBtn) {
					retryBtn.addEventListener('click', () => {
						this.applyFilters();
					});
				}
			}
		}

		// -------------------------------------------------------------------------
		// Accessibility
		// -------------------------------------------------------------------------

		/**
		 * Update the badge container's aria-label so screen readers announce the
		 * number of results after each filter change.
		 *
		 * @param {number} count Number of results returned by the API.
		 */
		announceResults(count) {
			if (this.badgeContainer) {
				const announcement = count === 1 ? `${count} perk found` : `${count} perks found`;
				this.badgeContainer.setAttribute('aria-label', announcement);
			}
		}

		// -------------------------------------------------------------------------
		// Utilities
		// -------------------------------------------------------------------------

		/**
		 * Safely escape a string for insertion into HTML.
		 *
		 * @param  {string} text Raw text.
		 * @return {string}      HTML-escaped string.
		 */
		escapeHtml(text) {
			const div = document.createElement('div');
			div.textContent = text;
			return div.innerHTML;
		}
	}
})();
