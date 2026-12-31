/**
 * Member Directory AJAX Filtering
 *
 * Handles filter interactions and AJAX requests for member directory block.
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
		const directoryContainer = document.querySelector('.calgary-chamber-member-directory');
		if (!directoryContainer) {
			return;
		}

		// Initialize filter manager.
		const filterManager = new MemberDirectoryFilters(directoryContainer);
		filterManager.init();
	}

	/**
	 * Member Directory Filters Manager
	 */
	class MemberDirectoryFilters {
		constructor(container) {
			this.container = container;
			this.grid = container.querySelector('.member-directory-grid');
			this.pagination = container.querySelector('.member-directory-pagination');

			// Filter elements.
			this.searchInput = container.querySelector('#member-search-input');
			this.searchClearBtn = container.querySelector('.search-box__clear');
			this.alphaButtons = container.querySelectorAll('.alpha-navigation__button');
			this.membershipSelect = container.querySelector('#filter-membership');
			this.categorySelect = container.querySelector('#filter-category');
			this.subcategorySelect = container.querySelector('#filter-subcategory');
			this.clearAllBtn = container.querySelector('.filter-controls__clear-all');
			this.badgeContainer = container.querySelector('.filter-badges');

			// Filter state.
			this.filters = {
				search: '',
				letter: '',
				membership: '',
				category: '',
				subcategory: '',
				paged: 1,
			};

			// Debounce timer.
			this.debounceTimer = null;

			// Loading state.
			this.isLoading = false;
		}

		init() {
			this.attachEventListeners();
		}

		attachEventListeners() {
			// Search input with debounce.
			if (this.searchInput) {
				this.searchInput.addEventListener('input', (e) => {
					this.handleSearchInput(e.target.value);
				});
			}

			// Search clear button.
			if (this.searchClearBtn) {
				this.searchClearBtn.addEventListener('click', () => {
					this.clearSearch();
				});
			}

			// Alphabetical navigation.
			this.alphaButtons.forEach((button) => {
				button.addEventListener('click', (e) => {
					this.handleAlphaClick(e.target);
				});
			});

			// Taxonomy dropdowns.
			if (this.membershipSelect) {
				this.membershipSelect.addEventListener('change', (e) => {
					this.handleFilterChange('membership', e.target.value);
				});
			}

			if (this.categorySelect) {
				this.categorySelect.addEventListener('change', (e) => {
					this.handleFilterChange('category', e.target.value);
				});
			}

			if (this.subcategorySelect) {
				this.subcategorySelect.addEventListener('change', (e) => {
					this.handleFilterChange('subcategory', e.target.value);
				});
			}

			// Clear all filters button.
			if (this.clearAllBtn) {
				this.clearAllBtn.addEventListener('click', () => {
					this.clearAllFilters();
				});
			}
		}

		handleSearchInput(value) {
			// Clear existing debounce timer.
			clearTimeout(this.debounceTimer);

			// Show/hide clear button.
			if (this.searchClearBtn) {
				this.searchClearBtn.style.display = value ? 'flex' : 'none';
			}

			// Debounce search (300ms).
			this.debounceTimer = setTimeout(() => {
				this.filters.search = value.trim();
				this.filters.paged = 1;
				this.applyFilters();
			}, 300);
		}

		clearSearch() {
			if (this.searchInput) {
				this.searchInput.value = '';
			}
			if (this.searchClearBtn) {
				this.searchClearBtn.style.display = 'none';
			}
			this.filters.search = '';
			this.filters.paged = 1;
			this.applyFilters();
		}

		handleAlphaClick(button) {
			const letter = button.dataset.letter || '';

			// Update active state.
			this.alphaButtons.forEach((btn) => {
				btn.classList.remove('alpha-navigation__button--active');
				btn.setAttribute('aria-pressed', 'false');
			});
			button.classList.add('alpha-navigation__button--active');
			button.setAttribute('aria-pressed', 'true');

			// Update filter.
			this.filters.letter = letter;
			this.filters.paged = 1;
			this.applyFilters();
		}

		handleFilterChange(filterType, value) {
			this.filters[filterType] = value;
			this.filters.paged = 1;
			this.applyFilters();
		}

		clearAllFilters() {
			// Reset all filters.
			this.filters = {
				search: '',
				letter: '',
				membership: '',
				category: '',
				subcategory: '',
				paged: 1,
			};

			// Reset UI.
			if (this.searchInput) {
				this.searchInput.value = '';
			}
			if (this.searchClearBtn) {
				this.searchClearBtn.style.display = 'none';
			}
			if (this.membershipSelect) {
				this.membershipSelect.value = '';
			}
			if (this.categorySelect) {
				this.categorySelect.value = '';
			}
			if (this.subcategorySelect) {
				this.subcategorySelect.value = '';
			}

			// Reset alpha navigation to "All".
			this.alphaButtons.forEach((btn) => {
				if (btn.dataset.letter === '') {
					btn.classList.add('alpha-navigation__button--active');
					btn.setAttribute('aria-pressed', 'true');
				} else {
					btn.classList.remove('alpha-navigation__button--active');
					btn.setAttribute('aria-pressed', 'false');
				}
			});

			this.applyFilters();
		}

		async applyFilters() {
			if (this.isLoading) {
				return;
			}

			this.isLoading = true;
			this.showLoading();
			this.updateBadges();

			try {
				const response = await fetch(calgaryMemberDirectory.restUrl, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						search: this.filters.search,
						letter: this.filters.letter,
						membership: this.filters.membership,
						category: this.filters.category,
						subcategory: this.filters.subcategory,
						paged: this.filters.paged,
						limit: 12, // TODO: Make this configurable from attributes.
						orderby: 'alpha_search',
						order: 'ASC',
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
					this.showError('Failed to load members. Please try again.');
				}
			} catch (error) {
				console.error('Filter error:', error);
				this.showError('An error occurred while filtering members.');
			} finally {
				this.isLoading = false;
				this.hideLoading();
			}
		}

		updateResults(data) {
			// Update grid HTML.
			if (this.grid) {
				if (data.html) {
					this.grid.innerHTML = data.html;
				} else {
					this.grid.innerHTML =
						'<div class="member-directory-empty"><p>No members found.</p></div>';
				}
			}

			// Update pagination.
			if (this.pagination && data.pagination) {
				this.updatePagination(data.pagination);
			}
		}

		updatePagination(paginationData) {
			const { total, pages, current } = paginationData;

			// Hide pagination if only one page or no results.
			if (pages <= 1) {
				this.pagination.style.display = 'none';
				return;
			}

			this.pagination.style.display = 'flex';

			// Generate pagination HTML.
			let paginationHTML = '';
			const maxPages = 5; // Show max 5 page numbers at a time.

			// Previous button.
			if (current > 1) {
				paginationHTML += `<a href="#" class="page-numbers prev" data-page="${current - 1}" aria-label="Previous page">‹</a>`;
			}

			// Calculate page range to display.
			let startPage = Math.max(1, current - Math.floor(maxPages / 2));
			let endPage = Math.min(pages, startPage + maxPages - 1);

			// Adjust start if we're near the end.
			if (endPage - startPage < maxPages - 1) {
				startPage = Math.max(1, endPage - maxPages + 1);
			}

			// First page + ellipsis.
			if (startPage > 1) {
				paginationHTML += `<a href="#" class="page-numbers" data-page="1">1</a>`;
				if (startPage > 2) {
					paginationHTML += `<span class="page-numbers dots">…</span>`;
				}
			}

			// Page numbers.
			for (let i = startPage; i <= endPage; i++) {
				if (i === current) {
					paginationHTML += `<span class="page-numbers current" aria-current="page">${i}</span>`;
				} else {
					paginationHTML += `<a href="#" class="page-numbers" data-page="${i}">${i}</a>`;
				}
			}

			// Ellipsis + last page.
			if (endPage < pages) {
				if (endPage < pages - 1) {
					paginationHTML += `<span class="page-numbers dots">…</span>`;
				}
				paginationHTML += `<a href="#" class="page-numbers" data-page="${pages}">${pages}</a>`;
			}

			// Next button.
			if (current < pages) {
				paginationHTML += `<a href="#" class="page-numbers next" data-page="${current + 1}" aria-label="Next page">›</a>`;
			}

			this.pagination.innerHTML = paginationHTML;

			// Attach click handlers to pagination links.
			this.pagination.querySelectorAll('a.page-numbers').forEach((link) => {
				link.addEventListener('click', (e) => {
					e.preventDefault();
					const page = parseInt(e.currentTarget.dataset.page, 10);
					if (page && page !== this.filters.paged) {
						this.filters.paged = page;
						this.applyFilters();
						// Scroll to top of directory.
						this.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
					}
				});
			});
		}

		updateBadges() {
			if (!this.badgeContainer) {
				return;
			}

			const badges = [];

			// Add badge for search.
			if (this.filters.search) {
				badges.push({
					label: `Search: "${this.filters.search}"`,
					filter: 'search',
				});
			}

			// Add badge for letter.
			if (this.filters.letter) {
				badges.push({
					label: `Letter: ${this.filters.letter}`,
					filter: 'letter',
				});
			}

			// Add badge for membership.
			if (this.filters.membership && this.membershipSelect) {
				const selectedOption = this.membershipSelect.querySelector(
					`option[value="${this.filters.membership}"]`
				);
				if (selectedOption) {
					badges.push({
						label: `Membership: ${selectedOption.textContent}`,
						filter: 'membership',
					});
				}
			}

			// Add badge for category.
			if (this.filters.category && this.categorySelect) {
				const selectedOption = this.categorySelect.querySelector(
					`option[value="${this.filters.category}"]`
				);
				if (selectedOption) {
					badges.push({
						label: `Category: ${selectedOption.textContent}`,
						filter: 'category',
					});
				}
			}

			// Add badge for subcategory.
			if (this.filters.subcategory && this.subcategorySelect) {
				const selectedOption = this.subcategorySelect.querySelector(
					`option[value="${this.filters.subcategory}"]`
				);
				if (selectedOption) {
					badges.push({
						label: `Sub-Category: ${selectedOption.textContent}`,
						filter: 'subcategory',
					});
				}
			}

			// Render badges.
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

			// Attach remove badge event listeners.
			this.badgeContainer.querySelectorAll('.filter-badge__remove').forEach((btn) => {
				btn.addEventListener('click', (e) => {
					this.removeBadge(e.currentTarget.dataset.filter);
				});
			});
		}

		removeBadge(filterType) {
			// Clear the specific filter.
			this.filters[filterType] = '';
			this.filters.paged = 1;

			// Update UI element.
			switch (filterType) {
				case 'search':
					this.clearSearch();
					return; // clearSearch already calls applyFilters.
				case 'letter':
					// Reset to "All" button.
					this.alphaButtons.forEach((btn) => {
						if (btn.dataset.letter === '') {
							btn.classList.add('alpha-navigation__button--active');
							btn.setAttribute('aria-pressed', 'true');
						} else {
							btn.classList.remove('alpha-navigation__button--active');
							btn.setAttribute('aria-pressed', 'false');
						}
					});
					break;
				case 'membership':
					if (this.membershipSelect) {
						this.membershipSelect.value = '';
					}
					break;
				case 'category':
					if (this.categorySelect) {
						this.categorySelect.value = '';
					}
					break;
				case 'subcategory':
					if (this.subcategorySelect) {
						this.subcategorySelect.value = '';
					}
					break;
			}

			this.applyFilters();
		}

		showLoading() {
			this.container.classList.add('is-loading');

			// Add loading overlay if it doesn't exist.
			if (!this.container.querySelector('.member-directory-loading')) {
				const overlay = document.createElement('div');
				overlay.className = 'member-directory-loading';
				overlay.innerHTML = `
					<div class="member-directory-loading__spinner">
						<svg class="spinner" width="50" height="50" viewBox="0 0 50 50">
							<circle class="spinner-path" cx="25" cy="25" r="20" fill="none" stroke-width="4"></circle>
						</svg>
						<span class="sr-only">Loading members...</span>
					</div>
				`;
				this.container.appendChild(overlay);
			}
		}

		hideLoading() {
			this.container.classList.remove('is-loading');
			const overlay = this.container.querySelector('.member-directory-loading');
			if (overlay) {
				overlay.remove();
			}
		}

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

		announceResults(count) {
			// Announce results to screen readers.
			if (this.badgeContainer) {
				const announcement = count === 1 ? `${count} member found` : `${count} members found`;
				this.badgeContainer.setAttribute('aria-label', announcement);
			}
		}

		escapeHtml(text) {
			const div = document.createElement('div');
			div.textContent = text;
			return div.innerHTML;
		}
	}
})();
