/**
 * Directory Filters
 *
 * One filter controller shared by directory blocks, configured per instance
 * rather than forked per block. Each block pushes a config object onto
 * window.calgaryChamberDirectories; every config gets its own controller, so
 * several directories can sit on the same page.
 *
 * Config shape:
 *   container  string  selector for the directory wrapper
 *   grid       string  selector for the card grid, within the container
 *   restUrl    string  filter endpoint
 *   controls   { search: selector, selects: [{ param, selector, label }] }
 *   nouns      { one, many }  used for the results count and screen readers
 *
 * Vanilla JS, no dependencies.
 *
 * @package Calgary_Chamber
 */

(function () {
	'use strict';

	var SEARCH_DEBOUNCE_MS = 300;

	/**
	 * Controller for a single directory instance.
	 *
	 * @param {Element} container Directory wrapper element.
	 * @param {Object}  config    Instance configuration.
	 */
	function DirectoryFilters(container, config) {
		this.container = container;
		this.config = config;
		this.nouns = config.nouns || { one: 'result', many: 'results' };
		this.grid = container.querySelector(config.grid);
		this.countEl = container.querySelector('[role="status"]');
		this.pagination = container.querySelector('nav[class$="-pagination"]');
		this.emptyEl = container.querySelector('[class$="-empty"]');

		this.searchInput = config.controls && config.controls.search
			? container.querySelector(config.controls.search)
			: null;
		this.selects = [];
		this.searchTimer = null;
		this.requestId = 0;

		// Baseline params from the shortcode (limit, order) ride along on every
		// request, otherwise the endpoint answers with its own defaults.
		this.baseParams = config.params || {};
		this.filters = { search: '', paged: 1 };

		this.bindControls();
		this.bindPagination();
	}

	/**
	 * Wire the search box, facet selects and reset button.
	 */
	DirectoryFilters.prototype.bindControls = function () {
		var self = this;

		if (this.searchInput) {
			this.searchInput.addEventListener('input', function (event) {
				var value = event.target.value;

				clearTimeout(self.searchTimer);
				self.searchTimer = setTimeout(function () {
					self.filters.search = value;
					self.filters.paged = 1;
					self.fetch();
				}, SEARCH_DEBOUNCE_MS);
			});
		}

		((this.config.controls && this.config.controls.selects) || []).forEach(function (def) {
			var el = self.container.querySelector(def.selector);

			if (!el) {
				return;
			}

			self.selects.push({ param: def.param, el: el });
			self.filters[def.param] = el.value || '';

			el.addEventListener('change', function (event) {
				self.filters[def.param] = event.target.value;
				self.filters.paged = 1;
				self.fetch();
			});
		});

		var reset = this.container.querySelector('[class$="-reset"]');

		if (reset) {
			reset.addEventListener('click', function () {
				if (self.searchInput) {
					self.searchInput.value = '';
				}

				self.selects.forEach(function (entry) {
					entry.el.value = '';
					self.filters[entry.param] = '';
				});

				self.filters.search = '';
				self.filters.paged = 1;
				self.fetch();
			});
		}
	};

	/**
	 * Delegate pagination clicks. Links are re-rendered on every fetch, so the
	 * listener lives on the container rather than on each link.
	 */
	DirectoryFilters.prototype.bindPagination = function () {
		var self = this;

		if (!this.pagination) {
			return;
		}

		this.pagination.addEventListener('click', function (event) {
			var link = event.target.closest('[data-page]');

			if (!link) {
				return;
			}

			event.preventDefault();
			self.filters.paged = parseInt(link.dataset.page, 10) || 1;
			self.fetch();
			self.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
		});
	};

	/**
	 * Request the current filter state and render the response.
	 *
	 * Responses are matched against the request counter so a slow earlier
	 * request cannot overwrite the results of a later one.
	 */
	DirectoryFilters.prototype.fetch = function () {
		var self = this;
		var requestId = ++this.requestId;
		var body = {};
		var key;

		if (this.grid) {
			this.grid.classList.add('is-loading');
		}

		for (key in this.baseParams) {
			if (Object.prototype.hasOwnProperty.call(this.baseParams, key)) {
				body[key] = this.baseParams[key];
			}
		}

		for (key in this.filters) {
			if (Object.prototype.hasOwnProperty.call(this.filters, key)) {
				body[key] = this.filters[key];
			}
		}

		fetch(this.config.restUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(body)
		})
			.then(function (response) {
				if (!response.ok) {
					throw new Error('Request failed: ' + response.status);
				}

				return response.json();
			})
			.then(function (data) {
				if (requestId !== self.requestId) {
					return;
				}

				self.render(data);
			})
			.catch(function () {
				if (requestId !== self.requestId) {
					return;
				}

				self.renderError();
			})
			.finally(function () {
				if (requestId === self.requestId && self.grid) {
					self.grid.classList.remove('is-loading');
				}
			});
	};

	/**
	 * Paint cards, count, empty state and pagination from a response.
	 *
	 * @param {Object} data Decoded REST response.
	 */
	DirectoryFilters.prototype.render = function (data) {
		var pagination = data.pagination || { total: 0, pages: 1, current: 1 };

		if (this.grid) {
			this.grid.innerHTML = data.html || '';
		}

		if (this.countEl) {
			// Built as nodes rather than markup: the count is the one place here
			// that interpolates a value into the page.
			var total = Number(pagination.total) || 0;
			var strong = document.createElement('strong');

			strong.textContent = String(total);

			this.countEl.textContent = 'Showing ';
			this.countEl.appendChild(strong);
			this.countEl.appendChild(
				document.createTextNode(' ' + (total === 1 ? this.nouns.one : this.nouns.many))
			);
		}

		if (this.emptyEl) {
			this.emptyEl.style.display = data.count ? 'none' : '';
		}

		this.renderPagination(pagination.pages || 1, pagination.current || 1);
	};

	/**
	 * Rebuild the pagination links.
	 *
	 * @param {number} pages   Total pages.
	 * @param {number} current Current page.
	 */
	DirectoryFilters.prototype.renderPagination = function (pages, current) {
		if (!this.pagination) {
			return;
		}

		if (pages < 2) {
			this.pagination.innerHTML = '';
			return;
		}

		var html = '';

		if (current > 1) {
			html += '<a class="prev page-numbers" href="#" data-page="' + (current - 1) + '">&laquo; Previous</a>';
		}

		for (var page = 1; page <= pages; page++) {
			html += page === current
				? '<span aria-current="page" class="page-numbers current">' + page + '</span>'
				: '<a class="page-numbers" href="#" data-page="' + page + '">' + page + '</a>';
		}

		if (current < pages) {
			html += '<a class="next page-numbers" href="#" data-page="' + (current + 1) + '">Next &raquo;</a>';
		}

		this.pagination.innerHTML = html;
	};

	/**
	 * Show a retryable error in place of the grid.
	 */
	DirectoryFilters.prototype.renderError = function () {
		var self = this;

		if (!this.grid) {
			return;
		}

		this.grid.innerHTML = '<div class="directory-error" role="alert">'
			+ '<p>Something went wrong loading these results.</p>'
			+ '<button type="button" class="directory-error__retry">Try again</button>'
			+ '</div>';

		var retry = this.grid.querySelector('.directory-error__retry');

		if (retry) {
			retry.addEventListener('click', function () {
				self.fetch();
			});
		}
	};

	/**
	 * Boot one controller per registered config.
	 */
	function init() {
		(window.calgaryChamberDirectories || []).forEach(function (config) {
			var container = document.querySelector(config.container);

			if (container) {
				new DirectoryFilters(container, config);
			}
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
