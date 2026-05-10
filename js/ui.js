/* ============================================================
   PPT MD Studio - UI Utilities
   ============================================================ */

const UI = (() => {
  // ===== Toast =====
  function toast(message, type = 'info', duration = 2500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    
    const iconMap = {
      success: '<i class="ti ti-check"></i>',
      error: '<i class="ti ti-alert-circle"></i>',
      info: '<i class="ti ti-info-circle"></i>'
    };
    
    t.innerHTML = `${iconMap[type] || ''}<span>${escapeHtml(message)}</span>`;
    container.appendChild(t);
    
    setTimeout(() => {
      t.style.animation = 'toast-in 0.2s ease reverse';
      setTimeout(() => t.remove(), 200);
    }, duration);
  }

  // ===== Modal =====
  function showModal({ title, body, footer, onClose }) {
    closeModal();
    
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'active-modal';
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-header">
        <h2>${escapeHtml(title)}</h2>
        <button class="btn btn-ghost btn-icon" id="modal-close" aria-label="닫기">
          <i class="ti ti-x"></i>
        </button>
      </div>
      <div class="modal-body" id="modal-body"></div>
      ${footer ? `<div class="modal-footer" id="modal-footer"></div>` : ''}
    `;
    
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);
    
    // Body 채우기
    const bodyEl = modal.querySelector('#modal-body');
    if (typeof body === 'string') bodyEl.innerHTML = body;
    else if (body instanceof Node) bodyEl.appendChild(body);
    
    // Footer 채우기
    if (footer) {
      const footerEl = modal.querySelector('#modal-footer');
      if (typeof footer === 'string') footerEl.innerHTML = footer;
      else if (footer instanceof Node) footerEl.appendChild(footer);
    }
    
    // Close 이벤트
    const close = () => {
      backdrop.remove();
      if (onClose) onClose();
    };
    
    modal.querySelector('#modal-close').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    
    // ESC 키
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        close();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
    
    return { close, modal };
  }

  function closeModal() {
    const existing = document.getElementById('active-modal');
    if (existing) existing.remove();
  }

  function confirm(message, { title = '확인', confirmText = '확인', cancelText = '취소', danger = false } = {}) {
    return new Promise((resolve) => {
      const result = showModal({
        title,
        body: `<p style="font-size: 14px; line-height: 1.6;">${escapeHtml(message)}</p>`,
        footer: `
          <button class="btn" id="confirm-cancel">${escapeHtml(cancelText)}</button>
          <button class="btn ${danger ? '' : 'btn-primary'}" id="confirm-ok" 
                  style="${danger ? 'background: var(--color-text-danger); color: white; border-color: var(--color-text-danger);' : ''}">
            ${escapeHtml(confirmText)}
          </button>
        `,
        onClose: () => resolve(false)
      });
      
      result.modal.querySelector('#confirm-ok').addEventListener('click', () => {
        result.close();
        resolve(true);
      });
      result.modal.querySelector('#confirm-cancel').addEventListener('click', () => {
        result.close();
        resolve(false);
      });
    });
  }

  // ===== Theme =====
  function getTheme() {
    return localStorage.getItem(API.STORAGE_KEYS.THEME) || 
           (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(API.STORAGE_KEYS.THEME, theme);
  }

  function toggleTheme() {
    const current = getTheme();
    setTheme(current === 'dark' ? 'light' : 'dark');
    return getTheme();
  }

  // ===== Utilities =====
  function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  function copyToClipboard(text) {
    if (navigator.clipboard) {
      return navigator.clipboard.writeText(text);
    }
    // Fallback
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
    return Promise.resolve();
  }

  function debounce(fn, wait = 200) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function formatDate(date) {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  }

  return {
    toast,
    showModal,
    closeModal,
    confirm,
    getTheme,
    setTheme,
    toggleTheme,
    escapeHtml,
    copyToClipboard,
    debounce,
    formatDate
  };
})();

// 초기 테마 적용
document.documentElement.setAttribute('data-theme', UI.getTheme());
