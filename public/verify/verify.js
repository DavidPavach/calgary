(function () {
  'use strict';

  const API_BASE = 'https://calgarychambers.com';

  const form = document.getElementById('cv-form');
  const input = document.getElementById('cv-input');
  const btn = document.getElementById('cv-btn');
  const statusEl = document.getElementById('cv-status');
  const viewerEl = document.getElementById('cv-viewer');
  const metaEl = document.getElementById('cv-meta');
  const frameEl = document.getElementById('cv-frame');

  function setStatus(message, type) {
    statusEl.textContent = message || '';
    statusEl.className = 'cv-status' + (type ? ` cv-status--${type}` : '');
  }

  function resetViewer() {
    viewerEl.classList.remove('is-visible');
    metaEl.textContent = '';
    frameEl.innerHTML = '';
  }

  function syncUrlParam(docNum) {
    const url = new URL(window.location.href);
    url.searchParams.set('doc', docNum);
    window.history.replaceState({}, '', url.toString());
  }

  async function renderPdfOnCanvas(fileUrl) {
    if (!window.pdfjsLib) {
      setStatus('PDF viewer failed to load. Please refresh the page.', 'error');
      return;
    }

    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    const container = document.createElement('div');
    container.className = 'cv-pdf-pages';
    container.addEventListener('contextmenu', (e) => e.preventDefault());
    frameEl.appendChild(container);

    const loadingTask = window.pdfjsLib.getDocument(fileUrl);
    const pdf = await loadingTask.promise;

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.5 });

      const pageWrap = document.createElement('div');
      pageWrap.className = 'cv-pdf-page-wrap';
      pageWrap.addEventListener('contextmenu', (e) => e.preventDefault());

      const canvas = document.createElement('canvas');
      canvas.className = 'cv-pdf-canvas';
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const shield = document.createElement('div');
      shield.className = 'cv-shield';
      shield.addEventListener('contextmenu', (e) => e.preventDefault());

      pageWrap.appendChild(canvas);
      pageWrap.appendChild(shield);
      container.appendChild(pageWrap);

      await page.render({
        canvasContext: canvas.getContext('2d'),
        viewport,
      }).promise;
    }
  }

  async function renderDocument(doc) {
    const metaParts = [
      'Verified Document',
      `No: ${doc.documentNumber}`,
      doc.title,
    ];
    if (doc.holderName) metaParts.push(doc.holderName);
    metaEl.textContent = `✓ ${metaParts.join('  |  ')}`;

    frameEl.innerHTML = '';

    const isImage = doc.mimeType && doc.mimeType.startsWith('image/');
    if (isImage) {
      const wrap = document.createElement('div');
      wrap.className = 'cv-image-wrap';
      wrap.addEventListener('contextmenu', (e) => e.preventDefault());

      const img = document.createElement('img');
      img.className = 'cv-image';
      img.src = doc.fileUrl;
      img.alt = doc.title || 'Verified certificate';
      img.draggable = false;

      const shield = document.createElement('div');
      shield.className = 'cv-shield';
      shield.addEventListener('contextmenu', (e) => e.preventDefault());

      wrap.appendChild(img);
      wrap.appendChild(shield);
      frameEl.appendChild(wrap);
      viewerEl.classList.add('is-visible');
      return;
    }

    viewerEl.classList.add('is-visible');
    try {
      await renderPdfOnCanvas(doc.fileUrl);
    } catch {
      resetViewer();
      setStatus('Unable to render this PDF document.', 'error');
    }
  }

  const btnText = btn.querySelector('.cv-btn-text');

    function setButtonLoading(isLoading) {
      btn.disabled = isLoading;
      btn.classList.toggle('is-loading', isLoading);
      if (btnText) {
        btnText.textContent = isLoading ? 'Checking...' : 'Verify';
      } else {
        btn.textContent = isLoading ? 'Checking...' : 'Verify';
      }
    }

    async function verifyDocument(rawDocNum) {
      const docNum = (rawDocNum || '').trim();
      if (!docNum) {
        setStatus('Please enter a document number.', 'error');
        return;
      }

      syncUrlParam(docNum);
      resetViewer();
      setStatus('Checking document...', 'loading');
      setButtonLoading(true);

      try {
        const res = await fetch(`${API_BASE}/api/verify?doc=${encodeURIComponent(docNum)}`);
        const data = await res.json();

        if (!res.ok || !data.valid) {
          setStatus(data.message || 'Document not found.', 'error');
          return;
        }

        setStatus('', '');
        await renderDocument(data.document);
      } catch {
        setStatus('Unable to reach the verification server. Please try again.', 'error');
      } finally {
        setButtonLoading(false);
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      verifyDocument(input.value);
    });

    // Disable right-click inside the viewer container
    viewerEl.addEventListener('contextmenu', (e) => e.preventDefault());

    // Auto-verify when opened via QR code (/verify/index.html?doc=DOC-CAL-2023)
    function runAutoVerifyFromUrl() {
      const params = new URLSearchParams(window.location.search);
      const initialDoc = (params.get('doc') || '').trim();
      if (initialDoc) {
        input.value = initialDoc;
        if (typeof form.requestSubmit === 'function') {
          form.requestSubmit(btn);
        } else {
          btn.click();
        }
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runAutoVerifyFromUrl);
    } else {
      runAutoVerifyFromUrl();
    }
  })();
