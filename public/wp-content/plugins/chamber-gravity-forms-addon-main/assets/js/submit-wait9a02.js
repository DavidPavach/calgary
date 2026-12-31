/**
 * Full-screen "please wait" panel while Membri creates the member (often 30s+,
 * up to ~2 min). GF's own spinner hides inside the button, so visitors thought
 * Submit was broken and dropped off.
 *
 * Shown only on a final submit (not page steps) of a target form: GF submits in
 * code, so there is no `submit` event; its pre_submission filter is the hook.
 * Waits for GF's loader before showing, so a submission another filter aborts
 * (captcha not ready, etc.) never leaves the panel stuck. Hidden again when GF
 * re-renders the form (validation errors) or shows a non-checkout confirmation.
 */
( function () {
	'use strict';

	var STILL_WORKING_AFTER = 45000;
	var pending = null;
	var panel = null;
	var timer = null;

	// Both live forms use #7 for Membership type (hidden on the landing form) and #13 for the intent radio.
	function isBuyNow( form ) {
		var type = form.querySelector( 'input[name="input_7"]:checked, input[type="hidden"][name="input_7"]' );
		var intent = form.querySelector( 'input[name="input_13"]:checked' );
		return !! ( type && 'business' === type.value && intent && 'buy_now' === intent.value );
	}

	function build() {
		panel = document.createElement( 'div' );
		panel.className = 'pcmr-wait';
		panel.setAttribute( 'role', 'status' );
		panel.setAttribute( 'aria-live', 'polite' );
		panel.innerHTML =
			'<div class="pcmr-wait__card">' +
				'<span class="pcmr-wait__spinner" aria-hidden="true"></span>' +
				'<p class="pcmr-wait__title"></p>' +
				'<p class="pcmr-wait__text">This can take up to 2 minutes. Please keep this page open and don’t refresh or go back.</p>' +
				'<p class="pcmr-wait__still" hidden>Still working on it. Thanks for your patience.</p>' +
			'</div>';
		document.body.appendChild( panel );
	}

	function show( buyNow ) {
		if ( ! panel ) {
			build();
		}
		panel.querySelector( '.pcmr-wait__title' ).textContent = buyNow
			? 'Setting up your secure checkout…'
			: 'Submitting your application…';
		panel.querySelector( '.pcmr-wait__still' ).hidden = true;
		panel.dataset.buyNow = buyNow ? '1' : '';
		panel.classList.add( 'is-visible' );
		clearTimeout( timer );
		timer = setTimeout( function () {
			panel.querySelector( '.pcmr-wait__still' ).hidden = false;
		}, STILL_WORKING_AFTER );
	}

	function hide() {
		pending = null;
		clearTimeout( timer );
		if ( panel ) {
			panel.classList.remove( 'is-visible' );
		}
	}

	// GF inserts .gform-loader once the submission actually goes out.
	new MutationObserver( function ( mutations ) {
		if ( ! pending ) {
			return;
		}
		for ( var i = 0; i < mutations.length; i++ ) {
			for ( var j = 0; j < mutations[ i ].addedNodes.length; j++ ) {
				var node = mutations[ i ].addedNodes[ j ];
				if ( 1 === node.nodeType && node.classList.contains( 'gform-loader' ) && pending.form.contains( node ) ) {
					show( pending.buyNow );
					pending = null;
					return;
				}
			}
		}
	} ).observe( document.documentElement, { childList: true, subtree: true } );

	var registered = false;

	function register() {
		if ( registered || ! window.gform || ! gform.utils || ! gform.utils.addFilter || ! gform.submission ) {
			return;
		}
		registered = true;
		gform.utils.addFilter( 'gform/submission/pre_submission', function ( data ) {
			var form = data.form;
			if ( ! data.abort && data.submissionType === gform.submission.SUBMISSION_TYPE_SUBMIT && form && form.classList.contains( 'pcmr-gf' ) ) {
				pending = { form: form, buyNow: isBuyNow( form ) };
			}
			return data;
		} );
	}

	document.addEventListener( 'gform/post_render', hide );
	if ( window.jQuery ) {
		jQuery( document ).on( 'gform_confirmation_loaded', function () {
			// Buy Now's confirmation redirects to payment; keep the panel up for that hop.
			if ( panel && panel.dataset.buyNow ) {
				panel.querySelector( '.pcmr-wait__title' ).textContent = 'Taking you to secure checkout…';
				return;
			}
			hide();
		} );
	}

	// GF's scripts may print after ours; retry until gform.utils exists.
	register();
	document.addEventListener( 'DOMContentLoaded', register );
	window.addEventListener( 'load', register );
} )();
