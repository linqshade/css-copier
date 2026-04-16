// ==UserScript==
// @name         CSS-Copier
// @namespace    http://tampermonkey.net/
// @version      0.1
// @description  extracting reusable CSS from any webpage
// @match        *://*/*
// @grant        GM_setClipboard
// ==/UserScript==

(function () {
    'use strict';

    let isActive = false;
    let lastElement = null;

    const style = document.createElement('style');
    style.textContent = `
        .css-copier-highlight {
            outline: 2px dashed #3b82f6 !important;
            outline-offset: -2px !important;
            cursor: crosshair !important;
        }
        .css-copier-toast {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 10px 14px;
            background: rgba(0,0,0,.9);
            color: white;
            z-index: 9999999;
            border-radius: 8px;
            font: 13px sans-serif;
            pointer-events: none;
        }
    `;
    (document.head || document.documentElement).appendChild(style);

    function showToast(message) {
        const old = document.querySelector('.css-copier-toast');
        if (old) old.remove();

        const toast = document.createElement('div');
        toast.className = 'css-copier-toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 1500);
    }

    function clearHighlight() {
        if (lastElement) {
            lastElement.classList.remove('css-copier-highlight');
            lastElement = null;
        }
    }

    function buildSelector(el) {
        if (el.id) return `#${el.id}`;

        const classList = [...el.classList].filter(Boolean);
        if (classList.length) {
            return `${el.tagName.toLowerCase()}.${classList.join('.')}`;
        }

        return el.tagName.toLowerCase();
    }

    function copyText(text) {
        try {
            GM_setClipboard(text, 'text');
            return true;
        } catch (e) {
            console.error('GM_setClipboard failed:', e);
            return false;
        }
    }

    window.addEventListener('keydown', (e) => {
        if (e.altKey && e.key.toLowerCase() === 'c') {
            e.preventDefault();
            isActive = !isActive;
            if (!isActive) clearHighlight();
            console.log('CSS Copier toggled:', isActive);
            showToast(isActive ? 'ON' : 'OFF');
        }

        if (e.key === 'Escape' && isActive) {
            e.preventDefault();
            isActive = false;
            clearHighlight();
            showToast('OFF');
        }
    }, true);

    document.addEventListener('mouseover', (e) => {
        if (!isActive) return;
        if (!(e.target instanceof Element)) return;

        if (lastElement && lastElement !== e.target) {
            lastElement.classList.remove('css-copier-highlight');
        }

        lastElement = e.target;
        lastElement.classList.add('css-copier-highlight');
    }, true);

    document.addEventListener('click', (e) => {
        if (!isActive) return;
        if (!(e.target instanceof Element)) return;

        e.preventDefault();
        e.stopPropagation();

        const styles = getComputedStyle(e.target);
        const selector = buildSelector(e.target);

        const cssText = `${selector} {
  display: ${styles.display};
  color: ${styles.color};
  background-color: ${styles.backgroundColor};
  font-size: ${styles.fontSize};
}`;

        console.log(cssText);

        const ok = copyText(cssText);
        showToast(ok ? 'CSS Copied!' : 'Copy failed');

        clearHighlight();
        isActive = false;
    }, true);
})();