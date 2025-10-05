"use strict";
(() => {
    const MIN_SELECTION_LENGTH = 3;
    let toolbar = null;
    let currentSelectionText = '';
    let resultBox = null;
    function createToolbar() {
        if (toolbar)
            return;
        toolbar = document.createElement('div');
        toolbar.id = 'summarizer-toolbar';
        Object.assign(toolbar.style, {
            position: 'absolute',
            zIndex: '2147483647',
            background: '#0f172a',
            color: '#fff',
            padding: '6px',
            borderRadius: '8px',
            boxShadow: '0 6px 18px rgba(2,6,23,0.35)',
            fontFamily: 'Arial, sans-serif',
            display: 'none',
            gap: '8px',
            alignItems: 'center',
            whiteSpace: 'nowrap',
        });
        // Summarize button
        const summarizeBtn = document.createElement('button');
        summarizeBtn.textContent = 'Summarize';
        Object.assign(summarizeBtn.style, {
            background: '#06b6d4',
            color: '#042027',
            border: 'none',
            padding: '6px 10px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: '600',
        });
        // Copy button
        const copyBtn = document.createElement('button');
        copyBtn.textContent = 'Copy';
        Object.assign(copyBtn.style, {
            background: '#f3f4f6',
            color: '#111827',
            border: 'none',
            padding: '6px 10px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '13px',
        });
        // Summarize click
        summarizeBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!currentSelectionText)
                return;
            summarizeBtn.textContent = 'working on summary…';
            summarizeBtn.disabled = true;
            try {
                const response = await chrome.runtime.sendMessage({
                    type: 'SUMMARIZE_TEXT',
                    text: currentSelectionText,
                });
                showResult(response?.summary || '[No summary returned]');
            }
            catch (err) {
                showResult('⚠️ Error: ' + (err?.message || String(err)));
            }
            finally {
                summarizeBtn.textContent = 'Summarize';
                summarizeBtn.disabled = false;
            }
        });
        // Copy click
        copyBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!currentSelectionText)
                return;
            try {
                await navigator.clipboard.writeText(currentSelectionText);
                copyBtn.textContent = 'Copied';
                setTimeout(() => (copyBtn.textContent = 'Copy'), 900);
            }
            catch (err) {
                console.error('Copy failed', err);
            }
        });
        toolbar.appendChild(summarizeBtn);
        toolbar.appendChild(copyBtn);
        document.body.appendChild(toolbar);
        // Result box
        resultBox = document.createElement('div');
        Object.assign(resultBox.style, {
            position: 'absolute',
            zIndex: '2147483647',
            background: '#ffffff',
            color: '#111827',
            padding: '10px',
            borderRadius: '8px',
            boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
            fontSize: '14px',
            lineHeight: '1.5',
            maxWidth: '300px',
            display: 'none',
        });
        document.body.appendChild(resultBox);
    }
    function showResult(summary) {
        if (!resultBox || !toolbar)
            return;
        resultBox.textContent = summary;
        resultBox.style.display = 'block';
        const rect = toolbar.getBoundingClientRect();
        resultBox.style.top = rect.bottom + window.scrollY + 8 + 'px';
        resultBox.style.left = rect.left + window.scrollX + 'px';
    }
    function hideToolbar() {
        if (toolbar)
            toolbar.style.display = 'none';
        if (resultBox)
            resultBox.style.display = 'none';
        currentSelectionText = '';
    }
    function positionToolbar(rect) {
        if (!toolbar)
            return;
        toolbar.style.display = 'flex';
        const scrollX = window.scrollX || window.pageXOffset;
        const scrollY = window.scrollY || window.pageYOffset;
        const left = rect.left + scrollX + rect.width / 2 - toolbar.offsetWidth / 2;
        const aboveTop = rect.top + scrollY - toolbar.offsetHeight - 8;
        const belowTop = rect.bottom + scrollY + 8;
        const docWidth = document.documentElement.clientWidth;
        const safeLeft = Math.max(8, Math.min(left, docWidth - toolbar.offsetWidth - 8));
        const finalTop = aboveTop >= 8 ? aboveTop : belowTop;
        toolbar.style.left = `${Math.round(safeLeft)}px`;
        toolbar.style.top = `${Math.round(finalTop)}px`;
    }
    function handleSelectionChange() {
        const sel = window.getSelection();
        const text = sel ? sel.toString().trim() : '';
        if (text.length >= MIN_SELECTION_LENGTH && sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            if (rect && (rect.width || rect.height)) {
                currentSelectionText = text;
                createToolbar();
                requestAnimationFrame(() => positionToolbar(rect));
                return;
            }
        }
        hideToolbar();
    }
    // Debounce selection
    let selectionTimeout;
    document.addEventListener('selectionchange', () => {
        if (selectionTimeout)
            window.clearTimeout(selectionTimeout);
        selectionTimeout = window.setTimeout(handleSelectionChange, 50);
    });
    // Hide on scroll, resize, click elsewhere
    document.addEventListener('scroll', () => hideToolbar(), true);
    window.addEventListener('resize', () => hideToolbar());
    document.addEventListener('mousedown', (e) => {
        if (!toolbar)
            return;
        if (!toolbar.contains(e.target) && !resultBox?.contains(e.target))
            hideToolbar();
    }, true);
    // Initialize
    createToolbar();
    // ✅ Added: listener for popup messages
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === "getSelectedText") {
            const sel = window.getSelection();
            const text = sel ? sel.toString().trim() : "";
            sendResponse({ selection: text });
        }
        return true;
    });
})();
