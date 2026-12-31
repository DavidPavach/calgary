/**
 * Tier card <-> Gravity Forms radio sync.
 *
 * Cards are matched to the GF "Selected tier" radio by VALUE (the tier ID,
 * which equals the Membri package ID). Selection is bidirectional: clicking a
 * card checks the radio; changing the radio (or GF clearing it) updates cards.
 *
 * IMPORTANT: uses event delegation on `document` rather than per-card handlers.
 * Gravity Forms re-renders (and replaces) the form DOM on every AJAX page step
 * and conditional-logic update, which destroys any handlers bound directly to
 * the cards. A delegated listener on a stable ancestor keeps working no matter
 * how many times GF swaps out the markup.
 */
( function () {
	'use strict';

	function ready( fn ) {
		if ( document.readyState !== 'loading' ) {
			fn();
		} else {
			document.addEventListener( 'DOMContentLoaded', fn );
		}
	}

	function closestForm( el ) {
		return el.closest( 'form' ) || document;
	}

	// The radio group whose option values are tier IDs, within this grid's form.
	function radiosFor( grid ) {
		var form = closestForm( grid );
		var cardIds = Array.prototype.map.call(
			grid.querySelectorAll( '.pcmr-tier-card' ),
			function ( c ) { return c.getAttribute( 'data-tier-id' ); }
		);
		return Array.prototype.filter.call(
			form.querySelectorAll( 'input[type="radio"]' ),
			function ( input ) { return cardIds.indexOf( input.value ) !== -1; }
		);
	}

	function syncCardsToRadio( grid, radios ) {
		var selected = '';
		radios.forEach( function ( r ) {
			if ( r.checked ) {
				selected = r.value;
			}
		} );

		Array.prototype.forEach.call(
			grid.querySelectorAll( '.pcmr-tier-card' ),
			function ( card ) {
				var on = selected !== '' && card.getAttribute( 'data-tier-id' ) === selected;
				card.classList.toggle( 'is-selected', on );
				card.setAttribute( 'aria-pressed', on ? 'true' : 'false' );
			}
		);
	}

	function selectTier( grid, tierId ) {
		var radios = radiosFor( grid );
		radios.forEach( function ( r ) {
			if ( r.value === tierId ) {
				r.checked = true;
				r.dispatchEvent( new Event( 'change', { bubbles: true } ) );
			}
		} );
		syncCardsToRadio( grid, radios );
	}

	function gridFor( el ) {
		return el && el.closest ? el.closest( '.pcmr-tier-grid' ) : null;
	}

	function cardFor( el ) {
		return el && el.closest ? el.closest( '.pcmr-tier-card' ) : null;
	}

	// Current non-profit toggle choice for a form: 'yes' | 'no' | '' (no toggle).
	function nonprofitChoice( form ) {
		var field = ( form || document ).querySelector( '.pcmr-nonprofit-toggle' );
		if ( ! field ) {
			return '';
		}
		var checked = field.querySelector( 'input[type="radio"]:checked' );
		return checked ? checked.value : '';
	}

	// Show only the cards matching the non-profit toggle; deselect any card the
	// filter hides; then reflect selection state. With no toggle, shows all.
	function applyFilter( grid ) {
		var choice = nonprofitChoice( closestForm( grid ) );
		var radios = radiosFor( grid );

		Array.prototype.forEach.call(
			grid.querySelectorAll( '.pcmr-tier-card' ),
			function ( card ) {
				var isNp = card.getAttribute( 'data-nonprofit' ) === '1';
				var show = '' === choice ? true : ( 'yes' === choice ? isNp : ! isNp );

				card.hidden = ! show;
				card.style.display = show ? '' : 'none';

				if ( ! show ) {
					var id = card.getAttribute( 'data-tier-id' );
					radios.forEach( function ( r ) {
						if ( r.checked && r.value === id ) {
							r.checked = false;
							r.dispatchEvent( new Event( 'change', { bubbles: true } ) );
						}
					} );
				}
			}
		);

		syncCardsToRadio( grid, radios );
	}

	// `?tier=build` (landing page buttons) pre-selects the card whose name slug
	// matches, but only while nothing is selected yet, so a user's own choice
	// survives every GF re-render.
	function preselectFromUrl( grid ) {
		var want = new URLSearchParams( window.location.search ).get( 'tier' );
		if ( ! want ) {
			return;
		}
		want = want.toLowerCase().replace( /[^a-z0-9]+/g, '-' ).replace( /^-+|-+$/g, '' );
		if ( radiosFor( grid ).some( function ( r ) { return r.checked; } ) ) {
			return;
		}
		var card = grid.querySelector( '.pcmr-tier-card[data-tier-name="' + want + '"]' );
		if ( card && ! card.hidden ) {
			selectTier( grid, card.getAttribute( 'data-tier-id' ) );
		}
	}

	// Reflect any pre-existing radio selection onto the cards, apply the
	// non-profit filter, then honour ?tier= (after load/re-render).
	function syncAll() {
		Array.prototype.forEach.call(
			document.querySelectorAll( '.pcmr-tier-grid' ),
			function ( grid ) {
				applyFilter( grid );
				preselectFromUrl( grid );
			}
		);
	}

	// --- Delegated listeners (bound once, survive every GF re-render) ---

	document.addEventListener( 'click', function ( e ) {
		var card = cardFor( e.target );
		if ( ! card ) {
			return;
		}
		var grid = gridFor( card );
		if ( grid ) {
			selectTier( grid, card.getAttribute( 'data-tier-id' ) );
		}
	} );

	document.addEventListener( 'keydown', function ( e ) {
		if ( e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar' ) {
			return;
		}
		var card = cardFor( e.target );
		if ( ! card ) {
			return;
		}
		e.preventDefault();
		var grid = gridFor( card );
		if ( grid ) {
			selectTier( grid, card.getAttribute( 'data-tier-id' ) );
		}
	} );

	// Keep cards in sync if the radio changes by other means.
	document.addEventListener( 'change', function ( e ) {
		var t = e.target;
		if ( ! t || ! t.matches || ! t.matches( 'input[type="radio"]' ) ) {
			return;
		}

		// The non-profit toggle changed → re-filter the grid(s) in its form.
		if ( t.closest && t.closest( '.pcmr-nonprofit-toggle' ) ) {
			var npForm = t.form || document;
			Array.prototype.forEach.call( npForm.querySelectorAll( '.pcmr-tier-grid' ), applyFilter );
			return;
		}

		var grid = gridFor( t ) || ( t.form && t.form.querySelector( '.pcmr-tier-grid' ) );
		if ( grid ) {
			syncCardsToRadio( grid, radiosFor( grid ) );
		} else {
			syncAll();
		}
	} );

	ready( syncAll );

	// Re-sync after each Gravity Forms render (AJAX page change, conditional logic).
	if ( window.jQuery ) {
		window.jQuery( document ).on( 'gform_post_render', syncAll );
	}
}() );
